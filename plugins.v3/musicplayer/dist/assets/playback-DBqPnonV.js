import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { c as client } from './_plugin-vue_export-helper-BGDhcPVA.js';

/**
 * 网页播放调音：在音频源和分析器之间串入 1~16 段 BiquadFilter。
 * 只影响浏览器里解码的声音；投送到设备时音频不在浏览器解码，无法生效。
 */

const BAND_COUNTS = [1, 2, 3, 5, 7, 10, 16];
const MAX_GAIN = 12;
const DEFAULT_BANDS = 10;

const peaking = (freq, q) => ({ freq, type: 'peaking', q });

// 频率点固定下来：不同段数之间切换时用户能对上大致位置
const LAYOUTS = {
  1: [peaking(1000, 0.7)],
  2: [{ freq: 200, type: 'lowshelf' }, { freq: 4000, type: 'highshelf' }],
  3: [
    { freq: 200, type: 'lowshelf' },
    peaking(1000, 1),
    { freq: 4000, type: 'highshelf' },
  ],
  5: [60, 250, 1000, 4000, 12000].map((freq) => peaking(freq, 1.0)),
  7: [60, 150, 400, 1000, 2400, 6000, 15000].map((freq) => peaking(freq, 1.1)),
  10: [31, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000].map((freq) => peaking(freq, 1.3)),
  16: [25, 40, 63, 100, 160, 250, 400, 630, 1000, 1600, 2500, 4000, 6300, 10000, 16000, 20000]
    .map((freq) => peaking(freq, 2.0)),
};

function bandLayout(count) {
  return LAYOUTS[normalizeBands(count)]
}

function normalizeBands(count) {
  const value = Number(count) || DEFAULT_BANDS;
  return BAND_COUNTS.includes(value) ? value : DEFAULT_BANDS
}

function flatGains(count) {
  return new Array(normalizeBands(count)).fill(0)
}

/**
 * 软削波曲线：0.7 以下完全线性（不改变正常声音），0.7~1 用斜率从 1 平滑降到 0 的三次曲线压到 1.0。
 * 关键是拐点处斜率必须是 1 且全程 ≤1：上一版用 tanh 归一化，拐点斜率 2.07，
 * 反而把 0.7~0.95 的信号放大了，才会出现「只加 1dB 也滋滋」。
 */
function makeSoftClipCurve() {
  const size = 4096;
  const curve = new Float32Array(size);
  const knee = 0.7;
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1;
    const a = Math.abs(x);
    if (a <= knee) {
      curve[i] = x;
    } else {
      // u+u²-u³：f(0)=0、f'(0)=1、f(1)=1、f'(1)=0，单调且不放大
      const u = Math.min(1, (a - knee) / (1 - knee));
      const y = knee + (1 - knee) * (u + u * u - u * u * u);
      curve[i] = x < 0 ? -y : y;
    }
  }
  return curve
}

/**
 * 建一条 EQ 链：input → preamp → 滤波器… → 软削波 → output。
 * output 由调用方接到分析器/输出增益上。
 */
function createEqualizer(ctx, input) {
  const output = ctx.createGain();
  const preamp = ctx.createGain();
  // 末级软削波：只处理越过 0.7 的峰值，正常电平完全不参与
  const shaper = ctx.createWaveShaper();
  shaper.curve = makeSoftClipCurve();
  // 4 倍过采样，避免非线性产生的高频镜像变成“滋滋”声
  shaper.oversample = '4x';
  let filters = [];
  let layoutCount = 0;
  let enabled = true;
  let gains = [];
  let manualPreamp = 0;
  let autoPreamp = true;

  const smooth = (param, value) => {
    try {
      param.setTargetAtTime(value, ctx.currentTime, 0.03);
    } catch {
      param.value = value;
    }
  };

  /** 自动 headroom：按最大提升量再多留 1.5dB，保证提升后峰值离 0dBFS 有余量。 */
  function applyPreamp() {
    let compensation = 0;
    if (autoPreamp && gains.length) {
      const maxBoost = Math.max(0, ...gains.map((value) => Number(value) || 0));
      if (maxBoost > 0) compensation = -(maxBoost + 1.5);
    }
    const db = compensation + (Number(manualPreamp) || 0);
    smooth(preamp.gain, enabled ? Math.pow(10, db / 20) : 1);
  }

  /**
   * 路由入口/出口：调音关闭时直接把输入接到 output，
   * 把滤波器与 4x 过采样削波器整条链从音频图里摘掉。
   * 手机锁屏/后台时这条链的 CPU 才是 underrun 爆音的主要来源。
   */
  function route() {
    try {
      input.disconnect();
    } catch {
      /* 忽略 */
    }
    try {
      shaper.disconnect();
    } catch {
      /* 忽略 */
    }
    if (enabled) {
      input.connect(preamp);
      shaper.connect(output);
    } else {
      input.connect(output);
    }
  }

  function rebuild(count) {
    // 先断开旧链再按新段数接上，输出节点保持不变，切换段数不会中断播放
    try {
      input.disconnect();
    } catch {
      /* 忽略 */
    }
    try {
      preamp.disconnect();
    } catch {
      /* 忽略 */
    }
    try {
      shaper.disconnect();
    } catch {
      /* 忽略 */
    }
    for (const filter of filters) {
      try {
        filter.disconnect();
      } catch {
        /* 忽略 */
      }
    }
    filters = [];
    layoutCount = normalizeBands(count);
    let node = preamp;
    for (const band of bandLayout(layoutCount)) {
      const filter = ctx.createBiquadFilter();
      filter.type = band.type;
      filter.frequency.value = band.freq;
      if (filter.type === 'peaking') filter.Q.value = band.q || 1;
      filter.gain.value = 0;
      node.connect(filter);
      node = filter;
      filters.push(filter);
    }
    node.connect(shaper);
    route();
  }

  rebuild(DEFAULT_BANDS);

  return {
    output,
    get bands() {
      return layoutCount
    },
    setBands(count, nextGains) {
      const next = normalizeBands(count);
      if (next !== layoutCount) rebuild(next);
      this.setGains(nextGains);
    },
    setGains(nextGains) {
      gains = Array.isArray(nextGains) ? nextGains.map((value) => Number(value) || 0) : [];
      filters.forEach((filter, index) => {
        const raw = Number(gains[index]) || 0;
        const value = Math.max(-MAX_GAIN, Math.min(MAX_GAIN, raw));
        smooth(filter.gain, enabled ? value : 0);
      });
      applyPreamp();
    },
    setPreamp(db) {
      manualPreamp = Number(db) || 0;
      applyPreamp();
    },
    setAutoPreamp(flag) {
      autoPreamp = !!flag;
      applyPreamp();
    },
    setEnabled(next) {
      enabled = !!next;
      if (!enabled) {
        filters.forEach((filter) => smooth(filter.gain, 0));
        smooth(preamp.gain, 1);
        route();
        return
      }
      // 先把滤波器/前级设到目标值，再接入链路，避免用上一组参数瞬间出声
      filters.forEach((filter, index) => {
        const raw = Number(gains[index]) || 0;
        smooth(filter.gain, Math.max(-MAX_GAIN, Math.min(MAX_GAIN, raw)));
      });
      applyPreamp();
      route();
    },
  }
}

/**
 * 原生音频桥接：MoviePilot App 插件 SDK（hostSdk.native.audio）。
 *
 * 只有 App 容器会注入 hostSdk；普通网页里所有函数都安全地返回空值，
 * playback.js 据此回落到原来的 <audio> + Web Audio 链路。
 */

let sdk = null;

function setHostSdk(value) {
  sdk = value || null;
}

function nativeAudio() {
  try {
    return sdk?.native?.audio || null
  } catch {
    return null
  }
}

/** 是否具备原生播放能力。 */
function hasNativeAudio() {
  try {
    if (sdk?.supports?.('native.audio.play')) return true
    return typeof nativeAudio()?.play === 'function'
  } catch {
    return false
  }
}

/** 是否支持原生播放期实时频谱（App 2.0.7+ / SDK 3.2.15+）。 */
function supportsNativeSpectrum() {
  try {
    if (sdk?.supports?.('native.audio.spectrum')) return true
    return typeof nativeAudio()?.setSpectrum === 'function'
  } catch {
    return false
  }
}

/** 动态开关原生频谱（播放中途也能调），返回宿主结果（含 spectrumActive）。 */
async function nativeSetSpectrum(options) {
  try {
    const res = await nativeAudio()?.setSpectrum?.(options);
    return res && typeof res === 'object' ? res : true
  } catch {
    return false
  }
}

/**
 * 请求/查询麦克风权限：Android 原生频谱（Visualizer）依赖 RECORD_AUDIO，
 * iOS 不需要；宿主演进前（无 checkPermission）按未授权处理。
 */
async function requestMicrophoneAccess() {
  try {
    const device = sdk?.native?.device;
    if (typeof device?.checkPermission !== 'function') return false
    const res = await device.checkPermission('microphone', { request: true });
    return String(res?.status || '') === 'granted'
  } catch {
    return false
  }
}

/** 是否支持读取/控制系统媒体音量。 */
function supportsSystemVolume() {
  try {
    if (sdk?.supports?.('native.audio.systemVolume')) return true
    return typeof nativeAudio()?.setSystemVolume === 'function'
  } catch {
    return false
  }
}

async function nativeGetSystemVolume() {
  try {
    const data = await nativeAudio()?.getSystemVolume?.();
    return data && typeof data === 'object' ? data : null
  } catch {
    return null
  }
}

async function nativeSetSystemVolume(value, muted = false) {
  try {
    await nativeAudio()?.setSystemVolume?.({
      volume: Math.min(1, Math.max(0, Number(value) || 0)),
      muted: !!muted,
    });
    return true
  } catch {
    return false
  }
}

async function nativePlay(options) {
  const audio = nativeAudio();
  if (!audio?.play) return false
  const result = await audio.play(options);
  return result && typeof result === 'object' ? result : true
}

async function nativePause() {
  await nativeAudio()?.pause?.();
}

async function nativeResume() {
  await nativeAudio()?.resume?.();
}

async function nativeSeek(ms) {
  await nativeAudio()?.seek?.(Math.max(0, Math.round(Number(ms) || 0)));
}

async function nativeStop() {
  await nativeAudio()?.stop?.();
}

async function nativeSetVolume(value) {
  await nativeAudio()?.setVolume?.(Math.min(1, Math.max(0, Number(value) || 0)));
}

async function nativeSetNowPlaying(info) {
  await nativeAudio()?.setNowPlaying?.(info);
}

async function nativeClearNowPlaying() {
  await nativeAudio()?.clearNowPlaying?.();
}

async function nativeStatus() {
  try {
    return (await nativeAudio()?.getStatus?.()) || null
  } catch {
    return null
  }
}

/**
 * 悬浮歌词浮层（App 端新能力，接口未上线时按不支持处理）。
 *
 * 约定接口：hostSdk.shell.updateLyricOverlay(info) / hideLyricOverlay()，
 * 能力名 native.overlay.lyrics，浮层操作回推 lyric.overlayAction { actionId }。
 * 旧版 App 没有这些方法，插件据此自动隐藏「悬浮歌词」开关。
 */
function supportsLyricOverlay() {
  try {
    if (sdk?.supports?.('native.overlay.lyrics')) return true
    return typeof sdk?.shell?.updateLyricOverlay === 'function'
  } catch {
    return false
  }
}

function updateNativeLyricOverlay(info) {
  try {
    if (typeof sdk?.shell?.updateLyricOverlay !== 'function') return false
    sdk.shell.updateLyricOverlay(info);
    return true
  } catch {
    return false
  }
}

function hideNativeLyricOverlay() {
  try {
    if (typeof sdk?.shell?.hideLyricOverlay !== 'function') return false
    sdk.shell.hideLyricOverlay();
    return true
  } catch {
    return false
  }
}

/** 是否支持屏幕常亮（App 2.0.x+ 的 device.keepAwake 能力）。 */
function supportsKeepAwake() {
  try {
    return typeof sdk?.native?.device?.keepAwake === 'function'
  } catch {
    return false
  }
}

/** 请求宿主保持/释放屏幕常亮；网页端安全地返回 false。 */
function setKeepScreenOn(enabled) {
  if (!supportsKeepAwake()) return false
  try {
    sdk.native.device.keepAwake(!!enabled);
    return true
  } catch {
    return false
  }
}

/** 订阅浮层上的操作（prev / next / toggle / close），返回取消订阅函数。 */
function onNativeLyricOverlayAction(handler) {
  try {
    const shell = sdk?.shell;
    if (typeof shell?.onLyricOverlayAction === 'function') {
      const off = shell.onLyricOverlayAction(handler);
      return typeof off === 'function' ? off : () => {}
    }
  } catch {
    /* 忽略 */
  }
  return () => {}
}

/**
 * 订阅原生音频事件，返回取消订阅函数（不支持时返回空函数）。
 *
 * 注意 App shell 的 SDK 签名：
 *   native.audio.onEvent(handler)   // 只收一个参数，内部过滤 audio.*，回调收到 { event, data }
 *   native.onEvent(handler)         // 同上，不过滤
 * 之前误用 native.onEvent(name, handler)，name 被当成函数注册，导致所有监听都失效。
 */
function onNativeEvent(name, handler) {
  const target = name;
  const wrap = (evt) => {
    const type = String(evt?.event || '');
    if (type && type !== target) return
    handler(evt);
  };
  try {
    const audio = sdk?.native?.audio;
    if (typeof audio?.onEvent === 'function') {
      const off = audio.onEvent(wrap);
      return typeof off === 'function' ? off : () => {}
    }
    if (typeof sdk?.native?.onEvent === 'function') {
      const off = sdk.native.onEvent(wrap);
      return typeof off === 'function' ? off : () => {}
    }
  } catch {
    /* 忽略 */
  }
  return () => {}
}

/**
 * 全局播放内核：音频元素、队列与播放状态放在模块单例里，
 * 插件弹窗关闭、页面切换都不会中断播放。
 */
const {computed,ref,watch} = await importShared('vue');

/* ------------------------------------------------------------------ 歌词缓存 */
// 放在模块单例里：插件页最小化后组件会被卸载重建，缓存跟着模块保留，
// 重新进来先显示上次的歌词，不会先闪一下「暂无歌词」再等请求。
const LYRIC_CACHE_MAX = 40;
const lyricCache = new Map();
const lyricInflight = new Map();

/** 取已缓存的歌词（同一首歌第二次进入、悬浮歌词都用它，避免重复请求）。 */
function cachedLyrics(trackId) {
  const key = String(trackId || '');
  if (!key) return null
  const hit = lyricCache.get(key);
  if (!hit) return null
  // 命中后移到末尾，按最近使用淘汰
  lyricCache.delete(key);
  lyricCache.set(key, hit);
  return hit
}

function rememberLyrics(trackId, payload) {
  const key = String(trackId || '');
  if (!key || !payload?.lyrics) return
  lyricCache.set(key, payload);
  while (lyricCache.size > LYRIC_CACHE_MAX) {
    lyricCache.delete(lyricCache.keys().next().value);
  }
}

/**
 * 拉取歌词：同一首歌并发只发一次请求，成功结果进缓存。
 * 请求失败时返回 null，调用方可以继续沿用缓存里的旧歌词。
 */
async function fetchLyrics(api, trackId, source = '') {
  const key = String(trackId || '');
  if (!key) return null
  const running = lyricInflight.get(key);
  if (running) return running
  const task = client
    .get(api, '/lyrics', { track_id: key, ...(source ? { source } : {}) })
    .then((data) => {
      const payload = {
        lyrics: String(data?.lyrics || ''),
        translated: String(data?.translated || ''),
        source: String(data?.source || ''),
        source_label: String(data?.source_label || ''),
        synced: !!data?.synced,
      };
      if (payload.lyrics) rememberLyrics(key, payload);
      return payload
    })
    .catch(() => null)
    .finally(() => {
      lyricInflight.delete(key);
    });
  lyricInflight.set(key, task);
  return task
}

function loadVolume() {
  try {
    const value = Number(localStorage.getItem('mp_music_volume'));
    if (Number.isFinite(value) && value >= 0 && value <= 1) return value
  } catch {
    /* 忽略 */
  }
  return 0.8
}

function loadPlayMode() {
  try {
    const value = localStorage.getItem('mp_play_mode');
    if (['list', 'single', 'shuffle'].includes(value)) return value
  } catch {
    /* 忽略 */
  }
  return 'list'
}

const queue = ref([]);
const currentIndex = ref(-1);
const playing = ref(false);
const progress = ref(0);
const duration = ref(0);
/** 当前已缓冲到的秒数，用于进度条上的淡色缓冲层。 */
const buffered = ref(0);
const volume = ref(loadVolume());
const playMode = ref(loadPlayMode());
const current = computed(() => queue.value[currentIndex.value] || null);
const canNext = computed(() => queue.value.length > 1);
const mediaSessionEnabled = ref(true);
/** 直出失败、自动改用 force=1 转码时置为 true，播放页据此显示兼容转码。 */
const fallbackTranscode = ref(false);
/** 音频淡入淡出：开始/切歌时从小到大，暂停/停止时从大到小。 */
const fadeEnabled = ref(true);
const fadeSeconds = ref(1);

/* ------------------------------------------------------------------ 播放状态持久化 */
const STATE_KEY = 'mp_playback_state';
const RESUME_KEY = 'mp_playback_resume';
const QUEUE_LIMIT = 2000;
// 重新打开页面后首次播放时，从上次退出位置继续
let pendingResume = null;
let saveTimer = 0;
let lastSaveAt = 0;
const TRACK_FIELDS = [
  'id', 'source', 'source_id', 'title', 'title_zh', 'artist', 'album', 'album_key',
  'duration', 'cover_url', 'codec', 'lossless', 'bit_depth', 'sample_rate',
  'channels', 'bitrate', 'size', 'stream_url', 'stream_base', 'quality', 'quality_level',
  // 网易云「喜欢」状态：最小化后迷你条要靠它显示爱心
  'liked',
];

function snapshotTrack(track) {
  if (!track?.id) return null
  const copy = {};
  for (const key of TRACK_FIELDS) {
    const value = track[key];
    if (value !== undefined && value !== null && value !== '') copy[key] = value;
  }
  return copy
}

/** 队列结构变化时保存一份快照（含当前索引）。 */
function persistQueue() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = 0;
  }
  try {
    if (!queue.value.length) {
      localStorage.removeItem(STATE_KEY);
      return
    }
    localStorage.setItem(
      STATE_KEY,
      JSON.stringify({
        queue: queue.value.slice(0, QUEUE_LIMIT).map(snapshotTrack).filter(Boolean),
        index: currentIndex.value,
        playMode: playMode.value,
        saved_at: Date.now(),
      }),
    );
  } catch {
    /* 存储不可用时忽略 */
  }
}

/** 进度单独存一份轻量记录，避免每次 timeupdate 重写整个队列。 */
function persistResume() {
  lastSaveAt = Date.now();
  try {
    const track = current.value;
    if (!track?.id) {
      localStorage.removeItem(RESUME_KEY);
      return
    }
    localStorage.setItem(
      RESUME_KEY,
      JSON.stringify({ id: String(track.id), progress: Number(progress.value) || 0 }),
    );
  } catch {
    /* 忽略 */
  }
}

/** 立即把当前进度落盘（原生容器回收 WebView 前调用）。 */
function saveProgressNow() {
  persistResume();
}

function schedulePersist() {
  if (saveTimer) return
  saveTimer = setTimeout(persistQueue, 600);
}

/** 清除播放时删掉本地恢复点，避免重进又出现旧歌。 */
function clearPlaybackState() {
  pendingResume = null;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = 0;
  }
  try {
    localStorage.removeItem(STATE_KEY);
    localStorage.removeItem(RESUME_KEY);
  } catch {
    /* 忽略 */
  }
}

/** 启动时恢复上次的队列与进度：只恢复界面状态，不自动播放。 */
function restorePlaybackState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return
    const data = JSON.parse(raw);
    const items = Array.isArray(data?.queue) ? data.queue.filter((item) => item?.id) : [];
    if (!items.length) return
    queue.value = items;
    currentIndex.value = Math.min(Math.max(0, Number(data.index) || 0), items.length - 1);
    if (['list', 'single', 'shuffle'].includes(data.playMode)) playMode.value = data.playMode;
    const track = items[currentIndex.value];
    try {
      const resume = JSON.parse(localStorage.getItem(RESUME_KEY) || 'null');
      if (resume && String(resume.id) === String(track.id)) {
        const seconds = Math.max(0, Number(resume.progress) || 0);
        progress.value = seconds;
        duration.value = Number(track.duration) || 0;
        if (seconds > 0.5) pendingResume = { id: String(track.id), seconds };
      }
    } catch {
      /* 忽略 */
    }
  } catch {
    /* 忽略 */
  }
}

let audioEl = null;
let bundle = null;
let bundleTried = false;
let forceTried = false;
let toastHandler = null;
let castRouter = null;
let mediaSessionReady = false;
// 调音状态：音频链还没建好时先记下来，链建好后再写入
let eqNode = null;
const eqState = { enabled: false, bands: DEFAULT_BANDS, gains: [], preamp: 0, auto: true };
// 淡入淡出增益系数（0~1），与用户音量相乘
let fadeGain = 1;
let fadeTarget = 1;
let fadeRaf = 0;
let fadeCancel = null;
let playSeq = 0;
// 播放/暂停抢答：只让最后一次用户操作生效
let controlSeq = 0;
// 加载看门狗：在线音频源卡住时不会触发 error，只能靠超时兜底
let stallTimer = 0;
// 连续自动跳过计数：避免一整个歌单都放不了时无限往下跳
let autoFailCount = 0;
let failureSeq = -1;
// 当前会话是否走 App 原生音频；Web 端始终为 false
let nativeActive = false;
// 原生事件取消函数：组件重建时先全部解绑再重新订阅
let nativeOffList = [];
/** 界面据此判断“调音不可用”。 */
const nativePlaying = ref(false);
/** 原生实时频谱是否已挂载（App 2.0.7+，Android 需 RECORD_AUDIO）。 */
const nativeSpectrumActive = ref(false);
/** 原生频谱最新一帧：fft 为 0~255 幅度，left/right 为 0~1 电平。 */
const nativeSpectrum = { fft: null, left: 0, right: 0, at: 0 };
function getNativeSpectrum() {
  return nativeSpectrum.fft ? nativeSpectrum : null
}

/**
 * 播放中途开启原生频谱。
 * 典型场景：插件重载/升级后原生播放还在继续（没有重新走 play），
 * 或用户刚授予麦克风权限，需要立即 setSpectrum 激活。
 */
async function activateNativeSpectrum() {
  if (!nativeActive || !supportsNativeSpectrum()) return false
  const res = await nativeSetSpectrum({ enabled: true, bands: 192, intervalMs: 50 });
  if (res && res.spectrumActive !== false) {
    nativeSpectrumActive.value = true;
    return true
  }
  return nativeSpectrumActive.value
}
/** 系统媒体音量是否可读写（App 2.0.7+）。 */
const systemVolumeActive = ref(false);
let systemVolumeAt = 0;
let systemVolumePushing = false;
// 最近一次用户发起的播放/暂停意图：用来丢弃命令之后才到达的反向旧状态事件
let desiredPlaying = null;
let desiredPlayingAt = 0;

// 网页滑杆改动后同步到系统媒体音量；音量键改动由 audio.systemVolume 推回 volume
watch(volume, (value) => {
  if (!systemVolumeActive.value) return
  if (Date.now() - systemVolumeAt < 300) return
  if (!nativeActive) return
  systemVolumeAt = Date.now();
  systemVolumePushing = true;
  nativeSetSystemVolume(value, value <= 0.001).finally(() => {
    systemVolumePushing = false;
  });
});

function clearStallWatch() {
  if (stallTimer) {
    clearTimeout(stallTimer);
    stallTimer = 0;
  }
}

/** 播放失败统一出口：提示歌名、标记不可用、连播时自动跳到下一首。 */
function handlePlayFailure(seq, track, reason) {
  clearStallWatch();
  if (failureSeq === seq) return
  failureSeq = seq;
  if (track && typeof track === 'object') track.unavailable = true;
  const title = track?.title_zh || track?.title || '这首歌曲';
  notify(`《${title}》无法播放${reason ? `（${reason}）` : ''}`);
  autoFailCount += 1;
  if (autoFailCount > 3) {
    autoFailCount = 0;
    return
  }
  if (queue.value.length > 1) {
    setTimeout(() => {
      // 期间用户已经切歌就不再插手
      if (current.value?.id === track?.id) next(true);
    }, 800);
  }
}

/** 音频卡在“没有任何媒体信息”超过 6 秒就按失败处理。 */
function armStallWatch(seq, track) {
  clearStallWatch();
  stallTimer = setTimeout(() => {
    stallTimer = 0;
    const el = audioEl;
    if (seq !== playSeq || !el || !track) return
    if (el.dataset.trackId !== String(track.id)) return
    // 已经拿到元数据或已经在播，说明只是慢，不算失败
    if (el.readyState >= 1 || !el.paused) return
    handlePlayFailure(seq, track, '音频源没有响应');
  }, 6000);
}

/** 把插件内的流地址转成原生 apiPath（App 会代加鉴权）。 */
function nativeApiPath(track) {
  const raw = String(track?.stream_url || '');
  if (!raw) return ''
  if (/^https?:/i.test(raw)) {
    try {
      const url = new URL(raw);
      return `${url.pathname}${url.search}`
    } catch {
      return raw
    }
  }
  const base = client.apiBase();
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  if (/^https?:/i.test(base)) {
    try {
      return `${new URL(base).pathname.replace(/\/$/, '')}${path}`
    } catch {
      /* 落到底部分支 */
    }
  }
  return `${String(base).replace(/\/$/, '')}${path}`
}

/**
 * App shell 的 device.event 结构是 { event, data }，
 * 上层 SDK 会把整个对象透传给监听器，所以数据在 ev.data 里。
 * 这里同时兼容直接给 data 的实现。
 */
function nativeEventData(ev) {
  if (ev && typeof ev === 'object' && ev.data && typeof ev.data === 'object') return ev.data
  return ev && typeof ev === 'object' ? ev : {}
}

/** 封面地址：原生侧要绝对 URL 才能下载，拿不到就把相对路径丢掉。 */
function nativeArtworkUrl(path) {
  if (!path) return undefined
  const url = client.assetUrl(path);
  if (/^https?:\/\//i.test(url)) return url
  const base = window.MoviePilotAPI?.defaults?.baseURL;
  if (base && /^https?:\/\//i.test(base)) {
    try {
      return new URL(url, base).href
    } catch {
      return undefined
    }
  }
  return undefined
}

/** 原生音频播放当前曲目：进度、状态由宿主事件回推。 */
async function playNative(track, resumeAt = 0) {
  const startMs = Math.max(0, Math.round((Number(resumeAt) || 0) * 1000));
  progress.value = startMs / 1000;
  duration.value = Number(track.duration) || 0;
  buffered.value = 0;
  failureSeq = -1;
  nativeActive = true;
  nativePlaying.value = true;
  clearStallWatch();
  // 原生播放时不要写 Web MediaSession：WebView 也注册一份的话，
  // 系统通知栏可能出现两条媒体通知，点卡片还会跳到 WebView 地址。
  clearWebMediaSession();
  try {
    const started = await nativePlay({
      apiPath: nativeApiPath(track),
      // 杀进程后重进：从上次落盘的位置继续（App 宿主按此定位）
      startPositionMs: startMs,
      title: track.title_zh || track.title || '',
      artist: track.artist || '',
      album: track.album || '',
      artworkUrl: nativeArtworkUrl(track.cover_url),
      durationMs: Math.max(0, Math.round((Number(track.duration) || 0) * 1000)),
      // 原生音量与网页滑杆保持同一份值；切歌前淡出会把它降到 0，这里负责还原
      volume: Math.min(1, Math.max(0, Number(volume.value) || 0)),
      // App 2.0.7+：随播放开启实时频谱（Android 需要 RECORD_AUDIO，未授权会回 spectrumActive=false）
      ...(supportsNativeSpectrum()
        ? { spectrum: { enabled: true, bands: 192, intervalMs: 50 } }
        : {}),
      // 传 title 时 App 会自动注册系统状态栏 / 锁屏播控
      showInStatusBar: true,
    });
    if (!started) {
      nativeActive = false;
      nativePlaying.value = false;
      // 不在这里提示失败：外层会回落到 <audio> 网页播放，两边都不行再统一报错
      return false
    }
    nativeSpectrumActive.value = supportsNativeSpectrum() && started.spectrumActive !== false;
    nativeSpectrum.fft = null;
    playing.value = true;
    // play 时状态栏的上一首/下一首被 App 固定为 false，这里补一次完整信息
    syncNowPlaying();
    return true
  } catch (err) {
    nativeActive = false;
    nativePlaying.value = false;
    // 原生通道异常（如宿主会话已失效）也交给外层回落网页播放，避免整首放不出来
    return false
  }
}

/**
 * 原生播放的快速淡出后执行动作（用于状态栏/锁屏的上一首、下一首）。
 * 原生音频在宿主解码，Web Audio 的淡出管不到它，只能按帧下发 setVolume。
 */
function nativeFadeThen(action) {
  if (!nativeActive) {
    action();
    return
  }
  const total = fadeMs(0.2) || 120;
  const startVolume = Math.min(1, Math.max(0, Number(volume.value) || 0));
  const steps = Math.max(3, Math.round(total / 40));
  let step = 0;
  const tick = () => {
    step += 1;
    const ratio = 1 - step / steps;
    nativeSetVolume(startVolume * Math.max(0, ratio)).catch(() => {});
    if (step < steps) {
      setTimeout(tick, total / steps);
      return
    }
    action();
    // 切歌后 playNative 会按 volume 重新下发音量；这里兜底一次防止停在中途
    setTimeout(() => {
      if (nativeActive) nativeSetVolume(startVolume).catch(() => {});
    }, 400);
  };
  tick();
}

/**
 * App 容器里注入 hostSdk 并绑定进度 / 状态 / 锁屏遥控事件。
 * 返回是否具备原生播放能力；Web 端调用无副作用。
 */
function initNativeAudio(hostSdk) {  setHostSdk(hostSdk);
  if (!hasNativeAudio()) return false
  // App shell 在 plugin.unmount 时会清空 device 事件监听，
  // 组件重建后必须重新订阅，否则进度/状态事件全都收不到。
  while (nativeOffList.length) {
    try {
      nativeOffList.pop()();
    } catch {
      /* 忽略 */
    }
  }
  nativeOffList.push(onNativeEvent('audio.play.progress', (ev) => {
    if (!nativeActive) return
    nativePlaying.value = true;
    const data = nativeEventData(ev);
    if (typeof data.positionMs === 'number') progress.value = data.positionMs / 1000;
    if (typeof data.durationMs === 'number' && data.durationMs > 0) duration.value = data.durationMs / 1000;
    if (typeof data.bufferedMs === 'number') buffered.value = data.bufferedMs / 1000;
    // 原生播放也每 10 秒落一次进度：直接杀掉 App 时 plugin.unmount 不一定触发，
    // 不存的话下次进来就回到开头（用户会以为「没保存记录」）
    if (playing.value && Date.now() - lastSaveAt > 10000) persistResume();
  }));
  nativeOffList.push(onNativeEvent('audio.play.state', (ev) => {
    const data = nativeEventData(ev);
    const state = String(data.state || '');
    if (!nativeActive) {
      // 插件重载/升级后原生播放可能还在继续：让宿主事件把 nativeActive 补回来，
      // 否则暂停事件会被直接丢掉，界面一直以为还在播放（黑胶停不下来）
      if (!data.playbackId || !['playing', 'paused', 'buffering', 'loading'].includes(state)) return
      nativeActive = true;
    }
    // 用户刚点过播放/暂停时，忽略命令之后才到达的反向旧事件，避免界面被拉回播放态
    if (desiredPlaying !== null && Date.now() - desiredPlayingAt < 800) {
      const conflict = (state === 'playing' && desiredPlaying === false)
        || (state === 'paused' && desiredPlaying === true);
      if (conflict) return
      desiredPlaying = null;
    }
    if (typeof data.positionMs === 'number') progress.value = data.positionMs / 1000;
    if (typeof data.durationMs === 'number' && data.durationMs > 0) duration.value = data.durationMs / 1000;
    if (state === 'playing') {
      // 关键：暂停→再播放后必须把「原生输出」重新置为 true。
      // 之前只改 playing，nativePlaying 停在 false，界面会误判成网页播放：
      // 歌词去读 <audio>（0 秒）而卡在开头，频谱/VU 菜单也会重新出现。
      nativePlaying.value = true;
      playing.value = true;
      autoFailCount = 0;
    } else if (state === 'buffering' || state === 'loading') {
      // App 2.0.10+：缓冲/未出声期间 positionMs 被钉住、不再推进，
      // 这里保持「正在播放」的界面（黑胶继续转），只让宿主决定时间轴
      nativePlaying.value = true;
      playing.value = true;
    } else if (state === 'paused') {
      nativePlaying.value = true;
      playing.value = false;
    } else if (state === 'stopped') {
      nativeActive = false;
      nativePlaying.value = false;
      playing.value = false;
    } else if (state === 'ended') {
      playing.value = false;
      next(true);
    } else if (state === 'error') {
      handlePlayFailure(playSeq, current.value, '原生播放失败');
    }
    syncNowPlaying();
  }));
  nativeOffList.push(onNativeEvent('audio.play.spectrum', (ev) => {
    if (!nativeActive) return
    const data = nativeEventData(ev);
    const fft = Array.isArray(data.fft) ? data.fft : null;
    if (fft && fft.length) {
      const buffer = new Uint8Array(fft.length);
      for (let i = 0; i < fft.length; i++) {
        buffer[i] = Math.max(0, Math.min(255, Number(fft[i]) || 0));
      }
      nativeSpectrum.fft = buffer;
    }
    if (typeof data.left === 'number') nativeSpectrum.left = Math.max(0, Math.min(1, data.left / 255));
    if (typeof data.right === 'number') nativeSpectrum.right = Math.max(0, Math.min(1, data.right / 255));
    nativeSpectrum.at = Date.now();
    nativeSpectrumActive.value = true;
  }));
  nativeOffList.push(onNativeEvent('audio.systemVolume', (ev) => {
    if (systemVolumePushing) return
    const data = nativeEventData(ev);
    const percent = Number(data?.percent);
    const raw = Number.isFinite(percent) ? percent / 100 : Number(data?.volume);
    if (!Number.isFinite(raw)) return
    systemVolumeAt = Date.now();
    volume.value = Math.min(1, Math.max(0, raw));
  }));
  nativeOffList.push(onNativeEvent('audio.remoteCommand', (ev) => {
    const data = nativeEventData(ev);
    const command = String(data.command || '');
    // 投送时通知栏/锁屏的按钮要交给 DLNA 设备，不能落到本机播放内核
    if (command === 'next' || command === 'previous') {
      if (castHandled(command === 'next' ? 'next' : 'prev')) return
      // 状态栏/锁屏的上下首以前直接调原生切歌，是硬切；这里先快速淡出再切，
      // 和插件内上一首/下一首相位一致
      nativeFadeThen(() => (command === 'next' ? next() : prev()));
    } else if (command === 'togglePlayPause') {
      if (castHandled(playing.value ? 'pause' : 'play')) return
      toggle();
    } else if (command === 'play') {
      if (castHandled('play')) return
      resumeWithFade();
    } else if (command === 'pause') {
      if (castHandled('pause')) return
      pauseWithFade();
    } else if (command === 'stop') {
      if (castHandled('stop')) return
      stop();
    } else if (command === 'seek' && typeof data.positionMs === 'number') {
      if (castHandled('seek', data.positionMs / 1000)) return
      seekTo(data.positionMs / 1000);
    } else if (command === 'toggleLike') {
      if (nativeLikeHandler) nativeLikeHandler();
    } else if (command === 'custom') {
      if (nativeActionHandler && data.actionId) nativeActionHandler(String(data.actionId));
    }
  }));
  // App 2.0.7+：读一次系统媒体音量，让滑杆与手机音量键对齐
  if (supportsSystemVolume()) {
    systemVolumeActive.value = true;
    nativeGetSystemVolume().then((data) => {
      if (!data) return
      const percent = Number(data.percent);
      const muted = !!data.muted;
      const raw = Number.isFinite(percent)
        ? percent / 100
        : (Number.isFinite(Number(data.volume)) ? Number(data.volume) : NaN);
      if (!Number.isFinite(raw)) return
      systemVolumeAt = Date.now();
      volume.value = muted ? 0 : Math.min(1, Math.max(0, raw));
    }).catch(() => {});
  }
  return true
}

/** 把当前曲目与队列能力同步到系统状态栏（上一首/下一首/拖动进度/歌词/红心）。 */
function syncNowPlaying() {
  const track = current.value;
  if (!nativeActive || !track) return
  const payload = {
    title: track.title_zh || track.title || '未在播放',
    artist: track.artist || '',
    album: track.album || '',
    artworkUrl: nativeArtworkUrl(track.cover_url),
    durationMs: Math.max(0, Math.round((Number(duration.value) || Number(track.duration) || 0) * 1000)),
    positionMs: Math.max(0, Math.round((Number(progress.value) || 0) * 1000)),
    isPlaying: !!playing.value,
    rate: 1,
    canNext: canNext.value,
    canPrevious: queue.value.length > 1,
    canSeek: true,
    ...nowPlayingExtra,
  };
  // 歌词时间轴整份只在切歌/歌词就绪时传一次，避免每个状态事件都重发大数组
  if (pendingLyricLines) {
    payload.lyricLines = pendingLyricLines;
    pendingLyricLines = null;
  }
  nativeSetNowPlaying(payload).catch(() => {});
}

let nowPlayingExtra = {};
let pendingLyricLines = null;
let nativeLikeHandler = null;
let nativeActionHandler = null;

/**
 * 更新状态栏附加信息（当前歌词行、红心状态、歌词时间轴）。
 * App 2.0.6+ 的 audio.setNowPlaying 支持 lyrics / lyricLines / liked / customActions。
 */
function setNativeNowPlayingExtra(extra) {
  if (!extra || typeof extra !== 'object') return
  const { lyricLines, ...rest } = extra;
  nowPlayingExtra = { ...nowPlayingExtra, ...rest };
  if (Array.isArray(lyricLines)) pendingLyricLines = lyricLines;
  if (nativeActive) syncNowPlaying();
}

/** 状态栏红心按钮被点击时回调界面层（写接口 + 刷新 UI）。 */
function setNativeLikeHandler(handler) {
  nativeLikeHandler = typeof handler === 'function' ? handler : null;
}

/** 状态栏自定义动作按钮被点击时回调界面层（如切换播放模式）。 */
function setNativeActionHandler(handler) {
  nativeActionHandler = typeof handler === 'function' ? handler : null;
}

/**
 * 从原生侧拉一次当前播放状态。
 * 切后台再回前台、或 WebView 重建后，前端 ref 可能已经归零，需要主动补回来。
 */
async function syncNativeStatus() {
  if (!hasNativeAudio()) return false
  const status = await nativeStatus();
  if (!status) return false
  const state = String(status.state || '');
  if (!status.playbackId && state !== 'playing' && state !== 'paused') return false
  nativeActive = true;
  const isPlaying = state === 'playing';
  // 暂停也仍然算「原生输出」：否则界面会退化成网页播放分支，
  // 歌词去读 <audio>（0 秒）卡在开头，频谱/VU 菜单也会重新出现
  nativePlaying.value = state !== 'stopped' && state !== 'idle' && state !== 'error';
  playing.value = isPlaying;
  if (typeof status.positionMs === 'number') progress.value = status.positionMs / 1000;
  if (typeof status.durationMs === 'number' && status.durationMs > 0) {
    duration.value = status.durationMs / 1000;
  }
  // 插件重载/升级时原生播放可能还在继续，补开一次频谱，避免界面误判成不支持
  if (nativePlaying.value && supportsNativeSpectrum() && !nativeSpectrumActive.value) {
    activateNativeSpectrum().catch(() => {});
  }
  syncNowPlaying();
  return true
}

/** 组件注册轻提示，播放内核不直接依赖界面。 */
function setToastHandler(handler) {
  toastHandler = typeof handler === 'function' ? handler : null;
}

let pluginApi = null;

/** 组件挂载时注入宿主 axios 实例，用来刷新过期的音频流地址。 */
function setPluginApi(api) {
  pluginApi = api || null;
}

/**
 * 判断流地址里的 ticket 是否已过期。
 * ticket 是 base64url 的「payload|expire|signature」，expire 是秒级时间戳。
 */
function streamUrlExpired(url) {
  const text = String(url || '');
  if (!text) return true
  const match = text.match(/[?&]ticket=([^&]+)/);
  if (!match) return false
  try {
    const raw = decodeURIComponent(match[1]);
    const padded = raw + '='.repeat((4 - (raw.length % 4)) % 4);
    const decoded = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
    const parts = decoded.split('|');
    const expire = Number(parts[parts.length - 2]);
    if (!Number.isFinite(expire)) return false
    // 留 30 秒余量，避免刚好在播放途中过期
    return expire - 30 < Date.now() / 1000
  } catch {
    return false
  }
}

/** 重新向后端换取可用的播放地址（本地曲目与网易云曲目都支持）。 */
async function refreshTrackStreamUrl(track) {
  if (!track?.id) return false
  try {
    const data = await client.get(pluginApi, '/tracks', { ids: track.id });
    const item = (data?.items || []).find((row) => String(row.id) === String(track.id));
    if (!item?.stream_url) return false
    track.stream_url = item.stream_url;
    if (item.stream_base) track.stream_base = item.stream_base;
    if (Number(item.duration) > 0) track.duration = item.duration;
    return true
  } catch {
    return false
  }
}

/**
 * 注册投送路由：返回 true 表示该动作已交给 DLNA，
 * 组件卸载后处理器会自动回落到网页播放。
 */
function setCastRouter(handler) {
  castRouter = typeof handler === 'function' ? handler : null;
}

function castHandled(action, value) {
  if (!castRouter) return false
  try {
    return !!castRouter(action, value)
  } catch {
    return false
  }
}

function notify(message) {
  if (!message || !toastHandler) return
  try {
    toastHandler(message);
  } catch {
    /* 忽略 */
  }
}

/** 应用音量：用户音量 × 淡入淡出系数。接了分析器后走 WebAudio 增益，保证频谱电平不受音量影响。 */
function masterGainValue() {
  return Math.max(0, Math.min(1, volume.value * fadeGain))
}

function applyGain() {
  if (!audioEl) return
  const value = masterGainValue();
  if (bundle?.output) {
    audioEl.volume = 1;
    // 平滑过渡：刚从元素直出切到 Web Audio 时，硬赋值会出现「噗」的爆音
    try {
      bundle.output.gain.setTargetAtTime(value, bundle.ctx.currentTime, 0.06);
    } catch {
      bundle.output.gain.value = value;
    }
  } else {
    audioEl.volume = value;
  }
}

/** 按设置更新淡入淡出；关闭时立即恢复满增益。 */
function setFadeSettings(enabled, seconds) {
  fadeEnabled.value = enabled !== false;
  const value = Number(seconds);
  if (Number.isFinite(value)) fadeSeconds.value = Math.max(0.2, Math.min(5, value));
  if (!fadeEnabled.value) {
    cancelAnimationFrame(fadeRaf);
    if (fadeCancel) {
      fadeCancel();
      fadeCancel = null;
    }
    fadeGain = 1;
    applyGain();
  }
}

/** 淡入淡出时长（毫秒），multiplier 用于切歌时缩短淡出。 */
function fadeMs(multiplier = 1) {
  if (!fadeEnabled.value) return 0
  return Math.max(0, fadeSeconds.value * 1000 * multiplier)
}

/** 把增益平滑过渡到目标值；返回 Promise，被新的过渡打断时也会释放。 */
function fadeTo(target, ms) {
  fadeTarget = target;
  cancelAnimationFrame(fadeRaf);
  if (fadeCancel) {
    const cancel = fadeCancel;
    fadeCancel = null;
    cancel();
  }
  // 后台标签页的 rAF 会被完全暂停：直接跳变，避免切歌/暂停卡在淡出中途
  if (!fadeEnabled.value || ms <= 0 || document.hidden) {
    fadeGain = target;
    applyGain();
    return Promise.resolve()
  }
  const start = fadeGain;
  const startedAt = performance.now();
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return
      settled = true;
      fadeCancel = null;
      resolve();
    };
    fadeCancel = finish;
    const tick = (now) => {
      const progress = Math.min(1, (now - startedAt) / ms);
      fadeGain = start + (target - start) * progress;
      applyGain();
      if (progress < 1) fadeRaf = requestAnimationFrame(tick);
      else finish();
    };
    fadeRaf = requestAnimationFrame(tick);
  })
}

// 页面切到后台时立即结束正在进行的淡入淡出，保证暂停/切歌能继续执行
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !fadeCancel) return
    cancelAnimationFrame(fadeRaf);
    const cancel = fadeCancel;
    fadeCancel = null;
    fadeGain = fadeTarget;
    applyGain();
    if (cancel) cancel();
  });
}

// 音量同步：网页走元素增益，App 原生播放走原生音量
watch(volume, (value) => {
  if (nativeActive) {
    nativeSetVolume(value).catch(() => {});
    return
  }
  applyGain();
});

watch(playMode, (value) => {
  try {
    localStorage.setItem('mp_play_mode', value);
  } catch {
    /* 忽略 */
  }
});

// 恢复上次播放状态（只恢复队列与进度，不自动播放）
restorePlaybackState();
watch([queue, currentIndex], schedulePersist, { deep: true });
// 暂停时立即落盘，保证退出后再次进入能接着播
watch(playing, (value) => {
  if (!value) {
    persistQueue();
    persistResume();
  }
});
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    persistQueue();
    persistResume();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      persistQueue();
      persistResume();
      // 锁屏/切后台：把 Web Audio 图释放掉、换回元素直出，
      // 避免系统挂起音频渲染线程后恢复时的卡顿（调音开启时保留）
      releaseGraphForBackground();
      return
    }
    // 手机锁屏/切后台后 AudioContext 可能被系统挂起，回前台主动拉起来；
    // 否则会出现进度在走但没声音、或恢复瞬间的爆音
    if (playing.value || nativePlaying.value) resumeAudioContext();
  });
}

watch(playing, (value) => {
  if (!mediaSessionEnabled.value || !('mediaSession' in navigator)) return
  try {
    navigator.mediaSession.playbackState = value ? 'playing' : 'paused';
  } catch {
    /* 忽略 */
  }
});

/** 给一个新的 <audio> 元素绑定播放事件（重建直出元素时复用）。 */
function createAudioElement() {
  const el = new Audio();
  // 手机后台/锁屏时浏览器更容易提前停下取流：预缓冲拉满，减少 underrun
  el.preload = 'auto';
  el.volume = volume.value;
  el.addEventListener('timeupdate', () => {
    if (el !== audioEl) return
    progress.value = el.currentTime || 0;
    syncBuffered();
    // 播放中每 10 秒记录一次进度，页面被系统回收也能接着播
    if (!el.paused && Date.now() - lastSaveAt > 10000) persistResume();
  });
  el.addEventListener('progress', () => {
    if (el === audioEl) syncBuffered();
  });
  el.addEventListener('seeked', () => {
    if (el === audioEl) syncBuffered();
  });
  el.addEventListener('loadedmetadata', () => {
    if (el !== audioEl) return
    duration.value = el.duration || 0;
    syncBuffered();
    // 能拿到元数据说明这一首是好的，重置连续失败计数
    clearStallWatch();
    autoFailCount = 0;
  });
  el.addEventListener('emptied', () => {
    if (el === audioEl) buffered.value = 0;
  });
  el.addEventListener('play', () => {
    if (el === audioEl) playing.value = true;
  });
  el.addEventListener('pause', () => {
    if (el === audioEl) playing.value = false;
  });
  el.addEventListener('ended', () => {
    if (el === audioEl) next(true);
  });
  el.addEventListener('error', () => {
    if (el !== audioEl) return
    const track = current.value;
    if (!track?.stream_url) return
    // 网易云在线歌曲无法转码兜底：直接提示版权/会员限制，并自动跳过
    if (String(track.source || '') === 'netease' || String(track.id || '').startsWith('netease:')) {
      handlePlayFailure(playSeq, track, '可能需会员或受版权限制');
      return
    }
    if (forceTried) return
    forceTried = true;
    fallbackTranscode.value = true;
    el.src = `${client.assetUrl(track.stream_url)}&force=1`;
    el.play().catch(() => notify('转码播放失败'));
  });
  return el
}

/** 创建（或复用）全局音频元素。 */
function getAudio() {
  if (audioEl) return audioEl
  fadeGain = 1;
  audioEl = createAudioElement();
  return audioEl
}

/**
 * 页面隐藏（锁屏/切后台）时把 Web Audio 图释放掉，换回一个未接图的 <audio> 直出。
 * MediaElementSource 不可逆，只有重建元素才能真正回到直出——这是躲开
 * 「后台 Web Audio 被系统挂起 → 恢复时卡一下」的唯一办法。
 * 调音开启时不能释放（EQ 依赖这张图）。
 */
function releaseGraphForBackground() {
  if (!bundle || !audioEl || nativeActive) return
  if (eqState.enabled) return
  // 只在移动端释放：桌面浏览器后台会继续渲染 Web Audio，
  // 每次切窗口/最小化都销毁并重建 <audio> 反而会断一下，表现为「切窗口卡」
  if (isDesktopViewport()) return
  const old = audioEl;
  const src = old.src;
  const trackId = old.dataset.trackId || '';
  const time = Number(old.currentTime) || 0;
  const wasPlaying = !old.paused && !old.ended;
  try {
    bundle.ctx.close();
  } catch {
    /* 忽略 */
  }
  bundle = null;
  // 允许回到前台后重新按需建图
  bundleTried = false;
  eqNode = null;
  const next = createAudioElement();
  audioEl = next;
  try {
    old.pause();
    old.removeAttribute('src');
    old.load();
  } catch {
    /* 忽略 */
  }
  if (!src) return
  next.src = src;
  if (trackId) next.dataset.trackId = trackId;
  const seek = () => {
    try {
      next.currentTime = time;
    } catch {
      /* 忽略 */
    }
  };
  if (next.readyState >= 1) seek();
  else next.addEventListener('loadedmetadata', seek, { once: true });
  applyGain();
  if (wasPlaying) next.play().catch(() => {});
}

/** 读取最后一个已缓冲时间点；流式播放时浏览器的 buffered 会持续前进。 */
function syncBuffered() {
  try {
    if (!audioEl) {
      buffered.value = 0;
      return
    }
    const ranges = audioEl.buffered;
    buffered.value = ranges && ranges.length ? Number(ranges.end(ranges.length - 1)) || 0 : 0;
  } catch {
    buffered.value = 0;
  }
}

/** 已存在的音频元素，不触发创建。 */
function getExistingAudio() {
  return audioEl
}

/** 给一个音频元素接上频谱分析 + 左右声道分析。 */
function createAnalyserChain(ctx, el, fftSize = 2048) {
  // 手机竖屏把 FFT 档位降一档：在线流边解码边分析时更稳，频段布局不受影响
  const mobile = typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 760px)').matches;
  const mainFft = mobile ? Math.min(fftSize, 1024) : fftSize;
  const channelFft = mobile ? 512 : 1024;
  const source = ctx.createMediaElementSource(el);
  // 统一走一个增益节点出声音
  const output = ctx.createGain();
  output.gain.value = 1;
  output.connect(ctx.destination);

  const analyser = ctx.createAnalyser();
  analyser.fftSize = mainFft;
  analyser.smoothingTimeConstant = mobile ? 0.82 : 0.75;
  // 固定 -90~-10dB 窗口：频谱改成绝对 dB 映射后，上限抬高一点，
  // 正常高潮的频段不会整片顶到 255 而糊成一条平线
  analyser.minDecibels = -90;
  analyser.maxDecibels = -10;
  const freqData = new Uint8Array(analyser.frequencyBinCount);
  // 调音插在音源与分析器之间：频谱/VU 看到的就是调音后的声音
  const eq = createEqualizer(ctx, source);
  eq.output.connect(analyser);
  analyser.connect(output);

  // 左右声道分离，用于 VU 表
  const splitter = ctx.createChannelSplitter(2);
  const leftAnalyser = ctx.createAnalyser();
  const rightAnalyser = ctx.createAnalyser();
  leftAnalyser.fftSize = channelFft;
  rightAnalyser.fftSize = channelFft;
  const leftTimeData = new Uint8Array(leftAnalyser.fftSize);
  const rightTimeData = new Uint8Array(rightAnalyser.fftSize);
  const leftFreqData = new Uint8Array(leftAnalyser.frequencyBinCount);
  const rightFreqData = new Uint8Array(rightAnalyser.frequencyBinCount);
  eq.output.connect(splitter);
  splitter.connect(leftAnalyser, 0);
  splitter.connect(rightAnalyser, 1);
  // 声道表单独接一个 0 增益探针：既能持续被处理，又不会把声音重复混进输出
  const probe = ctx.createGain();
  probe.gain.value = 0;
  probe.connect(ctx.destination);
  leftAnalyser.connect(probe);
  rightAnalyser.connect(probe);

  return {
    output,
    analyser,
    freqData,
    eq,
    leftAnalyser,
    rightAnalyser,
    leftTimeData,
    rightTimeData,
    leftFreqData,
    rightFreqData,
  }
}

function setupAnalyser() {
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null
    const ctx = new Context();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const chain = createAnalyserChain(ctx, getAudio(), 2048);
    // 声音统一从增益节点出，元素本身固定满音量，避免分析器跟着音量大小变化
    getAudio().volume = 1;
    // 刚从 <audio> 直出切到 Web Audio：先归零再平滑淡入，避免接管瞬间的「噗」声。
    // 但如果是播放中途预热（用户正在听），直接从当前增益起步，
    // 否则会有约 90ms 的音量塌陷，听起来就是「点一下卡一下」。
    const alreadyAudible = !!audioEl && !audioEl.paused && !audioEl.ended;
    chain.output.gain.value = alreadyAudible ? masterGainValue() : 0;
    eqNode = chain.eq;
    // 音频链建好后再把已保存的调音设置写进去
    applyEqualizerSettings({});
    if (!alreadyAudible) {
      const target = masterGainValue();
      try {
        chain.output.gain.setTargetAtTime(target, ctx.currentTime, 0.09);
      } catch {
        chain.output.gain.value = target;
      }
    }
    return { ctx, ...chain }
  } catch {
    return null
  }
}

/** 获取频谱分析资源；内核常驻，切换页面不会释放。 */
function getAnalyserBundle() {
  if (!bundle && !bundleTried) {
    bundleTried = true;
    getAudio();
    bundle = setupAnalyser();
  }
  return bundle
}

/**
 * 只读取已建好的分析资源。
 * 绘制循环里必须用它：getAnalyserBundle 首次调用会新建 AudioContext 并
 * createMediaElementSource（把 <audio> 从直出切进 Web Audio），
 * 混在点击那一帧里就是「点频谱卡一下」的主因。
 */
function getAnalyserBundleIfReady() {
  return bundle
}

/** 主动建图入口：由界面在切到频谱/VU 后的下一帧调用，避开点击帧。 */
function warmUpAnalyser() {
  if (bundle || nativeActive) return
  getAnalyserBundle();
  resumeAudioContext();
}

function isDesktopViewport() {
  return typeof window === 'undefined' || window.innerWidth >= 760
}

/**
 * 桌面端在起播前先把分析图建好。
 * 此时 <audio> 还没出声，createMediaElementSource 切换音频通路不会有任何断音；
 * 之后用户点频谱/VU 时图已存在，点下去零成本，不会卡一下。
 */
function prepareAnalyserBeforePlay() {
  if (!isDesktopViewport() || nativeActive || bundle || bundleTried) return
  getAnalyserBundle();
}

/** 应用调音设置；音频链还没建好时先记下来，链建好后自动生效。 */
function applyEqualizerSettings(next) {
  if (next && typeof next === 'object') {
    if ('enabled' in next) eqState.enabled = !!next.enabled;
    if ('bands' in next) eqState.bands = normalizeBands(next.bands);
    if (Array.isArray(next.gains)) eqState.gains = next.gains.slice();
    if ('preamp' in next) eqState.preamp = Number(next.preamp) || 0;
    if ('auto' in next) eqState.auto = next.auto !== false;
  }
  if (!eqNode) {
    // 默认是 <audio> 直出（和网易云网页版一样，锁屏/后台不会被 Web Audio 拖累）。
    // 只有真正打开调音时才把音频接进 Web Audio 图。
    const hasGain = eqState.gains.some((value) => Math.abs(Number(value) || 0) > 0.01);
    if (!eqState.enabled || !hasGain) return
    getAnalyserBundle();
    if (!eqNode) return
  }
  // 先打开再写增益，最后按开关决定是否旁路，避免开关打开时增益还是 0
  eqNode.setEnabled(true);
  eqNode.setAutoPreamp(eqState.auto);
  eqNode.setBands(eqState.bands, eqState.gains);
  eqNode.setPreamp(eqState.preamp);
  eqNode.setEnabled(eqState.enabled);
}

/** 浏览器要求用户手势后才能恢复音频上下文。 */
async function resumeAudioContext() {
  const ctx = bundle?.ctx;
  if (ctx?.state === 'suspended') {
    try {
      // 后台恢复上下文可能一直挂起，加超时避免卡住切歌流程
      await Promise.race([ctx.resume(), new Promise((resolve) => setTimeout(resolve, 300))]);
    } catch {
      /* 忽略 */
    }
  }
}

/** 同步系统媒体通知信息。 */
function updateMediaSession(track) {
  if (!mediaSessionEnabled.value || !('mediaSession' in navigator) || !track) return
  try {
    const artworkUrl = track.cover_url
      ? new URL(client.assetUrl(track.cover_url), location.href).href
      : '';
    navigator.mediaSession.metadata = new MediaMetadata({
      title: String(track.title || ''),
      artist: String(track.artist || ''),
      album: String(track.album || ''),
      artwork: artworkUrl ? [{ src: artworkUrl, sizes: '512x512', type: 'image/jpeg' }] : [],
    });
    navigator.mediaSession.playbackState = playing.value ? 'playing' : 'paused';
  } catch {
    /* 忽略 */
  }
}

/** 清掉 Web 侧媒体会话，避免和 App 原生状态栏重复。 */
function clearWebMediaSession() {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
  try {
    navigator.mediaSession.metadata = null;
    navigator.mediaSession.playbackState = 'none';
  } catch {
    /* 忽略 */
  }
}

/* ---------------------------------------------------------------- 原生频谱说明 */
// App 原生播放的音频在原生层解码，网页拿不到波形；服务端预分析的频谱时间轴
// 与真实解码差距过大，已整体移除。等 App 提供原生频谱数据或支持 Range 流式后再接回。

/** 从当前队列位置开始加载并播放；正在播放时先淡出，避免硬切。 */
async function play() {
  const track = current.value;
  if (!track?.id) {
    notify('这首歌曲没有可用的播放地址');
    return false
  }
  // 上次退出时保存的流地址用的是带有效期的 ticket，过期后直连必然 403；
  // 先向后端换一张新票，否则会出现「退出应用再回来就播不了、切歌也不行」
  if (!track.stream_url || streamUrlExpired(track.stream_url)) {
    const refreshed = await refreshTrackStreamUrl(track);
    if (!refreshed && !track.stream_url) {
      notify('这首歌曲没有可用的播放地址');
      return false
    }
  }
  if (!track.stream_url) {
    notify('这首歌曲没有可用的播放地址');
    return false
  }
  const seq = ++playSeq;
  failureSeq = -1;
  controlSeq += 1;
  // 从上次退出位置继续：只对恢复的同一首歌生效一次，原生与网页两条通道共用
  const resumeAt = pendingResume && pendingResume.id === String(track.id) ? pendingResume.seconds : 0;
  pendingResume = null;
  // App 容器里有原生音频能力就交给原生，Web 端继续走 <audio>
  if (hasNativeAudio()) {
    const ok = await playNative(track, resumeAt);
    if (ok) return true
    // 原生通道不可用（宿主会话失效 / 旧版本）时回落到网页播放，而不是直接报错
    nativeActive = false;
    nativePlaying.value = false;
  }
  const el = getAudio();
  if (!el.paused && !el.ended && fadeGain > 0.001) {
    await fadeTo(0, fadeMs(0.6));
    if (seq !== playSeq) return false
  }
  forceTried = false;
  fallbackTranscode.value = false;
  progress.value = 0;
  duration.value = 0;
  buffered.value = 0;
  el.src = client.assetUrl(track.stream_url);
  if (resumeAt > 0.5) {
    const applyResume = () => {
      try {
        const total = Number(el.duration) || 0;
        el.currentTime = total ? Math.min(resumeAt, Math.max(0, total - 0.3)) : resumeAt;
      } catch {
        /* 忽略 */
      }
    };
    if (el.readyState >= 1) applyResume();
    else el.addEventListener('loadedmetadata', applyResume, { once: true });
  }
  el.dataset.trackId = String(track.id);
  updateMediaSession(track);
  // 在线音源卡死时不会触发 error，用超时看门狗兜底
  armStallWatch(seq, track);
  if (volume.value <= 0.001) notify('当前音量为 0%，请调高音量');
  // 不等待音频上下文：后台可能一直挂起，卡住会导致自动切歌不加载下一首
  resumeAudioContext();
  // 桌面端在出声前就把分析图建好（元素还没播放，切换通路不会有断音），
  // 之后点频谱/VU 就不用临时建图，避免点一下卡一下
  prepareAnalyserBeforePlay();
  // 新歌从 0 开始淡入
  fadeGain = fadeEnabled.value ? 0 : 1;
  applyGain();
  try {
    await el.play();
  } catch {
    fadeGain = 1;
    applyGain();
    // 浏览器拒绝自动播放时保持暂停态，由用户点击播放
    if (el.error) handlePlayFailure(seq, track, '音频加载失败');
    else clearStallWatch();
    return false
  }
  clearStallWatch();
  await fadeTo(1, fadeMs());
  return true
}

/** 继续播放：从 0 淡入到当前音量。 */
function resumeWithFade() {
  controlSeq += 1;
  if (nativeActive) {
    desiredPlaying = true;
    desiredPlayingAt = Date.now();
    playing.value = true;
    return nativeResume().catch(() => notify('播放失败'))
  }
  const el = getAudio();
  resumeAudioContext();
  if (fadeEnabled.value) {
    fadeGain = 0;
    applyGain();
  }
  return el
    .play()
    .then(() => fadeTo(1, fadeMs()))
    .catch(() => notify('播放失败'))
}

/** 暂停：先把声音淡出再真正暂停。 */
function pauseWithFade() {
  if (nativeActive) {
    desiredPlaying = false;
    desiredPlayingAt = Date.now();
    playing.value = false;
    return nativePause().catch(() => {})
  }
  const el = getExistingAudio();
  if (!el || el.paused) return Promise.resolve()
  const seq = ++controlSeq;
  const ms = fadeMs(0.6);
  if (ms <= 0) {
    el.pause();
    return Promise.resolve()
  }
  return fadeTo(0, ms).then(() => {
    // 淡出期间用户又点了播放，就不要再暂停
    if (seq === controlSeq) el.pause();
  })
}

/** 播放 / 暂停当前歌曲。 */
function toggle() {
  const track = current.value;
  if (!track) return
  if (nativeActive) {
    if (playing.value) pauseWithFade();
    else resumeWithFade();
    return
  }
  const el = getAudio();
  if (!el.dataset.trackId || el.dataset.trackId !== String(track.id)) {
    play();
    return
  }
  if (el.paused) resumeWithFade();
  else pauseWithFade();
}

function next(auto = false) {
  if (!queue.value.length) return
  if (playMode.value === 'single' && auto) {
    play();
    return
  }
  if (playMode.value === 'shuffle' && queue.value.length > 1) {
    let index = currentIndex.value;
    while (index === currentIndex.value) index = Math.floor(Math.random() * queue.value.length);
    currentIndex.value = index;
  } else {
    currentIndex.value = (currentIndex.value + 1) % queue.value.length;
  }
  play();
}

function prev() {
  if (!queue.value.length) return
  currentIndex.value = (currentIndex.value - 1 + queue.value.length) % queue.value.length;
  play();
}

function seekTo(seconds) {
  if (!isFinite(seconds)) return
  if (nativeActive) {
    const target = Math.max(0, Number(seconds) || 0);
    nativeSeek(target * 1000).catch(() => {});
    progress.value = target;
    return
  }
  const el = getExistingAudio();
  if (!el) return
  el.currentTime = Math.max(0, seconds);
  progress.value = el.currentTime;
}

/** 清空当前播放（队列由调用方维护）；有声音时先淡出。 */
function stop() {
  forceTried = false;
  fallbackTranscode.value = false;
  if (nativeActive) {
    nativeActive = false;
    nativePlaying.value = false;
    // 停止时释放原生频谱采集，避免后台继续挂着 Visualizer
    nativeSetSpectrum({ enabled: false });
    nativeSpectrumActive.value = false;
    nativeSpectrum.fft = null;
    nativeStop().catch(() => {});
    playing.value = false;
    progress.value = 0;
    duration.value = 0;
    buffered.value = 0;
    return
  }
  const seq = ++controlSeq;
  const el = getExistingAudio();
  const finish = () => {
    if (el) {
      el.pause();
      el.removeAttribute('src');
      el.dataset.trackId = '';
      try {
        el.load();
      } catch {
        /* 忽略 */
      }
    }
    fadeGain = 1;
    applyGain();
    playing.value = false;
    progress.value = 0;
    duration.value = 0;
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = null;
        navigator.mediaSession.playbackState = 'none';
      } catch {
        /* 忽略 */
      }
    }
  };
  if (el && !el.paused && fadeMs(0.5) > 0) {
    fadeTo(0, fadeMs(0.5)).then(() => {
      if (seq === controlSeq) finish();
    });
    return
  }
  finish();
}

/** 媒体键「播放」：已加载的歌曲直接续播，否则按当前队列重新加载。 */
function resumeWeb() {
  const track = current.value;
  if (!track) return
  const el = getAudio();
  if (!el.dataset.trackId || el.dataset.trackId !== String(track.id)) {
    play();
    return
  }
  resumeWithFade();
}

/**
 * 注册系统媒体通知动作，只注册一次；
 * 投送在线时优先交给组件提供的路由。
 */
function setupMediaSession() {
  if (mediaSessionReady || !('mediaSession' in navigator)) return
  mediaSessionReady = true;
  const guard = (handler) => (detail) => {
    if (!mediaSessionEnabled.value) return
    handler(detail);
  };
  const handlers = {
    play: guard(() => {
      if (!castHandled('play')) resumeWeb();
    }),
    pause: guard(() => {
      if (!castHandled('pause')) pauseWithFade();
    }),
    previoustrack: guard(() => {
      if (!castHandled('prev')) prev();
    }),
    nexttrack: guard(() => {
      if (!castHandled('next')) next();
    }),
    seekto: guard((detail) => {
      const seconds = detail?.seekTime;
      if (typeof seconds !== 'number') return
      if (!castHandled('seek', Math.max(0, seconds))) seekTo(seconds);
    }),
    stop: guard(() => {
      if (!castHandled('stop')) stop();
    }),
  };
  for (const [action, handler] of Object.entries(handlers)) {
    try {
      navigator.mediaSession.setActionHandler(action, handler);
    } catch {
      /* 浏览器不支持该动作时忽略 */
    }
  }
}

setupMediaSession();

export { activateNativeSpectrum as $, initNativeAudio as A, supportsLyricOverlay as B, onNativeLyricOverlayAction as C, DEFAULT_BANDS as D, syncNativeStatus as E, setPluginApi as F, nativePlaying as G, updateMediaSession as H, fallbackTranscode as I, hideNativeLyricOverlay as J, setKeepScreenOn as K, canNext as L, BAND_COUNTS as M, nativeSetNowPlaying as N, nativeArtworkUrl as O, updateNativeLyricOverlay as P, saveProgressNow as Q, mediaSessionEnabled as R, setFadeSettings as S, normalizeBands as T, applyEqualizerSettings as U, getNativeSpectrum as V, nativeClearNowPlaying as W, nativeSpectrumActive as X, warmUpAnalyser as Y, MAX_GAIN as Z, getAnalyserBundleIfReady as _, playing as a, requestMicrophoneAccess as a0, setNativeLikeHandler as a1, setNativeActionHandler as a2, setToastHandler as a3, setCastRouter as a4, prev as b, current as c, duration as d, cachedLyrics as e, fetchLyrics as f, playMode as g, currentIndex as h, getExistingAudio as i, stop as j, clearPlaybackState as k, play as l, getAudio as m, next as n, pauseWithFade as o, progress as p, queue as q, resumeWithFade as r, seekTo as s, toggle as t, flatGains as u, volume as v, bandLayout as w, supportsNativeSpectrum as x, buffered as y, setNativeNowPlayingExtra as z };
