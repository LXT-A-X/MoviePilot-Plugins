<script setup>
import { computed, getCurrentInstance, onMounted, ref } from 'vue'
import Dashboard from '../views/DashboardView.vue'
import Library from '../views/LibraryView.vue'
import Waiting from '../views/WaitingView.vue'
import Settings from '../views/SettingsView.vue'

const props = defineProps({
  api: { type: Object, default: () => ({}) },
  nativeSubscribe: { type: Function, default: null },
  navKey: { type: String, default: 'main' },
  pluginId: { type: String, default: 'EmbyFileParam' },
  sourcePluginId: { type: String, default: '' },
  initialConfig: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['action', 'layout', 'close', 'save'])
const instance = getCurrentInstance()

const navItems = [
  { key: 'dashboard', title: '仪表盘' },
  { key: 'library', title: '媒体库' },
  { key: 'waiting', title: '洗版等待' },
  { key: 'settings', title: '设置' },
]
const active = ref('dashboard')
onMounted(() => { instance?.emit('layout', { maxWidth: '68rem' }) })
const toast = ref('')
let toastTimer = null
function notify(msg) {
  toast.value = String(msg || '')
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.value = '' }, 2600)
}
const views = { dashboard: Dashboard, library: Library, waiting: Waiting, settings: Settings }
const currentView = computed(() => views[active.value] || Library)

function closePlugin() {
  try { emit('close') } catch (e) {
    try { if (window.history.length > 1) window.history.back(); else if (window.close) window.close() } catch (e2) {}
  }
}
</script>

<template>
  <div class="efp-design">
  <div class="app">
    <aside class="nav">
      <div class="brand">
        <div class="brand-mark">
          <svg class="i" style="width:16px;height:16px;color:#fff" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>
        </div>
        <div>
          <div class="brand-title">文件参数提取</div>
          <div class="brand-sub">EMBY FILE PARAM</div>
        </div>
      </div>
      <div class="nav-sep"></div>
      <div v-for="item in navItems" :key="item.key" class="nav-item" :class="{ active: active === item.key }" @click="active = item.key">
        <svg v-if="item.key === 'dashboard'" class="i" viewBox="0 0 24 24"><rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/></svg>
        <svg v-else-if="item.key === 'library'" class="i" viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="15" rx="2.2"/><path d="M3 9h18M8 4.5v15M16 4.5v15"/></svg>
        <svg v-else-if="item.key === 'waiting'" class="i" viewBox="0 0 24 24"><path d="M4 6.5h11M4 12h8M4 17.5h6"/><path d="M17 12.2l4 2.2-4 2.2z"/></svg>
        <svg v-else class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></svg>
        {{ item.title }}
      </div>
      <div class="nav-foot">
        <div class="emby-chip"><span class="dot ok"></span><b>Emby</b><em>在线</em></div>
        <div class="foot-sub">文件参数插件</div>
      </div>
    </aside>

    <main class="content">
      <component :is="currentView" :api="props.api" :target="active" :initial-config="props.initialConfig" @action="emit('action', $event)" @notify="notify" @navigate="active = $event" />
      <div v-if="toast" class="efp-toast">{{ toast }}</div>
    </main>

    <button type="button" class="close" title="关闭插件" @click="closePlugin">×</button>
  </div>
  </div>
</template>

<style scoped>
.efp-design { width: 100%; height: 100%; display: flex; justify-content: center; align-items: flex-start; overflow: auto; }
.efp-design .nav { cursor: pointer; }
</style>

<style>
/* design system (scoped by .efp-design prefix) */
/* ─────────────────────────────────────────────────────────────
   Emby File Param · interactive prototype
   Design tokens + layout mirror the proposed plugin UI.
   ───────────────────────────────────────────────────────────── */
.efp-design *{box-sizing:border-box;margin:0;padding:0}
.efp-design{
  --bg:#0b0d10; --app:#14171c;
  --card:rgba(255,255,255,.038); --card2:rgba(255,255,255,.028);
  --line:rgba(255,255,255,.075); --line2:rgba(255,255,255,.12);
  --text:#e8edf5; --muted:#98a4b5; --dim:#6d7989;
  --blue:#6aa8ff; --gold:#f5c451; --green:#4ad6a4; --purple:#b79cff; --red:#ff7d7d;
  --video:#6aa8ff; --hdr:#f5c451; --audio:#4ad6a4; --sub:#b79cff; --file:#9aa6b6;
}
.efp-design,.efp-design{background:var(--bg)}
.efp-design{font-family:"Microsoft YaHei UI","Microsoft YaHei","Segoe UI",system-ui,sans-serif;
  color:var(--text);-webkit-font-smoothing:antialiased;min-width:1180px}
.efp-design .stage{min-height:100vh;padding:20px 24px 44px;display:flex;flex-direction:column;align-items:center;justify-content:center;
  background:radial-gradient(1000px 640px at 50% -4%,#1b2333 0%,#0d1014 60%,#090b0e 100%)}

/* ── prototype bar ── */
.efp-design .proto-bar{width:1120px;display:flex;align-items:center;gap:14px;margin-bottom:14px}
.efp-design .proto-title{font-size:13px;font-weight:600;letter-spacing:.2px;white-space:nowrap}
.efp-design .proto-title .tag{font-size:9px;font-weight:600;letter-spacing:1px;color:#0d1117;background:#f5c451;
  border-radius:4px;padding:2px 6px;margin-left:8px;vertical-align:2px}
.efp-design .proto-hint{font-size:10.5px;color:#71809a;white-space:nowrap}
.efp-design .proto-jumps{margin-left:auto;display:flex;gap:6px}
.efp-design .proto-jumps button{height:26px;padding:0 10px;border-radius:6px;font-size:10.5px;color:#9fb0c6;
  background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.1);cursor:pointer;
  font-family:inherit;transition:.16s}
.efp-design .proto-jumps button:hover{color:#dce9ff;border-color:rgba(106,168,255,.4);background:rgba(106,168,255,.1)}
.efp-design .proto-jumps button.on{color:#dce9ff;border-color:rgba(106,168,255,.45);background:rgba(106,168,255,.14)}

/* ── app shell ── */
.efp-design .app{width:1120px;height:min(780px,calc(100vh - 172px));min-height:620px;background:var(--app);
  border:1px solid rgba(255,255,255,.085);border-radius:14px;display:flex;overflow:hidden;position:relative;
  box-shadow:0 40px 100px rgba(0,0,0,.6),0 2px 0 rgba(255,255,255,.04) inset}
.efp-design .nav{width:164px;flex:0 0 164px;display:flex;flex-direction:column;padding:18px 0 14px;
  border-right:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.018)}
.efp-design .brand{display:flex;align-items:center;gap:9px;padding:0 15px 15px}
.efp-design .brand-mark{width:30px;height:30px;border-radius:8px;display:grid;place-items:center;
  background:linear-gradient(135deg,#3f7dff,#7b5cff);box-shadow:0 4px 14px rgba(76,125,255,.35)}
.efp-design .brand-title{font-size:13px;font-weight:600;letter-spacing:.2px}
.efp-design .brand-sub{font-size:9.5px;color:var(--dim);margin-top:1px;letter-spacing:.3px}
.efp-design .nav-sep{height:1px;background:rgba(255,255,255,.07);margin:0 15px 10px}
.efp-design .nav-item{display:flex;align-items:center;gap:9px;height:36px;margin:1px 8px;padding:0 10px;
  border-radius:7px;color:#aab5c5;font-size:12.5px;cursor:pointer;user-select:none;transition:.15s}
.efp-design .nav-item .i{width:17px;height:17px;opacity:.85}
.efp-design .nav-item:hover{background:rgba(255,255,255,.04);color:#d5dfec}
.efp-design .nav-item.active{background:rgba(76,141,255,.16);color:#dce9ff;box-shadow:inset 0 0 0 1px rgba(76,141,255,.18)}
.efp-design .nav-item.active .i{color:var(--blue);opacity:1}
.efp-design .nav-badge{margin-left:auto;font-size:9.5px;background:rgba(245,183,78,.16);color:#ffd479;
  border-radius:8px;padding:0 5px;line-height:15px}
.efp-design .nav-foot{margin-top:auto;padding:12px 16px 0;border-top:1px solid rgba(255,255,255,.06);font-size:10px;color:var(--dim)}
.efp-design .nav-foot .row{display:flex;align-items:center;gap:6px;color:#93a0b1;font-size:10.5px}
.efp-design .nav-foot .emby-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:6px;
  border:1px solid rgba(74,214,164,.2);background:rgba(74,214,164,.06);color:#9fe6c0;font-size:10px}
.efp-design .nav-foot .emby-chip b{font-weight:600;color:#c9f5e3}
.efp-design .nav-foot .emby-chip em{font-style:normal;margin-left:auto;color:#7ee9c3}
.efp-design .nav-foot .foot-sub{margin-top:6px;font-size:9px;color:#66727f}
.efp-design .dot{width:6px;height:6px;border-radius:50%;display:inline-block}
.efp-design .dot.ok{background:var(--green);box-shadow:0 0 7px rgba(74,214,164,.55)}

.efp-design .content{flex:1;min-width:0;display:flex;flex-direction:column;padding:15px 17px 16px}
.efp-design .topbar{height:32px;display:flex;align-items:center;flex:0 0 32px;margin-bottom:12px;padding-right:32px}
.efp-design .page-title{font-size:16.5px;font-weight:600;display:flex;align-items:center}
.efp-design .count{font-size:10.5px;font-weight:500;color:#93a0b1;background:rgba(255,255,255,.06);
  border-radius:8px;padding:1px 6px;margin-left:7px}
.efp-design .top-actions{margin-left:auto;display:flex;align-items:center;gap:7px}
.efp-design .seg{display:flex;border:1px solid var(--line);border-radius:7px;overflow:hidden;font-size:11px;background:rgba(255,255,255,.03)}
.efp-design .seg span{padding:4px 9px;color:#93a0b1;cursor:pointer;user-select:none;transition:.15s}
.efp-design .seg span:hover{color:#cfe0ff}
.efp-design .seg span.on{background:rgba(76,141,255,.2);color:#cfe0ff}
.efp-design .mini-select{height:27px;display:flex;align-items:center;gap:6px;padding:0 8px;font-size:11px;color:#aab5c5;
  border:1px solid var(--line);border-radius:7px;background:rgba(255,255,255,.03)}
.efp-design .mini-select .i{width:12px;height:12px;opacity:.6}
.efp-design .icon-btn{width:27px;height:27px;border:1px solid var(--line);border-radius:7px;background:rgba(255,255,255,.03);
  display:grid;place-items:center;color:#aab5c5;cursor:pointer;transition:.15s}
.efp-design .icon-btn:hover{color:#dce9ff;border-color:rgba(106,168,255,.4)}
.efp-design .icon-btn .i{width:13px;height:13px}
.efp-design .main-grid{flex:1;min-height:0;display:grid;grid-template-columns:278px 1fr;gap:11px}
.efp-design .pane{min-height:0;background:var(--card);border:1px solid var(--line);border-radius:11px;overflow:hidden}

/* ── list ── */
.efp-design .list-pane{display:flex;flex-direction:column}
.efp-design .list-tools{padding:9px 9px 8px;border-bottom:1px solid rgba(255,255,255,.055)}
.efp-design .search{height:31px;border:1px solid var(--line2);border-radius:7px;background:rgba(0,0,0,.14);
  display:flex;align-items:center;gap:7px;padding:0 9px;color:var(--dim);font-size:11.5px;transition:.15s}
.efp-design .search:focus-within{border-color:rgba(106,168,255,.45)}
.efp-design .search input{flex:1;background:transparent;border:none;outline:none;color:var(--text);font-family:inherit;font-size:11.5px}
.efp-design .search input::placeholder{color:var(--dim)}
.efp-design .search .i{width:14px;height:14px;opacity:.7}
.efp-design .list-summary{padding:7px 11px;font-size:10px;color:var(--dim);border-bottom:1px solid rgba(255,255,255,.05);
  display:flex;align-items:center;gap:8px}
.efp-design .list-summary b{color:#c9d3e1;font-weight:600}
.efp-design .list-summary .lg{margin-left:auto;display:flex;align-items:center;gap:4px;color:#8c98a8;font-size:9.5px}
.efp-design .list-scroll{flex:1;padding:5px 5px 8px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.2) transparent}
.efp-design .list-scroll::-webkit-scrollbar{width:5px}
.efp-design .list-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:3px}
.efp-design .group-head{display:flex;align-items:center;gap:5px;padding:6px 7px 4px;font-size:11px;color:#c8d2e0;font-weight:600}
.efp-design .group-head .i{width:13px;height:13px;color:#7f8b9c}
.efp-design .gcount{margin-left:auto;font-size:9.5px;color:#8793a3;background:rgba(255,255,255,.055);
  padding:0 6px;line-height:15px;border-radius:8px;font-weight:500}
.efp-design .item{display:flex;align-items:center;gap:8px;padding:6px 7px;border-radius:7px;margin-bottom:1px;cursor:pointer;
  transition:.14s;border:1px solid transparent}
.efp-design .item:hover{background:rgba(255,255,255,.045)}
.efp-design .item.on{background:rgba(76,141,255,.12);box-shadow:inset 0 0 0 1px rgba(76,141,255,.2)}
.efp-design .qdot{width:5.5px;height:5.5px;border-radius:50%;flex:0 0 5.5px}
.efp-design .qdot.bad{background:#f5b74e;box-shadow:0 0 7px rgba(245,183,78,.55)}
.efp-design .qdot.good{background:var(--green);box-shadow:0 0 7px rgba(74,214,164,.4)}
.efp-design .qdot.none{background:#56626f}
.efp-design .item-main{flex:1;min-width:0}
.efp-design .item-title{font-size:12px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:.1px}
.efp-design .item.on .item-title{color:#eaf2ff}
.efp-design .item-sub{font-size:9.5px;color:#8592a3;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.efp-design .item-sub em{font-style:normal;color:#f5b74e}
.efp-design .item-sub em.g{color:#6fd7ae}
.efp-design .empty-list{padding:26px 12px;text-align:center;font-size:11px;color:#6f7c8d}

/* ── detail shell ── */
.efp-design .detail-pane{display:flex;flex-direction:column;min-width:0;position:relative}
.efp-design .d-head{padding:11px 13px;display:flex;align-items:center;gap:11px;flex:0 0 auto;
  border-bottom:1px solid rgba(255,255,255,.055);background:rgba(255,255,255,.014)}
.efp-design .poster{width:55px;height:79px;border-radius:5px;flex:0 0 auto;position:relative;overflow:hidden;
  border:1px solid rgba(255,255,255,.14);box-shadow:0 5px 16px rgba(0,0,0,.45)}
.efp-design .poster::before{content:"";position:absolute;inset:6px;border:1px solid rgba(255,255,255,.16);border-radius:2px}
.efp-design .poster::after{content:attr(data-char);position:absolute;inset:0;display:grid;place-items:center;
  font-size:27px;font-weight:700;color:rgba(255,246,235,.92);text-shadow:0 2px 12px rgba(0,0,0,.8)}
.efp-design .poster.zhou{background:radial-gradient(34px 34px at 50% 36%,rgba(220,68,54,.75),rgba(120,30,26,.25) 62%,transparent 72%),
  radial-gradient(70px 50px at 50% 112%,rgba(14,92,92,.75),transparent 72%),linear-gradient(160deg,#0d2b2b,#081617 55%,#130c0c)}
.efp-design .poster.oppen{background:radial-gradient(36px 36px at 50% 34%,rgba(245,166,66,.75),transparent 70%),
  radial-gradient(80px 50px at 50% 110%,rgba(60,80,120,.7),transparent 72%),linear-gradient(160deg,#2a1c10,#17120d 58%,#0d1016)}
.efp-design .poster.dune{background:radial-gradient(38px 30px at 50% 38%,rgba(245,196,120,.6),transparent 70%),
  linear-gradient(160deg,#3d2a17,#1d1810 58%,#0c0e12)}
.efp-design .poster.anatomy{background:radial-gradient(34px 34px at 50% 36%,rgba(120,170,255,.6),transparent 70%),
  linear-gradient(160deg,#122431,#0b141c 60%,#0a0d12)}
.efp-design .poster.yolo{background:radial-gradient(34px 34px at 50% 36%,rgba(255,120,150,.6),transparent 70%),
  linear-gradient(160deg,#33141f,#1b0d12 60%,#0d0a0c)}
.efp-design .poster.threebody{background:radial-gradient(34px 34px at 50% 36%,rgba(80,180,220,.65),transparent 70%),
  linear-gradient(160deg,#0d2733,#08161c 58%,#0a0c10)}
.efp-design .poster.blossoms{background:radial-gradient(34px 34px at 50% 36%,rgba(240,120,180,.6),transparent 70%),
  linear-gradient(160deg,#2b1226,#180b14 58%,#0d090b)}
.efp-design .d-title{font-size:17px;font-weight:600;line-height:1.25;letter-spacing:.2px}
.efp-design .d-sub{margin-top:4px;display:flex;align-items:center;gap:7px;font-size:10.5px;color:#8e9aab;flex-wrap:wrap}
.efp-design .d-sub .sep{width:1px;height:9px;background:rgba(255,255,255,.14)}
.efp-design .chip-mini{font-size:9.5px;padding:1px 6px;border-radius:5px;color:#a9c6ff;
  background:rgba(76,141,255,.12);border:1px solid rgba(76,141,255,.2)}
.efp-design .head-actions{margin-left:auto;display:flex;align-items:center;gap:5px;align-self:flex-start;margin-top:2px}
.efp-design .icon-ghost{width:26px;height:26px;border-radius:6px;display:grid;place-items:center;color:#8793a3;
  border:1px solid transparent;cursor:pointer;transition:.15s}
.efp-design .icon-ghost:hover{color:#dce9ff;background:rgba(255,255,255,.05)}
.efp-design .icon-ghost .i{width:14px;height:14px}

.efp-design .ver-strip{display:flex;align-items:center;gap:5px;padding:0 12px 8px;flex:0 0 auto;flex-wrap:wrap;row-gap:4px}
.efp-design .ver-label{font-size:9px;color:#7e8b9c;margin-right:1px}
.efp-design .ver-btn{font-size:9px;color:#aab5c5;border:1px solid rgba(255,255,255,.11);border-radius:5px;
  padding:2px 7px;background:rgba(255,255,255,.02);white-space:nowrap;cursor:pointer;font-family:inherit;transition:.15s}
.efp-design .ver-btn:hover{color:#dce9ff;border-color:rgba(106,168,255,.4)}
.efp-design .ver-btn.on{color:#cfe0ff;border-color:rgba(76,141,255,.35);background:rgba(76,141,255,.12)}
.efp-design .ver-hint{margin-left:auto;font-size:8.5px;color:#66727f}

.efp-design .detail-scroll{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;
  scrollbar-color:rgba(255,255,255,.22) transparent;padding-bottom:8px}
.efp-design .detail-scroll::-webkit-scrollbar{width:6px}
.efp-design .detail-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.2);border-radius:3px}

/* ── verdict ── */
.efp-design .verdict{margin:9px 11px 0;padding:9px 10px;border-radius:9px;display:flex;align-items:center;gap:10px;
  background:linear-gradient(92deg,rgba(245,183,78,.115),rgba(245,183,78,.025) 72%,rgba(255,255,255,0));
  border:1px solid rgba(245,183,78,.24)}
.efp-design .verdict.keep{background:linear-gradient(92deg,rgba(74,214,164,.11),rgba(74,214,164,.02) 72%,rgba(255,255,255,0));
  border-color:rgba(74,214,164,.24)}
.efp-design .grade{width:58px;height:52px;border-radius:7px;flex:0 0 auto;display:flex;flex-direction:column;
  align-items:center;justify-content:center;background:rgba(0,0,0,.24);
  border:1px solid rgba(245,183,78,.3);box-shadow:0 0 18px rgba(245,183,78,.08) inset}
.efp-design .verdict.keep .grade{border-color:rgba(74,214,164,.3)}
.efp-design .grade b{font-size:17px;line-height:1;color:#ffd479;letter-spacing:.2px}
.efp-design .verdict.keep .grade b{color:#8ff0c9}
.efp-design .grade span{font-size:9px;color:#c8a55b;margin-top:4px;letter-spacing:1px}
.efp-design .verdict.keep .grade span{color:#5fae92}
.efp-design .v-main{flex:1;min-width:0}
.efp-design .v-line1{display:flex;align-items:center;gap:7px;font-size:12px;color:#dfe7f2}
.efp-design .pill{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;color:#191c22;
  background:var(--gold);border-radius:5px;padding:1px 7px;line-height:16px}
.efp-design .pill.keep{background:var(--green)}
.efp-design .pill .i{width:11px;height:11px;stroke-width:2.2}
.efp-design .v-line2{font-size:10.5px;color:#b89a61;margin-top:5px;display:flex;align-items:center;gap:5px;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.efp-design .verdict.keep .v-line2{color:#6fa892}
.efp-design .v-line2 .i{width:11px;height:11px;opacity:.8;flex:0 0 auto}
.efp-design .v-actions{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.efp-design .btn{display:inline-flex;align-items:center;gap:4px;height:27px;padding:0 9px;border-radius:6px;
  font-size:10.5px;font-weight:500;white-space:nowrap;cursor:pointer;font-family:inherit;transition:.15s;
  border:1px solid transparent}
.efp-design .btn .i{width:12px;height:12px}
.efp-design .btn-ghost{color:#b8c4d4;border-color:rgba(255,255,255,.16);background:rgba(255,255,255,.03)}
.efp-design .btn-ghost:hover{color:#e6edf7;border-color:rgba(255,255,255,.28)}
.efp-design .btn-gold{color:#20180a;background:linear-gradient(180deg,#ffd166,#edb53b);border-color:rgba(255,255,255,.18);
  box-shadow:0 2px 10px rgba(245,183,78,.22)}
.efp-design .btn-gold:hover{filter:brightness(1.06)}
.efp-design .btn-green{color:#0b2018;background:linear-gradient(180deg,#7ff0c6,#3fc79a);border-color:rgba(255,255,255,.18)}

/* ── cards ── */
.efp-design .card{margin:9px 11px 0;background:var(--card2);border:1px solid var(--line);border-radius:9px;padding:9px 10px 8px}
.efp-design .card-head{display:flex;align-items:center;gap:6px;margin-bottom:7px}
.efp-design .card-title{font-size:11.5px;font-weight:600;color:#dbe4ef;letter-spacing:.2px;display:flex;align-items:center}
.efp-design .card-title .bar{width:2.5px;height:11px;border-radius:2px;background:var(--blue);display:inline-block;margin-right:6px}
.efp-design .card-title .bar.gold{background:var(--gold)}
.efp-design .card-link{margin-left:auto;font-size:9.5px;color:#7e8b9c;display:flex;align-items:center;gap:3px;
  background:none;border:none;font-family:inherit;cursor:pointer;transition:.15s}
.efp-design .card-link:hover{color:#b9c8dc}
.efp-design .card-link .i{width:10px;height:10px}
.efp-design .tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
.efp-design .tile{background:rgba(255,255,255,.032);border:1px solid rgba(255,255,255,.06);border-radius:6px;
  padding:5px 7px 6px;min-width:0}
.efp-design .tile-top{display:flex;align-items:center;gap:4px;font-size:9px;color:#7e8b9c;line-height:1}
.efp-design .tile-top .i{width:11px;height:11px;flex:0 0 11px}
.efp-design .tile-v{font-size:12px;font-weight:600;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#e6edf7}
.efp-design .tile-v small{font-size:9px;font-weight:500;color:#94a1b2;margin-left:2px}
.efp-design .c-video{color:var(--video)} .efp-design .c-hdr{color:var(--hdr)} .efp-design .c-audio{color:var(--audio)}
.efp-design .c-sub{color:var(--sub)} .efp-design .c-file{color:var(--file)} .efp-design .c-codec{color:#8fb8ff}
.efp-design .kv-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;margin-top:7px;padding-top:7px;
  border-top:1px dashed rgba(255,255,255,.08)}
.efp-design .kv{display:flex;align-items:center;gap:5px;height:20px;font-size:10.5px;color:#98a4b5;min-width:0}
.efp-design .kv .i{width:12px;height:12px;flex:0 0 12px;opacity:.9}
.efp-design .kv b{font-weight:500;color:#dce5f0;margin-left:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:64%}

/* quick multi-track row */
.efp-design .multi{margin-top:7px;padding-top:7px;border-top:1px dashed rgba(255,255,255,.08);display:flex;flex-direction:column;gap:4px}
.efp-design .multi-row{display:flex;align-items:center;gap:6px;min-width:0}
.efp-design .multi-label{display:flex;align-items:center;gap:4px;font-size:9px;color:#7e8b9c;flex:0 0 auto;width:52px}
.efp-design .multi-label .i{width:11px;height:11px}
.efp-design .multi-label em{font-style:normal;color:#aab6c6}
.efp-design .multi-chips{display:flex;flex-wrap:wrap;gap:4px;min-width:0}
.efp-design .mchip{display:inline-flex;align-items:center;gap:4px;font-size:9px;line-height:17px;padding:0 6px;
  border-radius:4px;color:#aab6c6;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);white-space:nowrap}
.efp-design .mchip b{font-weight:600;color:#dbe4ef}
.efp-design .mchip i{font-style:normal;font-size:8px;color:#8fb8ff;background:rgba(76,141,255,.1);
  border-radius:3px;padding:0 4px;line-height:13px}
.efp-design .mchip i.gray{color:#aab6c6;background:rgba(255,255,255,.06)}
.efp-design .mchip i.green{color:#9fe6c0;background:rgba(74,214,164,.1)}
.efp-design .mchip i.gold{color:#ffd479;background:rgba(245,183,78,.1)}
.efp-design .mchip.aud{border-color:rgba(74,214,164,.16)}
.efp-design .mchip.sub{border-color:rgba(183,156,255,.16)}

/* distribution */
.efp-design .dist{margin-top:8px;padding-top:7px;border-top:1px dashed rgba(255,255,255,.08)}
.efp-design .dist-top{display:flex;align-items:center;gap:6px;font-size:9.5px;color:#7e8b9c;margin-bottom:5px}
.efp-design .dist-top b{color:#cfd8e6;font-weight:600}
.efp-design .dist-bar{height:7px;border-radius:4px;overflow:hidden;display:flex;background:rgba(255,255,255,.05)}
.efp-design .dist-bar span{height:100%;display:block}
.efp-design .dist-bar .g{background:linear-gradient(90deg,#3fc79a,#6fe0b6)}
.efp-design .dist-bar .b{background:linear-gradient(90deg,#e8a83d,#f5c451)}
.efp-design .dist-legend{display:flex;align-items:center;gap:10px;margin-top:5px;font-size:9px;color:#8c99aa;flex-wrap:wrap}
.efp-design .dist-legend i{width:6px;height:6px;border-radius:2px;display:inline-block;margin-right:4px}

/* wash */
.efp-design .wash-grid{display:grid;grid-template-columns:1fr 16px 1fr;gap:5px;align-items:center}
.efp-design .side{background:rgba(0,0,0,.14);border:1px solid rgba(255,255,255,.06);border-radius:6px;padding:5px 7px;min-width:0}
.efp-design .side .lbl{font-size:9px;color:#7e8b9c}
.efp-design .side .val{font-size:10.5px;font-weight:600;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#cfd8e6}
.efp-design .side.target{border-color:rgba(245,183,78,.22);background:rgba(245,183,78,.055)}
.efp-design .side.target .val{color:#ffd479}
.efp-design .side.target.ok{border-color:rgba(74,214,164,.22);background:rgba(74,214,164,.055)}
.efp-design .side.target.ok .val{color:#8ff0c9}
.efp-design .arrow{color:#5b6777;display:grid;place-items:center}
.efp-design .arrow .i{width:12px;height:12px}
.efp-design .checks{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.efp-design .chk{display:inline-flex;align-items:center;gap:3px;font-size:9.5px;padding:1px 6px;border-radius:4px;line-height:15px}
.efp-design .chk .i{width:9px;height:9px;stroke-width:2.4}
.efp-design .chk.miss{color:#ffb3b3;background:rgba(255,125,125,.09);border:1px solid rgba(255,125,125,.18)}
.efp-design .chk.ok{color:#9fe6c0;background:rgba(74,214,164,.08);border:1px solid rgba(74,214,164,.17)}

/* ── stream detail (multi audio / sub) ── */
.efp-design .streams{padding:0;overflow:hidden}
.efp-design .streams-head{display:flex;align-items:center;gap:8px;width:100%;padding:9px 10px;background:none;border:none;
  font-family:inherit;cursor:pointer;text-align:left;color:inherit}
.efp-design .streams-head:hover{background:rgba(255,255,255,.02)}
.efp-design .streams-head .card-title{margin:0}
.efp-design .streams-count{font-size:9px;color:#71809a;margin-left:2px}
.efp-design .streams-head .chev{margin-left:auto;color:#7e8b9c;display:grid;place-items:center}
.efp-design .streams-head .chev .i{width:12px;height:12px}
.efp-design .streams-body{padding:0 10px 9px;border-top:1px solid rgba(255,255,255,.05)}
.efp-design .stream-sec{padding-top:7px}
.efp-design .stream-title{display:flex;align-items:center;gap:5px;font-size:9.5px;color:#8e9aab;margin-bottom:4px}
.efp-design .stream-title em{font-style:normal;color:#c9d4e2;font-weight:600}
.efp-design .stream-hint{margin-left:auto;font-size:8.5px;color:#66727f}
.efp-design .video-line{display:flex;flex-wrap:wrap;gap:4px}
.efp-design .vchip{font-size:9px;color:#c4d6ee;background:rgba(106,168,255,.07);border:1px solid rgba(106,168,255,.16);
  border-radius:4px;padding:1px 6px;line-height:16px}
.efp-design .vchip.hdr{color:#ffe0a0;background:rgba(245,183,78,.08);border-color:rgba(245,183,78,.2)}
.efp-design .vchip.aud{color:#a9f0d5;background:rgba(74,214,164,.07);border-color:rgba(74,214,164,.18)}
.efp-design .vchip.sub{color:#d8c8ff;background:rgba(183,156,255,.07);border-color:rgba(183,156,255,.18)}
.efp-design .tracks{display:flex;flex-direction:column;gap:1px}
.efp-design .track{display:flex;align-items:center;gap:7px;padding:4px 5px;border-radius:5px;font-size:10px;
  line-height:1.5;transition:.12s}
.efp-design .track:hover{background:rgba(255,255,255,.035)}
.efp-design .tr-no{width:14px;flex:0 0 14px;color:#5f6b7a;font-size:8.5px;text-align:center}
.efp-design .tr-codec{font-weight:600;color:#e2eaf5;min-width:88px;white-space:nowrap}
.efp-design .tr-lang{color:#9fb0c4;min-width:42px;white-space:nowrap}
.efp-design .tr-title{color:#778394;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:9.5px}
.efp-design .tr-tags{display:flex;gap:3px;flex:0 0 auto}
.efp-design .tag{font-size:8px;line-height:14px;padding:0 5px;border-radius:3px;font-style:normal;white-space:nowrap}
.efp-design .tag.def{color:#a9c6ff;background:rgba(76,141,255,.12);border:1px solid rgba(76,141,255,.2)}
.efp-design .tag.zh{color:#9fe6c0;background:rgba(74,214,164,.09);border:1px solid rgba(74,214,164,.18)}
.efp-design .tag.ext{color:#c9b6ff;background:rgba(183,156,255,.08);border:1px solid rgba(183,156,255,.16)}
.efp-design .tag.atmos{color:#ffd479;background:rgba(245,183,78,.09);border:1px solid rgba(245,183,78,.18)}
.efp-design .tr-rate{color:#7f8b9c;font-size:8.5px;min-width:52px;text-align:right;white-space:nowrap}

.efp-design .path{margin:7px 12px 0;font-size:9.5px;color:#5d6978;display:flex;align-items:center;gap:5px;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.efp-design .path .i{width:11px;height:11px;flex:0 0 11px;opacity:.8}
.efp-design .path span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* ── series ── */
.efp-design .season-tabs{display:flex;gap:5px;flex-wrap:wrap}
.efp-design .season-tab{height:25px;padding:0 9px;border-radius:6px;font-family:inherit;font-size:10px;cursor:pointer;
  color:#9aa7b8;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.09);transition:.15s}
.efp-design .season-tab:hover{color:#dce9ff;border-color:rgba(106,168,255,.35)}
.efp-design .season-tab.on{color:#cfe0ff;background:rgba(76,141,255,.13);border-color:rgba(76,141,255,.32)}
.efp-design .season-tab span{font-size:8.5px;color:#7e8b9c;margin-left:4px}
.efp-design .ep-list{margin-top:8px;border-top:1px solid rgba(255,255,255,.06);padding-top:5px}
.efp-design .ep{border:1px solid transparent;border-radius:7px;padding:5px 6px;cursor:pointer;transition:.13s;margin-bottom:2px}
.efp-design .ep:hover{background:rgba(255,255,255,.035)}
.efp-design .ep.expanded{background:rgba(255,255,255,.03);border-color:rgba(255,255,255,.08)}
.efp-design .ep-head{display:flex;align-items:center;gap:7px;font-size:10.5px;line-height:1.4}
.efp-design .ep-no{font-weight:600;color:#dbe4ef;min-width:42px}
.efp-design .ep-title{color:#9aa7b8;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.efp-design .ep-dur{color:#6f7c8d;font-size:9px}
.efp-design .ep-head .qdot{margin:0 2px}
.efp-design .ep-chev{color:#71809a;display:grid;place-items:center}
.efp-design .ep-chev .i{width:11px;height:11px}
.efp-design .ep-chips{display:flex;gap:4px;flex-wrap:wrap;margin:4px 0 2px;width:100%}
.efp-design .echip{flex:0 0 auto;min-width:44px;text-align:center;font-size:8.5px;line-height:16px;padding:0 5px;border-radius:3px;color:#9fb0c4;
  background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.07);white-space:nowrap}
.efp-design .echip.res{color:#cfe0ff;background:rgba(106,168,255,.08);border-color:rgba(106,168,255,.18)}
.efp-design .echip.hdr{color:#ffe0a0;background:rgba(245,183,78,.08);border-color:rgba(245,183,78,.18)}
.efp-design .echip.aud{color:#a9f0d5;background:rgba(74,214,164,.07);border-color:rgba(74,214,164,.16)}
.efp-design .echip.sub{color:#d8c8ff;background:rgba(183,156,255,.07);border-color:rgba(183,156,255,.16)}
.efp-design .echip.bad{color:#ffb3b3;background:rgba(255,125,125,.08);border-color:rgba(255,125,125,.18)}
.efp-design .ep-panel{margin:6px 0 2px 49px;padding:7px 8px;border-radius:6px;background:rgba(0,0,0,.15);
  border:1px solid rgba(255,255,255,.055)}
.efp-design .ep-ver{display:flex;align-items:center;gap:5px;font-size:8.5px;color:#7e8b9c;margin-bottom:5px}
.efp-design .ep-ver .ver-btn{font-size:8px;padding:1px 5px}
.efp-design .ep-video{display:flex;flex-wrap:wrap;gap:3px;margin-bottom:5px}
.efp-design .ep-group{margin-top:5px}
.efp-design .ep-group .stream-title{font-size:8.5px;margin-bottom:3px}
.efp-design .ep-group .track{font-size:9px;padding:3px 4px}
.efp-design .ep-group .tr-codec{min-width:74px;font-size:9px}
.efp-design .ep-group .tr-rate{min-width:44px;font-size:8px}
.efp-design .ep-actions{display:flex;gap:5px;margin-top:6px}
.efp-design .ep-actions .btn{height:22px;font-size:9px;padding:0 7px}
.efp-design .ep-actions .btn .i{width:10px;height:10px}

/* ── toast ── */
.efp-design .toast{position:fixed;left:50%;bottom:32px;transform:translate(-50%,16px);opacity:0;pointer-events:none;
  background:rgba(20,26,34,.96);border:1px solid rgba(106,168,255,.25);color:#dfe9f6;
  padding:8px 14px;border-radius:8px;font-size:11.5px;box-shadow:0 12px 40px rgba(0,0,0,.5);
  transition:.2s;z-index:50;white-space:nowrap}
.efp-design .toast.show{opacity:1;transform:translate(-50%,0)}

.efp-design .close{position:absolute;top:8px;right:8px;width:24px;height:24px;border-radius:6px;border:1px solid rgba(255,255,255,.12);
  background:rgba(255,255,255,.04);color:#8b97a7;display:grid;place-items:center;font-size:14px;line-height:1;
  cursor:pointer;z-index:5}
.efp-design .close:hover{color:#e6edf7;border-color:rgba(255,255,255,.25)}

.efp-design .i{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;
  stroke-linejoin:round;display:block;flex:0 0 auto}
.efp-design .i.up{transform:rotate(180deg)}

@media (max-height:760px){
  .efp-design .proto-hint{display:none}
}

/* ─────────────────────────────────────────────────────────────
   Hero backdrop + logo
   ───────────────────────────────────────────────────────────── */
.efp-design .hero{position:relative;flex:0 0 158px;overflow:hidden;border-bottom:1px solid rgba(255,255,255,.07);background:#0d1117}
.efp-design .hero-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 42%;
  filter:saturate(.88) brightness(.9);transform:scale(1.02)}
.efp-design .hero-shade{position:absolute;inset:0;background:
  linear-gradient(90deg,rgba(17,20,25,.96) 0%,rgba(17,20,25,.68) 44%,rgba(17,20,25,.18) 100%),
  linear-gradient(0deg,rgba(17,20,25,.97) 0%,rgba(17,20,25,.35) 52%,rgba(17,20,25,.05) 100%)}
.efp-design .hero-content{position:relative;height:100%;display:flex;align-items:flex-end;gap:13px;padding:11px 14px 10px}
.efp-design .hero .poster{width:62px;height:90px;margin-bottom:1px;box-shadow:0 9px 28px rgba(0,0,0,.6)}
.efp-design .hero-text{flex:1;min-width:0;padding-bottom:2px}
.efp-design .hero .d-title{font-size:20px;text-shadow:0 2px 14px rgba(0,0,0,.75);letter-spacing:.3px}
.efp-design .hero-logo{display:block;height:38px;max-width:300px;object-fit:contain;object-position:left center;
  margin-top:4px;filter:drop-shadow(0 2px 12px rgba(0,0,0,.8))}
.efp-design .hero .d-sub{margin-top:6px;text-shadow:0 1px 8px rgba(0,0,0,.65)}
.efp-design .hero .head-actions{align-self:flex-end;margin-bottom:6px}
.efp-design .hero .chip-mini{background:rgba(0,0,0,.3);border-color:rgba(255,255,255,.16)}

/* ─────────────────────────────────────────────────────────────
   Target chip in verdict
   ───────────────────────────────────────────────────────────── */
.efp-design .v-line2{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.5}
.efp-design .v-target{display:flex;align-items:center;gap:6px;margin-top:6px;flex-wrap:wrap}
.efp-design .target-btn{display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 7px;border-radius:5px;
  border:1px solid rgba(245,183,78,.25);background:rgba(245,183,78,.07);color:#e6c27d;
  font-family:inherit;font-size:9.5px;cursor:pointer;transition:.15s;white-space:nowrap}
.efp-design .target-btn:hover{background:rgba(245,183,78,.14);border-color:rgba(245,183,78,.4)}
.efp-design .target-btn .i{width:10px;height:10px}
.efp-design .verdict.keep .target-btn{border-color:rgba(74,214,164,.25);background:rgba(74,214,164,.07);color:#a9e8ce}
.efp-design .verdict.keep .target-btn:hover{background:rgba(74,214,164,.13)}
.efp-design .target-note{font-size:8.5px;color:#8c99aa}

/* ─────────────────────────────────────────────────────────────
   Subtitle chips (horizontal, fit more per row)
   ───────────────────────────────────────────────────────────── */
.efp-design .sub-chips{display:flex;flex-wrap:wrap;gap:4px}
.efp-design .subchip{display:inline-flex;align-items:center;gap:4px;font-size:8.5px;line-height:17px;padding:0 6px;
  border-radius:4px;color:#aab6c6;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);
  white-space:nowrap}
.efp-design .subchip b{font-weight:600;color:#dbe4ef;font-size:9px}
.efp-design .subchip i{font-style:normal;font-size:7.5px;color:#8fb8ff;background:rgba(76,141,255,.1);
  border-radius:3px;padding:0 3px;line-height:12px}
.efp-design .subchip i.zh{color:#9fe6c0;background:rgba(74,214,164,.1)}
.efp-design .subchip i.ext{color:#c9b6ff;background:rgba(183,156,255,.1)}

/* ─────────────────────────────────────────────────────────────
   Target / subscribe modal
   ───────────────────────────────────────────────────────────── */
.efp-design .modal-mask{position:absolute;inset:0;z-index:40;background:rgba(5,8,12,.7);backdrop-filter:blur(2px);
  display:flex;align-items:center;justify-content:center;padding:18px}
.efp-design .modal{width:620px;max-height:calc(100% - 12px);background:#171b21;border:1px solid rgba(255,255,255,.13);
  border-radius:12px;display:flex;flex-direction:column;overflow:hidden;
  box-shadow:0 30px 90px rgba(0,0,0,.7),0 1px 0 rgba(255,255,255,.05) inset}
.efp-design .modal-head{display:flex;align-items:flex-start;gap:10px;padding:14px 16px 9px;flex:0 0 auto}
.efp-design .modal-title{font-size:15px;font-weight:600}
.efp-design .modal-sub{font-size:10px;color:#8c99aa;margin-top:4px;line-height:1.5}
.efp-design .modal-x{margin-left:auto;width:24px;height:24px;border-radius:6px;border:1px solid rgba(255,255,255,.12);
  background:rgba(255,255,255,.04);color:#8b97a7;display:grid;place-items:center;font-size:14px;
  line-height:1;cursor:pointer;font-family:inherit}
.efp-design .modal-x:hover{color:#e6edf7;border-color:rgba(255,255,255,.25)}
.efp-design .modal-tabs{display:flex;gap:4px;padding:0 16px;border-bottom:1px solid rgba(255,255,255,.07);flex:0 0 auto}
.efp-design .modal-tab{height:30px;padding:0 10px;background:none;border:none;border-bottom:2px solid transparent;
  color:#8c99aa;font-family:inherit;font-size:11px;cursor:pointer;transition:.15s}
.efp-design .modal-tab:hover{color:#cfd9e6}
.efp-design .modal-tab.on{color:#cfe0ff;border-bottom-color:#6aa8ff}
.efp-design .modal-body{padding:12px 16px 6px;overflow-y:auto;flex:1;min-height:0;scrollbar-width:thin;
  scrollbar-color:rgba(255,255,255,.2) transparent}
.efp-design .modal-body::-webkit-scrollbar{width:6px}
.efp-design .modal-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.2);border-radius:3px}
.efp-design .modal-sec{margin-bottom:12px}
.efp-design .modal-label{display:flex;align-items:center;gap:6px;font-size:9.5px;color:#8c99aa;margin-bottom:6px}
.efp-design .modal-label .hint{margin-left:auto;font-size:8.5px;color:#66727f}
.efp-design .preset-row{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.efp-design .preset{padding:8px 8px 7px;border-radius:8px;background:rgba(255,255,255,.03);
  border:1px solid rgba(255,255,255,.08);cursor:pointer;transition:.14s;text-align:left;font-family:inherit}
.efp-design .preset:hover{border-color:rgba(106,168,255,.32);background:rgba(106,168,255,.05)}
.efp-design .preset.on{border-color:rgba(106,168,255,.45);background:rgba(76,141,255,.13)}
.efp-design .preset b{display:block;font-size:10.5px;color:#e6edf7;white-space:nowrap}
.efp-design .preset span{display:block;font-size:8px;color:#8c99aa;margin-top:4px;line-height:1.45}
.efp-design .preset.disabled{opacity:.32;pointer-events:none}
.efp-design .switch-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:7px 9px;
  border:1px solid rgba(255,255,255,.07);border-radius:8px;background:rgba(255,255,255,.022);margin-bottom:12px}
.efp-design .switch-row b{display:block;font-size:10.5px;color:#dfe7f2;font-weight:500}
.efp-design .switch-row span{display:block;font-size:8.5px;color:#8c99aa;margin-top:2px;line-height:1.5}
.efp-design .switch{width:30px;height:17px;border-radius:9px;background:rgba(255,255,255,.16);border:none;
  position:relative;cursor:pointer;flex:0 0 auto;transition:.15s;padding:0}
.efp-design .switch::after{content:"";position:absolute;top:2.5px;left:2.5px;width:12px;height:12px;border-radius:50%;
  background:#fff;transition:.15s}
.efp-design .switch.on{background:#3f7dff}
.efp-design .switch.on::after{transform:translateX(13px)}
.efp-design .switch:disabled{opacity:.3;cursor:not-allowed}
.efp-design .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}
.efp-design .field{min-width:0}
.efp-design .field label{display:block;font-size:9.5px;color:#8c99aa;margin-bottom:5px}
.efp-design .seg-ctl{display:flex;flex-wrap:wrap;gap:3px}
.efp-design .seg-ctl button{height:23px;padding:0 7px;border-radius:5px;font-family:inherit;font-size:9.5px;
  color:#aab6c6;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);
  cursor:pointer;transition:.12s;white-space:nowrap}
.efp-design .seg-ctl button:hover{color:#dce9ff;border-color:rgba(106,168,255,.3)}
.efp-design .seg-ctl button.on{color:#cfe0ff;background:rgba(76,141,255,.13);border-color:rgba(76,141,255,.32)}
.efp-design .seg-ctl button:disabled{opacity:.3;cursor:not-allowed}
.efp-design .num-input,.efp-design .text-input{width:100%;height:27px;padding:0 8px;border-radius:5px;background:rgba(0,0,0,.2);
  border:1px solid rgba(255,255,255,.1);color:#dfe7f2;font-family:inherit;font-size:10.5px;outline:none;transition:.15s}
.efp-design .num-input:focus,.efp-design .text-input:focus{border-color:rgba(106,168,255,.45);background:rgba(0,0,0,.28)}
.efp-design .form-note{font-size:8.5px;color:#66727f;margin-top:4px;line-height:1.5}
.efp-design .modal-summary{margin-top:12px;padding:8px 10px;border-radius:7px;background:rgba(245,183,78,.06);
  border:1px solid rgba(245,183,78,.16);font-size:9.5px;color:#d8bd87;display:flex;gap:6px;
  align-items:flex-start;line-height:1.55}
.efp-design .modal-summary .i{width:11px;height:11px;margin-top:1px;color:#f5c451}
.efp-design .modal-foot{display:flex;align-items:center;gap:8px;padding:10px 16px 14px;
  border-top:1px solid rgba(255,255,255,.07);flex:0 0 auto}
.efp-design .modal-foot .spacer{flex:1}
.efp-design .modal-foot .btn{height:28px;font-size:10.5px;padding:0 11px}
/* ─────────────────────────────────────────────────────────────
   v2: flatter hero
   ───────────────────────────────────────────────────────────── */
.efp-design .hero{flex:0 0 118px}
.efp-design .hero-content{padding:8px 14px 8px;gap:12px}
.efp-design .hero .poster{width:52px;height:76px;margin-bottom:0}
.efp-design .hero .d-title{font-size:18px}
.efp-design .hero-logo{height:27px;max-width:250px;margin-top:3px}
.efp-design .hero .d-sub{margin-top:4px;font-size:9.5px}
.efp-design .hero .head-actions{margin-bottom:3px}

/* ─────────────────────────────────────────────────────────────
   v2: status language — neutral card, thin status rail
   (no big yellow band; wash = coral, keep = teal, action = violet)
   ───────────────────────────────────────────────────────────── */
.efp-design{ --accent:#8b5cf6; --accent-soft:#a78bfa; --wash:#f0787d; --keep:#4ad6a4; }
.efp-design .verdict{background:rgba(255,255,255,.028)!important;border:1px solid rgba(255,255,255,.09)!important;
  border-left:3px solid var(--wash)!important;box-shadow:none}
.efp-design .verdict.keep{border-left-color:var(--keep)!important;background:rgba(255,255,255,.028)!important}
.efp-design .grade{background:rgba(240,120,125,.075)!important;border-color:rgba(240,120,125,.24)!important;box-shadow:none}
.efp-design .verdict.keep .grade{background:rgba(74,214,164,.07)!important;border-color:rgba(74,214,164,.24)!important}
.efp-design .grade b{color:#ffb3b6!important}
.efp-design .verdict.keep .grade b{color:#8ff0c9!important}
.efp-design .grade span{color:#c98a8d!important}
.efp-design .verdict.keep .grade span{color:#5fae92!important}
.efp-design .pill{background:rgba(240,120,125,.14)!important;border:1px solid rgba(240,120,125,.3)!important;color:#ffb3b6!important}
.efp-design .pill.keep{background:rgba(74,214,164,.12)!important;border-color:rgba(74,214,164,.28)!important;color:#9fe6c0!important}
.efp-design .v-line2{color:#9aa6b6!important}
.efp-design .verdict.keep .v-line2{color:#7fb9a3!important}
.efp-design .target-btn{border-color:rgba(255,255,255,.14)!important;background:rgba(255,255,255,.035)!important;color:#cbd5e1!important}
.efp-design .target-btn .i{color:var(--accent-soft)}
.efp-design .target-btn:hover{border-color:rgba(139,92,246,.4)!important;background:rgba(139,92,246,.08)!important}
.efp-design .verdict.keep .target-btn{border-color:rgba(255,255,255,.14)!important;background:rgba(255,255,255,.035)!important;color:#cbd5e1!important}
.efp-design .target-note{color:#7f8b9c!important}
.efp-design .card-title .bar.gold{background:var(--accent)!important}
.efp-design .card-link[style*="color:#b89a61"]{color:#a78bfa!important}
.efp-design .side.target{border-color:rgba(139,92,246,.25)!important;background:rgba(139,92,246,.06)!important}
.efp-design .side.target .val{color:#c4b5fd!important}
.efp-design .chk.miss{color:#ffb3b6!important;background:rgba(240,120,125,.09)!important;border-color:rgba(240,120,125,.2)!important}
.efp-design .chk.ok{color:#9fe6c0!important;background:rgba(74,214,164,.08)!important;border-color:rgba(74,214,164,.17)!important}
.efp-design .qdot.bad{background:var(--wash)!important;box-shadow:0 0 7px rgba(240,120,125,.5)!important}
.efp-design .echip.bad{color:#ffb3b6!important;background:rgba(240,120,125,.09)!important;border-color:rgba(240,120,125,.2)!important}
.efp-design .item-sub em{color:var(--wash)!important}
.efp-design .dist-bar .b{background:linear-gradient(90deg,#d95f66,#f0787d)!important}
.efp-design .dist-legend span:last-child i{background:#f0787d!important}
.efp-design .btn-gold{color:#fff!important;background:linear-gradient(180deg,#9b6bff,#7c4dff)!important;
  border-color:rgba(255,255,255,.16)!important;box-shadow:0 2px 12px rgba(124,77,255,.24)!important}
.efp-design .btn-gold:hover{filter:brightness(1.08)}
.efp-design .nav-item.active{background:rgba(139,92,246,.16)!important;color:#e9ddff!important;box-shadow:inset 0 0 0 1px rgba(139,92,246,.2)!important}
.efp-design .nav-item.active .i{color:#a78bfa!important}
.efp-design .nav-badge{background:rgba(139,92,246,.16)!important;color:#c4b5fd!important}
.efp-design{background:#0a0c10}

/* ─────────────────────────────────────────────────────────────
   v2: audio chips (horizontal, like subtitles)
   ───────────────────────────────────────────────────────────── */
.efp-design .aud-chips{display:flex;flex-wrap:wrap;gap:4px}
.efp-design .audchip{display:inline-flex;align-items:center;gap:4px;font-size:8.5px;line-height:17px;padding:0 6px;
  border-radius:4px;color:#aab6c6;background:rgba(74,214,164,.045);border:1px solid rgba(74,214,164,.14);
  white-space:nowrap}
.efp-design .audchip b{font-weight:600;color:#d9f7ec;font-size:9px}
.efp-design .audchip i{font-style:normal;font-size:7.5px;color:#8fb8ff;background:rgba(76,141,255,.1);
  border-radius:3px;padding:0 3px;line-height:12px}
.efp-design .audchip i.atmos{color:#ffd479;background:rgba(245,183,78,.1)}
.efp-design .audchip i.gray{color:#aab6c6;background:rgba(255,255,255,.06)}
.efp-design .audchip .rate{margin-left:2px;color:#6f7f92;font-size:7.5px}

/* ─────────────────────────────────────────────────────────────
   v2: list summary / filter
   ───────────────────────────────────────────────────────────── */
.efp-design .list-summary{gap:6px!important;flex-wrap:wrap}
.efp-design .mini-link{margin-left:auto;border:none;background:none;color:#a78bfa;font-family:inherit;font-size:9px;
  cursor:pointer;padding:0;white-space:nowrap}
.efp-design .mini-link:hover{color:#d8c8ff}
.efp-design .mini-link + .mini-link{margin-left:2px}
.efp-design .list-summary .counts{display:flex;align-items:center;gap:6px}
.efp-design .list-summary .counts b{color:#e6edf7}

/* ─────────────────────────────────────────────────────────────
   v2: MP-style subscription / target dialog
   ───────────────────────────────────────────────────────────── */
.efp-design .modal.wide{width:850px}
.efp-design .scope-row{display:flex;align-items:center;gap:8px;padding:9px 16px 0;flex-wrap:wrap}
.efp-design .scope-row .scope-label{font-size:9.5px;color:#8c99aa}
.efp-design .scope-row .seg-ctl button{height:24px;font-size:9.5px}
.efp-design .scope-chip{font-size:9.5px;color:#d8c8ff;background:rgba(139,92,246,.14);border:1px solid rgba(139,92,246,.28);border-radius:5px;padding:2px 7px}
.efp-design .scope-hint{margin-left:auto;font-size:8.5px;color:#6f7c8d}
.efp-design .mp-body{padding:10px 18px 4px;overflow-y:auto;flex:1;min-height:0;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.2) transparent}
.efp-design .mp-body::-webkit-scrollbar{width:6px}
.efp-design .mp-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.2);border-radius:3px}
.efp-design .mp-section{margin-bottom:13px}
.efp-design .mp-section-title{display:flex;align-items:baseline;gap:7px;font-size:10.5px;font-weight:600;color:#d8e1ee;
  margin-bottom:7px;padding-bottom:5px;border-bottom:1px solid rgba(255,255,255,.06)}
.efp-design .mp-section-title span{font-size:8.5px;font-weight:400;color:#6f7c8d}
.efp-design .mp-grid-3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px 10px}
.efp-design .mp-grid-2{display:grid;grid-template-columns:repeat(2,1fr);gap:8px 10px}
.efp-design .mp-field{min-width:0}
.efp-design .mp-box{height:38px;display:flex;align-items:center;gap:7px;padding:0 9px;border-radius:7px;
  background:#11141b;border:1px solid rgba(255,255,255,.1);transition:.15s}
.efp-design .mp-box:focus-within{border-color:rgba(139,92,246,.5);background:#12151e}
.efp-design .mp-box .i{width:14px;height:14px;color:#8c99aa;flex:0 0 14px}
.efp-design .mp-box select,.efp-design .mp-box input{flex:1;min-width:0;height:100%;background:transparent;border:none;outline:none;
  color:#e4ebf5;font-family:inherit;font-size:10.5px;appearance:none;cursor:pointer}
.efp-design .mp-box input{cursor:text}
.efp-design .mp-box input::placeholder{color:#5f6b7a}
.efp-design .mp-box .mp-chev{width:11px;height:11px;color:#66727f;flex:0 0 11px;pointer-events:none}
.efp-design .mp-box.mp-disabled{opacity:.4;pointer-events:none}
.efp-design .mp-hint{font-size:8px;color:#66727f;margin-top:3px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.efp-design .mp-textarea{min-height:62px;padding:8px 9px;border-radius:7px;background:#11141b;
  border:1px solid rgba(255,255,255,.1);transition:.15s}
.efp-design .mp-textarea:focus-within{border-color:rgba(139,92,246,.5)}
.efp-design .mp-textarea textarea{width:100%;height:48px;resize:none;background:transparent;border:none;outline:none;
  color:#e4ebf5;font-family:inherit;font-size:10px;line-height:1.55}
.efp-design .mp-textarea textarea::placeholder{color:#5f6b7a}
.efp-design .mp-switches{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:2px}
.efp-design .mp-switch{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;
  border:1px solid rgba(255,255,255,.08);border-radius:7px;background:rgba(255,255,255,.022)}
.efp-design .mp-switch b{display:block;font-size:10px;font-weight:500;color:#dfe7f2}
.efp-design .mp-switch span{display:block;font-size:8px;color:#6f7c8d;margin-top:2px;line-height:1.4}
.efp-design .mp-alert-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 10px;
  border-radius:7px;background:rgba(139,92,246,.055);border:1px solid rgba(139,92,246,.18);margin-bottom:12px}
.efp-design .mp-alert-row b{display:block;font-size:10.5px;color:#dfe7f2;font-weight:500}
.efp-design .mp-alert-row span{display:block;font-size:8.5px;color:#8c99aa;margin-top:2px}
.efp-design .mp-summary{padding:8px 10px;border-radius:7px;background:rgba(139,92,246,.055);
  border:1px solid rgba(139,92,246,.17);font-size:9.5px;color:#c4b5fd;display:flex;gap:6px;
  align-items:flex-start;line-height:1.55;margin-top:4px}
.efp-design .mp-summary .i{width:11px;height:11px;margin-top:1px;color:#a78bfa}
.efp-design .modal-foot .btn-primary{color:#fff;background:linear-gradient(180deg,#9b6bff,#7c4dff);
  border-color:rgba(255,255,255,.16)}
.efp-design .mp-foot-note{font-size:8px;color:#5f6b7a;margin-right:auto}
.efp-design .mp-span-2{grid-column:span 2}
.efp-design .mp-subfmt{display:flex;gap:3px;flex:1;min-width:0}
.efp-design .mp-subfmt button{height:20px;padding:0 6px;border-radius:4px;font-family:inherit;font-size:8.5px;
  color:#8c99aa;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);cursor:pointer}
.efp-design .mp-subfmt button.on{color:#d8c8ff;background:rgba(139,92,246,.14);border-color:rgba(139,92,246,.3)}
.efp-design .mp-note{font-size:8.5px;color:#6f7c8d;line-height:1.6;margin-top:8px}
.efp-design .btn-primary{color:#fff;background:linear-gradient(180deg,#9b6bff,#7c4dff);border-color:rgba(255,255,255,.16);
  box-shadow:0 2px 12px rgba(124,77,255,.24)}
.efp-design .btn-primary:hover{filter:brightness(1.08)}
.efp-design .mchip i.gold{color:#c4b5fd!important;background:rgba(139,92,246,.1)!important}
.efp-design .audchip i.atmos{color:#c4b5fd!important;background:rgba(139,92,246,.1)!important}
.efp-design .mini-select[data-act="open-template"]{color:#d8c8ff!important;border-color:rgba(139,92,246,.32)!important;
  background:rgba(139,92,246,.08)!important}
.efp-design .mini-select[data-act="open-template"] .i{color:#a78bfa!important;opacity:1!important}
/* ─────────────────────────────────────────────────────────────
   v3: global search / compact status / skip
   ───────────────────────────────────────────────────────────── */
.efp-design .global-search{margin-left:auto;width:226px;height:28px;display:flex;align-items:center;gap:7px;padding:0 9px;
  border:1px solid rgba(255,255,255,.1);border-radius:7px;background:rgba(0,0,0,.16);color:#6f7c8d;transition:.15s}
.efp-design .global-search:focus-within{border-color:rgba(139,92,246,.48);background:rgba(0,0,0,.24)}
.efp-design .global-search input{flex:1;min-width:0;background:none;border:none;outline:none;color:#e4ebf5;
  font-family:inherit;font-size:10.5px}
.efp-design .global-search input::placeholder{color:#66727f}
.efp-design .global-search .i{width:14px;height:14px;opacity:.75}
.efp-design .top-actions .global-search{margin-left:0}

.efp-design .status-bar{margin:9px 11px 0;display:flex;align-items:center;gap:8px;min-height:44px;padding:7px 9px;
  border-radius:8px;background:rgba(255,255,255,.028);border:1px solid rgba(255,255,255,.08);
  border-left:3px solid var(--wash);flex-wrap:wrap}
.efp-design .status-bar.keep{border-left-color:var(--keep)}
.efp-design .status-bar.skip{border-left-color:#6b7686;opacity:.82}
.efp-design .status-label{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;color:#ffb3b6;white-space:nowrap}
.efp-design .status-bar.keep .status-label{color:#9fe6c0}
.efp-design .status-bar.skip .status-label{color:#aab6c6}
.efp-design .status-dot{width:6px;height:6px;border-radius:50%;background:var(--wash);box-shadow:0 0 7px rgba(240,120,125,.5)}
.efp-design .status-bar.keep .status-dot{background:var(--keep);box-shadow:0 0 7px rgba(74,214,164,.45)}
.efp-design .status-bar.skip .status-dot{background:#6b7686;box-shadow:none}
.efp-design .status-detail{font-size:10px;color:#aab6c6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:230px}
.efp-design .status-bar.keep .status-detail{color:#8fbfae}
.efp-design .target-link{border:none;background:none;color:#a78bfa;font-family:inherit;font-size:9.5px;cursor:pointer;
  display:inline-flex;align-items:center;gap:2px;padding:2px 4px;border-radius:4px;white-space:nowrap}
.efp-design .target-link:hover{background:rgba(139,92,246,.1);color:#d8c8ff}
.efp-design .target-link .i{width:9px;height:9px}
.efp-design .skip-link{border:none;background:none;color:#7f8b9c;font-family:inherit;font-size:9px;cursor:pointer;
  padding:2px 4px;border-radius:4px;white-space:nowrap}
.efp-design .skip-link:hover{color:#d8c8ff;background:rgba(139,92,246,.08)}
.efp-design .status-actions{margin-left:auto;display:flex;align-items:center;gap:5px}
.efp-design .status-actions .icon-ghost{width:24px;height:24px}
.efp-design .status-actions .btn{height:25px;font-size:9.5px;padding:0 8px}
.efp-design .skip-btn{margin-left:auto;width:20px;height:20px;border:none;background:none;color:#56626f;display:grid;
  place-items:center;cursor:pointer;border-radius:4px;flex:0 0 20px;opacity:.72;color:#8a97a8;transition:.13s}
.efp-design .item:hover .skip-btn,.efp-design .skip-btn.on{opacity:1}
.efp-design .skip-btn:hover{color:#d8c8ff;background:rgba(139,92,246,.1)}
.efp-design .skip-btn.on{color:#a78bfa}
.efp-design .skip-btn .i{width:13px;height:13px}
.efp-design .qdot.skip{background:#56626f;box-shadow:none}

/* multi-select chips inside MP boxes */
.efp-design .mp-multi{height:auto;min-height:38px;padding:5px 8px;flex-wrap:wrap;align-items:center}
.efp-design .mp-chips{display:flex;flex-wrap:wrap;gap:4px;flex:1}
.efp-design .mp-chip{height:21px;padding:0 7px;border-radius:5px;font-family:inherit;font-size:9px;cursor:pointer;
  color:#9aa7b8;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.09)}
.efp-design .mp-chip:hover{color:#d8c8ff;border-color:rgba(139,92,246,.3)}
.efp-design .mp-chip.on{color:#d8c8ff;background:rgba(139,92,246,.14);border-color:rgba(139,92,246,.32)}
.efp-design .mp-grid-1{display:grid;grid-template-columns:1fr;gap:8px}
.efp-design button.icon-ghost{background:transparent!important;border:1px solid transparent!important;padding:0!important;
  color:#8793a3!important;cursor:pointer}
.efp-design button.icon-ghost:hover{background:rgba(255,255,255,.06)!important;color:#dce9ff!important}
/* ─────────────────────────────────────────────────────────────
   v4: libraries / scan / waiting posters
   ───────────────────────────────────────────────────────────── */
.efp-design .scan-btn{height:27px;display:inline-flex;align-items:center;gap:5px;padding:0 10px;border-radius:7px;
  border:1px solid rgba(139,92,246,.32);background:rgba(139,92,246,.1);color:#d8c8ff;font-family:inherit;
  font-size:10.5px;cursor:pointer;white-space:nowrap;transition:.15s}
.efp-design .scan-btn:hover{background:rgba(139,92,246,.18)}
.efp-design .scan-btn .i{width:13px;height:13px}
.efp-design .scan-btn:disabled{opacity:.6;cursor:default}
.efp-design #scanBanner:empty{display:none}
.efp-design .scan-banner{margin-bottom:10px;display:flex;align-items:center;gap:10px;padding:8px 11px;border-radius:8px;
  background:rgba(139,92,246,.055);border:1px solid rgba(139,92,246,.17);font-size:10.5px;color:#c4b5fd;flex-wrap:wrap}
.efp-design .scan-banner .scan-ico{width:22px;height:22px;border-radius:6px;display:grid;place-items:center;
  background:rgba(139,92,246,.14);color:#c4b5fd;flex:0 0 auto}
.efp-design .scan-banner .scan-ico .i{width:13px;height:13px}
.efp-design .scan-banner b{color:#e6edf7;font-weight:600}
.efp-design .scan-banner .scan-counts{display:flex;gap:9px;align-items:center;color:#aab6c6}
.efp-design .scan-banner .scan-counts em{font-style:normal;color:#ffb3b6}
.efp-design .scan-banner .scan-counts strong{color:#9fe6c0;font-weight:600}
.efp-design .scan-banner .scan-counts i{font-style:normal;color:#aab6c6}
.efp-design .scan-banner .spacer{flex:1}
.efp-design .scan-banner .switch{width:28px;height:16px}
.efp-design .scan-banner .switch::after{width:11px;height:11px}
.efp-design .scan-banner .switch.on::after{transform:translateX(12px)}
.efp-design .scan-banner .mini-link{margin-left:0}
.efp-design .scan-banner .scan-auto{display:inline-flex;align-items:center;gap:6px;font-size:9px;color:#8c99aa;white-space:nowrap}
.efp-design .scan-progress{height:4px;border-radius:2px;background:rgba(255,255,255,.08);overflow:hidden;flex:1 1 120px;min-width:100px}
.efp-design .scan-progress i{display:block;height:100%;background:linear-gradient(90deg,#7c4dff,#c084fc);border-radius:2px;transition:width .15s}
.efp-design .scan-banner.scanning .scan-counts{display:none}

.efp-design .lib-chips{display:flex;gap:5px;flex-wrap:wrap}
.efp-design .lib-chip{height:25px;display:inline-flex;align-items:center;gap:5px;padding:0 8px;border-radius:6px;
  font-family:inherit;font-size:9.5px;color:#9aa7b8;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.09);cursor:pointer}
.efp-design .lib-chip:hover{color:#d8c8ff;border-color:rgba(139,92,246,.3)}
.efp-design .lib-chip.on{color:#d8c8ff;background:rgba(139,92,246,.14);border-color:rgba(139,92,246,.32)}
.efp-design .lib-chip span{font-size:8px;color:#6f7c8d}
.efp-design .lib-chip.on span{color:#a78bfa}

.efp-design .sub-badge{display:inline-flex;align-items:center;gap:3px;font-size:8.5px;line-height:16px;padding:0 6px;
  border-radius:4px;color:#c4b5fd;background:rgba(139,92,246,.13);border:1px solid rgba(139,92,246,.28);white-space:nowrap}
.efp-design .echip.subscribed{color:#c4b5fd;background:rgba(139,92,246,.12);border-color:rgba(139,92,246,.26)}

.efp-design .waiting-page{flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.2) transparent;padding:2px 2px 16px}
.efp-design .waiting-page::-webkit-scrollbar{width:6px}
.efp-design .waiting-page::-webkit-scrollbar-thumb{background:rgba(255,255,255,.2);border-radius:3px}
.efp-design .waiting-head{display:flex;align-items:flex-end;gap:12px;margin-bottom:14px;flex-wrap:wrap}
.efp-design .waiting-title{font-size:18px;font-weight:600}
.efp-design .waiting-sub{font-size:10px;color:#7f8b9c;margin-top:5px}
.efp-design .waiting-filters{margin-left:auto;display:flex;gap:4px;flex-wrap:wrap}
.efp-design .wf{border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.03);color:#9aa7b8;
  height:23px;padding:0 8px;border-radius:5px;font-family:inherit;font-size:9px;cursor:pointer}
.efp-design .wf.on{color:#d8c8ff;background:rgba(139,92,246,.13);border-color:rgba(139,92,246,.3)}
.efp-design .waiting-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.efp-design .wait-card{min-width:0;cursor:pointer;transition:.15s}
.efp-design .wait-card:hover{transform:translateY(-2px)}
.efp-design .wait-poster{width:100%;height:176px;border-radius:9px;position:relative;overflow:hidden;
  border:1px solid rgba(255,255,255,.12);box-shadow:0 8px 24px rgba(0,0,0,.35)}
.efp-design .wait-poster::before{content:"";position:absolute;inset:7px;border:1px solid rgba(255,255,255,.16);border-radius:3px;z-index:1}
.efp-design .wait-poster::after{content:attr(data-char);position:absolute;inset:0;display:grid;place-items:center;
  font-size:40px;font-weight:700;color:rgba(255,246,235,.92);text-shadow:0 3px 16px rgba(0,0,0,.8);z-index:2}
.efp-design .wait-status{position:absolute;top:8px;left:8px;z-index:3;font-size:8.5px;line-height:17px;padding:0 6px;
  border-radius:4px;background:rgba(0,0,0,.55);color:#cbd5e1;border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(3px)}
.efp-design .wait-status.awaiting{color:#a9c6ff;border-color:rgba(106,168,255,.3)}
.efp-design .wait-status.airing{color:#d8c8ff;border-color:rgba(183,156,255,.3)}
.efp-design .wait-status.washing{color:#9fe6c0;border-color:rgba(74,214,164,.3)}
.efp-design .wait-badge{position:absolute;top:8px;right:8px;z-index:3;font-size:8px;line-height:16px;padding:0 5px;
  border-radius:4px;background:rgba(139,92,246,.85);color:#fff;border:1px solid rgba(255,255,255,.2)}
.efp-design .wait-title{font-size:11.5px;font-weight:600;margin-top:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.efp-design .wait-sub{font-size:9px;color:#8c99aa;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.efp-design .wait-reason{font-size:8.5px;color:#6f7c8d;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.efp-design .wait-empty{grid-column:1/-1;padding:60px 20px;text-align:center;color:#6f7c8d;font-size:11px}

/* new poster palettes */
.efp-design .poster.spider{background:radial-gradient(42px 42px at 50% 34%,rgba(139,92,246,.75),transparent 70%),
  radial-gradient(80px 60px at 50% 110%,rgba(40,160,220,.6),transparent 72%),linear-gradient(160deg,#1a1033,#0b0a16 58%,#0a0c14)}
.efp-design .poster.heron{background:radial-gradient(42px 42px at 50% 34%,rgba(224,163,74,.7),transparent 70%),
  radial-gradient(80px 60px at 50% 110%,rgba(14,92,92,.65),transparent 72%),linear-gradient(160deg,#102a2c,#0b1414 58%,#120c08)}
.efp-design .poster.godfather{background:radial-gradient(42px 42px at 50% 34%,rgba(201,161,90,.55),transparent 70%),
  linear-gradient(160deg,#17130c,#0a0907 58%,#060607)}
.efp-design .poster.avatar{background:radial-gradient(46px 46px at 50% 36%,rgba(60,180,220,.7),transparent 70%),
  radial-gradient(80px 60px at 50% 110%,rgba(20,80,140,.7),transparent 72%),linear-gradient(160deg,#07202c,#071018 58%,#0a0c12)}
.efp-design .poster.stranger{background:radial-gradient(46px 46px at 50% 36%,rgba(220,50,70,.7),transparent 70%),
  linear-gradient(160deg,#2a0710,#12060a 58%,#080608)}
.efp-design .poster.dune3{background:radial-gradient(46px 46px at 50% 36%,rgba(226,163,92,.6),transparent 70%),
  linear-gradient(160deg,#2a190b,#0a0d12 62%,#08090c)}
/* v4.1 season repair / multi-episode subscription */
.efp-design .season-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:2px 0 9px;padding:8px 10px;
  border:1px solid rgba(139,92,246,.18);background:rgba(139,92,246,.045);border-radius:7px}
.efp-design .season-bar-info{font-size:10px;color:#9aa7b8}
.efp-design .season-bar-info b{color:#e2e8f0;font-weight:600}
.efp-design .season-bar-info span{color:#ffb3b6;margin-left:5px}
.efp-design .season-bar-actions{margin-left:auto;display:flex;align-items:center;gap:6px}
.efp-design .season-bar-hint{width:100%;font-size:8.5px;color:#6f7c8d}
.efp-design .btn-sm{height:24px;font-size:9.5px;padding:0 8px;border-radius:5px}
.efp-design .ep-check{width:15px;height:15px;border-radius:4px;border:1px solid rgba(255,255,255,.18);
  background:rgba(255,255,255,.03);color:#0b0e13;display:grid;place-items:center;cursor:pointer;flex:0 0 15px;padding:0}
.efp-design .ep-check .i{width:10px;height:10px;stroke-width:2.6}
.efp-design .ep-check.on{background:#a78bfa;border-color:#a78bfa;color:#0b0e13}
.efp-design .sub-scope-note{font-size:9px;line-height:1.65;color:#b9a8e8;background:rgba(139,92,246,.08);
  border:1px solid rgba(139,92,246,.2);border-radius:6px;padding:7px 9px;margin-bottom:10px}
/* ── dashboard / settings pages ─────────────────────────────── */
.efp-design .page-pane{flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.18) transparent;padding:2px 2px 22px}
.efp-design .page-pane::-webkit-scrollbar{width:6px}
.efp-design .page-pane::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:3px}
.efp-design .page-head{display:flex;align-items:flex-end;gap:12px;margin-bottom:14px;flex-wrap:wrap}
.efp-design .page-title{font-size:18px;font-weight:600}
.efp-design .page-sub{font-size:10px;color:#7f8b9c;margin-top:5px}
.efp-design .page-actions{margin-left:auto;display:flex;gap:6px;align-items:center}
.efp-design .dash-grid{display:grid;grid-template-columns:1.55fr 1fr;gap:12px;margin-top:12px}
.efp-design .dash-card{background:rgba(255,255,255,.028);border:1px solid rgba(255,255,255,.075);border-radius:9px;padding:12px 13px}
.efp-design .dash-card.wide{min-width:0}
.efp-design .dash-card-head{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:600;color:#dce9ff;margin-bottom:10px}
.efp-design .dash-card-head .mini-link{margin-left:auto}
.efp-design .dash-tip{font-size:8px;color:#6f7c8d;font-weight:400;margin-left:auto}
.efp-design .dash-libs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.efp-design .dash-lib{padding:8px 9px;border-radius:7px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06)}
.efp-design .dl-name{font-size:10.5px;font-weight:600;display:flex;align-items:center;gap:6px}
.efp-design .dl-name span{font-size:8px;color:#6f7c8d;font-weight:400}
.efp-design .dl-mode{font-size:8.5px;color:#8c99aa;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.efp-design .dl-counts{display:flex;gap:8px;font-size:8.5px;margin-top:4px}
.efp-design .dl-counts em{font-style:normal;color:#ffb3b6}
.efp-design .prio-list{display:flex;flex-direction:column;gap:8px}
.efp-design .prio-row{display:flex;align-items:center;gap:7px;font-size:9px;color:#9aa7b8}
.efp-design .prio-lv{width:52px;flex:0 0 52px}
.efp-design .prio-bar{flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.06);overflow:hidden}
.efp-design .prio-bar i{display:block;height:100%;background:linear-gradient(90deg,#8b5cf6,#c084fc);border-radius:3px}
.efp-design .prio-row b{width:18px;text-align:right;color:#e2e8f0;font-weight:600}
.efp-design .dash-note{font-size:8.5px;color:#6f7c8d;margin-top:9px}
.efp-design .dash-items{display:flex;flex-direction:column;gap:4px}
.efp-design .dash-item{display:flex;align-items:center;gap:8px;padding:5px;border-radius:6px;cursor:pointer}
.efp-design .dash-item:hover{background:rgba(255,255,255,.035)}
.efp-design .poster.mini{width:28px;height:38px;border-radius:4px;flex:0 0 28px}
.efp-design .poster.mini::after{font-size:13px}
.efp-design .di-main{min-width:0;flex:1}
.efp-design .di-title{font-size:10px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.efp-design .di-sub{font-size:8.5px;color:#8c99aa;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.efp-design .di-status{font-size:8px;color:#ffb3b6;border:1px solid rgba(255,107,112,.25);border-radius:4px;padding:1px 5px}
.efp-design .dash-empty{font-size:9.5px;color:#6f7c8d;padding:20px 0;text-align:center}
.efp-design .dash-kv{display:flex;justify-content:space-between;font-size:9.5px;color:#8c99aa;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.05)}
.efp-design .dash-kv b{color:#e2e8f0;font-weight:600}
.efp-design .dash-btn{width:100%;margin-top:10px;justify-content:center}
.efp-design .settings-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.efp-design .set-card{background:rgba(255,255,255,.028);border:1px solid rgba(255,255,255,.075);border-radius:9px;padding:12px 13px}
.efp-design .set-title{font-size:11px;font-weight:600;color:#dce9ff;margin-bottom:8px}
.efp-design .set-row{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.05)}
.efp-design .set-row:last-child{border-bottom:none}
.efp-design .set-row>div{min-width:0;flex:1}
.efp-design .set-row b{display:block;font-size:9.5px;font-weight:500}
.efp-design .set-row span{display:block;font-size:8px;color:#6f7c8d;margin-top:2px;line-height:1.5}
.efp-design .set-row .switch{flex:0 0 auto}
.efp-design .set-line{width:150px;height:24px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);
  border-radius:5px;color:#dce9ff;font-family:inherit;font-size:9px;padding:0 7px}
.efp-design .set-field{margin-bottom:8px}
.efp-design .set-field label{display:block;font-size:8.5px;color:#7f8b9c;margin-bottom:4px}
.efp-design .set-field input,.efp-design .set-field textarea{width:100%;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);
  border-radius:5px;color:#dce9ff;font-family:inherit;font-size:9px;padding:6px 8px;resize:vertical}
.efp-design .set-field textarea{min-height:52px}
.efp-design .set-field input:focus,.efp-design .set-field textarea:focus,.efp-design .set-line:focus{outline:none;border-color:rgba(139,92,246,.45)}
@media (max-width: 1100px){.efp-design .dash-grid,.efp-design .settings-grid{grid-template-columns:1fr}}
</style>

<style>
.efp-design { width: 100% !important; min-width: 0 !important; max-width: 100% !important; height: 600px !important; min-height: 600px !important; max-height: 600px !important;
  justify-content: stretch !important; align-items: stretch !important; overflow: hidden !important; overflow-x: hidden !important; }
.efp-design .app { width: 100% !important; max-width: 100% !important; height: 600px !important; margin: 0 !important;
  min-height: 600px !important; max-height: 600px !important; border-radius: 0 !important; overflow: hidden !important; }
.efp-design .content { height: 100%; min-height: 0; overflow: hidden; }
.efp-design .page-pane, .efp-design .waiting-page { height: 100%; overflow-y: auto; }
</style>

<style>

.efp-design .nav-item.active { background: rgba(139,92,246,.16) !important; color: #e9ddff !important;
  box-shadow: inset 0 0 0 1px rgba(139,92,246,.22) !important; }
.efp-design .nav-item.active .i { color: #a78bfa !important; }
.efp-design .card-title .bar { background: #8b5cf6 !important; }
.efp-design .mini-select { border-color: rgba(139,92,246,.28) !important; color: #d8c8ff !important; }

</style>

<style>
.efp-design select, .efp-design option { color-scheme: dark !important; background: #171b21 !important; color: #dce9ff !important; }
.efp-design select { border: 1px solid rgba(255,255,255,.12) !important; }
</style>

<style>
.efp-toast { position: fixed; left: 50%; bottom: 34px; transform: translateX(-50%); z-index: 10001;
  padding: 8px 14px; border-radius: 7px; background: #202633; color: #e8edf5; font-size: 11px;
  border: 1px solid rgba(139,92,246,.35); box-shadow: 0 10px 30px rgba(0,0,0,.5); }
</style>

<style>
/* Phone layout: preserve desktop design while providing mobile navigation. */
.efp-design .mobile-back { display:none; }
.efp-design .efp-library > .topbar .topbar-title { display:none; }
@media (max-width: 720px) {
  .efp-design {
    box-sizing:border-box;
    width:100% !important; max-width:100% !important; min-width:0 !important;
    height:100dvh !important; min-height:0 !important; max-height:100dvh !important;
    overflow:hidden !important; align-items:stretch !important; justify-content:stretch !important;
    padding-bottom:env(safe-area-inset-bottom, 0px);
  }
  html[data-mp-shell-surface] .efp-design {
    height:calc(100dvh - var(--mp-safe-top, 0px) - var(--mp-safe-bottom, 0px) - 28px) !important;
    max-height:calc(100dvh - var(--mp-safe-top, 0px) - var(--mp-safe-bottom, 0px) - 28px) !important;
    padding-bottom:0;
  }
  .efp-design .app {
    width:100% !important; max-width:100% !important; height:100dvh !important;
    min-height:0 !important; max-height:100dvh !important; margin:0 !important;
    display:flex; flex-direction:column; border-radius:0 !important; overflow:hidden !important;
  }
  html[data-mp-shell-surface] .efp-design .app {
    height:calc(100dvh - var(--mp-safe-top, 0px) - var(--mp-safe-bottom, 0px) - 28px) !important;
    max-height:calc(100dvh - var(--mp-safe-top, 0px) - var(--mp-safe-bottom, 0px) - 28px) !important;
  }
  .efp-design .nav {
    position:absolute; z-index:30; inset:auto 0 0; width:100%; height:calc(58px + env(safe-area-inset-bottom, 0px));
    flex:0 0 auto; flex-direction:row; align-items:stretch; justify-content:space-around;
    padding:4px 5px env(safe-area-inset-bottom, 0px); border-right:0; border-top:1px solid rgba(255,255,255,.1);
    background:rgba(20,23,28,.97); backdrop-filter:blur(16px);
  }
  .efp-design .brand,.efp-design .nav-sep,.efp-design .nav-foot { display:none !important; }
  .efp-design .nav-item {
    flex:1; min-width:0; height:auto; margin:0 2px; padding:4px 2px; gap:3px;
    flex-direction:column; justify-content:center; border-radius:8px; font-size:10px; line-height:1.2;
  }
  .efp-design .content { width:100%; height:100%; min-height:0; padding:12px 12px 8px; overflow:hidden; }
  .efp-design .page-pane,.efp-design .waiting-page { height:100%; min-height:0; padding-bottom:calc(76px + env(safe-area-inset-bottom, 0px)); overflow-y:auto; }
  .efp-design .dash-page { height:auto; min-height:100%; margin:0; padding-bottom:calc(76px + env(safe-area-inset-bottom, 0px)); }
  .efp-design .dash-quick { flex-wrap:wrap; gap:7px; padding:9px; }
  .efp-design .dash-quick > b { width:100%; }
  .efp-design .dash-progress { flex-basis:100px; }
  .efp-design .dash-stats { grid-template-columns:repeat(2,minmax(0,1fr)) !important; }
  .efp-design .dash-main { display:flex; flex-direction:column; min-height:0; }
  .efp-design .dash-left { min-height:0; }
  .efp-design .need-panel { min-height:260px; }
  .efp-design .need-grid { grid-template-columns:repeat(3,minmax(0,1fr)); }
  .efp-design .poster-img { width:min(100%,96px); }
  .efp-design .poster-meta { width:100%; }
  .efp-design .dash-panel { max-height:420px; }
  .efp-design .settings-grid,.efp-design .dash-grid { grid-template-columns:1fr !important; }
  .efp-design .waiting-grid { grid-template-columns:repeat(2,minmax(0,1fr)) !important; gap:12px; }
  .efp-design .wait-poster { height:auto !important; aspect-ratio:2 / 3; }
  .efp-design .waiting-head { align-items:flex-start; }
  .efp-design .waiting-filters { width:100%; margin-left:0; }
  .efp-design .dash-status { flex-wrap:wrap; }
  .efp-design .libgrid { grid-template-columns:1fr; }
  .efp-design .libgroup-head,.efp-design .conn-row { flex-wrap:wrap; }
  .efp-design .libgroup-url,.efp-design .conn-row span { min-width:0; overflow-wrap:anywhere; word-break:break-word; }
  .efp-design .modal-mask { position:fixed; inset:0; z-index:9999; align-items:flex-end; padding:0; }
  .efp-design .modal,.efp-design .modal.wide,.efp-design .lib-modal,.efp-design .lib-modal-v5 {
    width:100% !important; max-width:100% !important; max-height:92dvh !important; border-radius:16px 16px 0 0;
  }
  .efp-design .modal-head { padding:14px 14px 9px; }
  .efp-design .modal-head > div:first-child { flex:1; min-width:0; }
  .efp-design .modal-title,.efp-design .modal-sub { overflow-wrap:anywhere; word-break:break-word; }
  .efp-design .modal-x { flex:0 0 24px; }
  .efp-design .modal-body,.efp-design .mp-body { padding-left:14px; padding-right:14px; }
  .efp-design .modal-foot { padding:10px 14px calc(12px + env(safe-area-inset-bottom, 0px)); }
  .efp-design .form-grid,.efp-design .mp-grid-2,.efp-design .mp-grid-3,.efp-design .field-grid,.efp-design .preset-row {
    grid-template-columns:repeat(2,minmax(0,1fr)) !important;
  }
  .efp-design .mp-span-2 { grid-column:1 / -1; }
  .efp-design .tr-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .efp-design .tr-head { flex-wrap:wrap; }
  .efp-design .tr-head > span { margin-left:0; }
  .efp-design .set-line { width:100%; max-width:160px; }
  .efp-design .efp-toast { bottom:calc(70px + env(safe-area-inset-bottom, 0px)); max-width:calc(100vw - 24px); text-align:center; }
}
@media (max-width: 720px) {
  .efp-design .efp-library { height:100%; min-height:0; }
  .efp-design .efp-library > .main-grid > .list-pane.mobile-hidden { display:none !important; }
  .efp-design .efp-library > .main-grid > .detail-pane.mobile-active { display:flex !important; visibility:visible !important; }
  .efp-design .efp-library > .topbar { height:auto; min-height:34px; flex:0 0 auto; margin-bottom:8px; padding-right:30px; }
  .efp-design .efp-library > .topbar .top-actions { gap:4px; flex-wrap:nowrap; min-width:0; }
  .efp-design .efp-library > .topbar .topbar-title { display:none; }
  .efp-design .efp-library > .topbar .mini-select,.efp-design .efp-library > .topbar .scan-btn { height:32px; padding:0 7px; font-size:10px; }
  .efp-design .efp-library > .topbar .icon-btn { width:32px; height:32px; flex:0 0 32px; }
  .efp-design .mobile-back { display:inline-flex; flex:0 0 auto; align-items:center; gap:4px; height:32px; padding:0 8px 0 2px;
    color:#cbd5e1; background:none; border:0; font:inherit; font-size:13px; }
  .efp-design .topbar-title { margin-right:auto; font-size:15px; font-weight:600; }
  .efp-design .topbar-title span { margin-left:5px; font-size:11px; color:#8995a6; }
  .efp-design .mobile-back:first-letter { font-size:23px; }
  .efp-design .main-grid { display:block; flex:1; min-height:0; overflow:hidden; }
  .efp-design .main-grid > .list-pane { display:flex !important; width:100%; height:100%; min-height:0; }
  .efp-design .main-grid > .list-pane.mobile-hidden { display:none !important; }
  .efp-design .main-grid > .detail-pane { display:none !important; width:100%; height:100%; min-height:0; }
  .efp-design .main-grid > .detail-pane.mobile-active { display:flex !important; }
  .efp-design .list-search { padding:9px; }
  .efp-design .list-search .global-search,.efp-design .filter-toggle,.efp-design .search-type { height:40px; }
  .efp-design .list-search .global-search input { font-size:14px; }
  .efp-design .list-search .global-search { flex:1; }
  .efp-design .list-pane .list-scroll { padding:5px 8px calc(76px + env(safe-area-inset-bottom, 0px)); }
  .efp-design .efp-library .detail-scroll { padding-bottom:calc(76px + env(safe-area-inset-bottom, 0px)); }
  .efp-design .list-pane .item { min-height:54px; padding:9px; }
  .efp-design .list-pane .item-title { font-size:14px; }
  .efp-design .list-pane .item-sub { font-size:11px; }
  .efp-design .list-pane .skip-btn { width:32px; height:32px; }
  .efp-design .detail-pane { border-radius:10px; }
  .efp-design .hero { flex-basis:auto; min-height:112px; }
  .efp-design .hero-content { min-height:112px; height:auto; padding:8px 10px; gap:9px; align-items:flex-end; }
  .efp-design .hero .poster { width:48px !important; height:70px !important; flex:0 0 48px; }
  .efp-design .hero .d-title { font-size:16px; overflow-wrap:anywhere; white-space:normal; }
  .efp-design .hero-text { min-width:0; flex:1; }
  .efp-design .hero-logo { max-width:min(190px,100%); }
  .efp-design .hero .head-actions { flex:0 0 auto; }
  .efp-design .detail-scroll { overscroll-behavior:contain; }
  .efp-design .detail-scroll > .card,.efp-design .detail-scroll > .path { margin-left:7px; margin-right:7px; }
  .efp-design .detail-scroll .tiles { grid-template-columns:repeat(3,minmax(0,1fr)); }
  .efp-design .detail-scroll .tile { padding:7px 4px; }
  .efp-design .detail-scroll .tile-v { font-size:12px; }
  .efp-design .detail-scroll .video-spec-grid,.efp-design .ep-panel .video-spec-grid { grid-template-columns:repeat(2,minmax(0,1fr)) !important; padding-left:8px; padding-right:8px; }
  .efp-design .detail-scroll .target-rules { flex-wrap:wrap; overflow:visible; }
  .efp-design .detail-scroll .target-hint { margin-left:0; }
  .efp-design .ep-panel { margin-left:0 !important; }
  .efp-design .ep-panel .tiles { grid-template-columns:repeat(2,minmax(0,1fr)) !important; }
  .efp-design .ep-filter-row { padding-left:7px; padding-right:7px; }
  .efp-design .path { white-space:normal; align-items:flex-start; overflow-wrap:anywhere; }
  .efp-design .path span { white-space:normal; overflow-wrap:anywhere; }
  .efp-design .scan-hint { flex-wrap:wrap; }
  .efp-design .scan-progress { flex:1 1 100%; width:auto; }
  .efp-design .field-grid.one { grid-template-columns:1fr !important; }
}
@media (max-width: 380px) {
  .efp-design .content { padding-left:8px; padding-right:8px; }
  .efp-design .dash-stats { gap:5px; }
  .efp-design .dash-stat { padding:8px; }
  .efp-design .efp-library > .topbar .mini-select { padding:0 5px; }
  .efp-design .efp-library > .topbar .mini-select:first-child { font-size:9px; }
  .efp-design .mobile-back { padding-right:4px; }
  .efp-design .mobile-back span { display:none; }
  .efp-design .efp-library > .topbar .top-actions { gap:3px; }
  .efp-design .efp-library > .topbar .mini-select,.efp-design .efp-library > .topbar .scan-btn { padding:0 5px; }
  .efp-design .efp-library > .topbar .icon-btn { width:28px; flex-basis:28px; }
  .efp-design .detail-scroll .tiles { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
</style>
