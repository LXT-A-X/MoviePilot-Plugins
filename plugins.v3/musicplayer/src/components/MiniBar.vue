<script setup>
/**
 * 悬浮迷你播放条：插件弹窗最小化后挂在页面右下角，
 * 与 playback 单例共享播放状态，不依赖弹窗生命周期。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import client from '../api/client'
import { floatingLyricsVisible, toggleFloatingLyrics } from '../lyricsBar'
import {
  applyCastSession,
  castCommandPending,
  isCastPlaying,
  resetCastState,
  sendCastCommand,
} from '../castState'
import {
  current,
  currentIndex,
  queue,
  playing,
  progress,
  duration,
  volume,
  playMode,
  getAudio,
  getExistingAudio,
  resumeAudioContext,
  play,
  toggle,
  next,
  prev,
  seekTo,
  stop,
  resumeWithFade,
  pauseWithFade,
  clearPlaybackState,
} from '../playback'

const props = defineProps({
  api: { type: Object, default: null },
  pluginId: { type: String, default: 'MusicPlayer' },
})
const emit = defineEmits(['expand', 'dismiss'])

const rootRef = ref(null)
const panel = ref('')
const hint = ref('')
let hintTimer = null

// 拖动位置用相对默认停靠点的偏移保存，宽屏/窄屏都能约束回可视区
const offset = ref(loadOffset())
const barTop = ref(Number.POSITIVE_INFINITY)
const dragging = ref(false)
const rootStyle = computed(() =>
  offset.value ? { transform: `translate(${offset.value.dx}px, ${offset.value.dy}px)` } : {},
)
const popDown = computed(() => barTop.value < 300)
const moreIndex = ref(-1)
let dragState = null
let suppressClick = false

const coverUrl = computed(() => (current.value?.cover_url ? client.assetUrl(current.value.cover_url) : ''))
function displayTitle(track) {
  if (!track) return ''
  const name = String(track.title || '')
  const zh = String(track.title_zh || '').trim()
  return zh && zh !== name.trim() ? `${name} · ${zh}` : name
}
const title = computed(() => displayTitle(current.value) || '未在播放')
const subtitle = computed(() => {
  const track = current.value
  if (!track) return '打开音乐库挑选歌曲'
  const base = [track.artist, track.album].filter(Boolean).join(' · ') || '未知艺人'
  // 投送时明确显示输出设备，方便最小化后确认声音在哪台设备上
  if (castOutput.value === 'device') {
    return `投送 · ${castDevice.value?.name || '播放设备'} · ${base}`
  }
  const online = String(track.source || '').startsWith('netease') || String(track.id || '').startsWith('netease:')
  return online ? `网易云 · ${base}` : base
})
const clock = ref(Date.now())
let clockTimer = null
let castPollAt = 0
// 投送时设备每 4 秒回报一次进度，外推成平滑进度
const displayProgress = computed(() => {
  if (castOutput.value !== 'device' || !isCastPlaying()) return progress.value
  const extra = Math.max(0, (clock.value - castPollAt) / 1000)
  const total = Number(duration.value) || 0
  const value = progress.value + extra
  return total > 0 ? Math.min(total, value) : value
})
const progressPct = computed(() =>
  duration.value ? Math.min(100, Math.max(0, (displayProgress.value / duration.value) * 100)) : 0,
)

const liked = ref(loadLiked())
const isNeteaseTrack = computed(() => {
  const track = current.value
  if (!track) return false
  return String(track.source || '') === 'netease' || String(track.id || '').startsWith('netease:')
})
const isLiked = computed(() => {
  const track = current.value
  if (!track) return false
  // 网易云曲目以服务端下发的 liked 为准（歌单/我喜欢列表都会带）
  if (isNeteaseTrack.value) return !!track.liked
  return liked.value.includes(track.id)
})

const PLAY_MODE_PATHS = {
  list: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  single:
    'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-6V9h-1l-2 1v1h1.5v3H11v1h4v-1h-1.5z',
  shuffle:
    'M10.6 9.2 5.4 4 4 5.4l5.2 5.2 1.4-1.4zM14.5 4l2 2L4 18.6 5.4 20 17.9 7.5 20 9.5V4h-5.5zm.3 9.4-1.4 1.4 3.1 3.2L14.5 20H20v-5.5l-2 2-3.2-3.1z',
}
const playModePath = computed(() => PLAY_MODE_PATHS[playMode.value] || PLAY_MODE_PATHS.list)
const playModeTitle = computed(() =>
  playMode.value === 'single' ? '单曲循环' : playMode.value === 'shuffle' ? '随机播放' : '列表循环',
)

function loadLiked() {
  try {
    return JSON.parse(localStorage.getItem('mp_music_liked') || '[]')
  } catch {
    return []
  }
}

function fmt(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const value = Math.floor(seconds)
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`
}

function showHint(text) {
  hint.value = text
  clearTimeout(hintTimer)
  hintTimer = setTimeout(() => (hint.value = ''), 1400)
}

function onSeek(event) {
  if (!duration.value || castOutput.value === 'device') return
  const rect = event.currentTarget.getBoundingClientRect()
  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
  seekTo(ratio * duration.value)
}

function hideCover(event) {
  event.target.style.display = 'none'
}

/* ------------------------------------------------------------------ 自由拖动 */
function loadOffset() {
  try {
    const raw = JSON.parse(localStorage.getItem('mp_mini_offset') || 'null')
    if (raw && Number.isFinite(raw.dx) && Number.isFinite(raw.dy)) {
      return { dx: raw.dx, dy: raw.dy }
    }
  } catch {
    /* 忽略 */
  }
  return null
}

function measureTop() {
  if (rootRef.value) barTop.value = rootRef.value.getBoundingClientRect().top
}

/** 把悬浮条挪回可视区（用 visualViewport 兼容手机地址栏/底部工具栏）。 */
function clampToViewport() {
  if (!rootRef.value) return
  const rect = rootRef.value.getBoundingClientRect()
  const vv = window.visualViewport
  const vLeft = vv ? vv.offsetLeft : 0
  const vTop = vv ? vv.offsetTop : 0
  const vRight = vv ? vv.offsetLeft + vv.width : window.innerWidth
  const vBottom = vv ? vv.offsetTop + vv.height : window.innerHeight
  const dx = offset.value?.dx || 0
  const dy = offset.value?.dy || 0
  let nextDx = dx
  let nextDy = dy
  if (rect.left < vLeft + 8) nextDx = dx + (vLeft + 8 - rect.left)
  else if (rect.right > vRight - 8) nextDx = dx + (vRight - 8 - rect.right)
  if (rect.top < vTop + 8) nextDy = dy + (vTop + 8 - rect.top)
  else if (rect.bottom > vBottom - 8) nextDy = dy + (vBottom - 8 - rect.bottom)
  if (nextDx !== dx || nextDy !== dy) {
    offset.value = { dx: nextDx, dy: nextDy }
    nextTick(measureTop)
    return
  }
  barTop.value = rect.top
}

function onPointerDown(event) {
  if (event.button !== 0 || !rootRef.value) return
  // 进度条保留点击跳转
  if (event.target.closest('.mp-float-progress')) return
  dragState = {
    sx: event.clientX,
    sy: event.clientY,
    dx: offset.value?.dx || 0,
    dy: offset.value?.dy || 0,
    moved: false,
  }
  suppressClick = false
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp, { once: true })
}

function onPointerMove(event) {
  if (!dragState) return
  const moveX = event.clientX - dragState.sx
  const moveY = event.clientY - dragState.sy
  if (!dragState.moved && Math.hypot(moveX, moveY) < 4) return
  if (!dragState.moved) {
    dragState.moved = true
    dragging.value = true
  }
  suppressClick = true
  offset.value = { dx: dragState.dx + moveX, dy: dragState.dy + moveY }
  clampToViewport()
  event.preventDefault()
}

function onPointerUp() {
  window.removeEventListener('pointermove', onPointerMove)
  if (dragState?.moved) {
    clampToViewport()
    try {
      localStorage.setItem('mp_mini_offset', JSON.stringify(offset.value || { dx: 0, dy: 0 }))
    } catch {
      /* 忽略 */
    }
    nextTick(measureTop)
  }
  dragging.value = false
  dragState = null
  setTimeout(() => (suppressClick = false), 0)
}

function onRootClickCapture(event) {
  if (!suppressClick) return
  event.preventDefault()
  event.stopPropagation()
  suppressClick = false
}

function onWindowResize() {
  clampToViewport()
  nextTick(measureTop)
}

function togglePanel(name) {
  panel.value = panel.value === name ? '' : name
  moreIndex.value = -1
  if (panel.value === 'cast') loadCastDevices(false)
}

function cycleMode() {
  const order = ['list', 'single', 'shuffle']
  playMode.value = order[(order.indexOf(playMode.value) + 1) % order.length]
  showHint(playModeTitle.value)
}

/** 停止播放并清空队列；迷你条保留，悬浮歌词因为没在播放会自动隐藏。 */
function clearAll() {
  // 通知后端切回网页并清空投送会话队列，避免重进插件时恢复旧歌
  client.post(props.api, '/cast/output', { target: 'web', clear: true }).catch(() => {})
  castOutput.value = 'web'
  castDevice.value = null
  resetCastState()
  queue.value = []
  currentIndex.value = -1
  stop()
  clearPlaybackState()
  panel.value = ''
  showHint('已停止播放')
}

function toggleLyrics() {
  toggleFloatingLyrics(props.api, props.pluginId)
}

const volOpen = ref(false)
const isMuted = computed(() => volume.value <= 0.001)
let preMuteVolume = 0.5

function onVolumeInput(event) {
  const percent = Number(event.target.value)
  volume.value = Math.min(1, Math.max(0, percent / 100))
}

function nudgeVolume(delta) {
  volume.value = Math.min(1, Math.max(0, volume.value + delta))
}

/** 弹窗里的静音按钮：静音前记住音量。 */
function toggleMute() {
  if (volume.value > 0.001) {
    preMuteVolume = volume.value
    volume.value = 0
  } else {
    volume.value = preMuteVolume > 0 ? preMuteVolume : 0.5
  }
}

/** 电脑端：在弹出来的音量窗口里滚动滚轮调音量。 */
function onVolumeWheel(event) {
  nudgeVolume(event.deltaY < 0 ? 0.05 : -0.05)
}

async function toggleLike() {
  const track = current.value
  if (!track) return
  // 网易云曲目：调真实接口，和插件页里的爱心保持一致
  if (isNeteaseTrack.value) {
    const sourceId = String(track.source_id || String(track.id || '').replace('netease:', ''))
    if (!sourceId) return
    const likedNow = !!track.liked
    try {
      await client.post(props.api, '/netease/like', { track_id: sourceId, like: !likedNow })
      track.liked = !likedNow
      showHint(likedNow ? '已取消喜欢' : '已加入我喜欢')
    } catch (error) {
      showHint(error.message || '操作失败')
    }
    return
  }
  if (liked.value.includes(track.id)) {
    liked.value = liked.value.filter((id) => id !== track.id)
    showHint('已取消喜欢')
  } else {
    liked.value = [...liked.value, track.id]
    showHint('已加入我喜欢')
  }
  try {
    localStorage.setItem('mp_music_liked', JSON.stringify(liked.value))
  } catch {
    /* 忽略 */
  }
}

async function selectTrack(index) {
  panel.value = ''
  moreIndex.value = -1
  currentIndex.value = index
  if (castOutput.value === 'device') {
    const track = current.value
    if (!track) return
    try {
      await submitCastQueue()
      await client.post(props.api, '/cast/play', {
        track_id: track.id,
        device_udn: castDevice.value?.udn || '',
        position: 0,
      })
      playing.value = true
    } catch {
      showHint('投送播放失败')
    }
    return
  }
  play()
}

/* ------------------------------------------------------------------ 播放列表编辑 */
function syncCastQueue() {
  if (castOutput.value === 'device') submitCastQueue().catch(() => {})
}

/** 把歌曲从 from 移到 to，并保持当前播放项不跳歌。 */
function moveQueue(from, to) {
  if (from === to || from < 0 || to < 0) return
  if (from >= queue.value.length || to >= queue.value.length) return
  const items = [...queue.value]
  const [item] = items.splice(from, 1)
  items.splice(to, 0, item)
  const current = currentIndex.value
  let next = current
  if (current === from) next = to
  else if (from < current && to >= current) next = current - 1
  else if (from > current && to <= current) next = current + 1
  queue.value = items
  currentIndex.value = next
  moreIndex.value = -1
  syncCastQueue()
}

function moveRow(index, delta) {
  moveQueue(index, index + delta)
}

function playThisNext(index) {
  if (index === currentIndex.value) {
    showHint('已经是当前歌曲')
    return
  }
  moveQueue(index, Math.min(queue.value.length - 1, Math.max(0, currentIndex.value + 1)))
  showHint('已设为下一首播放')
}

function moveRowToEnd(index) {
  moveQueue(index, queue.value.length - 1)
  showHint('已移到队列末尾')
}

function removeRow(index) {
  if (index < 0 || index >= queue.value.length) return
  const wasCurrent = index === currentIndex.value
  const wasPlaying = playing.value
  queue.value.splice(index, 1)
  moreIndex.value = -1
  if (!queue.value.length) {
    currentIndex.value = -1
    stop()
    if (castOutput.value === 'device') castControl('stop')
    return
  }
  if (index < currentIndex.value) {
    currentIndex.value -= 1
    syncCastQueue()
    return
  }
  if (wasCurrent) {
    currentIndex.value = Math.min(index, queue.value.length - 1)
    if (castOutput.value === 'device') {
      const track = current.value
      syncCastQueue()
      if (wasPlaying && track) {
        client
          .post(props.api, '/cast/play', {
            track_id: track.id,
            device_udn: castDevice.value?.udn || '',
            position: 0,
          })
          .then(() => {
            playing.value = true
          })
          .catch(() => showHint('投送播放失败'))
      }
    } else if (wasPlaying) {
      play()
    } else {
      stop()
    }
    return
  }
  syncCastQueue()
}

function toggleMore(index) {
  moreIndex.value = moreIndex.value === index ? -1 : index
}

/* ------------------------------------------------------------------ 投送设备 */
const castOutput = ref('web')
const castDevice = ref(null)
const castDevices = ref([])
const castScanning = ref(false)
const castBusy = ref(false)
let castTimer = null
// 投送时以设备真实状态显示播放/暂停图标；本地播放仍用播放内核状态
const activePlaying = computed(() => (castOutput.value === 'device' ? isCastPlaying() : playing.value))

function subnetHint() {
  const host = String(location.hostname || '')
  const match = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  return match ? `${match[1]}.${match[2]}.${match[3]}.0/24` : ''
}

/** 当前设备是否就是这一行（udn 优先、名字兜底），用于绿色「当前」标记 */
function isCurrentCast(device) {
  const cur = castDevice.value
  if (!cur || !device) return false
  if (cur.udn && device.udn) return cur.udn === device.udn
  return !!cur.name && cur.name === device.name
}

/** 设备列表可能没刷新到当前设备，先补进去，保证输出列表里能看到「当前」 */
function ensureCastDevice(device) {
  if (!device?.udn) return
  if (castDevices.value.some((item) => item.udn === device.udn)) return
  castDevices.value = [device, ...castDevices.value]
}

async function loadCastState() {
  try {
    const el = getExistingAudio()
    const localActive = !!el && !el.paused && !el.ended
    const data = await client.get(props.api, '/cast/state')
    const session = data.session || {}
    // 只要服务端会话仍指向设备输出就恢复；刚最小化时设备可能正好处于切换/暂停间隙，
    // 不能因为 transport 暂时是 STOPPED 就把投送输出丢掉
    if (session.output === 'device' && !localActive) {
      castOutput.value = 'device'
      castDevice.value = { udn: session.device_udn || '', name: session.device_name || '投送设备' }
      ensureCastDevice(castDevice.value)
      progress.value = Number(session.position_sec) || 0
      duration.value = Number(session.duration_sec) || 0
      castPollAt = Date.now()
      applyCastSession(session)
      playing.value = isCastPlaying()
      if (Array.isArray(data.tracks) && data.tracks.length && !queue.value.length) {
        queue.value = data.tracks
        currentIndex.value = Math.min(Number(session.index) || 0, data.tracks.length - 1)
      }
    }
    if (Array.isArray(data.devices) && data.devices.length) castDevices.value = data.devices
  } catch {
    /* 忽略：投送状态读取失败不影响本地播放 */
  }
}

async function loadCastDevices(scan = false) {
  castScanning.value = true
  try {
    const data = scan
      ? await client.post(props.api, '/cast/devices/refresh', { subnet: subnetHint() })
      : await client.get(props.api, '/cast/devices')
    if (Array.isArray(data.devices)) castDevices.value = data.devices
    ensureCastDevice(castDevice.value)
    if (scan && data.scanning) {
      setTimeout(() => {
        if (rootRef.value) loadCastDevices(false)
      }, 1600)
    }
  } catch (error) {
    showHint(error.message || '设备搜索失败')
  } finally {
    castScanning.value = false
  }
}

async function submitCastQueue() {
  if (!queue.value.length) return
  await client.post(props.api, '/cast/queue', {
    queue: queue.value.map((item) => item.id),
    tracks: queue.value,
    index: Math.max(0, currentIndex.value),
    shuffle_seed: 0,
  })
}

async function chooseDevice(device) {
  if (!device?.udn || castBusy.value) return
  if (device.online === false) {
    showHint('设备当前离线，点刷新重试')
    return
  }
  castBusy.value = true
  // 先淡出本地音频，等声量归零后再置为投送播放态
  await pauseWithFade()
  try {
    await submitCastQueue()
    const result = await client.post(props.api, '/cast/output', {
      target: 'device',
      device_udn: device.udn,
      track_id: current.value?.id || '',
      position: progress.value || 0,
      tracks: queue.value,
    })
    castOutput.value = 'device'
    castDevice.value = device
    applyCastSession(result?.session)
    castPollAt = Date.now()
    panel.value = ''
    showHint(`已投送到 ${device.name}`)
  } catch (error) {
    showHint(error.message || '投送失败')
  } finally {
    castBusy.value = false
  }
}

async function chooseWeb() {
  if (castBusy.value) return
  castBusy.value = true
  const position = progress.value || 0
  try {
    await client.post(props.api, '/cast/output', { target: 'web' })
    castOutput.value = 'web'
    castDevice.value = null
    resetCastState()
    panel.value = ''
    const track = current.value
    if (track?.stream_url) {
      const el = getAudio()
      el.src = client.assetUrl(track.stream_url)
      el.dataset.trackId = String(track.id)
      el.currentTime = Math.max(0, position)
      resumeWithFade()
    }
    showHint('已切回网页播放')
  } catch (error) {
    showHint(error.message || '切换失败')
  } finally {
    castBusy.value = false
  }
}

async function castControl(action, value) {
  try {
    const payload = value === undefined ? { action } : { action, value }
    const data = await sendCastCommand(props.api, payload)
    applyCastSession(data?.session)
    playing.value = isCastPlaying()
    return data
  } catch (error) {
    showHint(error.message || '投送控制失败')
    return null
  }
}

async function togglePlayback() {
  if (castOutput.value === 'device') {
    if (castCommandPending.value) return
    await castControl(isCastPlaying() ? 'pause' : 'play')
    return
  }
  toggle()
}

function playPrev() {
  if (castOutput.value === 'device') {
    castControl('prev')
    return
  }
  prev()
}

function playNext() {
  if (castOutput.value === 'device') {
    castControl('next')
    return
  }
  next()
}

async function pollCast() {
  if (castOutput.value !== 'device') return
  try {
    const data = await client.get(props.api, '/cast/status')
    const session = data.session || {}
    progress.value = Number(session.position_sec) || 0
    duration.value = Number(session.duration_sec) || duration.value
    castPollAt = Date.now()
    if (!castCommandPending.value) {
      applyCastSession(session)
      playing.value = isCastPlaying()
    }
    if (Array.isArray(session.queue) && session.queue.length) {
      const index = Number(session.index) || 0
      currentIndex.value = index
      if (data.track) {
        const found = queue.value.findIndex((item) => item.id === data.track.id)
        if (found >= 0) {
          currentIndex.value = found
        } else if (queue.value[index]?.id !== data.track.id) {
          const nextQueue = [...queue.value]
          nextQueue[index] = data.track
          queue.value = nextQueue
        }
      }
    }
  } catch {
    /* 静默失败，下一轮继续 */
  }
}

function onDocumentPointerDown(event) {
  if (!rootRef.value) return
  if (!rootRef.value.contains(event.target)) {
    panel.value = ''
    volOpen.value = false
  }
}
watch(castOutput, (value) => {
  if (castTimer) clearInterval(castTimer)
  castTimer = value === 'device' ? setInterval(pollCast, 4000) : null
})

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
  window.addEventListener('resize', onWindowResize)
  window.visualViewport?.addEventListener('resize', onWindowResize)
  nextTick(() => {
    clampToViewport()
    measureTop()
  })
  clockTimer = setInterval(() => {
    clock.value = Date.now()
  }, 250)
  loadCastState()
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  window.removeEventListener('resize', onWindowResize)
  window.visualViewport?.removeEventListener('resize', onWindowResize)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  clearTimeout(hintTimer)
  if (castTimer) clearInterval(castTimer)
  if (clockTimer) clearInterval(clockTimer)
})
</script>

<template>
  <div
    ref="rootRef"
    class="mp-float"
    :class="{ 'pop-down': popDown, dragging }"
    :style="rootStyle"
    role="complementary"
    aria-label="音乐播放器悬浮条"
    @click.capture="onRootClickCapture"
  >
    <div class="mp-float-card" @pointerdown="onPointerDown">
      <div class="mp-float-progress" title="点击跳转" @click.stop="onSeek">
        <i :style="{ width: `${progressPct}%` }"></i>
      </div>

      <div class="mp-float-body">
        <button class="mp-float-cover" title="打开完整播放器" @click="emit('expand')">
          <img v-if="coverUrl" :src="coverUrl" alt="" @error="hideCover" />
          <svg v-else viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6zm-2 14a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" />
          </svg>
        </button>

        <button class="mp-float-meta" title="打开完整播放器" @click="emit('expand')">
          <b>{{ title }}</b>
          <i>{{ subtitle }}</i>
        </button>

        <span class="mp-float-time">{{ fmt(displayProgress) }}</span>

        <div class="mp-float-tools">
          <div class="mp-float-controls">
            <button title="上一首" @click="playPrev">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM19 5.5v13L9 12z" /></svg>
            </button>
            <button class="mp-float-play" :title="activePlaying ? '暂停' : '播放'" @click="togglePlayback">
              <svg v-if="activePlaying" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
              <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13L19 12z" /></svg>
            </button>
            <button title="下一首" @click="playNext">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
            </button>
          </div>

          <div class="mp-float-extras">
            <button title="停止并清空播放" @click="clearAll">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z" /></svg>
            </button>
            <button
              :class="{ on: floatingLyricsVisible }"
              :title="floatingLyricsVisible ? '关闭悬浮歌词' : '显示悬浮歌词'"
              @click="toggleLyrics"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.8L5 20.6V17H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm2 4h12v1.8H6V9zm0 4h8v1.8H6V13z" />
              </svg>
            </button>
            <button :title="playModeTitle" @click="cycleMode">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="playModePath" /></svg>
            </button>
            <button :class="{ liked: isLiked }" :title="isLiked ? '取消喜欢' : '我喜欢'" @click="toggleLike">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z"
                />
              </svg>
            </button>
            <div class="mp-float-volwrap">
              <button :title="`音量 ${Math.round(volume * 100)}%`" :class="{ on: volOpen }" @click.stop="volOpen = !volOpen">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path v-if="volume <= 0.001" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3 2.5-2.5 1.4 1.4L17.9 13l2.5 2.5-1.4 1.4L16.5 14l-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5z" />
                  <path v-else-if="volume < 0.35" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z" />
                  <path v-else d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2zM14.5 3.2v2.1a6.9 6.9 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
                </svg>
              </button>
            </div>
            <button :class="{ 'cast-on': castOutput === 'device', on: panel === 'cast' }" title="播放输出" @click="togglePanel('cast')">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M1 18v3h3a3 3 0 0 0-3-3zm0-4v2a7 7 0 0 1 7 7h2a9 9 0 0 0-9-9zm0-4v2a11 11 0 0 1 11 11h2A13 13 0 0 0 1 10zm20-7H3a2 2 0 0 0-2 2v3h2V5h18v14h-7v2h7a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z"
                />
              </svg>
            </button>
            <button :class="{ on: panel === 'queue' }" title="播放列表" @click="togglePanel('queue')">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18A3 3 0 1 0 19 17V8h3V6h-5z" />
              </svg>
            </button>
          </div>
        </div>

        <button class="mp-float-close" title="收起悬浮条（音乐继续播放）" @click="emit('dismiss')">✕</button>
      </div>
    </div>

    <div v-if="volOpen" class="mp-float-vol" @click.stop @wheel.prevent="onVolumeWheel">
      <button class="mp-vol-step mp-vol-mute" :title="isMuted ? '取消静音' : '静音'" @click.stop="toggleMute">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path v-if="isMuted" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3 2.5-2.5 1.4 1.4L17.9 13l2.5 2.5-1.4 1.4L16.5 14l-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5z" />
          <path v-else d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z" />
        </svg>
      </button>
      <button class="mp-vol-step" title="减小音量" @click.stop="nudgeVolume(-0.05)">−</button>
      <input type="range" min="0" max="100" :value="Math.round(volume * 100)" @input="onVolumeInput" />
      <span>{{ Math.round(volume * 100) }}%</span>
      <button class="mp-vol-step" title="增大音量" @click.stop="nudgeVolume(0.05)">+</button>
    </div>

    <div v-if="panel === 'queue'" class="mp-float-pop">
      <div class="mp-pop-head">
        <b>播放列表</b>
        <span>{{ queue.length }} 首</span>
      </div>
      <div class="mp-pop-list">
        <div v-for="(track, index) in queue" :key="`${track.id}-${index}`" class="mp-pop-row">
          <div
            class="mp-pop-track"
            :class="{ on: index === currentIndex }"
            role="button"
            tabindex="0"
            @click="selectTrack(index)"
            @keydown.enter="selectTrack(index)"
          >
            <span class="mp-pop-cover">
              <img v-if="track.cover_url" :src="client.assetUrl(track.cover_url)" alt="" loading="lazy" @error="hideCover" />
              <i v-else>♪</i>
            </span>
            <span class="mp-pop-main">
              <b>{{ displayTitle(track) }}</b>
              <i>{{ track.artist || '—' }}</i>
            </span>
            <span class="mp-pop-dur">{{ fmt(track.duration) }}</span>
            <span class="mp-pop-acts">
              <span role="button" title="上移" :class="{ disabled: index === 0 }" @click.stop="moveRow(index, -1)">▲</span>
              <span
                role="button"
                title="下移"
                :class="{ disabled: index === queue.length - 1 }"
                @click.stop="moveRow(index, 1)"
              >▼</span>
              <span role="button" title="更多" @click.stop="toggleMore(index)">⋯</span>
              <span role="button" title="移出队列" @click.stop="removeRow(index)">✕</span>
            </span>
          </div>
          <div v-if="moreIndex === index" class="mp-pop-more">
            <button @click.stop="playThisNext(index)">下一首播放</button>
            <button @click.stop="moveRowToEnd(index)">移到队列末尾</button>
            <button @click.stop="removeRow(index)">移出队列</button>
          </div>
        </div>
        <div v-if="!queue.length" class="mp-pop-empty">播放列表为空</div>
      </div>
    </div>

    <div v-if="panel === 'cast'" class="mp-float-pop">
      <div class="mp-pop-head">
        <b>播放输出</b>
        <button :disabled="castScanning" @click="loadCastDevices(true)">
          {{ castScanning ? '搜索中…' : '刷新' }}
        </button>
      </div>
      <div class="mp-pop-list">
        <button class="mp-pop-cast" :class="{ on: castOutput === 'web' }" @click="chooseWeb">
          <i class="mp-pop-radio" />
          <span>网页播放</span>
          <em v-if="castOutput === 'web'">当前</em>
        </button>
        <button
          v-for="device in castDevices"
          :key="device.udn || device.location"
          class="mp-pop-cast"
          :class="{ on: isCurrentCast(device), off: device.online === false }"
          :disabled="castBusy"
          @click="chooseDevice(device)"
        >
          <i class="mp-pop-radio" />
          <span>{{ device.name || 'DLNA 设备' }}</span>
          <em v-if="isCurrentCast(device)">当前</em>
        </button>
        <div v-if="!castDevices.length" class="mp-pop-empty">未发现 DLNA 设备</div>
      </div>
    </div>

    <div v-if="hint" class="mp-float-hint">{{ hint }}</div>
  </div>
</template>

<style scoped>
.mp-float {
  position: fixed;
  right: calc(82px + env(safe-area-inset-right, 0px));
  bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  z-index: 2600;
  box-sizing: border-box;
  width: min(500px, calc(100vw - 110px));
  -webkit-tap-highlight-color: transparent;
  will-change: transform;
}

.mp-float button {
  font-family: inherit;
}

.mp-float-card {
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  background: rgba(15, 16, 23, 0.94);
  box-shadow: 0 16px 44px rgba(0, 0, 0, 0.48);
  color: #f4f2ff;
  backdrop-filter: blur(18px);
  animation: mp-float-in 160ms ease-out;
  cursor: grab;
  touch-action: none;
}

.mp-float.dragging .mp-float-card {
  cursor: grabbing;
}

@keyframes mp-float-in {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.mp-float-progress {
  height: 3px;
  background: rgba(255, 255, 255, 0.12);
  cursor: pointer;
}

.mp-float-progress i {
  display: block;
  height: 100%;
  border-radius: 0 999px 999px 0;
  background: linear-gradient(90deg, #8b5cf6, #c084fc);
}

.mp-float-body {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 8px 8px 10px;
}

.mp-float-cover {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 38px;
  height: 38px;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: 9px;
  background: rgba(139, 92, 246, 0.18);
  color: #c4a2ff;
  cursor: pointer;
}

.mp-float-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.mp-float-cover svg {
  width: 19px;
  height: 19px;
  fill: currentColor;
}

.mp-float-meta {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.mp-float-meta b {
  overflow: hidden;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.mp-float-meta i {
  overflow: hidden;
  font-size: 11px;
  font-style: normal;
  color: rgba(244, 242, 255, 0.55);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.mp-float-time {
  flex: none;
  padding: 0 2px;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  color: rgba(244, 242, 255, 0.45);
}

.mp-float-tools {
  display: flex;
  flex: none;
  align-items: center;
  gap: 6px;
  margin-left: auto;
}

.mp-float-controls,
.mp-float-extras {
  display: flex;
  align-items: center;
  gap: 1px;
}

.mp-float-extras {
  margin-left: 4px;
  padding-left: 6px;
  border-left: 1px solid rgba(255, 255, 255, 0.1);
}

/* 音量按钮与滑杆浮层（浮层挂在根节点上，避免被卡片 overflow 裁掉） */
.mp-float-volwrap { display: flex; align-items: center; }
.mp-float-vol {
  position: absolute;
  right: 10px;
  bottom: calc(100% + 8px);
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 9px;
  background: rgba(17, 18, 26, 0.97);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
}
.mp-float-vol input { width: 100px; accent-color: #8b5cf6; }
.mp-float-vol span { width: 32px; font-size: 10px; text-align: right; color: rgba(244, 242, 255, 0.6); }
.mp-vol-step {
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(244, 242, 255, 0.85);
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
.mp-vol-mute { color: rgba(244, 242, 255, 0.65); }
/* 喇叭图标本身左边是箱体、右边是声波，视觉重心偏左，这里补 1px 让它看起来居中 */
.mp-vol-mute svg { width: 15px; height: 15px; fill: currentColor; transform: translateX(1px); }
.mp-float.pop-down .mp-float-vol { top: calc(100% + 8px); bottom: auto; }

.mp-float-controls button,
.mp-float-extras button,
.mp-float-close {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: rgba(244, 242, 255, 0.78);
  cursor: pointer;
}

.mp-float-extras button.on,
.mp-float-extras button.on:hover,
.mp-float-extras button.liked,
.mp-float-extras button.liked:hover {
  color: #c084fc;
}
.mp-float-extras button.on { background: rgba(139, 92, 246, 0.22); }
.mp-float-extras button.cast-on,
.mp-float-extras button.cast-on:hover { color: #34d399; }

/* hover 只在真有鼠标的设备生效：手机触屏点击后 :hover 会「粘住」，
   把 .on / .liked 的状态色覆盖成白色 */
@media (hover: hover) {
  .mp-float-controls button:hover,
  .mp-float-extras button:hover,
  .mp-float-close:hover {
    background: rgba(255, 255, 255, 0.09);
    color: #fff;
  }
  .mp-vol-step:hover { background: rgba(139, 92, 246, 0.3); color: #fff; }
}

.mp-float-controls svg,
.mp-float-extras svg {
  width: 15px;
  height: 15px;
  fill: currentColor;
}

.mp-float-controls .mp-float-play {
  width: 32px;
  height: 32px;
  background: linear-gradient(135deg, #8b5cf6, #a855f7);
  color: #fff;
}

.mp-float-controls .mp-float-play svg {
  width: 18px;
  height: 18px;
}

.mp-float-close {
  width: 20px;
  height: 20px;
  margin-left: 2px;
  font-size: 11px;
  color: rgba(244, 242, 255, 0.42);
}

.mp-float-pop {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  left: 0;
  display: flex;
  flex-direction: column;
  max-height: min(52vh, 420px);
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  background: rgba(17, 18, 26, 0.97);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.5);
  color: #f4f2ff;
  backdrop-filter: blur(18px);
  animation: mp-float-in 140ms ease-out;
}

.mp-pop-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.mp-pop-head b {
  font-size: 12px;
}

.mp-pop-head span {
  font-size: 10px;
  color: rgba(244, 242, 255, 0.45);
}

.mp-pop-head button {
  margin-left: auto;
  padding: 3px 8px;
  border: 0;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(244, 242, 255, 0.8);
  font-size: 10px;
  cursor: pointer;
}

.mp-pop-list {
  flex: 1;
  overflow-y: auto;
  padding: 4px;
}

.mp-pop-track {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 6px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
  user-select: none;
}

.mp-pop-track:hover {
  background: rgba(255, 255, 255, 0.06);
}

.mp-pop-track.on {
  background: rgba(139, 92, 246, 0.16);
}

.mp-pop-cover {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 30px;
  height: 30px;
  overflow: hidden;
  border-radius: 6px;
  background: rgba(139, 92, 246, 0.15);
  color: #b79cff;
}

.mp-pop-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.mp-pop-cover i {
  font-size: 12px;
  font-style: normal;
}

.mp-pop-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.mp-pop-main b {
  overflow: hidden;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.mp-pop-main i {
  overflow: hidden;
  font-size: 10px;
  font-style: normal;
  color: rgba(244, 242, 255, 0.5);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.mp-pop-track.on .mp-pop-main b {
  color: #c4a2ff;
}

.mp-pop-dur {
  flex: none;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  color: rgba(244, 242, 255, 0.4);
}

.mp-pop-row + .mp-pop-row {
  margin-top: 2px;
}

.mp-pop-acts {
  display: flex;
  flex: none;
  align-items: center;
  gap: 1px;
  margin-left: 2px;
}

.mp-pop-acts > span {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border-radius: 4px;
  color: rgba(244, 242, 255, 0.45);
  font-size: 9px;
  cursor: pointer;
}

.mp-pop-acts > span:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.mp-pop-acts > span.disabled {
  opacity: 0.25;
  pointer-events: none;
}

.mp-pop-more {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  padding: 1px 6px 7px 42px;
}

.mp-pop-more button {
  padding: 4px 8px;
  border: 0;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(244, 242, 255, 0.82);
  font-size: 10px;
  cursor: pointer;
}

.mp-pop-more button:hover {
  background: rgba(139, 92, 246, 0.28);
  color: #fff;
}

.mp-pop-cast {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 9px 8px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}

.mp-pop-cast:hover {
  background: rgba(255, 255, 255, 0.06);
}

.mp-pop-cast.off {
  opacity: 0.45;
}

.mp-pop-cast span {
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.mp-pop-cast em {
  font-size: 10px;
  font-style: normal;
  color: #c4a2ff;
}

.mp-pop-radio {
  width: 8px;
  height: 8px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 50%;
}

.mp-pop-cast.on .mp-pop-radio {
  border-color: #a855f7;
  background: #a855f7;
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.18);
}

.mp-pop-empty {
  padding: 18px 8px;
  font-size: 11px;
  color: rgba(244, 242, 255, 0.4);
  text-align: center;
}

.mp-float-hint {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  padding: 5px 10px;
  border-radius: 8px;
  background: rgba(30, 31, 40, 0.96);
  color: #e9e5ff;
  font-size: 11px;
  white-space: nowrap;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.35);
}

/* 拖到屏幕上半区时，面板改为向下展开 */
.mp-float.pop-down .mp-float-pop,
.mp-float.pop-down .mp-float-hint {
  top: calc(100% + 8px);
  bottom: auto;
}

@media (max-width: 700px) {
  .mp-float {
    right: calc(80px + env(safe-area-inset-right, 0px));
    bottom: calc(84px + env(safe-area-inset-bottom, 0px));
    left: 8px;
    width: auto;
  }

  .mp-float-body {
    flex-wrap: wrap;
    padding: 8px;
  }

  .mp-float-meta {
    flex: 1 1 120px;
  }

  .mp-float-time {
    display: none;
  }

  .mp-float-tools {
    order: 3;
    width: 100%;
    justify-content: center;
    margin-left: 0;
  }

  .mp-float-extras {
    margin-left: 8px;
  }

  .mp-float-close {
    margin-left: auto;
  }
}
</style>
