<script setup>
/**
 * 全局悬浮歌词：固定在页面右上/上层，跟随播放显示当前歌词与翻译。
 * 支持拖动、锁定、调色、调字号；原文自动折行（最多两排），进度用底部细线表示。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { parseLrc } from '@applemusic-like-lyrics/lyric'
import client from '../api/client'
import {
  current,
  playing,
  progress,
  duration,
  volume,
  next as nextTrack,
  prev as prevTrack,
  toggle as togglePlayback,
  cachedLyrics,
  fetchLyrics,
} from '../playback'
import { hideFloatingLyrics } from '../lyricsBar'
import { miniBarVisible, requestNowPlaying, toggleMiniBar } from '../uiState'

const props = defineProps({
  api: { type: Object, default: null },
  pluginId: { type: String, default: 'MusicPlayer' },
})

const STYLE_KEY = 'mp_float_lyrics_style'
const LOCK_KEY = 'mp_float_lyrics_locked'
const OFFSET_KEY = 'mp_float_lyrics_offset'
const DEFAULT_STYLE = { color: '#ffffff', transColor: '#b9b4c7', size: 18, transSize: 13, showTrans: true, width: 520 }

const lines = ref([])
const style = ref(loadStyle())
const locked = ref(loadLocked())
const toolsOpen = ref(false)
const hovering = ref(false)
const colorOpen = ref(false)
// 触屏设备没有真正的鼠标悬停：手机的「粘住的 hover」会让工具条永远显示
const hasHover = typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
// 电脑端完全由鼠标进出控制（调色面板打开时保持），避免点击后 toolsOpen 残留；
// 触屏端只认点击开关
const controlsVisible = computed(() => (hasHover ? hovering.value || colorOpen.value : toolsOpen.value))
const offset = ref(loadOffset())
const dragging = ref(false)
const rootRef = ref(null)
let dragState = null
let suppressClick = false
let hoverTimer = null
let tickTimer = null
let baseProgress = progress.value
let baseAt = performance.now()

/* ------------------------------------------------------------------ 时间轴 */
const nowSec = ref(progress.value)
watch(progress, (value) => {
  baseProgress = value
  baseAt = performance.now()
})
watch(playing, () => {
  baseProgress = progress.value
  baseAt = performance.now()
})

const currentIndex = computed(() => {
  const list = lines.value
  const nowMs = nowSec.value * 1000
  let index = -1
  for (let i = 0; i < list.length; i++) {
    if (list[i].startTime <= nowMs) index = i
    else break
  }
  return index
})
const line = computed(() => lines.value[currentIndex.value] || null)

/* ------------------------------------------------------------------ 样式 */
const rootStyle = computed(() => ({
  transform: `translate(calc(-50% + ${offset.value.dx}px), ${offset.value.dy}px)`,
  // 宽度可调（左右）；92vw 上限保证手机上不会超出屏幕
  width: `min(${style.value.width || 520}px, 92vw)`,
}))
const lineBoxStyle = computed(() => ({ fontSize: `${style.value.size}px`, color: style.value.color }))
const transBoxStyle = computed(() => ({ fontSize: `${style.value.transSize}px`, color: style.value.transColor }))

/* ------------------------------------------------------------------ 数据 */
function wordsText(item) {
  return (item.words || []).map((word) => word.word).join('').trim()
}

/** 把原文/翻译 LRC 合并成按时间排序的行。 */
function buildLines(text, translated) {
  const origin = text ? parseLrc(text) : []
  if (!origin.length) return []
  const transMap = (translated ? parseLrc(translated) : [])
    .map((item) => ({ time: item.startTime, text: wordsText(item) }))
    .filter((item) => item.text)
  return origin
    .map((item) => ({
      startTime: item.startTime || 0,
      text: wordsText(item),
      trans: transMap.find((entry) => Math.abs(entry.time - (item.startTime || 0)) <= 1200)?.text || '',
    }))
    .filter((item) => item.text)
}

async function loadLyrics() {
  const track = current.value
  if (!track) {
    lines.value = []
    return
  }
  // 先用缓存里的歌词铺上，避免迷你化/重新挂载时先空白一下
  const cached = cachedLyrics(track.id)
  if (cached) lines.value = buildLines(cached.lyrics, cached.translated)
  const data = await fetchLyrics(props.api, track.id)
  if (!data) return
  if (!data.lyrics && cached) return
  lines.value = buildLines(data.lyrics, data.translated)
}

/* ------------------------------------------------------------------ 拖动 / 工具条 */
function loadStyle() {
  try {
    const raw = JSON.parse(localStorage.getItem(STYLE_KEY) || 'null')
    if (raw && typeof raw === 'object') return { ...DEFAULT_STYLE, ...raw }
  } catch {
    /* 忽略 */
  }
  return { ...DEFAULT_STYLE }
}

function saveStyle() {
  try {
    localStorage.setItem(STYLE_KEY, JSON.stringify(style.value))
  } catch {
    /* 忽略 */
  }
  // 同步回插件设置，保证设置页与悬浮歌词颜色一致
  if (props.api) {
    client
      .post(props.api, '/config', {
        lyrics_color: style.value.color,
        lyrics_translation_color: style.value.transColor,
      })
      .catch(() => {})
  }
}

/** 跟随设置页保存的歌词颜色（首次打开/重新打开悬浮歌词时生效）。 */
async function syncColorsFromConfig() {
  if (!props.api) return
  try {
    const config = await client.get(props.api, '/config')
    if (config?.lyrics_color) style.value.color = config.lyrics_color
    if (config?.lyrics_translation_color) style.value.transColor = config.lyrics_translation_color
  } catch {
    /* 配置读取失败时保持本地样式 */
  }
}

function loadLocked() {
  try {
    return localStorage.getItem(LOCK_KEY) === '1'
  } catch {
    return false
  }
}

function loadOffset() {
  try {
    const raw = JSON.parse(localStorage.getItem(OFFSET_KEY) || 'null')
    if (raw && Number.isFinite(raw.dx) && Number.isFinite(raw.dy)) return { dx: raw.dx, dy: raw.dy }
  } catch {
    /* 忽略 */
  }
  return { dx: 0, dy: 0 }
}

function saveOffset() {
  try {
    localStorage.setItem(OFFSET_KEY, JSON.stringify(offset.value))
  } catch {
    /* 忽略 */
  }
}

/** 把歌词窗限制在可视区内（用 visualViewport 兼容手机地址栏/底部工具栏）。 */
function clampToViewport() {
  if (!rootRef.value) return
  const rect = rootRef.value.getBoundingClientRect()
  const vv = window.visualViewport
  const vLeft = vv ? vv.offsetLeft : 0
  const vTop = vv ? vv.offsetTop : 0
  const vRight = vv ? vv.offsetLeft + vv.width : window.innerWidth
  const vBottom = vv ? vv.offsetTop + vv.height : window.innerHeight
  let { dx, dy } = offset.value
  let changed = false
  // 窗口比可视区窄时才做左右限制，否则无法移动
  if (rect.width <= vRight - vLeft - 16) {
    if (rect.left < vLeft + 8) {
      dx += vLeft + 8 - rect.left
      changed = true
    } else if (rect.right > vRight - 8) {
      dx -= rect.right - (vRight - 8)
      changed = true
    }
  }
  if (rect.top < vTop + 8) {
    dy += vTop + 8 - rect.top
    changed = true
  } else if (rect.bottom > vBottom - 8) {
    dy -= rect.bottom - (vBottom - 8)
    changed = true
  }
  if (changed) offset.value = { dx, dy }
}

function revealTools() {
  toolsOpen.value = true
}

function onRootClick(event) {
  // 拖动结束后的那次 click 不再切换工具条
  if (suppressClick) {
    suppressClick = false
    return
  }
  // 点窗口里除按钮/输入框/设置面板以外的任何地方都算「点窗口」：歌词、译文、空白、拖动手柄都行
  if (event.target.closest('button, input, .mp-fl-color')) return
  // 电脑端由鼠标进出决定显示，点击不再锁定状态（否则移开鼠标也收不回去）
  if (hasHover) return
  toolsOpen.value = !toolsOpen.value
  if (!toolsOpen.value) colorOpen.value = false
}

/** 电脑端：移入显示，移出延迟 250ms 收起，方便鼠标移到上方的控制条。 */
function onHoverEnter() {
  if (!hasHover) return
  clearTimeout(hoverTimer)
  hovering.value = true
}

function onHoverLeave() {
  if (!hasHover) return
  clearTimeout(hoverTimer)
  hoverTimer = setTimeout(() => {
    hovering.value = false
    colorOpen.value = false
    toolsOpen.value = false
  }, 250)
}

/** 进入插件播放页：插件页在线就直接打开播放层，否则导航过去。 */
function openPlayerPage() {
  if (requestNowPlaying()) return
  location.hash = `#/plugin-app/${props.pluginId}/main`
}

function toggleLock() {
  locked.value = !locked.value
  try {
    localStorage.setItem(LOCK_KEY, locked.value ? '1' : '0')
  } catch {
    /* 忽略 */
  }
  if (locked.value) {
    toolsOpen.value = false
    colorOpen.value = false
  }
}

/** 开始一次拖动（PC 整窗、触屏顶部手柄共用）。 */
function beginDrag(event) {
  dragState = {
    sx: event.clientX,
    sy: event.clientY,
    dx: offset.value.dx,
    dy: offset.value.dy,
    moved: false,
  }
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)
}

/** 触屏：只有顶部手柄能拖动，歌词文字区域留给页面滚动。 */
function onGripDown(event) {
  if (locked.value || event.button > 0) return
  event.preventDefault()
  event.stopPropagation()
  event.currentTarget.setPointerCapture?.(event.pointerId)
  beginDrag(event)
}

/** 电脑：窗口任意空白处都能拖动。 */
function onPointerDown(event) {
  if (!hasHover) return
  if (event.button !== 0 || locked.value) return
  if (event.target.closest('button, input, .mp-fl-color, .mp-fl-grip')) return
  beginDrag(event)
}

function onPointerMove(event) {
  if (!dragState) return
  const moveX = event.clientX - dragState.sx
  const moveY = event.clientY - dragState.sy
  if (!dragState.moved && Math.hypot(moveX, moveY) < 2) return
  dragState.moved = true
  dragging.value = true
  offset.value = { dx: dragState.dx + moveX, dy: dragState.dy + moveY }
  clampToViewport()
  event.preventDefault()
}

function onPointerUp() {
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)
  if (dragState?.moved) {
    clampToViewport()
    saveOffset()
    suppressClick = true
    setTimeout(() => (suppressClick = false), 0)
  }
  dragging.value = false
  dragState = null
}

/* ------------------------------------------------------------------ 投送 */
const castOutput = ref('web')
let castTimer = null

async function loadCastState() {
  try {
    const data = await client.get(props.api, '/cast/state')
    const session = data.session || {}
    castOutput.value = session.output === 'device' ? 'device' : 'web'
    if (castOutput.value === 'device') {
      progress.value = Number(session.position_sec) || 0
      duration.value = Number(session.duration_sec) || duration.value
      playing.value = session.transport_state === 'PLAYING'
    }
  } catch {
    castOutput.value = 'web'
  }
}

async function postCast(action, value) {
  try {
    await client.post(props.api, '/cast/control', value === undefined ? { action } : { action, value })
  } catch {
    /* 忽略 */
  }
}

function playToggle() {
  if (castOutput.value === 'device') {
    postCast(playing.value ? 'pause' : 'play')
    playing.value = !playing.value
    return
  }
  togglePlayback()
}

function playPrev() {
  if (castOutput.value === 'device') postCast('prev')
  else prevTrack()
}

function playNext() {
  if (castOutput.value === 'device') postCast('next')
  else nextTrack()
}

const volOpen = ref(false)
const isMuted = computed(() => volume.value <= 0.001)
let preMuteVolume = 0.5

function setVolume(value) {
  const clamped = Math.min(1, Math.max(0, value))
  if (castOutput.value === 'device') postCast('volume', Math.round(clamped * 100))
  else volume.value = clamped
}

function onVolumeInput(event) {
  setVolume(Number(event.target.value) / 100)
}

function nudgeVolume(delta) {
  setVolume(volume.value + delta)
}

/** 弹窗里的静音按钮：静音前记住音量。 */
function toggleMute() {
  if (volume.value > 0.001) {
    preMuteVolume = volume.value
    setVolume(0)
  } else {
    setVolume(preMuteVolume > 0 ? preMuteVolume : 0.5)
  }
}

/** 电脑端：在弹出来的音量窗口里滚动滚轮调音量。 */
function onVolumeWheel(event) {
  nudgeVolume(event.deltaY < 0 ? 0.05 : -0.05)
}

function onDocPointerDown(event) {
  if (!rootRef.value?.contains(event.target)) {
    // 只关音量/调色这类浮层；操作条只由点击歌词窗口本身控制
    volOpen.value = false
    colorOpen.value = false
  }
}

/* ------------------------------------------------------------------ 生命周期 */
onMounted(() => {
  document.addEventListener('pointerdown', onDocPointerDown)
  window.addEventListener('resize', clampToViewport)
  window.visualViewport?.addEventListener('resize', clampToViewport)
  nextTick(clampToViewport)
  syncColorsFromConfig()
  loadCastState()
  castTimer = setInterval(() => {
    if (castOutput.value === 'device') loadCastState()
  }, 4000)
  tickTimer = setInterval(() => {
    nowSec.value = baseProgress + (playing.value ? (performance.now() - baseAt) / 1000 : 0)
  }, 100)
  if (!current.value) hideFloatingLyrics()
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown)
  window.removeEventListener('resize', clampToViewport)
  window.visualViewport?.removeEventListener('resize', clampToViewport)
  clearInterval(tickTimer)
  clearInterval(castTimer)
  clearTimeout(hoverTimer)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)
})

// 改宽度后重新收进可视区
watch(
  () => style.value.width,
  () => nextTick(clampToViewport),
)

watch(
  () => current.value?.id,
  (id) => {
    if (!id) {
      lines.value = []
      return
    }
    loadLyrics()
  },
  { immediate: true },
)

watch(current, (value) => {
  // 清空/停止后不再显示悬浮歌词
  if (!value) hideFloatingLyrics()
})
</script>

<template>
  <div
    ref="rootRef"
    class="mp-fl"
    :class="{ locked, dragging, active: controlsVisible }"
    :style="rootStyle"
    @click="onRootClick"
    @pointerdown="onPointerDown"
    @mouseenter="onHoverEnter"
    @mouseleave="onHoverLeave"
  >
    <!-- 触屏拖动口：按住这里拖动整窗，歌词文字区仍可正常滚动页面 -->
    <div v-if="!hasHover" class="mp-fl-grip" title="按住拖动" @pointerdown="onGripDown">
      <i></i><i></i>
    </div>

    <div v-show="controlsVisible" class="mp-fl-tools">
      <button title="上一首" @click.stop="playPrev()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM19 5.5v13L9 12z" /></svg>
      </button>
      <button class="mp-fl-play" :title="playing ? '暂停' : '播放'" @click.stop="playToggle()">
        <svg v-if="playing" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13L19 12z" /></svg>
      </button>
      <button title="下一首" @click.stop="playNext()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
      </button>
      <span class="mp-fl-sep" />
      <button title="进入播放页" @click.stop="openPlayerPage()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v2h6.6L4.6 18l1.4 1.4L17 8.4V15h2V5H9z" /></svg>
      </button>
      <button
        :class="{ on: miniBarVisible }"
        :title="miniBarVisible ? '隐藏迷你条' : '显示迷你条'"
        @click.stop="toggleMiniBar()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zm1 2v6h14V9H5z" /></svg>
      </button>
      <div class="mp-fl-volwrap">
        <button :class="{ on: volOpen }" :title="`音量 ${Math.round(volume * 100)}%`" @click.stop="volOpen = !volOpen">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path v-if="volume <= 0.001" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3 2.5-2.5 1.4 1.4L17.9 13l2.5 2.5-1.4 1.4L16.5 14l-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5z" />
            <path v-else-if="volume < 0.35" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z" />
            <path v-else d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2zM14.5 3.2v2.1a6.9 6.9 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
          </svg>
        </button>
        <div v-if="volOpen" class="mp-fl-vol" @click.stop @wheel.prevent="onVolumeWheel">
          <button class="mp-fl-step mp-vol-mute" :title="isMuted ? '取消静音' : '静音'" @click.stop="toggleMute">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path v-if="isMuted" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3 2.5-2.5 1.4 1.4L17.9 13l2.5 2.5-1.4 1.4L16.5 14l-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5z" />
              <path v-else d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z" />
            </svg>
          </button>
          <button class="mp-fl-step" title="减小音量" @click.stop="nudgeVolume(-0.05)">−</button>
          <input type="range" min="0" max="100" :value="Math.round(volume * 100)" @input="onVolumeInput" />
          <span>{{ Math.round(volume * 100) }}%</span>
          <button class="mp-fl-step" title="增大音量" @click.stop="nudgeVolume(0.05)">+</button>
        </div>
      </div>
      <button :class="{ on: locked }" :title="locked ? '解锁（允许拖动）' : '锁定'" @click.stop="toggleLock">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path v-if="locked" d="M12 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm6-7h-1V7a5 5 0 0 0-10 0v3H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM9 7a3 3 0 0 1 6 0v3H9V7z" />
          <path v-else d="M12 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm6-7H9V7a3 3 0 0 1 6 0h2a5 5 0 0 0-10 0v3H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2z" />
        </svg>
      </button>
      <button :class="{ on: colorOpen }" title="调色" @click.stop="colorOpen = !colorOpen; revealTools()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1.6a2.4 2.4 0 0 0 0-4.8H13a2 2 0 0 1 0-4h4.4A4.6 4.6 0 0 0 22 7.6C22 5 17.5 3 12 3zM7.5 9a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm2-3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm5 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z" /></svg>
      </button>
      <button class="mp-fl-close" title="关闭悬浮歌词" @click.stop="hideFloatingLyrics()">✕</button>
    </div>

    <div v-if="colorOpen" class="mp-fl-color" @click.stop>
      <label>原文<input v-model="style.color" type="color" /></label>
      <label>翻译<input v-model="style.transColor" type="color" /></label>
      <label class="mp-fl-range">字号<input v-model.number="style.size" type="range" min="14" max="30" /><b>{{ style.size }}</b></label>
      <label class="mp-fl-range">译文<input v-model.number="style.transSize" type="range" min="10" max="26" /><b>{{ style.transSize }}</b></label>
      <label class="mp-fl-range">宽度<input v-model.number="style.width" type="range" min="280" max="1000" step="20" /><b>{{ style.width }}</b></label>
      <label class="mp-fl-check"><input v-model="style.showTrans" type="checkbox" />显示译文</label>
      <button class="mp-fl-save" @click="saveStyle(); colorOpen = false">保存</button>
    </div>

    <!-- 整行高亮，和播放页一致；不再逐字点亮 -->
    <div v-if="line" class="mp-fl-line" :style="lineBoxStyle">
      <div class="mp-fl-track">{{ line.text }}</div>
    </div>
    <div v-else class="mp-fl-line mp-fl-empty" :style="lineBoxStyle">未在播放</div>

    <div v-if="line?.trans && style.showTrans" class="mp-fl-trans" :style="transBoxStyle">{{ line.trans }}</div>
  </div>
</template>

<style scoped>
.mp-fl {
  position: fixed;
  left: 50%;
  bottom: calc(112px + env(safe-area-inset-bottom, 0px));
  z-index: 2601;
  box-sizing: border-box;
  width: min(92vw, 520px);
  padding: 8px 16px;
  border-radius: 12px;
  background: rgba(10, 11, 17, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(10px);
  user-select: none;
  cursor: grab;
  -webkit-tap-highlight-color: transparent;
}
.mp-fl.dragging { cursor: grabbing; }
.mp-fl.locked { cursor: default; }

/* 触屏拖动手柄（=），触摸时只在这里启动拖动，避免和页面滚动抢手势 */
.mp-fl-grip {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 14px;
  margin: -2px 0 2px;
  cursor: grab;
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
}
.mp-fl-grip i {
  display: block;
  width: 16px;
  height: 2px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.3);
}
.mp-fl.locked .mp-fl-grip { cursor: default; opacity: 0.4; }

.mp-fl-tools {
  position: absolute;
  top: -36px;
  left: 0;
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  border-radius: 8px;
  background: rgba(17, 18, 26, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.4);
}
.mp-fl-tools button {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.82);
  font-size: 13px;
  cursor: pointer;
}
.mp-fl-tools button svg { width: 16px; height: 16px; fill: currentColor; }
.mp-fl-tools button:hover { background: rgba(139, 92, 246, 0.3); color: #fff; }
.mp-fl-tools button.on { color: #c4a2ff; background: rgba(139, 92, 246, 0.25); }
.mp-fl-tools .mp-fl-play { background: linear-gradient(135deg, #8b5cf6, #a855f7); color: #fff; }
.mp-fl-tools .mp-fl-close { color: rgba(255, 255, 255, 0.55); }
.mp-fl-sep { width: 1px; height: 16px; margin: 0 3px; background: rgba(255, 255, 255, 0.14); }
.mp-fl-volwrap { position: relative; display: flex; }
.mp-fl-vol {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 9px;
  background: rgba(17, 18, 26, 0.97);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
  transform: translateX(-50%);
}
.mp-fl-vol input[type='range'] { width: 100px; height: auto; accent-color: #8b5cf6; }
.mp-fl-vol span { width: 30px; font-size: 10px; text-align: right; color: rgba(255, 255, 255, 0.6); }
.mp-fl-step {
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.85);
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
.mp-fl-step:hover { background: rgba(139, 92, 246, 0.3); color: #fff; }
.mp-fl-step.mp-vol-mute { color: rgba(255, 255, 255, 0.68); }
/* 喇叭图标视觉重心偏左，补 1px 做光学居中 */
.mp-fl-step.mp-vol-mute svg { width: 15px; height: 15px; fill: currentColor; transform: translateX(1px); }

.mp-fl-color {
  position: absolute;
  top: -222px;
  left: 0;
  display: grid;
  gap: 6px;
  width: 210px;
  padding: 10px;
  border-radius: 10px;
  background: rgba(17, 18, 26, 0.97);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
  color: rgba(255, 255, 255, 0.72);
  font-size: 11px;
}
.mp-fl-color label {
  display: flex;
  align-items: center;
  gap: 8px;
}
.mp-fl-color input[type='color'] {
  width: 26px;
  height: 20px;
  padding: 0;
  border: 0;
  background: transparent;
}
.mp-fl-color .mp-fl-range input[type='range'] { flex: 1; accent-color: #8b5cf6; }
.mp-fl-color .mp-fl-range b { width: 20px; text-align: right; font-weight: 500; }
.mp-fl-save {
  height: 24px;
  border: 0;
  border-radius: 6px;
  background: rgba(139, 92, 246, 0.35);
  color: #fff;
  font-size: 11px;
  cursor: pointer;
}

.mp-fl-line,
.mp-fl-trans {
  text-align: center;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
  word-break: break-word;
}
.mp-fl-line { font-weight: 600; line-height: 1.32; }
/* 原文自动折行，最多两排（双语同行会自然分成上下两行） */
.mp-fl-line .mp-fl-track {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.mp-fl-trans {
  display: -webkit-box;
  margin-top: 2px;
  line-height: 1.3;
  white-space: pre-wrap;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  opacity: 0.92;
}
.mp-fl-empty { color: rgba(255, 255, 255, 0.45); font-weight: 500; }

.mp-fl-track { white-space: pre-wrap; }
.mp-fl-check { display: flex; align-items: center; gap: 6px; }
.mp-fl-check input { accent-color: #8b5cf6; }
</style>
