/**
 * 悬浮歌词宿主：与迷你条一样独立挂载到 body，
 * 迷你化时自动出现，进入插件界面时自动隐藏。
 */
import { createApp, ref } from 'vue'
import FloatingLyrics from './components/FloatingLyrics.vue'

/** 用户是否开启悬浮歌词（迷你条上的歌词按钮状态，会记住到下次打开）。 */
const LYRIC_ON_KEY = 'mp_float_lyrics_on'
export const floatingLyricsVisible = ref(loadLyricSwitch())

let hostEl = null
let app = null
let mounted = false
let savedApi = null
let savedPluginId = 'MusicPlayer'

function loadLyricSwitch() {
  try {
    return localStorage.getItem(LYRIC_ON_KEY) === '1'
  } catch {
    return false
  }
}

function saveLyricSwitch(value) {
  try {
    localStorage.setItem(LYRIC_ON_KEY, value ? '1' : '0')
  } catch {
    /* 忽略 */
  }
}

function mountFloatingLyrics() {
  if (mounted) return
  hostEl = document.createElement('div')
  hostEl.id = 'mp-floating-lyrics'
  document.body.appendChild(hostEl)
  app = createApp(FloatingLyrics, {
    api: savedApi,
    pluginId: savedPluginId,
  })
  app.mount(hostEl)
  mounted = true
}

function unmountFloatingLyrics() {
  if (!mounted) return
  try {
    app?.unmount()
  } catch {
    /* 忽略 */
  }
  app = null
  if (hostEl) {
    hostEl.remove()
    hostEl = null
  }
  mounted = false
}

/** 显示悬浮歌词（迷你化时自动调用，或点迷你条歌词按钮）。 */
export function showFloatingLyrics(api, pluginId = 'MusicPlayer') {
  if (api) savedApi = api
  if (pluginId) savedPluginId = pluginId
  floatingLyricsVisible.value = true
  saveLyricSwitch(true)
  mountFloatingLyrics()
}

/** 彻底关闭悬浮歌词（用户点歌词按钮或 ✕、清空播放）。 */
export function hideFloatingLyrics() {
  floatingLyricsVisible.value = false
  saveLyricSwitch(false)
  unmountFloatingLyrics()
}

/** 进入插件界面时暂时隐藏，保留开关状态。 */
export function suspendFloatingLyrics() {
  unmountFloatingLyrics()
}

/** 回到迷你条时恢复显示（之前开着才会恢复）。 */
export function resumeFloatingLyrics() {
  if (!floatingLyricsVisible.value) return
  mountFloatingLyrics()
}

/** 开关悬浮歌词。 */
export function toggleFloatingLyrics(api, pluginId = 'MusicPlayer') {
  if (floatingLyricsVisible.value) hideFloatingLyrics()
  else showFloatingLyrics(api, pluginId)
}
