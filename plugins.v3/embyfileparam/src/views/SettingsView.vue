<script setup>
import { computed, onMounted, ref } from 'vue'
import api from '../api/client.js'

const props = defineProps({
  api: { type: Object, default: () => ({}) },
  target: { type: String, default: '' },
  refreshKey: { type: Number, default: 0 },
  initialConfig: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['action', 'notify', 'navigate'])

const enabled = ref(false)
const notifyOn = ref(false)
const scanInterval = ref(0)
const movieRule = ref('')
const tvRule = ref('')
const ruleGroups = ref([])
const servers = ref([])
const libraryRules = ref({})
const selectedMap = ref({})
const libLoading = ref(false)
const saving = ref(false)
const scanBusy = ref(false)

const ruleOptions = computed(() => ruleGroups.value.map(g => ({ title: g.name || g.rule || g, value: g.rule || g.name || g })))
const libraryNames = computed(() => {
  const names = new Set()
  for (const sv of servers.value || []) for (const l of (sv.libraries || [])) if (l.Name) names.add(l.Name)
  return [...names].sort()
})
const libModes = [{ title: '跟随全局', value: 'global' }, { title: 'MP 规则组', value: 'mp' }, { title: '自定义参数', value: 'custom' }]
const libRes = [{ title: '不限', value: 'any' }, { title: '2160p', value: '2160p' }, { title: '1080p', value: '1080p' }, { title: '720p', value: '720p' }]
const libAudio = [{ title: '不限', value: 'any' }, { title: '5.1', value: '51' }, { title: 'Atmos', value: 'atmos' }]

function libCfg(name) {
  let v = libraryRules.value[name]
  if (typeof v === 'string') v = { mode: 'mp', rule: v }
  if (!v || typeof v !== 'object') v = { mode: 'global' }
  if (!v.mode) v.mode = 'global'
  if (!v.custom || typeof v.custom !== 'object') v.custom = { resolution: 'any', min_bitrate: 0, zh_sub: false, audio: 'any' }
  libraryRules.value[name] = v
  return v
}

function isChecked(skey, id) { return !!((selectedMap.value[skey] || {})[id]) }
function setChecked(skey, id, v) {
  if (!selectedMap.value[skey]) selectedMap.value[skey] = {}
  selectedMap.value[skey][id] = !!v
}
function libCount(skey) { return Object.keys(selectedMap.value[skey] || {}).filter(k => selectedMap.value[skey][k]).length }

async function load() {
  try {
    const [cfg, libs, rules] = await Promise.all([
      api.get(props.api, '/config'),
      api.get(props.api, '/emby_libraries'),
      api.get(props.api, '/wash_rules'),
    ])
    enabled.value = !!cfg.enabled
    notifyOn.value = !!cfg.notify
    scanInterval.value = cfg.scan_interval || 0
    movieRule.value = cfg.wash_default_movie_rule || ''
    tvRule.value = cfg.wash_default_tv_rule || ''
    const raw = cfg.library_rules || {}
    const norm = {}
    for (const k in raw) {
      const v = raw[k]
      norm[k] = typeof v === 'string'
        ? { mode: 'mp', rule: v, custom: { resolution: 'any', min_bitrate: 0, zh_sub: false, audio: 'any' } }
        : { mode: v?.mode || 'global', rule: v?.rule || '',
            custom: { resolution: 'any', min_bitrate: 0, zh_sub: false, audio: 'any', ...(v?.custom || {}) } }
    }
    libraryRules.value = norm
    const data = libs?.data ?? (Array.isArray(libs) ? libs : [])
    servers.value = Array.isArray(data) ? data : []
    ruleGroups.value = rules?.all || rules?.rules || []
    const sel = cfg.selected_libraries || {}
    const sm = {}
    for (const k in sel) {
      sm[k] = {}
      for (const id of (sel[k] || [])) sm[k][String(id)] = true
    }
    selectedMap.value = sm
  } catch (e) { emit('notify', e.message || '加载失败') }
}

async function withServer() {
  try {
    const st = await api.get(props.api, '/status')
    return st?.servers?.[0]?.skey || ''
  } catch (e) { return '' }
}
async function startScan(mode) {
  const skey = await withServer()
  if (!skey) { emit('notify', 'Emby 未连接'); return }
  scanBusy.value = true
  try {
    const r = await api.post(props.api, mode === 'full' ? '/scan' : '/scan_incremental', { server_id: skey })
    emit('notify', r?.message || (mode === 'full' ? '全量扫描已开始' : '增量扫描已开始'))
  } catch (e) { emit('notify', e.message || '扫描启动失败') }
  finally { scanBusy.value = false }
}
async function clearDatabase() {
  if (!window.confirm('确定重置数据库？会清空已扫描的条目/流信息，之后需要重新扫描。')) return
  scanBusy.value = true
  try {
    const r = await api.post(props.api, '/clear_db', {})
    emit('notify', r?.message || '数据库已重置')
  } catch (e) { emit('notify', e.message || '重置失败') }
  finally { scanBusy.value = false }
}
async function save() {
  saving.value = true
  try {
    const selectedLibraries = {}
    for (const sv of servers.value || []) {
      const m = selectedMap.value[sv.skey] || {}
      selectedLibraries[sv.skey] = Object.keys(m).filter(id => m[id])
    }
    await api.post(props.api, '/config', {
      enabled: enabled.value,
      selected_libraries: selectedLibraries,
      notify: notifyOn.value,
      scan_interval: Number(scanInterval.value) || 0,
      wash_default_movie_rule: movieRule.value || '',
      wash_default_tv_rule: tvRule.value || '',
      library_rules: libraryRules.value,
    })
    emit('notify', '配置已保存')
    emit('action')
  } catch (e) { emit('notify', e.message || '保存失败') }
  finally { saving.value = false }
}
onMounted(load)
</script>

<template>
  <div class="page-pane">
    <div class="page-head">
      <div><div class="page-title">设置</div><div class="page-sub">扫描、订阅、媒体库</div></div>
      <div class="page-actions">
        <button class="btn btn-primary" :disabled="saving" @click="save">保存设置</button>
      </div>
    </div>
    <div class="settings-grid">
      <section class="set-card">
        <div class="set-title">基础</div>
        <div class="set-row"><div><b>启用插件</b><span>关闭后不再定时扫描</span></div><button class="switch" :class="{ on: enabled }" @click="enabled = !enabled"></button></div>
        <div class="set-row"><div><b>通知</b><span>任务完成/失败推送 MP</span></div><button class="switch" :class="{ on: notifyOn }" @click="notifyOn = !notifyOn"></button></div>
        <div class="set-row"><div><b>扫描周期</b><span>分钟，0 为关闭</span></div><input class="set-line" type="number" v-model.number="scanInterval"></div>
      </section>


    </div>

    <section class="set-card" style="margin-top:12px">
      <div class="set-title">Emby 媒体库（扫描范围）</div>
      <div class="efp-hint" style="font-size:11px;opacity:.6;margin-bottom:8px">勾选需要扫描/入库的媒体库；未勾选的库不会出现在媒体库页。</div>
      <div v-if="!servers.length" class="dash-empty">未检测到 Emby 服务 —— 请先在 MP 接入 Emby</div>
      <div v-for="sv in servers" :key="sv.skey" class="libgroup">
        <div class="libgroup-head">
          <span>{{ sv.server_name || sv.skey }}</span>
          <span class="libgroup-url">{{ sv.server_url }}</span>
          <span class="libgroup-count">{{ libCount(sv.skey) }}/{{ (sv.libraries || []).length }} 已选</span>
        </div>
        <div class="libgrid">
          <label v-for="l in (sv.libraries || [])" :key="sv.skey + '-' + l.Id" class="lib-cb">
            <input type="checkbox" :checked="isChecked(sv.skey, l.Id)" @change="setChecked(sv.skey, l.Id, $event.target.checked)">
            <span>{{ l.Name }}</span>
            <em>{{ l.Type || '' }}</em>
          </label>
        </div>
      </div>
    </section>


    <section class="set-card" style="margin-top:12px">
      <div class="set-title">连接</div>
      <div v-if="!servers.length" class="dash-empty">未连接 Emby</div>
      <div v-for="sv in servers" :key="'conn-' + sv.skey" class="conn-row">
        <b>{{ sv.server_name || sv.skey }}</b><span>{{ sv.server_url || '' }}</span>
      </div>
    </section>



  </div>
</template>

<style scoped>
.lib-rule-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 5px 0; border-bottom: 1px solid rgba(255,255,255,.05); }
.lib-rule-name { width: 180px; flex: 0 0 180px; font-size: 12px; }
.lib-rule-check { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: #aab6c6; }

.libgroup { border: 1px solid rgba(255,255,255,.07); border-radius: 8px; padding: 8px 10px; margin-top: 8px; }
.libgroup-head { display: flex; align-items: baseline; gap: 8px; font-size: 12px; color: #dbe4ef; margin-bottom: 6px; }
.libgroup-url { color: #6f7c8d; font-size: 10px; }
.libgroup-count { margin-left: auto; color: #8c99aa; font-size: 10px; }
.libgrid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 4px 12px; }
.lib-cb { display: flex; align-items: center; gap: 6px; font-size: 11px; color: #c2cedd; padding: 2px 0; cursor: pointer; }
.lib-cb input { accent-color: #8b5cf6; }
.lib-cb em { color: #6f7c8d; font-style: normal; font-size: 9px; }

.data-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.btn.danger { color: #ff9b9b; border-color: rgba(240,120,125,.35); }

.conn-row { display: flex; align-items: baseline; gap: 8px; padding: 4px 0; font-size: 11px; }
.conn-row span { color: #6f7c8d; font-size: 10px; }
</style>
