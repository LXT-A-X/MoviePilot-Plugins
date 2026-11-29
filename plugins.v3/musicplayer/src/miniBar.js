/**
 * 悬浮迷你条宿主：独立挂载到 body，插件弹窗关闭后仍保留。
 *
 * 通过 requested 记住「用户是否最小化过」：
 * 打开完整播放器/弹窗时暂时收起，离开后自动恢复。
 */
import { createApp } from 'vue'
import MiniBar from './components/MiniBar.vue'
import { suspendFloatingLyrics, resumeFloatingLyrics } from './lyricsBar'
import { miniBarVisible, registerMiniBarToggler, requestNowPlaying } from './uiState'

let hostEl = null
let app = null
let requested = false
let suspendCount = 0
let savedApi = null
let savedPluginId = 'MusicPlayer'

function mountMiniBar() {
  if (hostEl) return
  hostEl = document.createElement('div')
  hostEl.id = 'mp-floating-mini'
  document.body.appendChild(hostEl)
  app = createApp(MiniBar, {
    api: savedApi,
    pluginId: savedPluginId,
    onExpand: () => {
      // 点封面/名称：直接进播放页
      requestNowPlaying()
      suspendFloatingLyrics()
      unmountMiniBar()
      location.hash = `#/plugin-app/${savedPluginId}/main`
    },
    onDismiss: () => dismissMiniBar(),
  })
  app.mount(hostEl)
  miniBarVisible.value = true
}

function unmountMiniBar() {
  miniBarVisible.value = false
  if (!app) return
  try {
    app.unmount()
  } catch {
    /* 忽略 */
  }
  app = null
  if (hostEl) {
    hostEl.remove()
    hostEl = null
  }
}

/** 用户主动最小化：记住状态并显示悬浮条。 */
export function showMiniBar(api, pluginId = 'MusicPlayer') {
  requested = true
  if (api) savedApi = api
  if (pluginId) savedPluginId = pluginId
  mountMiniBar()
  // 进入插件页时悬浮歌词被临时收起，最小化回来必须恢复；
  // 弹窗模式下宿主可能只是隐藏组件（不触发卸载），所以不能只靠 resumeMiniBar
  resumeFloatingLyrics()
}

/** 插件界面打开时临时收起：用户已经回到完整界面，之前的「最小化」状态就此消费掉。 */
export function suspendMiniBar() {
  requested = false
  suspendCount += 1
  unmountMiniBar()
  suspendFloatingLyrics()
}

/** 插件界面关闭后恢复悬浮条与悬浮歌词。 */
export function resumeMiniBar() {
  if (suspendCount > 0) suspendCount -= 1
  if (suspendCount > 0) return
  if (requested) mountMiniBar()
  resumeFloatingLyrics()
}

/** 迷你条上的 ✕：只收起迷你条，悬浮歌词保持自己的开关状态。 */
export function dismissMiniBar() {
  requested = false
  unmountMiniBar()
}

/** 悬浮歌词里的「迷你条」按钮：显示 / 隐藏迷你条。 */
registerMiniBarToggler(() => {
  if (miniBarVisible.value) {
    dismissMiniBar()
    return
  }
  requested = true
  mountMiniBar()
})
