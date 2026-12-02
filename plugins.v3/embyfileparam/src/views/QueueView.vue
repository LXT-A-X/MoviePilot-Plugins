<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import api from '../api/client.js'

const props = defineProps({
  api: { type: Object, default: () => ({}) },
  target: { type: String, default: '' },
  refreshKey: { type: Number, default: 0 },
  initialConfig: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['action', 'notify'])
const toast = inject('moviepilot:toast', null)

const serverSkey = ref('')
const items = ref([])           // 不达标清单（/wash_check 全量结果）
const washChecking = ref(false)
const subscribing = ref(null)   // 正在订阅的 item_id
const subscribingAll = ref(false)   // 一键订阅（全清单）
const filterType = ref('')
const washRules = ref([])       // MP 规则组下拉选项 [{title, value:rule}]（不预设，全部规则组）
const movieRule = ref('')       // 电影优先级规则组（留空 = 按订阅默认品质）
const tvRule = ref('')          // 剧集优先级规则组（留空 = 按订阅默认品质）
const checked = ref(false)      // 是否已点过洗版检查（空态文案区分）
const posters = ref({})         // item_id → 小海报 data URL（/poster 代理）

async function loadPosters(list) {
  const p = {}
  await Promise.all((list || []).map(async (it) => {
    try {
      const r = await api.post(props.api, '/poster', { server_id: serverSkey.value, item_id: it.item_id })
      if (r?.success) p[it.item_id] = r.data_url
    } catch (e) { /* 海报失败不阻塞，用图标占位 */ }
  }))
  posters.value = p
}

function notify(message, type = 'error') {
  if (toast && typeof toast[type] === 'function') toast[type](message)
}

async function ensureServer() {
  if (serverSkey.value) return true
  for (let i = 0; i < 4; i++) {
    try {
      const st = await api.get(props.api, '/status')
      const s = st?.servers?.[0]
      if (s?.skey) { serverSkey.value = s.skey; return true }
    } catch (e) { /* ignore */ }
    if (i < 3) await new Promise(r => setTimeout(r, 700))
  }
  return false
}

// 类型筛选（数据已在 /wash_check 全量返回；判定类型由后端 rule+type 参数决定）
const filtered = computed(() => items.value.filter(it =>
  !filterType.value || it.type === filterType.value
))

async function loadRules() {
  if (!(await ensureServer())) return
  try {
    const r = await api.post(props.api, '/wash_rules', { server_id: serverSkey.value })
    const all = r?.all || r?.rules || (r?.chain || [])
    washRules.value = all.map(g => ({ title: g.name, value: g.rule }))
    // 不预设选择：默认不选，按 MP「订阅默认品质」判定
  } catch (e) { /* 拉取规则组失败不影响洗版（回退默认品质） */ }
}

async function runWash() {
  if (!(await ensureServer())) return
  washChecking.value = true
  try {
    const r = await api.post(props.api, '/wash_check', {
      server_id: serverSkey.value,
      movie_rule: movieRule.value,
      tv_rule: tvRule.value,
      type: filterType.value,
    })
    const list = r?.items || []
    items.value = list
    checked.value = true
    loadPosters(list)
    if (!list.length) notify('全部达标，无需洗版', 'success')
  } catch (e) {
    notify(e.message || '洗版检查失败')
  } finally { washChecking.value = false }
}

async function addSubscribe(it) {
  if (!it) return
  subscribing.value = it.item_id
  try {
    const r = await api.post(props.api, '/subscribe', { server_id: serverSkey.value, item_id: it.item_id, rule_group: it.ruleGroup || '' })
    notify(r.message || '已添加订阅', r.success === false ? 'error' : 'success')
    if (r.success !== false) {
      items.value = items.value.filter(x => x.item_id !== it.item_id)
    }
  } catch (e) { notify(e.message || '订阅失败') }
  finally { subscribing.value = null }
}

// 一键订阅：把当前筛选结果（不达标清单）批量交给后端，
// 规则组优先用本页已选的 movie_rule/tv_rule，未选则后端回退设置页默认规则组
async function subscribeAll() {
  if (!(await ensureServer())) return
  if (!filtered.value.length) { notify('没有可订阅的不达标条目', 'info'); return }
  subscribingAll.value = true
  try {
    const r = await api.post(props.api, '/subscribe_items', {
      server_id: serverSkey.value,
      item_ids: filtered.value.map(x => x.item_id),
      movie_rule: movieRule.value,
      tv_rule: tvRule.value,
    })
    const okCount = r?.ok_count || 0
    const failedCount = r?.failed_count || 0
    if (okCount) notify(`已添加 ${okCount} 个订阅`, 'success')
    if (failedCount) notify(`失败 ${failedCount} 个（可能已存在相同订阅）`, 'warning')
  } catch (e) {
    notify(e.message || '一键订阅失败')
  } finally { subscribingAll.value = false }
}
const expanded = ref({})   // 剧集不达标逐集明细展开（item_id → bool）
function toggleDetail(id) { expanded.value = { ...expanded.value, [id]: !expanded.value[id] } }
const detailOpen = ref(false)   // 规则对比弹窗
const detailItem = ref(null)
function openDetail(it) { detailItem.value = it; detailOpen.value = true }
function lvlOk(l) { return !!(l && (l.ok || (l.total !== undefined && l.ok_count >= l.total))) }
function curText(l) {
  const c = l && l.cur
  if (!c) return ''
  return `${c.res} · ${c.src} · ${c.hdr} · ${c.cn}`
}
const CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
function lvlLabel(l) { const n = (l && l.level) || 1; return '优先级' + (CN_NUM[n - 1] || n) }
function hitLvl() {
  // 兜底 = 后端判出的 fallback_level（未达最高优先、被该层兜住的条目）
  const it = detailItem.value
  if (!it || !it.fallback_level) return null
  return (it.levels || []).find(l => l.level === it.fallback_level) || null
}
function hitIsLast() {
  // 命中的是否最后一条规则（最后一条才算「兜底」）
  const it = detailItem.value
  const h = hitLvl()
  if (!it || !h || !it.levels || !it.levels.length) return false
  return h.level >= it.levels.length
}
function hitLabel() {
  const h = hitLvl()
  if (!h) return ''
  return `命中「${lvlLabel(h)}」` + (hitIsLast() ? '兜底（未达最高优先组）' : '（未达最高优先组）')
}
function hitChipLbl(l) {
  if (l === hitLvl()) return hitIsLast() ? '命中(兜底)' : '命中'
  return lvlOk(l) ? '命中' : '未命中'
}

watch(() => props.refreshKey, () => loadRules())
watch(() => props.target, () => { if (props.target === 'queue') loadRules() })
onMounted(() => { loadRules() })
onBeforeUnmount(() => {})
</script>

<template>
  <div class="efp-queue">
    <!-- 顶部：洗版检查 + 类型/电影·剧集规则组 -->
    <v-card class="efp-card mb-4">
      <v-card-text class="pt-3 pb-2">
        <div class="efp-q-filters">
          <v-btn size="small" color="primary" variant="flat" :loading="washChecking" @click="runWash">
            <v-icon start size="16">mdi-washing-machine</v-icon>洗版检查
          </v-btn>
          <v-btn size="small" color="success" variant="flat" :loading="subscribingAll" @click="subscribeAll">
            <v-icon start size="16">mdi-plus-box-multiple-outline</v-icon>一键订阅
          </v-btn>
          <v-btn-toggle v-model="filterType" density="compact" variant="tonal" color="primary" mandatory size="small">
            <v-btn value="">全部</v-btn>
            <v-btn value="Movie">电影</v-btn>
            <v-btn value="Series">剧集</v-btn>
          </v-btn-toggle>
          <span class="efp-q-lbl">电影</span>
          <v-select v-model="movieRule" density="compact" variant="outlined" hide-details :clearable="!!movieRule"
                    :items="washRules" item-title="title" item-value="value"
                    :placeholder="washRules.length ? '优先级规则组（留空=默认品质）' : '未读取到规则组'"
                    width="180" style="max-width:180px"></v-select>
          <span class="efp-q-lbl">剧集</span>
          <v-select v-model="tvRule" density="compact" variant="outlined" hide-details :clearable="!!tvRule"
                    :items="washRules" item-title="title" item-value="value"
                    :placeholder="washRules.length ? '优先级规则组（留空=默认品质）' : '未读取到规则组'"
                    width="180" style="max-width:180px"></v-select>
        </div>
        <div class="efp-q-tip">电影、剧集各选一个 MP 优先级规则组后点「洗版检查」，分别判定两类是否符合所选规则；某个留空则该类按 MP「订阅默认品质」判定</div>
      </v-card-text>
    </v-card>

    <v-progress-circular v-if="washChecking" indeterminate color="primary" class="efp-q-loading"></v-progress-circular>

    <v-card v-else-if="!items.length" class="efp-card">
      <v-card-text class="efp-q-empty">{{ checked ? '全部达标，无需洗版' : '点击「洗版检查」开始比对（建议先全量扫描/探测出参数）' }}</v-card-text>
    </v-card>

    <v-card v-else-if="!filtered.length" class="efp-card">
      <v-card-text class="efp-q-empty">当前筛选条件下无不达标条目</v-card-text>
    </v-card>

    <v-card v-else v-for="it in filtered" :key="it.item_id" class="efp-card mb-1" :class="{ 'efp-q-fb': it.fallback_level }">
      <v-card-text class="efp-q-item">
        <div class="efp-q-icon">
          <v-img v-if="posters[it.item_id]" :src="posters[it.item_id]" width="40" height="56" cover class="efp-q-poster"></v-img>
          <v-icon v-else size="26">{{ it.type === 'Movie' ? 'mdi-filmstrip' : 'mdi-television-classic' }}</v-icon>
        </div>
        <div class="efp-q-main">
          <div class="efp-q-title">
            {{ it.title }}
            <v-chip v-if="it.type === 'Movie'" size="x-small" color="primary" variant="flat" class="ml-1">电影</v-chip>
            <v-chip v-else size="x-small" color="secondary" variant="flat" class="ml-1">剧集</v-chip>
            <v-chip v-if="it.v_res_class" size="x-small" variant="flat" class="ml-1">{{ it.v_res_class }}</v-chip>
            <v-btn v-if="it.type === 'Series' && it.detail && it.detail.length" size="x-small" variant="text" class="ml-1"
                   @click="toggleDetail(it.item_id)">
              <v-icon size="14">{{ expanded[it.item_id] ? 'mdi-chevron-up' : 'mdi-chevron-down' }}</v-icon>
              {{ it.detail.length }}集明细
            </v-btn>
          </div>
          <div class="efp-q-reasons">
            <div v-if="it.fallback_level && it.reasons && it.reasons.length" class="efp-q-closest">
              <v-icon size="15" color="warning" class="efp-q-info-btn mr-1" title="查看规则比对" @click="openDetail(it)">mdi-alert-circle</v-icon>
              <span>{{ it.reasons[0] }}</span>
            </div>
            <div v-else-if="it.closest" class="efp-q-closest">
              <v-icon size="15" color="error" class="efp-q-info-btn mr-1" title="查看对不上原因" @click="openDetail(it)">mdi-alert-circle</v-icon>
              <span>{{ it.closest.text }}</span>
            </div>
            <template v-else v-for="(r, i) in (it.reasons || [])" :key="i">
              <span class="efp-q-reason">
                <v-icon v-if="i === 0" size="12" color="error" class="efp-q-info-btn mr-1" title="查看对不上原因" @click="openDetail(it)">mdi-alert-circle</v-icon>
                {{ r }}
              </span>
            </template>
          </div>
          <v-expand-transition>
            <div v-if="expanded[it.item_id] && it.detail && it.detail.length" class="efp-q-detail">
              <div v-for="(d, di) in it.detail" :key="di" class="efp-q-detail-row">
                <span class="efp-q-detail-no">第{{ d.no ?? '?' }}集</span>
                <span class="efp-q-detail-title">{{ d.title }}</span>
                <span v-for="(m, mi) in d.missing" :key="mi" class="efp-q-detail-miss">{{ m }}</span>
              </div>
            </div>
          </v-expand-transition>
        </div>
        <div class="efp-q-right">
          <v-select v-model="it.ruleGroup" density="compact" variant="outlined" hide-details :clearable="!!it.ruleGroup"
                    :items="washRules" item-title="title" item-value="value"
                    placeholder="订阅规则组（留空=默认配置）" width="180" style="max-width:180px"></v-select>
          <v-btn size="small" color="error" variant="flat" :loading="subscribing === it.item_id" @click="addSubscribe(it)">
            <v-icon start size="14">mdi-plus-box-multiple-outline</v-icon>添加订阅洗版
          </v-btn>
        </div>
      </v-card-text>
    </v-card>

    <v-dialog v-model="detailOpen" max-width="620">
      <v-card class="efp-dlg-card" :class="{ 'efp-dlg-fb': hitLvl() }">
        <v-card-title class="efp-dlg-title">{{ detailItem ? ((detailItem.rule_name || '规则对比') + ' · ' + detailItem.title) : '' }}</v-card-title>
        <v-card-text>
          <div v-if="detailItem && detailItem.levels && detailItem.levels.length" class="d-flex align-center mb-2">
            <v-chip v-if="hitLvl()" size="small" color="warning" variant="flat">{{ hitLabel() }}</v-chip>
            <v-chip v-else size="small" color="error" variant="flat">未命中全部优先组</v-chip>
          </div>
          <div v-if="detailItem && detailItem.levels && detailItem.levels.length"
               v-for="l in detailItem.levels" :key="l.level" class="efp-lv" :class="{ 'efp-lv-fb': l === hitLvl() }">
            <div class="d-flex align-center efp-lv-head">
              <v-chip size="x-small" :color="l === hitLvl() ? 'warning' : (lvlOk(l) ? 'success' : 'error')" variant="flat" class="mr-2">{{ hitChipLbl(l) }}</v-chip>
              <span class="efp-lv-expr">{{ lvlLabel(l) }}：{{ l.expr }}</span>
              <span v-if="l.total !== undefined" class="efp-lv-count ml-auto">命中 {{ l.ok_count }}/{{ l.total }} 集</span>
            </div>
            <div v-if="l !== hitLvl() && !lvlOk(l)" class="efp-lv-body">
              <div class="efp-cmp-row"><span class="efp-cmp-lbl">当前</span><span class="efp-cmp-val">{{ curText(l) }}</span></div>
              <div class="efp-cmp-row">
                <span class="efp-cmp-lbl">规则</span>
                <span class="efp-cmp-val efp-cmp-expr">{{ l.expr }}</span>
                <span v-if="(l.missing_cv && l.missing_cv.length) || (l.missing && l.missing.length)" class="efp-lv-miss">
                  <span v-for="(m, mi) in (l.missing_cv || l.missing)" :key="mi" class="efp-lv-chip">{{ m }}</span>
                </span>
                <span v-else class="efp-lv-chip">条件均不满足</span>
              </div>
            </div>
          </div>
          <div v-else-if="detailItem && detailItem.reasons && detailItem.reasons.length">
            <span v-for="(r, i) in detailItem.reasons" :key="i" class="efp-q-reason">
              <v-icon size="12" color="error">mdi-alert-circle</v-icon>{{ r }}
            </span>
          </div>
          <div v-else class="efp-q-empty">无更多明细</div>
        </v-card-text>
        <v-card-actions><v-spacer></v-spacer><v-btn variant="text" @click="detailOpen = false">关闭</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<style scoped>
.efp-q-filters { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.efp-q-lbl { font-size: 12px; color: #9aa0a6; white-space: nowrap; }
.efp-q-tip { font-size: 12px; opacity: .6; margin-top: 8px; }
.efp-q-loading { display: block; margin: 40px auto; }
.efp-q-empty { text-align: center; opacity: .6; padding: 40px !important; }
.efp-q-item { display: flex; align-items: flex-start; gap: 12px; padding: 10px 14px !important; }
.efp-q-fb { border-color: rgba(255,193,7,.45) !important; background: rgba(255,193,7,.05); }
.efp-q-icon { flex-shrink: 0; width: 40px; text-align: center; color: rgba(255,255,255,.55); padding-top: 2px; }
.efp-q-poster { border-radius: 4px; object-fit: cover !important; object-position: center top; }
.efp-q-main { flex: 1; min-width: 0; }
.efp-q-title { font-weight: 600; font-size: 14.5px; display: flex; align-items: center; flex-wrap: wrap; }
.efp-q-reasons { display: flex; flex-direction: column; gap: 2px; margin-top: 4px; font-size: 12.5px; }
.efp-q-reason { display: flex; align-items: baseline; gap: 4px; color: #ffb0b0; }
.efp-q-right { flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
.efp-q-detail { margin-top: 8px; border: 1px solid rgba(255,255,255,.08); border-radius: 6px; padding: 6px 8px; max-height: 260px; overflow-y: auto; background: rgba(255,255,255,.03); }
.efp-q-detail-row { display: flex; align-items: baseline; gap: 8px; font-size: 12.5px; padding: 3px 0; border-bottom: 1px dashed rgba(255,255,255,.06); }
.efp-q-detail-row:last-child { border-bottom: none; }
.efp-q-detail-no { flex-shrink: 0; color: #8ab4f8; min-width: 52px; }
.efp-q-detail-title { flex-shrink: 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: rgba(255,255,255,.85); }
.efp-q-detail-miss { color: #ffb0b0; font-size: 12px; }
.efp-q-closest { display: flex; align-items: center; font-size: 13px; color: #ffc98a; }
.efp-q-info-btn { cursor: pointer; flex-shrink: 0; }
.efp-dlg-card .v-card-text { max-height: 60vh; overflow-y: auto; }
.efp-dlg-title { font-size: 15px !important; }
.efp-lv { border: 1px solid rgba(255,255,255,.08); border-radius: 6px; padding: 8px 10px; margin-bottom: 8px; background: rgba(255,255,255,.03); }
.efp-lv-fb { border-color: rgba(255,193,7,.45) !important; background: rgba(255,193,7,.06); }
.efp-dlg-fb { outline: 1px solid rgba(255,193,7,.55); outline-offset: -1px; }
.efp-lv-head { font-size: 13px; }
.efp-lv-expr { font-family: Consolas, monospace; color: rgba(255,255,255,.9); }
.efp-lv-count { font-size: 12px; color: #8ab4f8; }
.efp-lv-miss { display: inline-flex; flex-wrap: wrap; gap: 4px; }
.efp-lv-body { margin-top: 6px; display: flex; flex-direction: column; gap: 3px; }
.efp-cmp-row { display: flex; align-items: baseline; gap: 8px; font-size: 12.5px; }
.efp-cmp-lbl { flex-shrink: 0; color: #8ab4f8; min-width: 32px; }
.efp-cmp-val { color: rgba(255,255,255,.85); }
.efp-cmp-expr { font-family: Consolas, monospace; color: rgba(255,255,255,.9); }
.efp-lv-chip { font-size: 12px; color: #ffb0b0; background: rgba(255,0,0,.08); border-radius: 4px; padding: 1px 6px; }
.efp-q-sub { flex-shrink: 0; margin-top: 2px; }
</style>