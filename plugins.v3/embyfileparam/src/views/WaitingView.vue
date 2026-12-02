<script setup>
import { computed, onMounted, ref } from 'vue'
import api from '../api/client.js'

const props = defineProps({
  api: { type: Object, default: () => ({}) },
  target: { type: String, default: '' },
  refreshKey: { type: Number, default: 0 },
  initialConfig: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['action', 'notify'])

const items = ref([])
const wash = ref({})
const waiting = ref([])
const hidden = ref(new Set())
const loading = ref(false)
const serverSkey = ref('')
const filterType = ref('')
const tab = ref('confirm')
const posterFallback = ref({})
const posterTried = ref(new Set())

async function fillPoster(it) {
  const id = it.item_id
  if (!id || posterTried.value.has(id)) return
  const s = new Set(posterTried.value)
  s.add(id)
  posterTried.value = s
  try {
    const r = await api.post(props.api, '/poster', {
      server_id: serverSkey.value, item_id: id, image_type: 'Primary', max_width: 300, max_height: 450,
    })
    if (r?.data_url) posterFallback.value = { ...posterFallback.value, [id]: r.data_url }
  } catch (e) { /* 无海报 */ }
}
function posterOf(it) {
  return posterFallback.value[it.item_id] || it.poster || ''
}

const candidates = computed(() => {
  const subscribed = new Set(waiting.value.map(x => x.item_id))
  const posterMap = {}
  for (const it of items.value) posterMap[it.item_id] = it.poster_url || ''
  return Object.values(wash.value)
    .filter(it => !subscribed.has(it.item_id) && !hidden.value.has(it.item_id))
    .map(it => ({
      ...it,
      season: 0,
      poster: it.poster || posterMap[it.item_id] || '',
      reason: (it.reasons || []).slice(0, 2).join(' · '),
      candidate: true,
    }))
})
const shown = computed(() => {
  const base = tab.value === 'confirm' ? candidates.value : waiting.value
  return base.filter(it => !filterType.value || it.type === filterType.value)
})

async function ensureServer() {
  if (serverSkey.value) return true
  try {
    const st = await api.get(props.api, '/status')
    const s = st?.servers?.[0]
    if (s?.skey) { serverSkey.value = s.skey; return true }
  } catch (e) { /* ignore */ }
  return false
}
async function load() {
  if (!(await ensureServer())) return
  loading.value = true
  try {
    const [r, w, wt] = await Promise.all([
      api.post(props.api, '/items', { server_id: serverSkey.value, page: 1, size: 5000 }),
      api.post(props.api, '/wash_check', { server_id: serverSkey.value }),
      api.post(props.api, '/wait_list', { server_id: serverSkey.value }),
    ])
    items.value = r?.items || []
    const m = {}
    for (const it of w?.items || []) m[it.item_id] = it
    wash.value = m
    waiting.value = wt?.items || []
  } catch (e) { emit('notify', e.message || '加载失败') }
  finally { loading.value = false }
}
async function subscribeOne(it) {
  try {
    const r = await api.post(props.api, '/subscribe', { server_id: serverSkey.value, item_id: it.item_id })
    emit('notify', r?.message || '已添加订阅')
    await load()
    tab.value = 'washing'
  } catch (e) { emit('notify', e.message || '订阅失败') }
}
async function skipCandidate(it) {
  const s = new Set(hidden.value)
  s.add(it.item_id)
  hidden.value = s
  emit('notify', '已从待确认列表跳过')
}
async function deleteWashing(it) {
  try {
    const r = await api.post(props.api, '/skip_subscription', {
      server_id: serverSkey.value, item_id: it.item_id, season: it.season || 0,
    })
    emit('notify', r?.message || '已删除订阅')
    await load()
  } catch (e) { emit('notify', e.message || '删除失败') }
}
onMounted(load)
</script>

<template>
  <div class="waiting-page">
    <div class="waiting-head">
      <div class="waiting-head-left">
        <div class="waiting-title">洗版等待</div>
        <div class="waiting-sub">待确认订阅 / 正在洗</div>
      </div>
      <div class="waiting-filters">
        <button class="wf" :class="{ on: !filterType }" @click="filterType = ''">全部</button>
        <button class="wf" :class="{ on: filterType === 'Movie' }" @click="filterType = 'Movie'">电影</button>
        <button class="wf" :class="{ on: filterType === 'Series' }" @click="filterType = 'Series'">剧集</button>
        <button class="wf" @click="load">刷新</button>
      </div>
    </div>

    <div class="wait-tabs">
      <button class="wait-tab" :class="{ on: tab === 'confirm' }" @click="tab = 'confirm'">待确认订阅 <em>{{ candidates.length }}</em></button>
      <button class="wait-tab" :class="{ on: tab === 'washing' }" @click="tab = 'washing'">正在洗 <em>{{ waiting.length }}</em></button>
    </div>

    <div v-if="loading" class="wait-empty">加载中…</div>
    <div v-else-if="!shown.length" class="wait-empty">
      {{ tab === 'confirm' ? '没有待确认的条目' : '没有正在洗的订阅' }}
      <span>在媒体库把需洗条目加入订阅后，会出现在这里</span>
    </div>
    <div v-else class="waiting-grid">
      <div v-for="it in shown" :key="it.item_id + '-' + (it.season || 0)" class="wait-card">
        <div class="wait-poster">
          <img v-if="posterOf(it)" :src="posterOf(it)" class="wait-poster-img" alt="" @error="fillPoster(it)">
          <div v-else class="wait-poster-ph">{{ (it.title || '?')[0] }}</div>
          <span class="wait-badge">{{ tab === 'confirm' ? '待确认' : '正在洗' }}</span>
        </div>
        <div class="wait-title">{{ it.title }}</div>
        <div class="wait-sub">{{ it.reason || '' }}</div>
        <div class="wait-actions">
          <template v-if="tab === 'confirm'">
            <button class="wait-sub-btn" @click="subscribeOne(it)">订阅</button>
            <button class="wait-skip" @click="skipCandidate(it)">跳过</button>
          </template>
          <button v-else class="wait-skip" @click="deleteWashing(it)">删除订阅</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wait-tabs { display: flex; gap: 4px; margin: 0 0 10px; border-bottom: 1px solid rgba(255,255,255,.07); }
.wait-tab { height: 30px; padding: 0 12px; background: none; border: 0; border-bottom: 2px solid transparent;
  color: #8d9aab; font-family: inherit; font-size: 11px; cursor: pointer; }
.wait-tab em { font-style: normal; margin-left: 4px; color: #6f7c8d; }
.wait-tab.on { color: #dce9ff; border-bottom-color: #8b5cf6; }
.wait-tab.on em { color: #a78bfa; }
.waiting-grid { grid-template-columns: repeat(5, 1fr) !important; gap: 10px !important; }
.wait-card { min-width: 0; }
.wait-poster { position: relative; width: 100%; aspect-ratio: 2 / 3; height: auto !important; border-radius: 6px; overflow: hidden; }
.wait-poster-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.wait-poster-ph { display: grid; place-items: center; height: 100%; font-size: 34px; color: rgba(255,255,255,.65); }
.wait-title { margin-top: 6px; font-size: 11px; color: #dbe4ef; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wait-sub { margin-top: 3px; font-size: 9px; color: #7d8897; line-height: 1.4; min-height: 26px; }
.wait-actions { display: flex; gap: 4px; margin-top: 5px; }
.wait-sub-btn { flex: 1; height: 24px; border-radius: 5px; border: 1px solid rgba(139,92,246,.4);
  background: rgba(139,92,246,.12); color: #d8c8ff; font-family: inherit; font-size: 10px; cursor: pointer; }
.wait-skip { flex: 1; height: 24px; border-radius: 5px; border: 1px solid rgba(240,120,125,.3);
  background: rgba(240,120,125,.06); color: #ff9b9b; font-family: inherit; font-size: 10px; cursor: pointer; }
.wait-skip:hover { background: rgba(240,120,125,.14); }
.wait-sub-btn:hover { background: rgba(139,92,246,.2); }
.wait-empty span { display: block; margin-top: 4px; font-size: 10px; color: #5f6b79; }
</style>
