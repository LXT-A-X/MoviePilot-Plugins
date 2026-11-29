<script setup>
import { computed, inject, markRaw, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, watchEffect } from 'vue'
import { parseLrc, parseLrcLike } from '@applemusic-like-lyrics/lyric'
import client from '../api/client'
import {
  queue,
  currentIndex,
  playing,
  progress,
  duration,
  buffered,
  volume,
  playMode,
  current,
  canNext,
  getAudio,
  getExistingAudio,
  getAnalyserBundleIfReady,
  warmUpAnalyser,
  mediaSessionEnabled,
  fallbackTranscode,
  setCastRouter,
  setToastHandler,
  setPluginApi,
  updateMediaSession,
  setFadeSettings,
  play as playAudio,
  next as nextAudio,
  prev as prevAudio,
  seekTo as seekAudio,
  stop as stopAudio,
  resumeWithFade,
  pauseWithFade,
  toggle as togglePlayback,
  clearPlaybackState,
  applyEqualizerSettings,
  cachedLyrics,
  fetchLyrics,
  saveProgressNow,
  initNativeAudio,
  nativePlaying,
  nativeSpectrumActive,
  getNativeSpectrum,
  activateNativeSpectrum,
  nativeArtworkUrl,
  syncNativeStatus,
  setNativeNowPlayingExtra,
  setNativeLikeHandler,
  setNativeActionHandler,
} from '../playback'
import { BAND_COUNTS, MAX_GAIN, DEFAULT_BANDS, bandLayout, flatGains, normalizeBands } from '../equalizer'
import SettingsPanel from './SettingsPanel.vue'
import { vMarquee } from '../marquee'
import { resumeMiniBar, showMiniBar, suspendMiniBar, dismissMiniBar } from '../miniBar'
import {
  applyCastSession,
  castCommandPending,
  castOnlineCodec,
  castTransportState,
  isCastPlaying,
  resetCastState,
  sendCastCommand,
} from '../castState'
import { hideFloatingLyrics } from '../lyricsBar'
import { consumeNowPlayingRequest, registerNpOpener } from '../uiState'
import {
  installBridge,
  isNativeHost,
  isShellHost,
  notifyMounted,
  closePlugin,
  reportBack,
  onHostEvent,
} from '../bridge'
import {
  hideNativeLyricOverlay,
  nativeClearNowPlaying,
  nativeSetNowPlaying,
  onNativeLyricOverlayAction,
  requestMicrophoneAccess,
  setKeepScreenOn,
  supportsLyricOverlay,
  supportsNativeSpectrum,
  updateNativeLyricOverlay,
} from '../nativeAudio'

const props = defineProps({
  // 原生容器可能不注入 axios 实例，客户端会自动回落到桥接请求
  api: { type: Object, default: null },
  // MoviePilot App 注入的插件 SDK（含 native.audio 能力）
  hostSdk: { type: Object, default: null },
  mode: { type: String, default: 'page' },
  pluginId: { type: String, default: 'MusicPlayer' },
})
const emit = defineEmits(['close'])

const navs = [
  { key: 'discover', label: '发现' },
  { key: 'albums', label: '专辑' },
  { key: 'folders', label: '本地' },
  { key: 'netease', label: '网易云' },
  { key: 'liked', label: '收藏' },
  { key: 'artists', label: '艺人' },
  { key: 'settings', label: '设置' },
]

const view = ref('discover')
const folder = ref({ path: '', parent: '', roots: [], dirs: [], tracks: [] })
const folderLoading = ref(false)
const LOCAL_MODE_KEY = 'mp_local_mode'
const LOCAL_PAGE_SIZE = 300
// '' 表示还没选过显示方式：不展示任何列表，等用户点上方按钮
const localMode = ref(loadLocalMode())
const localTracks = ref([])
const localTotal = ref(0)
const localLoading = ref(false)
const loading = ref(false)
const albums = ref([])
const total = ref(0)
const artists = ref([])
const likedTracks = ref([])
const likedLoading = ref(false)
const searchResults = ref([])
const searchText = ref('')
const albumDetail = ref(null)
const stats = ref(null)
const scanInfo = ref(null)
const liked = ref(loadLiked())
const npOpen = ref(false)
const NP_COMPACT_KEY = 'mp_np_compact'
const npCompact = ref(loadSideCollapsed(NP_COMPACT_KEY))
const queueOpen = ref(false)
const SIDE_COLLAPSE_KEY = props.mode === 'dialog' ? 'mp_dialog_bar_extras_collapsed' : 'mp_bar_extras_collapsed'
const sideCollapsed = ref(loadSideCollapsed(SIDE_COLLAPSE_KEY))
const effect = ref('vinyl')
const vuStyle = ref('bar')
const spectrumMode = ref('1/6')
const stylePanelOpen = ref(false)
const lyricStyle = ref({ fontSize: 22, color: '#ffffff', translationSize: 15, translationColor: '#b9b4c7' })
const LYRIC_SOURCE_KEY = 'mp_lyric_source'
const lyricSourceMode = ref(loadLyricSourceMode())
const lyricSource = ref('')
const lyricsOpen = ref(true)
const lyricPanelOpen = ref(false)
// 预设颜色：安卓 WebView 里 <input type="color"> 常常点不开，给一组色块兜底
const LYRIC_COLOR_PRESETS = ['#ffffff', '#f2f2f7', '#ffe9a8', '#a5f3fc', '#f9a8d4', '#c4b5fd', '#86efac']
// 悬浮歌词浮层：宿主实现了浮层 API 才显示开关，偏好存本地
const LYRIC_OVERLAY_KEY = 'mp_lyric_overlay'
const lyricOverlayEnabled = ref(localStorage.getItem(LYRIC_OVERLAY_KEY) === '1')
const lyricOverlaySupported = ref(false)
// DLNA 投送
const castOutput = ref('web')
const castDevice = ref(null)
const castDevices = ref([])
const castPanelOpen = ref(false)
const barCastOpen = ref(false)
const castScanning = ref(false)
const castBusy = ref(false)
const castCodec = ref('direct')
const castBitrate = ref(0)
const castInfoOpen = ref(false)
const castInfoDevice = ref(null)
const castInfo = ref(null)
const castInfoLoading = ref(false)
const castInfoError = ref('')
const playbackInfo = ref(null)
let playbackInfoSeq = 0
let castVolumeTimer = null
let savedWebVolume = volume.value
let volumeTouchedAt = 0
let preMuteVolume = 0.5
let castProgressAt = 0
// 投送恢复播放/跳转后设备要缓冲：在设备真正出声前把时间轴钉住，避免频谱比声音先走
let castHoldFrom = -1
let castHoldAt = 0
let castHoldPollTimer = null
let castPollInflight = false
const CAST_HOLD_MAX_MS = 5000
// 轻量整行歌词：{ startTime, endTime, text, translated }，单位毫秒
const lyricLines = shallowRef([])
const lyricClock = ref(0)
// 用户同步微调（毫秒，正数=歌词提前）；网页与投送分开存，投送设备回报位置普遍偏慢
const lyricOffsetMs = ref(0)
const castLyricOffsetMs = ref(1000)
const activeLyricOffset = computed(() =>
  castOutput.value === 'device' ? castLyricOffsetMs.value : lyricOffsetMs.value,
)
// 原始歌词文本：调整同步后直接在本地重解析，不用重新请求歌词接口
const lyricRawText = ref('')
const lyricRawTranslated = ref('')
let lyricOffsetTimer = null
const contentRef = ref(null)
const fxCanvas = ref(null)
const toastText = ref('')
const coverVersion = ref(0)
const coverPickerOpen = ref(false)
const coverQuery = ref('')
const coverCandidates = ref([])
const coverSearching = ref(false)
const MATCH_SOURCE_KEY = 'mp_match_source'
const matchSource = ref(loadMatchSource())
const matchTrack = ref(null)
const matchOrigin = ref('player')
const writeBackEnabled = ref(true)
const previewOpen = ref(false)
const previewItem = ref(null)
const previewData = ref(null)
const previewLoading = ref(false)
const hostToast = inject('moviepilot:toast', null)
const volOpen = ref(false)
const volTrack = ref(null)
const volOpenNp = ref(false)
const volTrackNp = ref(null)
const rootRef = ref(null)
const fxMenuOpen = ref(false)
const trackMenuOpen = ref(false)
const trackMenuTrack = ref(null)
const trackMenuOrigin = ref('list')
const trackMenuPos = ref({ x: 0, y: 0 })
const trackMenuRef = ref(null)
const trackMenuReady = ref(false)
const trackDetailOpen = ref(false)
/* ---- 调音（均衡器）：只影响网页播放，预设存插件后端 ---- */
const eqOpen = ref(false)
const eqPresets = ref([])
const eqActiveId = ref('')
const eqName = ref('')
const eqEnabled = ref(false)
const eqBands = ref(DEFAULT_BANDS)
const eqGains = ref(flatGains(DEFAULT_BANDS))
const eqPreamp = ref(0)
const eqAuto = ref(true)
const eqAutoCompensation = computed(() => {
  if (!eqAuto.value) return 0
  const maxBoost = Math.max(0, ...eqGains.value.map((value) => Number(value) || 0))
  // 和 equalizer.js 保持一致：提升量之外再多留 1.5dB 余量给瞬态峰值
  return maxBoost > 0 ? -(maxBoost + 1.5) : 0
})
const eqBusy = ref(false)
const eqBandLayout = computed(() =>
  bandLayout(eqBands.value).map((band) => ({
    ...band,
    label: band.freq >= 1000
      ? `${(band.freq / 1000).toFixed(band.freq % 1000 ? 1 : 0)}k`
      : String(band.freq),
  })),
)
const insertOpen = ref(false)
const insertQuery = ref('')
const insertResults = ref([])
const insertLoading = ref(false)
const lyricTime = ref(0)
let lyricTimer = null
let lyricTick = 0
// 最近一次手动拖动进度条的时间：允许这段时间内歌词时间自由回退
let lyricSeekAt = 0

/* ------------------------------------------------------------------ 网易云在线 */
const netease = ref({ logged_in: false, profile: {}, quality: 'exhigh', quality_options: [] })
const neteaseLoading = ref(false)
const neteaseDaily = ref([])
const neteasePlaylists = ref([])
const neteaseLikedTracks = ref([])
// 网易云红心 id 缓存到本地：组件重建（最小化回来、切屏回来）时先按缓存显示，
// 否则会先闪成「未收藏」，等接口返回再变回红心
const NETEASE_LIKED_KEY = 'mp_netease_liked_ids'
function loadNeteaseLikedIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(NETEASE_LIKED_KEY) || '[]')
    return Array.isArray(raw) ? raw.map((id) => String(id)) : []
  } catch {
    return []
  }
}
const neteaseLikedIds = ref(loadNeteaseLikedIds())
watch(neteaseLikedIds, (ids) => {
  try {
    localStorage.setItem(NETEASE_LIKED_KEY, JSON.stringify(ids))
  } catch {
    /* 忽略 */
  }
}, { deep: true })
const neteaseDetail = ref(null)
const neteaseDetailLoading = ref(false)
const neteaseSearchResults = ref([])
const neteaseAlbumResults = ref([])
const folderResults = ref([])
const neteaseSearching = ref(false)
// 登录
const neteaseLoginOpen = ref(false)
const neteaseLoginTab = ref('qr')
const neteaseQr = ref(null)
const neteaseQrStatus = ref('')
const neteaseQrLoading = ref(false)
let neteaseQrTimer = null
const neteaseSms = ref({ phone: '', captcha: '', sending: false, verifying: false, countdown: 0 })
let neteaseSmsTimer = null
const neteaseCookieLogin = ref({ cookie: '', busy: false })
// 音质切换与歌单收藏
const qualityBusy = ref(false)
const qualityMenuOpen = ref(false)
const qualityMenuPos = ref({ left: 0, bottom: 0 })
const qualityMenuStyle = computed(() => ({
  left: `${qualityMenuPos.value.left}px`,
  bottom: `${qualityMenuPos.value.bottom}px`,
}))
const playlistPickerOpen = ref(false)
const playlistPickerTrack = ref(null)
const playlistPickerBusy = ref(false)

function isNeteaseTrack(track) {
  return String(track?.source || '') === 'netease' || String(track?.id || '').startsWith('netease:')
}

// 二维码优先用后端生成的 SVG，缺 qrcode 依赖时回退到在线二维码服务
const qrImageUrl = computed(() => {
  const svg = neteaseQr.value?.svg
  if (svg) return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  const url = neteaseQr.value?.url
  if (!url) return ''
  return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(url)}`
})

const neteaseQualityLabel = computed(() => {
  const level = netease.value.quality
  const hit = (netease.value.quality_options || []).find((item) => item.value === level)
  return hit ? hit.label : '极高'
})

const NET_QUALITY_SHORT = { standard: '128', higher: '192', exhigh: '320', lossless: 'SQ', hires: 'HR' }
const neteaseQualityShort = computed(() => NET_QUALITY_SHORT[netease.value.quality] || 'HQ')

/** 底部音质图标：点击向上弹出音质选择框。 */
function openQualityMenu(event) {
  if (!isNeteaseTrack(current.value)) {
    toast('当前不是网易云在线歌曲')
    return
  }
  if (qualityMenuOpen.value) {
    qualityMenuOpen.value = false
    return
  }
  const rect = event?.currentTarget?.getBoundingClientRect?.()
  const rootRect = rootRef.value?.getBoundingClientRect?.()
  const width = 172
  if (rect && rootRect) {
    const left = Math.min(
      Math.max(8, rect.left - rootRect.left + rect.width / 2 - width / 2),
      Math.max(8, rootRect.width - width - 8),
    )
    qualityMenuPos.value = { left, bottom: Math.max(8, rootRect.bottom - rect.top + 10) }
  } else {
    qualityMenuPos.value = { left: 12, bottom: 80 }
  }
  qualityMenuOpen.value = true
}

async function chooseNeteaseQuality(level) {
  qualityMenuOpen.value = false
  await switchNeteaseQuality(level)
}

const neteaseLoggedIn = computed(() => !!netease.value.logged_in)

/** 界面用播放状态：投送时以设备真实状态为准，避免本地音频 pause 事件导致图标错误。 */
const activePlaying = computed(() => (castOutput.value === 'device' ? isCastPlaying() : playing.value))
// 投送到 DLNA 设备：本地没有音频可解码，可视化只保留黑胶与简约两种
const castingOutput = computed(() => castOutput.value === 'device')
// 是否运行在 MoviePilot App 容器里（音频由原生解码）
const hostNative = ref(false)
// 频谱/VU 需要音频数据：投送时没有；App 里只有拿到原生频谱（2.0.7+）才可用
// 频谱/VU 需要音频数据：投送时没有；App 里只有宿主支持原生频谱（2.0.7+）才可用。
// 支持但尚未激活（如未授予麦克风权限）时仍显示入口，点击时再申请权限。
const spectrumUnavailable = computed(
  () => castingOutput.value || (hostNative.value && !supportsNativeSpectrum()),
)


/** 底部播放条副标题：网易云在线歌曲明确标出来源。 */
const barSubtitle = computed(() => {
  const track = current.value
  if (!track) return '选择一张专辑开始'
  const base = track.artist || track.album || ''
  return isNeteaseTrack(track) ? `网易云 · ${base}` : base
})

function coverSrc(item) {
  if (!item?.cover_url) return ''
  const base = client.assetUrl(item.cover_url)
  if (!coverVersion.value) return base
  return `${base}${base.includes('?') ? '&' : '?'}v=${coverVersion.value}`
}

/** 列表/播放页统一显示「原曲名 · 中文译名」。 */
function displayTitle(track) {
  if (!track) return ''
  const name = String(track.title || '')
  const zh = String(track.title_zh || '').trim()
  return zh && zh !== name.trim() ? `${name} · ${zh}` : name
}

/** 艺人头像：优先在线刮削结果，取不到时退回专辑封面。 */
function artistAvatarSrc(artist) {
  const url = artist?.avatar_url || artist?.cover_url
  return url ? client.assetUrl(url) : ''
}

function onArtistAvatarError(event, artist) {
  const img = event.target
  const fallback = artist?.cover_url ? client.assetUrl(artist.cover_url) : ''
  if (fallback && !img.dataset.fallback) {
    img.dataset.fallback = '1'
    img.src = fallback
    return
  }
  img.style.display = 'none'
}

const hasMore = computed(() => albums.value.length < total.value)
const isLiked = computed(() => {
  const track = current.value
  if (!track) return false
  if (isNeteaseTrack(track)) return neteaseLikedIds.value.includes(String(track.source_id || ''))
  return liked.value.includes(track.id)
})
const progressPct = computed(() => (duration.value ? Math.min(100, (progress.value / duration.value) * 100) : 0))
// 进度条拖拽状态：拖动时先用预览值显示，松手才真正 seek
const seekDragging = ref(false)
const seekPreview = ref(0)
// 投送时设备每 4 秒才回报一次进度，用采样时间外推成平滑进度，避免进度条一跳 2 秒
const castTick = ref(0)
const displayProgress = computed(() => {
  if (castOutput.value !== 'device' || !isCastPlaying()) return progress.value
  const extra = !castHolding() ? Math.max(0, (castTick.value - castProgressAt) / 1000) : 0
  const total = Number(duration.value) || 0
  const value = progress.value + extra
  return total > 0 ? Math.min(total, value) : value
})
const displayProgressPct = computed(() => {
  const total = Number(duration.value) || 0
  if (seekDragging.value) {
    return total ? Math.min(100, Math.max(0, (seekPreview.value / total) * 100)) : 0
  }
  return duration.value ? Math.min(100, Math.max(0, (displayProgress.value / duration.value) * 100)) : 0
})
// 已缓冲进度：只画到已下载位置，颜色比播放进度淡
const bufferedPct = computed(() => {
  const total = Number(duration.value) || 0
  if (!total) return 0
  return Math.min(100, Math.max(displayProgressPct.value, (Number(buffered.value) / total) * 100))
})
const volumePct = computed(() => volume.value * 100)
const statusText = computed(() => {
  if (!stats.value) return '连接中…'
  const total = Number(stats.value.stats?.tracks) || 0
  return total > 0 ? `本地 ${total}` : '曲库为空'
})
const heroStyle = computed(() => {
  const album = albums.value[0]
  const url = coverSrc(album)
  if (!url) return {}
  return { backgroundImage: `linear-gradient(90deg, rgba(8,9,14,.94) 8%, rgba(8,9,14,.55) 55%, rgba(8,9,14,.2)), url("${url}")` }
})
const npStyle = computed(() => {
  const url = coverSrc(current.value)
  return url ? { backgroundImage: `url("${url}")` } : {}
})
const amllStyle = computed(() => ({
  '--mp-lyric-font-size': `${lyricStyle.value.fontSize}px`,
  '--mp-lyric-color': lyricStyle.value.color,
  '--mp-lyric-translation-size': `${lyricStyle.value.translationSize}px`,
  '--mp-lyric-translation-color': lyricStyle.value.translationColor,
}))
const npMeta = computed(() => {
  const track = current.value
  if (!track) return []
  if (isNeteaseTrack(track)) {
    const items = []
    if (track.album) items.push(track.album)
    if (track.duration) items.push(fmt(track.duration))
    return items
  }
  const items = []
  if (track.codec) items.push(`${String(track.codec).toUpperCase()}${track.lossless ? ' · 无损' : ''}`)
  if (track.bit_depth) items.push(`${track.bit_depth}bit`)
  if (track.sample_rate) items.push(`${(track.sample_rate / 1000).toFixed(1).replace(/\.0$/, '')}kHz`)
  if (track.channels > 0) items.push(`${track.channels}声道`)
  if (track.bitrate) items.push(`${Math.round(track.bitrate / 1000)}kbps`)
  if (track.size) {
    items.push(track.size >= 1073741824 ? `${(track.size / 1073741824).toFixed(1)}GB` : `${(track.size / 1048576).toFixed(1)}MB`)
  }
  if (track.duration) items.push(fmt(track.duration))
  return items
})
// 网易云各档位对应的实际编码：标准/较高/极高低为 MP3，无损/Hi-Res 为 FLAC
const NET_CODEC = { standard: 'MP3', higher: 'MP3', exhigh: 'MP3', lossless: 'FLAC', hires: 'FLAC' }
const NET_LEVEL_RANK = { standard: 0, higher: 1, exhigh: 2, lossless: 3, hires: 4 }
// 这首歌实际会请求到的音质：stream_url 里的 level 是创建时按账号设置写入的，
// 再和歌曲本身可用的最高档取较小值，组件重建后不依赖账号状态是否已拉回
const neteaseStreamLevel = computed(() => {
  const track = current.value
  if (!track) return ''
  const match = String(track.stream_url || '').match(/[?&]level=([a-z]+)/i)
  const requested = (match && match[1]) || ''
  const available = String(track.quality_level || track.max_level || '')
  const reqRank = NET_LEVEL_RANK[requested]
  const availRank = NET_LEVEL_RANK[available]
  if (reqRank !== undefined && availRank !== undefined) {
    return availRank < reqRank ? available : requested
  }
  return requested || available || netease.value.quality || ''
})
// 播放页来源标识：本地歌曲 / 在线网易云
const sourceBadge = computed(() => {
  if (!current.value) return ''
  return isNeteaseTrack(current.value) ? '在线网易云' : '本地'
})
const playbackBadge = computed(() => {
  const track = current.value
  if (!track) return ''
  if (isNeteaseTrack(track)) {
    // 后端按设备上报的格式自动选：支持 FLAC 用无损，否则回落 320k MP3
    if (castOutput.value === 'device') {
      return castOnlineCodec.value === 'flac' ? '投送 · 直出 FLAC' : '投送 · 直出 MP3'
    }
    const codec = NET_CODEC[neteaseStreamLevel.value]
    return codec ? `直出 · ${codec}` : '直出'
  }
  if (castOutput.value === 'device') {
    const codec = String(castCodec.value || 'direct').toLowerCase()
    if (!codec || codec === 'direct') return '投送 · 直出'
    const bitrate = Number(castBitrate.value) || 0
    return `投送 · 转码 ${codec.toUpperCase()}${bitrate ? ` ${bitrate}kbps` : ''}`
  }
  const info = playbackInfo.value
  if (!info) return ''
  if (info.mode === 'direct') {
    const codec = String(info.codec || '').toUpperCase()
    return codec ? `直出 · ${codec}` : '直出'
  }
  const codec = String(info.codec || '').toUpperCase()
  const bitrate = Number(info.bitrate) || 0
  return `转码${codec ? ` · ${codec}` : ''}${bitrate ? ` ${bitrate}kbps` : ''}`
})
const playbackTranscoding = computed(() => {
  if (!current.value) return false
  if (castOutput.value === 'device') {
    return String(castCodec.value || 'direct').toLowerCase() !== 'direct'
  }
  return playbackInfo.value?.mode === 'transcode'
})
// 黑胶唱臂随播放进度由外圈向内圈移动；暂停时不设置角度，交回 CSS 的抬起姿态
const tonearmStyle = computed(() => {
  if (!activePlaying.value) return {}
  const total = Number(duration.value) || 0
  const ratio = total > 0 ? Math.max(0, Math.min(1, (Number(progress.value) || 0) / total)) : 0
  return { transform: `rotate(${(-20 - 18 * ratio).toFixed(2)}deg)` }
})
// 单色 Material 图标路径，避免 emoji 自带彩色
const PLAY_MODE_PATHS = {
  list: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  single:
    'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-6V9h-1l-2 1v1h1.5v3H11v1h4v-1h-1.5z',
  shuffle:
    'M10.6 9.2 5.4 4 4 5.4l5.2 5.2 1.4-1.4zM14.5 4l2 2L4 18.6 5.4 20 17.9 7.5 20 9.5V4h-5.5zm.3 9.4-1.4 1.4 3.1 3.2L14.5 20H20v-5.5l-2 2-3.2-3.1z',
}
const playModePath = computed(() => PLAY_MODE_PATHS[playMode.value] || PLAY_MODE_PATHS.list)
const playModeTitle = computed(() => (playMode.value === 'single' ? '单曲循环' : playMode.value === 'shuffle' ? '随机播放' : '列表循环'))
const trackMenuStyle = computed(() => ({ left: `${trackMenuPos.value.x}px`, top: `${trackMenuPos.value.y}px` }))
const detailTrack = computed(() => trackMenuTrack.value || current.value)
const trackDetailItems = computed(() => {
  const t = detailTrack.value
  if (!t) return []
  // 网易云在线歌曲没有本地文件参数，只展示来源与当前音质
  if (isNeteaseTrack(t)) {
    return [
      ['歌曲', displayTitle(t) || '—'],
      ['艺人', t.artist || '—'],
      ['专辑', t.album || '—'],
      ['来源', '网易云在线'],
      ['音质', `${neteaseQualityLabel.value}${neteaseQualityShort.value}`],
      ['时长', fmt(t.duration)],
    ]
  }
  const sizeText = !t.size
    ? '—'
    : t.size >= 1073741824
      ? `${(t.size / 1073741824).toFixed(1)}GB`
      : `${(t.size / 1048576).toFixed(1)}MB`
  const items = [
    ['歌曲', displayTitle(t) || '—'],
    ['艺人', t.artist || '—'],
    ['专辑', t.album || '—'],
    ['年份', t.year || '—'],
    ['编码', t.codec ? `${String(t.codec).toUpperCase()}${t.lossless ? '（无损）' : ''}` : '—'],
    ['位深', t.bit_depth ? `${t.bit_depth}bit` : '—'],
    ['声道', t.channels > 0 ? `${t.channels}` : '—'],
    ['采样率', t.sample_rate ? `${(t.sample_rate / 1000).toFixed(1).replace(/\.0$/, '')}kHz` : '—'],
    ['码率', t.bitrate ? `${Math.round(t.bitrate / 1000)}kbps` : '—'],
    ['大小', sizeText],
    ['时长', fmt(t.duration)],
  ]
  if (t.match_source || t.match_source_label) {
    items.push(['匹配来源', t.match_source_label || matchSourceLabel(t.match_source)])
  }
  if (t.path) items.push(['文件', t.path])
  return items
})
const castLabel = computed(() => (castOutput.value === 'device' ? castDevice.value?.name || '投送设备' : '网页播放'))
const castShortLabel = computed(() => (castOutput.value === 'device' ? castDevice.value?.name || '设备' : '网页'))
const isMuted = computed(() => volume.value <= 0.001)
const volumeTitle = computed(() => (volume.value <= 0.001 ? '静音（0%）' : `音量 ${Math.round(volumePct.value)}%`))
const isDomainAccess = computed(() => !/^\d+\.\d+\.\d+\.\d+$/.test(String(location.hostname || '')))

/* ---- 投送缓冲：设备位置真正前进之前，频谱/歌词时间轴保持不动 ---- */

/** 投送恢复播放/seek 后的缓冲等待：设备位置真正前进之前，时间轴保持不动。 */
function castHolding() {
  if (castOutput.value !== 'device' || castHoldFrom < 0) return false
  if (!isCastPlaying() || Date.now() - castHoldAt > CAST_HOLD_MAX_MS) {
    clearCastHold()
    return false
  }
  return true
}

function clearCastHold() {
  castHoldFrom = -1
  castHoldAt = 0
  if (castHoldPollTimer) {
    clearTimeout(castHoldPollTimer)
    castHoldPollTimer = null
  }
}

function beginCastResumeHold(position) {
  if (castOutput.value !== 'device') return
  castHoldFrom = Math.max(0, Number(position) || 0)
  castHoldAt = Date.now()
  scheduleCastHoldPoll()
}

/** 解冻：用设备回报的位置接上时间轴。 */
function endCastResumeHold(position) {
  clearCastHold()
  progress.value = Math.max(0, Number(position) || 0)
  castProgressAt = Date.now()
}

/** 缓冲期间加快轮询，设备一出声（位置开始前进）就解冻；不叠加多次请求。 */
function scheduleCastHoldPoll() {
  if (castHoldPollTimer) return
  castHoldPollTimer = setTimeout(() => {
    castHoldPollTimer = null
    if (castHolding()) pollCastStatus()
  }, 700)
}

let vuLeft = 0
let vuRight = 0
let vuVelLeft = 0
let vuVelRight = 0
let vuAt = 0
let rafId = 0
let toastTimer = null
let scanPollTimer = null
let lastScanRunning = false
let scanIdleTicks = 0
// 上一轮扫描状态的指纹：没变化就不再替换 scanInfo，避免每 2.5 秒无谓地触发一轮重渲染
let lastScanSignature = ''

const scanText = computed(() => {
  const info = scanInfo.value
  if (!info) return ''
  if (info.running) {
    const current = String(info.current || '').trim()
    const files = Number(info.files) || 0
    const parts = [current || '扫描中']
    if (files) parts.push(`${files} 个文件`)
    return parts.join(' · ')
  }
  const finished = Number(info.finished_at) || 0
  // 完成提示保留 5 分钟，之后不再占位置
  if (finished && Date.now() / 1000 - finished < 300) {
    return String(info.message || '').trim()
  }
  return ''
})
const scanBusy = computed(() => !!scanInfo.value?.running)

/* ------------------------------------------------------------------ 数据加载 */
function loadLiked() {
  try {
    return JSON.parse(localStorage.getItem('mp_music_liked') || '[]')
  } catch {
    return []
  }
}

function lyricSourceLabel(value) {
  const map = {
    embedded: '内嵌歌词',
    sidecar: '本地歌词',
    local: '本地歌词',
    netease: '网易云音乐',
    qq: 'QQ 音乐',
    lrclib: 'LRCLIB',
    itunes: 'iTunes',
  }
  const key = String(value || '').toLowerCase()
  return map[key] || value || '未知来源'
}

function matchSourceLabel(value) {
  const map = { netease: '网易云', qq: 'QQ 音乐', itunes: 'iTunes' }
  return map[String(value || '').toLowerCase()] || '未知来源'
}

function loadMatchSource() {
  try {
    const value = localStorage.getItem(MATCH_SOURCE_KEY)
    return ['all', 'netease', 'qq', 'itunes'].includes(value) ? value : 'all'
  } catch {
    return 'all'
  }
}

function loadLyricSourceMode() {
  try {
    const value = localStorage.getItem(LYRIC_SOURCE_KEY)
    return ['auto', 'local', 'online'].includes(value) ? value : 'auto'
  } catch {
    return 'auto'
  }
}

async function setLyricSourceMode(mode) {
  if (!['auto', 'local', 'online'].includes(mode)) return
  lyricSourceMode.value = mode
  try {
    localStorage.setItem(LYRIC_SOURCE_KEY, mode)
  } catch {
    /* 忽略 */
  }
  if (current.value) await loadLyrics(current.value)
}

watch(matchSource, (value) => {
  try {
    localStorage.setItem(MATCH_SOURCE_KEY, value)
  } catch {
    /* 忽略 */
  }
})

function loadLocalMode() {
  try {
    const value = localStorage.getItem(LOCAL_MODE_KEY)
    return value === 'flat' || value === 'folders' ? value : ''
  } catch {
    return ''
  }
}

function saveLiked() {
  try {
    localStorage.setItem('mp_music_liked', JSON.stringify(liked.value))
  } catch {
    /* 忽略 */
  }
}

async function loadStats() {
  try {
    stats.value = await client.get(props.api, '/stats')
    scanInfo.value = stats.value?.scan || scanInfo.value
  } catch (error) {
    stats.value = null
  }
}

/** 轮询扫描/刮削状态，扫描结束后刷新曲库。 */
async function pollScan() {
  // 空闲时不必每 2.5 秒打一次接口：4 次里只查 1 次（约 10 秒），
  // 有扫描在跑时保持 2.5 秒的实时进度
  if (!lastScanRunning && !scanInfo.value?.running) {
    scanIdleTicks += 1
    if (scanIdleTicks % 4 !== 0) return
  } else {
    scanIdleTicks = 0
  }
  try {
    const data = await client.get(props.api, '/scan/status')
    const wasRunning = lastScanRunning
    // 状态没变就不写回响应式对象，避免扫描空闲时每 2.5 秒抖一下画面
    const signature = JSON.stringify([
      data.running, data.phase, data.current, data.files, data.tracks, data.message,
    ])
    if (signature !== lastScanSignature) {
      lastScanSignature = signature
      scanInfo.value = data
    }
    lastScanRunning = !!data.running
    if (wasRunning && !data.running) {
      await Promise.all([loadStats(), loadAlbums(), loadArtists()])
      if (view.value === 'liked') await loadLikedTracks()
      if (view.value === 'folders') await refreshLocal()
    }
  } catch (error) {
    /* 轮询失败忽略 */
  }
}

async function loadAlbums(append = false) {
  loading.value = true
  try {
    const data = await client.get(props.api, '/albums', {
      q: searchText.value.trim(),
      offset: append ? albums.value.length : 0,
      limit: 48,
    })
    total.value = data.total || 0
    albums.value = append ? [...albums.value, ...(data.items || [])] : (data.items || [])
  } catch (error) {
    toast(error.message || '专辑加载失败')
  } finally {
    loading.value = false
  }
}

async function loadArtists() {
  try {
    const data = await client.get(props.api, '/artists', { limit: 60 })
    artists.value = data.items || []
  } catch (error) {
    artists.value = []
  }
}

async function loadMore() {
  await loadAlbums(true)
}

async function loadLikedTracks() {
  const ids = [...liked.value]
  if (!ids.length) {
    likedTracks.value = []
    return
  }
  likedLoading.value = true
  try {
    const data = await client.get(props.api, '/tracks', { ids: ids.join(',') })
    const map = new Map((data.items || []).map((item) => [item.id, item]))
    likedTracks.value = ids.map((id) => map.get(id)).filter(Boolean)
  } catch (error) {
    likedTracks.value = []
    toast(error.message || '收藏加载失败')
  } finally {
    likedLoading.value = false
  }
}

async function playLiked(track, index) {
  queue.value = [...likedTracks.value]
  currentIndex.value = index
  await playCurrent()
}

async function switchView(key) {
  view.value = key
  albumDetail.value = null
  neteaseDetail.value = null
  searchResults.value = []
  neteaseSearchResults.value = []
  neteaseAlbumResults.value = []
  folderResults.value = []
  // 离开网易云页时停掉扫码轮询，避免后台一直请求
  if (key !== 'netease') {
    neteaseLoginOpen.value = false
    stopQrPolling()
  }
  if (key === 'settings') return
  if (key === 'artists') await loadArtists()
  else if (key === 'liked') await loadLikedTracks()
  else if (key === 'folders') await refreshLocal()
  else if (key === 'netease') await loadNetease()
  else await loadAlbums()
}

/* ------------------------------------------------------------------ 网易云数据 */
async function loadNeteaseStatus(refresh = false) {
  try {
    const data = await client.get(props.api, '/netease/status', refresh ? { refresh: 1 } : {})
    netease.value = {
      logged_in: !!data.logged_in,
      profile: data.profile || {},
      quality: data.quality || 'exhigh',
      quality_options: data.quality_options || [],
    }
  } catch (error) {
    /* 状态获取失败时保持未登录展示 */
  }
}

async function loadNetease() {
  neteaseLoading.value = true
  try {
    await loadNeteaseStatus()
    if (!netease.value.logged_in) {
      neteaseDaily.value = []
      neteasePlaylists.value = []
      neteaseLikedTracks.value = []
      return
    }
    const [daily, playlists, liked] = await Promise.allSettled([
      client.get(props.api, '/netease/daily'),
      client.get(props.api, '/netease/playlists'),
      client.get(props.api, '/netease/liked'),
    ])
    neteaseDaily.value = daily.status === 'fulfilled' ? daily.value.items || [] : []
    neteasePlaylists.value = playlists.status === 'fulfilled' ? playlists.value.items || [] : []
    if (liked.status === 'fulfilled') {
      neteaseLikedTracks.value = liked.value.items || []
      neteaseLikedIds.value = (liked.value.ids || []).map((id) => String(id))
    }
  } finally {
    neteaseLoading.value = false
  }
}

function switchNeteaseAccountFromSettings() {
  view.value = 'netease'
  neteaseLoginOpen.value = true
  neteaseLoginTab.value = 'qr'
  startQrLogin()
}

function openNeteaseLogin() {
  neteaseLoginOpen.value = true
  neteaseLoginTab.value = 'qr'
  startQrLogin()
}

function closeNeteaseLogin() {
  neteaseLoginOpen.value = false
  stopQrPolling()
  neteaseQr.value = null
  neteaseQrStatus.value = ''
}

function stopQrPolling() {
  if (neteaseQrTimer) {
    clearInterval(neteaseQrTimer)
    neteaseQrTimer = null
  }
}

async function startQrLogin() {
  stopQrPolling()
  neteaseQrLoading.value = true
  neteaseQrStatus.value = '正在获取二维码…'
  try {
    neteaseQr.value = await client.post(props.api, '/netease/qr/key', {})
    neteaseQrStatus.value = '请用网易云音乐 App 扫码'
    neteaseQrTimer = setInterval(pollQrLogin, 2500)
  } catch (error) {
    neteaseQrStatus.value = error.message || '二维码获取失败'
  } finally {
    neteaseQrLoading.value = false
  }
}

async function pollQrLogin() {
  if (!neteaseQr.value?.key || !neteaseLoginOpen.value) return
  try {
    const data = await client.post(props.api, '/netease/qr/check', { key: neteaseQr.value.key })
    neteaseQrStatus.value = data.message || ''
    const code = Number(data.code) || 0
    if (code === 803) {
      stopQrPolling()
      netease.value = {
        ...netease.value,
        logged_in: true,
        profile: data.profile || {},
      }
      toast('网易云登录成功')
      closeNeteaseLogin()
      await loadNetease()
    } else if (code === 800) {
      stopQrPolling()
      neteaseQrStatus.value = '二维码已过期，请刷新'
    }
  } catch (error) {
    /* 轮询失败静默重试 */
  }
}

async function sendSmsCode() {
  const phone = String(neteaseSms.value.phone || '').trim()
  if (!/^\d{6,15}$/.test(phone)) {
    toast('请输入正确的手机号')
    return
  }
  neteaseSms.value.sending = true
  try {
    await client.post(props.api, '/netease/login/captcha/send', { phone })
    toast('验证码已发送')
    neteaseSms.value.countdown = 60
    if (neteaseSmsTimer) clearInterval(neteaseSmsTimer)
    neteaseSmsTimer = setInterval(() => {
      neteaseSms.value.countdown -= 1
      if (neteaseSms.value.countdown <= 0) {
        clearInterval(neteaseSmsTimer)
        neteaseSmsTimer = null
      }
    }, 1000)
  } catch (error) {
    toast(error.message || '验证码发送失败')
  } finally {
    neteaseSms.value.sending = false
  }
}

async function verifySmsCode() {
  const phone = String(neteaseSms.value.phone || '').trim()
  const captcha = String(neteaseSms.value.captcha || '').trim()
  if (!phone || !captcha) {
    toast('请输入手机号和验证码')
    return
  }
  neteaseSms.value.verifying = true
  try {
    const data = await client.post(props.api, '/netease/login/captcha/verify', { phone, captcha })
    netease.value = { ...netease.value, logged_in: true, profile: data.profile || {} }
    toast('网易云登录成功')
    closeNeteaseLogin()
    await loadNetease()
  } catch (error) {
    toast(error.message || '登录失败')
  } finally {
    neteaseSms.value.verifying = false
  }
}

async function loginByCookie() {
  const cookie = String(neteaseCookieLogin.value.cookie || '').trim()
  if (!cookie) {
    toast('请粘贴网易云 Cookie')
    return
  }
  neteaseCookieLogin.value.busy = true
  try {
    const data = await client.post(props.api, '/netease/login/cookie', { cookie })
    netease.value = { ...netease.value, logged_in: true, profile: data.profile || {} }
    neteaseCookieLogin.value.cookie = ''
    toast('网易云登录成功')
    closeNeteaseLogin()
    await loadNetease()
  } catch (error) {
    toast(error.message || '登录失败')
  } finally {
    neteaseCookieLogin.value.busy = false
  }
}

async function neteaseLogout() {
  try {
    await client.post(props.api, '/netease/logout', {})
  } catch {
    /* 忽略 */
  }
  netease.value = { ...netease.value, logged_in: false, profile: {} }
  neteaseDaily.value = []
  neteasePlaylists.value = []
  neteaseLikedTracks.value = []
  neteaseLikedIds.value = []
  neteaseDetail.value = null
  toast('已退出网易云账号')
}

/** 每日推荐做成横向入口，点开才看全部。 */
function openNeteaseDailyDetail() {
  if (!neteaseDaily.value.length) return
  neteaseDetail.value = {
    kind: 'daily',
    id: 'netease-daily',
    title: '每日推荐',
    artist: '根据你的口味每日更新',
    cover_url: neteaseDaily.value[0]?.cover_url || '',
    track_count: neteaseDaily.value.length,
    tracks: neteaseDaily.value,
    loading: false,
  }
}

async function openNeteasePlaylist(playlist) {
  if (!playlist?.playlist_id) return
  neteaseDetailLoading.value = true
  neteaseDetail.value = {
    kind: 'playlist',
    id: playlist.id,
    title: playlist.name,
    cover_url: playlist.cover_url,
    track_count: playlist.track_count,
    tracks: [],
    loading: true,
  }
  try {
    neteaseDetail.value = await client.get(props.api, '/netease/playlist', {
      playlist_id: playlist.playlist_id,
    })
  } catch (error) {
    toast(error.message || '歌单加载失败')
    neteaseDetail.value = null
  } finally {
    neteaseDetailLoading.value = false
  }
}

async function openNeteaseAlbum(album) {
  if (!album?.album_id) return
  neteaseDetailLoading.value = true
  neteaseDetail.value = {
    kind: 'album',
    id: album.id,
    title: album.title,
    artist: album.artist,
    cover_url: album.cover_url,
    track_count: album.track_count,
    tracks: [],
    loading: true,
  }
  try {
    neteaseDetail.value = await client.get(props.api, '/netease/album', { album_id: album.album_id })
  } catch (error) {
    toast(error.message || '专辑加载失败')
    neteaseDetail.value = null
  } finally {
    neteaseDetailLoading.value = false
  }
}

function closeNeteaseDetail() {
  neteaseDetail.value = null
}

/** 把详情页整张歌单追加到播放列表末尾，不打断当前播放。 */
function addDetailToQueue(detail) {
  const tracks = detail?.tracks || []
  if (!tracks.length) return
  if (!queue.value.length) {
    queue.value = [...tracks]
    currentIndex.value = 0
    playing.value = false
    if (castOutput.value === 'device') submitCastQueue()
    toast(`已添加 ${tracks.length} 首到播放列表`)
    return
  }
  queue.value = [...queue.value, ...tracks]
  if (castOutput.value === 'device') submitCastQueue()
  toast(`已添加 ${tracks.length} 首到播放列表末尾`)
}

async function playNeteaseDetail() {
  const detail = neteaseDetail.value
  if (!detail?.tracks?.length) return
  queue.value = detail.tracks
  currentIndex.value = 0
  await playCurrent()
  openNowPlaying()
}

async function playNeteaseList(list, index) {
  queue.value = [...list]
  currentIndex.value = index
  await playCurrent()
}

async function toggleNeteaseLike(track) {
  const sourceId = String(track?.source_id || track?.id || '').replace('netease:', '')
  if (!sourceId) return
  const likedNow = neteaseLikedIds.value.includes(sourceId)
  try {
    await client.post(props.api, '/netease/like', { track_id: sourceId, like: !likedNow })
    // 同步曲目自身的喜欢状态：队列快照与迷你条都读这个字段
    if (track && typeof track === 'object') track.liked = !likedNow
    if (likedNow) {
      neteaseLikedIds.value = neteaseLikedIds.value.filter((id) => id !== sourceId)
      neteaseLikedTracks.value = neteaseLikedTracks.value.filter((item) => item.source_id !== sourceId)
    } else {
      neteaseLikedIds.value = [...neteaseLikedIds.value, sourceId]
      if (!neteaseLikedTracks.value.some((item) => item.source_id === sourceId)) {
        neteaseLikedTracks.value = [track, ...neteaseLikedTracks.value]
      }
    }
    toast(likedNow ? '已取消网易云喜欢' : '已添加到网易云我喜欢')
  } catch (error) {
    toast(error.message || '操作失败')
  }
}

function openPlaylistPicker(track) {
  if (!netease.value.logged_in) {
    toast('请先登录网易云')
    openNeteaseLogin()
    return
  }
  playlistPickerTrack.value = track
  playlistPickerOpen.value = true
  if (!neteasePlaylists.value.length) loadNetease()
}

/** 「更多」菜单里把当前歌曲加到网易云歌单；本地歌曲没有网易云 ID，不能添加。 */
function openPlaylistPickerFromMenu() {
  const track = trackMenuTrack.value
  trackMenuOpen.value = false
  if (!track) return
  if (!isNeteaseTrack(track)) {
    toast('本地歌曲无法添加到网易云歌单，请切到网易云音源再试')
    return
  }
  openPlaylistPicker(track)
}

function closePlaylistPicker() {
  playlistPickerOpen.value = false
  playlistPickerTrack.value = null
}

async function addToNeteasePlaylist(playlist) {
  const track = playlistPickerTrack.value
  if (!track || !playlist?.playlist_id) return
  if (Number(playlist.special_type) === 5) {
    toast('「我喜欢的音乐」请用爱心收藏')
    return
  }
  playlistPickerBusy.value = true
  try {
    await client.post(props.api, '/netease/playlist/add', {
      playlist_id: playlist.playlist_id,
      track_id: track.source_id || track.id,
    })
    toast(`已添加到「${playlist.name}」`)
    closePlaylistPicker()
  } catch (error) {
    toast(error.message || '添加失败')
  } finally {
    playlistPickerBusy.value = false
  }
}

function applyNeteaseQuality(track) {
  if (!track?.stream_base) return
  track.stream_url = `${track.stream_base}&level=${netease.value.quality}`
}

async function switchNeteaseQuality(level) {
  if (!level || level === netease.value.quality) return
  qualityBusy.value = true
  try {
    await client.post(props.api, '/netease/quality', { level })
    netease.value = { ...netease.value, quality: level }
    const patch = { quality_level: level }
    queue.value.forEach((item) => {
      if (isNeteaseTrack(item)) {
        Object.assign(item, patch)
        applyNeteaseQuality(item)
      }
    })
    if (current.value && isNeteaseTrack(current.value)) {
      Object.assign(current.value, patch)
      applyNeteaseQuality(current.value)
      if (playing.value) {
        const at = progress.value
        await playAudio()
        if (at > 0) seekAudio(at)
      }
    }
    toast(`网易云音质已切换为${neteaseQualityLabel.value}`)
  } catch (error) {
    toast(error.message || '音质切换失败')
  } finally {
    qualityBusy.value = false
  }
}

/** 按上次选择的显示方式刷新本地；没选过就保持空列表。 */
async function refreshLocal() {
  if (localMode.value === 'flat') await loadLocalTracks(true)
  else if (localMode.value === 'folders') await loadFolder('')
}

/** 从搜索结果直接进入某个本地文件夹。 */
async function openFolderFromSearch(path) {
  localMode.value = 'folders'
  try {
    localStorage.setItem(LOCAL_MODE_KEY, 'folders')
  } catch {
    /* 忽略 */
  }
  view.value = 'folders'
  await loadFolder(path)
}

/** 切换「无文件夹 / 文件夹」，选择会记住。 */
async function setLocalMode(mode) {
  localMode.value = mode
  try {
    localStorage.setItem(LOCAL_MODE_KEY, mode)
  } catch {
    /* 忽略 */
  }
  if (mode === 'flat') await loadLocalTracks(true)
  else await loadFolder('')
}

async function loadLocalTracks(reset = false) {
  localLoading.value = true
  try {
    const offset = reset ? 0 : localTracks.value.length
    const data = await client.get(props.api, '/folders', {
      flat: 1,
      offset,
      limit: LOCAL_PAGE_SIZE,
    })
    localTotal.value = Number(data.total) || 0
    const items = data.tracks || []
    localTracks.value = reset ? items : [...localTracks.value, ...items]
  } catch (error) {
    toast(error.message || '本地曲目加载失败')
    if (reset) {
      localTracks.value = []
      localTotal.value = 0
    }
  } finally {
    localLoading.value = false
  }
}

async function loadMoreLocal() {
  if (localLoading.value || localTracks.value.length >= localTotal.value) return
  await loadLocalTracks(false)
}

async function loadFolder(path = '') {
  folderLoading.value = true
  try {
    const data = await client.get(props.api, '/folders', { path })
    folder.value = {
      path: data.path || '',
      parent: data.parent || '',
      roots: data.roots || [],
      dirs: data.dirs || [],
      tracks: data.tracks || [],
    }
  } catch (error) {
    toast(error.message || '目录加载失败')
    folder.value = { path: '', parent: '', roots: [], dirs: [], tracks: [] }
  } finally {
    folderLoading.value = false
  }
}

async function playFolder() {
  if (!folder.value.tracks.length) return
  queue.value = folder.value.tracks
  currentIndex.value = 0
  await playCurrent()
}

async function onSettingsSaved() {
  await Promise.all([loadStats(), loadAlbums(), loadArtists(), loadLyricStyle(), loadCastState()])
  await loadPlaybackInfo()
  // 歌词同步微调变化后立即重解析当前歌词
  if (current.value) await loadLyrics(current.value)
  toast('设置已生效')
}

async function loadLyricStyle() {
  try {
    const config = await client.get(props.api, '/config')
    lyricStyle.value = {
      fontSize: Number(config.lyrics_font_size) || 22,
      color: config.lyrics_color || '#ffffff',
      translationSize: Number(config.lyrics_translation_size) || 15,
      translationColor: config.lyrics_translation_color || '#b9b4c7',
    }
    mediaSessionEnabled.value = config.media_session_enabled !== false
    lyricOffsetMs.value = Number(config.lyrics_offset_ms) || 0
    castLyricOffsetMs.value = Number(config.cast_lyrics_offset_ms) || 0
    setFadeSettings(config.fade_enabled !== false, Number(config.fade_seconds) || 1)
  } catch (error) {
    /* 读取失败时保持默认样式 */
  }
}

async function saveLyricStyle() {
  try {
    await client.post(props.api, '/config', {
      lyrics_font_size: lyricStyle.value.fontSize,
      lyrics_color: lyricStyle.value.color,
      lyrics_translation_size: lyricStyle.value.translationSize,
      lyrics_translation_color: lyricStyle.value.translationColor,
      lyrics_offset_ms: Number(lyricOffsetMs.value) || 0,
      cast_lyrics_offset_ms: Number(castLyricOffsetMs.value) || 0,
    })
    invalidateLyricMetrics()
    toast('歌词样式已保存')
  } catch (error) {
    toast(error.message || '保存失败')
  }
}

function toggleLyricPanel() {
  lyricPanelOpen.value = !lyricPanelOpen.value
}

function toggleLyrics() {
  lyricsOpen.value = !lyricsOpen.value
  lyricPanelOpen.value = false
}

/** 点击歌词行跳到对应时间 */
function onLyricClick(index) {
  const line = lyricLines.value[index]
  const startTime = Number(line?.startTime)
  if (!isFinite(startTime)) return
  seekTo(startTime / 1000)
}

/** 悬浮歌词浮层载荷：当前行 + 下一行，歌名/歌手作为小字标题。 */
function lyricOverlayPayload() {
  const track = current.value
  if (!track) return null
  const lines = lyricLines.value
  const textAt = (index) => String(lines[index]?.text || '').trim()
  const index = activeLyricIndex.value
  let next = ''
  for (let i = Math.max(0, index + 1); i < lines.length; i++) {
    if (textAt(i)) {
      next = textAt(i)
      break
    }
  }
  const title = [track.title_zh || track.title || '', track.artist || ''].filter(Boolean).join(' - ')
  return {
    enabled: true,
    title,
    current: index >= 0 ? textAt(index) : '',
    next,
    isPlaying: !!activePlaying.value,
    align: 'center',
    fontSize: Math.min(26, Math.max(14, Number(lyricStyle.value.fontSize) || 18)),
    opacity: 0.92,
    locked: false,
  }
}

function syncLyricOverlay() {
  if (!lyricOverlaySupported.value) return
  if (!lyricOverlayEnabled.value) {
    hideNativeLyricOverlay()
    return
  }
  const payload = lyricOverlayPayload()
  if (!payload) {
    hideNativeLyricOverlay()
    return
  }
  updateNativeLyricOverlay(payload)
}

function toggleLyricOverlay() {
  lyricOverlayEnabled.value = !lyricOverlayEnabled.value
  localStorage.setItem(LYRIC_OVERLAY_KEY, lyricOverlayEnabled.value ? '1' : '0')
  syncLyricOverlay()
  toast(lyricOverlayEnabled.value ? '已开启悬浮歌词' : '已关闭悬浮歌词')
}

/* ------------------------------------------------------------------ 导航与详情 */
async function openAlbum(album) {
  if (!album?.album_key) return
  loading.value = true
  try {
    albumDetail.value = await client.get(props.api, '/album', { album_key: album.album_key })
  } catch (error) {
    toast(error.message || '专辑加载失败')
  } finally {
    loading.value = false
  }
}

function closeAlbum() {
  albumDetail.value = null
}

async function playAlbum(album) {
  try {
    let detail = albumDetail.value
    if (!detail || detail.album_key !== album.album_key) {
      detail = await client.get(props.api, '/album', { album_key: album.album_key })
      albumDetail.value = detail
    }
    queue.value = detail.tracks || []
    currentIndex.value = 0
    await playCurrent()
  } catch (error) {
    toast(error.message || '播放失败')
  }
}

async function playTrack(track, index) {
  if (albumDetail.value?.tracks?.length) {
    queue.value = albumDetail.value.tracks
    currentIndex.value = index
  } else if (view.value === 'search') {
    queue.value = searchResults.value
    currentIndex.value = index
  } else if (view.value === 'folders') {
    const list = localMode.value === 'flat' ? localTracks.value : folder.value.tracks
    if (list.length) {
      queue.value = list
      currentIndex.value = index
    }
  }
  await playCurrent()
}

async function playArtist(artist) {
  searchText.value = artist.name
  await doSearch()
}

let searchSeq = 0
async function doSearch() {
  const keyword = searchText.value.trim()
  searchSeq += 1
  const seq = searchSeq
  if (!keyword) {
    view.value = 'albums'
    searchResults.value = []
    neteaseSearchResults.value = []
    neteaseAlbumResults.value = []
    folderResults.value = []
    loading.value = false
    return
  }
  loading.value = true
  neteaseSearching.value = true
  try {
    // 本地歌曲、本地文件夹、网易云歌曲、网易云专辑一起查，结果分组展示
    const [local, folders, songs, albums] = await Promise.allSettled([
      client.get(props.api, '/search', { q: keyword, limit: 60 }),
      client.get(props.api, '/search/folders', { q: keyword }),
      client.get(props.api, '/netease/search', { q: keyword, limit: 30 }),
      client.get(props.api, '/netease/search/albums', { q: keyword, limit: 12 }),
    ])
    // 输入变化很快时，只采用最后一次请求的结果
    if (seq !== searchSeq) return
    searchResults.value = local.status === 'fulfilled' ? local.value.items || [] : []
    folderResults.value = folders.status === 'fulfilled' ? folders.value.items || [] : []
    neteaseSearchResults.value = songs.status === 'fulfilled' ? songs.value.items || [] : []
    neteaseAlbumResults.value = albums.status === 'fulfilled' ? albums.value.items || [] : []
    view.value = 'search'
    albumDetail.value = null
    neteaseDetail.value = null
  } catch (error) {
    if (seq === searchSeq) toast(error.message || '搜索失败')
  } finally {
    if (seq === searchSeq) {
      loading.value = false
      neteaseSearching.value = false
    }
  }
}

// 搜索框实时更新，输入停顿 200ms 后自动搜索
let searchDebounce = null
watch(searchText, (value) => {
  if (searchDebounce) clearTimeout(searchDebounce)
  const keyword = String(value || '').trim()
  if (!keyword) {
    if (view.value === 'search') {
      view.value = 'albums'
      searchResults.value = []
      neteaseSearchResults.value = []
      neteaseAlbumResults.value = []
      folderResults.value = []
      loadAlbums()
    }
    return
  }
  searchDebounce = setTimeout(() => {
    doSearch()
  }, 200)
})

/* ------------------------------------------------------------------ DLNA 投送 */
function subnetHint() {
  const host = String(location.hostname || '')
  const match = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  return match ? `${match[1]}.${match[2]}.${match[3]}.0/24` : ''
}

async function loadCastDevices(scan = false) {
  castScanning.value = true
  try {
    const data = scan
      ? await client.post(props.api, '/cast/devices/refresh', { subnet: subnetHint() })
      : await client.get(props.api, '/cast/devices')
    castDevices.value = data.devices || []
    if ((scan || data.scanning) && data.scanning) {
      setTimeout(() => loadCastDevices(false), 1600)
    }
  } catch (error) {
    toast(error.message || '设备搜索失败')
  } finally {
    castScanning.value = false
  }
}

async function loadCastState() {
  try {
    const data = await client.get(props.api, '/cast/state')
    const session = data.session || {}
    // 网页端正在播放时不接管投送会话，避免旧会话把本地播放暂停；
    // 其余情况只要会话输出仍是设备就恢复，不能因 transport 暂时 STOPPED 丢掉投送输出
    const el = getExistingAudio()
    const localActive = !!el && !el.paused && !el.ended
    const deviceSession = session.output === 'device' && !localActive
    castOutput.value = deviceSession ? 'device' : 'web'
    if (deviceSession && Array.isArray(data.tracks) && data.tracks.length) {
      queue.value = data.tracks
      currentIndex.value = Math.min(Number(session.index) || 0, data.tracks.length - 1)
    } else if (deviceSession && Array.isArray(session.queue) && session.queue.length) {
      queue.value = session.queue.map((id) => ({ id }))
      currentIndex.value = Math.min(Number(session.index) || 0, session.queue.length - 1)
    }
    if (deviceSession) {
      castDevice.value = { udn: session.device_udn || '', name: session.device_name || '投送设备' }
      applyCastSession(session)
      progress.value = Number(session.position_sec) || 0
      duration.value = Number(session.duration_sec) || 0
      playing.value = isCastPlaying()
      castCodec.value = session.effective_codec || 'direct'
      castBitrate.value = Number(session.effective_bitrate) || 0
      castProgressAt = Date.now()
      if (['list', 'single', 'shuffle'].includes(session.play_mode)) playMode.value = session.play_mode
      const level = session.device_volume
      if (typeof level === 'number' && Number.isFinite(level)) {
        volume.value = Math.min(1, Math.max(0, level / 100))
      }
      getExistingAudio()?.pause()
      syncCastNowPlaying(true)
    }
    if (Array.isArray(data.devices) && data.devices.length) castDevices.value = data.devices
  } catch (error) {
    /* 忽略：投送状态读取失败不影响本地播放 */
  }
}

async function loadPlaybackInfo() {
  const track = current.value
  // 网易云在线歌曲没有本地文件，不走本地直出/转码探测，避免请求本地曲目报错
  if (!track?.id || isNeteaseTrack(track) || castOutput.value === 'device') {
    playbackInfo.value = null
    return
  }
  const seq = ++playbackInfoSeq
  try {
    const data = await client.get(props.api, '/playback/info', {
      track_id: track.id,
      force: fallbackTranscode.value ? 1 : 0,
    })
    if (seq === playbackInfoSeq) playbackInfo.value = data
  } catch {
    if (seq === playbackInfoSeq) playbackInfo.value = null
  }
}

async function openCastInfo(device) {
  castInfoDevice.value = device
  castInfoOpen.value = true
  castInfoLoading.value = true
  castInfo.value = null
  castInfoError.value = ''
  try {
    const data = await client.get(props.api, '/cast/capabilities', {
      udn: device?.udn || device?.location || '',
      track_id: current.value?.id || '',
    })
    castInfo.value = data
    if (data.device) castInfoDevice.value = { ...device, ...data.device }
  } catch (error) {
    castInfoError.value = error.message || '读取设备格式失败'
  } finally {
    castInfoLoading.value = false
  }
}

function closeCastInfo() {
  castInfoOpen.value = false
}

function toggleCastPanel() {
  castPanelOpen.value = !castPanelOpen.value
  if (castPanelOpen.value) {
    barCastOpen.value = false
    loadCastDevices(false)
  }
}

/** 迷你播放栏里直接向上弹出设备列表，不跳转播放页。 */
function toggleBarCast() {
  barCastOpen.value = !barCastOpen.value
  if (barCastOpen.value) {
    castPanelOpen.value = false
    loadCastDevices(false)
  }
}

async function refreshCastDevices() {
  await loadCastDevices(true)
}

async function submitCastQueue() {
  if (!queue.value.length) return
  // 同时上报完整曲目信息，后端靠它投送不在本地库的在线歌曲
  await client.post(props.api, '/cast/queue', {
    queue: queue.value.map((item) => item.id),
    tracks: queue.value,
    index: Math.max(0, currentIndex.value),
    shuffle_seed: 0,
  })
}

async function chooseCastDevice(device) {
  if (!device?.udn || castBusy.value) return
  if (device.online === false) {
    toast('设备当前离线，点刷新重试')
    return
  }
  castBusy.value = true
  try {
    const position = progress.value || 0
    const trackId = current.value?.id || ''
    await submitCastQueue()
    const result = await client.post(props.api, '/cast/output', {
      target: 'device',
      device_udn: device.udn,
      track_id: trackId,
      position,
      tracks: queue.value,
    })
    castOutput.value = 'device'
    castDevice.value = device
    applyCastSession(result?.session)
    castProgressAt = Date.now()
    castPanelOpen.value = false
    barCastOpen.value = false
    getExistingAudio()?.pause()
    const level = result?.device_volume ?? result?.session?.device_volume
    if (typeof level === 'number' && Number.isFinite(level)) {
      volume.value = Math.min(1, Math.max(0, level / 100))
    }
    toast(`已投送到 ${device.name}`)
    syncCastNowPlaying(true)
  } catch (error) {
    toast(error.message || '投送失败')
  } finally {
    castBusy.value = false
  }
}

async function chooseWebOutput() {
  if (castBusy.value) return
  castBusy.value = true
  const position = progress.value || 0
  try {
    await client.post(props.api, '/cast/output', { target: 'web' })
    castOutput.value = 'web'
    castDevice.value = null
    resetCastState()
    clearCastHold()
    clearCastNowPlaying()
    castPanelOpen.value = false
    barCastOpen.value = false
    playing.value = false
    volume.value = savedWebVolume
    const track = current.value
    if (track?.stream_url) {
      const el = getAudio()
      el.src = client.assetUrl(track.stream_url)
      el.dataset.trackId = String(track.id)
      el.currentTime = Math.max(0, position)
      resumeWithFade()
    }
    toast('已切回网页播放')
  } catch (error) {
    toast(error.message || '切换失败')
  } finally {
    castBusy.value = false
  }
}

async function toggleCastPlayback() {
  if (castCommandPending.value) return
  // 动作由设备确认状态决定，而不是本地可能过期的 playing
  const action = isCastPlaying() ? 'pause' : 'play'
  const result = await castControl(action)
  if (!result.ok) {
    // 失败时回读设备真实状态，不保持错误的播放图标
    await resyncCastStatus()
    return
  }
  playing.value = isCastPlaying()
  castProgressAt = Date.now()
  if (action === 'play') {
    // 播放是异步确认的：稍后再拉一次，让图标随设备真实状态变化
    setTimeout(() => resyncCastStatus(), 900)
  }
}

/** 回读一次投送状态（不改变队列与进度，只对齐播放状态）。 */
async function resyncCastStatus() {
  if (castOutput.value !== 'device') return
  try {
    const data = await client.get(props.api, '/cast/status')
    const session = data.session || {}
    applyCastSession(session)
    playing.value = isCastPlaying()
    if (!isCastPlaying() && session.last_error) {
      toast(`投送状态：${session.last_error}`)
    }
  } catch {
    /* 设备暂时不可达时保持现状 */
  }
}

async function castControl(action, value) {
  try {
    const payload = value === undefined ? { action } : { action, value }
    const data = await sendCastCommand(props.api, payload)
    applyCastSession(data?.session)
    // 设备对 pause/play 的确认是异步的：先按命令意图更新本地状态，
    // 否则频谱/VU 会等 4 秒轮询才发现已经暂停，看起来「声音停了还在动」
    if (action === 'pause' || action === 'stop') {
      castTransportState.value = 'PAUSED_PLAYBACK'
      clearCastHold()
    } else if (action === 'play' || action === 'resume') {
      castTransportState.value = 'PLAYING'
      // 恢复播放要等设备缓冲，时间轴先停在当前位置
      beginCastResumeHold(progress.value || 0)
    } else if (action === 'seek') {
      // 跳转后设备也要缓冲，频谱先在目标位置等声音
      beginCastResumeHold(Number(value) || 0)
    }
    if (action === 'stop') clearCastNowPlaying()
    else syncCastNowPlaying(true)
    return { ok: true, data }
  } catch (error) {
    toast(error.message || '投送控制失败')
    return { ok: false, error }
  }
}

async function pollCastStatus() {
  if (castOutput.value !== 'device' || castPollInflight) return
  castPollInflight = true
  try {
    const data = await client.get(props.api, '/cast/status')
    const session = data.session || {}
    castCodec.value = session.effective_codec || castCodec.value
    castBitrate.value = Number(session.effective_bitrate) || castBitrate.value
    duration.value = Number(session.duration_sec) || duration.value
    // 有命令在执行时不用旧轮询结果覆盖状态
    if (!castCommandPending.value) {
      applyCastSession(session)
      playing.value = isCastPlaying()
    }
    const reported = Number(session.position_sec) || 0
    if (castHolding()) {
      // 设备还在缓冲（恢复播放/跳转后）：时间轴停在目标位置，等设备位置真正前进再解冻。
      // 这样频谱/VU/歌词都不会在声音出来之前先走。
      progress.value = castHoldFrom
      if (reported >= castHoldFrom + 0.35) endCastResumeHold(reported)
      else scheduleCastHoldPoll()
    } else {
      // 设备回报的位置偏粗/偏慢（部分音箱常见 3 秒才跳一次）：播放中只前进不后退，
      // 否则每次轮询都会把频谱和进度条往回拽一下，看起来就是「卡一下」
      const projected = progress.value + Math.max(0, (Date.now() - castProgressAt) / 1000)
      const behind = projected - reported
      // 暂停、刚 seek、或偏差过大（真跳转/失步）时以设备为准，其余保持外推
      const trustDevice = !isCastPlaying() || Date.now() - lyricSeekAt < 2500 || behind <= 0.15 || behind > 5
      progress.value = trustDevice ? reported : projected
      castProgressAt = Date.now()
    }
    const level = session.device_volume
    if (typeof level === 'number' && Number.isFinite(level) && Date.now() - volumeTouchedAt > 1500) {
      volume.value = Math.min(1, Math.max(0, level / 100))
    }
    if (session.device_name) {
      castDevice.value = { ...(castDevice.value || {}), udn: session.device_udn || '', name: session.device_name }
    }
    if (Array.isArray(session.queue) && session.queue.length) {
      const index = Number(session.index) || 0
      currentIndex.value = index
      if (queue.value[index] && queue.value[index].id !== session.queue[index] && data.track) {
        const nextQueue = [...queue.value]
        nextQueue[index] = data.track
        queue.value = nextQueue
      }
    }
    if (data.track && (!current.value || current.value.id !== data.track.id)) {
      // 服务端自动切歌后保持界面跟随
      const found = queue.value.findIndex((item) => item.id === data.track.id)
      if (found >= 0) currentIndex.value = found
      loadLyrics(data.track)
      updateMediaSession(data.track)
    }
    syncCastNowPlaying()
  } catch (error) {
    /* 静默失败，下一轮继续 */
  } finally {
    castPollInflight = false
  }
}

let castPollTimer = null

/* ------------------------------------------------------------------ 投送时的手机通知栏 */
// 投送时声音在设备上，App 原生播放是停的；但 setNowPlaying 不要求原生播放，
// 这里主动把曲目信息推给 App，手机通知栏/锁屏就能像本机播放一样显示并控制投送。
let castNowPlayingAt = 0
let castNowPlayingOn = false

function syncCastNowPlaying(force = false) {
  if (!isNativeHost()) return
  if (castOutput.value !== 'device' || !current.value) return
  const now = Date.now()
  if (!force && now - castNowPlayingAt < 900) return
  castNowPlayingAt = now
  const track = current.value
  const total = Number(duration.value) || Number(track.duration) || 0
  const pos = Math.min(
    total || Number.MAX_SAFE_INTEGER,
    Math.max(0, Number(displayProgress.value) || 0),
  )
  const mode = playMode.value
  // App 2.0.10+：显式告知缓冲态，通知栏/锁屏进度条会停在当前位置，等设备真正出声再走
  const buffering = castHolding() || String(castTransportState.value || '') === 'TRANSITIONING'
  nativeSetNowPlaying({
    title: track.title_zh || track.title || '未在播放',
    artist: track.artist || '',
    album: track.album || '',
    artworkUrl: nativeArtworkUrl(track.cover_url),
    durationMs: Math.round(total * 1000),
    positionMs: Math.round(pos * 1000),
    isPlaying: isCastPlaying(),
    isBuffering: buffering,
    rate: 1,
    canNext: queue.value.length > 1,
    canPrevious: queue.value.length > 1,
    canSeek: true,
    liked: !!isLiked.value,
    lyrics: String(lyricLines.value[activeLyricIndex.value]?.text || ''),
    customActions: [
      {
        id: 'mode',
        title: PLAY_MODE_TITLES[mode] || PLAY_MODE_TITLES.list,
        icon: PLAY_MODE_ICONS[mode] || PLAY_MODE_ICONS.list,
        active: mode !== 'list',
      },
    ],
  }).catch(() => {})
  castNowPlayingOn = true
}

function clearCastNowPlaying() {
  if (!castNowPlayingOn) return
  castNowPlayingOn = false
  castNowPlayingAt = 0
  nativeClearNowPlaying().catch(() => {})
}

watch(castOutput, (value) => {
  if (value === 'device') syncCastNowPlaying(true)
  else clearCastNowPlaying()
})

/* ------------------------------------------------------------------ 系统媒体通知 */
let castRouterActive = true

/** 系统媒体键优先跟随投送设备；未投送时返回 false 交给全局播放内核。 */
function routeCastControl(action, value) {
  if (!castRouterActive || castOutput.value !== 'device') return false
  castControl(action, value)
  return true
}

async function playCurrent() {
  const track = current.value
  if (!track?.stream_url) return
  if (castOutput.value === 'device' && castDevice.value) {
    getExistingAudio()?.pause()
    playing.value = false
    progress.value = 0
    lyricTime.value = 0
    updateMediaSession(track)
    try {
      await submitCastQueue()
      const result = await client.post(props.api, '/cast/play', {
        track_id: track.id,
        device_udn: castDevice.value.udn,
        position: 0,
      })
      applyCastSession(result?.session)
      playing.value = true
      // 新曲目设备同样要缓冲，频谱等声音出来再走
      beginCastResumeHold(0)
    } catch (error) {
      toast(error.message || '投送失败')
    }
    return
  }
  lyricTime.value = 0
  await playAudio()
}

function togglePlay() {
  if (!current.value) {
    if (albums.value.length) playAlbum(albums.value[0])
    return
  }
  if (castOutput.value === 'device') {
    toggleCastPlayback()
    return
  }
  // 交给播放内核判断：App 原生播放时 <audio> 的 dataset 始终为空，
  // 以前走下面的 el.dataset 分支会误判成「还没加载」，点暂停反而重新播了一遍。
  togglePlayback()
}

/** 投送切歌：后端会立即推进队列，这里同步更新界面，不等下一轮轮询。 */
async function castSkip(delta) {
  const result = await castControl(delta > 0 ? 'next' : 'prev')
  if (!result.ok) return
  const session = result.data?.session || {}
  if (Array.isArray(session.queue) && session.queue.length) {
    const index = Number(session.index) || 0
    currentIndex.value = Math.max(0, Math.min(index, session.queue.length - 1))
  }
  // 切歌后立即把进度/歌词拉回新歌开头，避免沿用上一首的末尾位置
  progress.value = Number(session.position_sec) || 0
  duration.value = Number(session.duration_sec) || duration.value
  lyricTime.value = 0
  lyricClock.value = 0
  castProgressAt = Date.now()
  applyCastSession(session)
  playing.value = isCastPlaying()
  // 切歌后设备要缓冲，频谱在新歌起点等声音
  beginCastResumeHold(progress.value)
}

function next(auto = false) {
  if (!queue.value.length) return
  if (castOutput.value === 'device') {
    castSkip(1)
    return
  }
  nextAudio(auto)
}

function prev() {
  if (!queue.value.length) return
  if (castOutput.value === 'device') {
    castSkip(-1)
    return
  }
  prevAudio()
}

function seekTo(seconds) {
  lyricSeekAt = Date.now()
  if (castOutput.value === 'device') {
    castControl('seek', Math.max(0, seconds))
    progress.value = Math.max(0, seconds)
    lyricTime.value = progress.value
    return
  }
  seekAudio(seconds)
  lyricTime.value = progress.value
}

let seekBarEl = null

/**
 * 按指针位置算目标时间。
 * 注意总时长用模块里的 duration（原生播放由宿主事件维护），
 * 不能再只看 <audio>.duration —— App 原生播放没有可用的音频元素，之前因此点/拖都没反应。
 */
function seekTarget(event, el = event.currentTarget) {
  if (!el) return null
  const rect = el.getBoundingClientRect()
  if (!rect.width) return null
  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
  const total = Number(duration.value) || Number(getExistingAudio()?.duration) || 0
  if (!isFinite(total) || total <= 0) return null
  return ratio * total
}

function startSeek(event) {
  const target = seekTarget(event)
  if (target == null) return
  seekBarEl = event.currentTarget
  seekDragging.value = true
  seekPreview.value = target
  try {
    seekBarEl.setPointerCapture?.(event.pointerId)
  } catch {
    /* 忽略 */
  }
}

function moveSeek(event) {
  if (!seekDragging.value || !seekBarEl) return
  const target = seekTarget(event, seekBarEl)
  if (target != null) seekPreview.value = target
}

function endSeek(event) {
  if (!seekDragging.value) return
  const el = seekBarEl || event.currentTarget
  const target = seekTarget(event, el)
  seekDragging.value = false
  seekBarEl = null
  if (target != null) seekTo(target)
}

function cancelSeek() {
  seekDragging.value = false
  seekBarEl = null
}

function applyVolume() {
  volumeTouchedAt = Date.now()
  if (castOutput.value === 'device') {
    clearTimeout(castVolumeTimer)
    castVolumeTimer = setTimeout(() => {
      castControl('volume', Math.round(volume.value * 100))
    }, 180)
    return
  }
  savedWebVolume = volume.value
  const el = getExistingAudio()
  if (el) el.volume = volume.value
  try {
    localStorage.setItem('mp_music_volume', String(volume.value))
  } catch {
    /* 忽略 */
  }
}

function closeVolumeNow() {
  volOpen.value = false
}

function closeVolumeNpNow() {
  volOpenNp.value = false
}

/** 点一下打开音量滑杆，再点一下关闭（不再跟随鼠标移入移出）。 */
function onVolumeButtonClick(kind = 'bar') {
  if (kind === 'bar') {
    if (volOpen.value) closeVolumeNow()
    else openVolume()
  } else if (volOpenNp.value) closeVolumeNpNow()
  else openVolumeNp()
}

function toggleMute() {
  if (castOutput.value === 'device') {
    if (volume.value > 0) {
      preMuteVolume = volume.value
      volume.value = 0
    } else {
      volume.value = preMuteVolume > 0 ? preMuteVolume : 0.5
    }
    applyVolume()
    return
  }
  volume.value = volume.value > 0 ? 0 : savedWebVolume > 0 ? savedWebVolume : 0.8
  applyVolume()
}

function nudgeVolume(delta) {
  volume.value = Math.min(1, Math.max(0, Math.round((volume.value + delta) * 100) / 100))
  applyVolume()
}

function onVolumeWheel(event) {
  const step = event.deltaY < 0 ? 0.05 : -0.05
  volume.value = Math.min(1, Math.max(0, Math.round((volume.value + step) * 100) / 100))
  applyVolume()
}

let volDragging = false
let volDragTarget = null
function openVolume() {
  volOpen.value = true
}

function openVolumeNp() {
  volOpenNp.value = true
}

function volumeFromEvent(event) {
  const track = volDragTarget || volTrack.value
  if (!track) return
  const rect = track.getBoundingClientRect()
  volume.value = Math.min(1, Math.max(0, (rect.bottom - event.clientY) / rect.height))
  applyVolume()
}

function startVolumeDrag(event, target) {
  volDragTarget = target || volTrack.value
  volDragging = true
  volumeFromEvent(event)
  event.preventDefault()
}

function onVolumeMove(event) {
  if (volDragging) volumeFromEvent(event)
}

function stopVolumeDrag() {
  volDragging = false
}

function resetPreview() {
  previewOpen.value = false
  previewItem.value = null
  previewData.value = null
  previewLoading.value = false
}

function openCoverPicker(track = current.value, origin = 'player') {
  const target = track || current.value
  if (!target) return
  matchTrack.value = target
  matchOrigin.value = origin
  resetPreview()
  // 按歌曲名 + 艺人搜索，专辑名经常是目录名或缺失
  coverQuery.value = [target.title, target.artist].filter(Boolean).join(' ')
  coverPickerOpen.value = true
  searchCovers()
}

function closeCoverPicker() {
  coverPickerOpen.value = false
  resetPreview()
}

function openMatchFromMenu() {
  const track = trackMenuTrack.value
  const origin = trackMenuOrigin.value
  trackMenuOpen.value = false
  if (track) openCoverPicker(track, origin)
}

async function searchCovers() {
  const target = matchTrack.value || current.value
  if (!target) return
  // 先清掉上一次的候选与预览，避免重新打开或切换来源时旧内容先闪一下
  coverCandidates.value = []
  resetPreview()
  coverSearching.value = true
  try {
    const data = await client.get(props.api, '/match/candidates', {
      track_id: target.id,
      q: coverQuery.value,
      source: matchSource.value,
    })
    coverCandidates.value = data.items || []
  } catch (error) {
    coverCandidates.value = []
    toast(error.message || '匹配搜索失败')
  } finally {
    coverSearching.value = false
  }
}

async function previewLyrics(item) {
  previewItem.value = item
  previewOpen.value = true
  previewLoading.value = true
  previewData.value = null
  try {
    previewData.value = await client.get(props.api, '/match/preview', {
      title: item.title,
      artist: item.artist,
      source: item.source,
    })
  } catch (error) {
    previewData.value = { has_lyrics: false, has_translation: false, lyrics: '', translated: '' }
    toast(error.message || '歌词预览失败')
  } finally {
    previewLoading.value = false
  }
}

const previewLines = computed(() => {
  const data = previewData.value
  if (!data?.lyrics) return []
  const lines = parseLrc(String(data.lyrics || ''))
  const translated = data.translated ? parseLrc(String(data.translated)) : []
  const transMap = translated.map((item) => ({
    time: item.startTime,
    text: (item.words || []).map((word) => word.word).join('').trim(),
  }))
  return lines
    .slice(0, 16)
    .map((line) => ({
      text: (line.words || []).map((word) => word.word).join('').trim(),
      translation: transMap.find((item) => Math.abs(item.time - line.startTime) <= 1200)?.text || '',
    }))
    .filter((line) => line.text)
})

function updateTrackInLists(trackId, patch) {
  const apply = (item) => {
    if (item?.id === trackId) Object.assign(item, patch)
  }
  queue.value.forEach(apply)
  folder.value.tracks.forEach(apply)
  localTracks.value.forEach(apply)
  searchResults.value.forEach(apply)
  likedTracks.value.forEach(apply)
  albumDetail.value?.tracks?.forEach(apply)
}

async function refreshAfterMatch(albumKey) {
  loadAlbums()
  if (view.value === 'folders') {
    if (localMode.value === 'flat') await loadLocalTracks(true)
    else await loadFolder(folder.value.path || '')
  } else if (view.value === 'search') {
    await doSearch()
  } else if (view.value === 'liked') {
    await loadLikedTracks()
  }
  if (albumDetail.value && albumKey) {
    try {
      albumDetail.value = await client.get(props.api, '/album', { album_key: albumKey })
    } catch {
      /* 专辑刷新失败时保留原详情 */
    }
  }
}

async function applyCover(item) {
  const target = matchTrack.value || current.value
  if (!target) return
  const trackId = target.id
  const isCurrent = current.value?.id === trackId
  const origin = matchOrigin.value
  try {
    const result = await client.post(props.api, '/match/apply', {
      track_id: trackId,
      title: item.title,
      title_zh: item.title_zh || '',
      artist: item.artist,
      album: item.album,
      cover_url: item.cover_url,
      source: item.source,
    })
    const patch = {
      title: result.title,
      title_zh: result.title_zh || '',
      artist: result.artist,
      album: result.album,
      album_key: result.album_key,
      cover_url: result.cover_url,
      match_source: result.match_source,
      match_source_label: result.match_source_label,
    }
    updateTrackInLists(trackId, patch)
    if (isCurrent && current.value) {
      Object.assign(current.value, patch)
      lyricRawText.value = String(result.lyrics || '')
      lyricRawTranslated.value = String(result.translated || '')
      lyricLines.value = result.lyrics
        ? markRaw(parseLyricLines(lyricRawText.value, lyricRawTranslated.value))
        : []
      lyricSource.value = result.lyrics ? lyricSourceLabel(result.lyric_source) : ''
      lyricTime.value = getExistingAudio()?.currentTime || progress.value
    }
    coverVersion.value = Date.now()
    closeCoverPicker()
    // 播放页进来的匹配：应用后直接回到播放页；目录列表进来的留在列表
    if (origin === 'player' && isCurrent) npOpen.value = true
    const sourceLabel = result.match_source_label || matchSourceLabel(item.source)
    const name = `${displayTitle(result)} - ${result.artist}`
    const sourceText = sourceLabel ? `（${sourceLabel}）` : ''
    toast(result.lyrics ? `已匹配：${name}${sourceText}，封面和歌词已更新` : `已匹配：${name}${sourceText}，但未找到歌词`)
    await refreshAfterMatch(result.album_key)
    if (writeBackEnabled.value && String(trackId).startsWith('local:')) {
      try {
        const written = await client.post(props.api, '/match/writeback', { track_id: trackId })
        if (written.lyrics_written === false) {
          toast('歌曲信息和封面已写入，但当前格式不支持写入歌词')
        } else {
          // 歌词已写进音频文件，后续自动模式会优先使用本地歌词
          lyricSourceMode.value = 'auto'
          try {
            localStorage.setItem(LYRIC_SOURCE_KEY, 'auto')
          } catch {
            /* 忽略 */
          }
          if (isCurrent) lyricSource.value = '本地歌词（已匹配）'
          toast('匹配结果已写入歌曲文件，歌词来源已切为自动（本地优先）')
          hostToast?.success?.('匹配结果已写入歌曲文件')
        }
      } catch (error) {
        toast(error.message || '写回失败')
      }
    }
  } catch (error) {
    toast(error.message || '匹配失败')
  }
}

function toggleLike() {
  const track = current.value
  if (!track) return
  // 网易云在线歌曲：爱心直接同步到网易云「我喜欢」
  if (isNeteaseTrack(track)) {
    toggleNeteaseLike(track)
    return
  }
  if (liked.value.includes(track.id)) {
    liked.value = liked.value.filter((id) => id !== track.id)
    likedTracks.value = likedTracks.value.filter((item) => item.id !== track.id)
    toast('已取消喜欢')
  } else {
    liked.value = [...liked.value, track.id]
    if (view.value === 'liked') {
      likedTracks.value = [track, ...likedTracks.value.filter((item) => item.id !== track.id)]
    }
    toast('已加入我喜欢')
  }
  saveLiked()
}

function selectQueue(index) {
  currentIndex.value = index
  playCurrent()
}

/* ------------------------------------------------------------------ 播放列表编辑 */
const queueDragIndex = ref(-1)
const queueDragOver = ref(-1)

/** 从曲库把单曲加入右侧播放列表；mode=next 时插到当前歌曲之后。 */
function addTrackToQueue(track, mode = 'end') {
  if (!track?.id) return
  if (!queue.value.length) {
    queue.value = [track]
    currentIndex.value = 0
    playing.value = false
    toast('已添加到播放列表')
    return
  }
  if (mode === 'next') {
    const at = Math.max(0, Math.min(queue.value.length, currentIndex.value + 1))
    queue.value.splice(at, 0, track)
    if (castOutput.value === 'device') submitCastQueue()
    toast('已设为下一首播放')
    return
  }
  queue.value.push(track)
  if (castOutput.value === 'device') submitCastQueue()
  toast(`已添加到播放列表（第 ${queue.value.length} 首）`)
}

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
  if (castOutput.value === 'device') submitCastQueue()
}

function moveQueueBy(index, delta) {
  moveQueue(index, index + delta)
}

function onQueueDragStart(index, event) {
  queueDragIndex.value = index
  try {
    event?.dataTransfer?.setData('text/plain', String(index))
    if (event?.dataTransfer) event.dataTransfer.effectAllowed = 'move'
  } catch (error) {
    /* 部分浏览器不支持自定义拖拽数据 */
  }
}

function onQueueDragOver(index) {
  queueDragOver.value = index
}

function onQueueDrop(index) {
  moveQueue(queueDragIndex.value, index)
  onQueueDragEnd()
}

function onQueueDragEnd() {
  queueDragIndex.value = -1
  queueDragOver.value = -1
}

function removeQueueItem(index) {
  if (index < 0 || index >= queue.value.length) return
  const wasCurrent = index === currentIndex.value
  const wasPlaying = playing.value
  queue.value.splice(index, 1)
  if (!queue.value.length) {
    currentIndex.value = -1
    stopAudio()
    if (castOutput.value === 'device') castControl('stop')
    toast('播放列表已清空')
    return
  }
  if (index < currentIndex.value) {
    currentIndex.value -= 1
  } else if (wasCurrent) {
    currentIndex.value = Math.min(index, queue.value.length - 1)
    if (wasPlaying) {
      playCurrent()
    } else {
      stopAudio()
    }
  }
  if (castOutput.value === 'device') submitCastQueue()
  toast('已从队列移除')
}

/* ------------------------------------------------------------------ 歌词（轻量整行） */
/**
 * 解析歌词为整行结构，读取 [offset:...] 元数据（毫秒，正值让歌词提前）。
 * 普通 LRC 只有行时间，不再拆分字符伪造逐字时间轴。
 */
function parseLyricLines(text, translated) {
  if (!text) return []
  let parsed = null
  try {
    parsed = parseLrcLike(text)
  } catch {
    parsed = null
  }
  let lines = Array.isArray(parsed?.lines) ? parsed.lines : []
  if (!lines.length) {
    try {
      lines = parseLrc(text)
    } catch {
      lines = []
    }
  }
  let offset = 0
  const meta = Array.isArray(parsed?.metadata) ? parsed.metadata : []
  for (const entry of meta) {
    if (!Array.isArray(entry)) continue
    const key = String(entry[0] || '').toLowerCase()
    if (key !== 'offset') continue
    const raw = Array.isArray(entry[1]) ? entry[1][0] : entry[1]
    const num = Number(raw)
    if (Number.isFinite(num)) offset = Math.max(-10000, Math.min(10000, num))
  }
  const transMap = []
  if (translated) {
    try {
      const transParsed = parseLrcLike(String(translated))
      for (const line of transParsed?.lines || []) {
        const value = (line.words || []).map((word) => word.word).join('').trim()
        if (value) transMap.push({ time: Number(line.startTime) || 0, text: value })
      }
    } catch {
      /* 翻译解析失败时只显示原文 */
    }
  }
  const result = []
  for (const line of lines) {
    const rawStart = Number(line.startTime) || 0
    const value = (line.words || []).map((word) => word.word).join('').trim()
    if (!value) continue
    const hit = transMap.find((item) => Math.abs(item.time - rawStart) <= 1200)
    result.push({
      startTime: Math.max(0, rawStart - offset - activeLyricOffset.value),
      endTime: 0,
      text: value,
      translated: hit ? hit.text : String(line.translatedLyric || '').trim(),
    })
  }
  // 每行结束时间用下一行开始时间，最后一行留 8 秒
  for (let i = 0; i < result.length; i += 1) {
    const next = result[i + 1]
    result[i].endTime = next
      ? Math.max(result[i].startTime + 200, next.startTime)
      : result[i].startTime + 8000
  }
  return result
}

/** 当前歌词行：二分查找，只在一行切换时变化。 */
const activeLyricIndex = computed(() => {
  const lines = lyricLines.value
  if (!lines.length) return -1
  const now = lyricClock.value
  let low = 0
  let high = lines.length - 1
  let found = -1
  while (low <= high) {
    const mid = (low + high) >> 1
    if (lines[mid].startTime <= now) {
      found = mid
      low = mid + 1
    } else {
      high = mid - 1
    }
  }
  return found
})

const lyricViewRef = ref(null)
// 首次定位完成前隐藏歌词轨道，避免尚未居中的一行在顶部闪一下
const lyricTrackStyle = ref({ opacity: 0 })
// 行高与位置只在歌词/容器变化时量一次：每次换行都读 offsetTop/offsetHeight
// 会强制整页重排，换行时正好让频谱/VU 顿一下
let lyricMetrics = null

function measureLyricMetrics() {
  const host = lyricViewRef.value
  const track = host?.firstElementChild
  if (!host || !track) {
    lyricMetrics = null
    return null
  }
  const hostHeight = host.clientHeight || 0
  const lines = track.children
  const tops = new Array(lines.length)
  const heights = new Array(lines.length)
  // 第一次读会触发一次布局，后续都是缓存读取
  for (let i = 0; i < lines.length; i++) {
    tops[i] = lines[i].offsetTop
    heights[i] = lines[i].offsetHeight
  }
  lyricMetrics = hostHeight ? { hostHeight, tops, heights } : null
  return lyricMetrics
}

/** 把当前歌词行滚到容器正中间。 */
function centerActiveLyric(remeasure = false) {
  const host = lyricViewRef.value
  if (!host) return
  if (remeasure) lyricMetrics = null
  const metrics = lyricMetrics || measureLyricMetrics()
  if (!metrics) return
  const index = activeLyricIndex.value < 0 ? 0 : activeLyricIndex.value
  const top = metrics.tops[index]
  const height = metrics.heights[index]
  if (top === undefined || !height) return
  const offset = metrics.hostHeight / 2 - (top + height / 2)
  lyricTrackStyle.value = { transform: `translateY(${offset.toFixed(1)}px)`, opacity: 1 }
}

function invalidateLyricMetrics() {
  lyricMetrics = null
}

/**
 * 立刻按当前播放位置对齐歌词时钟。
 * 重进播放页、App 切后台回来时 lyricClock 可能还是 0，
 * 只靠 100ms 定时器要等一拍，画面会先闪到第一行。
 */
function syncLyricClockNow() {
  let seconds = 0
  if (castOutput.value === 'device') {
    const extra = isCastPlaying() && !castHolding() ? (Date.now() - castProgressAt) / 1000 : 0
    seconds = (progress.value || 0) + extra
  } else if (nativePlaying.value) {
    seconds = progress.value || 0
  } else {
    seconds = getExistingAudio()?.currentTime || 0
  }
  lyricTime.value = Math.max(0, seconds)
  lyricClock.value = lyricTime.value * 1000
  nextTick(() => centerActiveLyric(true))
}

watch(activeLyricIndex, () => {
  nextTick(centerActiveLyric)
  // 同步到系统状态栏/锁屏副标题（App 2.0.6+）
  const line = lyricLines.value[activeLyricIndex.value]
  setNativeNowPlayingExtra({ lyrics: String(line?.text || '') })
})
watch(lyricLines, () => {
  lyricTrackStyle.value = { opacity: 0 }
  nextTick(() => centerActiveLyric(true))
  // 整份时间轴只在歌词变化时传一次
  setNativeNowPlayingExtra({
    lyricLines: lyricLines.value
      .filter((line) => String(line.text || '').trim())
      .map((line) => ({ timeMs: Math.max(0, Math.round(Number(line.startTime) || 0)), text: String(line.text) })),
    lyrics: '',
  })
})
watch([npOpen, lyricsOpen], ([open, visible]) => {
  // 打开播放页时立刻对齐到当前播放位置，避免先显示第一行再跳
  if (open && visible) nextTick(() => syncLyricClockNow())
})

/**
 * 播放页常亮：打开播放页且本机正在播放时请求宿主阻止息屏，
 * 收起播放页 / 暂停 / 切到后台 / 投送到电视时立刻释放，避免无谓耗电。
 */
function syncKeepAwake() {
  const awake = npOpen.value && playing.value && !castingOutput.value
    && document.visibilityState !== 'hidden'
  setKeepScreenOn(awake)
}
watch([npOpen, playing, castingOutput], syncKeepAwake)

/** 切后台/锁屏时把进度立刻落盘，杀进程后也能尽量接近上次位置。 */
function onDocumentVisibility() {
  syncKeepAwake()
  if (document.visibilityState === 'hidden') saveProgressNow()
}

// 字号/翻译样式变化会改变行高，重新量一次再居中
watch(
  lyricStyle,
  () => {
    invalidateLyricMetrics()
    if (npOpen.value && lyricsOpen.value) nextTick(() => centerActiveLyric(true))
  },
  { deep: true },
)

// 悬浮歌词浮层：歌词行、曲目、播放状态或开关变化时推一次当前行与下一行
watch(
  [activeLyricIndex, lyricLines, lyricOverlayEnabled, lyricOverlaySupported, activePlaying, () => current.value?.id],
  () => syncLyricOverlay(),
)

// 红心状态同步到系统状态栏（App 2.0.6+ 支持 liked）
watch(isLiked, (value) => setNativeNowPlayingExtra({ liked: !!value }), { immediate: true })

// 状态栏/通知栏只显示一个「播放模式」按钮：喜欢 + 上一首 + 播放暂停 + 下一首已经占了 4 个位置，
// Android 媒体通知最多展示 5 个动作，拆成循环/随机两个的话随机会被截掉，永远只剩列表循环。
// 合并后图标随模式变化（repeat / repeat-one / shuffle），点击按 列表 → 单曲 → 随机 循环。
const PLAY_MODE_TITLES = { list: '列表循环', single: '单曲循环', shuffle: '随机播放' }
const PLAY_MODE_ICONS = { list: 'repeat', single: 'repeat-one', shuffle: 'shuffle' }
watch(playMode, () => {
  const mode = playMode.value
  setNativeNowPlayingExtra({
    customActions: [
      {
        id: 'mode',
        title: PLAY_MODE_TITLES[mode] || PLAY_MODE_TITLES.list,
        icon: PLAY_MODE_ICONS[mode] || PLAY_MODE_ICONS.list,
        active: mode !== 'list',
      },
    ],
  })
}, { immediate: true })

// 歌词请求序号：快速切歌时只认最后一次请求，避免旧歌词覆盖新歌词导致对不上
let lyricSeq = 0

async function loadLyrics(track) {
  const seq = ++lyricSeq
  const trackId = String(track?.id || '')
  // 缓存放在播放模块里（模块级），最小化后组件重建也能立刻恢复上次的歌词
  const cached = cachedLyrics(trackId)
  if (cached) {
    lyricSource.value = isNeteaseTrack(track) ? '' : (cached.source_label || lyricSourceLabel(cached.source))
    lyricRawText.value = cached.lyrics
    lyricRawTranslated.value = cached.translated
    lyricLines.value = markRaw(parseLyricLines(cached.lyrics, cached.translated))
  } else {
    lyricLines.value = []
    lyricSource.value = ''
    lyricRawText.value = ''
    lyricRawTranslated.value = ''
  }
  const data = await fetchLyrics(props.api, trackId, lyricSourceMode.value)
  if (seq !== lyricSeq) return
  // 这次没拿到（网易云风控/超时）时保留缓存里的歌词，不要变成「暂无歌词」
  if (!data) return
  const text = String(data.lyrics || '')
  if (!text && cached) return
  lyricSource.value = text ? (data.source_label || lyricSourceLabel(data.source)) : ''
  // 网易云在线歌曲来源已在底部标注，参数行不再重复「在线 · 网易云」
  if (isNeteaseTrack(track)) lyricSource.value = ''
  lyricRawText.value = text
  lyricRawTranslated.value = String(data.translated || '')
  lyricLines.value = text
    ? markRaw(parseLyricLines(text, lyricRawTranslated.value))
    : []
  if (text && !lyricLines.value.length) {
    // 解析失败时至少保留纯文本，避免整块空白
    lyricLines.value = markRaw([
      { startTime: 0, endTime: 0, text: text.trim(), translated: '' },
    ])
  }
}

/** 按当前同步偏移重解析已有歌词，播放页点「提前/延后」立刻生效 */
function reparseLyricLines() {
  const text = lyricRawText.value
  if (!text) return
  const lines = parseLyricLines(text, lyricRawTranslated.value)
  if (lines.length) lyricLines.value = markRaw(lines)
}

/** 歌词同步微调：正数 delta 让歌词提前，负数让歌词延后；只改当前输出（网页/投送）的值 */
function nudgeLyricOffset(deltaMs) {
  const isCast = castOutput.value === 'device'
  const target = isCast ? castLyricOffsetMs : lyricOffsetMs
  const current = Number(target.value) || 0
  const next = Math.max(-10000, Math.min(10000, current + deltaMs))
  if (next === current) return
  target.value = next
  reparseLyricLines()
  scheduleSaveLyricOffset()
}

function resetLyricOffset() {
  const isCast = castOutput.value === 'device'
  const target = isCast ? castLyricOffsetMs : lyricOffsetMs
  if (!target.value) return
  target.value = 0
  reparseLyricLines()
  scheduleSaveLyricOffset()
}

/** 连续点击只保存最后一次，避免每点一下都打一次配置接口 */
function scheduleSaveLyricOffset() {
  if (lyricOffsetTimer) clearTimeout(lyricOffsetTimer)
  lyricOffsetTimer = setTimeout(() => {
    const payload = castOutput.value === 'device'
      ? { cast_lyrics_offset_ms: Number(castLyricOffsetMs.value) || 0 }
      : { lyrics_offset_ms: Number(lyricOffsetMs.value) || 0 }
    client.post(props.api, '/config', payload).catch(() => {})
  }, 800)
}

const lyricOffsetLabel = computed(() => {
  const isCast = castOutput.value === 'device'
  const ms = Number(isCast ? castLyricOffsetMs.value : lyricOffsetMs.value) || 0
  if (!ms) return '歌词同步'
  return `歌词 ${ms > 0 ? '提前' : '延后'} ${(Math.abs(ms) / 1000).toFixed(1)}s`
})

// 切换网页/投送输出后，按对应输出的偏移重排歌词，避免拿着另一边的补偿值显示
watch(castOutput, () => reparseLyricLines())

/* ------------------------------------------------------------------ 效果绘制 */
const silentFreq = new Uint8Array(2048)

const WATERFALL_BANDS = 54
// 频谱统一锁 30fps：正好是 60Hz 的 1/2，节奏均匀；高刷屏也不会白耗 CPU
let lastDrawAt = 0
// 画布尺寸由 ResizeObserver 缓存：每帧 getBoundingClientRect 会强制同步布局，
// 叠加歌词换行/组件重渲染时就是画面周期性的那一下卡顿
let fxCssWidth = 0
let fxCssHeight = 0
let fxResizeObserver = null

function ensureFxObserver() {
  if (fxResizeObserver || typeof window.ResizeObserver !== 'function') return
  fxResizeObserver = new ResizeObserver((entries) => {
    const rect = entries[0]?.contentRect
    if (!rect) return
    fxCssWidth = rect.width || 0
    fxCssHeight = rect.height || 0
  })
  if (fxCanvas.value) fxResizeObserver.observe(fxCanvas.value)
}

function measureFxCanvas() {
  const canvas = fxCanvas.value
  if (!canvas) return false
  // 观察器还没回调过（首次显示/被 v-show 隐藏）时才手动量一次
  const rect = canvas.getBoundingClientRect()
  fxCssWidth = rect.width || 0
  fxCssHeight = rect.height || 0
  return fxCssWidth >= 2 && fxCssHeight >= 2
}

function draw(now = 0) {
  // 播放页未打开、或当前不是频谱/VU 时不跑动画帧，避免后台白耗 CPU
  if (!npOpen.value || !fxCanvas.value || (effect.value !== 'bars' && effect.value !== 'vu')) {
    rafId = 0
    return
  }
  // 频谱/VU 用 30fps，够顺滑又不至于占满渲染时间
  const interval = 33
  const active = activePlaying.value
  if (active) {
    rafId = requestAnimationFrame(draw)
  } else {
    // 暂停：等电平完全衰减到静止就停帧，不再空转重绘
    const settled = effect.value === 'vu'
      ? vuLeft < 0.002 && vuRight < 0.002
      : barLevels.every((value) => value < 0.002) && peakHolds.every((value) => value < 0.002)
    if (settled) {
      rafId = 0
      return
    }
    rafId = requestAnimationFrame(draw)
  }
  // 匹配歌曲信息/歌词预览打开时暂停画布绘制：底层频谱不再刷新，
  // 预览窗就不会因为透出下面的动态画面而闪
  if (coverPickerOpen.value) return
  if (now - lastDrawAt < interval) return
  lastDrawAt = now
  const canvas = fxCanvas.value
  const width = fxCssWidth
  const height = fxCssHeight
  if (width < 2 || height < 2) {
    if (!measureFxCanvas()) return
  }
  const cssWidth = fxCssWidth
  const cssHeight = fxCssHeight
  const ctx = canvas.getContext('2d')

  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const pixelWidth = Math.round(cssWidth * dpr)
  const pixelHeight = Math.round(cssHeight * dpr)
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth
    canvas.height = pixelHeight
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, cssWidth, cssHeight)
  if (effect.value === 'bars') drawBars(ctx, cssWidth, cssHeight)
  else if (effect.value === 'vu') drawVu(ctx, cssWidth, cssHeight)
}

const ANALYZER_BANDS = 60
const peakHolds = new Array(ANALYZER_BANDS).fill(0)
// 柱高做一点时间平滑，避免每帧数值乱跳（真实播放器也不会这么抖）
const barLevels = new Array(ANALYZER_BANDS).fill(0)
// 柱子水平位置每帧都要用：预先复用数组，避免每帧新建临时对象
const barXs = new Float32Array(ANALYZER_BANDS)
const barWidths = new Float32Array(ANALYZER_BANDS)
// 渐变对象按绘图区和画布缓存，不用每帧创建
let barGradient = null
let barGradientKey = ''
let barGradientCtx = null
// 静态网格（刻度/文字）离屏缓存
let gridCanvas = null
let gridKeyName = ''
let barsAt = 0
// 频谱绘制帧计数：用来把首帧的离屏网格构建推迟，避免切换瞬间卡顿
let barsFrames = 0

/** 专业频谱分析仪：对数频率轴、紫色柱、青色峰值保持、dB 与频率刻度。支持 1 / 1/3 / 1/6 倍频程。 */
function drawBars(ctx, width, height) {
  // App 原生播放拿不到本地音频：改用宿主回推的实时 FFT（App 2.0.7+）
  const nativeSpec = hostNative.value && activePlaying.value ? getNativeSpectrum() : null
  const usingNative = !!nativeSpec?.fft
  // 只有网页播放有本地音频，直接用主音频分析器；
  // 这里只读已建好的分析器，不在绘制帧里新建（建图会卡一帧）
  const bundle = usingNative ? null : getAnalyserBundleIfReady()
  const nowMs = performance.now()
  const frameDt = Math.min(0.1, barsAt ? (nowMs - barsAt) / 1000 : 0.016)
  barsAt = nowMs
  let data = silentFreq
  if (activePlaying.value) {
    data = null
    if (usingNative) {
      // 原生 fft 已经是 0~255 的归一化幅值，直接当分析器数据用
      data = nativeSpec.fft
    } else if (bundle?.analyser && bundle?.freqData) {
      bundle.analyser.getByteFrequencyData(bundle.freqData)
      // 分析器长时间全 0（上下文被挂起/没有音源）时让柱子自然衰减
      let peak = 0
      for (let i = 0; i < bundle.freqData.length; i++) peak = Math.max(peak, bundle.freqData[i])
      if (peak > 2) data = bundle.freqData
    }
    // 网页播放没有分析数据只可能是加载中或静音：让柱子自然衰减，
    // 不要塞一段和当前歌曲无关的合成曲线，否则切歌瞬间会乱跳
    if (!data) data = silentFreq
  } else {
    // 暂停：不硬清零，目标为 0，交给下面的平滑快速回落（约 0.3 秒归零后停帧）
    data = silentFreq
  }
  // 原生 fft 按 44.1kHz、0~Nyquist 线性分频，与宿主约定一致
  const sampleRate = usingNative ? 44100 : bundle?.ctx ? bundle.ctx.sampleRate : 44100
  const binHz = (sampleRate / 2) / (data || silentFreq).length
  const padLeft = width < 320 ? 22 : 28
  const padRight = 8
  const padTop = 6
  const padBottom = 16
  const plotWidth = width - padLeft - padRight
  const plotHeight = height - padTop - padBottom
  const minFreq = 20
  const maxFreq = 20000
  const logMin = Math.log10(minFreq)
  const logSpan = Math.log10(maxFreq) - logMin
  const xOf = (freq) =>
    padLeft + (Math.log10(Math.max(minFreq, Math.min(maxFreq, freq))) - logMin) / logSpan * plotWidth

  // 网格与刻度是静态内容，但 fillText/stroke 在手机上非常贵（每帧近 20 次文字绘制），
  // 这里按尺寸缓存成离屏图层，每帧只 drawImage 一次。
  const gridKey = `${width}x${height}`
  barsFrames += 1
  // 首次切换（或尺寸变化）时新建离屏大画布并画近 20 次文字要几十毫秒，
  // 和建图叠在同一帧就是「点频谱卡一下」；这里第一帧先空着，第二帧再构建。
  if ((!gridCanvas || gridKeyName !== gridKey) && barsFrames > 2) {
    const layer = document.createElement('canvas')
    const layerScale = Math.min(2, window.devicePixelRatio || 1)
    layer.width = Math.round(width * layerScale)
    layer.height = Math.round(height * layerScale)
    const g = layer.getContext('2d')
    const scale = layerScale
    g.setTransform(scale, 0, 0, scale, 0, 0)
    g.lineWidth = 1
    g.font = width < 320 ? '8px system-ui, sans-serif' : '9px system-ui, sans-serif'
    g.strokeStyle = 'rgba(255,255,255,.08)'
    g.fillStyle = 'rgba(255,255,255,.35)'
    for (let db = 0; db >= -60; db -= 15) {
      const y = padTop + (-db / 60) * plotHeight
      g.beginPath()
      g.moveTo(padLeft, y)
      g.lineTo(width - padRight, y)
      g.stroke()
      g.textAlign = 'right'
      g.fillText(`${db}`, padLeft - 4, y + 3)
    }
    const freqTicks = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]
    g.textAlign = 'center'
    for (const freq of freqTicks) {
      const x = xOf(freq)
      g.beginPath()
      g.moveTo(x, padTop)
      g.lineTo(x, padTop + plotHeight)
      g.stroke()
      g.fillText(freq >= 1000 ? `${freq / 1000}k` : `${freq}`, x, height - 6)
    }
    g.textAlign = 'right'
    g.fillStyle = 'rgba(255,255,255,.28)'
    g.fillText('L+R', width - padRight, padTop + 9)
    gridCanvas = layer
    gridKeyName = gridKey
  }
  if (gridCanvas) ctx.drawImage(gridCanvas, 0, 0, width, height)

  // 按所选倍频程分频带
  const step = spectrumMode.value === '1' ? 1 : spectrumMode.value === '1/3' ? 1 / 3 : 1 / 6
  const bandCount = Math.min(ANALYZER_BANDS, Math.round(10 / step))
  // 分析器把 dB 压进 0~255 的窗口，这里换算回 dBFS 做绝对量显示
  const analyserMinDb = bundle?.analyser?.minDecibels ?? -90
  const analyserDbSpan = (bundle?.analyser?.maxDecibels ?? -10) - analyserMinDb
  // 渐变只随绘图区高度变化，缓存起来避免每帧创建
  const gradientKey = `${padTop}:${plotHeight}`
  if (!barGradient || barGradientCtx !== ctx || barGradientKey !== gradientKey) {
    barGradient = ctx.createLinearGradient(0, padTop, 0, padTop + plotHeight)
    barGradient.addColorStop(0, '#c084fc')
    barGradient.addColorStop(1, 'rgba(139, 92, 246, 0.45)')
    barGradientKey = gradientKey
    barGradientCtx = ctx
  }
  ctx.fillStyle = barGradient
  // App 原生 fft 不是线性 0~Nyquist 数组：宿主把 1024 点复数 FFT 按 bin 1..511
  // 做「对数分频」重采样成 bands 段。这里按同样的公式反算显示频段对应的段索引，
  // 否则低频会一直读到同一批 bass 段，整排柱子变成一条直线。
  const NATIVE_BIN_HZ = 44100 / 1024
  const NATIVE_LOG_BINS = Math.log(511)
  const nativeBandOf = (freq) => {
    const t = Math.log(Math.max(0, freq) / NATIVE_BIN_HZ + 1) / NATIVE_LOG_BINS
    return Math.max(0, Math.min(data.length - 1, Math.round(t * (data.length - 1))))
  }
  for (let i = 0; i < bandCount; i++) {
    const low = 25 * Math.pow(2, i * step)
    const high = 25 * Math.pow(2, (i + 1) * step)
    let target = 0
    const startBin = usingNative
      ? nativeBandOf(low)
      : Math.max(0, Math.floor(low / binHz))
    const endBin = usingNative
      ? Math.max(nativeBandOf(low), nativeBandOf(high))
      : Math.min(data.length - 1, Math.max(startBin, Math.ceil(high / binHz)))
    // 用平均值而不是单点最大值：低频能量集中，取 max 会让 50Hz 整首都是满格
    let sum = 0
    let peak = 0
    let count = 0
    for (let b = startBin; b <= endBin; b++) {
      const value = data[b] || 0
      sum += value
      peak = Math.max(peak, value)
      count += 1
    }
    const avg = count ? sum / count : 0
    // 峰值和均值混合：瞬态更明显，又不至于低频整首满格
    const rawValue = (avg * 0.5 + peak * 0.5) / 255
    if (rawValue > 0.015) {
      if (usingNative) {
        // 宿主的 dB 是相对幅度 128 的，不是 dBFS，整体比标准分析器“热”约 25dB。
        // 先减掉这个标定差，再按和电脑端接近的 -60~-14dB 窗口映射，起伏才一致；
        // 高频再加 -1.2dB/倍频程缓降（宿主每个 band 取 bin 峰值，高频段天然偏高）。
        const db = rawValue * 42 - 42 - 25
        const tiltDb = -1.2 * Math.log2(Math.sqrt(low * high) / 250)
        target = Math.min(0.92, Math.max(0, (db + tiltDb + 60) / 46))
      } else {
        // 绝对 dBFS 映射：不再拿每个频段自己的历史峰值做归一化。
        // 之前高潮时每段都“等于自己的峰值”，整排会被压成一条 0.72 的平线。
        const db = analyserMinDb + rawValue * analyserDbSpan
        // 音乐能量天然从低频往高频下滑，只补固定斜率（约 2.5dB/倍频程）把高频抬起来，
        // 相对细节全部保留；倾斜按 250Hz 为 0 计算。-60~-14dB 映射到 0~1
        const tilt = 2.5 * Math.log2(Math.sqrt(low * high) / 250)
        target = Math.min(1, Math.max(0, (db + tilt + 60) / 46))
      }
    }
    // 快起慢落：按时间归一化，手机上偶发掉帧时也不会看起来一顿一顿。
    // 原生频谱 50ms 才推一帧，起落比网页放慢，避免每帧直接跳到新值显得“闪”。
    const riseBase = usingNative ? 0.28 : 0.65
    const fallBase = usingNative ? 0.12 : 0.2
    const rise = 1 - Math.pow(1 - riseBase, frameDt * 60)
    const fall = activePlaying.value
      ? 1 - Math.pow(1 - fallBase, frameDt * 60)
      : Math.min(1, frameDt * 12)
    barLevels[i] += (target - barLevels[i]) * (target > barLevels[i] ? rise : fall)
    const level = barLevels[i]
    const x1 = xOf(low)
    const x2 = xOf(high)
    const barWidth = Math.max(1, x2 - x1 - 1)
    barXs[i] = x1
    barWidths[i] = barWidth
    const barHeight = Math.max(0, level * plotHeight)
    // 峰值线下落约 0.45/秒：比原来快 3 倍，不会一条线挂在顶上好几秒
    peakHolds[i] = Math.max(level, peakHolds[i] - 0.45 * frameDt)
    if (barHeight >= 0.5) ctx.fillRect(x1, padTop + plotHeight - barHeight, barWidth, barHeight)
  }
  // 峰值线统一换一次颜色再画，减少每根柱子来回切换 fillStyle
  ctx.fillStyle = '#22d3ee'
  for (let i = 0; i < bandCount; i++) {
    if (peakHolds[i] < 0.002) continue
    const peakY = padTop + plotHeight - peakHolds[i] * plotHeight
    ctx.fillRect(barXs[i], peakY, barWidths[i], 1.5)
  }
}

function readChannelLevel(channel, data) {
  if (!channel || !data) return 0
  channel.getByteTimeDomainData(data)
  let sum = 0
  let peak = 0
  for (let i = 0; i < data.length; i++) {
    const value = (data[i] - 128) / 128
    const abs = Math.abs(value)
    if (abs > peak) peak = abs
    sum += value * value
  }
  const rms = Math.sqrt(sum / data.length)
  // 绝对值标定：0dBFS 才到满格；峰值只比 RMS 多算 12dB，保留鼓点的起针感，
  // 普通副歌大约落在 0 VU 附近，+1/+2/+3 只留给真正的过载
  if (rms <= 1e-4 && peak <= 1e-4) return 0
  const rmsDb = 20 * Math.log10(Math.max(rms, 1e-4))
  const peakDb = 20 * Math.log10(Math.max(peak, 1e-4))
  const db = Math.max(rmsDb, peakDb - 12)
  return Math.min(1, Math.max(0, (db + 42) / 42))
}

/** 左右声道 VU 表：支持横条 / 方形 / 圆表三种款式。 */
function drawVu(ctx, width, height) {
  const t = performance.now() / 1000
  let left
  let right
  if (!activePlaying.value) {
    // 暂停时 VU 表归零，不摆动
    left = 0
    right = 0
  } else {
    // App 原生播放用宿主回推的双声道电平（App 2.0.7+，0~1）
    const nativeSpec = hostNative.value ? getNativeSpectrum() : null
    if (nativeSpec) {
      left = nativeSpec.left
      right = nativeSpec.right
    } else {
      // 只有网页播放有本地音频，直接读主分析器的左右声道（同样只读已建好的）
      const bundle = getAnalyserBundleIfReady()
      if (bundle) {
        left = readChannelLevel(bundle.leftAnalyser, bundle.leftTimeData)
        right = readChannelLevel(bundle.rightAnalyser, bundle.rightTimeData)
      } else {
        left = 0
        right = 0
      }
    }
    // 网页播放取不到电平说明正在加载或静音，直接交给弹簧回落，不做假动作
  }
  // 真表的物理感：二阶弹簧，指针有惯性、会轻微过冲，起针快回落也不拖泥带水
  const dt = Math.min(0.05, vuAt ? t - vuAt : 0.016)
  vuAt = t
  const spring = (pos, vel, target) => {
    const accel = (target - pos) * 260 - vel * 22
    let nextVel = vel + accel * dt
    let nextPos = pos + nextVel * dt
    if (nextPos <= 0) {
      return [0, 0]
    }
    if (nextPos >= 1) {
      return [1, 0]
    }
    return [nextPos, nextVel]
  }
  ;[vuLeft, vuVelLeft] = spring(vuLeft, vuVelLeft, left)
  ;[vuRight, vuVelRight] = spring(vuRight, vuVelRight, right)
  if (vuStyle.value === 'square') {
    drawVuSquares(ctx, width, height, vuLeft, vuRight)
    return
  }
  if (vuStyle.value === 'round') {
    drawVuRounds(ctx, width, height, vuLeft, vuRight)
    return
  }
  drawVuBars(ctx, width, height, vuLeft, vuRight)
}

/** 表下方的声道文字（左声道 / 右声道） */
function drawChannelLabel(ctx, cx, y, text, size) {
  ctx.save()
  ctx.font = `600 ${size}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
  ctx.fillText(text, cx, y)
  ctx.restore()
}

function drawVuBars(ctx, width, height, left, right) {
  // 手机上舞台更宽，表可以画大一些；电脑端保持原来的高度
  const compact = width < 420
  const meterWidth = width * (compact ? 0.46 : 0.42)
  const meterHeight = height * (compact ? 0.58 : 0.34)
  const gap = width * (compact ? 0.04 : 0.05)
  const top = height / 2 - meterHeight / 2
  const leftX = width / 2 - meterWidth - gap / 2
  const rightX = width / 2 + gap / 2
  drawVuMeter(ctx, leftX, top, meterWidth, meterHeight, left)
  drawVuMeter(ctx, rightX, top, meterWidth, meterHeight, right)
  const size = Math.max(9, Math.min(13, width * 0.03))
  const labelY = Math.min(height - 4, top + meterHeight + size + 4)
  drawChannelLabel(ctx, leftX + meterWidth / 2, labelY, '左声道', size)
  drawChannelLabel(ctx, rightX + meterWidth / 2, labelY, '右声道', size)
}

function drawVuSquares(ctx, width, height, left, right) {
  const compact = width < 420
  const size = Math.min(width * (compact ? 0.45 : 0.44), height * (compact ? 0.8 : 0.56))
  const gap = width * 0.04
  const top = height / 2 - size / 2
  const leftX = width / 2 - size - gap / 2
  const rightX = width / 2 + gap / 2
  drawSquareMeter(ctx, leftX, top, size, left)
  drawSquareMeter(ctx, rightX, top, size, right)
  const fontSize = Math.max(9, Math.min(12, size * 0.1))
  const labelY = Math.min(height - 3, top + size + fontSize + 3)
  drawChannelLabel(ctx, leftX + size / 2, labelY, '左声道', fontSize)
  drawChannelLabel(ctx, rightX + size / 2, labelY, '右声道', fontSize)
}

function drawVuRounds(ctx, width, height, left, right) {
  const compact = width < 420
  const size = Math.min(width * (compact ? 0.43 : 0.42), height * (compact ? 0.8 : 0.54))
  const gap = width * 0.05
  const top = height / 2 - size / 2
  const leftX = width / 2 - size - gap / 2
  const rightX = width / 2 + gap / 2
  drawRoundMeter(ctx, leftX, top, size, left)
  drawRoundMeter(ctx, rightX, top, size, right)
  const fontSize = Math.max(9, Math.min(12, size * 0.1))
  const labelY = Math.min(height - 3, top + size + fontSize + 3)
  drawChannelLabel(ctx, leftX + size / 2, labelY, '左声道', fontSize)
  drawChannelLabel(ctx, rightX + size / 2, labelY, '右声道', fontSize)
}

/** 复用的老式表盘刻度：弧线、红色过载区、数字与指针。 */
function drawAnalogScale(ctx, cx, cy, radius, level, options = {}) {
  const {
    startAngle = Math.PI * 1.16,
    endAngle = Math.PI * 1.84,
    fontSize = Math.max(6, radius * 0.12),
    showPercent = true,
    showVu = false,
    vuY = 0.5,
  } = options
  const ticks = [-20, -10, -7, -5, -3, -2, -1, 0, 1, 2, 3]
  const overIndex = ticks.indexOf(1)

  ctx.strokeStyle = 'rgba(45, 28, 6, 0.85)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(cx, cy, radius, startAngle, endAngle)
  ctx.stroke()
  const overStart = startAngle + (endAngle - startAngle) * (overIndex / (ticks.length - 1))
  ctx.strokeStyle = '#c0261f'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx, cy, radius, overStart, endAngle)
  ctx.stroke()

  const labelSize = Math.max(5.5, fontSize * 0.72)
  ctx.font = `${labelSize}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ticks.forEach((tick, index) => {
    const ratio = index / (ticks.length - 1)
    const angle = startAngle + (endAngle - startAngle) * ratio
    const major = index === 0 || index === 3 || index === 7 || index === 10
    const inner = radius - (major ? 8 : 4)
    ctx.strokeStyle = tick > 0 ? '#c0261f' : 'rgba(45, 28, 6, 0.9)'
    ctx.lineWidth = major ? 1.5 : 1
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner)
    ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius)
    ctx.stroke()
    ctx.fillStyle = tick > 0 ? '#b5241d' : '#3a2607'
    ctx.fillText(
      String(tick),
      cx + Math.cos(angle) * (radius + labelSize * 1.15),
      cy + Math.sin(angle) * (radius + labelSize * 1.15) + labelSize * 0.36,
    )
  })

  if (showPercent) {
    ctx.font = `${labelSize * 0.8}px system-ui, sans-serif`
    ctx.fillStyle = 'rgba(55, 35, 8, 0.72)'
    ;[20, 40, 60, 80, 100].forEach((percent, index) => {
      const ratio = (index + 1) / 6
      const angle = startAngle + (endAngle - startAngle) * ratio
      ctx.fillText(
        String(percent),
        cx + Math.cos(angle) * (radius - labelSize * 1.8),
        cy + Math.sin(angle) * (radius - labelSize * 1.8) + labelSize * 0.3,
      )
    })
  }
  if (showVu) {
    ctx.fillStyle = 'rgba(60, 40, 10, 0.85)'
    ctx.font = `bold ${Math.max(8, radius * 0.2)}px system-ui, sans-serif`
    ctx.fillText('VU', cx, cy - radius * vuY)
  }

  const needleAngle = startAngle + (endAngle - startAngle) * Math.min(1, level)
  ctx.strokeStyle = '#241505'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.lineTo(cx + Math.cos(needleAngle) * (radius - 4), cy + Math.sin(needleAngle) * (radius - 4))
  ctx.stroke()
  ctx.fillStyle = '#2b1a06'
  ctx.beginPath()
  ctx.arc(cx, cy, Math.max(2.5, radius * 0.06), 0, Math.PI * 2)
  ctx.fill()
}

/** 方形复古表：黑色外壳 + 米黄表盘。 */
function drawSquareMeter(ctx, x, y, size, level) {
  roundRectPath(ctx, x, y, size, size, size * 0.1)
  ctx.fillStyle = '#1b1b1b'
  ctx.fill()
  const inset = size * 0.08
  const faceX = x + inset
  const faceY = y + inset * 0.85
  const faceWidth = size - inset * 2
  const faceHeight = size - inset * 2.1
  const background = ctx.createLinearGradient(0, faceY, 0, faceY + faceHeight)
  background.addColorStop(0, '#f3d9a0')
  background.addColorStop(1, '#e3b45a')
  roundRectPath(ctx, faceX, faceY, faceWidth, faceHeight, size * 0.05)
  ctx.fillStyle = background
  ctx.fill()
  const cx = faceX + faceWidth / 2
  const cy = faceY + faceHeight * 0.98
  const radius = Math.min(faceWidth * 0.36, faceHeight * 0.62)
  drawAnalogScale(ctx, cx, cy, radius, level, {
    fontSize: Math.max(5.5, size * 0.048),
    showPercent: false,
    showVu: true,
    vuY: 0.45,
  })
  // 底部螺丝装饰
  ctx.fillStyle = 'rgba(40, 40, 40, 0.9)'
  ctx.beginPath()
  ctx.arc(x + size / 2, y + size * 0.9, size * 0.035, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(160, 160, 160, 0.6)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x + size / 2 - size * 0.02, y + size * 0.9)
  ctx.lineTo(x + size / 2 + size * 0.02, y + size * 0.9)
  ctx.stroke()
}

/** 圆形复古表：深色外圈 + 琥珀表盘。 */
function drawRoundMeter(ctx, x, y, size, level) {
  const cx = x + size / 2
  const cy = y + size / 2
  const outer = size / 2
  ctx.fillStyle = '#141414'
  ctx.beginPath()
  ctx.arc(cx, cy, outer, 0, Math.PI * 2)
  ctx.fill()
  const face = outer * 0.86
  const background = ctx.createRadialGradient(cx, cy - face * 0.25, face * 0.1, cx, cy, face)
  background.addColorStop(0, '#ffe08a')
  background.addColorStop(0.7, '#f0b93f')
  background.addColorStop(1, '#d99a2b')
  ctx.fillStyle = background
  ctx.beginPath()
  ctx.arc(cx, cy, face, 0, Math.PI * 2)
  ctx.fill()
  const scaleCx = cx
  const scaleCy = cy + face * 0.35
  const radius = face * 0.62
  drawAnalogScale(ctx, scaleCx, scaleCy, radius, level, {
    startAngle: Math.PI * 1.02,
    endAngle: Math.PI * 1.98,
    fontSize: Math.max(5.5, size * 0.045),
    showPercent: false,
    showVu: true,
    vuY: 0.62,
  })
}

function roundRectPath(ctx, x, y, w, h, radius) {
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius)
    return
  }
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function drawVuMeter(ctx, x, y, width, height, level) {
  // 琥珀色背光表盘
  const background = ctx.createLinearGradient(0, y, 0, y + height)
  background.addColorStop(0, '#f7d98c')
  background.addColorStop(0.55, '#f1bd46')
  background.addColorStop(1, '#d99a2b')
  roundRectPath(ctx, x, y, width, height, Math.min(width, height) * 0.08)
  ctx.fillStyle = background
  ctx.fill()
  ctx.strokeStyle = 'rgba(70, 45, 10, 0.55)'
  ctx.lineWidth = 1.6
  ctx.stroke()

  const cx = x + width / 2
  const cy = y + height * 0.96
  const radius = Math.min(width * 0.4, height * 0.58)
  const start = Math.PI * 1.16
  const end = Math.PI * 1.84
  const ticks = [-20, -10, -7, -5, -3, -2, -1, 0, 1, 2, 3]
  const overIndex = ticks.indexOf(1)

  // 刻度弧
  ctx.strokeStyle = 'rgba(45, 28, 6, 0.85)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(cx, cy, radius, start, end)
  ctx.stroke()
  // 红色过载弧
  const overStart = start + (end - start) * (overIndex / (ticks.length - 1))
  ctx.strokeStyle = '#c0261f'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx, cy, radius, overStart, end)
  ctx.stroke()

  // 刻度线与数字
  const fontSize = Math.max(6.5, width * 0.052)
  ctx.font = `${fontSize}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ticks.forEach((tick, index) => {
    const ratio = index / (ticks.length - 1)
    const angle = start + (end - start) * ratio
    const major = index === 0 || index === 3 || index === 7 || index === 10
    const inner = radius - (major ? 8 : 4)
    ctx.strokeStyle = tick > 0 ? '#c0261f' : 'rgba(45, 28, 6, 0.9)'
    ctx.lineWidth = major ? 1.5 : 1
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner)
    ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius)
    ctx.stroke()
    ctx.fillStyle = tick > 0 ? '#b5241d' : '#3a2607'
    const labelX = cx + Math.cos(angle) * (radius + fontSize * 1.15)
    const labelY = cy + Math.sin(angle) * (radius + fontSize * 1.15) + fontSize * 0.36
    ctx.fillText(String(tick), labelX, labelY)
  })

  // 百分比小刻度（20/40/60/80/100）
  ctx.font = `${fontSize * 0.72}px system-ui, sans-serif`
  ctx.fillStyle = 'rgba(55, 35, 8, 0.72)'
  ;[20, 40, 60, 80, 100].forEach((percent, index) => {
    const ratio = (index + 1) / 6
    const angle = start + (end - start) * ratio
    const labelX = cx + Math.cos(angle) * (radius - fontSize * 1.6)
    const labelY = cy + Math.sin(angle) * (radius - fontSize * 1.6) + fontSize * 0.3
    ctx.fillText(String(percent), labelX, labelY)
  })

  // VU 字样
  ctx.fillStyle = 'rgba(60, 40, 10, 0.85)'
  ctx.font = `bold ${Math.max(9, width * 0.085)}px system-ui, sans-serif`
  ctx.fillText('VU', cx, cy - radius * 0.5)

  // 指针
  const needleAngle = start + (end - start) * Math.min(1, level)
  ctx.strokeStyle = '#241505'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.lineTo(cx + Math.cos(needleAngle) * (radius - 4), cy + Math.sin(needleAngle) * (radius - 4))
  ctx.stroke()
  ctx.fillStyle = '#2b1a06'
  ctx.beginPath()
  ctx.arc(cx, cy, Math.max(2.5, width * 0.018), 0, Math.PI * 2)
  ctx.fill()
}

/* ------------------------------------------------------------------ 工具 */
function toast(message) {
  toastText.value = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toastText.value = ''), 2000)
}

function hideImg(event) {
  event.target.style.display = 'none'
}

function fmt(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const value = Math.floor(seconds)
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`
}

function formatQuality(track) {
  if (!track) return ''
  const parts = []
  if (track.codec) parts.push(String(track.codec).toUpperCase())
  if (track.bit_depth) parts.push(`${track.bit_depth}bit`)
  if (track.sample_rate) parts.push(`${Math.round(track.sample_rate / 100) / 10}kHz`)
  return parts.join(' / ')
}

/** App 原生播放时确保频谱采集已开启；首次会请求麦克风权限（Android 必需）。 */
async function ensureNativeSpectrum() {
  if (await activateNativeSpectrum()) return true
  const granted = await requestMicrophoneAccess()
  if (!granted) {
    toast('需要允许麦克风权限才能显示频谱')
    return false
  }
  if (await activateNativeSpectrum()) return true
  toast('当前设备暂不支持实时频谱')
  return false
}

async function chooseEffect(value) {
  // 投送或 App 不支持原生频谱时，频谱与 VU 不可用，只保留黑胶与简约
  if (spectrumUnavailable.value && (value === 'bars' || value === 'vu')) return
  if (value === 'bars' || value === 'vu') {
    if (nativePlaying.value) {
      // App 原生播放没有本地音频，得靠宿主的实时频谱；未激活时先申请权限再开
      if (!nativeSpectrumActive.value && !(await ensureNativeSpectrum())) return
    }
    if (effect.value === value) {
      stylePanelOpen.value = !stylePanelOpen.value
      return
    }
    effect.value = value
    stylePanelOpen.value = true
    // 网页播放首次切到频谱/VU 时才建图：新建 AudioContext + createMediaElementSource
    // 都是同步重活，放在点击那一帧会明显「卡一下」。先让界面切过去，隔两帧再建图。
    if (!nativePlaying.value) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (effect.value !== 'bars' && effect.value !== 'vu') return
        warmUpAnalyser()
      }))
    }
    return
  }
  effect.value = value
  stylePanelOpen.value = false
}

function pickVuStyle(value) {
  vuStyle.value = value
  stylePanelOpen.value = false
}

function pickSpectrum(value) {
  spectrumMode.value = value
  // 段数变了，旧段位的电平不会再被更新，统一清零避免暂停后停不下来
  peakHolds.fill(0)
  barLevels.fill(0)
  stylePanelOpen.value = false
}

function openNowPlaying() {
  if (!current.value) return
  npOpen.value = true
  // 不在这里创建 Web Audio 图：createMediaElementSource 会把声音从直出切到 Web Audio，
  // 切换瞬间会断音一下（就是「进播放页咔一下」）。默认的唱片/封面效果用不到分析器，
  // 等用户真的切到频谱/VU 时再建。
  if (nativePlaying.value) return
}

/** 手机播放页精简：收起舞台、歌名、歌词和参数排，只留进度与上一首/播放/下一首。 */
function toggleNpCompact() {
  npCompact.value = !npCompact.value
  invalidateLyricMetrics()
  try {
    localStorage.setItem(NP_COMPACT_KEY, npCompact.value ? '1' : '0')
  } catch {
    /* 忽略 */
  }
}

/** 停止并清空当前播放内容，回到未播放状态。 */
function clearCurrent() {
  // 无条件通知后端切回网页并清空投送会话队列，避免退出/重进后旧歌被恢复
  client.post(props.api, '/cast/output', { target: 'web', clear: true }).catch(() => {})
  castOutput.value = 'web'
  castDevice.value = null
  resetCastState()
  npOpen.value = false
  queue.value = []
  currentIndex.value = -1
  lyricTime.value = 0
  stopAudio()
  clearPlaybackState()
  dismissMiniBar()
  hideFloatingLyrics()
  toast('已停止播放')
}

function loadSideCollapsed(key = 'mp_bar_extras_collapsed') {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

/** 手机竖屏的侧边参数面板收起/展开。 */
function toggleSidePlayer() {
  sideCollapsed.value = !sideCollapsed.value
  try {
    localStorage.setItem(SIDE_COLLAPSE_KEY, sideCollapsed.value ? '1' : '0')
  } catch {
    /* 忽略 */
  }
}

/** 手机侧边栏收起时，点封面先展开而不是直接进播放页。 */
function onPlayerLeftClick() {
  openNowPlaying()
}

function cyclePlayMode() {
  const order = ['list', 'single', 'shuffle']
  playMode.value = order[(order.indexOf(playMode.value) + 1) % order.length]
  try {
    localStorage.setItem('mp_play_mode', playMode.value)
  } catch {
    /* 忽略 */
  }
  if (castOutput.value === 'device') castControl('mode', playMode.value)
  toast(playModeTitle.value)
}

function toggleFxMenu() {
  fxMenuOpen.value = !fxMenuOpen.value
  if (fxMenuOpen.value) stylePanelOpen.value = false
}

function selectEffect(value) {
  fxMenuOpen.value = false
  chooseEffect(value)
}

function closeFloatingMenus() {
  fxMenuOpen.value = false
  trackMenuOpen.value = false
  barCastOpen.value = false
  qualityMenuOpen.value = false
  if (volOpen.value) closeVolumeNow()
  if (volOpenNp.value) closeVolumeNpNow()
}

async function toggleTrackMenu(track, event, origin = 'list') {
  if (!track) return
  if (trackMenuOpen.value && trackMenuTrack.value?.id === track.id) {
    trackMenuOpen.value = false
    return
  }
  trackMenuTrack.value = track
  trackMenuOrigin.value = origin
  trackMenuReady.value = false
  trackMenuOpen.value = true
  // 先渲染再量真实宽高：播放页菜单项少，不能按固定高度算位置
  await nextTick()
  const rect = event?.currentTarget?.getBoundingClientRect?.()
  const rootRect = rootRef.value?.getBoundingClientRect?.() || {
    left: 0,
    top: 0,
    width: window.innerWidth,
    height: window.innerHeight,
  }
  const menuRect = trackMenuRef.value?.getBoundingClientRect?.()
  const width = menuRect?.width || 190
  const height = menuRect?.height || 120
  const insetText = rootRef.value ? getComputedStyle(rootRef.value).getPropertyValue('--mp-bottom-inset') : '0'
  const bottomInset = Number.parseFloat(insetText || '0') || 0
  const viewportHeight = window.visualViewport?.height || window.innerHeight
  const visibleBottom = Math.min(rootRect.top + rootRect.height - bottomInset, viewportHeight) - rootRect.top - 8
  let x = rect ? rect.right - rootRect.left - width : rootRect.width - width - 16
  let y = rect ? rect.bottom - rootRect.top + 6 : 120
  // 下方空间不足时向上展开，避免被播放条 / MP 底部导航挡住
  if (rect && y + height > visibleBottom) {
    y = rect.top - rootRect.top - height - 6
  }
  x = Math.max(8, Math.min(rootRect.width - width - 8, x))
  y = Math.max(8, Math.min(Math.max(8, visibleBottom - height), y))
  trackMenuPos.value = { x, y }
  trackMenuReady.value = true
}

function addToNext() {
  const track = trackMenuTrack.value
  if (!track) return
  if (!queue.value.length) {
    addTrackToQueue(track, 'end')
    trackMenuOpen.value = false
    return
  }
  queue.value.splice(currentIndex.value + 1, 0, track)
  if (castOutput.value === 'device') submitCastQueue()
  toast('已添加到下一首播放')
  trackMenuOpen.value = false
}

/** 菜单里追加到播放列表末尾 */
function appendMenuTrack() {
  const track = trackMenuTrack.value
  if (!track) return
  addTrackToQueue(track, 'end')
  trackMenuOpen.value = false
}

function openTrackDetail() {
  trackDetailOpen.value = true
  trackMenuOpen.value = false
}

/* ------------------------------------------------------------------ 调音（均衡器） */
function applyEqNow() {
  applyEqualizerSettings({
    enabled: eqEnabled.value,
    bands: eqBands.value,
    gains: eqGains.value,
    preamp: eqPreamp.value,
    auto: eqAuto.value,
  })
}

async function loadEqState() {
  try {
    const data = await client.get(props.api, '/eq')
    eqPresets.value = Array.isArray(data.presets) ? data.presets : []
    eqActiveId.value = String(data.active_id || '')
    eqEnabled.value = !!data.enabled
    eqAuto.value = data.auto_preamp !== false
    const active = eqPresets.value.find((item) => item.id === eqActiveId.value)
    if (active) {
      eqName.value = active.name
      eqBands.value = normalizeBands(active.bands)
      eqGains.value = (active.gains || []).slice()
      eqPreamp.value = Number(active.preamp) || 0
    }
    applyEqNow()
  } catch {
    /* 读取失败时保持当前设置 */
  }
}

function openEqualizer() {
  trackMenuOpen.value = false
  if (castOutput.value === 'device') {
    toast('投送到设备时无法调音，请先切回网页播放')
    return
  }
  // App 原生播放链路插不进 Web Audio，调音在 App 里不可用
  if (nativePlaying.value) {
    toast('App 内为原生播放，暂不支持调音')
    return
  }
  eqOpen.value = true
  loadEqState()
}

function selectEqPreset(preset) {
  if (!preset) return
  eqActiveId.value = preset.id
  eqName.value = preset.name
  eqBands.value = normalizeBands(preset.bands)
  eqGains.value = (preset.gains || []).slice()
  eqPreamp.value = Number(preset.preamp) || 0
  applyEqNow()
}

function setEqBandCount(count) {
  eqBands.value = normalizeBands(count)
  eqGains.value = flatGains(eqBands.value)
  applyEqNow()
}

function onEqGain(index, raw) {
  const value = Math.max(-MAX_GAIN, Math.min(MAX_GAIN, Number(raw) || 0))
  const next = eqGains.value.slice()
  next[index] = Math.round(value * 10) / 10
  eqGains.value = next
  applyEqNow()
}

function resetEqGains() {
  eqGains.value = flatGains(eqBands.value)
  applyEqNow()
}

function toggleEqEnabled() {
  eqEnabled.value = !eqEnabled.value
  applyEqNow()
  saveEqState()
}

function toggleEqAuto() {
  eqAuto.value = !eqAuto.value
  applyEqNow()
  saveEqState()
}

function newEqId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

function collectEqPreset(id, name) {
  return {
    id,
    name: (name || '').trim() || '未命名预设',
    bands: eqBands.value,
    gains: eqGains.value.slice(),
    preamp: eqPreamp.value,
  }
}

async function saveEqState() {
  eqBusy.value = true
  try {
    const data = await client.post(props.api, '/eq', {
      presets: eqPresets.value,
      active_id: eqActiveId.value,
      enabled: eqEnabled.value,
      auto_preamp: eqAuto.value,
    })
    eqPresets.value = Array.isArray(data.presets) ? data.presets : eqPresets.value
    eqActiveId.value = String(data.active_id || '')
    toast('调音设置已保存')
  } catch (error) {
    toast(error.message || '保存失败')
  } finally {
    eqBusy.value = false
  }
}

async function saveEqPreset() {
  const id = eqActiveId.value || newEqId()
  const preset = collectEqPreset(id, eqName.value)
  const exists = eqPresets.value.some((item) => item.id === id)
  eqPresets.value = exists
    ? eqPresets.value.map((item) => (item.id === id ? preset : item))
    : [...eqPresets.value, preset]
  eqActiveId.value = id
  eqName.value = preset.name
  await saveEqState()
}

async function saveEqAsNew() {
  const preset = collectEqPreset(newEqId(), `${eqName.value.trim() || '我的调音'} 副本`)
  eqPresets.value = [...eqPresets.value, preset]
  eqActiveId.value = preset.id
  eqName.value = preset.name
  await saveEqState()
}

async function deleteEqPreset() {
  if (!eqActiveId.value) return
  eqPresets.value = eqPresets.value.filter((item) => item.id !== eqActiveId.value)
  eqActiveId.value = ''
  eqName.value = ''
  await saveEqState()
}

/* ------------------------------------------------------------------ 手动插入 */
function openInsert() {
  insertOpen.value = true
  insertQuery.value = ''
  insertResults.value = []
}

async function searchInsert() {
  const keyword = insertQuery.value.trim()
  if (!keyword) {
    insertResults.value = []
    return
  }
  insertLoading.value = true
  try {
    const data = await client.get(props.api, '/search', { q: keyword, limit: 40 })
    insertResults.value = data.items || []
  } catch (error) {
    insertResults.value = []
    toast(error.message || '搜索失败')
  } finally {
    insertLoading.value = false
  }
}

function insertTrack(track) {
  if (!track?.id) return
  if (!queue.value.length) {
    queue.value = [track]
    currentIndex.value = 0
    playCurrent()
  } else {
    queue.value.push(track)
    if (castOutput.value === 'device') submitCastQueue()
    toast(`已添加到播放列表（第 ${queue.value.length} 首）`)
  }
  insertOpen.value = false
}

/** 最小化：收起插件弹窗，把播放控制留在右下角悬浮条。 */
/** 最小化到 App 悬浮胶囊（2.0.6+）：WebView 保留、原生音频不停。 */
function capsulePayload() {
  const track = current.value
  const playingNow = activePlaying.value
  return {
    pluginName: '音乐',
    title: track ? (track.title_zh || track.title || '音乐') : '音乐',
    // 副标题必须和 audio.setNowPlaying 里的 artist 一致：App 在每次 nowPlaying 更新时
    // 会把胶囊副标题同步成 artist，如果我们这里写「artist · album」，两边会来回覆盖，
    // 胶囊宽度就会忽长忽短（每次切歌词/暂停播放都跳一下）。
    subtitle: track ? (track.artist || track.album || '') : '',
    statusText: playingNow ? '正在播放' : '已暂停',
    // 胶囊优先显示歌曲封面；不给 iconUrl 时宿主只能一直用插件图标
    iconUrl: nativeArtworkUrl(track?.cover_url) || '',
    isPlaying: playingNow,
    mode: 'mini',
    keepOutsideApp: false,
    // 胶囊紧凑态如果支持长行（App 侧渲染），这三个会直接显示成上/暂停/下
    actions: [
      { id: 'prev', label: '上一首', icon: 'previous' },
      { id: 'toggle', label: playingNow ? '暂停' : '播放', icon: playingNow ? 'pause' : 'play' },
      { id: 'next', label: '下一首', icon: 'next' },
    ],
  }
}

function minimizeToCapsule() {
  const sdkShell = props.hostSdk?.shell
  if (typeof sdkShell?.minimize !== 'function') {
    goDashboard()
    return
  }
  try {
    const result = sdkShell.minimize(capsulePayload())
    if (result && typeof result.catch === 'function') result.catch(() => goDashboard())
  } catch {
    goDashboard()
  }
}

function minimizePlayer() {
  // App 容器里优先最小化成胶囊，播放继续；老版本再退回关闭插件
  if (isNativeHost()) {
    minimizeToCapsule()
    return
  }
  showMiniBar(props.api, props.pluginId)
  emit('close')
}

let exiting = false
// 原生容器的宿主事件取消订阅（组件卸载时统一清理）
const hostOffList = []

/** 暂停播放（投送中同时暂停投送）。 */
function pausePlayback() {
  if (castOutput.value === 'device') castControl('pause')
  else pauseWithFade()
}

/** 关闭插件页：优先用 App 2.0.6+ 的正式 API，老容器再回落到原始消息。 */
function closeHostPlugin() {
  const sdk = props.hostSdk
  try {
    if (typeof sdk?.shell?.close === 'function') {
      sdk.shell.close()
      return
    }
    if (typeof sdk?.navigation?.close === 'function') {
      sdk.navigation.close()
      return
    }
  } catch {
    /* 回落到原始桥接 */
  }
  closePlugin()
}

/** 离开插件页，回到 MP 仪表盘。 */
function goDashboard() {
  // 原生 App 里没有 MP 的 hash 路由，交给容器关闭插件页
  if (isNativeHost()) {
    closeHostPlugin()
    return
  }
  location.hash = '#/dashboard'
}

/** 侧边栏最小化：还在播放才显示迷你条，已清空则直接回仪表盘。 */
function minimizePage() {
  // App 容器里最小化成胶囊，播放不中断
  if (isNativeHost()) {
    minimizeToCapsule()
    return
  }
  if (current.value && queue.value.length) showMiniBar(props.api, props.pluginId)
  else dismissMiniBar()
  goDashboard()
}

/** 退出：停止播放并清空队列，不留下迷你条与悬浮歌词。 */
function exitPlayer() {
  exiting = true
  // 彻底退出：停止音频、清空当前曲目与队列，下次进来是未播放状态
  clearCurrent()
  if (props.mode === 'dialog') emit('close')
  else goDashboard()
}

// 手机竖屏：页面保持满屏，只把底部播放栏抬到 MP 原生导航上方
const mobilePortraitMedia = window.matchMedia('(max-width: 760px) and (orientation: portrait)')
let fitTimer = null

/**
 * 弹窗模式下让宿主的弹窗内容铺满可视宽度。
 * Vuetify 普通弹窗会给 .v-overlay__content 设 width: calc(100% - 48px) + margin: 24px，
 * 手机上就会左右各留一条缝；插件的 max-width 覆盖不了 width，只能在这里补一次。
 * 只在窄屏（宿主本应全屏）时生效，宽屏 PC 的 76vw 布局不受影响。
 */
function fitHostDialogFrame() {
  if (isNativeHost() || props.mode === 'page') return
  const narrow = window.innerWidth < 960
  let node = rootRef.value?.parentElement
  while (node && !node.classList?.contains('v-overlay__content')) node = node.parentElement
  if (!node) return
  if (narrow) {
    node.style.width = '100%'
    node.style.maxWidth = '100%'
    node.style.maxHeight = '100%'
    node.style.margin = '0'
  } else {
    // 宽屏交还给宿主的 max-width 布局（我们通过 layout 事件下发 76vw/92vw）
    node.style.width = ''
    node.style.maxHeight = ''
    node.style.margin = ''
  }
}

function fitHostViewport() {
  if (!rootRef.value) return
  fitHostDialogFrame()
  // 原生容器：高度由宿主决定，只把安全区底边让出来（没有 MP 的底部导航）
  if (isNativeHost()) {
    rootRef.value.style.height = ''
    const style = getComputedStyle(document.documentElement)
    const safeBottom = Number.parseFloat(style.getPropertyValue('--mp-safe-bottom')) || 0
    rootRef.value.style.setProperty('--mp-bottom-inset', `${Math.max(0, safeBottom)}px`)
    return
  }
  if (!mobilePortraitMedia.matches) {
    rootRef.value.style.height = ''
    rootRef.value.style.removeProperty('--mp-bottom-inset')
    return
  }
  const rect = rootRef.value.getBoundingClientRect()
  // 用 visualViewport 取真正可见的底部，兼容移动端地址栏/缩放，避免底部被浏览器 UI 盖住
  const vv = window.visualViewport
  const viewBottom = vv ? vv.offsetTop + vv.height : window.innerHeight
  // 页面与弹窗都按「容器顶部 → 可见底部」定高，保证播放条整条可见
  const targetHeight = Math.max(320, Math.round(viewBottom - rect.top))
  rootRef.value.style.height = `${targetHeight}px`
  if (props.mode !== 'page') {
    rootRef.value.style.removeProperty('--mp-bottom-inset')
    return
  }
  const nav = document.querySelector('.footer-nav-container')
  if (!nav) {
    rootRef.value.style.removeProperty('--mp-bottom-inset')
    return
  }
  const navTop = nav.getBoundingClientRect().top
  // 主控条底边停在 MP 底部导航上沿再留 8px
  const inset = Math.max(0, viewBottom - navTop + 8)
  rootRef.value.style.setProperty('--mp-bottom-inset', `${Math.round(inset)}px`)
}

/* ------------------------------------------------------------------ 手机返回键 */
// 在历史记录里压入一个同地址的守护层：手机返回先被我们拦截，
// 依次关闭播放页/弹层/详情，最后才真正退出插件回到 MP。
let historyGuardActive = false

function pushHistoryGuard() {
  try {
    history.pushState({ ...(history.state || {}), mpMusicGuard: true }, '', location.href)
    historyGuardActive = true
  } catch {
    historyGuardActive = false
  }
}

function exitFromBack() {
  // 刚点过 ✕ 彻底退出：随后的路由返回不要再按“最小化”处理，避免又弹出迷你条
  if (exiting) {
    dismissMiniBar()
    hideFloatingLyrics()
    return
  }
  // 返回到底：保留播放，回到 MP 页面
  if (props.mode === 'dialog') minimizePlayer()
  else minimizePage()
}

/** 原生容器的返回键：先在插件内部逐级关闭，关不掉再交回宿主退出。 */
function handleHostBack() {
  if (handleInternalBack()) {
    reportBack(true)
    return
  }
  reportBack(false)
}

/** 内部逐级返回；返回 true 表示已在本插件内处理。 */
function handleInternalBack() {
  if (coverPickerOpen.value) { closeCoverPicker(); return true }
  if (previewOpen.value) { previewOpen.value = false; return true }
  if (playlistPickerOpen.value) { closePlaylistPicker(); return true }
  if (qualityMenuOpen.value) { qualityMenuOpen.value = false; return true }
  if (neteaseLoginOpen.value) { closeNeteaseLogin(); return true }
  if (stylePanelOpen.value) { stylePanelOpen.value = false; return true }
  if (fxMenuOpen.value) { fxMenuOpen.value = false; return true }
  if (trackMenuOpen.value) { trackMenuOpen.value = false; return true }
  if (trackDetailOpen.value) { trackDetailOpen.value = false; return true }
  if (insertOpen.value) { insertOpen.value = false; return true }
  if (volOpen.value) { volOpen.value = false; return true }
  if (volOpenNp.value) { volOpenNp.value = false; return true }
  if (castInfoOpen.value) { castInfoOpen.value = false; return true }
  if (castPanelOpen.value) { castPanelOpen.value = false; return true }
  if (barCastOpen.value) { barCastOpen.value = false; return true }
  if (queueOpen.value) { queueOpen.value = false; return true }
  if (npOpen.value) { npOpen.value = false; return true }
  if (albumDetail.value) { closeAlbum(); return true }
  if (neteaseDetail.value) { closeNeteaseDetail(); return true }
  if (view.value === 'folders' && localMode.value === 'folders' && folder.value.parent) {
    loadFolder(folder.value.parent)
    return true
  }
  if (view.value === 'search') {
    view.value = 'albums'
    searchResults.value = []
    neteaseSearchResults.value = []
    neteaseAlbumResults.value = []
    folderResults.value = []
    loadAlbums()
    return true
  }
  if (view.value !== 'discover') {
    switchView('discover')
    return true
  }
  return false
}

/** 当前是否有可以被返回键消费的内部页面/弹层（不执行动作）。 */
function hasInternalLayer() {
  return (
    coverPickerOpen.value || previewOpen.value || playlistPickerOpen.value ||
    qualityMenuOpen.value || neteaseLoginOpen.value || stylePanelOpen.value ||
    fxMenuOpen.value || trackMenuOpen.value || trackDetailOpen.value ||
    insertOpen.value || volOpen.value || volOpenNp.value || castInfoOpen.value ||
    castPanelOpen.value || barCastOpen.value || queueOpen.value || npOpen.value ||
    !!albumDetail.value || !!neteaseDetail.value || view.value !== 'discover'
  )
}

/* ------------------------------------------------------------------ App 返回键 */
// 官方 shell 的 nav.back 只会关它自己的弹窗，然后看页面上有没有 .v-overlay--active：
// 有就派发一次 Escape 并回报 handled=true，没有就交回原生关闭插件。
// 所以我们用同名的隐形守卫层 + Escape 监听，让内部页面也能逐级返回；
// 等 App 作者提供正式的插件返回回调后，这里可以整段删掉。
let shellBackGuard = null
// App 2.0.6+ 提供 hostSdk.navigation.onBack，优先级高于 Escape 兼容层
let shellBackViaSdk = false

function syncShellBackGuard() {
  if (shellBackViaSdk) return
  const need = hasInternalLayer()
  if (!isNativeHost() || !isShellHost()) {
    if (shellBackGuard) {
      shellBackGuard.remove()
      shellBackGuard = null
    }
    return
  }
  if (need) {
    if (!shellBackGuard) {
      shellBackGuard = document.createElement('div')
      shellBackGuard.className = 'v-overlay--active mp-shell-back-guard'
      shellBackGuard.setAttribute('aria-hidden', 'true')
      shellBackGuard.style.cssText =
        'position:fixed;left:0;top:0;width:0;height:0;opacity:0;pointer-events:none;'
      document.body.appendChild(shellBackGuard)
    }
  } else if (shellBackGuard) {
    shellBackGuard.remove()
    shellBackGuard = null
  }
}

function onShellBackKey(event) {
  if (event.key !== 'Escape' || !shellBackGuard) return
  if (!handleInternalBack()) return
  event.preventDefault()
  event.stopImmediatePropagation()
  syncShellBackGuard()
}

/** App 里切后台再回来时，原生可能仍在播：主动补一次进度与按钮状态。 */
function onHostVisibility() {
  if (document.hidden) return
  if (!isNativeHost()) return
  syncNativeStatus()
    .then(() => syncLyricClockNow())
    .catch(() => syncLyricClockNow())
}

watchEffect(syncShellBackGuard)

function onPopState() {
  if (!historyGuardActive) return
  if (handleInternalBack()) {
    // 内部还有页面可回：补回守护层，保证继续留在插件里
    pushHistoryGuard()
    return
  }
  historyGuardActive = false
  window.removeEventListener('popstate', onPopState)
  exitFromBack()
}

onMounted(async () => {
  // 重新进入插件页：清掉上一次的“退出中”标记
  exiting = false
  // MoviePilot App 原生容器：初始化桥接，接管返回键与安全区
  installBridge()
  hostNative.value = isNativeHost()
  // 注入 App 原生音频能力；网页端 hostSdk 为空，自动回落到 <audio>
  initNativeAudio(props.hostSdk || null)
  // 状态栏红心按钮：点一下走插件自己的收藏逻辑（本地列表 / 网易云接口）
  setNativeLikeHandler(() => toggleLike())
  // 状态栏自定义按钮：只有一个播放模式按钮，点一下按 列表 → 单曲 → 随机 循环
  setNativeActionHandler((id) => {
    if (id === 'mode') {
      playMode.value = playMode.value === 'list'
        ? 'single'
        : playMode.value === 'single' ? 'shuffle' : 'list'
    } else if (id === 'loop') {
      playMode.value = playMode.value === 'single' ? 'list' : 'single'
    } else if (id === 'shuffle') {
      playMode.value = playMode.value === 'shuffle' ? 'list' : 'shuffle'
    }
    // 投送时播放模式要同步给设备，否则只有界面图标变了
    if (castOutput.value === 'device') castControl('mode', playMode.value)
  })
  // 悬浮歌词浮层：宿主实现了浮层 API 才开放，浮层上的按钮回推到播放内核
  lyricOverlaySupported.value = supportsLyricOverlay()
  hostOffList.push(onNativeLyricOverlayAction((evt) => {
    const id = String(evt?.actionId || evt?.action || evt?.data?.actionId || '')
    if (id === 'prev') prevAudio()
    else if (id === 'next') nextAudio()
    else if (id === 'toggle' || id === 'togglePlayPause') togglePlayback()
    else if (id === 'close') {
      lyricOverlayEnabled.value = false
      localStorage.setItem(LYRIC_OVERLAY_KEY, '0')
      syncLyricOverlay()
    }
  }))
  // 从后台/其他页面回来时，原生可能还在播：主动拉一次状态补回进度与按钮
  syncNativeStatus().catch(() => {})
  document.addEventListener('visibilitychange', onHostVisibility)
  if (isNativeHost()) {
    const shell = isShellHost()
    if (!shell) {
      // 独立 WebView：直接接原生的 nav.back
      hostOffList.push(onHostEvent('nav.back', handleHostBack))
    } else {
      const navSdk = props.hostSdk?.navigation
      if (typeof navSdk?.onBack === 'function') {
        // App 2.0.6+：正式返回委托，插件内部页面优先消费
        const off = navSdk.onBack(() => handleInternalBack())
        if (typeof off === 'function') hostOffList.push(off)
        shellBackViaSdk = true
      } else {
        // 旧壳：用隐形守卫层把 Escape 转给插件内部
        document.addEventListener('keydown', onShellBackKey, true)
        syncShellBackGuard()
      }
    }
    // 安全区变化（旋转、全屏切换）后重新计算底部留白
    hostOffList.push(onHostEvent('safeArea.update', () => fitHostViewport()))
    // 悬浮胶囊上的快捷按钮（2.0.6+）
    const sdkShell = props.hostSdk?.shell
    if (typeof sdkShell?.onCapsuleAction === 'function') {
      const off = sdkShell.onCapsuleAction((evt) => {
        const id = String(evt?.actionId || evt?.data?.actionId || '')
        if (id === 'toggle') togglePlayback()
        else if (id === 'prev') prevAudio()
        else if (id === 'next') nextAudio()
      })
      if (typeof off === 'function') hostOffList.push(off)
    }
    hostOffList.push(
      onHostEvent('plugin.unmount', () => {
        // 容器回收前把进度落盘，下次进来能接着播
        pauseWithFade()
        saveProgressNow()
      }),
    )
    // shell 挂载完成后会自己发 plugin.mounted，不要重复发
    if (!shell) notifyMounted({ pluginId: props.pluginId, mode: 'page' })
  }
  // 插件界面打开时先收起悬浮条，离开后再恢复
  suspendMiniBar()
  // 迷你条/悬浮歌词点封面、名称时直接打开播放页
  registerNpOpener(() => {
    if (current.value) npOpen.value = true
  })
  fitHostViewport()
  window.addEventListener('resize', fitHostViewport)
  window.addEventListener('resize', invalidateLyricMetrics)
  window.visualViewport?.addEventListener('resize', fitHostViewport)
  window.visualViewport?.addEventListener('scroll', fitHostViewport)
  fitTimer = setTimeout(fitHostViewport, 300)
  savedWebVolume = volume.value
  setToastHandler(toast)
  // 恢复/切歌时用来刷新过期的流地址
  setPluginApi(props.api)
  // 切到后台/回前台时同步屏幕常亮状态并落盘进度
  document.addEventListener('visibilitychange', onDocumentVisibility)
  window.addEventListener('pointermove', onVolumeMove)
  window.addEventListener('pointerup', stopVolumeDrag)
  await Promise.all([loadStats(), loadAlbums(), loadArtists(), loadLyricStyle(), loadCastState()])
  // 网易云账号状态单独拉取，不阻塞首屏
  loadNeteaseStatus().then(() => {
    // 正在播网易云歌曲、但本地还没有红心缓存（首次升级/换账号）时补拉一次，
    // 否则切屏回来爱心会先消失，等用户点开网易云页才恢复
    if (netease.value.logged_in && isNeteaseTrack(current.value) && !neteaseLikedIds.value.length) {
      client
        .get(props.api, '/netease/liked')
        .then((data) => {
          neteaseLikedIds.value = (data?.ids || []).map((id) => String(id))
        })
        .catch(() => {})
    }
  })
  // 调音预设也单独拉取，音频链建好后会自动套用
  loadEqState()
  if (current.value) loadLyrics(current.value)
  await loadPlaybackInfo()
  // 从迷你条点封面/名称进来的：直接打开播放页
  if (consumeNowPlayingRequest() && current.value) npOpen.value = true
  lastScanRunning = !!scanInfo.value?.running
  scanPollTimer = setInterval(pollScan, 2500)
  setCastRouter(routeCastControl)
  castPollTimer = setInterval(pollCastStatus, 4000)
  lyricTimer = setInterval(() => {
    lyricTick += 1
    if (castOutput.value === 'device') {
      // 用设备真实传输状态外推，不看会被本地音频暂停事件污染的 playing
      const extra = isCastPlaying() && !castHolding() ? (Date.now() - castProgressAt) / 1000 : 0
      const target = Math.min(duration.value || Number.MAX_SAFE_INTEGER, progress.value + extra)
      // 设备轮询位置偶尔会略滞后，避免歌词时间每 4 秒倒退造成来回跳行
      if (Date.now() - lyricSeekAt < 1500 || target >= lyricTime.value - 0.15) {
        lyricTime.value = target
      }
    } else if (nativePlaying.value) {
      // App 原生播放：进度由宿主事件更新
      lyricTime.value = progress.value || 0
    } else {
      lyricTime.value = getExistingAudio()?.currentTime || 0
    }
    // 进度条平滑：只有投送才需要按采样时间外推；网页播放不必每 100ms 触发一次重渲染
    if (castOutput.value === 'device') {
      castTick.value = Date.now()
      syncCastNowPlaying()
    }
    // 歌词高亮时钟：播放页展开时按 100ms 跟随；收起后降到 500ms，
    // 避免整棵组件（含歌词列表）每秒十次重渲染拖累频谱/VU
    const lyricsVisible = npOpen.value && lyricsOpen.value
    if (lyricsVisible || lyricTick % 5 === 0) {
      lyricClock.value = (lyricTime.value || 0) * 1000
    }
  }, 100)
  ensureFxObserver()
  draw()
  // 手机返回键：压一个同地址守卫，逐级关闭内部页面。
  // 原生 App 里返回由容器接管（nav.back），不能再压 history 守卫。
  if (!isNativeHost()) {
    pushHistoryGuard()
    window.addEventListener('popstate', onPopState)
  }
})

// 自动切歌（含仪表盘发起）时同步歌词与系统媒体通知
watch(
  () => current.value?.id,
  (id, previousId) => {
    if (!id || id === previousId || !current.value) return
    // 新歌从头开始：清掉上一首遗留的歌词时间，避免下一首歌词直接停在最后
    lyricTime.value = 0
    lyricClock.value = 0
    // 频谱改用绝对 dB 映射后没有每段自适应状态要重置；
    // 电平本身也不硬清零，交给原有的平滑自然过渡，避免切歌瞬间柱子/指针突然跳一下
    loadLyrics(current.value)
    updateMediaSession(current.value)
    loadPlaybackInfo()
  }
)

// 直出失败自动转码、切换网页/设备输出时，同步播放页的音质徽标
// 投送或 App 原生播放开始后频谱/VU 无从解码，自动退回黑胶，避免停在一条假曲线上
watch([castOutput, nativePlaying], () => {
  if (!spectrumUnavailable.value) return
  if (effect.value !== 'bars' && effect.value !== 'vu') return
  effect.value = 'vinyl'
  stylePanelOpen.value = false
})
watch([castOutput, fallbackTranscode], () => {
  loadPlaybackInfo()
})

// 打开播放页、切到频谱/VU、或暂停后恢复播放时重新启动动画循环
watch([npOpen, effect, activePlaying], () => {
  if (npOpen.value && (effect.value === 'bars' || effect.value === 'vu') && !rafId) {
    lastDrawAt = 0
    draw()
  }
})

// 最小化到胶囊后，切歌/暂停/播放/换封面同步更新胶囊上的歌名、按钮与封面
watch([activePlaying, () => current.value?.id, () => current.value?.cover_url], () => {
  const sdkShell = props.hostSdk?.shell
  if (typeof sdkShell?.updateCapsule !== 'function') return
  try {
    sdkShell.updateCapsule(capsulePayload())
  } catch {
    /* 没最小化时宿主会忽略 */
  }
})

onBeforeUnmount(() => {
  // App 返回键兼容层：移除 Escape 监听与隐形守卫层
  document.removeEventListener('keydown', onShellBackKey, true)
  document.removeEventListener('visibilitychange', onHostVisibility)
  setNativeLikeHandler(null)
  setNativeActionHandler(null)
  // 插件页关闭时收起浮层；最小化到胶囊时组件仍在，浮层继续显示
  hideNativeLyricOverlay()
  if (shellBackGuard) {
    shellBackGuard.remove()
    shellBackGuard = null
  }
  // 取消原生容器事件订阅
  while (hostOffList.length) {
    try {
      hostOffList.pop()()
    } catch {
      /* 忽略 */
    }
  }
  window.removeEventListener('popstate', onPopState)
  stopQrPolling()
  if (neteaseSmsTimer) clearInterval(neteaseSmsTimer)
  window.removeEventListener('pointermove', onVolumeMove)
  window.removeEventListener('pointerup', stopVolumeDrag)
  document.removeEventListener('visibilitychange', onDocumentVisibility)
  // 关闭插件页时释放屏幕常亮，避免宿主 Activity 一直保持亮屏
  setKeepScreenOn(false)
  window.removeEventListener('resize', fitHostViewport)
  window.removeEventListener('resize', invalidateLyricMetrics)
  window.visualViewport?.removeEventListener('resize', fitHostViewport)
  window.visualViewport?.removeEventListener('scroll', fitHostViewport)
  if (fitTimer) clearTimeout(fitTimer)
  if (castPollTimer) clearInterval(castPollTimer)
  clearCastHold()
  if (castVolumeTimer) clearTimeout(castVolumeTimer)
  if (lyricTimer) clearInterval(lyricTimer)
  if (lyricOffsetTimer) clearTimeout(lyricOffsetTimer)
  if (scanPollTimer) clearInterval(scanPollTimer)
  cancelAnimationFrame(rafId)
  if (fxResizeObserver) {
    fxResizeObserver.disconnect()
    fxResizeObserver = null
  }
  // 音频与 AudioContext 由 playback 单例持有，关闭弹窗不停止播放
  castRouterActive = false
  setToastHandler(null)
  registerNpOpener(null)
  // 关闭插件页时不再自动弹出迷你条：只有用户主动点过「最小化」才保留，
  // 从侧边栏进来后点 X 关闭就应该安静地回到 MP，不要再多出一个小播放条。
  // App 容器里迷你条和悬浮歌词都无法跨页存活，一律收起。
  if (isNativeHost()) {
    dismissMiniBar()
    hideFloatingLyrics()
  } else if (exiting || !current.value || !queue.value.length) {
    dismissMiniBar()
    if (exiting) hideFloatingLyrics()
  } else {
    resumeMiniBar()
  }
})
</script>

<template>
  <div ref="rootRef" class="mp-root" :class="[mode, { native: hostNative }]" @click="closeFloatingMenus">
    <!-- 弹窗标题栏 -->
    <div v-if="mode === 'dialog'" class="mp-dlgbar">
      <span class="mp-dlg-title">音乐库</span>
      <span class="mp-dlg-hint">插件页弹窗</span>
      <div class="mp-dlg-actions">
        <button class="mp-dlg-close" title="最小化到悬浮播放条" @click="minimizePlayer">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 13H5v-2h14v2z" /></svg>
        </button>
        <button class="mp-dlg-close" title="退出并暂停播放" @click="exitPlayer">✕</button>
      </div>
    </div>

    <div class="mp-shell">
      <aside class="mp-side">
        <div class="mp-brand">
          <div class="mp-logo">♪</div>
          <div class="mp-brand-text">
            <b>音乐</b>
            <i>MOVIEPILOT</i>
          </div>
        </div>
        <div class="mp-side-nav">
          <button
            v-for="item in navs"
            :key="item.key"
            class="mp-nav"
            :class="{ active: view === item.key, netease: item.key === 'netease' }"
            @click="switchView(item.key)"
          >
            <span class="mp-nav-dot" />
            <span class="mp-nav-text">{{ item.label }}</span>
          </button>
        </div>
        <div v-if="mode === 'page'" class="mp-page-actions mp-side-actions">
          <button class="mp-icon" title="最小化到悬浮播放条" @click="minimizePage">
            <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 13H5v-2h14v2z" /></svg>
          </button>
          <button class="mp-icon" title="退出并暂停播放" @click="exitPlayer">✕</button>
        </div>
        <div class="mp-side-foot">
          <i class="mp-status-dot" :class="{ off: !stats }" />
          <span>{{ statusText }}</span>
        </div>
      </aside>

      <main class="mp-main">
        <header v-if="view !== 'settings' && view !== 'artists'" class="mp-top">
          <label class="mp-search">
            <span class="mp-search-ico">⌕</span>
            <input v-model="searchText" placeholder="搜索歌曲、专辑、艺人" @keyup.enter="doSearch" />
          </label>
          <div v-if="scanText" class="mp-scan" :class="{ running: scanBusy }" :title="scanText">
            <i class="mp-scan-dot" />
            <span>{{ scanText }}</span>
          </div>
          <div v-if="mode === 'page'" class="mp-page-actions mp-top-actions">
            <button class="mp-icon" title="最小化到悬浮播放条" @click="minimizePage">
              <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 13H5v-2h14v2z" /></svg>
            </button>
            <button class="mp-icon" title="退出并暂停播放" @click="exitPlayer">✕</button>
          </div>
        </header>

        <div ref="contentRef" class="mp-content">
          <!-- 设置 -->
          <SettingsPanel v-if="view === 'settings'" :api="api" @saved="onSettingsSaved" @netease-login="switchNeteaseAccountFromSettings" />

          <!-- 专辑详情 -->
          <template v-else-if="albumDetail">
            <button class="mp-back" @click="closeAlbum">← 返回</button>
            <div class="mp-detail">
              <div class="mp-detail-cover">
                <img v-if="albumDetail.cover_url" :src="client.assetUrl(albumDetail.cover_url)" @error="hideImg" />
              </div>
              <div class="mp-detail-info">
                <h1>{{ albumDetail.title }}</h1>
                <p>{{ albumDetail.album_artist || '未知艺人' }} · {{ albumDetail.year || '—' }} · {{ albumDetail.tracks.length }} 首</p>
                <div class="mp-detail-actions">
                  <button class="mp-primary" @click="playAlbum(albumDetail)">▶ 播放全部</button>
                  <button class="mp-ghost" @click="addDetailToQueue(albumDetail)">＋ 添加到播放列表</button>
                </div>
              </div>
            </div>
            <div class="mp-tracks">
              <button
                v-for="(track, index) in albumDetail.tracks"
                :key="track.id"
                class="mp-track"
                :class="{ active: current?.id === track.id }"
                @click="playTrack(track, index)"
              >
                <span class="mp-track-no">{{ index + 1 }}</span>
                <span class="mp-track-cover">
                  <img v-if="track.cover_url" :src="coverSrc(track)" alt="" loading="lazy" @error="hideImg" />
                  <span v-else class="mp-track-cover-ph">♪</span>
                </span>
                <span class="mp-track-main">
                  <b>{{ displayTitle(track) }}</b>
                  <i>{{ track.artist || albumDetail.album_artist }}</i>
                </span>
                <span class="mp-track-quality">{{ track.quality }}</span>
                <span class="mp-track-time">{{ fmt(track.duration) }}</span>
                <span class="mp-track-actions">
                  <span class="mp-track-add" role="button" title="下一首播放" @click.stop="addTrackToQueue(track, 'next')">
                    <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
                  </span>
                  <span class="mp-track-add" role="button" title="更多" @click.stop="toggleTrackMenu(track, $event)">
                    <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" /></svg>
                  </span>
                </span>
              </button>
            </div>
          </template>

          <!-- 网易云歌单/专辑详情 -->
          <template v-else-if="neteaseDetail">
            <button class="mp-back" @click="closeNeteaseDetail">← 返回</button>
            <div class="mp-detail">
              <div class="mp-detail-cover">
                <img v-if="neteaseDetail.cover_url" :src="client.assetUrl(neteaseDetail.cover_url)" @error="hideImg" />
              </div>
              <div class="mp-detail-info">
                <h1><span class="mp-netease-tag">网易云</span>{{ neteaseDetail.title }}</h1>
                <p>
                  <template v-if="neteaseDetail.artist">{{ neteaseDetail.artist }} · </template>
                  {{ neteaseDetail.track_count || neteaseDetail.tracks.length }} 首
                </p>
                <div class="mp-detail-actions">
                  <button class="mp-primary netease" :disabled="!neteaseDetail.tracks.length" @click="playNeteaseDetail">▶ 播放全部</button>
                  <button class="mp-ghost" :disabled="!neteaseDetail.tracks.length" @click="addDetailToQueue(neteaseDetail)">＋ 添加到播放列表</button>
                </div>
              </div>
            </div>
            <div v-if="neteaseDetail.loading" class="mp-loading">加载中…</div>
            <div v-else class="mp-tracks">
              <div
                v-for="(track, index) in neteaseDetail.tracks"
                :key="track.id"
                class="mp-track clickable net"
                :class="{ active: current?.id === track.id, unavailable: track.unavailable }"
                @click="playNeteaseList(neteaseDetail.tracks, index)"
              >
                <span class="mp-track-no">{{ index + 1 }}</span>
                <span class="mp-track-cover">
                  <img v-if="track.cover_url" :src="coverSrc(track)" alt="" loading="lazy" @error="hideImg" />
                  <span v-else class="mp-track-cover-ph">♪</span>
                </span>
                <span class="mp-track-main">
                  <b>{{ displayTitle(track) }}</b>
                  <i>{{ track.artist }}</i>
                </span>
                <span class="mp-track-quality netease">{{ track.quality }}</span>
                <span class="mp-track-time">{{ fmt(track.duration) }}</span>
                <span class="mp-track-actions">
                  <span class="mp-track-add" role="button" title="下一首播放" @click.stop="addTrackToQueue(track, 'next')">
                    <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
                  </span>
                  <span
                    class="mp-track-add"
                    :class="{ liked: neteaseLikedIds.includes(String(track.source_id)) }"
                    role="button"
                    title="网易云我喜欢"
                    @click.stop="toggleNeteaseLike(track)"
                  >
                    <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" /></svg>
                  </span>
                  <span class="mp-track-add" role="button" title="添加到歌单" @click.stop="openPlaylistPicker(track)">
                    <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h12v2H3V6zm0 5h12v2H3v-2zm0 5h8v2H3v-2zm16-6v8.2c-.3-.1-.6-.2-1-.2-1.7 0-3 1.3-3 3s1.3 3 3 3 3-1.3 3-3V8h3V6h-5v4z" /></svg>
                  </span>
                  <span class="mp-track-add" role="button" title="更多" @click.stop="toggleTrackMenu(track, $event)">
                    <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" /></svg>
                  </span>
                </span>
              </div>
            </div>
            <div v-if="!neteaseDetail.loading && !neteaseDetail.tracks.length" class="mp-empty">这个{{ neteaseDetail.kind === 'album' ? '专辑' : '歌单' }}还没有歌曲</div>
          </template>

          <!-- 搜索结果 -->
          <template v-else-if="view === 'search'">
            <div class="mp-section-head">
              <h2>搜索「{{ searchText }}」</h2>
              <span>
                {{ searchResults.length }} 首本地 · {{ neteaseSearchResults.length }} 首网易云
                · {{ folderResults.length }} 个文件夹 · {{ neteaseAlbumResults.length }} 张专辑
              </span>
            </div>

            <section v-if="searchResults.length" class="mp-group">
              <div class="mp-group-head"><i class="mp-dot local" />本地<span>{{ searchResults.length }}</span></div>
              <div class="mp-tracks">
                <button
                  v-for="(track, index) in searchResults"
                  :key="track.id"
                  class="mp-track"
                  :class="{ active: current?.id === track.id }"
                  @click="playTrack(track, index)"
                >
                  <span class="mp-track-no">{{ index + 1 }}</span>
                  <span class="mp-track-cover">
                    <img v-if="track.cover_url" :src="coverSrc(track)" alt="" loading="lazy" @error="hideImg" />
                    <span v-else class="mp-track-cover-ph">♪</span>
                  </span>
                  <span class="mp-track-main">
                    <b>{{ displayTitle(track) }}</b>
                    <i>{{ track.artist }} · {{ track.album }}</i>
                  </span>
                  <span class="mp-track-quality">{{ track.quality }}</span>
                  <span class="mp-track-time">{{ fmt(track.duration) }}</span>
                  <span class="mp-track-actions">
                    <span class="mp-track-add" role="button" title="下一首播放" @click.stop="addTrackToQueue(track, 'next')">
                      <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
                    </span>
                    <span class="mp-track-add" role="button" title="更多" @click.stop="toggleTrackMenu(track, $event)">
                      <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" /></svg>
                    </span>
                  </span>
                </button>
              </div>
            </section>

            <section v-if="folderResults.length" class="mp-group">
              <div class="mp-group-head"><i class="mp-dot local" />本地文件夹<span>{{ folderResults.length }}</span></div>
              <div class="mp-folder-dirs">
                <button v-for="item in folderResults" :key="item.path" class="mp-folder-item" @click="openFolderFromSearch(item.path)">
                  <span class="mp-folder-icon">📁</span>
                  <b>{{ item.name }}</b>
                  <span class="mp-folder-count">{{ item.count }} 首</span>
                </button>
              </div>
            </section>

            <section v-if="neteaseAlbumResults.length" class="mp-group">
              <div class="mp-group-head"><i class="mp-dot netease" />网易云专辑<span>{{ neteaseAlbumResults.length }}</span></div>
              <div class="mp-album-strip">
                <button v-for="album in neteaseAlbumResults" :key="album.id" class="mp-album-card" @click="openNeteaseAlbum(album)">
                  <div class="mp-album-cover">
                    <img v-if="album.cover_url" :src="album.cover_url" alt="" loading="lazy" @error="hideImg" />
                    <span v-else class="mp-track-cover-ph">♪</span>
                  </div>
                  <b>{{ album.title }}</b>
                  <i>{{ album.artist }} · {{ album.track_count }} 首</i>
                </button>
              </div>
            </section>

            <section v-if="neteaseSearchResults.length" class="mp-group">
              <div class="mp-group-head"><i class="mp-dot netease" />网易云<span>{{ neteaseSearchResults.length }}</span></div>
              <div class="mp-tracks">
                <div
                  v-for="(track, index) in neteaseSearchResults"
                  :key="track.id"
                  class="mp-track clickable net"
                  :class="{ active: current?.id === track.id, unavailable: track.unavailable }"
                  @click="playNeteaseList(neteaseSearchResults, index)"
                >
                  <span class="mp-track-no">{{ index + 1 }}</span>
                  <span class="mp-track-cover">
                    <img v-if="track.cover_url" :src="coverSrc(track)" alt="" loading="lazy" @error="hideImg" />
                    <span v-else class="mp-track-cover-ph">♪</span>
                  </span>
                  <span class="mp-track-main">
                    <b>{{ displayTitle(track) }}</b>
                    <i>{{ track.artist }} · {{ track.album }}</i>
                  </span>
                  <span class="mp-track-quality netease">{{ track.quality }}</span>
                  <span class="mp-track-time">{{ fmt(track.duration) }}</span>
                  <span class="mp-track-actions">
                    <span class="mp-track-add" role="button" title="下一首播放" @click.stop="addTrackToQueue(track, 'next')">
                      <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
                    </span>
                    <span
                      class="mp-track-add"
                      :class="{ liked: neteaseLikedIds.includes(String(track.source_id)) }"
                      role="button"
                      title="网易云我喜欢"
                      @click.stop="toggleNeteaseLike(track)"
                    >
                      <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" /></svg>
                    </span>
                    <span class="mp-track-add" role="button" title="添加到歌单" @click.stop="openPlaylistPicker(track)">
                      <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h12v2H3V6zm0 5h12v2H3v-2zm0 5h8v2H3v-2zm16-6v8.2c-.3-.1-.6-.2-1-.2-1.7 0-3 1.3-3 3s1.3 3 3 3 3-1.3 3-3V8h3V6h-5v4z" /></svg>
                    </span>
                    <span class="mp-track-add" role="button" title="更多" @click.stop="toggleTrackMenu(track, $event)">
                      <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" /></svg>
                    </span>
                  </span>
                </div>
              </div>
            </section>

            <div v-if="!searchResults.length && !folderResults.length && !neteaseSearchResults.length && !neteaseAlbumResults.length && !loading" class="mp-empty">
              没有找到匹配的内容
            </div>
          </template>

          <!-- 本地 -->
          <template v-else-if="view === 'folders'">
            <div class="mp-local-head">
              <div class="mp-local-title">
                <b>本地</b>
                <span>{{ stats?.stats?.tracks || 0 }} 首</span>
              </div>
              <div class="mp-local-modes">
                <button :class="{ on: localMode === 'flat' }" @click="setLocalMode('flat')">无文件夹</button>
                <button :class="{ on: localMode === 'folders' }" @click="setLocalMode('folders')">文件夹</button>
              </div>
            </div>

            <template v-if="localMode === 'folders'">
              <div class="mp-folder-head">
                <button v-if="folder.parent" class="mp-back" @click="loadFolder(folder.parent)">← 上级</button>
                <span class="mp-folder-path">{{ folder.path || '音乐目录' }}</span>
                <button v-if="folder.tracks.length" class="mp-primary" @click="playFolder">播放本目录</button>
              </div>
              <div v-if="folder.dirs.length" class="mp-folder-dirs">
                <button v-for="dir in folder.dirs" :key="dir.path" class="mp-folder-item" @click="loadFolder(dir.path)">
                  <span class="mp-folder-icon">📁</span>
                  <b>{{ dir.name }}</b>
                </button>
              </div>
              <div v-if="folder.tracks.length" class="mp-tracks">
                <button
                  v-for="(track, index) in folder.tracks"
                  :key="track.id"
                  class="mp-track"
                  :class="{ active: current?.id === track.id }"
                  @click="playTrack(track, index)"
                >
                  <span class="mp-track-no">{{ index + 1 }}</span>
                  <span class="mp-track-cover">
                    <img v-if="track.cover_url" :src="coverSrc(track)" alt="" loading="lazy" @error="hideImg" />
                    <span v-else class="mp-track-cover-ph">♪</span>
                  </span>
                  <span class="mp-track-main">
                    <b>{{ displayTitle(track) }}</b>
                  </span>
                  <span class="mp-track-quality">{{ track.quality }}</span>
                  <span class="mp-track-time">{{ fmt(track.duration) }}</span>
                  <span class="mp-track-actions">
                    <span class="mp-track-add" role="button" title="下一首播放" @click.stop="addTrackToQueue(track, 'next')">
                      <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
                    </span>
                    <span class="mp-track-add" role="button" title="更多" @click.stop="toggleTrackMenu(track, $event)">
                      <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" /></svg>
                    </span>
                  </span>
                </button>
              </div>
              <div v-if="folderLoading" class="mp-loading">加载中…</div>
              <div v-else-if="!folder.dirs.length && !folder.tracks.length" class="mp-empty">这个目录里没有音乐</div>
            </template>

            <template v-else-if="localMode === 'flat'">
              <div v-if="localTracks.length" class="mp-tracks">
                <button
                  v-for="(track, index) in localTracks"
                  :key="track.id"
                  class="mp-track"
                  :class="{ active: current?.id === track.id }"
                  @click="playTrack(track, index)"
                >
                  <span class="mp-track-no">{{ index + 1 }}</span>
                  <span class="mp-track-cover">
                    <img v-if="track.cover_url" :src="coverSrc(track)" alt="" loading="lazy" @error="hideImg" />
                    <span v-else class="mp-track-cover-ph">♪</span>
                  </span>
                  <span class="mp-track-main">
                    <b>{{ displayTitle(track) }}</b>
                  </span>
                  <span class="mp-track-quality">{{ track.quality }}</span>
                  <span class="mp-track-time">{{ fmt(track.duration) }}</span>
                  <span class="mp-track-actions">
                    <span class="mp-track-add" role="button" title="下一首播放" @click.stop="addTrackToQueue(track, 'next')">
                      <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
                    </span>
                    <span class="mp-track-add" role="button" title="更多" @click.stop="toggleTrackMenu(track, $event)">
                      <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" /></svg>
                    </span>
                  </span>
                </button>
              </div>
              <button
                v-if="localTracks.length < localTotal"
                class="mp-more"
                :disabled="localLoading"
                @click="loadMoreLocal"
              >
                {{ localLoading ? '加载中…' : '加载更多' }}
              </button>
              <div v-if="!localTracks.length && !localLoading" class="mp-empty">本地曲库为空</div>
            </template>

            <div v-else class="mp-empty">请选择上方显示方式</div>
          </template>

          <!-- 网易云 -->
          <template v-else-if="view === 'netease'">
            <template v-if="!neteaseLoggedIn || neteaseLoginOpen">
              <div class="mp-netease-login">
                <div class="mp-netease-login-head">
                  <h2>登录网易云音乐</h2>
                  <p>登录后可以在线听歌、同步「我喜欢」和歌单；不登录只能搜索试听。</p>
                </div>
                <div class="mp-login-tabs">
                  <button :class="{ on: neteaseLoginTab === 'qr' }" @click="neteaseLoginTab = 'qr'; startQrLogin()">扫码登录</button>
                  <button :class="{ on: neteaseLoginTab === 'sms' }" @click="neteaseLoginTab = 'sms'">短信登录</button>
                  <button :class="{ on: neteaseLoginTab === 'cookie' }" @click="neteaseLoginTab = 'cookie'">Cookie</button>
                </div>

                <div v-if="neteaseLoginTab === 'qr'" class="mp-login-qr">
                  <div class="mp-qr-box">
                    <img v-if="neteaseQr?.url" :src="qrImageUrl" alt="网易云登录二维码" />
                    <span v-else class="mp-qr-placeholder">{{ neteaseQrLoading ? '生成中…' : '暂无二维码' }}</span>
                  </div>
                  <p class="mp-qr-status">{{ neteaseQrStatus }}</p>
                  <button class="mp-ghost" @click="startQrLogin">刷新二维码</button>
                </div>

                <div v-else-if="neteaseLoginTab === 'sms'" class="mp-login-sms">
                  <input v-model="neteaseSms.phone" type="tel" placeholder="手机号" inputmode="numeric" />
                  <div class="mp-sms-row">
                    <input v-model="neteaseSms.captcha" type="text" placeholder="验证码" inputmode="numeric" />
                    <button class="mp-ghost" :disabled="neteaseSms.sending || neteaseSms.countdown > 0" @click="sendSmsCode">
                      {{ neteaseSms.countdown > 0 ? `${neteaseSms.countdown}s` : '发送验证码' }}
                    </button>
                  </div>
                  <button class="mp-primary netease" :disabled="neteaseSms.verifying" @click="verifySmsCode">
                    {{ neteaseSms.verifying ? '登录中…' : '登录' }}
                  </button>
                </div>

                <div v-else class="mp-login-sms">
                  <p class="mp-qr-status">扫码或短信被风控拦截时，可以电脑登录 music.163.com 后复制 Cookie 粘贴到这里。</p>
                  <textarea
                    v-model="neteaseCookieLogin.cookie"
                    class="mp-cookie-input"
                    rows="4"
                    placeholder="MUSIC_U=xxxx; __csrf=yyyy"
                  />
                  <button class="mp-primary netease" :disabled="neteaseCookieLogin.busy" @click="loginByCookie">
                    {{ neteaseCookieLogin.busy ? '登录中…' : '用 Cookie 登录' }}
                  </button>
                </div>
                <button v-if="neteaseLoggedIn" class="mp-ghost" @click="closeNeteaseLogin">返回网易云</button>
              </div>
            </template>

            <template v-else>
              <div class="mp-netease-head">
                <div class="mp-netease-user">
                  <img v-if="netease.profile?.avatarUrl" :src="netease.profile.avatarUrl" alt="" @error="hideImg" />
                  <span v-else class="mp-avatar-letter">{{ (netease.profile?.nickname || '网').slice(0, 1) }}</span>
                  <div>
                    <b>{{ netease.profile?.nickname || '网易云用户' }}</b>
                    <i>已登录 · 音质 {{ neteaseQualityLabel }}</i>
                  </div>
                </div>
                <div class="mp-netease-actions">
                  <button class="mp-ghost" @click="openNeteaseLogin">切换账号</button>
                  <button class="mp-ghost" @click="neteaseLogout">退出</button>
                </div>
              </div>

              <div v-if="neteaseLoading" class="mp-loading">加载中…</div>

              <template v-else>
                <section class="mp-group">
                  <div class="mp-group-head"><i class="mp-dot netease" />推荐</div>
                  <button class="mp-daily-card" @click="openNeteaseDailyDetail">
                    <div class="mp-daily-covers">
                      <img
                        v-for="track in neteaseDaily.slice(0, 3)"
                        :key="track.id"
                        :src="coverSrc(track)"
                        alt=""
                        loading="lazy"
                        @error="hideImg"
                      />
                      <span v-if="!neteaseDaily.length" class="mp-track-cover-ph">♪</span>
                    </div>
                    <div class="mp-daily-info">
                      <b>每日推荐</b>
                      <i>{{ neteaseDaily.length ? `${neteaseDaily.length} 首 · 按你的口味每日更新` : '暂无推荐，登录后自动生成' }}</i>
                    </div>
                    <span class="mp-daily-play" role="button" title="播放每日推荐" @click.stop="playNeteaseList(neteaseDaily, 0)">▶</span>
                  </button>
                </section>

                <section class="mp-group">
                  <div class="mp-group-head"><i class="mp-dot netease" />我的歌单<span>{{ neteasePlaylists.length }}</span></div>
                  <div class="mp-playlist-grid">
                    <button v-for="item in neteasePlaylists" :key="item.id" class="mp-playlist-card" @click="openNeteasePlaylist(item)">
                      <div class="mp-playlist-cover">
                        <img v-if="item.cover_url" :src="item.cover_url" alt="" loading="lazy" @error="hideImg" />
                        <span v-else class="mp-track-cover-ph">♪</span>
                      </div>
                      <b>{{ item.name }}</b>
                      <i>{{ item.track_count }} 首<template v-if="Number(item.special_type) === 5"> · 我喜欢</template></i>
                    </button>
                  </div>
                  <div v-if="!neteasePlaylists.length" class="mp-empty small">暂无歌单</div>
                </section>

                <section v-if="neteaseLikedTracks.length" class="mp-group">
                  <div class="mp-group-head">
                    <i class="mp-dot netease" />我喜欢<span>{{ neteaseLikedTracks.length }}</span>
                    <button class="mp-group-play" @click="playNeteaseList(neteaseLikedTracks, 0)">▶ 播放</button>
                  </div>
                  <div class="mp-tracks">
                    <div
                      v-for="(track, index) in neteaseLikedTracks"
                      :key="track.id"
                      class="mp-track clickable net"
                      :class="{ active: current?.id === track.id, unavailable: track.unavailable }"
                      @click="playNeteaseList(neteaseLikedTracks, index)"
                    >
                      <span class="mp-track-no">{{ index + 1 }}</span>
                      <span class="mp-track-cover">
                        <img v-if="track.cover_url" :src="coverSrc(track)" alt="" loading="lazy" @error="hideImg" />
                        <span v-else class="mp-track-cover-ph">♪</span>
                      </span>
                      <span class="mp-track-main">
                        <b>{{ displayTitle(track) }}</b>
                        <i>{{ track.artist }} · {{ track.album }}</i>
                      </span>
                      <span class="mp-track-quality netease">{{ track.quality }}</span>
                      <span class="mp-track-time">{{ fmt(track.duration) }}</span>
                      <span class="mp-track-actions">
                        <span class="mp-track-add" role="button" title="下一首播放" @click.stop="addTrackToQueue(track, 'next')">
                          <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
                        </span>
                        <span class="mp-track-add liked" role="button" title="取消网易云喜欢" @click.stop="toggleNeteaseLike(track)">
                          <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" /></svg>
                        </span>
                        <span class="mp-track-add" role="button" title="添加到歌单" @click.stop="openPlaylistPicker(track)">
                          <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h12v2H3V6zm0 5h12v2H3v-2zm0 5h8v2H3v-2zm16-6v8.2c-.3-.1-.6-.2-1-.2-1.7 0-3 1.3-3 3s1.3 3 3 3 3-1.3 3-3V8h3V6h-5v4z" /></svg>
                        </span>
                        <span class="mp-track-add" role="button" title="更多" @click.stop="toggleTrackMenu(track, $event)">
                          <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" /></svg>
                        </span>
                      </span>
                    </div>
                  </div>
                </section>

                <div v-if="!neteaseDaily.length && !neteasePlaylists.length && !neteaseLikedTracks.length" class="mp-empty">
                  暂时没有内容，可以先用顶部搜索找歌
                </div>
              </template>
            </template>
          </template>

          <!-- 收藏 -->
          <template v-else-if="view === 'liked'">
            <div class="mp-section-head">
              <h2>我的收藏</h2>
              <span>{{ likedTracks.length }} 首</span>
            </div>
            <div v-if="likedTracks.length" class="mp-tracks">
              <button
                v-for="(track, index) in likedTracks"
                :key="track.id"
                class="mp-track"
                :class="{ active: current?.id === track.id }"
                @click="playLiked(track, index)"
              >
                <span class="mp-track-no">{{ index + 1 }}</span>
                <span class="mp-track-cover">
                  <img v-if="track.cover_url" :src="coverSrc(track)" alt="" loading="lazy" @error="hideImg" />
                  <span v-else class="mp-track-cover-ph">♪</span>
                </span>
                <span class="mp-track-main">
                  <b>{{ displayTitle(track) }}</b>
                  <i>{{ track.artist }} · {{ track.album }}</i>
                </span>
                <span class="mp-track-quality">{{ track.quality }}</span>
                <span class="mp-track-time">{{ fmt(track.duration) }}</span>
                <span class="mp-track-actions">
                  <span class="mp-track-add" role="button" title="下一首播放" @click.stop="addTrackToQueue(track, 'next')">
                    <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
                  </span>
                  <span class="mp-track-add" role="button" title="更多" @click.stop="toggleTrackMenu(track, $event)">
                    <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" /></svg>
                  </span>
                </span>
              </button>
            </div>
            <div v-else-if="likedLoading" class="mp-loading">加载中…</div>
            <div v-else class="mp-empty">还没有收藏，点播放栏或播放页的爱心添加</div>
          </template>

          <!-- 艺人 -->
          <template v-else-if="view === 'artists'">
            <div class="mp-section-head">
              <h2>艺人</h2>
              <span>{{ artists.length }} 位</span>
            </div>
            <div class="mp-artists">
              <div v-for="artist in artists" :key="artist.artist_key" class="mp-artist" @click="playArtist(artist)">
                <div class="mp-avatar">
                  <img
                    v-if="artist.avatar_url || artist.cover_url"
                    :src="artistAvatarSrc(artist)"
                    alt=""
                    loading="lazy"
                    @error="onArtistAvatarError($event, artist)"
                  />
                  <span v-else class="mp-avatar-letter">{{ (artist.name || '?').slice(0, 1) }}</span>
                </div>
                <div class="mp-artist-name">{{ artist.name }}</div>
                <div class="mp-artist-sub">{{ artist.track_count || 0 }} 首 · {{ artist.album_count }} 张专辑</div>
              </div>
            </div>
            <div v-if="!artists.length && !loading" class="mp-empty">暂无艺人数据</div>
          </template>

          <!-- 发现 -->
          <template v-else>
            <section v-if="view === 'discover' && albums.length" class="mp-hero" :style="heroStyle" @click="openAlbum(albums[0])">
              <img class="mp-hero-cover" :src="coverSrc(albums[0])" alt="" @error="hideImg" />
              <div class="mp-hero-info">
                <span class="mp-tag">最近添加</span>
                <h1>{{ albums[0].title }}</h1>
                <p>{{ albums[0].album_artist || '未知艺人' }} · {{ albums[0].track_count }} 首 · {{ albums[0].year || '—' }}</p>
                <button class="mp-primary" @click.stop="playAlbum(albums[0])">▶ 立即播放</button>
              </div>
            </section>

            <div class="mp-section-head">
              <h2>{{ view === 'discover' ? '最近添加' : '全部专辑' }}</h2>
              <span>共 {{ total }} 张</span>
            </div>
            <div class="mp-grid">
              <article v-for="album in albums" :key="album.album_key" class="mp-card" @click="openAlbum(album)">
                <div class="mp-cover">
                  <img v-if="album.cover_url" :src="coverSrc(album)" alt="" loading="lazy" @error="hideImg" />
                  <span class="mp-badge">{{ album.year || '—' }}</span>
                  <button class="mp-card-play" @click.stop="playAlbum(album)">▶</button>
                </div>
                <div class="mp-card-title">{{ album.title }}</div>
                <div class="mp-card-sub">{{ album.album_artist || '未知艺人' }} · {{ album.track_count }} 首</div>
              </article>
            </div>
            <button v-if="hasMore" class="mp-more" @click="loadMore">加载更多</button>
            <div v-if="!albums.length && !loading" class="mp-empty">
              曲库为空：请在插件设置里添加本地音乐目录，然后点击「立即扫描」。
            </div>
          </template>

          <div v-if="loading" class="mp-loading">加载中…</div>
        </div>
      </main>
    </div>

    <!-- 播放条 -->
    <div class="mp-player" :class="{ 'side-collapsed': sideCollapsed }">
      <div class="mp-player-left" @click="onPlayerLeftClick">
        <div class="mp-mini-cover">
          <img v-if="current" :src="coverSrc(current)" alt="" @error="hideImg" />
        </div>
        <div class="mp-mini-meta">
          <b class="mp-mini-title"><span v-marquee class="mp-marquee">{{ current?.title || '未在播放' }}<span v-if="current?.title_zh" class="mp-title-zh"> · {{ current.title_zh }}</span></span></b>
          <i>{{ barSubtitle }}</i>
        </div>
        <button class="mp-icon mp-fav-left" :class="{ liked: isLiked }" title="我喜欢" @click.stop="toggleLike">
          <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" /></svg>
        </button>
      </div>

      <div class="mp-player-center">
        <div class="mp-controls">
          <button class="mp-icon" title="上一首" @click="prev">
            <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM19 5.5v13L9 12z" /></svg>
          </button>
          <button class="mp-play" :title="activePlaying ? '暂停' : '播放'" @click="togglePlay">
            <svg v-if="activePlaying" class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
            <svg v-else class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13L19 12z" /></svg>
          </button>
          <button class="mp-icon" title="下一首" :disabled="!canNext" @click="next">
            <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
          </button>
        </div>
        <div class="mp-bar-row">
          <div class="mp-progress">
            <span>{{ fmt(displayProgress) }}</span>
            <div class="mp-bar" @pointerdown.prevent="startSeek" @pointermove="moveSeek" @pointerup="endSeek" @pointercancel="cancelSeek">
              <div class="mp-bar-buffer" :style="{ width: bufferedPct + '%' }" />
              <div class="mp-bar-fill" :style="{ width: displayProgressPct + '%' }" />
              <i class="mp-bar-thumb" :style="{ left: displayProgressPct + '%' }" />
            </div>
            <span>{{ fmt(duration) }}</span>
          </div>
        </div>
      </div>

      <div class="mp-player-right">
        <button class="mp-icon" title="停止并清空播放" @click.stop="clearCurrent">
          <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z" /></svg>
        </button>
        <button class="mp-icon" :title="playModeTitle" @click.stop="cyclePlayMode">
          <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path :d="playModePath" /></svg>
        </button>
        <div class="mp-bar-cast">
          <button class="mp-icon" :class="{ 'cast-on': castOutput === 'device', on: barCastOpen }" title="播放输出" @click.stop="toggleBarCast">
            <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M1 18v3h3a3 3 0 0 0-3-3zm0-4v2a7 7 0 0 1 7 7h2a9 9 0 0 0-9-9zm0-4v2a11 11 0 0 1 11 11h2A13 13 0 0 0 1 10zm20-7H3a2 2 0 0 0-2 2v3h2V5h18v14h-7v2h7a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z" /></svg>
          </button>
          <div v-if="barCastOpen" class="mp-bar-cast-pop" @click.stop>
            <div class="mp-cast-panel-head">
              <b>播放输出</b>
              <button :disabled="castScanning" @click.stop="refreshCastDevices">{{ castScanning ? '搜索中…' : '刷新 ↻' }}</button>
            </div>
            <button class="mp-cast-item" :class="{ on: castOutput === 'web' }" @click="chooseWebOutput">
              <i class="mp-cast-radio" />
              <span>网页播放</span>
              <em v-if="castOutput === 'web'">当前</em>
            </button>
            <button
              v-for="item in castDevices"
              :key="item.udn || item.location"
              class="mp-cast-item"
              :class="{ on: castDevice?.udn === item.udn, offline: item.online === false }"
              @click="chooseCastDevice(item)"
            >
              <i class="mp-cast-radio" />
              <span>{{ item.name }}</span>
              <em>{{ item.online === false ? '离线' : item.model }}</em>
              <span class="mp-cast-info" role="button" title="设备支持的格式" @click.stop="openCastInfo(item)">i</span>
            </button>
            <div v-if="!castDevices.length" class="mp-cast-empty">
              {{ castScanning ? '正在搜索设备…' : '未发现 DLNA 设备，点刷新重试' }}
            </div>
          </div>
        </div>
        <div class="mp-volume" @wheel.prevent="onVolumeWheel">
          <button class="mp-icon" :class="{ muted: isMuted, on: volOpen }" :title="volumeTitle" @click.stop="onVolumeButtonClick('bar')">
            <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true">
              <path v-if="isMuted" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3 2.5-2.5 1.4 1.4L17.9 13l2.5 2.5-1.4 1.4L16.5 14l-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5z" />
              <path v-else-if="volume < 0.35" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z" />
              <path v-else d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2zM14.5 3.2v2.1a6.9 6.9 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
            </svg>
          </button>
          <div v-show="volOpen" class="mp-vol-pop" @click.stop>
            <button class="mp-vol-mute" :title="isMuted ? '取消静音' : '静音'" @click.stop="toggleMute">
              <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true">
                <path v-if="isMuted" d="M4 9v6h4l5 4V5L8 9H4z" />
                <path v-else d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z" />
              </svg>
            </button>
            <span class="mp-vol-pct">{{ Math.round(volumePct) }}%</span>
            <button class="mp-vol-step" @click.stop="nudgeVolume(0.05)">+</button>
            <div ref="volTrack" class="mp-vol-track" @pointerdown="startVolumeDrag">
              <div class="mp-vol-fill" :style="{ height: volumePct + '%' }" />
            </div>
            <button class="mp-vol-step" @click.stop="nudgeVolume(-0.05)">−</button>
          </div>
        </div>
        <button class="mp-icon mp-lyric-bar" :class="{ on: lyricsOpen }" title="歌词" @click.stop="lyricsOpen = true; openNowPlaying()">
          <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.8L5 20.6V17H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm2 4h12v1.8H6V9zm0 4h8v1.8H6V13z" /></svg>
        </button>
        <button class="mp-icon mp-queue-bar" :class="{ on: queueOpen }" title="播放列表" @click="queueOpen = !queueOpen">
          <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zm14-8v8.2c-.3-.1-.6-.2-1-.2-1.7 0-3 1.3-3 3s1.3 3 3 3 3-1.3 3-3V8h3V6h-5z" /></svg>
        </button>
        <button
          v-if="isNeteaseTrack(current)"
          class="mp-icon mp-quality-btn mp-quality-bar"
          :class="{ on: qualityBusy }"
          :disabled="qualityBusy"
          :title="`网易云音质：${neteaseQualityLabel}（点击选择）`"
          @click.stop="openQualityMenu($event)"
        >
          <span class="mp-quality-text">{{ neteaseQualityShort }}</span>
        </button>
        <button class="mp-icon mp-more-bar" :class="{ on: trackMenuOpen && trackMenuTrack?.id === current?.id }" title="更多" @click.stop="toggleTrackMenu(current, $event, 'player')">
          <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" /></svg>
        </button>
        <button class="mp-icon mp-fav-right" :class="{ liked: isLiked }" title="我喜欢" @click.stop="toggleLike">
          <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" /></svg>
        </button>
        <span v-if="current && !isNeteaseTrack(current)" class="mp-quality">{{ formatQuality(current) }}</span>
      </div>

      <button
        class="mp-side-toggle"
        :title="sideCollapsed ? '展开参数面板' : '收起参数面板'"
        @click.stop="toggleSidePlayer"
      >
        <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true">
          <path :d="sideCollapsed ? 'M8.6 16.6 10 18l6-6-6-6-1.4 1.4L13.2 12z' : 'M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z'" />
        </svg>
      </button>
    </div>

    <!-- 正在播放层（只覆盖插件容器） -->
    <div class="mp-np" :class="{ open: npOpen, compact: npCompact }">
      <div class="mp-np-bg" :style="npStyle" />
      <div class="mp-np-veil" />
      <div class="mp-np-head">
        <button class="mp-round" title="收起" @click="npOpen = false">
          <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6-1.4-1.4L12 12.2 7.4 7.6z" /></svg>
        </button>
      </div>

      <div class="mp-np-body">
        <div class="mp-stage" :class="'fx-' + effect">
          <div class="mp-stage-blur" :style="npStyle" />
          <div v-if="effect === 'art'" class="mp-stage-art">
            <img v-if="current" :src="coverSrc(current)" alt="" @error="hideImg" />
          </div>
          <div v-if="effect === 'vinyl'" class="mp-vinyl" :class="{ run: activePlaying }">
            <div class="mp-vinyl-label">
              <img v-if="current" :src="coverSrc(current)" alt="" @error="hideImg" />
            </div>
            <i class="mp-vinyl-hole" />
          </div>
          <div v-if="effect === 'vinyl'" class="mp-tonearm" :class="{ down: activePlaying }" :style="tonearmStyle">
            <i class="mp-tonearm-base" />
            <i class="mp-tonearm-bar" />
            <i class="mp-tonearm-head" />
          </div>
          <canvas v-show="effect === 'bars' || effect === 'vu'" ref="fxCanvas" class="mp-fx" />
        </div>

        <div class="mp-np-side">
          <div class="mp-np-titlebar">
            <div class="mp-np-titles">
              <h2 class="mp-np-title"><span v-marquee class="mp-marquee">{{ current?.title || '未在播放' }}<span v-if="current?.title_zh" class="mp-title-zh"> · {{ current.title_zh }}</span></span></h2>
              <p class="mp-np-sub">{{ current?.artist }} · {{ current?.album }}</p>
              <div v-if="npMeta.length || playbackBadge || lyricSource" class="mp-np-meta">
                <span v-if="sourceBadge" class="mp-source" :class="{ netease: isNeteaseTrack(current) }">{{ sourceBadge }}</span>
                <span v-if="playbackBadge" class="mp-playmode netease" :class="{ transcoding: playbackTranscoding }">{{ playbackBadge }}</span>
                <span v-if="lyricSource" class="mp-lyric-source">{{ lyricSource }}</span>
                <span v-for="item in npMeta" :key="item">{{ item }}</span>
              </div>
            </div>
          </div>
          <div v-if="lyricsOpen" class="mp-amll" :style="amllStyle">
            <div v-if="lyricLines.length" ref="lyricViewRef" class="mp-lyric-view">
              <div class="mp-lyric-track" :style="lyricTrackStyle">
                <div
                  v-for="(line, index) in lyricLines"
                  :key="index"
                  v-memo="[line, index === activeLyricIndex, index < activeLyricIndex]"
                  :data-lyric-index="index"
                  class="mp-lyric-line"
                  :class="{ active: index === activeLyricIndex, past: index < activeLyricIndex }"
                  @click="onLyricClick(index)"
                >
                  <div class="mp-lyric-text">{{ line.text }}</div>
                  <div v-if="line.translated" class="mp-lyric-trans">{{ line.translated }}</div>
                </div>
              </div>
            </div>
            <div v-else class="mp-lyric-empty">暂无歌词</div>
          </div>
        </div>
      </div>

      <div class="mp-np-controls">
        <div class="mp-np-progress-row">
          <div class="mp-progress">
            <span>{{ fmt(displayProgress) }}</span>
            <div class="mp-bar" @pointerdown.prevent="startSeek" @pointermove="moveSeek" @pointerup="endSeek" @pointercancel="cancelSeek">
              <div class="mp-bar-buffer" :style="{ width: bufferedPct + '%' }" />
              <div class="mp-bar-fill" :style="{ width: displayProgressPct + '%' }" />
              <i class="mp-bar-thumb" :style="{ left: displayProgressPct + '%' }" />
            </div>
            <span>{{ fmt(duration) }}</span>
          </div>
          <button class="mp-icon mp-np-collapse" :class="{ on: npCompact }" :title="npCompact ? '展开播放页' : '收起播放页'" @click.stop="toggleNpCompact">
            <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true">
              <path :d="npCompact ? 'M7.4 14.6 6 13l6-6 6 6-1.4 1.4L12 9.8z' : 'M7.4 9.4 6 11l6 6 6-6-1.4-1.6L12 14.2z'" />
            </svg>
          </button>
        </div>
        <div class="mp-controls big">
          <div class="mp-ctrl-left">
            <button
              v-if="isNeteaseTrack(current)"
              class="mp-icon mp-quality-btn"
              :class="{ on: qualityBusy }"
              :disabled="qualityBusy"
              :title="`网易云音质：${neteaseQualityLabel}（点击选择）`"
              @click.stop="openQualityMenu($event)"
            >
              <span class="mp-quality-text">{{ neteaseQualityShort }}</span>
            </button>
            <div class="mp-lyric-capsule">
              <button class="mp-icon" :class="{ on: lyricsOpen || lyricPanelOpen }" title="歌词" @click="toggleLyricPanel">
                <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.8L5 20.6V17H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm2 4h12v1.8H6V9zm0 4h8v1.8H6V13z" /></svg>
              </button>
              <div v-if="lyricPanelOpen" class="mp-lyric-pop">
                <div class="mp-lyric-toggle-row">
                  <button class="mp-lyric-toggle" :class="{ on: lyricsOpen }" @click="lyricsOpen = !lyricsOpen">
                    {{ lyricsOpen ? '隐藏歌词' : '显示歌词' }}
                  </button>
                </div>
                <div class="mp-lyric-pop-row">
                  <span>主歌词</span>
                  <input v-model.number="lyricStyle.fontSize" type="range" min="12" max="40" />
                  <b>{{ lyricStyle.fontSize }}px</b>
                  <input v-model="lyricStyle.color" type="color" />
                </div>
                <div class="mp-lyric-swatches">
                  <button
                    v-for="color in LYRIC_COLOR_PRESETS"
                    :key="'bar-main' + color"
                    class="mp-lyric-swatch"
                    :class="{ on: lyricStyle.color === color }"
                    :style="{ background: color }"
                    @click="lyricStyle.color = color"
                  />
                </div>
                <div class="mp-lyric-pop-row">
                  <span>翻译</span>
                  <input v-model.number="lyricStyle.translationSize" type="range" min="10" max="32" />
                  <b>{{ lyricStyle.translationSize }}px</b>
                  <input v-model="lyricStyle.translationColor" type="color" />
                </div>
                <div class="mp-lyric-swatches">
                  <button
                    v-for="color in LYRIC_COLOR_PRESETS"
                    :key="'bar-sub' + color"
                    class="mp-lyric-swatch"
                    :class="{ on: lyricStyle.translationColor === color }"
                    :style="{ background: color }"
                    @click="lyricStyle.translationColor = color"
                  />
                </div>
                <div v-if="!isNeteaseTrack(current)" class="mp-lyric-pop-row">
                  <span>来源</span>
                  <div class="mp-lyric-source-seg">
                    <button :class="{ on: lyricSourceMode === 'auto' }" @click="setLyricSourceMode('auto')">自动</button>
                    <button :class="{ on: lyricSourceMode === 'local' }" @click="setLyricSourceMode('local')">本地</button>
                    <button :class="{ on: lyricSourceMode === 'online' }" @click="setLyricSourceMode('online')">在线</button>
                  </div>
                </div>
                <div class="mp-lyric-pop-row">
                  <span>同步</span>
                  <div class="mp-lyric-sync-seg">
                    <button @click="nudgeLyricOffset(500)">提前</button>
                    <b class="mp-lyric-sync-num" :class="{ off: !activeLyricOffset }">{{ lyricOffsetLabel }}</b>
                    <button @click="nudgeLyricOffset(-500)">延后</button>
                    <button v-if="activeLyricOffset" class="reset" @click="resetLyricOffset">重置</button>
                  </div>
                </div>
                <div v-if="lyricOverlaySupported" class="mp-lyric-pop-row">
                  <span>悬浮歌词</span>
                  <button class="mp-lyric-toggle" :class="{ on: lyricOverlayEnabled }" @click="toggleLyricOverlay">
                    {{ lyricOverlayEnabled ? '已开启' : '已关闭' }}
                  </button>
                </div>
                <div class="mp-lyric-pop-foot">
                  <button @click="saveLyricStyle">保存</button>
                </div>
              </div>
            </div>
            <div class="mp-cast-row">
              <button
                class="mp-icon"
                :class="{ 'cast-on': castOutput === 'device', on: castPanelOpen }"
                :title="castOutput === 'device' ? `投送到 ${castLabel}` : '网页播放'"
                @click="toggleCastPanel"
              >
                <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M1 18v3h3a3 3 0 0 0-3-3zm0-4v2a7 7 0 0 1 7 7h2a9 9 0 0 0-9-9zm0-4v2a11 11 0 0 1 11 11h2A13 13 0 0 0 1 10zm20-7H3a2 2 0 0 0-2 2v3h2V5h18v14h-7v2h7a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z" /></svg>
              </button>
              <div v-if="castPanelOpen" class="mp-cast-panel">
                <div class="mp-cast-panel-head">
                  <b>选择播放输出</b>
                  <button :disabled="castScanning" @click.stop="refreshCastDevices">{{ castScanning ? '搜索中…' : '刷新 ↻' }}</button>
                </div>
                <button class="mp-cast-item" :class="{ on: castOutput === 'web' }" @click="chooseWebOutput">
                  <i class="mp-cast-radio" />
                  <span>网页播放</span>
                  <em v-if="castOutput === 'web'">当前</em>
                </button>
                <button
                  v-for="item in castDevices"
                  :key="item.udn || item.location"
                  class="mp-cast-item"
                  :class="{ on: castDevice?.udn === item.udn, offline: item.online === false }"
                  @click="chooseCastDevice(item)"
                >
                  <i class="mp-cast-radio" />
                  <span>{{ item.name }}</span>
                  <em>{{ item.online === false ? '离线' : item.model }}</em>
                  <span class="mp-cast-info" role="button" title="设备支持的格式" @click.stop="openCastInfo(item)">i</span>
                </button>
                <div v-if="isDomainAccess" class="mp-cast-hint">
                  当前通过域名访问；若设备能控制但播放不了，请在设置 → 高级填写局域网 API 地址（如 http://192.168.1.10:3001）。
                </div>
                <div v-if="!castDevices.length" class="mp-cast-empty">
                  {{ castScanning ? '正在搜索设备…' : '未发现 DLNA 设备，点刷新重试' }}
                </div>
              </div>
            </div>
            <div class="mp-style-tools">
              <button class="mp-icon mp-fx-btn" :class="{ on: fxMenuOpen }" title="视觉效果" @click.stop="toggleFxMenu">
                <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z" /></svg>
              </button>
              <div v-if="fxMenuOpen" class="mp-fx-menu" @click.stop>
                <button :class="{ on: effect === 'vinyl' }" @click="selectEffect('vinyl')"><span>●</span>黑胶</button>
                <button v-if="!spectrumUnavailable" :class="{ on: effect === 'bars' }" @click="selectEffect('bars')"><span>▥</span>频谱</button>
                <button v-if="!spectrumUnavailable" :class="{ on: effect === 'vu' }" @click="selectEffect('vu')"><span>◔</span>VU</button>
                <button :class="{ on: effect === 'art' }" @click="selectEffect('art')"><span>▣</span>简约</button>
              </div>
              <div v-if="stylePanelOpen && (effect === 'vu' || effect === 'bars')" class="mp-style-pop" @click.stop>
                <template v-if="effect === 'vu'">
                  <button :class="{ on: vuStyle === 'bar' }" @click="pickVuStyle('bar')">横条双表</button>
                  <button :class="{ on: vuStyle === 'square' }" @click="pickVuStyle('square')">方形双表</button>
                  <button :class="{ on: vuStyle === 'round' }" @click="pickVuStyle('round')">圆形双表</button>
                </template>
                <template v-else>
                  <button :class="{ on: spectrumMode === '1' }" @click="pickSpectrum('1')">1 倍频程</button>
                  <button :class="{ on: spectrumMode === '1/3' }" @click="pickSpectrum('1/3')">1/3 倍频程</button>
                  <button :class="{ on: spectrumMode === '1/6' }" @click="pickSpectrum('1/6')">1/6 倍频程</button>
                </template>
              </div>
            </div>
            <button class="mp-icon" :class="{ liked: isLiked }" title="收藏" @click.stop="toggleLike">
              <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3l-1.1-1C6.3 15 3.5 12.5 3.5 9.3 3.5 6.7 5.5 4.7 8 4.7c1.5 0 2.9.7 4 1.9 1.1-1.2 2.5-1.9 4-1.9 2.5 0 4.5 2 4.5 4.6 0 3.2-2.8 5.7-7.4 10l-1.1 1z" /></svg>
            </button>
          </div>
          <div class="mp-ctrl-center">
            <button class="mp-icon" title="上一首" @click="prev">
              <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM19 5.5v13L9 12z" /></svg>
            </button>
            <button class="mp-play" :title="activePlaying ? '暂停' : '播放'" @click="togglePlay">
              <svg v-if="activePlaying" class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
              <svg v-else class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13L19 12z" /></svg>
            </button>
            <button class="mp-icon" title="下一首" :disabled="!canNext" @click="next">
              <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
            </button>
          </div>
          <div class="mp-ctrl-right">
            <button class="mp-icon mp-stop-btn" title="停止并清空播放" @click.stop="clearCurrent">
              <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z" /></svg>
            </button>
            <button class="mp-icon mp-mode-btn" :title="playModeTitle" @click.stop="cyclePlayMode">
              <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path :d="playModePath" /></svg>
            </button>
            <div class="mp-volume" @wheel.prevent="onVolumeWheel">
              <button class="mp-icon" :class="{ muted: isMuted, on: volOpenNp }" :title="volumeTitle" @click.stop="onVolumeButtonClick('np')">
                <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true">
                  <path v-if="isMuted" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3 2.5-2.5 1.4 1.4L17.9 13l2.5 2.5-1.4 1.4L16.5 14l-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5z" />
                  <path v-else-if="volume < 0.35" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z" />
                  <path v-else d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2zM14.5 3.2v2.1a6.9 6.9 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
                </svg>
              </button>
              <div v-show="volOpenNp" class="mp-vol-pop" @click.stop>
                <button class="mp-vol-mute" :title="isMuted ? '取消静音' : '静音'" @click.stop="toggleMute">
                  <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true">
                    <path v-if="isMuted" d="M4 9v6h4l5 4V5L8 9H4z" />
                    <path v-else d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a3.5 3.5 0 0 0-2-3.2v6.4a3.5 3.5 0 0 0 2-3.2z" />
                  </svg>
                </button>
                <span class="mp-vol-pct">{{ Math.round(volumePct) }}%</span>
                <button class="mp-vol-step" @click.stop="nudgeVolume(0.05)">+</button>
                <div ref="volTrackNp" class="mp-vol-track" @pointerdown="startVolumeDrag($event, volTrackNp)">
                  <div class="mp-vol-fill" :style="{ height: volumePct + '%' }" />
                </div>
                <button class="mp-vol-step" @click.stop="nudgeVolume(-0.05)">−</button>
              </div>
            </div>
            <button class="mp-icon" :class="{ on: queueOpen }" title="播放列表" @click="queueOpen = !queueOpen">
              <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zm14-8v8.2c-.3-.1-.6-.2-1-.2-1.7 0-3 1.3-3 3s1.3 3 3 3 3-1.3 3-3V8h3V6h-5z" /></svg>
            </button>
            <button class="mp-icon" :class="{ on: trackMenuOpen && trackMenuTrack?.id === current?.id }" title="更多" @click.stop="toggleTrackMenu(current, $event, 'player')">
              <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" /></svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="coverPickerOpen" class="mp-cover-picker">
        <div class="mp-cover-picker-head">
          <b>匹配歌曲信息</b>
          <label class="mp-writeback">
            <input v-model="writeBackEnabled" type="checkbox" />
            匹配后写回歌曲文件
          </label>
          <button class="mp-icon" @click="closeCoverPicker">✕</button>
        </div>
        <div class="mp-cover-search">
          <select v-model="matchSource" class="mp-match-source" @change="searchCovers">
            <option value="all">全部来源</option>
            <option value="netease">网易云</option>
            <option value="qq">QQ 音乐</option>
            <option value="itunes">iTunes</option>
          </select>
          <input v-model="coverQuery" placeholder="歌名 / 艺人" @keyup.enter="searchCovers" />
          <button class="mp-primary" @click="searchCovers">搜索</button>
        </div>
        <div class="mp-match-list">
          <div v-for="item in coverCandidates" :key="item.title + item.artist" class="mp-match-item">
            <img
              v-if="item.cover_url"
              class="mp-match-cover"
              :src="item.cover_url"
              alt=""
              loading="lazy"
              @error="hideImg"
            />
            <div v-else class="mp-match-cover mp-match-cover-ph">♪</div>
            <div class="mp-match-info">
              <b>{{ item.title }}<span v-if="item.title_zh" class="mp-title-zh"> · {{ item.title_zh }}</span></b>
              <i>{{ item.artist }}<template v-if="item.album"> · {{ item.album }}</template></i>
              <span class="mp-match-badge">{{ matchSourceLabel(item.source) }}</span>
            </div>
            <div class="mp-match-actions">
              <button class="mp-match-preview" @click="previewLyrics(item)">预览歌词</button>
              <button class="mp-match-use" @click="applyCover(item)">使用这个</button>
            </div>
          </div>
        </div>
        <div v-if="coverSearching" class="mp-empty small">搜索中…</div>
        <div v-else-if="!coverCandidates.length" class="mp-empty small">没有候选，换个关键词试试</div>

        <div v-if="previewOpen" class="mp-preview">
          <div class="mp-preview-head">
            <b>{{ previewItem?.title }}<span v-if="previewItem?.title_zh" class="mp-title-zh"> · {{ previewItem.title_zh }}</span></b>
            <span class="mp-preview-source">{{ lyricSourceLabel(previewData?.source) }}</span>
            <span class="mp-preview-tag" :class="{ ok: previewData?.has_lyrics }">
              {{ previewData?.has_lyrics ? '有歌词' : '无歌词' }}
            </span>
            <span class="mp-preview-tag" :class="{ ok: previewData?.has_translation }">
              {{ previewData?.has_translation ? '有翻译' : '无翻译' }}
            </span>
            <button class="mp-preview-apply" :disabled="!previewItem" @click="applyCover(previewItem)">应用</button>
            <button class="mp-icon" @click="previewOpen = false">✕</button>
          </div>
          <div class="mp-preview-body">
            <div v-if="previewLoading" class="mp-empty small">正在获取歌词…</div>
            <template v-else>
              <div v-for="(line, index) in previewLines" :key="index" class="mp-preview-line">
                <span>{{ line.text }}</span>
                <em v-if="line.translation">{{ line.translation }}</em>
              </div>
              <div v-if="!previewLines.length" class="mp-empty small">这个候选没有可用歌词</div>
            </template>
          </div>
        </div>
      </div>

    <!-- 网易云音质选择（从底部图标向上弹出） -->
    <div v-if="qualityMenuOpen" class="mp-quality-pop" :style="qualityMenuStyle" @click.stop>
      <div class="mp-quality-pop-head">网易云音质</div>
      <button
        v-for="opt in netease.quality_options"
        :key="opt.value"
        :class="{ on: opt.value === netease.quality }"
        :disabled="qualityBusy"
        @click="chooseNeteaseQuality(opt.value)"
      >
        <span>{{ opt.label }}</span>
        <i v-if="opt.value === netease.quality">✓</i>
      </button>
      <p>会员不足时自动降到可播放音质</p>
    </div>

    <!-- 添加到网易云歌单 -->
    <div v-if="playlistPickerOpen" class="mp-playlist-picker">
      <div class="mp-cover-picker-head">
        <b>添加到歌单</b>
        <span class="mp-playlist-picker-track">{{ displayTitle(playlistPickerTrack) }}</span>
        <button class="mp-icon" @click="closePlaylistPicker">✕</button>
      </div>
      <div class="mp-playlist-picker-list">
        <button
          v-for="item in neteasePlaylists"
          :key="item.id"
          :disabled="playlistPickerBusy"
          @click="addToNeteasePlaylist(item)"
        >
          <img v-if="item.cover_url" :src="item.cover_url" alt="" loading="lazy" @error="hideImg" />
          <span class="mp-playlist-picker-name">{{ item.name }}</span>
          <i>{{ item.track_count }} 首</i>
        </button>
        <div v-if="!neteasePlaylists.length" class="mp-empty small">暂无歌单</div>
      </div>
    </div>

    <!-- 队列抽屉 -->
    <aside class="mp-queue" :class="{ open: queueOpen }">
      <div class="mp-queue-hint">拖动歌曲可排序，点 ✕ 移出列表</div>
      <div class="mp-queue-list">
        <div
          v-for="(track, index) in queue"
          :key="`${track.id}-${index}`"
          class="mp-track mp-queue-row"
          :class="{
            active: index === currentIndex,
            dragging: queueDragIndex === index,
            'drag-over': queueDragOver === index,
          }"
          role="button"
          tabindex="0"
          draggable="true"
          @click="selectQueue(index)"
          @keydown.enter="selectQueue(index)"
          @dragstart="onQueueDragStart(index, $event)"
          @dragover.prevent="onQueueDragOver(index)"
          @dragleave="queueDragOver = -1"
          @drop.prevent="onQueueDrop(index)"
          @dragend="onQueueDragEnd"
        >
          <span class="mp-track-no">{{ index + 1 }}</span>
          <span class="mp-track-cover">
            <img v-if="track.cover_url" :src="coverSrc(track)" alt="" loading="lazy" @error="hideImg" />
            <span v-else class="mp-track-cover-ph">♪</span>
          </span>
          <span class="mp-track-main">
            <b>{{ track.title }}</b>
            <i>{{ track.artist }}</i>
          </span>
          <span class="mp-track-time">{{ fmt(track.duration) }}</span>
          <span class="mp-track-add" role="button" title="更多" @click.stop="toggleTrackMenu(track, $event)">
            <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm0 5.8a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" /></svg>
          </span>
          <span class="mp-queue-move">
            <span
              role="button"
              title="上移"
              :class="{ disabled: index === 0 }"
              @click.stop="moveQueueBy(index, -1)"
            >▲</span>
            <span
              role="button"
              title="下移"
              :class="{ disabled: index === queue.length - 1 }"
              @click.stop="moveQueueBy(index, 1)"
            >▼</span>
          </span>
          <span class="mp-queue-del" role="button" title="移出队列" @click.stop="removeQueueItem(index)">
            <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z" /></svg>
          </span>
        </div>
        <button class="mp-track mp-track-insert" @click="openInsert">
          <span class="mp-track-no">＋</span>
          <span class="mp-track-insert-text">添加到播放列表</span>
        </button>
        <div v-if="!queue.length" class="mp-empty small">队列为空</div>
      </div>
      <button class="mp-queue-collapse" @click="queueOpen = false">收起队列</button>
    </aside>

    <!-- 投送设备支持格式 -->
    <div v-if="castInfoOpen" class="mp-detail-modal" @click.self="closeCastInfo">
      <div class="mp-detail-card">
        <div class="mp-detail-head">
          <b>{{ castInfoDevice?.name || '设备支持的格式' }}</b>
          <button class="mp-icon" @click="closeCastInfo">✕</button>
        </div>
        <div class="mp-detail-grid">
          <div v-if="castInfoLoading" class="mp-loading">读取中…</div>
          <div v-else-if="castInfoError" class="mp-empty small">{{ castInfoError }}</div>
          <template v-else-if="castInfo">
            <p v-if="castInfoDevice?.model || castInfoDevice?.manufacturer" class="mp-cast-info-sub">
              {{ [castInfoDevice?.manufacturer, castInfoDevice?.model].filter(Boolean).join(' · ') }}
            </p>
            <div class="mp-cast-info-section">
              <b>支持的音频格式</b>
              <div v-if="castInfo.formats?.length" class="mp-cast-formats">
                <span v-for="fmt in castInfo.formats" :key="fmt.mime">{{ fmt.label }}</span>
              </div>
              <p v-else class="mp-cast-info-empty">设备未上报具体格式，按通配处理。</p>
              <p v-if="castInfo.wildcard" class="mp-cast-info-note">
                设备还声明了通配格式；APE、DSD、WMA 仍会按转码处理。
              </p>
            </div>
            <div class="mp-cast-info-section">
              <b>当前歌曲</b>
              <p v-if="castInfo.decision">{{ castInfo.decision.label }}</p>
              <p v-else class="mp-cast-info-empty">当前没有播放中的歌曲。</p>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- 歌曲更多菜单 -->
    <div
      v-if="trackMenuOpen"
      ref="trackMenuRef"
      class="mp-track-menu"
      :class="{ ready: trackMenuReady }"
      :style="trackMenuStyle"
      @click.stop
    >
      <button v-if="trackMenuOrigin === 'list' && (!current || trackMenuTrack?.id !== current?.id)" @click="addToNext">⏭ 下一首播放</button>
      <button v-if="trackMenuOrigin === 'list'" @click="appendMenuTrack">＋ 添加到播放列表末尾</button>
      <button @click="openPlaylistPickerFromMenu">＋ 添加到歌单</button>
      <button v-if="!isNeteaseTrack(trackMenuTrack)" @click="openMatchFromMenu">✎ 匹配歌曲信息与歌词</button>
      <button @click="openTrackDetail">ⓘ 歌曲详情与参数</button>
      <button
        v-if="trackMenuOrigin === 'player' && !hostNative && castOutput !== 'device'"
        @click="openEqualizer"
      >♫ 调音（均衡器）</button>
    </div>

    <!-- 歌曲详情与参数 -->
    <div v-if="trackDetailOpen" class="mp-detail-modal" @click.self="trackDetailOpen = false">
      <div class="mp-detail-card">
        <div class="mp-detail-head">
          <b>歌曲详情</b>
          <button class="mp-icon" @click="trackDetailOpen = false">✕</button>
        </div>
        <div class="mp-detail-grid">
          <div v-for="item in trackDetailItems" :key="item[0]" class="mp-detail-row">
            <span>{{ item[0] }}</span>
            <b>{{ item[1] }}</b>
          </div>
        </div>
      </div>
    </div>

    <!-- 调音（均衡器） -->
    <div v-if="eqOpen" class="mp-detail-modal" @click.self="eqOpen = false">
      <div class="mp-eq-card">
        <div class="mp-detail-head">
          <b>调音（均衡器）</b>
          <button class="mp-icon" @click="eqOpen = false">
            <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z" /></svg>
          </button>
        </div>
        <p class="mp-eq-tip">仅对网页播放生效；投送到设备时音频在设备上解码，调音不起作用。</p>

        <div class="mp-eq-presets">
          <button
            v-for="preset in eqPresets"
            :key="preset.id"
            class="mp-eq-chip"
            :class="{ on: preset.id === eqActiveId }"
            @click="selectEqPreset(preset)"
          >{{ preset.name }}</button>
          <span v-if="!eqPresets.length" class="mp-eq-empty">还没有预设，调好后点「保存」</span>
        </div>

        <div class="mp-eq-row">
          <input v-model="eqName" class="mp-eq-name" type="text" maxlength="40" placeholder="预设名称" />
          <div class="mp-eq-counts">
            <button
              v-for="count in BAND_COUNTS"
              :key="count"
              class="mp-eq-count"
              :class="{ on: eqBands === count }"
              @click="setEqBandCount(count)"
            >{{ count }} 段</button>
          </div>
        </div>

        <div class="mp-eq-bands">
          <div v-for="(band, index) in eqBandLayout" :key="index" class="mp-eq-band">
            <span class="mp-eq-db">{{ eqGains[index] > 0 ? '+' : '' }}{{ (eqGains[index] || 0).toFixed(1) }}</span>
            <div class="mp-eq-slider">
              <input
                type="range" min="-12" max="12" step="0.5"
                :value="eqGains[index] || 0"
                @input="onEqGain(index, $event.target.value)"
              />
            </div>
            <span class="mp-eq-freq">{{ band.label }}</span>
          </div>
        </div>

        <div class="mp-eq-auto">
          <button class="mp-eq-btn" :class="{ on: eqAuto }" @click="toggleEqAuto">
            {{ eqAuto ? '自动防削波：开' : '自动防削波：关' }}
          </button>
          <span v-if="eqAuto && eqAutoCompensation < 0" class="mp-eq-auto-hint">
            最大提升 +{{ Math.abs(eqAutoCompensation).toFixed(1) }}dB，已自动回退 {{ Math.abs(eqAutoCompensation).toFixed(1) }}dB 防止破音
          </span>
          <span v-else-if="eqAuto" class="mp-eq-auto-hint">只在有频段提升时自动回退音量，避免破音</span>
        </div>

        <div class="mp-eq-foot">
          <button class="mp-eq-btn" :class="{ on: eqEnabled }" @click="toggleEqEnabled">{{ eqEnabled ? '调音已开启' : '调音已关闭' }}</button>
          <button class="mp-eq-btn" @click="resetEqGains">重置平直</button>
          <button class="mp-eq-btn" :disabled="eqBusy" @click="saveEqAsNew">另存为</button>
          <button class="mp-eq-btn" :disabled="eqBusy" @click="deleteEqPreset">删除预设</button>
          <button class="mp-eq-btn primary" :disabled="eqBusy" @click="saveEqPreset">保存</button>
        </div>
      </div>
    </div>

    <!-- 添加到播放列表 -->
    <div v-if="insertOpen" class="mp-detail-modal" @click.self="insertOpen = false">
      <div class="mp-insert-card">
        <div class="mp-detail-head">
          <b>添加到播放列表</b>
          <button class="mp-icon" @click="insertOpen = false">
            <svg class="mp-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z" /></svg>
          </button>
        </div>
        <div class="mp-insert-search">
          <input v-model="insertQuery" placeholder="搜索歌名 / 艺人 / 专辑" @keyup.enter="searchInsert" />
          <button class="mp-primary" @click="searchInsert">搜索</button>
        </div>
        <div class="mp-insert-list">
          <button v-for="track in insertResults" :key="track.id" class="mp-track" @click="insertTrack(track)">
            <span class="mp-track-cover">
              <img v-if="track.cover_url" :src="coverSrc(track)" alt="" loading="lazy" @error="hideImg" />
              <span v-else class="mp-track-cover-ph">♪</span>
            </span>
            <span class="mp-track-main">
              <b>{{ track.title }}</b>
              <i>{{ track.artist }} · {{ track.album }}</i>
            </span>
            <span class="mp-insert-add">添加</span>
          </button>
          <div v-if="insertLoading" class="mp-empty small">搜索中…</div>
          <div v-else-if="insertQuery && !insertResults.length" class="mp-empty small">没有找到歌曲</div>
          <div v-else-if="!insertQuery" class="mp-empty small">输入关键词搜索，点击结果添加到队列末尾</div>
        </div>
      </div>
    </div>

    <div class="mp-toast" :class="{ show: !!toastText }">{{ toastText }}</div>
  </div>
</template>

<style scoped>
.mp-root {
  /* 原生容器下发的视觉 token 优先；普通网页里回落到内置深色配色 */
  --mp-bg: var(--mp-host-surface, #07080c);
  --mp-panel: rgba(255, 255, 255, 0.035);
  --mp-panel2: rgba(255, 255, 255, 0.065);
  --mp-line: var(--mp-host-line, rgba(255, 255, 255, 0.08));
  --mp-text: var(--mp-host-text, #eef0f6);
  --mp-dim: var(--mp-host-dim, #9aa1b2);
  --mp-dim2: #6b7280;
  --mp-accent: var(--mp-host-accent, #8b5cf6);
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  /* 弹窗里父容器是 .v-card-text（可能带滚动条占位），
     必须显式铺满宽度，否则右侧会露出宿主底色的一条缝 */
  width: 100%;
  max-width: 100%;
  height: calc(100vh - 150px);
  min-height: 540px;
  overflow: hidden;
  border-radius: 16px;
  background: var(--mp-bg);
  color: var(--mp-text);
  font-family: system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
}
.mp-root.dialog {
  height: min(960px, calc(100vh - 118px));
  min-height: 620px;
  border-radius: 0;
  background: #0a0b11;
}
.mp-dlgbar {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 44px;
  flex: none;
  padding: 0 16px;
  border-bottom: 1px solid var(--mp-line);
  background: rgba(255, 255, 255, 0.02);
}
.mp-dlg-title { font-size: 13px; font-weight: 700; }
.mp-dlg-hint { font-size: 10px; letter-spacing: 1px; color: var(--mp-dim2); }
.mp-dlg-actions { display: flex; align-items: center; gap: 4px; margin-left: auto; }
.mp-dlg-close {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--mp-dim);
  cursor: pointer;
}
.mp-dlg-close svg { width: 16px; height: 16px; fill: currentColor; }
.mp-dlg-close:hover { background: var(--mp-panel2); color: var(--mp-text); }

.mp-shell { flex: 1; display: flex; min-height: 0; }
.mp-side {
  width: 190px;
  flex: none;
  display: flex;
  flex-direction: column;
  padding: 18px 12px 12px;
  border-right: 1px solid var(--mp-line);
  background: linear-gradient(180deg, #0a0c12, #07080c);
}
.dialog .mp-side { width: 172px; padding: 16px 10px; }
.mp-side-nav { display: flex; flex-direction: column; min-height: 0; }
.mp-brand { display: flex; align-items: center; gap: 9px; padding: 0 8px 20px; }
.dialog .mp-brand { justify-content: flex-start; padding: 0 8px 18px; }
.mp-logo {
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 17px;
  color: #fff;
  background: linear-gradient(135deg, #8b5cf6, #d946ef 55%, #22d3ee);
  box-shadow: 0 8px 20px rgba(139, 92, 246, 0.35);
}
.mp-brand-text b { display: block; font-size: 14px; }
.mp-brand-text i { display: block; font-size: 9px; letter-spacing: 1.6px; color: var(--mp-dim2); font-style: normal; }
.dialog .mp-brand-text { display: block; }
.mp-nav {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  margin-bottom: 2px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--mp-dim);
  font-size: 13px;
  cursor: pointer;
  text-align: left;
}
.dialog .mp-nav { justify-content: flex-start; padding: 9px 10px; }
.mp-nav:hover { background: var(--mp-panel); color: var(--mp-text); }
.mp-nav.active { background: var(--mp-panel2); color: var(--mp-text); }
.mp-nav-dot {
  width: 7px;
  height: 7px;
  flex: none;
  border-radius: 50%;
  background: var(--mp-dim2);
}
.mp-nav.active .mp-nav-dot { background: var(--mp-accent); box-shadow: 0 0 10px rgba(139, 92, 246, 0.8); }
/* 网易云导航用绿色区分来源，避免红色被误认为异常 */
.mp-nav.netease.active { background: rgba(34, 197, 94, 0.14); }
.mp-nav.netease .mp-nav-dot { background: rgba(34, 197, 94, 0.5); }
.mp-nav.netease.active .mp-nav-dot { background: #22c55e; box-shadow: 0 0 10px rgba(34, 197, 94, 0.8); }
.dialog .mp-nav-text { display: inline; }
.mp-side-foot {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 10px 8px 0;
  border-top: 1px solid var(--mp-line);
  font-size: 11px;
  color: var(--mp-dim);
  white-space: nowrap;
  overflow: hidden;
}
.dialog .mp-side-foot { justify-content: flex-start; padding: 10px 8px 0; }
.dialog .mp-side-foot span { display: inline; }
.mp-status-dot { width: 6px; height: 6px; flex: none; border-radius: 50%; background: #22c55e; }
.mp-status-dot.off { background: #f59e0b; }

.mp-main { flex: 1; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.mp-top {
  height: 58px;
  flex: none;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 20px;
  border-bottom: 1px solid var(--mp-line);
}
.dialog .mp-top { height: 50px; padding: 0 14px; }
.mp-search {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 300px;
  height: 34px;
  padding: 0 11px;
  border: 1px solid var(--mp-line);
  border-radius: 9px;
  background: var(--mp-panel);
  color: var(--mp-dim2);
}
.dialog .mp-search { width: 240px; }
.mp-search:focus-within { border-color: rgba(139, 92, 246, 0.55); }
.mp-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--mp-text);
  font-size: 12.5px;
}
.mp-search input::placeholder { color: var(--mp-dim2); }
.mp-search-ico { font-size: 15px; }
/* 侧边栏模式右上角：最小化 / 退出 */
.mp-page-actions { display: flex; flex: none; align-items: center; gap: 2px; margin-left: auto; }
.mp-page-actions.mp-side-actions { display: none; }
.mp-page-actions .mp-icon { font-size: 13px; }
.mp-local-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.mp-local-title { display: flex; align-items: baseline; gap: 8px; }
.mp-local-title b { font-size: 18px; }
.mp-local-title span { font-size: 11.5px; color: var(--mp-dim2); }
.mp-local-modes { display: flex; align-items: center; gap: 4px; padding: 3px; border: 1px solid var(--mp-line); border-radius: 9px; background: var(--mp-panel); }
.mp-local-modes button {
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--mp-dim);
  font-size: 11.5px;
  cursor: pointer;
}
.mp-local-modes button:hover { color: var(--mp-text); }
.mp-local-modes button.on { background: var(--mp-panel2); color: var(--mp-text); }
.mp-scan {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 320px;
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--mp-line);
  border-radius: 20px;
  background: var(--mp-panel);
  color: var(--mp-dim);
  font-size: 10.5px;
  white-space: nowrap;
}
.mp-scan span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.mp-scan-dot { width: 6px; height: 6px; flex: none; border-radius: 50%; background: #22c55e; }
.mp-scan.running { border-color: rgba(139, 92, 246, 0.5); color: #ddd6fe; }
.mp-scan.running .mp-scan-dot { background: #a78bfa; box-shadow: 0 0 8px rgba(139, 92, 246, 0.9); animation: mp-scan-pulse 1.2s infinite; }
@keyframes mp-scan-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }

.mp-content { flex: 1; min-height: 0; overflow-y: auto; padding: 14px 20px 24px; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; touch-action: pan-y; }
.dialog .mp-content { padding: 12px 14px 20px; }
.mp-content::-webkit-scrollbar { width: 7px; }
.mp-content::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.12); border-radius: 4px; }

.mp-hero {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 18px;
  min-height: 176px;
  padding: 18px;
  margin-bottom: 22px;
  border: 1px solid var(--mp-line);
  border-radius: 18px;
  background-position: center;
  background-size: cover;
  cursor: pointer;
  overflow: hidden;
}
.dialog .mp-hero { min-height: 148px; padding: 14px; margin-bottom: 18px; }
.mp-hero-cover { width: 118px; height: 118px; flex: none; border-radius: 12px; object-fit: cover; box-shadow: 0 18px 40px rgba(0, 0, 0, 0.6); }
.dialog .mp-hero-cover { width: 90px; height: 90px; }
.mp-hero-info { min-width: 0; }
.mp-tag {
  display: inline-block;
  margin-bottom: 9px;
  padding: 3px 8px;
  border: 1px solid rgba(139, 92, 246, 0.35);
  border-radius: 20px;
  background: rgba(139, 92, 246, 0.16);
  color: #c4b5fd;
  font-size: 10px;
  letter-spacing: 1px;
}
.mp-hero-info h1 { font-size: 26px; line-height: 1.1; letter-spacing: -0.4px; }
.dialog .mp-hero-info h1 { font-size: 21px; }
.mp-hero-info p { margin-top: 6px; font-size: 12px; color: var(--mp-dim); }
.mp-primary {
  margin-top: 12px;
  height: 34px;
  padding: 0 16px;
  border: 0;
  border-radius: 20px;
  background: linear-gradient(135deg, #8b5cf6, #a855f7);
  color: #fff;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 10px 24px rgba(139, 92, 246, 0.4);
}
.mp-primary:hover { filter: brightness(1.08); }

.mp-section-head { display: flex; align-items: baseline; gap: 10px; margin-bottom: 12px; }
.mp-section-head h2 { font-size: 16px; font-weight: 700; }
.mp-section-head span { font-size: 11.5px; color: var(--mp-dim2); }

.mp-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 14px; }
.dialog .mp-grid { grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; }
.mp-card { cursor: pointer; }
.mp-cover {
  position: relative;
  aspect-ratio: 1 / 1;
  border-radius: 11px;
  overflow: hidden;
  background: linear-gradient(135deg, #241b3a, #0f172a);
}
.mp-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.mp-badge {
  position: absolute;
  top: 7px;
  left: 7px;
  padding: 2px 6px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 5px;
  background: rgba(0, 0, 0, 0.55);
  color: #e9e6ff;
  font-size: 9.5px;
}
.mp-card-play {
  position: absolute;
  right: 8px;
  bottom: 8px;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 50%;
  background: rgba(139, 92, 246, 0.95);
  color: #fff;
  font-size: 12px;
  cursor: pointer;
  opacity: 0;
  transform: translateY(5px);
  transition: 0.2s;
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.5);
}
.mp-card:hover .mp-card-play { opacity: 1; transform: none; }
.mp-card-title {
  margin-top: 8px;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mp-card-sub {
  margin-top: 3px;
  font-size: 11px;
  color: var(--mp-dim2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mp-more {
  display: block;
  margin: 18px auto 0;
  padding: 8px 22px;
  border: 1px solid var(--mp-line);
  border-radius: 20px;
  background: var(--mp-panel);
  color: var(--mp-dim);
  font-size: 12px;
  cursor: pointer;
}
.mp-more:hover { color: var(--mp-text); border-color: rgba(139, 92, 246, 0.5); }
.mp-more:disabled { opacity: 0.55; cursor: default; }

.mp-artists { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 14px; }
.dialog .mp-artists { grid-template-columns: repeat(6, minmax(0, 1fr)); }
.mp-artist { text-align: center; cursor: pointer; }
.mp-avatar {
  position: relative;
  aspect-ratio: 1 / 1;
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 2px solid rgba(139, 92, 246, 0.35);
  border-radius: 50%;
  background: linear-gradient(135deg, #312e81, #0f172a);
  color: #c7d2fe;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
}
.mp-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
.mp-avatar-letter { font-size: 22px; font-weight: 700; }
.mp-artist:hover .mp-avatar { border-color: rgba(139, 92, 246, 0.75); box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.16); }
.mp-artist-name { margin-top: 7px; font-size: 12px; color: var(--mp-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-artist-sub { font-size: 10px; color: var(--mp-dim2); }

.mp-back {
  margin-bottom: 12px;
  padding: 5px 12px;
  border: 1px solid var(--mp-line);
  border-radius: 16px;
  background: var(--mp-panel);
  color: var(--mp-dim);
  font-size: 11.5px;
  cursor: pointer;
}
.mp-back:hover { color: var(--mp-text); }
.mp-folder-head { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.mp-folder-path { font-size: 11.5px; color: var(--mp-dim2); word-break: break-all; }
.mp-folder-head .mp-primary { margin-top: 0; height: 30px; padding: 0 14px; }
.mp-folder-head .mp-back { margin-bottom: 0; }
.mp-folder-dirs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 18px; }
.dialog .mp-folder-dirs { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.mp-folder-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--mp-line);
  border-radius: 10px;
  background: var(--mp-panel);
  color: var(--mp-text);
  font-size: 12px;
  cursor: pointer;
  text-align: left;
  min-width: 0;
}
.mp-folder-item:hover { background: var(--mp-panel2); border-color: rgba(139, 92, 246, 0.35); }
.mp-folder-icon { font-size: 14px; }
.mp-folder-item b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
.mp-detail { display: flex; gap: 18px; align-items: flex-end; margin-bottom: 18px; }
.mp-detail-cover { width: 150px; height: 150px; flex: none; border-radius: 13px; overflow: hidden; background: #241b3a; }
.dialog .mp-detail-cover { width: 118px; height: 118px; }
.mp-detail-cover img { width: 100%; height: 100%; object-fit: cover; }
.mp-detail-info h1 { font-size: 25px; letter-spacing: -0.3px; }
.mp-detail-info p { margin-top: 6px; font-size: 12px; color: var(--mp-dim); }
.mp-detail-actions { display: flex; flex-wrap: nowrap; align-items: center; gap: 8px; margin-top: 12px; }
/* 详情页两个按钮必须在同一行：清掉主按钮的默认上边距，文字不换行 */
.mp-detail-actions .mp-primary,
.mp-detail-actions .mp-ghost { margin-top: 0; flex: none; white-space: nowrap; }
.mp-ghost {
  height: 34px;
  padding: 0 14px;
  border: 1px solid var(--mp-line);
  border-radius: 20px;
  background: var(--mp-panel);
  color: var(--mp-dim);
  font-size: 12px;
  cursor: pointer;
}

.mp-tracks { display: flex; flex-direction: column; }
.mp-track {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 7px 9px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--mp-text);
  text-align: left;
  cursor: pointer;
}
.mp-track:hover { background: var(--mp-panel); }
.mp-track.active { background: rgba(139, 92, 246, 0.12); }
.mp-track-cover {
  width: 34px;
  height: 34px;
  flex: none;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 7px;
  background: linear-gradient(135deg, #241b3a, #0f172a);
}
.mp-track-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.mp-track-cover-ph { font-size: 13px; color: rgba(255, 255, 255, 0.32); }
.mp-track-insert {
  justify-content: flex-start;
  margin-top: 2px;
  color: rgba(255, 255, 255, 0.44);
}
.mp-track-insert:hover { background: rgba(139, 92, 246, 0.1); color: #fff; }
.mp-track-insert .mp-track-no { color: rgba(255, 255, 255, 0.55); font-size: 14px; }
.mp-track-insert-text { font-size: 11.5px; }
.mp-track-add {
  width: 24px;
  height: 24px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: rgba(255, 255, 255, 0.36);
  opacity: 0.6;
  cursor: pointer;
  transition: background 0.15s, color 0.15s, opacity 0.15s;
}
.mp-track-add:hover { opacity: 1; color: #fff; background: rgba(139, 92, 246, 0.28); }
.mp-track-add .mp-svg { width: 13px; height: 13px; }
.mp-track-actions { display: flex; align-items: center; gap: 2px; flex: none; }
.mp-queue-row { cursor: grab; }
.mp-queue-row.dragging { opacity: 0.4; }
.mp-queue-row.drag-over { box-shadow: inset 0 2px 0 #8b5cf6; }
.mp-queue-move { display: none; flex: none; flex-direction: column; gap: 1px; }
.mp-queue-move span {
  width: 18px;
  height: 15px;
  display: grid;
  place-items: center;
  border-radius: 4px;
  color: rgba(255, 255, 255, 0.45);
  font-size: 8px;
  cursor: pointer;
}
.mp-queue-move span:hover { background: rgba(255, 255, 255, 0.12); color: #fff; }
.mp-queue-move span.disabled { opacity: 0.18; pointer-events: none; }
.mp-queue-del {
  width: 22px;
  height: 22px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 5px;
  color: rgba(255, 255, 255, 0.38);
  cursor: pointer;
}
.mp-queue-del:hover { background: rgba(248, 113, 113, 0.16); color: #fca5a5; }
.mp-queue-del .mp-svg { width: 11px; height: 11px; }
.mp-track-no { width: 22px; flex: none; text-align: right; font-size: 11px; color: var(--mp-dim2); font-variant-numeric: tabular-nums; }
.mp-track.active .mp-track-no { color: #c4b5fd; }
.mp-track-main { flex: 1; min-width: 0; }
.mp-track-main b { display: block; font-size: 12.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-track-main i { display: block; margin-top: 2px; font-size: 10.5px; font-style: normal; color: var(--mp-dim2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-track-quality { flex: none; font-size: 10px; color: #a7f3d0; }
.mp-track-time { width: 40px; flex: none; text-align: right; font-size: 10.5px; color: var(--mp-dim2); font-variant-numeric: tabular-nums; }

.mp-empty { padding: 40px 0; text-align: center; font-size: 12.5px; color: var(--mp-dim2); }
.mp-empty.small { padding: 20px 0; }

/* ------------------------------------------------------------------ 网易云在线 */
.mp-group { margin-bottom: 22px; }
.mp-group-head {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 700;
  color: var(--mp-text);
}
.mp-group-head > span { font-size: 11px; font-weight: 400; color: var(--mp-dim2); }
.mp-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
.mp-dot.local { background: #8b5cf6; box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.18); }
.mp-dot.netease { background: #d1d5db; box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.14); }
.mp-group-play {
  margin-left: auto;
  height: 24px;
  padding: 0 10px;
  border: 1px solid rgba(139, 92, 246, 0.32);
  border-radius: 12px;
  background: rgba(139, 92, 246, 0.12);
  color: #c4b5fd;
  font-size: 11px;
  cursor: pointer;
}
.mp-group-play:hover { background: rgba(139, 92, 246, 0.22); color: #fff; }

.mp-track.clickable { cursor: pointer; }
.mp-track.unavailable { opacity: 0.5; }
.mp-track-quality.netease { color: var(--mp-dim); }
.mp-track-add.liked { color: #ec4141; opacity: 1; }
.mp-track-add.liked .mp-svg { fill: #ec4141; }

.mp-netease-tag {
  display: inline-block;
  margin-right: 8px;
  padding: 2px 8px;
  border-radius: 20px;
  background: rgba(139, 92, 246, 0.16);
  border: 1px solid rgba(139, 92, 246, 0.32);
  color: #c4b5fd;
  font-size: 10px;
  font-weight: 600;
  vertical-align: middle;
}

.mp-primary.netease { background: linear-gradient(135deg, #8b5cf6, #a855f7); box-shadow: 0 10px 24px rgba(139, 92, 246, 0.35); }
.mp-primary.netease:disabled { opacity: 0.5; cursor: default; }

/* 网易云每日推荐横向入口 */
.mp-daily-card {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 12px 14px;
  border: 1px solid rgba(139, 92, 246, 0.22);
  border-radius: 14px;
  background: linear-gradient(120deg, rgba(139, 92, 246, 0.16), rgba(255, 255, 255, 0.03));
  color: var(--mp-text);
  text-align: left;
  cursor: pointer;
}
.mp-daily-card:hover { border-color: rgba(139, 92, 246, 0.45); }
.mp-daily-covers { display: flex; flex: none; align-items: center; }
.mp-daily-covers img {
  width: 56px;
  height: 56px;
  border-radius: 10px;
  object-fit: cover;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
}
.mp-daily-covers img + img { margin-left: -20px; }
.mp-daily-covers .mp-track-cover-ph {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: #241b3a;
}
.mp-daily-info { flex: 1; min-width: 0; }
.mp-daily-info b { display: block; font-size: 14px; }
.mp-daily-info i { display: block; margin-top: 4px; font-style: normal; font-size: 11px; color: var(--mp-dim2); }
.mp-daily-play {
  width: 32px;
  height: 32px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(139, 92, 246, 0.92);
  color: #fff;
  font-size: 10px;
}

/* 网易云专辑横向卡片 */
.mp-album-strip { display: flex; gap: 10px; overflow-x: auto; padding-bottom: 4px; }
.mp-album-card {
  width: 108px;
  flex: none;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--mp-text);
  text-align: left;
  cursor: pointer;
}
.mp-album-cover {
  width: 108px;
  height: 108px;
  border-radius: 10px;
  overflow: hidden;
  background: #241b3a;
  display: grid;
  place-items: center;
}
.mp-album-cover img { width: 100%; height: 100%; object-fit: cover; }
.mp-album-card b { display: block; margin-top: 6px; font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-album-card i { display: block; margin-top: 2px; font-style: normal; font-size: 10px; color: var(--mp-dim2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-folder-count { flex: none; font-size: 10px; color: var(--mp-dim2); }

/* 网易云歌单网格 */
.mp-playlist-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; }
.dialog .mp-playlist-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.mp-playlist-card {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--mp-text);
  text-align: left;
  cursor: pointer;
  min-width: 0;
}
.mp-playlist-cover {
  aspect-ratio: 1 / 1;
  border-radius: 10px;
  overflow: hidden;
  background: #241b3a;
  display: grid;
  place-items: center;
}
.mp-playlist-cover img { width: 100%; height: 100%; object-fit: cover; }
.mp-playlist-card b { display: block; margin-top: 6px; font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-playlist-card i { display: block; margin-top: 2px; font-style: normal; font-size: 10px; color: var(--mp-dim2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* 网易云账号头部 */
.mp-netease-head { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.mp-netease-user { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
.mp-netease-user img,
.mp-netease-user .mp-avatar-letter {
  width: 42px;
  height: 42px;
  flex: none;
  border-radius: 50%;
  object-fit: cover;
  display: grid;
  place-items: center;
  background: rgba(139, 92, 246, 0.18);
  color: #c4b5fd;
  font-size: 16px;
  font-weight: 700;
  border: 1px solid rgba(139, 92, 246, 0.32);
}
.mp-netease-user b { display: block; font-size: 14px; }
.mp-netease-user i { display: block; margin-top: 2px; font-style: normal; font-size: 11px; color: var(--mp-dim2); }
.mp-netease-actions { display: flex; gap: 6px; }
.mp-netease-actions .mp-ghost { height: 28px; font-size: 11px; }

/* 登录卡片 */
.mp-netease-login {
  max-width: 420px;
  margin: 10px auto 0;
  padding: 20px;
  border: 1px solid rgba(139, 92, 246, 0.22);
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(139, 92, 246, 0.09), rgba(12, 13, 19, 0.6));
}
.mp-netease-login-head h2 { font-size: 18px; }
.mp-netease-login-head p { margin-top: 6px; font-size: 11.5px; color: var(--mp-dim); line-height: 1.6; }
.mp-login-tabs { display: flex; gap: 4px; margin: 16px 0 14px; padding: 3px; border-radius: 10px; background: rgba(255, 255, 255, 0.05); }
.mp-login-tabs button {
  flex: 1;
  height: 30px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--mp-dim);
  font-size: 12px;
  cursor: pointer;
}
.mp-login-tabs button.on { background: rgba(139, 92, 246, 0.24); color: #fff; font-weight: 600; }
.mp-login-qr { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.mp-qr-box {
  width: 220px;
  height: 220px;
  padding: 8px;
  border-radius: 12px;
  background: #fff;
  display: grid;
  place-items: center;
  overflow: hidden;
}
.mp-qr-box img { width: 100%; height: 100%; object-fit: contain; }
.mp-qr-placeholder { font-size: 12px; color: #6b7280; }
.mp-qr-status { font-size: 11.5px; color: var(--mp-dim); text-align: center; }
.mp-login-sms { display: flex; flex-direction: column; gap: 10px; }
.mp-login-sms input,
.mp-sms-row input {
  flex: 1;
  height: 36px;
  min-width: 0;
  padding: 0 12px;
  border: 1px solid var(--mp-line);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.05);
  color: var(--mp-text);
  font-size: 13px;
  outline: none;
}
.mp-login-sms input:focus, .mp-sms-row input:focus { border-color: rgba(139, 92, 246, 0.5); }
.mp-sms-row { display: flex; gap: 8px; }
.mp-sms-row .mp-ghost { height: 36px; flex: none; font-size: 11.5px; }
.mp-cookie-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--mp-line);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.05);
  color: var(--mp-text);
  font-size: 11.5px;
  line-height: 1.55;
  font-family: inherit;
  resize: vertical;
  outline: none;
  box-sizing: border-box;
}
.mp-cookie-input:focus { border-color: rgba(139, 92, 246, 0.5); }
.mp-login-sms .mp-primary { margin-top: 0; height: 36px; }

/* 播放页/播放条音质切换：单独一个图标，点击向上弹出选择框 */
.mp-quality-btn { width: auto; min-width: 30px; padding: 0 7px; }
.mp-quality-text { font-size: 9.5px; font-weight: 700; letter-spacing: 0.3px; color: #c4b5fd; }
.mp-quality-btn:hover { background: rgba(139, 92, 246, 0.18); }
.mp-quality-btn.on .mp-quality-text { color: #fff; }
.mp-quality-pop {
  position: absolute;
  z-index: 95;
  width: 172px;
  padding: 6px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  background: rgba(14, 15, 22, 0.98);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.6);
}
.mp-quality-pop-head { padding: 4px 8px 6px; font-size: 10.5px; color: var(--mp-dim2); }
.mp-quality-pop button {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 9px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.72);
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.mp-quality-pop button:hover { background: rgba(139, 92, 246, 0.16); color: #fff; }
.mp-quality-pop button.on { color: #c4b5fd; font-weight: 600; }
.mp-quality-pop button:disabled { opacity: 0.6; cursor: default; }
.mp-quality-pop button i { font-style: normal; font-size: 11px; }
.mp-quality-pop p { margin: 6px 8px 2px; font-size: 9.5px; color: var(--mp-dim2); line-height: 1.5; }

/* 收藏到歌单弹层 */
.mp-playlist-picker {
  position: absolute;
  inset: 60px 18% 60px;
  z-index: 36;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--mp-line);
  border-radius: 16px;
  background: rgba(12, 13, 19, 0.985);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.7);
}
.mp-playlist-picker-track {
  margin-left: 10px;
  margin-right: auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: var(--mp-dim2);
}
.mp-playlist-picker-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; }
.mp-playlist-picker-list button {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 8px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--mp-text);
  text-align: left;
  cursor: pointer;
}
.mp-playlist-picker-list button:hover { background: rgba(139, 92, 246, 0.12); }
.mp-playlist-picker-list button img { width: 34px; height: 34px; flex: none; border-radius: 7px; object-fit: cover; }
.mp-playlist-picker-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
.mp-playlist-picker-list button i { flex: none; font-style: normal; font-size: 10.5px; color: var(--mp-dim2); }

.mp-loading { padding: 20px 0; text-align: center; font-size: 12px; color: var(--mp-dim2); }

/* 播放条 */
.mp-player {
  height: 72px;
  flex: none;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0 16px;
  border-top: 1px solid var(--mp-line);
  background: rgba(10, 11, 17, 0.94);
  z-index: 5;
}
.mp-side-toggle { display: none; }
.mp-controls .mp-stop-btn,
.mp-controls .mp-more-inline { margin: 0 8px; }
.mp-fav-left { margin-left: auto; flex: none; }
.mp-icon.mp-fav-right { display: none; }
.mp-icon.mp-lyric-bar { display: none; }
.mp-lyric-toggle-row { padding: 2px 2px 6px; }
.mp-lyric-toggle {
  width: 100%;
  height: 26px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.7);
  font-size: 11.5px;
  cursor: pointer;
}
.mp-lyric-toggle.on { color: #fff; border-color: rgba(139, 92, 246, 0.55); background: rgba(139, 92, 246, 0.18); }
.mp-player-left { display: flex; align-items: center; gap: 10px; width: 340px; flex: none; min-width: 0; cursor: pointer; }
.dialog .mp-player-left { width: 280px; }
.mp-mini-cover { width: 44px; height: 44px; flex: none; border-radius: 8px; overflow: hidden; background: #241b3a; }
.mp-mini-cover img { width: 100%; height: 100%; object-fit: cover; }
.mp-mini-meta { flex: 1; min-width: 0; }
.mp-mini-meta b { display: block; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-mini-meta i { display: block; margin-top: 2px; font-size: 10.5px; font-style: normal; color: var(--mp-dim2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-player-center { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 0; }
.mp-bar-row { display: flex; align-items: center; width: 100%; max-width: 580px; }
.mp-bar-row .mp-progress { flex: 1; max-width: none; }
.mp-controls { display: flex; align-items: center; gap: 14px; }
.mp-controls.big {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  column-gap: 12px;
  width: 100%;
  max-width: 840px;
  margin: 0 auto;
}
.mp-ctrl-left { display: flex; align-items: center; justify-content: flex-end; gap: 3px; flex: 1 1 0; }
.mp-ctrl-center { display: flex; align-items: center; justify-content: center; gap: 16px; }
.mp-ctrl-right { display: flex; align-items: center; justify-content: flex-start; gap: 5px; flex: 1 1 0; }
.mp-icon {
  width: 28px;
  height: 28px;
  flex: none;
  display: inline-grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--mp-dim);
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
}
.mp-svg { width: 15px; height: 15px; display: block; fill: currentColor; }
/* hover 只在有鼠标的设备生效：手机触屏点击后 hover 会「粘住」，把爱心/打开态的颜色盖成白色 */
@media (hover: hover) {
  .mp-icon:hover { background: var(--mp-panel); color: var(--mp-text); }
}
.mp-icon:disabled { opacity: 0.35; cursor: default; }
.mp-icon.liked,
.mp-icon.liked:hover { color: #f472b6; }
/* 统一「面板/浮层已打开」状态：紫色淡底 */
.mp-icon.on,
.mp-icon.on:hover { color: #c4a2ff; background: rgba(139, 92, 246, 0.22); }
.mp-play {
  width: 34px;
  height: 34px;
  flex: none;
  display: inline-grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #f4f4f6;
  color: #0a0a0f;
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
}
.mp-play .mp-svg { width: 16px; height: 16px; }
.mp-play:hover { transform: scale(1.06); }
.mp-progress { display: flex; align-items: center; gap: 8px; width: 100%; max-width: 520px; }
.mp-progress span { width: 34px; flex: none; text-align: center; font-size: 10px; color: var(--mp-dim2); font-variant-numeric: tabular-nums; }
.mp-bar {
  position: relative;
  flex: 1;
  height: 4px;
  margin: 4px 0;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.12);
  cursor: pointer;
  touch-action: none;
}
/* 手机上 4px 的条太难按住：用透明伪元素把可点区域上下各扩 10px */
.mp-bar::before {
  content: '';
  position: absolute;
  left: -2px;
  right: -2px;
  top: -10px;
  bottom: -10px;
}
.mp-bar-buffer {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.2);
  pointer-events: none;
}
.mp-bar-fill { position: relative; z-index: 1; height: 100%; border-radius: 3px; background: linear-gradient(90deg, #8b5cf6, #c084fc); }
/* 进度条拖动圆点：既指示当前位置，也提示可以拖 */
.mp-bar-thumb {
  position: absolute;
  top: 50%;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.3);
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 2;
}
.mp-player-right { width: 340px; flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 4px; }
.dialog .mp-player-right { width: 280px; }
.mp-bar-cast { position: relative; display: flex; align-items: center; }
.mp-bar-cast-pop {
  position: absolute;
  bottom: calc(100% + 10px);
  right: 0;
  z-index: 70;
  width: 300px;
  max-width: calc(100vw - 24px);
  max-height: 300px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  background: rgba(14, 15, 22, 0.98);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
}
.mp-quality { font-size: 9.5px; color: #a7f3d0; white-space: nowrap; }
.dialog .mp-quality { display: none; }
.mp-volume { position: relative; display: flex; align-items: center; }
.mp-volume .mp-icon.muted { color: #f87171 !important; }
.mp-vol-pop {
  position: absolute;
  bottom: calc(100% + 10px);
  left: 50%;
  transform: translateX(-50%);
  width: 46px;
  height: 188px;
  padding: 7px 0 10px;
  z-index: 60;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 5px;
  background: rgba(18, 19, 26, 0.97);
  border: 1px solid var(--mp-line);
  border-radius: 11px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.55);
}
.mp-vol-pct { flex: none; font-size: 9px; line-height: 1; color: rgba(255, 255, 255, 0.55); font-variant-numeric: tabular-nums; }
.mp-vol-mute {
  flex: none;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
  cursor: pointer;
}
/* 喇叭图标视觉重心偏左，补 1px 做光学居中 */
.mp-vol-mute svg { display: block; margin: 0; transform: translateX(1px); }
.mp-vol-mute:hover { background: rgba(139, 92, 246, 0.35); }
.mp-vol-step {
  flex: none;
  width: 24px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.65);
  font-size: 15px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
}
.mp-vol-step:hover { background: rgba(255, 255, 255, 0.15); color: #fff; }
.mp-vol-pop .mp-vol-track { height: auto; flex: 1; min-height: 40px; touch-action: none; }
/* 桥接按钮与弹层之间的空隙，鼠标上移不会离开热区 */
.mp-vol-pop::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -10px;
  height: 10px;
}
.mp-vol-track { position: relative; width: 8px; height: 100%; border-radius: 4px; background: rgba(255, 255, 255, 0.14); cursor: pointer; }
/* 扩大滑块实际可点区域，避免只能点到最下面 */
.mp-vol-track::before { content: ""; position: absolute; top: 0; bottom: 0; left: -8px; right: -8px; }
.mp-vol-fill { position: absolute; bottom: 0; left: 0; width: 100%; border-radius: 4px; background: linear-gradient(0deg, #8b5cf6, #c084fc); pointer-events: none; }
.mp-lyric-capsule {
  position: relative;
  display: flex;
  align-items: center;
  gap: 2px;
  height: auto;
  padding: 0;
  border: 0;
  background: none;
}
.mp-np-controls .mp-icon.on { color: #a78bfa; }
.mp-capsule-seg {
  height: 22px;
  padding: 0 9px;
  border: 0;
  border-radius: 16px;
  background: transparent;
  color: rgba(255, 255, 255, 0.55);
  font-size: 10.5px;
  white-space: nowrap;
  cursor: pointer;
}
.mp-capsule-seg:hover { color: #fff; }
.mp-capsule-seg.on { background: rgba(255, 255, 255, 0.14); color: #fff; font-weight: 600; }
.mp-lyric-pop {
  position: absolute;
  bottom: 32px;
  left: 0;
  right: auto;
  z-index: 40;
  width: 272px;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  background: rgba(14, 15, 22, 0.97);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.mp-lyric-pop-row { display: flex; align-items: center; gap: 6px; font-size: 10.5px; color: rgba(255, 255, 255, 0.6); }
.mp-lyric-pop-row > span { width: 40px; flex: none; }
.mp-lyric-pop-row input[type="range"] { flex: 1; min-width: 0; accent-color: #a78bfa; }
.mp-lyric-pop-row .mp-lyric-toggle { flex: 1; width: auto; }
.mp-lyric-pop-row b { width: 32px; text-align: right; font-weight: 500; font-size: 10px; color: rgba(255, 255, 255, 0.75); }
.mp-lyric-source-seg { display: flex; flex: 1; gap: 2px; }
.mp-lyric-source-seg button {
  flex: 1;
  height: 22px;
  border: 1px solid var(--mp-line);
  border-radius: 6px;
  background: transparent;
  color: var(--mp-dim);
  font-size: 10px;
  cursor: pointer;
}
.mp-lyric-source-seg button.on { background: rgba(139, 92, 246, 0.22); color: #fff; border-color: rgba(139, 92, 246, 0.5); }
.mp-lyric-pop-row input[type="color"] { width: 24px; height: 20px; padding: 0; border: 0; border-radius: 4px; background: none; cursor: pointer; }
.mp-lyric-pop-foot { display: flex; justify-content: flex-end; }
.mp-lyric-pop-foot button {
  padding: 4px 14px;
  border: 0;
  border-radius: 8px;
  background: linear-gradient(135deg, #8b5cf6, #a855f7);
  color: #fff;
  font-size: 10.5px;
  cursor: pointer;
}
.mp-cover-picker {
  position: absolute;
  inset: 48px 10% 40px;
  z-index: 35;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: #0c0d13;
  border: 1px solid var(--mp-line);
  border-radius: 16px;
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.7);
  isolation: isolate;
}
.mp-cover-picker-head { display: flex; align-items: center; }
.mp-cover-picker-head b { font-size: 13px; }
.mp-cover-picker-head .mp-icon { margin-left: 0; }
.mp-writeback {
  margin-left: auto;
  margin-right: 10px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10.5px;
  color: var(--mp-dim);
  cursor: pointer;
  white-space: nowrap;
}
.mp-cover-search { display: flex; gap: 8px; }
.mp-match-source {
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--mp-line);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  color: var(--mp-text);
  font-size: 12px;
  outline: 0;
}
.mp-match-source option { background: #15161d; color: #eef0f6; }
.mp-cover-search input {
  flex: 1;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--mp-line);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  color: var(--mp-text);
  font-size: 12px;
  outline: 0;
}
.mp-cover-search .mp-primary { margin-top: 0; height: 32px; }
.mp-match-list { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding-bottom: 16px; -webkit-overflow-scrolling: touch; }
.mp-match-item {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
  padding: 8px;
  border: 1px solid var(--mp-line);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.03);
}
.mp-match-cover { width: 64px; height: 64px; flex: none; border-radius: 8px; object-fit: cover; background: #241b3a; }
.mp-match-cover-ph { display: grid; place-items: center; font-size: 20px; color: rgba(255, 255, 255, 0.3); }
.mp-match-info { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.mp-match-info b { font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-match-info i { font-style: normal; font-size: 10.5px; color: var(--mp-dim2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-match-badge {
  align-self: flex-start;
  padding: 1px 6px;
  border: 1px solid rgba(139, 92, 246, 0.4);
  border-radius: 5px;
  background: rgba(139, 92, 246, 0.12);
  font-size: 9px;
  color: #c4b5fd;
}
.mp-match-actions { display: flex; flex-direction: column; gap: 4px; }
.mp-match-actions button {
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--mp-line);
  border-radius: 6px;
  background: var(--mp-panel);
  color: var(--mp-dim);
  font-size: 10px;
  cursor: pointer;
  white-space: nowrap;
}
.mp-match-actions button:hover { color: var(--mp-text); border-color: rgba(139, 92, 246, 0.5); }
.mp-match-actions .mp-match-use { color: #ddd6fe; border-color: rgba(139, 92, 246, 0.5); background: rgba(139, 92, 246, 0.18); }
.mp-preview {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  border-radius: 14px;
  background: #0c0d13;
  isolation: isolate;
}
.mp-preview-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--mp-line);
}
.mp-preview-head b {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mp-preview-tag {
  flex: none;
  padding: 2px 7px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 20px;
  color: var(--mp-dim2);
  font-size: 10px;
}
.mp-preview-source {
  flex: none;
  padding: 2px 8px;
  border-radius: 20px;
  background: rgba(139, 92, 246, 0.18);
  color: #d8c9ff;
  font-size: 10px;
  white-space: nowrap;
}
.mp-preview-tag.ok {
  border-color: rgba(52, 211, 153, 0.4);
  background: rgba(16, 185, 129, 0.08);
  color: #a7f3d0;
}
.mp-preview-head .mp-icon { margin-left: 0; }
.mp-preview-apply {
  flex: none;
  height: 24px;
  padding: 0 12px;
  border: 0;
  border-radius: 20px;
  background: linear-gradient(135deg, #8b5cf6, #a855f7);
  color: #fff;
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
}
.mp-preview-apply:disabled { opacity: 0.5; cursor: default; }
.mp-preview-body { flex: 1; overflow-y: auto; padding: 10px 16px 16px; }
.mp-preview-line { padding: 6px 0; font-size: 12px; color: rgba(255, 255, 255, 0.85); }
.mp-preview-line em { display: block; margin-top: 2px; font-style: normal; font-size: 11px; color: rgba(255, 255, 255, 0.45); }

/* 播放层 */
.mp-np {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  opacity: 0;
  pointer-events: none;
  transform: translateY(20px) scale(0.99);
  transition: opacity 0.28s ease, transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
  background: #08090e;
}
.mp-np.open { opacity: 1; pointer-events: auto; transform: none; }
.mp-np-bg { position: absolute; inset: -60px; background-size: cover; background-position: center; filter: blur(60px) saturate(1.4) brightness(0.45); opacity: 0.75; pointer-events: none; }
@media (max-width: 760px) {
  /* 手机端关闭大范围模糊，明显降低播放页掉帧与闪烁 */
  .mp-np-bg { filter: none; opacity: 0.28; }
}
.mp-np-veil { position: absolute; inset: 0; background: radial-gradient(1000px 620px at 20% 50%, rgba(0, 0, 0, 0.15), rgba(5, 6, 10, 0.9) 70%); pointer-events: none; }
.mp-np-head { position: relative; z-index: 2; display: flex; align-items: center; gap: 12px; padding: 14px 20px; flex: none; }
.mp-round {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.07);
  color: #d4d4d8;
  cursor: pointer;
}
.mp-round .mp-svg { width: 17px; height: 17px; }
.mp-round.on { color: #c4a2ff; border-color: rgba(139, 92, 246, 0.5); background: rgba(139, 92, 246, 0.2); }
.mp-lyric-swatches { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 0 2px 46px; }
.mp-lyric-swatch {
  width: 20px;
  height: 20px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.25);
  cursor: pointer;
}
.mp-lyric-swatch.on { border-color: #a78bfa; }
.mp-np-label { font-size: 10px; letter-spacing: 2.2px; color: rgba(255, 255, 255, 0.5); }
.mp-np-titlebar { display: flex; align-items: flex-start; gap: 14px; width: 100%; max-width: 680px; margin: 0 auto; }
.mp-np-titles { flex: 1; min-width: 0; }
.mp-modes { flex: none; display: flex; gap: 3px; padding: 3px; border: 1px solid rgba(255, 255, 255, 0.09); border-radius: 10px; background: rgba(255, 255, 255, 0.05); }
.mp-modes button { padding: 5px 11px; border: 0; border-radius: 8px; background: transparent; color: rgba(255, 255, 255, 0.55); font-size: 11px; cursor: pointer; }
.dialog .mp-modes button { padding: 4px 8px; font-size: 10.5px; }
.mp-modes button.on { background: rgba(255, 255, 255, 0.14); color: #fff; font-weight: 600; }
.mp-ctrl-left .mp-modes { padding: 2px; gap: 2px; }
.mp-ctrl-left .mp-modes button { padding: 4px 9px; font-size: 10px; }
.mp-style-tools { position: relative; display: flex; align-items: center; }
.mp-mode-btn { font-size: 16px; }
.mp-fx-btn { font-size: 16px; }
.mp-fx-btn.on { color: #fff; background: rgba(139, 92, 246, 0.28); }
.mp-fx-menu {
  position: absolute;
  bottom: 32px;
  left: 0;
  z-index: 41;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 104px;
  padding: 6px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  background: rgba(14, 15, 22, 0.97);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
}
.mp-fx-menu button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.mp-fx-menu button span { width: 14px; text-align: center; }
.mp-fx-menu button:hover { background: rgba(255, 255, 255, 0.08); color: #fff; }
.mp-fx-menu button.on { background: rgba(139, 92, 246, 0.28); color: #fff; font-weight: 600; }
.mp-style-pop {
  position: absolute;
  bottom: 32px;
  left: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 118px;
  padding: 6px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  background: rgba(14, 15, 22, 0.97);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
}
.mp-style-pop button {
  padding: 6px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.mp-style-pop button:hover { background: rgba(255, 255, 255, 0.08); color: #fff; }
.mp-style-pop button.on { background: rgba(139, 92, 246, 0.28); color: #fff; font-weight: 600; }
.mp-np-body { position: relative; z-index: 2; flex: 1; display: flex; align-items: center; gap: 36px; padding: 4px 40px; min-height: 0; }
.dialog .mp-np-body { gap: 26px; padding: 4px 24px; }
.mp-stage { position: relative; width: min(42%, calc(100vh - 330px), 380px); aspect-ratio: 1 / 1; flex: none; display: grid; place-items: center; border-radius: 22px; }
/* 频谱/VU 用扁一点的舞台，并按屏幕高度反推宽度，避免窗口较矮时向上顶出内容区 */
.mp-stage.fx-bars,
.mp-stage.fx-vu { aspect-ratio: 16 / 10; width: min(42%, calc(100vh - 330px), 380px, 48dvh); }
.mp-stage-blur { position: absolute; inset: 8%; border-radius: 24px; background-size: cover; background-position: center; filter: blur(40px) saturate(1.5); opacity: 0.5; pointer-events: none; }
@media (max-width: 760px) {
  /* 手机端不渲染舞台模糊层，减少合成开销 */
  .mp-stage-blur { display: none; }
}
.mp-stage-art { position: relative; width: 88%; height: 88%; border-radius: 16px; overflow: hidden; box-shadow: 0 30px 70px rgba(0, 0, 0, 0.7); }
.mp-stage-art img { width: 100%; height: 100%; object-fit: cover; }
.mp-vinyl {
  position: relative;
  width: 88%;
  height: 88%;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: repeating-radial-gradient(circle at 50% 50%, #141416 0 2px, #0c0c0e 2px 5px);
  box-shadow: 0 30px 70px rgba(0, 0, 0, 0.75), inset 0 0 0 2px rgba(255, 255, 255, 0.05);
  animation: mp-spin 20s linear infinite;
  animation-play-state: paused;
}
.mp-vinyl.run { animation-play-state: running; }
@keyframes mp-spin { to { transform: rotate(360deg); } }
.mp-vinyl-label { width: 40%; height: 40%; border-radius: 50%; overflow: hidden; background: linear-gradient(135deg, #312e81, #0f172a); box-shadow: 0 0 0 6px rgba(255, 255, 255, 0.05); }
.mp-vinyl-label img { width: 100%; height: 100%; object-fit: cover; }
.mp-vinyl-hole { position: absolute; width: 6px; height: 6px; border-radius: 50%; background: #07080c; box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.15); }
/* 黑胶唱臂：底座在右下，播放时向左落针到唱片上 */
.mp-tonearm {
  position: absolute;
  bottom: 3%;
  right: 3%;
  z-index: 3;
  width: 0;
  height: 44%;
  transform-origin: 50% calc(100% - 14px);
  transform: rotate(4deg);
  transition: transform 0.9s cubic-bezier(0.3, 0.8, 0.3, 1);
  pointer-events: none;
}
/* 播放时角度由 tonearmStyle 按进度动态给出（外圈 → 内圈），这里只保留抬起姿态 */
.mp-tonearm.down { transition-duration: 0.7s; }
.mp-tonearm-base {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 28px;
  height: 28px;
  margin-left: -14px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #e4e4e7, #a1a1aa 45%, #52525b 75%, #27272a);
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.65), inset 0 0 0 1px rgba(255, 255, 255, 0.25);
}
.mp-tonearm-bar {
  position: absolute;
  bottom: 18px;
  left: 50%;
  width: 5px;
  height: calc(100% - 46px);
  margin-left: -2.5px;
  border-radius: 3px;
  background: linear-gradient(90deg, #71717a, #f4f4f5 40%, #a1a1aa 70%, #52525b);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.55);
}
.mp-tonearm-head {
  position: absolute;
  top: 0;
  left: 50%;
  width: 18px;
  height: 24px;
  margin-left: -9px;
  border-radius: 4px 4px 3px 3px;
  background: linear-gradient(135deg, #52525b, #18181b 70%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.16), 0 4px 10px rgba(0, 0, 0, 0.6);
  transform: rotate(10deg);
}
.mp-fx { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 22px; }
.mp-np-side { flex: 1; min-width: 0; display: flex; flex-direction: column; min-height: 0; align-self: stretch; }
.mp-np-side h2 { font-size: 25px; letter-spacing: -0.3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dialog .mp-np-side h2 { font-size: 21px; }
/* 原曲名后的中文译名与长标题滚动 */
.mp-title-zh { color: var(--mp-dim); font-weight: 400; }
.mp-marquee { display: inline-block; white-space: nowrap; }
.mp-marquee-run { animation: mp-marquee-scroll var(--mp-marquee-duration, 8s) ease-in-out infinite alternate; }
@keyframes mp-marquee-scroll {
  0%, 10% { transform: translateX(0); }
  90%, 100% { transform: translateX(var(--mp-marquee-distance, 0px)); }
}
.mp-np-sub { margin-top: 5px; font-size: 12px; color: rgba(255, 255, 255, 0.55); }
.mp-np-meta { display: flex; flex-wrap: wrap; gap: 4px 6px; margin-top: 7px; }
.mp-np-meta span {
  padding: 2px 7px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  font-size: 10px;
  color: #a7f3d0;
  white-space: nowrap;
}
.mp-np-meta .mp-playmode {
  color: #c4b5fd;
  border-color: rgba(139, 92, 246, 0.4);
  background: rgba(139, 92, 246, 0.14);
}
/* 播放页来源标识：本地用中性白，在线网易云用紫色 */
.mp-np-meta .mp-source {
  color: rgba(255, 255, 255, 0.72);
  border-color: rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.07);
}
.mp-np-meta .mp-source.netease {
  color: #c4b5fd;
  border-color: rgba(139, 92, 246, 0.4);
  background: rgba(139, 92, 246, 0.14);
}
.mp-np-meta .mp-playmode.transcoding {
  color: #fcd34d;
  border-color: rgba(245, 158, 11, 0.4);
  background: rgba(245, 158, 11, 0.12);
}
.mp-np-meta .mp-lyric-source {
  color: #93c5fd;
  border-color: rgba(59, 130, 246, 0.35);
  background: rgba(59, 130, 246, 0.12);
}
.mp-amll {
  position: relative;
  flex: 1;
  width: 100%;
  max-width: 640px;
  min-height: 160px;
  margin: 12px auto 0;
  overflow: hidden;
  color: #fff;
  --mp-lyric-translation-size: 15px;
  --mp-lyric-translation-color: #b9b4c7;
}
/* 歌词同步：在播放页「歌词」设置弹层里调整，边听边对齐 */
.mp-lyric-sync-seg { display: flex; flex: 1; align-items: center; gap: 4px; }
.mp-lyric-sync-seg button {
  height: 22px;
  padding: 0 8px;
  border: 1px solid var(--mp-line);
  border-radius: 6px;
  background: transparent;
  color: var(--mp-dim);
  font-size: 10px;
  cursor: pointer;
}
.mp-lyric-sync-seg button:hover { border-color: rgba(139, 92, 246, 0.5); color: #fff; }
.mp-lyric-sync-seg button.reset { border-color: transparent; color: rgba(255, 255, 255, 0.45); }
.mp-lyric-sync-seg .mp-lyric-sync-num {
  flex: 1;
  width: auto;
  text-align: center;
  font-weight: 500;
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  color: #c4b5fd;
}
.mp-lyric-sync-seg .mp-lyric-sync-num.off { color: rgba(255, 255, 255, 0.45); }
/* 轻量整行歌词：只显示当前行附近的少量行，整行高亮，无逐字/模糊动画 */
.mp-lyric-view {
  position: relative;
  height: 100%;
  min-height: 160px;
  overflow: hidden;
  user-select: none;
  /* 歌词区内部重排不要影响频谱画布所在的舞台 */
  contain: layout paint;
}
/* 当前歌词行通过 translateY 滚到容器正中间，切换行时才平滑移动 */
.mp-lyric-track {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 0 6px;
  transition: transform 0.28s ease;
  will-change: transform;
}
.mp-lyric-line {
  padding: 2px 6px;
  border-radius: 8px;
  opacity: 0.35;
  transition: opacity 0.12s linear;
  cursor: pointer;
}
.mp-lyric-line.past { opacity: 0.22; }
.mp-lyric-line.active { opacity: 1; }
.mp-lyric-text {
  font-size: var(--mp-lyric-font-size, 22px);
  font-weight: 500;
  line-height: 1.35;
  color: var(--mp-lyric-color, #fff);
  white-space: pre-wrap;
  word-break: break-word;
}
.mp-lyric-line:not(.active) .mp-lyric-text { color: rgba(255, 255, 255, 0.72); }
.mp-lyric-trans {
  margin-top: 2px;
  font-size: var(--mp-lyric-translation-size, 15px);
  line-height: 1.3;
  color: var(--mp-lyric-translation-color, #b9b4c7);
  opacity: 0.85;
  white-space: pre-wrap;
  word-break: break-word;
}
.mp-lyric-empty { padding: 30px 0; text-align: center; font-size: 12px; color: rgba(255, 255, 255, 0.35); }
.mp-np-controls { position: relative; z-index: 2; flex: none; padding: 0 40px 20px; display: flex; flex-direction: column; align-items: center; gap: 7px; }
.dialog .mp-np-controls { padding: 0 24px 14px; }
.mp-np-progress-row { display: flex; align-items: center; gap: 8px; width: 100%; max-width: 640px; }
.mp-np-progress-row .mp-progress { flex: 1; max-width: none; }
.mp-np-collapse.on { color: #a78bfa; background: rgba(139, 92, 246, 0.22); }
/* 收起按钮只给手机竖屏用，电脑端播放页保持完整布局 */
.mp-np-collapse { display: none; }
.mp-np-controls .mp-icon { width: 30px; height: 30px; color: rgba(255, 255, 255, 0.6); }
.mp-np-controls .mp-icon.liked { color: #f472b6; }
.mp-np-controls .mp-icon .mp-svg { width: 17px; height: 17px; }
.mp-np-controls .mp-play { width: 50px; height: 50px; font-size: 13px; }
.mp-np-controls .mp-play .mp-svg { width: 19px; height: 19px; }
.mp-icon.cast-on { color: #34d399 !important; }
/* 投送输出切换器（并入控制栏） */
.mp-cast-row { position: relative; display: flex; align-items: center; flex: none; }
.mp-cast-pill {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.6);
  font-size: 10.5px;
  white-space: nowrap;
  cursor: pointer;
}
.mp-cast-pill:hover { color: #fff; }
.mp-cast-pill.device { border-color: rgba(139, 92, 246, 0.5); background: rgba(139, 92, 246, 0.16); color: #fff; }
.mp-cast-pill em { font-style: normal; font-size: 9.5px; color: rgba(255, 255, 255, 0.45); }
.mp-cast-short { display: none; }
.mp-cast-caret { width: 12px; height: 12px; transition: transform 0.18s ease; }
.mp-cast-caret.open { transform: rotate(180deg); }
.mp-cast-dot { width: 6px; height: 6px; border-radius: 50%; background: #71717a; flex: none; }
.mp-cast-pill.device .mp-cast-dot { background: #34d399; box-shadow: 0 0 6px #34d399; }
.mp-cast-panel {
  position: absolute;
  bottom: calc(100% + 10px);
  right: -6px;
  z-index: 60;
  width: 320px;
  max-height: 300px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  background: rgba(14, 15, 22, 0.98);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
}
.mp-cast-panel-head { display: flex; align-items: center; gap: 8px; padding: 4px 6px 8px; }
.mp-cast-panel-head b { flex: 1; font-size: 11.5px; }
.mp-cast-panel-head button {
  height: 24px;
  padding: 0 9px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.65);
  font-size: 10px;
  cursor: pointer;
}
.mp-cast-panel-head button:disabled { opacity: 0.5; cursor: default; }
.mp-cast-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: rgba(255, 255, 255, 0.7);
  font-size: 11.5px;
  text-align: left;
  cursor: pointer;
}
.mp-cast-item:hover { background: rgba(255, 255, 255, 0.07); }
.mp-cast-item.on { background: rgba(139, 92, 246, 0.22); color: #fff; }
.mp-cast-item.offline { opacity: 0.5; }
.mp-cast-item span { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-cast-item em { font-style: normal; font-size: 9.5px; color: rgba(255, 255, 255, 0.4); }
.mp-cast-item .mp-cast-info {
  flex: none;
  width: 17px;
  height: 17px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 50%;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.55);
  cursor: pointer;
}
.mp-cast-item .mp-cast-info:hover { color: #fff; border-color: rgba(167, 139, 250, 0.75); }
.mp-cast-radio { width: 9px; height: 9px; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.35); flex: none; }
.mp-cast-item.on .mp-cast-radio { border-color: #a78bfa; background: #a78bfa; box-shadow: 0 0 0 2px rgba(167, 139, 250, 0.25); }
.mp-cast-empty { padding: 14px 8px; text-align: center; font-size: 10.5px; color: rgba(255, 255, 255, 0.35); }
.mp-cast-hint {
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(245, 158, 11, 0.1);
  color: rgba(253, 230, 138, 0.85);
  font-size: 10px;
  line-height: 1.5;
}
/* 控制栏：左（视觉/模式/收藏/更多） 中（播放） 右（输出/歌词/匹配/音量/队列） */
.mp-np-controls > .mp-np-progress-row { order: 1; }
.mp-np-controls > .mp-controls.big { order: 2; }
@media (pointer: coarse) {
  .mp-icon { width: 36px; height: 36px; font-size: 14px; }
  .mp-capsule-seg { height: 28px; padding: 0 12px; font-size: 11.5px; }
  .mp-cast-pill { height: 32px; padding: 0 14px; font-size: 11.5px; }
  .mp-cast-item { padding: 11px 10px; font-size: 12.5px; }
  .mp-track-add { opacity: 1; }
  .mp-queue-move { display: flex; }
}

/* 手机竖屏：侧栏改横向导航，播放层上下堆叠 */
@media (max-width: 760px) and (orientation: portrait) {
  .mp-root { height: calc(100dvh - 12px); min-height: 0; }
  /* 弹窗铺满宿主的可视区域：减去 2px 会让内容比容器略矮，
     宿主出现滚动条时右侧就会露出一条底色 */
  .mp-root.dialog {
    width: 100%;
    max-width: 100%;
    height: 100dvh;
    max-height: 100dvh;
    min-height: 0;
  }
  .mp-dlgbar { height: 40px; }
  /* 竖屏网易云列表：去掉时长列，把宽度让给歌名 */
  .mp-root .mp-track.net .mp-track-time { display: none; }
  /* 歌词调整面板贴在歌词按钮上方展开；原来贴右对齐会把 272px 推到屏幕外，
     这里保持左对齐并限制最大宽度/高度，窄屏也不会溢出 */
  .mp-lyric-pop {
    right: auto;
    left: 0;
    width: min(272px, calc(100vw - 104px));
    max-height: 58vh;
    overflow-y: auto;
  }
  /* 顶部歌词样式面板在手机上铺满宽度，选项变多后还能滚动 */
  /* App 容器：底部播放条往上抬一点，避免贴在系统手势条上 */
  .mp-root.native .mp-player { padding-bottom: 14px; }
  .mp-root.native.page .mp-player { bottom: calc(var(--mp-bottom-inset, 0px) + 6px); }
  .mp-root.native.dialog .mp-player { margin-bottom: 6px; }
  .mp-shell { flex-direction: column; }
  .mp-side {
    width: 100%;
    height: auto;
    flex-direction: row;
    align-items: center;
    gap: 4px;
    padding: 6px 8px;
    border-right: 0;
    border-bottom: 1px solid var(--mp-line);
    overflow: visible;
  }
  .mp-brand { display: none; }
  .mp-side-nav {
    flex: 1;
    min-width: 0;
    flex-direction: row;
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;
  }
  .mp-side-nav::-webkit-scrollbar { display: none; }
  .mp-page-actions.mp-side-actions { display: flex; flex: none; margin-left: auto; }
  .mp-nav {
    width: auto;
    flex: none;
    justify-content: center;
    padding: 7px 11px;
    margin: 0;
    font-size: 12px;
    white-space: nowrap;
  }
  .mp-nav-dot { display: none; }
  .mp-side-foot { display: none; }
  .mp-top { height: auto; flex-wrap: wrap; padding: 8px 10px; gap: 7px; }
  .mp-top-actions { display: none; }
  .mp-search, .dialog .mp-search { flex: 1 1 100%; width: 100%; min-width: 0; height: 34px; padding: 0 10px; }
  .mp-scan { order: 3; flex: 0 0 100%; max-width: 100%; height: 26px; }
  .mp-content { padding: 10px 12px 18px; }
  .mp-local-head { gap: 8px; }
  .mp-local-modes button { height: 26px; padding: 0 10px; font-size: 11px; }
  .mp-folder-dirs, .dialog .mp-folder-dirs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .mp-detail { gap: 12px; }
  .mp-detail-actions { gap: 5px; }
  .mp-detail-actions .mp-primary,
  .mp-detail-actions .mp-ghost { padding: 0 9px; font-size: 11px; }
  .mp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .dialog .mp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .mp-artists { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .mp-hero { flex-direction: column; align-items: flex-start; gap: 10px; }
  .mp-hero-cover { width: 92px; height: 92px; }
  .mp-hero-info h1 { font-size: 20px; }
  .mp-player { height: auto; flex-wrap: wrap; padding: 8px 10px; gap: 8px; }
  .mp-player-left { width: auto; flex: 1; min-width: 0; }
  .mp-player-right { width: auto; flex: none; gap: 2px; }
  .mp-player .mp-icon { width: 30px; height: 30px; }
  .mp-quality { display: none; }

  /* 手机竖屏：进度、主控和其余参数合成一条底部播放条（侧边栏页与弹窗共用） */
  :is(.mp-root.page, .mp-root.dialog) .mp-player {
    position: relative;
    z-index: 16;
    width: auto;
    max-height: none;
    height: auto;
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
    gap: 6px;
    padding: 8px 10px;
    border: 1px solid var(--mp-line);
    border-radius: 14px;
    background: rgba(10, 11, 17, 0.96);
    box-shadow: 0 -8px 26px rgba(0, 0, 0, 0.35);
    backdrop-filter: blur(14px);
  }
  /* 侧边栏全页：贴容器底部并抬到 MP 原生导航上方；弹窗不抬高，正常贴自己的底部 */
  .mp-root.page .mp-player {
    position: absolute;
    right: 10px;
    bottom: var(--mp-bottom-inset, 0px);
    left: 10px;
  }
  :is(.mp-root.page, .mp-root.dialog) .mp-player-left {
    display: flex;
    order: 0;
    width: 100%;
    gap: 8px;
    padding-right: 26px;
  }
  :is(.mp-root.page, .mp-root.dialog) .mp-player .mp-mini-cover {
    width: 34px;
    height: 34px;
  }
  :is(.mp-root.page, .mp-root.dialog) .mp-player .mp-mini-meta b {
    font-size: 12.5px;
  }
  :is(.mp-root.page, .mp-root.dialog) .mp-player .mp-mini-meta i {
    font-size: 10px;
  }
  :is(.mp-root.page, .mp-root.dialog) .mp-player-center {
    display: flex;
    flex-direction: column;
    order: 1;
    /* 播放条是纵向 column，这里不能再写 flex-basis:100%（会按高度撑高，把参数排顶出容器） */
    flex: none;
    width: 100%;
    gap: 4px;
  }
  :is(.mp-root.page, .mp-root.dialog) .mp-bar-row { order: 1; width: 100%; padding-right: 30px; }
  :is(.mp-root.page, .mp-root.dialog) .mp-player .mp-controls {
    order: 2;
    justify-content: center;
  }
  :is(.mp-root.page, .mp-root.dialog) .mp-player-right {
    order: 2;
    width: 100%;
    flex-wrap: wrap;
    justify-content: center;
    gap: 2px;
  }
  /* 手机：爱心放在参数排末尾，更多收进播放页，避免和上面的更多重复 */
  .mp-icon.mp-fav-left,
  .mp-icon.mp-more-bar { display: none; }
  .mp-icon.mp-fav-right { display: grid; }
  .mp-icon.mp-lyric-bar { display: grid; }
  /* 手机播放条：爱心与音量互换位置——爱心跟在投送后面，音量挪到最右 */
  :is(.mp-root.page, .mp-root.dialog) .mp-player-right .mp-icon.mp-fav-right { order: 3; }
  :is(.mp-root.page, .mp-root.dialog) .mp-player-right .mp-quality-bar { order: 4; }
  :is(.mp-root.page, .mp-root.dialog) .mp-player-right .mp-icon.mp-lyric-bar { order: 5; }
  :is(.mp-root.page, .mp-root.dialog) .mp-player-right .mp-icon.mp-queue-bar { order: 6; }
  :is(.mp-root.page, .mp-root.dialog) .mp-player-right .mp-volume { order: 7; }
  :is(.mp-root.page, .mp-root.dialog) .mp-player .mp-icon { width: 30px; height: 30px; }
  :is(.mp-root.page, .mp-root.dialog) .mp-side-toggle {
    position: absolute;
    top: 6px;
    right: 6px;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.08);
    color: var(--mp-dim);
    cursor: pointer;
  }
  :is(.mp-root.page, .mp-root.dialog) .mp-side-toggle svg { width: 14px; height: 14px; fill: currentColor; }
  :is(.mp-root.page, .mp-root.dialog) .mp-player.side-collapsed .mp-player-right { display: none; }
  /* 播放层与抽屉铺满整页，只把内容抬到 MP 导航上方，避免底部透出后面的页面 */
  .mp-root.page .mp-np { bottom: 0; padding-bottom: var(--mp-bottom-inset, 0px); }
  .mp-root.page .mp-queue { bottom: 0; padding-bottom: var(--mp-bottom-inset, 0px); }

  /* 手机弹窗：播放/暂停也必须居中，停止/更多对称放在两侧 */
  .dialog .mp-player .mp-controls { justify-content: center; }
  .mp-np-head { padding: 6px 10px; }
  .mp-np-body {
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 2px 12px 0;
  }
  /* 黑胶/极简保持原尺寸；只有频谱/VU 用更宽的自适应舞台 */
  .mp-stage { width: min(46vw, 186px); }
  .mp-stage.fx-bars,
  .mp-stage.fx-vu { width: 100%; max-width: 380px; aspect-ratio: 16 / 10; max-height: 33dvh; }
  .mp-np-side { width: 100%; flex: 1; min-height: 0; }
  .mp-np-side h2 { font-size: 19px; }
  .mp-np-sub { margin-top: 3px; font-size: 11px; }
  .mp-np-meta { margin-top: 5px; }
  .mp-np-meta span { font-size: 9px; padding: 2px 6px; }
  .mp-amll { min-height: 84px; max-width: 100%; margin-top: 4px; }
  .mp-lyric-view { min-height: 84px; text-align: center; }
  .mp-lyric-track { gap: 6px; }
  .mp-lyric-text { font-size: 17px; }
  .mp-np-controls { padding: 0 10px 14px; gap: 6px; }
  /* 手机上加粗进度条、放大拖动圆点，并把可点区域再扩一圈，方便按住 */
  .mp-bar { height: 6px; }
  .mp-bar::before { top: -14px; bottom: -14px; }
  .mp-bar-thumb { width: 12px; height: 12px; }
  /* App 原生 page 模式：底部再往上抬一点，避开系统手势条 */
  .mp-root.native.page .mp-np { padding-bottom: calc(var(--mp-bottom-inset, 0px) + 12px); }
  .mp-np-controls .mp-progress { max-width: 100%; }
  .mp-np-controls .mp-icon { width: 30px; height: 30px; }
  /* 手机竖屏：进度条右侧的收起按钮，以及精简时只隐藏参数排 */
  .mp-np-collapse { display: inline-grid; }
  .mp-np.compact .mp-ctrl-left,
  .mp-np.compact .mp-ctrl-right { display: none; }
  .mp-controls.big {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    row-gap: 6px;
    column-gap: 4px;
    max-width: 100%;
  }
  .mp-ctrl-center { order: -1; flex: 0 0 100%; justify-content: center; gap: 18px; }
  /* 参数行左右两组合并成同级图标，整行 space-between 均分，不留中间空档 */
  .mp-ctrl-left,
  .mp-ctrl-right { display: contents; }
  .mp-ctrl-left .mp-icon,
  .mp-ctrl-right .mp-icon { width: 30px; height: 30px; }
  .mp-cast-long { display: none; }
  .mp-cast-short { display: inline; max-width: 74px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mp-cast-pill { height: 28px; padding: 0 9px; gap: 5px; font-size: 10.5px; }
  .mp-cast-pill em { display: none; }
  .mp-cast-panel { left: 50%; right: auto; transform: translateX(-50%); width: calc(100vw - 28px); max-width: 380px; }
  .mp-cast-row { position: static; }
  /* 底部播放条的「播放输出」弹层：手机上居中，避免从左侧投送图标向左展开时出屏 */
  .mp-bar-cast { position: static; }
  .mp-bar-cast-pop {
    left: 50%;
    right: auto;
    transform: translateX(-50%);
    width: min(calc(100% - 24px), 380px);
    max-width: none;
  }
  .mp-lyric-capsule { height: auto; }
  .mp-capsule-seg { height: 22px; padding: 0 8px; font-size: 10.5px; }
  .mp-queue { width: min(88vw, 340px); }
  .mp-vol-pop { bottom: calc(100% + 12px); }
  .mp-cover-picker { inset: 46px 12px calc(var(--mp-bottom-inset, 0px) + 16px); }
  .mp-playlist-picker { inset: 46px 12px calc(var(--mp-bottom-inset, 0px) + 16px); }
  .mp-playlist-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .mp-album-card, .mp-album-cover { width: 92px; }
  .mp-album-cover { height: 92px; }
  .mp-netease-login { padding: 16px; }
  .mp-qr-box { width: 180px; height: 180px; }
  .mp-group-head { font-size: 12.5px; }
  .mp-netease-user img, .mp-netease-user .mp-avatar-letter { width: 36px; height: 36px; font-size: 14px; }
  .mp-daily-covers img, .mp-daily-covers .mp-track-cover-ph { width: 46px; height: 46px; }
  .mp-daily-covers img + img { margin-left: -16px; }
  .mp-daily-info b { font-size: 13px; }
  .mp-match-item { grid-template-columns: 56px minmax(0, 1fr); align-items: start; }
  .mp-match-cover { width: 56px; height: 56px; }
  .mp-match-actions { grid-column: 1 / -1; flex-direction: row; justify-content: flex-end; }
  .mp-preview-head { flex-wrap: wrap; gap: 6px; padding: 10px 12px; }
  .mp-preview-head b { flex: 1 0 100%; }
  .mp-preview-head .mp-preview-apply { margin-left: auto; }
  .mp-preview-body { min-height: 0; }
}


/* 队列 */
.mp-queue {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  width: 320px;
  display: flex;
  flex-direction: column;
  border-left: 1px solid var(--mp-line);
  background: rgba(11, 12, 18, 0.97);
  transform: translateX(102%);
  transition: transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mp-queue.open { transform: none; }
.mp-queue-head { display: flex; align-items: center; gap: 9px; padding: 14px 14px 4px; }
.mp-queue-hint { padding: 0 14px 10px; font-size: 9.5px; color: rgba(255, 255, 255, 0.34); }
.mp-queue-head b { font-size: 13px; }
.mp-queue-head span { font-size: 11px; color: var(--mp-dim2); }
.mp-queue-head .mp-icon { margin-left: auto; }
.mp-queue-list { flex: 1; overflow-y: auto; padding: 4px 8px 12px; }
.mp-queue-collapse {
  flex: none;
  margin: 8px 12px 14px;
  height: 34px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.6);
  font-size: 11.5px;
  cursor: pointer;
}
.mp-queue-collapse:hover { background: rgba(255, 255, 255, 0.1); color: #fff; }

.mp-track-menu {
  position: absolute;
  z-index: 90;
  width: 190px;
  padding: 6px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  background: rgba(14, 15, 22, 0.98);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.6);
  opacity: 0;
  pointer-events: none;
}
.mp-track-menu.ready { opacity: 1; pointer-events: auto; transition: opacity 0.1s ease; }
.mp-track-menu button {
  display: block;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.72);
  font-size: 11.5px;
  text-align: left;
  cursor: pointer;
}
.mp-track-menu button:hover, .mp-track-menu button:active { background: rgba(255, 255, 255, 0.08); color: #fff; }

.mp-detail-modal {
  position: absolute;
  inset: 0;
  z-index: 91;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.62);
}
.mp-detail-card {
  width: min(560px, 100%);
  max-height: 82%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--mp-line);
  border-radius: 16px;
  background: rgba(16, 17, 25, 0.99);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.7);
}
.mp-detail-head { display: flex; align-items: center; padding: 14px 16px; border-bottom: 1px solid var(--mp-line); }
.mp-detail-head b { flex: 1; font-size: 13px; }
.mp-detail-head .mp-icon { margin-left: auto; }

/* ---- 调音（均衡器） ---- */
.mp-eq-card {
  width: min(760px, 100%);
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  padding-bottom: 12px;
  border: 1px solid var(--mp-line);
  border-radius: 16px;
  background: rgba(16, 17, 25, 0.99);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.7);
}
.mp-eq-tip { margin: 8px 16px 0; font-size: 11.5px; line-height: 1.5; color: rgba(255, 255, 255, 0.45); }
.mp-eq-presets { display: flex; flex-wrap: wrap; gap: 6px; max-height: 76px; overflow-y: auto; margin: 10px 16px 0; }
.mp-eq-chip { padding: 4px 10px; border-radius: 999px; font-size: 12px; cursor: pointer; color: rgba(255, 255, 255, 0.72); background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); }
.mp-eq-chip.on { color: #fff; background: rgba(139, 92, 246, 0.28); border-color: rgba(139, 92, 246, 0.6); }
.mp-eq-empty { font-size: 12px; color: rgba(255, 255, 255, 0.38); }
.mp-eq-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 12px 16px 0; }
.mp-eq-name { flex: 1 1 140px; min-width: 120px; padding: 7px 10px; border-radius: 9px; font-size: 13px; color: #fff; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12); outline: none; }
.mp-eq-name:focus { border-color: rgba(139, 92, 246, 0.65); }
.mp-eq-counts { display: flex; flex-wrap: wrap; gap: 4px; }
.mp-eq-count { padding: 4px 8px; border-radius: 8px; font-size: 11.5px; cursor: pointer; color: rgba(255, 255, 255, 0.6); background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); }
.mp-eq-count.on { color: #fff; background: rgba(139, 92, 246, 0.28); border-color: rgba(139, 92, 246, 0.6); }
.mp-eq-bands { display: flex; gap: 2px; overflow-x: auto; margin: 10px 16px 0; padding: 6px 2px 4px; }
.mp-eq-band { flex: 0 0 auto; min-width: 34px; display: flex; flex-direction: column; align-items: center; gap: 4px; }
.mp-eq-db { font-size: 10px; color: rgba(255, 255, 255, 0.5); font-variant-numeric: tabular-nums; }
.mp-eq-freq { font-size: 10px; color: rgba(255, 255, 255, 0.4); }
.mp-eq-slider { position: relative; width: 28px; height: 132px; }
.mp-eq-slider input { position: absolute; left: 50%; top: 50%; width: 132px; height: 28px; margin: 0; transform: translate(-50%, -50%) rotate(-90deg); accent-color: #8b5cf6; }
.mp-eq-foot { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 16px 0; }
.mp-eq-auto { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 6px 16px 0; }
.mp-eq-auto-hint { font-size: 11px; color: rgba(255, 255, 255, 0.42); }
.mp-eq-btn { padding: 6px 12px; border-radius: 9px; font-size: 12px; cursor: pointer; color: rgba(255, 255, 255, 0.75); background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); }
.mp-eq-btn.on { color: #fff; background: rgba(34, 197, 94, 0.2); border-color: rgba(34, 197, 94, 0.5); }
.mp-eq-btn.primary { margin-left: auto; color: #fff; background: rgba(139, 92, 246, 0.32); border-color: rgba(139, 92, 246, 0.65); }
.mp-eq-btn:disabled { opacity: 0.5; cursor: default; }
.mp-track-menu button:disabled { opacity: 0.45; cursor: default; }
.mp-cast-info-sub { margin: 2px 0 10px; font-size: 11px; color: var(--mp-dim2); }
.mp-cast-info-section { margin-top: 14px; }
.mp-cast-info-section > b { display: block; font-size: 11.5px; color: var(--mp-dim); }
.mp-cast-formats { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.mp-cast-formats span {
  padding: 3px 9px;
  border: 1px solid rgba(139, 92, 246, 0.35);
  border-radius: 6px;
  background: rgba(139, 92, 246, 0.12);
  font-size: 10.5px;
  color: #ddd6fe;
}
.mp-cast-info-section p { margin-top: 6px; font-size: 11.5px; color: var(--mp-text); }
.mp-cast-info-section .mp-cast-info-empty,
.mp-cast-info-section .mp-cast-info-note { margin-top: 6px; font-size: 10.5px; color: var(--mp-dim2); }
.mp-detail-grid { overflow-y: auto; padding: 8px 16px 16px; -webkit-overflow-scrolling: touch; }
.mp-detail-row { display: flex; gap: 14px; padding: 8px 0; border-bottom: 1px solid rgba(255, 255, 255, 0.05); }
.mp-detail-row span { flex: none; width: 58px; color: var(--mp-dim2); font-size: 11px; }
.mp-detail-row b { flex: 1; min-width: 0; font-size: 11.5px; font-weight: 500; color: var(--mp-text); word-break: break-all; }

/* 手动插入歌曲 */
.mp-insert-card {
  width: min(520px, 100%);
  max-height: 82%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--mp-line);
  border-radius: 16px;
  background: rgba(16, 17, 25, 0.99);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.7);
}
.mp-insert-search { display: flex; align-items: center; gap: 8px; padding: 12px 16px; border-bottom: 1px solid var(--mp-line); }
.mp-insert-search input {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--mp-line);
  border-radius: 8px;
  background: var(--mp-panel);
  color: var(--mp-text);
  font-size: 12px;
  outline: 0;
}
.mp-insert-search input:focus { border-color: rgba(139, 92, 246, 0.55); }
.mp-insert-search .mp-primary { margin-top: 0; height: 32px; padding: 0 14px; }
.mp-insert-list { flex: 1; overflow-y: auto; padding: 6px 8px 10px; -webkit-overflow-scrolling: touch; }
.mp-insert-add { flex: none; font-size: 10.5px; color: #c4b5fd; }

.mp-toast {
  position: absolute;
  left: 50%;
  bottom: 88px;
  z-index: 40;
  padding: 8px 15px;
  border: 1px solid var(--mp-line);
  border-radius: 9px;
  background: rgba(24, 25, 34, 0.96);
  font-size: 12px;
  opacity: 0;
  transform: translate(-50%, 8px);
  transition: 0.22s;
  pointer-events: none;
}
.mp-toast.show { opacity: 1; transform: translate(-50%, 0); }

/* 竖屏弹窗模式下覆盖 PC 的固定宽度 */
@media (max-width: 760px) and (orientation: portrait) {
  .dialog .mp-side { width: 100%; padding: 6px 8px; }
  .dialog .mp-nav { padding: 7px 11px; }
  .dialog .mp-top { height: auto; padding: 8px 10px; }
  .dialog .mp-player-left { width: auto; }
  .dialog .mp-player-right { width: auto; }
  .dialog .mp-np-body { gap: 6px; padding: 2px 12px 0; }
  .dialog .mp-np-controls { padding: 0 10px 16px; }
  .dialog .mp-np-side h2 { font-size: 19px; }
  .mp-queue { width: min(88vw, 340px); }
  .mp-cast-panel { width: calc(100vw - 28px); }
}

/* 手机 PC 模式（浏览器桌面网站模式）：保持电脑布局，弹窗与侧边栏都压成接近 16:9 并垂直居中 */
@media (pointer: coarse) and (orientation: portrait) and (min-width: 761px) {
  .mp-root.dialog,
  .mp-root.page {
    --mp-pc-h: min(calc(92vw * 0.5625), 540px, calc(100dvh - 96px));
    height: var(--mp-pc-h);
    min-height: 400px;
  }
  /* 侧边栏没有弹窗外壳，用外边距把它压到上下居中 */
  .mp-root.page {
    margin-top: max(0px, calc((100dvh - 96px - var(--mp-pc-h)) / 2));
    margin-bottom: auto;
  }
}
</style>
