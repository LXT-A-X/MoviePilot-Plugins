<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import api from '../api/client.js'
import Icon from '../components/Icon.vue'

const props = defineProps({
  api: { type: Object, default: () => ({}) },
  target: { type: String, default: '' },
  refreshKey: { type: Number, default: 0 },
  initialConfig: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['action', 'notify'])

const wash = ref({})
const waiting = ref([])
const status = ref(null)
const loading = ref(false)
const scanKind = ref('')
const finishedAt = ref('')
const posters = ref(null)
const posterFallback = ref({})
const posterTried = new Set()
let poll = null

const need = computed(() => Object.values(wash.value))
const servers = computed(() => status.value?.servers || [])
const totalItems = computed(() => servers.value.reduce(
  (n, s) => n + Number(s.stats?.movies || 0) + Number(s.stats?.series || 0), 0))
const counts = computed(() => {
  const subscribed = new Set(waiting.value.map(x => x.item_id))
  const confirm = need.value.filter(it => !subscribed.has(it.item_id)).length
  const now = Date.now()
  const washing = waiting.value.filter(x => {
    const t = Date.parse(x.updated_at || '')
    return t && now - t > 10 * 60 * 1000
  }).length
  return { need: need.value.length, subscribed: subscribed.size, washing, confirm, total: totalItems.value }
})
const onlineCount = computed(() => servers.value.filter(s => s.online).length)
const embyOnline = computed(() => onlineCount.value > 0)
const libCount = computed(() => servers.value.reduce((n, s) => n + Number(s.selected_libs || 0), 0))
const libNames = computed(() => {
  const out = []
  for (const s of servers.value) for (const n of (s.selected_lib_names || [])) if (!out.includes(n)) out.push(n)
  return out
})
const running = computed(() => !!status.value?.running)
const phase = computed(() => status.value?.phase || '空闲')
const kindText = computed(() => {
  const k = status.value?.kind
  return k === 'incremental' ? '增量扫描' : k === 'probe' ? '探测续跑' : k === 'full' ? '全量扫描' : ''
})
const progressPct = computed(() => {
  if (!running.value) return 0
  const d = Number(status.value?.done || 0)
  const t = Number(status.value?.total || 0)
  if (t > 0) return Math.min(99, Math.round(d / t * 100))
  return 0
})
const progressKnown = computed(() => Number(status.value?.total || 0) > 0)
const scanPill = computed(() => {
  if (running.value) return { cls: 'scan', text: `${kindText.value || '扫描'}中 · ${progressKnown.value ? progressPct.value + '%' : phase.value}` }
  if (finishedAt.value) return { cls: 'done', text: `扫描完成 ${finishedAt.value}` }
  return { cls: 'idle', text: '扫描任务 空闲' }
})
const intervalText = computed(() => {
  const m = Number(status.value?.scan_interval || 0)
  if (!m) return '未开启'
  return m >= 60 ? `每 ${Math.round(m / 60)} 小时` : `每 ${m} 分钟`
})
const lastScanText = computed(() => {
  const t = status.value?.last_run_time
  if (!t) return '—'
  return String(t).slice(5, 16)
})

async function ensureServer() {
  if (status.value?.servers?.[0]?.skey) return status.value.servers[0].skey
  try {
    const st = await api.get(props.api, '/status')
    status.value = st || null
    return st?.servers?.[0]?.skey || ''
  } catch (e) { return '' }
}
async function load() {
  const skey = await ensureServer()
  if (!skey) return
  loading.value = true
  try {
    const [w, wt, st] = await Promise.all([
      api.post(props.api, '/wash_check', { server_id: skey }),
      api.post(props.api, '/wait_list', { server_id: skey }),
      api.get(props.api, '/status'),
    ])
    status.value = st || status.value
    const m = {}
    for (const it of w?.items || []) m[it.item_id] = it
    wash.value = m
    waiting.value = wt?.items || []
    if (st?.running) startPoll()
  } catch (e) { emit('notify', e.message || '加载失败') }
  finally { loading.value = false }
}
function posterOf(it) {
  return posterFallback.value[it.item_id] || it.poster_url || ''
}
async function fillPoster(it) {
  const id = it.item_id
  if (!id || posterTried.has(id)) return
  posterTried.add(id)
  const skey = status.value?.servers?.[0]?.skey
  if (!skey) return
  try {
    const r = await api.post(props.api, '/poster', {
      server_id: skey, item_id: id, image_type: 'Primary', max_width: 300, max_height: 450,
    })
    if (r?.data_url) posterFallback.value = { ...posterFallback.value, [id]: r.data_url }
  } catch (e) { /* 无海报 */ }
}
async function refreshStatus() {
  try {
    const st = await api.get(props.api, '/status')
    const wasRunning = !!status.value?.running
    status.value = st || status.value
    if (!st?.running && wasRunning) {
      finishedAt.value = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      await load()
      emit('notify', '扫描完成')
    }
  } catch (e) { /* 轮询失败静默 */ }
}
function startPoll() {
  if (poll) return
  poll = setInterval(refreshStatus, 1500)
}
async function startScan(mode) {
  if (running.value) return
  const skey = await ensureServer()
  if (!skey) return emit('notify', 'Emby 未连接')
  try {
    scanKind.value = mode === 'full' ? '全量扫描' : '增量扫描'
    finishedAt.value = ''
    status.value = { ...(status.value || {}), running: true, kind: mode === 'full' ? 'full' : 'incremental', phase: '准备', done: 0, total: 0 }
    await api.post(props.api, mode === 'full' ? '/scan' : '/scan_incremental', { server_id: skey })
    emit('notify', scanKind.value + '已开始')
    startPoll()
    setTimeout(refreshStatus, 800)
  } catch (e) {
    status.value = { ...(status.value || {}), running: false }
    emit('notify', e.message || '扫描启动失败')
  }
}
function scrollPosters(dir) {
  const el = posters.value
  if (!el) return
  el.scrollBy({ left: dir * Math.max(220, el.clientWidth - 40), behavior: 'smooth' })
}
function metaOf(it) {
  const w = wash.value[it.item_id] || {}
  const bits = []
  if (w.v_res_class) bits.push(w.v_res_class)
  if (w.v_hdr) bits.push(w.v_hdr === 'DolbyVision' ? 'DV' : w.v_hdr)
  if (it.type === 'Series' && w.detail?.length) bits.push(`${w.detail.length} 集未达标`)
  else if (w.reasons?.length) bits.push(String(w.reasons[0]).slice(0, 16))
  return bits.filter(Boolean).join(' · ')
}
onMounted(() => {
  load()
})
onUnmounted(() => {
  if (poll) clearInterval(poll)
})
</script>

<template>
  <div class="dash-page">
    <div class="dash-status">
      <span class="v5-pill" :class="{ warn: !embyOnline }"><i></i>依赖 {{ embyOnline ? '正常' : '异常' }}</span>
      <span class="v5-pill" :class="{ warn: !embyOnline }"><i :style="{ background: embyOnline ? '#4ad6a4' : '#f0787d' }"></i>Emby {{ embyOnline ? '在线' : '离线' }}</span>
      <span class="v5-pill scanpill" :class="scanPill.cls"><i></i>{{ scanPill.text }}</span>
    </div>

    <div class="dash-quick">
      <b>快速操作</b>
      <button class="btn btn-primary" :disabled="running" @click="startScan('full')"><Icon name="scan"/>全量扫描</button>
      <button class="btn btn-ghost" :disabled="running" @click="startScan('incremental')"><Icon name="refresh"/>增量扫描</button>
      <div class="dash-progress" :class="{ live: running && !progressKnown }"><i :style="{ width: progressPct + '%' }"></i></div>
      <span class="dash-pct">{{ running ? (progressKnown ? progressPct + '%' : '···') : '—' }}</span>
    </div>

    <div class="dash-main">
      <div class="dash-left">
        <div class="dash-stats">
          <div class="dash-stat"><span>已订阅</span><b>{{ counts.subscribed }}</b></div>
          <div class="dash-stat"><span>正在洗</span><b>{{ counts.washing }}</b></div>
          <div class="dash-stat"><span>等待订阅</span><b>{{ counts.confirm }}</b></div>
          <div class="dash-stat"><span>已入库</span><b>{{ counts.total }}</b></div>
        </div>

        <div class="need-panel">
          <div class="need-head">
            <b>需洗</b><span>{{ counts.need }} 个条目</span>
          </div>
          <div v-if="loading" class="dash-empty">加载中…</div>
          <div v-else-if="!need.length" class="dash-empty">当前没有需洗条目</div>
          <div v-else ref="posters" class="need-grid">
            <div v-for="it in need" :key="it.item_id" class="poster-card">
              <div class="poster-img">
                <img v-if="posterOf(it)" :src="posterOf(it)" alt="" loading="lazy" @error="fillPoster(it)">
                <span v-else>{{ (it.title || '?')[0] }}</span>
                <em>需洗</em>
                <i class="poster-name">{{ it.title }}</i>
              </div>
              <div class="poster-meta">{{ metaOf(it) }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="dash-panel">
        <div class="side-title">任务状态</div>
        <div class="tt-row"><i class="ttdot teal"></i><b>定时全量</b><span>{{ intervalText }} · {{ running && status?.kind === 'full' ? '运行中' : '等待' }}</span></div>
        <div class="tt-row"><i class="ttdot purple"></i><b>增量扫描</b><span>{{ running && status?.kind === 'incremental' ? '运行中' : '等待' }}</span></div>
        <div class="tt-row"><i class="ttdot gold"></i><b>探测续跑</b><span>{{ running && phase === '探测技术参数' ? '进行中' : '空闲' }}</span></div>

        <div class="panel-sep"></div>

        <div class="side-title">Emby 状态</div>
        <div class="live" :class="{ off: !embyOnline }"><i></i><b>{{ embyOnline ? '在线' : '离线' }}</b></div>
        <div class="ekv"><span>服务器</span><b>{{ servers.length }} 台</b></div>
        <div class="ekv"><span>媒体库</span><b>{{ libCount }} 个</b></div>
        <div class="ekv"><span>上次扫描</span><b>{{ lastScanText }}</b></div>
        <div v-if="libNames.length" class="lib-tags">
          <span v-for="n in libNames" :key="n">{{ n }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dash-page { display: flex; flex-direction: column; height: 100%; min-height: 0; gap: 10px; margin-right: -7px; }
.dash-status { display: flex; align-items: center; gap: 7px; flex: 0 0 auto; }
.v5-pill { display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px; border-radius: 999px;
  border: 1px solid rgba(255,255,255,.08); background: rgba(255,255,255,.035); font-size: 9.5px; color: #9aa7b8; }
.v5-pill i { width: 6px; height: 6px; border-radius: 50%; background: #4ad6a4; box-shadow: 0 0 7px rgba(74,214,164,.6); }
.v5-pill.warn i { background: #f0787d; box-shadow: 0 0 7px rgba(240,120,125,.5); }
.v5-pill.scanpill i { background: #a78bfa; box-shadow: 0 0 7px rgba(167,139,250,.5); }
.v5-pill.scanpill.idle i { background: #56626f; box-shadow: none; }
.v5-pill.scanpill.done i { background: #4ad6a4; }
.dash-quick { display: flex; align-items: center; gap: 8px; padding: 9px 11px; border-radius: 10px; flex: 0 0 auto;
  border: 1px solid rgba(255,255,255,.075); background: rgba(255,255,255,.03); }
.dash-quick > b { font-size: 10.5px; color: #dbe4ef; margin-right: 2px; white-space: nowrap; }
.dash-quick .btn { height: 26px; font-size: 10px; display: inline-flex; align-items: center; gap: 4px; }
.dash-quick .btn .i { width: 12px; height: 12px; }
.dash-progress { flex: 1; min-width: 70px; height: 4px; border-radius: 3px; background: rgba(255,255,255,.08); overflow: hidden; margin-left: 6px; position: relative; }
.dash-progress i { display: block; height: 100%; width: 0; background: linear-gradient(90deg,#7c4dff,#b79cff); transition: width .3s; }
.dash-progress.live i { width: 45% !important; transition: none; animation: slide 1.1s ease-in-out infinite; }
@keyframes slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(240%); } }
.dash-pct { width: 30px; text-align: right; font-size: 9px; color: #8d9aab; }
.dash-stats { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 7px; flex: 0 0 auto; }
.dash-stat { padding: 9px 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,.07); background: rgba(255,255,255,.03); }
.dash-stat span { display: block; font-size: 9px; color: #7d8897; margin-bottom: 2px; }
.dash-stat b { display: block; font-size: 19px; color: #dbe4ef; }
.dash-main { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0,1fr) 232px; gap: 10px; }
.dash-left { display: flex; flex-direction: column; min-height: 0; gap: 8px; }
.dash-panel { min-height: 0; overflow-y: auto; border: 1px solid rgba(255,255,255,.075); border-radius: 9px;
  background: rgba(255,255,255,.03); padding: 11px; display: flex; flex-direction: column; }
.panel-sep { height: 1px; background: rgba(255,255,255,.08); margin: 10px 0; }
.tt-row { display: flex; align-items: center; gap: 5px; font-size: 8.5px; color: #7d8897; white-space: nowrap; overflow: hidden; margin-bottom: 4px; }
.tt-row b { font-weight: 500; color: #cfdae8; flex: 0 0 auto; }
.tt-row span { overflow: hidden; text-overflow: ellipsis; }
.ttdot { width: 5px; height: 5px; border-radius: 50%; flex: 0 0 5px; }
.ttdot.teal { background: #4ad6a4; }
.ttdot.purple { background: #a78bfa; }
.ttdot.gold { background: #f5c451; }
.dash-sec { display: flex; align-items: center; gap: 7px; flex: 0 0 auto; }
.dash-sec b { font-size: 12px; color: #dbe4ef; }
.dash-sec span { font-size: 9.5px; color: #7d8897; }
.dash-sec .mini-link { margin-left: auto; }
.need-panel { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 10px 11px;
  border: 1px solid rgba(255,255,255,.075); border-radius: 10px; background: rgba(255,255,255,.03); }
.need-head { display: flex; align-items: center; gap: 7px; flex: 0 0 auto; margin-bottom: 8px; }
.need-head b { font-size: 12px; color: #dbe4ef; }
.need-head span { font-size: 9.5px; color: #7d8897; }
.need-grid { flex: 1; min-height: 0; overflow-y: auto; display: grid; grid-template-columns: repeat(4, minmax(0,1fr));
  grid-auto-rows: auto; gap: 10px 9px; align-content: start; padding-right: 3px;
  scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.22) transparent; }
.need-grid::-webkit-scrollbar { width: 5px; }
.need-grid::-webkit-scrollbar-thumb { background: rgba(255,255,255,.2); border-radius: 3px; }
.poster-card { min-width: 0; display: flex; flex-direction: column; align-items: center; }
.poster-img { position: relative; width: 100px; max-width: 100%; aspect-ratio: 2 / 3; flex: 0 0 auto; border-radius: 9px; overflow: hidden; background: #1b2028;
  border: 1px solid rgba(255,255,255,.07); }
.poster-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
.poster-img > span { display: grid; place-items: center; height: 100%; font-size: 28px; color: rgba(255,255,255,.6); }
.poster-img em { position: absolute; left: 6px; top: 6px; font-style: normal; font-size: 8px; padding: 2px 5px; border-radius: 4px;
  background: rgba(240,120,125,.92); color: #fff; }
.poster-img:after { content: ""; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(180deg, transparent 46%, rgba(0,0,0,.8)); }
.poster-name { position: absolute; left: 8px; right: 8px; bottom: 7px; z-index: 2; font-style: normal; font-size: 10px; color: #fff;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.poster-meta { margin-top: 4px; width: 108px; max-width: 100%; text-align: center; font-size: 9px; color: #7d8897; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.poster-arrow { display: none; }
.dash-panel .lib-tags { margin-top: auto; }
.side-title { font-size: 10px; font-weight: 600; color: #dbe4ef; margin-bottom: 8px; }
.task-line { display: flex; gap: 7px; align-items: flex-start; margin-bottom: 7px; }
.tico { width: 22px; height: 22px; flex: 0 0 22px; border-radius: 6px; display: grid; place-items: center; font-style: normal; font-size: 11px; }
.tico.teal { background: rgba(74,214,164,.18); color: #7ee9c3; }
.tico.purple { background: rgba(139,92,246,.18); color: #c4b5fd; }
.tico.gold { background: rgba(245,196,81,.16); color: #f5c451; }
.task-line b { display: block; font-size: 9.5px; color: #dbe4ef; font-weight: 500; }
.task-line span { display: block; font-size: 8.5px; color: #6f7c8d; margin-top: 2px; }
.live { display: flex; align-items: center; gap: 5px; font-size: 10px; color: #dbe4ef; margin: 4px 0 7px; }
.live i { width: 7px; height: 7px; border-radius: 50%; background: #4ad6a4; box-shadow: 0 0 7px rgba(74,214,164,.6); }
.live.off i { background: #f0787d; box-shadow: 0 0 7px rgba(240,120,125,.5); }
.ekv { display: flex; justify-content: space-between; font-size: 9px; color: #7d8897; margin-top: 4px; }
.ekv b { color: #cfdae8; font-weight: 400; }
.lib-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; padding-top: 7px; border-top: 1px dashed rgba(255,255,255,.08); }
.lib-tags span { font-size: 8px; padding: 2px 6px; border-radius: 999px; color: #a9c6ff;
  background: rgba(76,141,255,.12); border: 1px solid rgba(76,141,255,.2); }
.dash-empty { flex: 1; display: grid; place-items: center; color: #6f7c8d; font-size: 11px; }
</style>
