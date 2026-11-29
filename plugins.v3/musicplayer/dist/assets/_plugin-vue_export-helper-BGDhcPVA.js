/**
 * MoviePilot App（原生容器）桥接兼容层。
 *
 * App 三端是原生实现，Vue 插件被装进一个受控 WebView 容器，容器通过
 * `moviepilot.pluginHost` v2 协议与页面通信：鉴权请求走 api.request、
 * 返回键走 nav.back、主题与安全区由宿主下发。
 *
 * 这里把所有「容器能力」收敛成一组弱依赖 API：在普通网页里全部退化为
 * 原有行为，不改变 Web 端逻辑；只有检测到容器时才启用。
 */

const PROTOCOL = 'moviepilot.pluginHost';
const MAJOR = 2;

// 宿主可能发来的消息类型（用于识别，避免误吞其它 postMessage）
const HOST_TYPES = new Set([
  'plugin.mount', 'plugin.unmount', 'theme.update', 'locale.update',
  'safeArea.update', 'nav.back', 'host.action', 'bridge.response', 'device.event',
]);

const listeners = new Map();
const pending = new Map();
let messageSeq = 0;
let installed = false;
let native = false;
// 官方 App 的 Vue 插件由 shell 页面用模块联邦挂载到同一个 window，
// shell 已经占用了 window.__mpPluginHostReceive，插件不能覆盖它。
let shellHost = false;
let platform = 'web';

function detectPlatform() {
  try {
    const origin = String(window.location?.origin || '');
    const protocol = String(window.location?.protocol || '');
    if (origin.includes('plugin-shell.moviepilot.local')) return 'native'
    if (protocol === 'mp-plugin:') return 'native'
    if (window.MoviePilotPluginHost || window.webkit?.messageHandlers?.pluginHost) return 'native'
    const ua = String(navigator.userAgent || '');
    // App 的 WebView 会带自己的 UA 标记（iOS 与 Android 都含 MoviePilot）
    if (/MoviePilotApp|MoviePilot-App|MoviePilot\/\d/i.test(ua)) return 'native'
  } catch {
    /* 忽略 */
  }
  return 'web'
}

/** 是否运行在 MoviePilot App 的容器里。 */
function isNativeHost() {
  return native
}

/** 是否运行在官方 App 的模块联邦 shell 里（shell 自己接管了 API 与全局接收器）。 */
function isShellHost() {
  return shellHost
}

function postToHost(type, payload = {}) {
  const message = { protocol: PROTOCOL, major: MAJOR, type, payload };
  const raw = JSON.stringify(message);
  // 原生 JS 接口统一收 JSON 字符串（Android @JavascriptInterface / iOS WKScriptMessageHandler / 鸿蒙）
  try {
    if (window.__mpAndroidPluginHostV2?.postMessage) {
      window.__mpAndroidPluginHostV2.postMessage(raw);
      return true
    }
  } catch {
    /* 尝试下一种通道 */
  }
  try {
    const ios = window.webkit?.messageHandlers?.mpPluginHostV2;
    if (ios?.postMessage) {
      ios.postMessage(raw);
      return true
    }
  } catch {
    /* 尝试下一种通道 */
  }
  try {
    if (window.__mpHarmonyPluginHostV2?.postMessage) {
      window.__mpHarmonyPluginHostV2.postMessage(raw);
      return true
    }
  } catch {
    /* 尝试下一种通道 */
  }
  // 旧容器/自定义注入：字符串和对象都试一次
  for (const obj of [window.MoviePilotPluginHost, window.PluginHost, window.MoviePilotHost]) {
    if (!obj?.postMessage) continue
    try {
      obj.postMessage(raw);
      return true
    } catch {
      /* 继续尝试 */
    }
    try {
      obj.postMessage(message);
      return true
    } catch {
      /* 继续尝试 */
    }
  }
  // iframe 承载兜底
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(message, '*');
      return true
    }
  } catch {
    /* 忽略 */
  }
  return false
}

function emit(type, payload) {
  const set = listeners.get(type);
  if (!set) return
  for (const handler of [...set]) {
    try {
      handler(payload);
    } catch {
      /* 单个订阅出错不影响其它订阅 */
    }
  }
}

function onMessage(event) {
  // 三种来源：window message 事件（event.data）、原生直接调用（对象）、部分容器（JSON 字符串）
  let data = event;
  if (typeof event === 'string') {
    try {
      data = JSON.parse(event);
    } catch {
      return
    }
  } else if (event && typeof event === 'object' && typeof event.protocol !== 'string' && 'data' in event && event.data) {
    // window.addEventListener('message') 的 MessageEvent
    data = event.data;
  }
  if (!data || typeof data !== 'object') return
  if (data.protocol && data.protocol !== PROTOCOL) return
  const type = String(data.type || '');
  if (!type || (!HOST_TYPES.has(type) && !data.protocol)) return
  const payload = data.payload ?? data.data ?? {};

  if (type === 'bridge.response') {
    const id = String(payload.requestId || data.requestId || '');
    const task = pending.get(id);
    if (task) {
      pending.delete(id);
      clearTimeout(task.timer);
      if (payload.error) task.reject(new Error(String(payload.error)));
      else task.resolve(payload.data ?? payload);
    }
  }
  if (type === 'theme.update') applyVisualTokens(payload.tokens || payload.visualTokens || payload);
  if (type === 'safeArea.update') applySafeArea(payload.insets || payload);
  emit(type, payload);
}

/** 订阅宿主事件，返回取消订阅函数。 */
function onHostEvent(type, handler) {
  if (!listeners.has(type)) listeners.set(type, new Set());
  listeners.get(type).add(handler);
  return () => listeners.get(type)?.delete(handler)
}

// 主题 token → CSS 变量。字段名按 host bridge v2 的 visualTokens 定义。
function applyVisualTokens(tokens) {
  if (!tokens || typeof tokens !== 'object') return
  const root = document.documentElement;
  const map = {
    accentHex: '--mp-host-accent',
    onAccentHex: '--mp-host-on-accent',
    textPrimaryHex: '--mp-host-text',
    textSecondaryHex: '--mp-host-dim',
    solidSurfaceHex: '--mp-host-surface',
    surfaceElevatedRgba: '--mp-host-surface-2',
    surfaceBorderRgba: '--mp-host-line',
    dividerRgba: '--mp-host-line',
    chipFillRgba: '--mp-host-chip',
    panelRadiusPx: '--mp-host-radius',
  };
  for (const [key, cssVar] of Object.entries(map)) {
    const value = tokens[key];
    if (value === undefined || value === null || value === '') continue
    root.style.setProperty(cssVar, typeof value === 'number' ? `${value}px` : String(value));
  }
  root.dataset.mpTheme = String(tokens.mode || 'dark');
  if (tokens.isAmoledBlack) root.dataset.mpAmoled = '1';
}

// 安全区：写成 CSS 变量，Web 端用 env() 兜底
function applySafeArea(insets) {
  if (!insets || typeof insets !== 'object') return
  const root = document.documentElement;
  const px = (value) => `${Math.max(0, Number(value) || 0)}px`;
  root.style.setProperty('--mp-safe-top', px(insets.top));
  root.style.setProperty('--mp-safe-bottom', px(insets.bottom));
  root.style.setProperty('--mp-safe-left', px(insets.left));
  root.style.setProperty('--mp-safe-right', px(insets.right));
}

/** 初始化桥接：监听宿主消息并上报就绪；返回是否运行在容器里。 */
function installBridge() {
  if (installed) return native
  installed = true;
  // 2.0.6+ 的 shell 把 window.__mpPluginHostReceive 改成带 getter 的受保护属性：
  // 插件赋值会被存成「外部钩子」，shell 自己处理完（并跳过 bridge.response）后再转发，
  // 所以这种情况直接挂上即可，千万不要再套一层链式包装，否则会自己调自己。
  let guarded = false;
  try {
    const desc = Object.getOwnPropertyDescriptor(window, '__mpPluginHostReceive');
    guarded = typeof desc?.get === 'function';
  } catch {
    /* 忽略 */
  }
  const foreignReceiver = typeof window.__mpPluginHostReceive === 'function';
  native = detectPlatform() === 'native' || guarded || foreignReceiver;
  shellHost = guarded || foreignReceiver;
  try {
    const ua = String(navigator.userAgent || '');
    if (/iPhone|iPad|iPod/i.test(ua)) platform = 'ios';
    else if (/HarmonyOS|OpenHarmony/i.test(ua)) platform = 'harmony';
    else if (/Android/i.test(ua)) platform = 'android';
    else platform = native ? 'native' : 'web';
  } catch {
    platform = native ? 'native' : 'web';
  }
  window.addEventListener('message', onMessage);
  if (native) {
    if (guarded) {
      // 新 shell：作为外部钩子挂上，由 shell 负责转发
      window.__mpPluginHostReceive = onMessage;
    } else if (foreignReceiver) {
      // 旧 shell（直接覆盖式）：链式转发，先跑 shell 再跑我们
      if (!window.__mpMusicHostBridgeChained) {
        const previous = window.__mpPluginHostReceive;
        window.__mpMusicHostBridgeChained = (event) => {
          try {
            previous?.(event);
          } catch {
            /* shell 自己处理 */
          }
          try {
            onMessage(event);
          } catch {
            /* 插件侧监听失败不影响 shell */
          }
        };
        window.__mpPluginHostReceive = window.__mpMusicHostBridgeChained;
      }
    } else {
      // 独立 WebView：原生用 evaluateJavascript 调这个函数回推
      window.__mpPluginHostReceive = onMessage;
      postToHost('shell.ready', { platform });
    }
  }
  return native
}

/** 通知宿主插件已挂载完成。官方 shell 会自己发 plugin.mounted，这里不要重复。 */
function notifyMounted(meta = {}) {
  if (!native || shellHost) return
  postToHost('plugin.mounted', meta);
}

/** 关闭插件页面（回到原生上层）。 */
function closePlugin() {
  if (!native) return false
  return postToHost('plugin.close')
}

/** 回复返回键处理结果：handled=true 表示插件内部已消费。shell 自己会回，这里不要抢。 */
function reportBack(handled) {
  if (!native || shellHost) return false
  return postToHost('nav.backResult', { handled: !!handled })
}

/**
 * 通过桥接发一个鉴权请求。容器里 WebView 不持有 token，
 * 只有 api.request 能在原生侧补上鉴权头。
 */
function bridgeRequest({ method = 'GET', path, params, data, timeout = 20000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!native) {
      reject(new Error('当前不在 MoviePilot App 容器内'));
      return
    }
    // shell 里的请求必须走宿主注入的 api（props.api），
    // 直接发 api.request 会绕过 shell，响应也只会被 shell 的 pending 丢弃。
    if (shellHost) {
      reject(new Error('App 插件容器请使用宿主注入的 api'));
      return
    }
    const requestId = `mp-${++messageSeq}`;
    const timer = setTimeout(() => {
      pending.delete(requestId);
      reject(new Error('请求超时'));
    }, timeout);
    pending.set(requestId, { resolve, reject, timer });
    const ok = postToHost('api.request', {
      requestId,
      method: String(method || 'GET').toUpperCase(),
      url: String(path || ''),
      params: params || {},
      data: data || undefined,
    });
    if (!ok) {
      pending.delete(requestId);
      clearTimeout(timer);
      reject(new Error('桥接通道不可用'));
    }
  })
}

/**
 * 插件 API 封装：宿主注入的 api 以 /api/v1 为 baseURL。
 * 在 MoviePilot App 容器里没有注入对象时，回落到 bridge 的 api.request。
 */

const PLUGIN_ID = 'MusicPlayer';

function unwrap(response) {
  const body = response && Object.prototype.hasOwnProperty.call(response, 'success')
    ? response
    : (response?.data ?? response);
  if (body?.success === false) {
    const error = new Error(body.message || '请求失败');
    error.code = body.code;
    throw error
  }
  return body?.data ?? body ?? {}
}

/** 优先用宿主注入的 axios 实例；容器里没注入时用 window 上的全局对象。 */
function resolveApi(api) {
  if (api?.get && api?.post) return api
  if (window.MoviePilotAPI?.get) return window.MoviePilotAPI
  return null
}

async function get(api, path, params = {}) {
  const instance = resolveApi(api);
  if (!instance) {
    return unwrap(
      await bridgeRequest({
        method: 'GET',
        path: `/api/v1/plugin/${PLUGIN_ID}${path}`,
        params,
      }),
    )
  }
  return unwrap(await instance.get(`plugin/${PLUGIN_ID}${path}`, { params }))
}

async function post(api, path, data = {}) {
  const instance = resolveApi(api);
  if (!instance) {
    return unwrap(
      await bridgeRequest({
        method: 'POST',
        path: `/api/v1/plugin/${PLUGIN_ID}${path}`,
        data,
      }),
    )
  }
  return unwrap(await instance.post(`plugin/${PLUGIN_ID}${path}`, data))
}

/** 宿主 axios 的 baseURL，用于拼音频与封面地址。 */
function apiBase() {
  const base = window.MoviePilotAPI?.defaults?.baseURL;
  if (base) return String(base).replace(/\/$/, '')
  return '/api/v1'
}

/** 把后端返回的相对地址转成可直接使用的 URL；已经是绝对地址的原样返回。 */
function assetUrl(relative) {
  if (!relative) return ''
  const text = String(relative);
  if (/^(https?:)?\/\//i.test(text) || text.startsWith('data:') || text.startsWith('blob:')) {
    return text
  }
  return `${apiBase()}/${text.replace(/^\//, '')}`
}

const client = { get, post, apiBase, assetUrl };

const _export_sfc = (sfc, props) => {
  const target = sfc.__vccOpts || sfc;
  for (const [key, val] of props) {
    target[key] = val;
  }
  return target;
};

export { _export_sfc as _, isNativeHost as a, isShellHost as b, client as c, closePlugin as d, installBridge as i, notifyMounted as n, onHostEvent as o, reportBack as r };
