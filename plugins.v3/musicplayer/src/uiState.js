/**
 * 跨组件的小状态：迷你条 / 悬浮歌词 → 打开插件播放页，
 * 以及迷你条与悬浮歌词互相控制显示。
 */
import { ref } from 'vue'

let openNowPlayingRequested = false
let npOpener = null
let miniBarToggler = null

/** 迷你条当前是否显示（悬浮歌词里的按钮据此切换）。 */
export const miniBarVisible = ref(false)

/** 请求打开播放页：插件页在线时直接打开（返回 true），否则留给下次挂载消费。 */
export function requestNowPlaying() {
  if (npOpener) {
    npOpener()
    return true
  }
  openNowPlayingRequested = true
  return false
}

/** 插件页挂载后取走待处理的请求。 */
export function consumeNowPlayingRequest() {
  const value = openNowPlayingRequested
  openNowPlayingRequested = false
  return value
}

/** 插件页注册「打开播放页」的实现，组件卸载时传 null 注销。 */
export function registerNpOpener(opener) {
  npOpener = typeof opener === 'function' ? opener : null
}

/** 迷你条宿主注册「显示/隐藏迷你条」的实现。 */
export function registerMiniBarToggler(toggler) {
  miniBarToggler = typeof toggler === 'function' ? toggler : null
}

/** 悬浮歌词里点按钮：有迷你条就关掉，没有就显示。 */
export function toggleMiniBar() {
  miniBarToggler?.()
}
