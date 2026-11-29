/**
 * 原生音频桥接：MoviePilot App 插件 SDK（hostSdk.native.audio）。
 *
 * 只有 App 容器会注入 hostSdk；普通网页里所有函数都安全地返回空值，
 * playback.js 据此回落到原来的 <audio> + Web Audio 链路。
 */

let sdk = null

export function setHostSdk(value) {
  sdk = value || null
}

function nativeAudio() {
  try {
    return sdk?.native?.audio || null
  } catch {
    return null
  }
}

/** 是否具备原生播放能力。 */
export function hasNativeAudio() {
  try {
    if (sdk?.supports?.('native.audio.play')) return true
    return typeof nativeAudio()?.play === 'function'
  } catch {
    return false
  }
}

/** 是否支持注册系统状态栏 / 锁屏播控。 */
export function supportsNowPlaying() {
  try {
    return !!sdk?.supports?.('native.audio.nowPlaying')
  } catch {
    return false
  }
}

/** 是否支持原生播放期实时频谱（App 2.0.7+ / SDK 3.2.15+）。 */
export function supportsNativeSpectrum() {
  try {
    if (sdk?.supports?.('native.audio.spectrum')) return true
    return typeof nativeAudio()?.setSpectrum === 'function'
  } catch {
    return false
  }
}

/** 动态开关原生频谱（播放中途也能调），返回宿主结果（含 spectrumActive）。 */
export async function nativeSetSpectrum(options) {
  try {
    const res = await nativeAudio()?.setSpectrum?.(options)
    return res && typeof res === 'object' ? res : true
  } catch {
    return false
  }
}

/**
 * 请求/查询麦克风权限：Android 原生频谱（Visualizer）依赖 RECORD_AUDIO，
 * iOS 不需要；宿主演进前（无 checkPermission）按未授权处理。
 */
export async function requestMicrophoneAccess() {
  try {
    const device = sdk?.native?.device
    if (typeof device?.checkPermission !== 'function') return false
    const res = await device.checkPermission('microphone', { request: true })
    return String(res?.status || '') === 'granted'
  } catch {
    return false
  }
}

/** 是否支持读取/控制系统媒体音量。 */
export function supportsSystemVolume() {
  try {
    if (sdk?.supports?.('native.audio.systemVolume')) return true
    return typeof nativeAudio()?.setSystemVolume === 'function'
  } catch {
    return false
  }
}

export async function nativeGetSystemVolume() {
  try {
    const data = await nativeAudio()?.getSystemVolume?.()
    return data && typeof data === 'object' ? data : null
  } catch {
    return null
  }
}

export async function nativeSetSystemVolume(value, muted = false) {
  try {
    await nativeAudio()?.setSystemVolume?.({
      volume: Math.min(1, Math.max(0, Number(value) || 0)),
      muted: !!muted,
    })
    return true
  } catch {
    return false
  }
}

export async function nativePlay(options) {
  const audio = nativeAudio()
  if (!audio?.play) return false
  const result = await audio.play(options)
  return result && typeof result === 'object' ? result : true
}

export async function nativePause() {
  await nativeAudio()?.pause?.()
}

export async function nativeResume() {
  await nativeAudio()?.resume?.()
}

export async function nativeSeek(ms) {
  await nativeAudio()?.seek?.(Math.max(0, Math.round(Number(ms) || 0)))
}

export async function nativeStop() {
  await nativeAudio()?.stop?.()
}

export async function nativeSetVolume(value) {
  await nativeAudio()?.setVolume?.(Math.min(1, Math.max(0, Number(value) || 0)))
}

export async function nativeSetNowPlaying(info) {
  await nativeAudio()?.setNowPlaying?.(info)
}

export async function nativeClearNowPlaying() {
  await nativeAudio()?.clearNowPlaying?.()
}

export async function nativeStatus() {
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
export function supportsLyricOverlay() {
  try {
    if (sdk?.supports?.('native.overlay.lyrics')) return true
    return typeof sdk?.shell?.updateLyricOverlay === 'function'
  } catch {
    return false
  }
}

export function updateNativeLyricOverlay(info) {
  try {
    if (typeof sdk?.shell?.updateLyricOverlay !== 'function') return false
    sdk.shell.updateLyricOverlay(info)
    return true
  } catch {
    return false
  }
}

export function hideNativeLyricOverlay() {
  try {
    if (typeof sdk?.shell?.hideLyricOverlay !== 'function') return false
    sdk.shell.hideLyricOverlay()
    return true
  } catch {
    return false
  }
}

/** 是否支持屏幕常亮（App 2.0.x+ 的 device.keepAwake 能力）。 */
export function supportsKeepAwake() {
  try {
    return typeof sdk?.native?.device?.keepAwake === 'function'
  } catch {
    return false
  }
}

/** 请求宿主保持/释放屏幕常亮；网页端安全地返回 false。 */
export function setKeepScreenOn(enabled) {
  if (!supportsKeepAwake()) return false
  try {
    sdk.native.device.keepAwake(!!enabled)
    return true
  } catch {
    return false
  }
}

/** 订阅浮层上的操作（prev / next / toggle / close），返回取消订阅函数。 */
export function onNativeLyricOverlayAction(handler) {
  try {
    const shell = sdk?.shell
    if (typeof shell?.onLyricOverlayAction === 'function') {
      const off = shell.onLyricOverlayAction(handler)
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
export function onNativeEvent(name, handler) {
  const target = name
  const wrap = (evt) => {
    const type = String(evt?.event || '')
    if (type && type !== target) return
    handler(evt)
  }
  try {
    const audio = sdk?.native?.audio
    if (typeof audio?.onEvent === 'function') {
      const off = audio.onEvent(wrap)
      return typeof off === 'function' ? off : () => {}
    }
    if (typeof sdk?.native?.onEvent === 'function') {
      const off = sdk.native.onEvent(wrap)
      return typeof off === 'function' ? off : () => {}
    }
  } catch {
    /* 忽略 */
  }
  return () => {}
}
