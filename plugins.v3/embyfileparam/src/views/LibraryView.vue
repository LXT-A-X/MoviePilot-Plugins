<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import api from '../api/client.js'
import Icon from '../components/Icon.vue'
import StreamTracks from '../components/StreamTracks.vue'

const props = defineProps({
  api: { type: Object, default: () => ({}) },
  target: { type: String, default: '' },
  refreshKey: { type: Number, default: 0 },
  initialConfig: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['action', 'notify'])

/* ── state ── */
const items = ref([])
const total = ref(0)
const washMap = ref({})
const libraryRules = ref({})
const selected = ref(null)
const agg = ref(null)
const poster = ref('')
const backdrop = ref('')
const logo = ref('')
const versionIdx = ref(0)
const seasonIdx = ref(0)
const expandedEp = ref('')
const epDetail = ref(null)
const streamsOpen = ref(true)
const loading = ref(false)
const loadingAgg = ref(false)
const scanning = ref(false)
const scanProgress = ref(0)
const scanDone = ref(false)
const scanAt = ref('')
let scanTimer = null
let scanTimeout = null
const submitting = ref(false)
const serverSkey = ref('')
const search = ref('')
const typeFilter = ref('')
const statusFilter = ref('all')
const listMode = ref('all') // all | wash | skip
const libraryFilter = ref('')
const skipped = ref(new Set())
const showLibRules = ref(false)
const libRules = ref({})
const activeLib = ref('')
const libMatchMode = ref('params')
const ruleGroups = ref([])
const ruleDraft = ref(newRuleDraft())
const showTarget = ref(false)
const targetForm = ref({ maxRes: 'auto', hdr: 'any', audio: 'any', minBitrate: 0, zhSub: false, maxOnly1080: false })
const showSub = ref(false)
const subKeyword = ref('')
const subTab = ref('basic')
const subScope = ref('season')
const subForm = ref({ total_episode: 1, start_episode: 0, quality: '', resolution: '', effect: '', site: '', downloader: '', save_path: '', wash: true, best_version_full: false, search_imdbid: true, include: '', exclude: '', filter_groups: '', episode_group: '', season: '', media_category: '', custom_words: '' })
const subRule = ref('')
const autoSub = ref(false)
const filterOpen = ref(false)
const epFilterOpen = ref(false)
const collapsed = ref(new Set())
const mobileDetail = ref(false)

function showMobileDetail(it) {
  mobileDetail.value = true
  selectItem(it)
}
function backToMobileList() {
  mobileDetail.value = false
}

const libModes = [{ title: '跟随全局', value: 'global' }, { title: 'MP 规则组', value: 'mp' }, { title: '自定义参数', value: 'custom' }]
const libRes = [{ title: '不限', value: 'any' }, { title: '2160p', value: '2160p' }, { title: '1080p', value: '1080p' }, { title: '720p', value: '720p' }]
const libAudio = [{ title: '不限', value: 'any' }, { title: '5.1', value: '51' }, { title: 'Atmos', value: 'atmos' }]

/* ── helpers ── */
const hdrShort = h => (h === 'DolbyVision' ? 'DV' : (h || 'SDR'))
const isZh = s => /中文|简体|繁体|粤语|国语|普通话/.test(String(s || ''))
const fmtSize = n => {
  const v = Number(n) || 0
  return v >= 1024 ** 3 ? (v / 1024 ** 3).toFixed(1) + ' GB' : v ? (v / 1024 ** 2).toFixed(0) + ' MB' : '—'
}
const fmtRate = n => {
  const v = Number(n) || 0
  return v >= 1e6 ? (v / 1e6).toFixed(1) + ' Mbps' : v ? Math.round(v / 1000) + ' Kbps' : '—'
}
const resClass = (w, h) => (Number(h) >= 2000 ? '2160p' : Number(h) >= 1000 ? '1080p' : Number(h) >= 700 ? '720p' : Number(h) ? '480p' : '')
const titleOf = it => it.title || it.name || '未命名'

function withServer() {
  if (serverSkey.value) return true
  return false
}
async function ensureServer() {
  if (serverSkey.value) return true
  try {
    const st = await api.get(props.api, '/status')
    const s = st?.servers?.[0]
    if (s?.skey) { serverSkey.value = s.skey; return true }
  } catch (e) { /* ignore */ }
  return false
}

/* ── data loads ── */
async function load() {
  if (!(await ensureServer())) return
  loading.value = true
  try {
    const [r, cfg] = await Promise.all([
      api.post(props.api, '/items', { server_id: serverSkey.value, page: 1, size: 5000 }),
      api.get(props.api, '/config').catch(() => ({})),
    ])
    libraryRules.value = cfg?.library_rules || {}
    items.value = r?.items || []
    total.value = Number(r?.total || items.value.length)
    if (!selected.value && items.value.length) selectItem(items.value[0])
  } catch (e) { emit('notify', e.message || '加载失败') }
  finally { loading.value = false }
}
async function clearDatabase() {
  if (!window.confirm('确定重置数据库？会清空本地索引，之后需要重新扫描。')) return
  try {
    await api.post(props.api, '/clear_db', {})
    items.value = []
    selected.value = null
    agg.value = null
    washMap.value = {}
    emit('notify', '数据库已重置')
  } catch (e) { emit('notify', e.message || '重置失败') }
}

async function runWash() {
  if (!(await ensureServer())) return
  try {
    const r = await api.post(props.api, '/wash_check', { server_id: serverSkey.value })
    const m = {}
    for (const it of r?.items || []) m[it.item_id] = it
    washMap.value = m
  } catch (e) { emit('notify', e.message || '洗版检查失败') }
}
async function startScan() {
  if (scanning.value) return
  if (!(await ensureServer())) return emit('notify', 'Emby 未连接')
  scanning.value = true
  scanDone.value = false
  scanProgress.value = 0
  if (scanTimer) clearInterval(scanTimer)
  scanTimer = setInterval(() => { scanProgress.value = Math.min(100, scanProgress.value + 5) }, 140)
  try {
    const r = await api.post(props.api, '/scan', { server_id: serverSkey.value, mode: 'full' })
    emit('notify', r?.message || '扫描已开始')
    scanTimeout = setTimeout(async () => {
      try { await load(); await runWash() } finally {
        if (scanTimer) clearInterval(scanTimer)
        scanProgress.value = 100
        scanning.value = false
        scanDone.value = true
        scanAt.value = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      }
    }, 3000)
  } catch (e) { emit('notify', e.message || '扫描启动失败'); scanning.value = false; if (scanTimer) clearInterval(scanTimer) }
}

/* ── detail / mapping ── */
const versionSource = computed(() => {
  const m = agg.value?.movie
  if (!m) return []
  if (Array.isArray(m.versions) && m.versions.length) return m.versions
  return [m]
})
const movie = computed(() => agg.value?.movie || null)
const currentVersion = computed(() => versionSource.value[Math.min(versionIdx.value, Math.max(0, versionSource.value.length - 1))] || null)

function videoOf(x) { return (x && (x.video?.[0] || x.versions?.[0]?.video?.[0] || x.versions?.[0] || x)) || {} }
function resOf(x) { const v = videoOf(x); return resClass(v.width, v.height) || v.res || x?.v_res_class || '—' }
function hdrOf(x) { const v = videoOf(x); return x?.v_hdr || v.hdr || 'SDR' }
function codecOf(x) { const v = videoOf(x); return (x?.v_codec || v.codec || '—').toUpperCase() }
function profileOf(x) { const v = videoOf(x); return x?.v_profile || v.profile || '' }
function bitrateOf(x) { return Number(x?.avg_bitrate || 0) / 1e6 }
function sizeOf(x) { return x?.size || 0 }
function pathOf(x) { return x?.path || '' }
function audioOf(x) {
  const a = x?.audio || x?.versions?.[0]?.audio || []
  return a.map((v, i) => ({
    codec: (v.codec || '—').toUpperCase(),
    profile: v.profile || '',
    ch: v.channels || v.ch || '—',
    channels: Number(v.channels || 0),
    layout: v.layout || '',
    lang: v.language || v.lang || '未知',
    default: !!(v.is_default ?? v.default ?? i === 0),
    external: !!(v.is_external ?? v.external),
    atmos: /atmos/i.test(`${v.title || ''} ${v.codec || ''} ${v.profile || ''}`),
    title: v.title || '',
    bitrate: v.bitrate ? fmtRate(v.bitrate) : '',
    bitrateRaw: Number(v.bitrate || 0),
    sampleRate: Number(v.sample_rate || 0),
  }))
}
function subsOf(x) {
  const s = x?.subtitle || x?.subs || x?.versions?.[0]?.subtitle || []
  return s.map(v => ({
    lang: v.language || v.lang || '未知',
    format: fmtSub(v.codec || v.format),
    title: v.title || '',
    default: !!(v.is_default ?? v.default),
    forced: !!(v.is_forced ?? v.forced),
    hi: !!(v.is_hearing_impaired ?? v.hearing_impaired),
    external: !!(v.is_external ?? v.external),
  }))
}
function fmtSub(f) {
  const s = String(f || '').toUpperCase()
  if (!s) return ''
  if (s.includes('PGS')) return 'PGS'
  if (s.includes('ASS') || s.includes('SSA')) return 'ASS'
  if (s.includes('SRT') || s.includes('SUBRIP')) return 'SRT'
  if (s.includes('VOBSUB') || s.includes('DVDSUB')) return 'VOBSUB'
  if (s.includes('TEXT')) return 'TXT'
  return s
}
function attachmentsOf(x) {
  const a = x?.attachments || x?.versions?.[0]?.attachments || []
  return a.map((v, i) => ({
    name: v.title || (String(v.stype || '') === 'EmbeddedImage' ? `内嵌图片 ${i + 1}` : '附件'),
    codec: (v.codec || '').toUpperCase(),
    size: Number(v.bitrate || 0),
  }))
}
const LANG_NAME = {
  chi: 'Chinese', zho: 'Chinese', cmn: 'Chinese', yue: 'Chinese', wuu: 'Chinese',
  jpn: 'Japanese', eng: 'English', kor: 'Korean', fra: 'French', fre: 'French',
  deu: 'German', ger: 'German', spa: 'Spanish', rus: 'Russian', ita: 'Italian',
  por: 'Portuguese', tha: 'Thai', vie: 'Vietnamese', ind: 'Indonesian',
  ara: 'Arabic', tur: 'Turkish', und: 'Unknown',
}
const langName = l => {
  const k = String(l || '').toLowerCase()
  return LANG_NAME[k] || (k && k.length > 3 ? l : (l || '未知'))
}
const fmtSample = n => (Number(n) ? `${Number(n).toLocaleString('en-US')} Hz` : '—')
function audioTitle(a) {
  const lang = langName(a.lang)
  const layout = a.layout || (a.channels >= 8 ? '7.1' : a.channels >= 6 ? '5.1' : a.channels === 2 ? '2.0' : a.ch ? `${a.ch} ch` : '')
  return `${lang === '未知' ? '' : lang + ' '}${a.codec}${layout ? ' ' + layout : ''}`.trim()
}
function subTitle(s) {
  const lang = langName(s.lang)
  const marks = []
  if (s.default) marks.push('默认')
  marks.push(s.format || '字幕')
  return `${lang === '未知' ? '' : lang + ' '}(${marks.join(' ')})`.trim()
}
const audioCodecMatch = (req, a) => {
  const blob = `${a.codec} ${a.profile} ${a.title}`.toUpperCase().replace(/[- ]/g, '')
  const r = String(req || '').toUpperCase().replace(/[- ]/g, '')
  if (!r) return true
  if (r === 'ATMOS') return blob.includes('ATMOS')
  if (r === 'DTSHD' || r === 'DTSHDMA') return blob.includes('DTS') && (blob.includes('HD') || blob.includes('MA'))
  if (r === 'DTSX') return blob.includes('DTS') && blob.includes('X')
  if (r === 'TRUEHD') return blob.includes('TRUEHD')
  if (r === 'EAC3' || r === 'DDP') return blob.includes('EAC3') || blob.includes('DDP') || blob.includes('EC3')
  return blob.includes(r)
}
const channelMatch = (req, a) => {
  const want = String(req || '').toLowerCase().replace('ch', '').replace(/\s/g, '')
  const layout = String(a.layout || '').toLowerCase()
  if (!want) return true
  if (want === '5.1' || want === '51') return layout.includes('5.1') || a.channels === 6
  if (want === '7.1' || want === '71') return layout.includes('7.1') || a.channels === 8
  if (want === '2.0' || want === '20') return layout.includes('2.0') || a.channels === 2
  return layout.includes(want)
}
const subFormatMatch = (req, s) => {
  const norm = f => ({ SUBRIP: 'SRT', SSA: 'ASS', PGSSUB: 'PGS' })[f] || f
  return norm(String(req || '').toUpperCase()) === norm(String(s.format || '').toUpperCase())
}
const hdrNorm = x => {
  const s = String(x || '').trim().toLowerCase()
  if (!s || s === 'sdr') return 'SDR'
  if (s === 'dv' || s.includes('dolby') || s.includes('dovi')) return 'DolbyVision'
  if (s.includes('hdr10+')) return 'HDR10+'
  if (s.includes('hdr10') || s === 'hdr') return 'HDR10'
  if (s === 'hlg') return 'HLG'
  return x
}
/* MP 规则第 1 优先：解析表达式并对照当前条目标签 */
function firstLevelExpr(rule) {
  const parts = String(rule || '').split('>').map(s => s.trim()).filter(Boolean)
  return parts[0] || ''
}
function atomsOf(expr) {
  const out = []
  const re = /[A-Za-z0-9][A-Za-z0-9._-]*/g
  let m
  while ((m = re.exec(String(expr || '')))) {
    if (!out.includes(m[0])) out.push(m[0])
  }
  return out
}
function normAtom(a) {
  const u = String(a || '').toUpperCase()
  const alias = { '2160P': '4K', UHD: '4K', FHD: '1080P', HDR10: 'HDR', HLG: 'HDR',
    DOLBYVISION: 'DV', DOVI: 'DV', 'BLU-RAY': 'BLU', BDRIP: 'BLU', REMUX: 'REMUX',
    'WEB-DL': 'WEB', WEBRIP: 'WEB', HDTV: 'TV', DVDRIP: 'DVD' }
  return alias[u] || u
}
function itemTags(x) {
  const tags = new Set()
  const v = videoOf(x)
  const w = Number(x?.v_width || v.width || 0)
  if (w >= 3820) tags.add('4K')
  else if (w >= 1900) tags.add('1080P')
  else if (w >= 1260) tags.add('720P')
  else if (w >= 680) tags.add('480P')
  else {
    const r = String(resOf(x) || '').toLowerCase()
    if (r.includes('2160') || r.includes('4k')) tags.add('4K')
    else if (r.includes('1080')) tags.add('1080P')
    else if (r.includes('720')) tags.add('720P')
    else if (r.includes('480')) tags.add('480P')
  }
  const fn = String(pathOf(x) || '').toLowerCase()
  if (/blu-?ray|bd[ _-]?remux|蓝光原盘/.test(fn)) tags.add('BLU')
  if (/remux|无损/.test(fn)) tags.add('REMUX')
  if (/web-?dl|webhd|webrip/.test(fn)) tags.add('WEB')
  if (/hdtv/.test(fn)) tags.add('TV')
  if (/dvd-?rip/.test(fn)) tags.add('DVD')
  if (zhSubs(x).length || Number(x?.has_zh_sub || 0)) tags.add('CN')
  const hdr = hdrNorm(hdrOf(x))
  if (hdr && hdr !== 'SDR') {
    tags.add('HDR')
    if (hdr === 'DolbyVision') tags.add('DV')
  }
  if (!tags.has('HDR') && /dolby.?vision|dovi|\bdv\b/.test(fn)) { tags.add('HDR'); tags.add('DV') }
  else if (!tags.has('HDR') && /hdr10|hlg|\bhdr\b/.test(fn)) tags.add('HDR')
  if (!tags.has('CN') && /中字|简中|繁中|chinese|\bchs\b|\bcht\b|简体|繁体/.test(fn)) tags.add('CN')
  return tags
}
function mainAudio(x) { const a = audioOf(x); return a.find(v => v.default) || a[0] || { codec: '—', ch: '', lang: '' } }
function chText(x) {
  const a = mainAudio(x)
  const layout = a.layout || (a.channels >= 8 ? '7.1' : a.channels >= 6 ? '5.1' : a.channels === 2 ? '2.0' : '')
  if (layout) return layout
  return a.ch && a.ch !== '—' ? `${a.ch}ch` : '—'
}
function zhSubs(x) { return subsOf(x).filter(s => isZh(s.lang)) }
function movieTiles(x) {
  if (!x) return []
  const a = mainAudio(x)
  return [
    { i: 'res', c: 'c-video', l: '分辨率', v: resOf(x), s: `${videoOf(x).width || '—'}×${videoOf(x).height || '—'}` },
    { i: 'hdr', c: 'c-hdr', l: '动态范围', v: hdrShort(hdrOf(x)), s: '' },
    { i: 'codec', c: 'c-codec', l: '视频编码', v: codecOf(x), s: profileOf(x) },
    { i: 'bitrate', c: 'c-audio', l: '总码率', v: fmtRate(x?.avg_bitrate || movie.value?.avg_bitrate) || '—', s: '' },
    { i: 'audio', c: 'c-audio', l: '主音轨', v: `${a.codec} ${chText(x)}`, s: `${a.lang} · 共 ${audioOf(x).length} 条` },
    { i: 'sub', c: 'c-sub', l: '字幕', v: `${subsOf(x).length} 条`, s: '' },
  ]
}
function releaseGroupOf(x) {
  const name = (pathOf(x) || '').split('/').pop()
  if (!name) return ''
  const m = name.match(/-([A-Za-z0-9@._]+?)(?:\[[^\]]*\])?\.\w+$/)
  if (m) return m[1]
  const b = name.match(/\[([A-Za-z0-9@._-]{2,})\]\s*$/)
  return b ? b[1] : ''
}
function identifyBasis(x) {
  const name = (pathOf(x) || '').split('/').pop()
  return /(2160|1080|720|4k|hdr|dolby|dv|hevc|h\.?26[45]|av1|atmos|dts|truehd|ac3|aac|flac)/i.test(name) ? '文件名 + 参数' : '仅参数'
}
function movieKV(x) {
  const a = mainAudio(x)
  const zh = zhSubs(x)
  const v = videoOf(x)
  return [
    { i: 'fps', c: 'c-video', k: '帧率', v: `${x?.v_fps || v.fps || '—'} fps` },
    { i: 'depth', c: 'c-video', k: '位深', v: `${x?.v_bitdepth || v.bitdepth || '—'} bit` },
    { i: 'aspect', c: 'c-video', k: '宽高比', v: v.width && v.height ? (v.width / v.height).toFixed(2) : '—' },
    { i: 'ch', c: 'c-audio', k: '声道', v: `${a.ch} ch` },
    { i: 'box', c: 'c-file', k: '封装', v: (x?.container || '—').toUpperCase() },
    { i: 'size', c: 'c-file', k: '体积', v: fmtSize(sizeOf(x)) },
    { i: 'lang', c: 'c-audio', k: '音轨语言', v: [...new Set(audioOf(x).map(a => a.lang))].join(' · ') },
    { i: 'tag', c: 'c-file', k: '发布组', v: releaseGroupOf(x) || '未知（按参数）' },
    { i: 'search', c: 'c-file', k: '识别依据', v: identifyBasis(x) },
  ]
}

/* ── series mapping ── */
const seasons = computed(() => {
  const raw = agg.value?.seasons || []
  return raw.map(s => ({
    no: s.season_no || s.no,
    total: s.episodes?.length || s.total || 0,
    eps: (s.episodes || []).map(ep => ({ ...ep, id: `${selected.value?.item_id}-${s.season_no || s.no}-${ep.episode_no || ep.no}` })),
  }))
})
const currentSeason = computed(() => seasons.value[Math.min(seasonIdx.value, Math.max(0, seasons.value.length - 1))] || null)
/* 季内筛选：搜索 + 全部 / 需洗 / 正常 */
const epSearch = ref('')
const epFilter = ref('all')
const seasonWashCount = computed(() => (currentSeason.value?.eps || []).filter(epBad).length)
const seasonOkCount = computed(() => Math.max(0, (currentSeason.value?.eps || []).length - seasonWashCount.value))
const filteredEps = computed(() => {
  let eps = currentSeason.value?.eps || []
  if (epFilter.value === 'wash') eps = eps.filter(epBad)
  else if (epFilter.value === 'ok') eps = eps.filter(ep => !epBad(ep))
  const q = epSearch.value.trim().toLowerCase()
  if (q) eps = eps.filter(ep => `${ep.episode_no} ${ep.title || ''}`.toLowerCase().includes(q))
  return eps
})
const seriesStats = computed(() => {
  const all = seasons.value.flatMap(s => s.eps)
  const totalEps = all.length
  const fourK = all.filter(e => resOf(e) === '2160p').length
  const hdr = all.filter(e => hdrOf(e) !== 'SDR').length
  const hevc = all.filter(e => codecOf(e) === 'HEVC').length
  const audio5 = all.filter(e => audioOf(e).some(a => /5\.1|7\.1|Atmos/i.test(a.ch))).length
  const zh = all.filter(e => zhSubs(e).length).length
  const avg = all.length ? (all.reduce((n, e) => n + bitrateOf(e), 0) / all.length) : 0
  const subs = all.reduce((n, e) => n + subsOf(e).length, 0)
  return { total: totalEps, fourK, hdr, hevc, audio5, zh, subs, avg: avg.toFixed(1) }
})
const seriesMainAudio = computed(() => {
  const counts = {}
  for (const s of seasons.value) for (const e of s.eps) {
    const a = mainAudio(e)
    const k = `${a.codec || '—'} ${a.ch || ''}`.trim()
    counts[k] = (counts[k] || 0) + 1
  }
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1])
  return entries.length ? { label: entries[0][0], count: entries[0][1] } : { label: '—', count: 0 }
})
function fieldOf(x, k) { return x?.[k] ?? movie.value?.[k] ?? '' }
function videoParams(x) {
  const v = videoOf(x)
  const w = fieldOf(x, 'v_width') || v.width || 0
  const h = fieldOf(x, 'v_height') || v.height || 0
  const fps = fieldOf(x, 'v_fps') || v.fps || 0
  const a = mainAudio(x)
  const aspect = w && h ? (Math.abs(w / h - 16 / 9) < 0.05 ? '16:9' : `${(w / h).toFixed(2)}`) : '—'
  const colorPrim = fieldOf(x, 'v_color_primaries') || v.color_primaries || '—'
  const colorSpace = fieldOf(x, 'v_color_space') || v.color_space || '—'
  const colorTransfer = fieldOf(x, 'v_color_transfer') || v.color_transfer || '—'
  return [
    { k: '配置', v: profileOf(x) || '—' },
    { k: '等级', v: fieldOf(x, 'v_level') || '—' },
    { k: '宽高比', v: aspect },
    { k: '隔行', v: Number(fieldOf(x, 'v_interlaced')) ? '是' : '否' },
    { k: '帧率', v: fps ? `${fps}` : '—' },
    { k: '位深度', v: `${fieldOf(x, 'v_bitdepth') || v.bitdepth || '—'} bit` },
    { k: '像素格式', v: fieldOf(x, 'v_pixfmt') || v.pixfmt || '—' },
    { k: '基色', v: colorPrim || '—' },
    { k: '色域', v: colorSpace || '—' },
    { k: '色彩转换', v: colorTransfer || '—' },
    { k: '参考帧', v: fieldOf(x, 'v_ref_frames') || '—' },
    { k: '声道', v: `${a.ch || '—'} ch` },
    { k: '封装', v: (x?.container || '—').toUpperCase() },
    { k: '体积', v: fmtSize(sizeOf(x)) },
    { k: '音轨语言', v: [...new Set(audioOf(x).map(x => x.lang))].join(' · ') || '未知' },
    { k: '发布组', v: releaseGroupOf(x) || '未知' },
    { k: '识别依据', v: identifyBasis(x) },
  ]
}

function epBad(ep) {
  const it = selected.value
  const w = it ? washMap.value[it.item_id] : null
  if (!w) return false
  return (w.detail || []).some(d => Number(d.season) === Number(currentSeason.value?.no) && Number(d.no) === Number(ep.episode_no || ep.no))
}

/* ── list ── */
const groups = computed(() => {
  const q = search.value.trim().toLowerCase()
  const m = {}
  for (const it of items.value) {
    if (typeFilter.value && it.type !== typeFilter.value) continue
    const bad = !!washMap.value[it.item_id]
    const skippedIt = skipped.value.has(it.item_id)
    if (statusFilter.value === 'wash' && !bad) continue
    if (statusFilter.value === 'keep' && (bad || skippedIt)) continue
    if (statusFilter.value === 'skip' && !skippedIt) continue
    const lib = it.library_name || (it.type === 'Series' ? '剧集库' : '电影库')
    if (libraryFilter.value && lib !== libraryFilter.value) continue
    if (q && !titleOf(it).toLowerCase().includes(q)) continue
    if (listMode.value === 'wash' && !washMap.value[it.item_id]) continue
    if (listMode.value === 'skip' && !skipped.value.has(it.item_id)) continue
    m[lib] = m[lib] || []
    m[lib].push(it)
  }
  return m
})
const libraryOptions = computed(() => [...new Set(items.value.map(it => it.library_name || (it.type === 'Series' ? '剧集库' : '电影库')))].sort())
const counts = computed(() => {
  let wash = 0, skip = 0
  for (const it of items.value) {
    if (skipped.value.has(it.item_id)) skip++
    else if (washMap.value[it.item_id]) wash++
  }
  return { wash, keep: items.value.length - wash - skip, skip }
})
const washInfo = computed(() => selected.value ? washMap.value[selected.value.item_id] : null)
const mpLevels = computed(() => Array.isArray(washInfo.value?.levels) ? washInfo.value.levels : [])
const isBad = it => !!(it && washMap.value[it.item_id])
const isSkip = it => !!(it && skipped.value.has(it.item_id))

function toggleGroup(lib) {
  const s = new Set(collapsed.value)
  if (s.has(lib)) s.delete(lib); else s.add(lib)
  collapsed.value = s
}
function selectItem(it) {
  selected.value = it
  agg.value = null
  versionIdx.value = 0
  seasonIdx.value = 0
  expandedEp.value = ''
  streamsOpen.value = true
  poster.value = ''
  backdrop.value = ''
  logo.value = ''
  loadAggregate(it)
}
async function loadAggregate(it) {
  if (!it) return
  loadingAgg.value = true
  try {
    const body = { server_id: serverSkey.value, item_id: it.item_id }
    if (it.type === 'Series') body.series_id = it.item_id
    let r = await api.post(props.api, '/aggregate', body)
    if (it.type === 'Series' && !(r?.seasons || []).some(s => (s.episodes || []).length)) {
      try {
        const er = await api.post(props.api, '/items', { server_id: serverSkey.value, series_id: it.item_id, size: 100 })
        const eps = (er?.items || []).filter(e => e.type === 'Episode')
        const map = {}
        for (const e of eps) {
          const sn = e.season_no || 0
          map[sn] = map[sn] || { season_no: sn, episodes: [] }
          map[sn].episodes.push(e)
        }
        r = { ...(r || {}), seasons: Object.values(map) }
      } catch (e) { /* keep aggregate */ }
    }
    agg.value = r || null
    if (it.type === 'Series') {
      expandedEp.value = ''
    }
    loadImages(it)
  } catch (e) { emit('notify', e.message || '详情加载失败') }
  finally { loadingAgg.value = false }
}
async function loadImages(it) {
  let posterUrl = ''
  try {
    const p = await api.post(props.api, '/poster', { server_id: serverSkey.value, item_id: it.item_id, image_type: 'Primary', max_width: 300, max_height: 450 })
    posterUrl = p?.data_url || ''
    poster.value = posterUrl
  } catch (e) { poster.value = '' }
  try {
    const b = await api.post(props.api, '/poster', { server_id: serverSkey.value, item_id: it.item_id, image_type: 'Backdrop', max_width: 900, max_height: 506 })
    const bUrl = b?.data_url || ''
    backdrop.value = bUrl && bUrl !== posterUrl ? bUrl : ''
  } catch (e) { backdrop.value = '' }
  if (!backdrop.value) {
    try {
      const th = await api.post(props.api, '/poster', { server_id: serverSkey.value, item_id: it.item_id, image_type: 'Thumb', max_width: 900, max_height: 506 })
      const thUrl = th?.data_url || ''
      if (thUrl && thUrl !== posterUrl) backdrop.value = thUrl
    } catch (e) { /* no thumb */ }
  }
  try {
    const l = await api.post(props.api, '/poster', { server_id: serverSkey.value, item_id: it.item_id, image_type: 'Logo', max_width: 360, max_height: 100 })
    logo.value = l?.data_url || ''
  } catch (e) { logo.value = '' }
}

function toggleSkip(it) {
  const s = new Set(skipped.value)
  if (s.has(it.item_id)) s.delete(it.item_id); else s.add(it.item_id)
  skipped.value = s
}
function setListMode(mode) { listMode.value = listMode.value === mode ? 'all' : mode }

/* ── subscribe ── */
function openSubscribe() {
  if (!selected.value) return
  subKeyword.value = titleOf(selected.value)
  const eps = selected.value.type === 'Series' ? (seasons.value || []).reduce((n, s) => n + (s.eps?.length || 0), 0) : 1
  subForm.value = { total_episode: eps, start_episode: 0, quality: '', resolution: '', effect: '', site: '', downloader: '', save_path: '', wash: true, best_version_full: false, search_imdbid: true, include: '', exclude: '', filter_groups: '', episode_group: '', season: '', media_category: '', custom_words: '' }
  subTab.value = 'basic'
  subScope.value = 'season'
  showSub.value = true
}
async function confirmSubscribe() {
  if (!selected.value) return
  submitting.value = true
  try {
    const body = { server_id: serverSkey.value, item_id: selected.value.item_id, ...subForm.value }
    if (selected.value.type === 'Series') {
      if (subScope.value === 'series') {
        body.seasons = (seasons.value || []).map(s => ({ season: s.no, total: s.eps.length, episodes: s.eps.map(e => e.episode_no) }))
      } else if (currentSeason.value) {
        body.seasons = [{ season: currentSeason.value.no, total: currentSeason.value.eps.length, episodes: currentSeason.value.eps.filter(epBad).map(e => e.episode_no) }]
      }
    }
    const r = await api.post(props.api, '/subscribe', body)
    emit('notify', r?.message || '已添加订阅')
    showSub.value = false
    emit('action')
  } catch (e) { emit('notify', e.message || '订阅失败') }
  finally { submitting.value = false }
}
async function subscribeSeason(s) {
  if (!selected.value) return
  submitting.value = true
  try {
    const r = await api.post(props.api, '/subscribe', {
      server_id: serverSkey.value, item_id: selected.value.item_id,
      seasons: [{ season: s.no, episodes: s.eps.filter(epBad).map(e => e.episode_no || e.no), total: s.eps.length }],
    })
    emit('notify', r?.message || '已添加本季订阅')
    emit('action')
  } catch (e) { emit('notify', e.message || '订阅失败') }
  finally { submitting.value = false }
}

/* ── library rules ── */
const ruleOptions = computed(() => ruleGroups.value.map(g => ({ title: g.name || g.rule || g, value: g.rule || g.name || g })))
function emptyCustom() {
  return {
    resolution: 'any', fps: 0, hdr: 'any', audio: 'any', min_bitrate: 0, zh_sub: false,
    sub_format: 'any', channels: 'any', codec: 'any', audio_codec: 'any',
    match_mode: 'params', file_include: '', file_exclude: '', file_ext: '', file_regex: '',
  }
}
function libCfg(name) {
  let v = libRules.value[name]
  if (typeof v === 'string') v = { mode: 'mp', rule: v }
  if (!v || typeof v !== 'object') v = { mode: 'global' }
  if (!v.mode) v.mode = 'global'
  if (!v.custom || typeof v.custom !== 'object') v.custom = emptyCustom()
  else {
    const def = emptyCustom()
    for (const k in def) if (!(k in v.custom)) v.custom[k] = def[k]
  }
  libRules.value[name] = v
  return v
}
function newRuleDraft() {
  return {
    resolution: '不限', fps: '', hdr: '不限', audioCodec: '不限', channels: '不限',
    minBitrate: '', zhSub: '不限', subFormat: '不限', codec: '不限',
    fileInclude: '', fileExclude: '', fileExt: '', fileRegex: '',
  }
}
function loadDraft() {
  if (!activeLib.value) return
  const c = libCfg(activeLib.value).custom || {}
  const nz = (v, fallback) => (v && v !== 'any' ? v : fallback)
  const legacyAudio = String(c.audio || 'any')
  ruleDraft.value = {
    resolution: nz(c.resolution, '不限'),
    fps: Number(c.fps) > 0 ? String(c.fps) : '',
    hdr: nz(c.hdr, '不限'),
    audioCodec: nz(c.audio_codec, legacyAudio === 'atmos' ? 'Atmos' : '不限'),
    channels: nz(c.channels, legacyAudio === '51' ? '5.1' : legacyAudio === '71' ? '7.1' : '不限'),
    minBitrate: Number(c.min_bitrate) > 0 ? String(c.min_bitrate) : '',
    zhSub: c.zh_sub ? '必须' : '不限',
    subFormat: nz(c.sub_format, '不限'),
    codec: nz(c.codec, '不限'),
    fileInclude: c.file_include || '',
    fileExclude: c.file_exclude || '',
    fileExt: c.file_ext || '',
    fileRegex: c.file_regex || '',
  }
}
function switchLib(name) {
  activeLib.value = name
  const c = libCfg(name).custom || {}
  libMatchMode.value = c.match_mode === 'filename' ? 'filename' : 'params'
  loadDraft()
}
const activeLibCfg = computed(() => {
  const v = activeLib.value ? libRules.value[activeLib.value] : null
  return v && typeof v === 'object' ? v : { mode: 'custom', rule: '', custom: emptyCustom() }
})
function applyDraft() {
  if (!activeLib.value) return
  const d = ruleDraft.value
  const v = libCfg(activeLib.value)
  if (v.mode !== 'mp') v.mode = 'custom'
  v.custom = {
    ...(v.custom || {}),
    match_mode: libMatchMode.value,
    resolution: d.resolution === '不限' ? 'any' : d.resolution,
    fps: Number(d.fps) || 0,
    hdr: d.hdr === '不限' ? 'any' : d.hdr,
    audio_codec: d.audioCodec === '不限' ? 'any' : d.audioCodec,
    audio: 'any',
    channels: d.channels === '不限' ? 'any' : d.channels,
    min_bitrate: Number(d.minBitrate) || 0,
    zh_sub: d.zhSub === '必须',
    sub_format: d.subFormat === '不限' ? 'any' : d.subFormat,
    codec: d.codec === '不限' ? 'any' : d.codec,
    file_include: d.fileInclude || '',
    file_exclude: d.fileExclude || '',
    file_ext: d.fileExt || '',
    file_regex: d.fileRegex || '',
  }
}
const ruleSummary = computed(() => {
  const d = ruleDraft.value
  if (libMatchMode.value === 'filename') {
    const bits = []
    if (d.fileInclude) bits.push(`含 ${d.fileInclude}`)
    if (d.fileExclude) bits.push(`排除 ${d.fileExclude}`)
    if (d.fileExt) bits.push(`扩展名 ${d.fileExt}`)
    if (d.fileRegex) bits.push('正则')
    return bits.length ? bits.join(' · ') : '未设置文件名规则（不做筛选）'
  }
  const cfg = activeLib.value ? libRules.value[activeLib.value] : null
  if (cfg && cfg.mode === 'mp') return `MP 规则组：${cfg.rule || '跟随全局'} · 取第 1 优先`
  const bits = []
  if (d.resolution !== '不限') bits.push(d.resolution + '画质')
  if (Number(d.fps) > 0) bits.push(d.fps + '帧率')
  if (d.hdr !== '不限') bits.push(d.hdr + '动态范围')
  if (d.audioCodec !== '不限') bits.push(d.audioCodec)
  if (d.channels !== '不限') bits.push(d.channels + '声道')
  if (Number(d.minBitrate) > 0) bits.push('≥' + d.minBitrate + ' Mbps')
  if (d.zhSub === '必须') bits.push('中字')
  if (d.subFormat !== '不限') bits.push(d.subFormat + '字幕')
  if (d.codec !== '不限') bits.push(d.codec)
  return bits.length ? '目标：' + bits.join(' · ') : '未设置参数（不做筛选）'
})
async function openLibRules() {
  try {
    const [cfg, rules] = await Promise.all([api.get(props.api, '/config'), api.get(props.api, '/wash_rules')])
    const raw = cfg?.library_rules || {}
    const norm = {}
    for (const k in raw) {
      const v = raw[k]
      norm[k] = typeof v === 'string'
        ? { mode: 'mp', rule: v, custom: { ...emptyCustom(), match_mode: 'params' } }
        : { mode: v?.mode || 'global', rule: v?.rule || '', custom: { ...emptyCustom(), ...(v?.custom || {}) } }
    }
    libRules.value = norm
    ruleGroups.value = rules?.all || rules?.rules || []
    const first = selected.value?.library_name || libraryOptions.value[0] || ''
    activeLib.value = first
    if (first) {
      const _c = libCfg(first).custom || {}
      libMatchMode.value = _c.match_mode === 'filename' ? 'filename' : 'params'
      loadDraft()
    }
    showLibRules.value = true
  } catch (e) { emit('notify', e.message || '洗版规则读取失败') }
}
async function openTarget() {
  if (!selected.value) return
  const lib = selected.value.library_name || (selected.value.type === 'Series' ? '剧集库' : '电影库')
  try {
    const cfg = await api.get(props.api, '/config')
    const lr = (cfg?.library_rules || {})[lib]
    const c = (lr && typeof lr === 'object' && lr.custom) || {}
    targetForm.value = {
      maxRes: c.resolution && c.resolution !== 'any' ? c.resolution : 'auto',
      hdr: 'any', audio: c.audio || 'any', minBitrate: Number(c.min_bitrate || 0),
      zhSub: !!c.zh_sub, maxOnly1080: c.resolution === '1080p',
    }
  } catch (e) { /* defaults */ }
  showTarget.value = true
}
async function saveTarget() {
  if (!selected.value) return
  const lib = selected.value.library_name || (selected.value.type === 'Series' ? '剧集库' : '电影库')
  const f = targetForm.value
  const next = { ...(libRules.value || {}) }
  next[lib] = {
    mode: 'custom',
    custom: {
      resolution: f.maxOnly1080 ? '1080p' : (f.maxRes === 'auto' ? 'any' : f.maxRes),
      min_bitrate: Number(f.minBitrate) || 0,
      zh_sub: !!f.zhSub,
      audio: f.audio || 'any',
    },
  }
  try {
    await api.post(props.api, '/config', { library_rules: next })
    libRules.value = next
    showTarget.value = false
    emit('notify', '洗版目标已保存，正在重新判定')
    await runWash()
  } catch (e) { emit('notify', e.message || '保存失败') }
}
async function saveLibRules() {
  try {
    applyDraft()
    await api.post(props.api, '/config', { library_rules: libRules.value })
    showLibRules.value = false
    emit('notify', '洗版规则已保存')
    runWash()
  } catch (e) { emit('notify', e.message || '保存失败') }
}

const currentRule = computed(() => {
  const lib = selected.value?.library_name || (selected.value?.type === 'Series' ? '剧集库' : '电影库')
  const lr = libraryRules.value[lib]
  return lr && typeof lr === 'object' ? lr : null
})
const targetChips = computed(() => {
  const x = selected.value?.type === 'Movie' ? currentVersion.value : currentSeason.value?.eps?.[0]
  if (!x) return []
  const lr = currentRule.value
  if (!lr) return []
  if (lr.mode === 'mp') {
    const expr = firstLevelExpr(lr.rule || '')
    if (!expr) return [{ label: '跟随全局', ok: true }]
    const tags = itemTags(x)
    const chips = atomsOf(expr).map(a => ({ label: a, ok: tags.has(normAtom(a)) }))
    return chips
  }
  if (lr.mode === 'global') return [{ label: '跟随全局', ok: true }]
  const c = lr.custom || {}
  const out = []
  const rank = { '480p': 0, '720p': 1, '1080p': 2, '2160p': 3 }
  if (c.resolution && c.resolution !== 'any') out.push({ label: `${c.resolution}画质`, ok: (rank[resOf(x)] ?? -1) >= (rank[c.resolution] ?? 0) })
  if (Number(c.fps) > 0) out.push({ label: `${c.fps}帧率`, ok: Number(x?.v_fps || videoOf(x).fps || 0) + 0.5 >= Number(c.fps) })
  if (c.hdr && c.hdr !== 'any') out.push({ label: `${c.hdr}动态范围`, ok: hdrNorm(hdrOf(x)) === hdrNorm(c.hdr) })
  if (c.audio_codec && c.audio_codec !== 'any') out.push({ label: c.audio_codec, ok: audioOf(x).some(a => audioCodecMatch(c.audio_codec, a)) })
  if (c.channels && c.channels !== 'any') out.push({ label: `${c.channels}声道`, ok: audioOf(x).some(a => channelMatch(c.channels, a)) })
  else if (c.audio && c.audio !== 'any') {
    const label = c.audio === 'atmos' ? 'Atmos' : c.audio === '71' ? '7.1声道' : '5.1声道'
    const ok = c.audio === 'atmos'
      ? audioOf(x).some(a => a.atmos)
      : audioOf(x).some(a => channelMatch(c.audio === '71' ? '7.1' : '5.1', a))
    out.push({ label, ok })
  }
  if (Number(c.min_bitrate) > 0) out.push({ label: `≥${c.min_bitrate}Mbps`, ok: Number(x?.avg_bitrate || 0) >= Number(c.min_bitrate) * 1e6 })
  if (c.zh_sub) out.push({ label: '中字', ok: zhSubs(x).length > 0 || Number(x?.has_zh_sub || 0) > 0 })
  if (c.sub_format && c.sub_format !== 'any') out.push({ label: c.sub_format, ok: subsOf(x).some(s => subFormatMatch(c.sub_format, s)) })
  if (c.codec && c.codec !== 'any') out.push({ label: c.codec, ok: String(codecOf(x)).toUpperCase() === String(c.codec).toUpperCase() })
  return out
})
const targetHint = computed(() => {
  if (!selected.value) return ''
  if (isSkip(selected.value)) return '已跳过'
  return isBad(selected.value) ? '不正常' : '正常'
})
const status = computed(() => {
  if (!selected.value) return { cls: '', label: '未选择', detail: '' }
  if (isSkip(selected.value)) return { cls: 'skip', label: '已跳过', detail: '不参与洗版' }
  if (isBad(selected.value)) return { cls: 'wash', label: '需洗', detail: (washInfo.value?.reasons || []).slice(0, 2).join(' · ') }
  return { cls: 'keep', label: '达标', detail: '按当前规则达标' }
})

onMounted(async () => { await ensureServer(); await runWash(); await load() })
onUnmounted(() => {
  if (scanTimer) clearInterval(scanTimer)
  if (scanTimeout) clearTimeout(scanTimeout)
  scanTimer = null
  scanTimeout = null
})
</script>

<template>
  <div class="efp-library">
    <div class="topbar">
      <div class="topbar-title">媒体库 <span>{{ total }}</span></div>
      <button v-if="mobileDetail" type="button" class="mobile-back" @click="backToMobileList">‹ <span>媒体库</span></button>
      <div class="top-actions">
        <button class="mini-select" @click="openLibRules"><Icon name="target"/>洗版规则</button>
        <button class="scan-btn" :disabled="scanning" @click="startScan"><Icon name="scan"/>扫描</button>
        <button class="mini-select" @click="clearDatabase"><Icon name="refresh"/>重置库</button>

        <div class="icon-btn" @click="load"><Icon name="refresh"/></div>
      </div>
    </div>



    <div class="main-grid">
      <section class="pane list-pane" :class="{ 'mobile-hidden': mobileDetail }">
        <div class="list-search">
          <div class="filter-search-row">
            <label class="global-search"><Icon name="search"/><input v-model="search" type="text" placeholder="搜索电影 / 剧集…"><button v-if="search" type="button" class="search-clear" @mousedown.prevent="search = ''">×</button></label>
            <button class="filter-toggle" :aria-expanded="filterOpen ? 'true' : 'false'" @click.stop="filterOpen = !filterOpen">
              <Icon name="chev" :class="{ up: filterOpen }"/>
            </button>
          </div>
          <div v-if="filterOpen" class="filter-panel">
            <div class="fp-row">
              <span class="fp-label">类型</span>
              <button class="fp-chip" :class="{ on: !typeFilter }" @click="typeFilter = ''">全部</button>
              <button class="fp-chip" :class="{ on: typeFilter === 'Movie' }" @click="typeFilter = 'Movie'">电影</button>
              <button class="fp-chip" :class="{ on: typeFilter === 'Series' }" @click="typeFilter = 'Series'">剧集</button>
            </div>
            <div class="fp-row">
              <span class="fp-label">状态</span>
              <button class="fp-chip" :class="{ on: statusFilter === 'all' }" @click="statusFilter = 'all'">全部</button>
              <button class="fp-chip wash" :class="{ on: statusFilter === 'wash' }" @click="statusFilter = 'wash'">需洗</button>
              <button class="fp-chip ok" :class="{ on: statusFilter === 'keep' }" @click="statusFilter = 'keep'">正常</button>
              <button class="fp-chip" :class="{ on: statusFilter === 'skip' }" @click="statusFilter = 'skip'">跳过</button>
            </div>
          </div>
        </div>
        <div class="list-scroll">
          <div v-if="loading" class="empty-list">加载中…</div>
          <div v-else-if="!Object.keys(groups).length" class="empty-list">{{ statusFilter === 'wash' ? '没有需洗条目，可切换状态筛选' : '没有匹配的条目' }}</div>
          <template v-for="(list, lib) in groups" :key="lib">
            <div class="group-head" @click="toggleGroup(lib)">
              <Icon :name="list[0]?.type === 'Series' ? 'tv' : 'film'" class="gicon"/>
              <span>{{ lib }}</span><span class="gcount">{{ list.length }}</span>
            </div>
            <div v-for="it in list" v-show="!collapsed.has(lib)" :key="it.item_id" class="item" :class="{ on: selected?.item_id === it.item_id }" @click="showMobileDetail(it)">
              <span class="qdot" :class="isSkip(it) ? 'skip' : isBad(it) ? 'bad' : 'good'"></span>
              <div class="item-main">
                <div class="item-title">{{ titleOf(it) }}</div>

              </div>
              <button class="skip-btn" :class="{ on: isSkip(it) }" @click.stop="toggleSkip(it)">{{ isSkip(it) ? '↺' : '⊘' }}</button>
            </div>
          </template>
        </div>
      </section>

      <section class="pane detail-pane" :class="{ 'mobile-active': mobileDetail }">
        <div v-if="!selected" class="empty-list">选择左侧条目查看详情</div>
        <template v-else>
          <header class="hero">
            <img v-if="backdrop" class="hero-bg" :src="backdrop" alt="">
            <div class="hero-shade"></div>
            <div class="hero-content">
              <div class="poster"><img v-if="poster" :src="poster" alt=""><span v-else>{{ titleOf(selected)[0] }}</span></div>
              <div class="hero-text">
                <div class="d-title">{{ titleOf(selected) }}</div>
                <img v-if="logo" class="hero-logo" :src="logo" alt="">

              </div>
              <div class="head-actions"><div class="icon-ghost" @click="loadAggregate(selected)"><Icon name="refresh"/></div></div>
            </div>
          </header>

          <div v-if="selected.type === 'Movie' && versionSource.length > 1" class="ver-strip">
            <span class="ver-label">版本</span>
            <button v-for="(v, i) in versionSource" :key="i" class="ver-btn" :class="{ on: versionIdx === i }" @click="versionIdx = i">
              {{ v.name || '版本 ' + (i + 1) }} · {{ resOf(v) }} · {{ fmtSize(sizeOf(v)) }}
            </button>
            <span class="ver-hint">切换后参数联动</span>
          </div>

          <div class="detail-scroll">
            <div class="status-bar" :class="status.cls">
              <span class="status-label"><i class="status-dot"></i>{{ status.label }}</span>
              <button v-if="isBad(selected)" class="why-btn" :title="(washInfo?.reasons || []).join('\n')" @click="emit('notify', (washInfo?.reasons || []).join(' · ') || '按当前规则不达标')">!</button>
              <button class="skip-link" @click="toggleSkip(selected)">{{ isSkip(selected) ? '取消跳过' : '跳过' }}</button>
              <div class="status-actions">
                <button v-if="!isSkip(selected)" class="btn btn-primary" :disabled="submitting" @click="openSubscribe">
                  <Icon name="plus"/>{{ selected.type === 'Series' ? '订阅缺失季' : '订阅洗版' }}
                </button>
              </div>
            </div>

            <div class="target-rules">
              <b>目标规则</b>
              <span v-for="c in targetChips" :key="c.label" class="tchip" :class="c.ok ? 'ok' : 'bad'">
                <i class="tick">{{ c.ok ? '☑' : '☒' }}</i>{{ c.label }}
              </span>
              <span v-if="!targetChips.length" class="tchip">未设置目标</span>
              <span class="target-hint" :class="{ ok: targetHint === '正常', bad: targetHint === '不正常' }">{{ targetHint }}</span>
            </div>

            <template v-if="selected.type === 'Movie' && currentVersion">
              <div class="card">
                <div class="card-head">
                  <div class="card-title"><span class="bar"></span>视频参数</div>
                </div>
                <div class="tiles">
                  <div v-for="t in movieTiles(currentVersion)" :key="t.l" class="tile">
                    <div class="tile-top"><Icon :name="t.i" :class="t.c"/>{{ t.l }}</div>
                    <div class="tile-v">{{ t.v }}<small v-if="t.s">{{ t.s }}</small></div>
                  </div>
                </div>

                <div class="video-spec-grid">
                  <div v-for="p in videoParams(currentVersion)" :key="p.k" class="video-spec"><span>{{ p.k }}</span><b>{{ p.v }}</b></div>
                </div>
              </div>

              <div class="card">
                <div class="card-head">
                  <div class="card-title"><span class="bar"></span>音轨 / 字幕 / 附件</div>
                  <div class="card-link">{{ audioOf(currentVersion).length }} 音轨 · {{ subsOf(currentVersion).length }} 字幕 · {{ attachmentsOf(currentVersion).length }} 附件</div>
                </div>
                <div class="tracks-wrap">
                  <StreamTracks :audio="audioOf(currentVersion)" :subs="subsOf(currentVersion)" :attachments="attachmentsOf(currentVersion)"/>
                </div>
              </div>

              <div class="path"><Icon name="folder"/><span>{{ pathOf(currentVersion) }}</span></div>
            </template>

            <template v-else-if="selected.type === 'Series'">
                            <div class="card">
                <div class="card-head"><div class="card-title"><span class="bar"></span>剧集明细</div><div class="card-link">第 {{ currentSeason?.no }} 季 · {{ currentSeason?.eps?.length }} 集</div></div>
                <div class="season-tabs"><button v-for="(s, i) in seasons" :key="s.no" class="season-tab" :class="{ on: seasonIdx === i }" @click="seasonIdx = i; epFilter = 'all'; epSearch = ''">第 {{ s.no }} 季<span>{{ s.eps.length }} 集</span></button></div>
                <div class="ep-filter-row">
                  <label class="ep-search">
                    <Icon name="search"/>
                    <input v-model="epSearch" placeholder="搜索本季集数 / 标题…">
                    <button v-if="epSearch" @mousedown.prevent="epSearch = ''">×</button>
                  </label>
                  <button class="filter-toggle" :aria-expanded="epFilterOpen ? 'true' : 'false'" @click.stop="epFilterOpen = !epFilterOpen">
                    <Icon name="chev" :class="{ up: epFilterOpen }"/>
                  </button>
                </div>
                <div v-if="epFilterOpen" class="filter-panel ep-filter-panel">
                  <div class="fp-row">
                    <span class="fp-label">状态</span>
                    <button class="fp-chip" :class="{ on: epFilter === 'all' }" @click="epFilter = 'all'">全部 {{ currentSeason?.eps?.length || 0 }}</button>
                    <button class="fp-chip wash" :class="{ on: epFilter === 'wash' }" @click="epFilter = 'wash'">需洗 {{ seasonWashCount }}</button>
                    <button class="fp-chip ok" :class="{ on: epFilter === 'ok' }" @click="epFilter = 'ok'">正常 {{ seasonOkCount }}</button>
                  </div>
                </div>
                <div class="ep-list">
                  <div v-for="ep in filteredEps" :key="ep.id" class="ep" :class="{ expanded: expandedEp === ep.id }" @click="expandedEp = expandedEp === ep.id ? '' : ep.id">
                    <div class="ep-head">
                      <span class="ep-no">第 {{ ep.episode_no }} 集</span>
                      <span class="ep-title">{{ ep.title || '' }}</span>
                      <span class="qdot" :class="epBad(ep) ? 'bad' : 'good'"></span>
                      <span class="ep-chev"><Icon name="chev" :class="{ up: expandedEp === ep.id }"/></span>
                    </div>
                    <div v-if="expandedEp !== ep.id" class="ep-chips">
                      <span class="echip res">{{ resOf(ep) }}</span>
                      <span class="echip hdr">{{ hdrShort(hdrOf(ep)) }}</span>
                      <span class="echip">{{ codecOf(ep) }}</span>
                      <span class="echip">{{ fmtRate(ep.avg_bitrate) }}</span>
                      <span class="echip aud">{{ audioOf(ep).length }} 音轨 · {{ chText(ep) }}</span>
                      <span class="echip sub">{{ subsOf(ep).length }} 字幕</span>
                    </div>
                    <div v-if="expandedEp === ep.id" class="ep-panel">
                      <div class="card">
                        <div class="card-head">
                          <div class="card-title"><span class="bar"></span>视频参数</div>
                        </div>
                        <div class="tiles">
                          <div v-for="t in movieTiles(ep)" :key="t.l" class="tile">
                            <div class="tile-top"><Icon :name="t.i" :class="t.c"/>{{ t.l }}</div>
                            <div class="tile-v">{{ t.v }}<small v-if="t.s">{{ t.s }}</small></div>
                          </div>
                        </div>
                        <div class="video-spec-grid">
                          <div v-for="p in videoParams(ep)" :key="p.k" class="video-spec"><span>{{ p.k }}</span><b>{{ p.v }}</b></div>
                        </div>
                      </div>
                      <div class="card">
                        <div class="card-head">
                          <div class="card-title"><span class="bar"></span>音轨 / 字幕 / 附件</div>
                          <div class="card-link">{{ audioOf(ep).length }} 音轨 · {{ subsOf(ep).length }} 字幕 · {{ attachmentsOf(ep).length }} 附件</div>
                        </div>
                        <div class="tracks-wrap">
                          <StreamTracks :audio="audioOf(ep)" :subs="subsOf(ep)" :attachments="attachmentsOf(ep)"/>
                        </div>
                      </div>
                      <div class="path"><Icon name="folder"/><span>{{ pathOf(ep) }}</span></div>
                    </div>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </template>
      </section>
    </div>

    <div v-if="epDetail" class="ep-dropdown">
      <div class="ep-dropdown-card">
        <div class="modal-head"><div><div class="modal-title">第 {{ epDetail.episode_no }} 集 {{ epDetail.title || '' }}</div><div class="modal-sub">单集参数</div></div><button class="modal-x" @click="epDetail = null">×</button></div>
        <div class="mp-body">
          <div class="tiles">
            <div v-for="t in movieTiles(epDetail)" :key="t.l" class="tile">
              <div class="tile-top"><Icon :name="t.i" :class="t.c"/>{{ t.l }}</div>
              <div class="tile-v">{{ t.v }}<small v-if="t.s">{{ t.s }}</small></div>
            </div>
          </div>
          <div class="video-spec-grid">
            <div v-for="p in videoParams(epDetail)" :key="p.k" class="video-spec"><span>{{ p.k }}</span><b>{{ p.v }}</b></div>
          </div>
          <StreamTracks :audio="audioOf(epDetail)" :subs="subsOf(epDetail)" :attachments="attachmentsOf(epDetail)"/>
          <div class="path"><Icon name="folder"/><span>{{ pathOf(epDetail) }}</span></div>
        </div>
      </div>
    </div>

    <!-- library rules modal -->
    <div v-if="showLibRules" class="modal-mask" @click.self="showLibRules = false">
      <div class="modal lib-modal-v5">
        <div class="modal-head">
          <div><div class="modal-title">洗版规则</div><div class="modal-sub">每个库单独保存 · 参数 / 文件名二选一</div></div>
          <button class="modal-x" @click="showLibRules = false">×</button>
        </div>
        <div class="mp-body libv5-body">
          <div class="scope-row">
            <span class="scope-label">媒体库</span>
            <div class="lib-chips">
              <button v-for="name in libraryOptions" :key="name" class="lib-chip" :class="{ on: activeLib === name }" @click="switchLib(name)">{{ name }}</button>
            </div>
            <span class="scope-hint">每库单独保存</span>
          </div>
          <div v-if="!activeLib" class="empty-list">暂无媒体库</div>
          <template v-else>
            <div class="mp-section row-sec">
              <div class="mp-section-title">筛选方式<span>二选一</span></div>
              <div class="seg-ctl">
                <button :class="{ on: libMatchMode === 'params' }" @click="libMatchMode = 'params'">参数</button>
                <button :class="{ on: libMatchMode === 'filename' }" @click="libMatchMode = 'filename'">文件名</button>
              </div>
            </div>

            <template v-if="libMatchMode === 'filename'">
              <div class="field-grid">
                <div class="fld"><label>包含（关键字 / 正则）</label><input v-model="ruleDraft.fileInclude" placeholder="如 2160p|HDR"></div>
                <div class="fld"><label>排除（关键字 / 正则）</label><input v-model="ruleDraft.fileExclude" placeholder="如 CAM|TS"></div>
                <div class="fld"><label>扩展名</label><input v-model="ruleDraft.fileExt" placeholder="如 mkv|mp4"></div>
                <div class="fld"><label>完整文件名正则（可选）</label><input v-model="ruleDraft.fileRegex" placeholder="如 ^\[.*\]"></div>
              </div>
              <div class="v5-hint">参考 MP 命名识别：按包含 / 排除 / 扩展名 / 正则筛出需要洗版的条目</div>
            </template>

            <template v-else>
              <div class="mp-section row-sec">
                <div class="mp-section-title">目标来源<span>二选一</span></div>
                <div class="seg-ctl">
                  <button :class="{ on: activeLibCfg.mode !== 'mp' }" @click="activeLibCfg.mode = 'custom'">自定义参数</button>
                  <button :class="{ on: activeLibCfg.mode === 'mp' }" @click="activeLibCfg.mode = 'mp'">MP 规则组</button>
                </div>
              </div>
              <div v-if="activeLibCfg.mode === 'mp'" class="field-grid one">
                <div class="fld">
                  <label>MP 规则组（默认使用优先级第 1 筛选）</label>
                  <div class="mp-box"><Icon name="target"/><select v-model="activeLibCfg.rule"><option value="">跟随全局</option><option v-for="o in ruleOptions" :key="o.value" :value="o.value">{{ o.title }}</option></select></div>
                </div>
              </div>
              <div v-else class="field-grid">
                <div class="fld"><label>分辨率（可自定义）</label><input list="efpResList" v-model="ruleDraft.resolution"><datalist id="efpResList"><option>不限</option><option>2160p</option><option>1080p</option><option>720p</option><option>480p</option></datalist></div>
                <div class="fld"><label>帧率（可自定义）</label><input list="efpFpsList" v-model="ruleDraft.fps"><datalist id="efpFpsList"><option>23.976</option><option>24</option><option>25</option><option>30</option><option>50</option><option>60</option><option>120</option></datalist></div>
                <div class="fld"><label>动态范围（可自定义）</label><input list="efpHdrList" v-model="ruleDraft.hdr"><datalist id="efpHdrList"><option>不限</option><option>SDR</option><option>HDR10</option><option>HDR10+</option><option>DolbyVision</option><option>HLG</option></datalist></div>
                <div class="fld"><label>音轨编码（可自定义）</label><input list="efpAudioCodecList" v-model="ruleDraft.audioCodec"><datalist id="efpAudioCodecList"><option>不限</option><option>AAC</option><option>AC3</option><option>EAC3</option><option>DTS</option><option>DTS-HD</option><option>DTS:X</option><option>TrueHD</option><option>Atmos</option><option>FLAC</option><option>LPCM</option><option>Opus</option></datalist></div>
                <div class="fld"><label>最低码率 Mbps（可自定义）</label><input list="efpRateList" v-model="ruleDraft.minBitrate"><datalist id="efpRateList"><option>5</option><option>10</option><option>20</option><option>40</option><option>80</option></datalist></div>
                <div class="fld"><label>中文字幕（可自定义）</label><input list="efpZhList" v-model="ruleDraft.zhSub"><datalist id="efpZhList"><option>不限</option><option>必须</option></datalist></div>
                <div class="fld"><label>字幕格式（可自定义）</label><input list="efpSubFormatList" v-model="ruleDraft.subFormat"><datalist id="efpSubFormatList"><option>不限</option><option>ASS</option><option>PGS</option><option>SRT</option></datalist></div>
                <div class="fld"><label>声道（可自定义）</label><input list="efpChList" v-model="ruleDraft.channels"><datalist id="efpChList"><option>不限</option><option>2.0</option><option>5.0</option><option>5.1</option><option>6.1</option><option>7.1</option></datalist></div>
                <div class="fld"><label>编码（可自定义）</label><input list="efpCodecList" v-model="ruleDraft.codec"><datalist id="efpCodecList"><option>不限</option><option>H264</option><option>HEVC</option><option>AV1</option><option>VP9</option></datalist></div>
              </div>
            </template>
            <div class="mp-summary"><Icon name="target"/><div>{{ ruleSummary }}</div></div>
          </template>
        </div>
        <div class="modal-foot"><button class="btn btn-ghost" @click="showLibRules = false">取消</button><div class="spacer"></div><button class="btn btn-primary" :disabled="!activeLib" @click="saveLibRules">保存本库规则</button></div>
      </div>
    </div>

    <!-- target modal -->
    <div v-if="showTarget" class="modal-mask" @click.self="showTarget = false">
      <div class="modal wide">
        <div class="modal-head"><div><div class="modal-title">编辑洗版目标</div><div class="modal-sub">{{ selected?.title }} · 保存后立即重新判定本库</div></div><button class="modal-x" @click="showTarget = false">×</button></div>
        <div class="mp-body">
          <div class="mp-section">
            <div class="mp-section-title">洗版判定<span>决定这条要不要洗</span></div>
            <div class="mp-grid-3">
              <div class="mp-field"><div class="mp-box"><Icon name="res"/><select v-model="targetForm.maxRes"><option value="auto">自动（不限）</option><option value="2160p">2160p</option><option value="1080p">1080p</option><option value="720p">720p</option></select></div><div class="mp-hint">目标分辨率</div></div>
              <div class="mp-field"><div class="mp-box"><Icon name="hdr"/><select v-model="targetForm.hdr"><option value="any">不限</option><option value="sdr">SDR</option><option value="hdr10">HDR10</option><option value="dv">Dolby Vision</option></select></div><div class="mp-hint">目标动态范围</div></div>
              <div class="mp-field"><div class="mp-box"><Icon name="audio"/><select v-model="targetForm.audio"><option value="any">不限</option><option value="51">5.1</option><option value="71">7.1</option><option value="atmos">Atmos</option></select></div><div class="mp-hint">音轨要求</div></div>
            </div>
            <div class="mp-grid-3">
              <div class="mp-field"><div class="mp-box"><Icon name="bitrate"/><input v-model.number="targetForm.minBitrate" type="number" placeholder="0"></div><div class="mp-hint">最低码率（Mbps，0=不限）</div></div>
              <div class="mp-field"><div class="mp-box"><Icon name="sub"/><select v-model="targetForm.zhSub"><option :value="false">不限</option><option :value="true">必须中字</option></select></div><div class="mp-hint">中文字幕要求</div></div>
            </div>
          </div>
        </div>
        <div class="modal-foot"><button class="btn btn-ghost" @click="showTarget = false">取消</button><div class="spacer"></div><button class="btn btn-primary" @click="saveTarget">保存目标</button></div>
      </div>
    </div>

    <!-- subscribe modal -->
    <div v-if="showSub" class="modal-mask" @click.self="showSub = false">
      <div class="modal sub-modal">
        <div class="modal-head"><div><div class="modal-title">编辑订阅</div><div class="modal-sub">{{ selected?.title }} · 参数与 MP 订阅一致</div></div><button class="modal-x" @click="showSub = false">×</button></div>
        <div class="modal-tabs">
          <button class="modal-tab" :class="{ on: subTab === 'basic' }" @click="subTab = 'basic'">基础</button>
          <button class="modal-tab" :class="{ on: subTab === 'adv' }" @click="subTab = 'adv'">进阶</button>
        </div>
        <div v-if="subTab === 'basic'" class="mp-body">
          <div class="sub-tip">{{ selected?.type === 'Series' ? 'MP 按季订阅；请选择只补当前季，还是整剧订阅。' : '将为该电影创建一条 MP 洗版订阅。' }}</div>
          <div v-if="selected?.type === 'Series'" class="mp-section">
            <div class="mp-section-title">订阅范围<span>确认按季还是整剧</span></div>
            <div class="seg-ctl">
              <button :class="{ on: subScope === 'season' }" @click="subScope = 'season'">按季订阅</button>
              <button :class="{ on: subScope === 'series' }" @click="subScope = 'series'">整剧订阅</button>
            </div>
          </div>
          <div class="mp-section">
            <div class="mp-grid-3">
              <div class="mp-field"><div class="mp-box"><Icon name="search"/><input v-model="subKeyword" type="text" placeholder="搜索关键词"></div><div class="mp-hint">搜索关键词</div></div>
              <div class="mp-field"><div class="mp-box"><Icon name="tv"/><input v-model.number="subForm.total_episode" type="number" placeholder="8"></div><div class="mp-hint">剧集总集数</div></div>
              <div class="mp-field"><div class="mp-box"><Icon name="play"/><input v-model.number="subForm.start_episode" type="number" placeholder="1"></div><div class="mp-hint">开始订阅集数</div></div>
            </div>
            <div class="mp-grid-3">
              <div class="mp-field"><div class="mp-box"><Icon name="star"/><select v-model="subForm.quality"><option value="">全部</option><option value="BluRay">蓝光</option><option value="Remux">Remux</option><option value="WEB-DL">WEB-DL</option><option value="HDTV">HDTV</option></select></div><div class="mp-hint">订阅资源质量</div></div>
              <div class="mp-field"><div class="mp-box"><Icon name="res"/><select v-model="subForm.resolution"><option value="">全部</option><option value="2160p">4K</option><option value="1080p">1080p</option><option value="720p">720p</option></select></div><div class="mp-hint">订阅资源分辨率</div></div>
              <div class="mp-field"><div class="mp-box"><Icon name="hdr"/><select v-model="subForm.effect"><option value="">全部</option><option value="DolbyVision">杜比视界</option><option value="Atmos">杜比全景声</option><option value="HDR">HDR</option><option value="SDR">SDR</option></select></div><div class="mp-hint">订阅资源特效</div></div>
            </div>
            <div class="mp-grid-2">
              <div class="mp-field"><div class="mp-box"><Icon name="download"/><select v-model="subForm.downloader"><option value="">默认</option><option value="1">下载器1</option><option value="2">下载器2</option></select></div><div class="mp-hint">下载器</div></div>
            </div>
            <div class="mp-field"><div class="mp-box"><Icon name="folder"/><input v-model="subForm.save_path" type="text" placeholder="/media/movies/"></div><div class="mp-hint">指定保存路径，留空自动使用下载目录</div></div>
            <div class="mp-switch"><div><b>全量洗版</b><span>只下载覆盖全集的整包资源，不按单集拆包</span></div><button class="switch" :class="{ on: subForm.best_version_full }" @click="subForm.best_version_full = !subForm.best_version_full"></button></div>
            <div class="mp-switch"><div><b>使用 IMDb 搜索</b><span>开启后使用 IMDbID 精确搜索资源</span></div><button class="switch" :class="{ on: subForm.search_imdbid }" @click="subForm.search_imdbid = !subForm.search_imdbid"></button></div>
          </div>
        </div>
        <div v-else class="mp-body">
          <div class="mp-grid-2">
            <div class="mp-field"><div class="mp-textarea"><textarea v-model="subForm.include" placeholder="包含：关键字、正则"></textarea></div><div class="mp-hint">包含规则，支持正则表达式</div></div>
            <div class="mp-field"><div class="mp-textarea"><textarea v-model="subForm.exclude" placeholder="排除：关键字、正则"></textarea></div><div class="mp-hint">排除规则，支持正则表达式</div></div>
          </div>
          <div class="mp-field"><div class="mp-box"><Icon name="target"/><select v-model="subForm.filter_groups"><option value="">全部规则组</option><option v-for="o in ruleOptions" :key="o.value" :value="o.value">{{ o.title }}</option></select></div><div class="mp-hint">按选定的过滤规则组对订阅进行过滤</div></div>
          <div class="mp-grid-3">
            <div class="mp-field"><div class="mp-box"><Icon name="tv"/><select v-model="subForm.episode_group"><option value="">默认</option><option value="tmdb">TMDB 播出顺序</option></select></div><div class="mp-hint">按特定剧集组识别和刮削</div></div>
            <div class="mp-field"><div class="mp-box"><Icon name="calendar"/><select v-model="subForm.season"><option value="">全部季</option><option v-for="n in 10" :key="n" :value="String(n)">第 {{ n }} 季</option></select></div><div class="mp-hint">指定任意季订阅</div></div>
            <div class="mp-field"><div class="mp-box"><Icon name="tag"/><input v-model="subForm.media_category" type="text" placeholder="自定义类别"></div><div class="mp-hint">指定类别名称，留空自动识别</div></div>
          </div>
          <div class="mp-field"><div class="mp-textarea"><textarea v-model="subForm.custom_words" placeholder="每行一条：包含/排除、替换或集偏移"></textarea></div><div class="mp-hint">自定义识别词</div></div>
        </div>
        <div class="modal-foot"><button class="btn btn-ghost" @click="showSub = false">取消</button><div class="spacer"></div><button class="btn btn-primary" :disabled="submitting" @click="confirmSubscribe">{{ submitting ? '提交中…' : '保存并订阅' }}</button></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gicon { color: #8e9aab; }
.collapsed { }
.ep-list { max-height: 100%; }
.lib-rule-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,.05); }
.lib-rule-name { width: 180px; flex: 0 0 180px; font-size: 12px; color: #dbe4ef; }
.lib-rule-check { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: #aab6c6; }
.sub-field { margin-bottom: 10px; }
.sub-field label { display: block; font-size: 10px; color: #8c99aa; margin-bottom: 4px; }
.sub-field .set-line { width: 100%; height: 30px; }
.sub-tip { padding: 8px 10px; margin-bottom: 10px; border-radius: 7px; background: rgba(139,92,246,.08); border: 1px solid rgba(139,92,246,.18); color: #aab6c6; font-size: 10px; line-height: 1.6; }

.scan-hint { display: flex; align-items: center; gap: 7px; margin-bottom: 10px; padding: 7px 10px;
  border-radius: 7px; border: 1px solid rgba(139,92,246,.18); background: rgba(139,92,246,.06);
  color: #9aa7b8; font-size: 10px; flex: 0 0 auto; }
.scan-hint > .i { width: 12px; height: 12px; color: #a78bfa; flex: 0 0 12px; }
.auto-sub { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; font-size: 10px; }

.scan-hint .i { width: 12px !important; height: 12px !important; }

.scan-progress { width: 140px; height: 3px; border-radius: 2px; background: rgba(255,255,255,.1); overflow: hidden; }
.scan-progress i { display: block; height: 100%; background: #8b5cf6; transition: width .14s linear; }
.scan-hint.scanning { border-color: rgba(139,92,246,.4); }

.efp-library { height: 100%; min-height: 0; display: flex; flex-direction: column; }
.topbar { flex: 0 0 auto; }
.main-grid { flex: 1; min-height: 0; grid-template-columns: minmax(300px, 36%) minmax(0, 1fr) !important; }
.list-pane { min-height: 0; overflow: visible; }
.detail-pane { min-height: 0; overflow: hidden; }
.list-pane { display: flex; flex-direction: column; }
.list-scroll { flex: 1; min-height: 0; overflow-y: auto; }
.detail-pane { display: flex; flex-direction: column; }
.detail-scroll { flex: 1; min-height: 0; overflow-y: auto; }
.ep-list { display: block; }
.ep-head { margin: 0; }

.poster { background-size: cover !important; background-position: center !important; background-repeat: no-repeat !important; }

.poster { overflow: hidden; }
.poster img { width: 100%; height: 100%; object-fit: cover; display: block; }

.list-search { padding: 8px 10px 6px; flex: 0 0 auto; }
.list-search .global-search { width: 100%; margin: 0; }
.efp-library .global-search input { width: 100%; }
.main-grid { grid-template-columns: 322px minmax(0, 1fr) !important; }

.list-search { position: relative; }
.search-suggest { display: none; }

.hero .poster { width: 72px !important; height: 104px !important; }
.poster::before { display: none !important; }

.list-search { display: flex; flex-direction: column; align-items: stretch; gap: 0; }
.list-search .global-search { width: auto; flex: 1; min-width: 0; }
.search-type { height: 26px; flex: 0 0 66px; background: rgba(255,255,255,.04); color: #c2cedd;
  border: 1px solid rgba(255,255,255,.09); border-radius: 6px; font-family: inherit; font-size: 10px; padding: 0 5px; }
.list-search .global-search { flex: 1; min-width: 0; }
.main-grid { overflow: hidden; }
.pane { min-width: 0; }
.detail-pane { min-width: 0; overflow: hidden; }
.hero, .detail-scroll, .card { max-width: 100%; min-width: 0; }
.tiles { min-width: 0; }

.list-search .global-search { height: 26px; border: 1px solid rgba(255,255,255,.12); border-radius: 5px;
  background: rgba(0,0,0,.14); padding: 0 8px; gap: 6px; }
.list-search .global-search:focus-within { border-color: rgba(139,92,246,.45); }
.list-search .global-search input { background: transparent; border: 0; color: #dbe4ef; font-size: 9.5px; }
.list-search .global-search input::placeholder { color: #6f7c8d; }
.list-search .global-search .i { width: 13px; height: 13px; color: #9aa7b8; }
.filter-search-row .filter-toggle { height: 26px; }
.search-type { height: 32px; flex-basis: 60px; border-color: rgba(255,255,255,.35); }
.search-clear { background: none; border: 0; color: #8d9aab; font-size: 16px; line-height: 1; cursor: pointer; padding: 0 2px; }

.sub-modal { background: #1d222b !important; border-color: rgba(255,255,255,.1) !important; }
.sub-modal .mp-box, .sub-modal .mp-textarea { background: #202630 !important; border-color: rgba(255,255,255,.09) !important; }
.sub-modal .mp-hint { color: #7b8798; }
.sub-modal .modal-head { border-bottom: 1px solid rgba(255,255,255,.06); }

.search-status { flex-basis: 64px; }

.video-spec-grid { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 6px 10px; padding: 8px 12px 10px; }
.video-spec { display: flex; align-items: baseline; gap: 6px; font-size: 10px; color: #8d9aab; min-width: 0; }
.video-spec b { color: #dbe4ef; font-weight: 500; margin-left: auto; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.why-btn { width: 18px; height: 18px; border-radius: 50%; border: 1px solid rgba(240,120,125,.5);
  background: rgba(240,120,125,.12); color: #ff9b9b; font-size: 11px; font-weight: 700; line-height: 1; cursor: pointer; }

.hero-bg { object-position: center 30% !important; }

.ep-list, .ep, .ep-panel, .ep-panel .card { width: 100% !important; max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important; }
.ep.expanded { padding: 0 !important; margin: 0 !important; }
.ep-panel { margin: 0 !important; padding: 0 !important; overflow: visible; width: 100% !important; max-width: 100% !important; }
.ep-panel .card { margin: 0 !important; width: 100% !important; max-width: 100% !important; box-sizing: border-box; }
.ep-panel .tiles { grid-template-columns: repeat(3, minmax(0,1fr)) !important; }
.ep-panel .tile, .ep-panel .tile-v { min-width: 0; overflow-wrap: anywhere; }
.ep-panel .tile-v { white-space: normal; }
.ep-panel .video-spec-grid { grid-template-columns: repeat(3, minmax(0,1fr)); }
.ep-panel .video-spec { min-width: 0; }
.ep-panel .video-spec b { white-space: normal; overflow-wrap: anywhere; text-align: right; }
.detail-scroll, .ep-list { overflow-x: hidden !important; }

.ep-modal { width: min(900px, 92vw) !important; max-height: 86vh; }
.ep-modal .mp-body { overflow-y: auto; }

.ep-dropdown { position: fixed; left: 50%; top: 7vh; transform: translateX(-50%); z-index: 9999;
  width: min(900px, 92vw); max-height: 84vh; }
.ep-dropdown-card { display: flex; flex-direction: column; max-height: 84vh; background: #171b21;
  border: 1px solid rgba(255,255,255,.13); border-radius: 12px; overflow: hidden;
  box-shadow: 0 30px 90px rgba(0,0,0,.7); }
.ep-dropdown-card .mp-body { overflow-y: auto; }

.ep-panel { display: flex; flex-direction: column; align-items: stretch; width: 100% !important; max-width: 100% !important;
  gap: 7px; margin: 4px 0 2px !important; padding: 6px 0 !important; background: transparent; border: 0; }
.ep-panel .tiles { width: 100% !important; grid-template-columns: repeat(3, minmax(0,1fr)) !important; }
.ep-panel .video-spec-grid { width: 100% !important; grid-template-columns: repeat(4, minmax(0,1fr)); }

/* 目标规则：单行平铺（不展开），勾/叉着色 */
.target-rules { display: flex; align-items: center; gap: 5px; padding: 8px 11px 0; overflow: hidden; flex-wrap: nowrap; }
.target-rules b { font-size: 9.5px; color: #9aa7b8; margin-right: 2px; white-space: nowrap; }
.target-rules .tchip { display: inline-flex; align-items: center; gap: 3px; padding: 2px 6px; border-radius: 4px; font-size: 8.5px;
  border: 1px solid rgba(255,255,255,.08); color: #8d9aab; white-space: nowrap; flex: 0 0 auto; }
.target-rules .tchip .tick { font-style: normal; font-size: 9.5px; line-height: 1; }
.target-rules .tchip.ok { color: #64e0b4; border-color: rgba(74,214,164,.22); background: rgba(74,214,164,.07); }
.target-rules .tchip.ok .tick { color: #4ad6a4; }
.target-rules .tchip.bad { color: #ff9b9b; border-color: rgba(240,120,125,.25); background: rgba(240,120,125,.07); }
.target-rules .tchip.bad .tick { color: #f0787d; }
.target-rules .target-hint { margin-left: auto; font-size: 8.5px; color: #7d8897; white-space: nowrap; }
.target-rules .target-hint.ok { color: #64e0b4; }
.target-rules .target-hint.bad { color: #ff9b9b; }

/* 剧集胶囊：固定尺寸，放不下自动换行 */
.ep-chips { display: flex; flex-wrap: wrap; gap: 4px; margin: 4px 0 2px; width: 100%; }
.ep-chips .echip { flex: 0 0 auto; min-width: 44px; text-align: center; font-size: 8.5px; line-height: 16px; padding: 0 5px;
  border-radius: 3px; color: #9fb0c4; background: rgba(255,255,255,.035); border: 1px solid rgba(255,255,255,.07); white-space: nowrap; }
.ep-chips .echip.res { color: #cfe0ff; background: rgba(106,168,255,.08); border-color: rgba(106,168,255,.18); }
.ep-chips .echip.hdr { color: #ffe0a0; background: rgba(245,183,78,.08); border-color: rgba(245,183,78,.18); }
.ep-chips .echip.aud { color: #a9f0d5; background: rgba(74,214,164,.07); border-color: rgba(74,214,164,.16); }
.ep-chips .echip.sub { color: #d8c8ff; background: rgba(183,156,255,.07); border-color: rgba(183,156,255,.16); }
.ep-chips .echip.ok { color: #9fe6c0; background: rgba(74,214,164,.09); border-color: rgba(74,214,164,.2); }

/* 参数磁贴：文字居中 */
.efp-library .tiles { gap: 5px; }
.efp-library .tile { text-align: center; }
.efp-library .tile-top { justify-content: center; }
.efp-library .tile-v { text-align: center; }

.tracks-wrap { padding: 8px 11px 10px; }

/* 洗版规则弹窗（紧凑版） */
.lib-modal-v5 { width: 720px !important; max-height: calc(100% - 26px) !important; }
.libv5-body { padding: 8px 14px 4px; overflow-y: auto; }
.lib-modal-v5 .scope-row { padding: 0 0 6px; }
.lib-modal-v5 .lib-chips { gap: 4px; }
.lib-modal-v5 .lib-chip { height: 22px; font-size: 9px; padding: 0 8px; }
.lib-modal-v5 .scope-hint { font-size: 8.5px; }
.lib-modal-v5 .row-sec { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.lib-modal-v5 .row-sec .mp-section-title { margin-bottom: 0; }
.lib-modal-v5 .row-sec .seg-ctl button { height: 24px; font-size: 9.5px; }
.field-grid { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 7px 9px; margin-bottom: 8px; }
.field-grid.one { grid-template-columns: 1fr; }
.fld { min-width: 0; }
.fld label { display: block; font-size: 8.5px; color: #8c99aa; margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fld input, .fld select { width: 100%; height: 27px; background: #202630; border: 1px solid rgba(255,255,255,.09); border-radius: 5px;
  color: #dce9ff; font-family: inherit; font-size: 9.5px; padding: 0 20px 0 7px; outline: none;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'><path d='M1 1l4 4 4-4' fill='none' stroke='%237d8897' stroke-width='1.2'/></svg>");
  background-repeat: no-repeat; background-position: right 7px center; }
.fld input:focus, .fld select:focus { border-color: rgba(139,92,246,.5); }
.fld .mp-box { height: 27px; }
.fld .mp-box select { border: 0; background: transparent; height: auto; padding: 0; }
.v5-hint { font-size: 8.5px; color: #6f7c8d; margin-bottom: 8px; }
.lib-modal-v5 .mp-summary { margin-top: 2px; margin-bottom: 2px; padding: 6px 9px; font-size: 9px; }
.lib-modal-v5 .modal-foot { padding: 8px 14px 10px; }

.lib-modal { width: 720px !important; }

/* 搜索 + 展开筛选（参考人民池） */
.filter-search-row { display: flex; align-items: center; gap: 6px; }
.filter-search-row .global-search { flex: 1; min-width: 0; }
.filter-toggle { width: 28px; height: 32px; flex: 0 0 28px; border-radius: 4px; border: 1px solid rgba(255,255,255,.35);
  background: transparent; color: #9aa7b8; display: grid; place-items: center; cursor: pointer; }
.filter-toggle:hover { color: #dce9ff; border-color: #8b5cf6; }
.filter-toggle .i { width: 12px; height: 12px; transition: transform .15s; }
.filter-toggle .i.up { transform: rotate(180deg); }
.filter-panel { margin-top: 6px; padding: 7px 8px; border-radius: 6px; border: 1px solid rgba(255,255,255,.1);
  background: #171b21; display: flex; flex-direction: column; gap: 6px; }
.fp-row { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.fp-label { font-size: 9px; color: #7d8897; width: 26px; flex: 0 0 26px; }
.fp-chip { height: 22px; padding: 0 8px; border-radius: 4px; border: 1px solid rgba(255,255,255,.1);
  background: rgba(255,255,255,.03); color: #9aa7b8; font-family: inherit; font-size: 9px; cursor: pointer; }
.fp-chip:hover { color: #dce9ff; border-color: rgba(139,92,246,.3); }
.fp-chip.on { color: #dce9ff; border-color: rgba(139,92,246,.45); background: rgba(139,92,246,.15); }
.fp-chip.wash.on { color: #ff9b9b; border-color: rgba(240,120,125,.4); background: rgba(240,120,125,.12); }
.fp-chip.ok.on { color: #9fe6c0; border-color: rgba(74,214,164,.35); background: rgba(74,214,164,.1); }
.ep-filter-panel { margin: 0 11px 7px; }

/* 季内筛选：搜索 + 展开状态面板 */
.ep-filter-row { display: flex; align-items: center; gap: 6px; padding: 7px 11px; }
.ep-search { flex: 1; min-width: 0; height: 26px; display: flex; align-items: center; gap: 6px; padding: 0 8px;
  border-radius: 5px; border: 1px solid rgba(255,255,255,.12); background: rgba(0,0,0,.14); color: #8d9aab; }
.ep-search .i { width: 13px; height: 13px; flex: 0 0 13px; }
.ep-search input { flex: 1; min-width: 0; background: transparent; border: 0; outline: none; color: #dbe4ef;
  font-family: inherit; font-size: 9.5px; }
.ep-search input::placeholder { color: #6f7c8d; }
.ep-search button { background: none; border: 0; color: #8d9aab; font-size: 14px; line-height: 1; cursor: pointer; padding: 0 2px; }
.ep-filter-row .filter-toggle { height: 26px; }
</style>
