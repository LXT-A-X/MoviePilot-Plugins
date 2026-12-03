import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { a as api } from './client-C5_Ees0Q.js';

const {renderList:_renderList$6,Fragment:_Fragment$6,openBlock:_openBlock$8,createElementBlock:_createElementBlock$8} = await importShared('vue');


const _hoisted_1$8 = {
  class: "i",
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_2$8 = ["d"];


const _sfc_main$8 = {
  __name: 'Icon',
  props: { name: { type: String, default: 'info' } },
  setup(__props) {
const paths = {
  dash: ['M3 3h7.5v7.5H3z', 'M13.5 3H21v7.5h-7.5z', 'M3 13.5h7.5V21H3z', 'M13.5 13.5H21V21h-7.5z'],
  lib: ['M3 4.5h18v15H3z', 'M3 9h18', 'M8 4.5v15', 'M16 4.5v15'],
  queue: ['M4 6.5h11', 'M4 12h8', 'M4 17.5h6', 'M17 12.2l4 2.2-4 2.2z'],
  cog: ['M12 9a3 3 0 100 6 3 3 0 000-6', 'M12 2.8v2.4', 'M12 18.8v2.4', 'M2.8 12h2.4', 'M18.8 12h2.4', 'M5.5 5.5l1.7 1.7', 'M16.8 16.8l1.7 1.7', 'M18.5 5.5l-1.7 1.7', 'M7.2 16.8l-1.7 1.7'],
  search: ['M10.8 4.5a6.3 6.3 0 100 12.6 6.3 6.3 0 000-12.6', 'M15.5 15.5L21 21'],
  refresh: ['M20 11.5a8 8 0 10-.8 4.2', 'M20 4.5v7h-7'],
  fps: ['M4 17.5a8 8 0 0 1 16 0', 'M12 17.5l4.2-5.6', 'M12 17.5a1.1 1.1 0 1 0 0 .1z'],
  depth: ['M12 3.5a8.5 8.5 0 1 0 0 17', 'M12 3.5v17', 'M12 3.5a8.5 8.5 0 0 1 0 17z'],
  aspect: ['M4 6.5h16v11H4z', 'M8 3.5v3M16 3.5v3M8 17.5v3M16 17.5v3'],
  ch: ['M12 12m-2.4 0a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0', 'M6.6 6.6a7.6 7.6 0 0 0 0 10.8', 'M17.4 6.6a7.6 7.6 0 0 1 0 10.8'],
  box: ['M12 2.9l8.3 4.8v8.6L12 21.1l-8.3-4.8V7.7z', 'M3.7 7.7l8.3 4.8 8.3-4.8', 'M12 12.5v8.6'],
  size: ['M3 6h18v12H3z', 'M6.5 9.5h6M6.5 12h6M6.5 14.5h6', 'M17.3 12h.1'],
  zh: ['M4 19l5.2-14L14.4 19M6.2 14.2h6.2', 'M15.5 19l3.6-9 3.6 9M16.8 16.4h4.4'],
  lang: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17', 'M3.6 12h16.8', 'M12 3.5c2.6 2.3 4 5.2 4 8.5s-1.4 6.2-4 8.5c-2.6-2.3-4-5.2-4-8.5s1.4-6.2 4-8.5z'],
  more: ['M5.5 12h.1', 'M12 12h.1', 'M18.5 12h.1'],
  alert: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17', 'M12 7.5v5.2', 'M12 16.4h.1'],
  res: ['M3 5h18v12H3z', 'M8 21h8', 'M12 17v4'],
  hdr: ['M12 8a4 4 0 100 8 4 4 0 000-8', 'M12 2.4v2.4', 'M12 19.2v2.4', 'M2.4 12h2.4', 'M19.2 12h2.4', 'M5.2 5.2l1.7 1.7', 'M17.1 17.1l1.7 1.7', 'M18.8 5.2l-1.7 1.7', 'M6.9 17.1l-1.7 1.7'],
  codec: ['M7 7h10v10H7z', 'M10 10h4v4h-4z', 'M9.5 3v2.2', 'M14.5 3v2.2', 'M9.5 18.8V21', 'M14.5 18.8V21', 'M3 9.5h2.2', 'M3 14.5h2.2', 'M18.8 9.5H21', 'M18.8 14.5H21'],
  bitrate: ['M3.5 13.5v-3', 'M7.5 17v-10', 'M11.5 15v-6', 'M15.5 18.5v-13', 'M19.5 14v-4'],
  audio: ['M4 9.25v5.5h3.4L12.5 19V5L7.4 9.25H4', 'M16 9a4.2 4.2 0 010 6', 'M18.7 6.3a8 8 0 010 11.4'],
  sub: ['M3 6h18v12H3z', 'M10 10.4a2.4 2.4 0 100 3.2', 'M16.5 10.4a2.4 2.4 0 100 3.2'],
  check: ['M4.5 12.5l5 5 10-11'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  skip: ['M12 3.6a8.4 8.4 0 100 16.8 8.4 8.4 0 000-16.8', 'M6.5 6.5l11 11'],
  target: ['M12 3.6a8.4 8.4 0 100 16.8 8.4 8.4 0 000-16.8', 'M12 8a4 4 0 100 8 4 4 0 000-8'],
  scan: ['M4 8V5.5A1.5 1.5 0 015.5 4H8', 'M16 4h2.5A1.5 1.5 0 0120 5.5V8', 'M20 16v2.5a1.5 1.5 0 01-1.5 1.5H16', 'M8 20H5.5A1.5 1.5 0 014 18.5V16', 'M12 9a3 3 0 100 6 3 3 0 000-6'],
  plus: ['M12 5v14', 'M5 12h14'],
  film: ['M3 4h18v16H3z', 'M7 4v16', 'M17 4v16', 'M3 9h4', 'M3 15h4', 'M17 9h4', 'M17 15h4'],
  tv: ['M2.5 6h19v12.5h-19z', 'M8 21h8'],
  folder: ['M3 7.2A2.2 2.2 0 015.2 5h3.4l2 2.2h8.2A2.2 2.2 0 0121 9.4v7.4a2.2 2.2 0 01-2.2 2.2H5.2A2.2 2.2 0 013 16.8z'],
  clock: ['M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17', 'M12 7.2v5.2l3.2 2'],
  tag: ['M3.5 12.2V4.5a1 1 0 011-1h7.7l8.3 8.3-8.7 8.7z', 'M8 7.8a.9.9 0 100 1.8.9.9 0 000-1.8'],
  warning: ['M12 3.4a8.6 8.6 0 100 17.2 8.6 8.6 0 000-17.2', 'M12 7.5v5.2', 'M12 16.4v.2'],
  play: ['M8 4.8l11 7.2-11 7.2z'],
  chev: ['M7 10l5 5 5-5'],
  open: ['M14 4h6v6', 'M20 4l-8.5 8.5', 'M18 14v4.5A1.5 1.5 0 0116.5 20h-11A1.5 1.5 0 014 18.5v-11A1.5 1.5 0 015.5 6H10'],
  info: ['M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17', 'M12 11v5.2', 'M12 7.6v.2'],
};

return (_ctx, _cache) => {
  return (_openBlock$8(), _createElementBlock$8("svg", _hoisted_1$8, [
    (_openBlock$8(true), _createElementBlock$8(_Fragment$6, null, _renderList$6((paths[__props.name] || paths.info), (d, i) => {
      return (_openBlock$8(), _createElementBlock$8("path", {
        key: i,
        d: d
      }, null, 8, _hoisted_2$8))
    }), 128))
  ]))
}
}

};

const _export_sfc = (sfc, props) => {
  const target = sfc.__vccOpts || sfc;
  for (const [key, val] of props) {
    target[key] = val;
  }
  return target;
};

const {createElementVNode:_createElementVNode$5,toDisplayString:_toDisplayString$7,createTextVNode:_createTextVNode$4,normalizeClass:_normalizeClass$4,normalizeStyle:_normalizeStyle,createVNode:_createVNode$2,openBlock:_openBlock$7,createElementBlock:_createElementBlock$7,createCommentVNode:_createCommentVNode$7,renderList:_renderList$5,Fragment:_Fragment$5} = await importShared('vue');


const _hoisted_1$7 = { class: "dash-page" };
const _hoisted_2$7 = { class: "dash-status" };
const _hoisted_3$5 = { class: "dash-quick" };
const _hoisted_4$5 = ["disabled"];
const _hoisted_5$5 = ["disabled"];
const _hoisted_6$5 = { class: "dash-pct" };
const _hoisted_7$5 = { class: "dash-main" };
const _hoisted_8$5 = { class: "dash-left" };
const _hoisted_9$5 = { class: "dash-stats" };
const _hoisted_10$5 = { class: "dash-stat" };
const _hoisted_11$5 = { class: "dash-stat" };
const _hoisted_12$4 = { class: "dash-stat" };
const _hoisted_13$4 = { class: "dash-stat" };
const _hoisted_14$3 = { class: "need-panel" };
const _hoisted_15$3 = { class: "need-head" };
const _hoisted_16$3 = {
  key: 0,
  class: "dash-empty"
};
const _hoisted_17$3 = {
  key: 1,
  class: "dash-empty"
};
const _hoisted_18$2 = { class: "poster-img" };
const _hoisted_19$1 = ["src", "onError"];
const _hoisted_20$1 = { key: 1 };
const _hoisted_21$1 = { class: "poster-name" };
const _hoisted_22$1 = { class: "poster-meta" };
const _hoisted_23$1 = { class: "dash-panel" };
const _hoisted_24$1 = { class: "tt-row" };
const _hoisted_25$1 = { class: "tt-row" };
const _hoisted_26$1 = { class: "tt-row" };
const _hoisted_27$1 = { class: "ekv" };
const _hoisted_28$1 = { class: "ekv" };
const _hoisted_29$1 = { class: "ekv" };
const _hoisted_30$1 = {
  key: 0,
  class: "lib-tags"
};

const {computed: computed$5,onMounted: onMounted$4,onUnmounted: onUnmounted$1,ref: ref$5} = await importShared('vue');


const _sfc_main$7 = {
  __name: 'DashboardView',
  props: {
  api: { type: Object, default: () => ({}) },
  target: { type: String, default: '' },
  refreshKey: { type: Number, default: 0 },
  initialConfig: { type: Object, default: () => ({}) },
},
  emits: ['action', 'notify'],
  setup(__props, { emit: __emit }) {

const props = __props;
const emit = __emit;

const wash = ref$5({});
const waiting = ref$5([]);
const status = ref$5(null);
const loading = ref$5(false);
const scanKind = ref$5('');
const finishedAt = ref$5('');
const posters = ref$5(null);
const posterFallback = ref$5({});
const posterTried = new Set();
let poll = null;

const need = computed$5(() => Object.values(wash.value));
const servers = computed$5(() => status.value?.servers || []);
const totalItems = computed$5(() => servers.value.reduce(
  (n, s) => n + Number(s.stats?.movies || 0) + Number(s.stats?.series || 0), 0));
const counts = computed$5(() => {
  const subscribed = new Set(waiting.value.map(x => x.item_id));
  const confirm = need.value.filter(it => !subscribed.has(it.item_id)).length;
  const now = Date.now();
  const washing = waiting.value.filter(x => {
    const t = Date.parse(x.updated_at || '');
    return t && now - t > 10 * 60 * 1000
  }).length;
  return { need: need.value.length, subscribed: subscribed.size, washing, confirm, total: totalItems.value }
});
const onlineCount = computed$5(() => servers.value.filter(s => s.online).length);
const embyOnline = computed$5(() => onlineCount.value > 0);
const libCount = computed$5(() => servers.value.reduce((n, s) => n + Number(s.selected_libs || 0), 0));
const libNames = computed$5(() => {
  const out = [];
  for (const s of servers.value) for (const n of (s.selected_lib_names || [])) if (!out.includes(n)) out.push(n);
  return out
});
const running = computed$5(() => !!status.value?.running);
const phase = computed$5(() => status.value?.phase || '空闲');
const kindText = computed$5(() => {
  const k = status.value?.kind;
  return k === 'incremental' ? '增量扫描' : k === 'probe' ? '探测续跑' : k === 'full' ? '全量扫描' : ''
});
const progressPct = computed$5(() => {
  if (!running.value) return 0
  const d = Number(status.value?.done || 0);
  const t = Number(status.value?.total || 0);
  if (t > 0) return Math.min(99, Math.round(d / t * 100))
  return 0
});
const progressKnown = computed$5(() => Number(status.value?.total || 0) > 0);
const scanPill = computed$5(() => {
  if (running.value) return { cls: 'scan', text: `${kindText.value || '扫描'}中 · ${progressKnown.value ? progressPct.value + '%' : phase.value}` }
  if (finishedAt.value) return { cls: 'done', text: `扫描完成 ${finishedAt.value}` }
  return { cls: 'idle', text: '扫描任务 空闲' }
});
const intervalText = computed$5(() => {
  const m = Number(status.value?.scan_interval || 0);
  if (!m) return '未开启'
  return m >= 60 ? `每 ${Math.round(m / 60)} 小时` : `每 ${m} 分钟`
});
const lastScanText = computed$5(() => {
  const t = status.value?.last_run_time;
  if (!t) return '—'
  return String(t).slice(5, 16)
});

async function ensureServer() {
  if (status.value?.servers?.[0]?.skey) return status.value.servers[0].skey
  try {
    const st = await api.get(props.api, '/status');
    status.value = st || null;
    return st?.servers?.[0]?.skey || ''
  } catch (e) { return '' }
}
async function load() {
  const skey = await ensureServer();
  if (!skey) return
  loading.value = true;
  try {
    const [w, wt, st] = await Promise.all([
      api.post(props.api, '/wash_check', { server_id: skey }),
      api.post(props.api, '/wait_list', { server_id: skey }),
      api.get(props.api, '/status'),
    ]);
    status.value = st || status.value;
    const m = {};
    for (const it of w?.items || []) m[it.item_id] = it;
    wash.value = m;
    waiting.value = wt?.items || [];
    if (st?.running) startPoll();
  } catch (e) { emit('notify', e.message || '加载失败'); }
  finally { loading.value = false; }
}
function posterOf(it) {
  return posterFallback.value[it.item_id] || it.poster_url || ''
}
async function fillPoster(it) {
  const id = it.item_id;
  if (!id || posterTried.has(id)) return
  posterTried.add(id);
  const skey = status.value?.servers?.[0]?.skey;
  if (!skey) return
  try {
    const r = await api.post(props.api, '/poster', {
      server_id: skey, item_id: id, image_type: 'Primary', max_width: 300, max_height: 450,
    });
    if (r?.data_url) posterFallback.value = { ...posterFallback.value, [id]: r.data_url };
  } catch (e) { /* 无海报 */ }
}
async function refreshStatus() {
  try {
    const st = await api.get(props.api, '/status');
    const wasRunning = !!status.value?.running;
    status.value = st || status.value;
    if (!st?.running && wasRunning) {
      finishedAt.value = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      await load();
      emit('notify', '扫描完成');
    }
  } catch (e) { /* 轮询失败静默 */ }
}
function startPoll() {
  if (poll) return
  poll = setInterval(refreshStatus, 1500);
}
async function startScan(mode) {
  if (running.value) return
  const skey = await ensureServer();
  if (!skey) return emit('notify', 'Emby 未连接')
  try {
    scanKind.value = mode === 'full' ? '全量扫描' : '增量扫描';
    finishedAt.value = '';
    status.value = { ...(status.value || {}), running: true, kind: mode === 'full' ? 'full' : 'incremental', phase: '准备', done: 0, total: 0 };
    await api.post(props.api, mode === 'full' ? '/scan' : '/scan_incremental', { server_id: skey });
    emit('notify', scanKind.value + '已开始');
    startPoll();
    setTimeout(refreshStatus, 800);
  } catch (e) {
    status.value = { ...(status.value || {}), running: false };
    emit('notify', e.message || '扫描启动失败');
  }
}
function metaOf(it) {
  const w = wash.value[it.item_id] || {};
  const bits = [];
  if (w.v_res_class) bits.push(w.v_res_class);
  if (w.v_hdr) bits.push(w.v_hdr === 'DolbyVision' ? 'DV' : w.v_hdr);
  if (it.type === 'Series' && w.detail?.length) bits.push(`${w.detail.length} 集未达标`);
  else if (w.reasons?.length) bits.push(String(w.reasons[0]).slice(0, 16));
  return bits.filter(Boolean).join(' · ')
}
onMounted$4(() => {
  load();
});
onUnmounted$1(() => {
  if (poll) clearInterval(poll);
});

return (_ctx, _cache) => {
  return (_openBlock$7(), _createElementBlock$7("div", _hoisted_1$7, [
    _createElementVNode$5("div", _hoisted_2$7, [
      _createElementVNode$5("span", {
        class: _normalizeClass$4(["v5-pill", { warn: !embyOnline.value }])
      }, [
        _cache[2] || (_cache[2] = _createElementVNode$5("i", null, null, -1)),
        _createTextVNode$4("依赖 " + _toDisplayString$7(embyOnline.value ? '正常' : '异常'), 1)
      ], 2),
      _createElementVNode$5("span", {
        class: _normalizeClass$4(["v5-pill", { warn: !embyOnline.value }])
      }, [
        _createElementVNode$5("i", {
          style: _normalizeStyle({ background: embyOnline.value ? '#4ad6a4' : '#f0787d' })
        }, null, 4),
        _createTextVNode$4("Emby " + _toDisplayString$7(embyOnline.value ? '在线' : '离线'), 1)
      ], 2),
      _createElementVNode$5("span", {
        class: _normalizeClass$4(["v5-pill scanpill", scanPill.value.cls])
      }, [
        _cache[3] || (_cache[3] = _createElementVNode$5("i", null, null, -1)),
        _createTextVNode$4(_toDisplayString$7(scanPill.value.text), 1)
      ], 2)
    ]),
    _createElementVNode$5("div", _hoisted_3$5, [
      _cache[6] || (_cache[6] = _createElementVNode$5("b", null, "快速操作", -1)),
      _createElementVNode$5("button", {
        class: "btn btn-primary",
        disabled: running.value,
        onClick: _cache[0] || (_cache[0] = $event => (startScan('full')))
      }, [
        _createVNode$2(_sfc_main$8, { name: "scan" }),
        _cache[4] || (_cache[4] = _createTextVNode$4("全量扫描", -1))
      ], 8, _hoisted_4$5),
      _createElementVNode$5("button", {
        class: "btn btn-ghost",
        disabled: running.value,
        onClick: _cache[1] || (_cache[1] = $event => (startScan('incremental')))
      }, [
        _createVNode$2(_sfc_main$8, { name: "refresh" }),
        _cache[5] || (_cache[5] = _createTextVNode$4("增量扫描", -1))
      ], 8, _hoisted_5$5),
      _createElementVNode$5("div", {
        class: _normalizeClass$4(["dash-progress", { live: running.value && !progressKnown.value }])
      }, [
        _createElementVNode$5("i", {
          style: _normalizeStyle({ width: progressPct.value + '%' })
        }, null, 4)
      ], 2),
      _createElementVNode$5("span", _hoisted_6$5, _toDisplayString$7(running.value ? (progressKnown.value ? progressPct.value + '%' : '···') : '—'), 1)
    ]),
    _createElementVNode$5("div", _hoisted_7$5, [
      _createElementVNode$5("div", _hoisted_8$5, [
        _createElementVNode$5("div", _hoisted_9$5, [
          _createElementVNode$5("div", _hoisted_10$5, [
            _cache[7] || (_cache[7] = _createElementVNode$5("span", null, "已订阅", -1)),
            _createElementVNode$5("b", null, _toDisplayString$7(counts.value.subscribed), 1)
          ]),
          _createElementVNode$5("div", _hoisted_11$5, [
            _cache[8] || (_cache[8] = _createElementVNode$5("span", null, "正在洗", -1)),
            _createElementVNode$5("b", null, _toDisplayString$7(counts.value.washing), 1)
          ]),
          _createElementVNode$5("div", _hoisted_12$4, [
            _cache[9] || (_cache[9] = _createElementVNode$5("span", null, "等待订阅", -1)),
            _createElementVNode$5("b", null, _toDisplayString$7(counts.value.confirm), 1)
          ]),
          _createElementVNode$5("div", _hoisted_13$4, [
            _cache[10] || (_cache[10] = _createElementVNode$5("span", null, "已入库", -1)),
            _createElementVNode$5("b", null, _toDisplayString$7(counts.value.total), 1)
          ])
        ]),
        _createElementVNode$5("div", _hoisted_14$3, [
          _createElementVNode$5("div", _hoisted_15$3, [
            _cache[11] || (_cache[11] = _createElementVNode$5("b", null, "需洗", -1)),
            _createElementVNode$5("span", null, _toDisplayString$7(counts.value.need) + " 个条目", 1)
          ]),
          (loading.value)
            ? (_openBlock$7(), _createElementBlock$7("div", _hoisted_16$3, "加载中…"))
            : (!need.value.length)
              ? (_openBlock$7(), _createElementBlock$7("div", _hoisted_17$3, "当前没有需洗条目"))
              : (_openBlock$7(), _createElementBlock$7("div", {
                  key: 2,
                  ref_key: "posters",
                  ref: posters,
                  class: "need-grid"
                }, [
                  (_openBlock$7(true), _createElementBlock$7(_Fragment$5, null, _renderList$5(need.value, (it) => {
                    return (_openBlock$7(), _createElementBlock$7("div", {
                      key: it.item_id,
                      class: "poster-card"
                    }, [
                      _createElementVNode$5("div", _hoisted_18$2, [
                        (posterOf(it))
                          ? (_openBlock$7(), _createElementBlock$7("img", {
                              key: 0,
                              src: posterOf(it),
                              alt: "",
                              loading: "lazy",
                              onError: $event => (fillPoster(it))
                            }, null, 40, _hoisted_19$1))
                          : (_openBlock$7(), _createElementBlock$7("span", _hoisted_20$1, _toDisplayString$7((it.title || '?')[0]), 1)),
                        _cache[12] || (_cache[12] = _createElementVNode$5("em", null, "需洗", -1)),
                        _createElementVNode$5("i", _hoisted_21$1, _toDisplayString$7(it.title), 1)
                      ]),
                      _createElementVNode$5("div", _hoisted_22$1, _toDisplayString$7(metaOf(it)), 1)
                    ]))
                  }), 128))
                ], 512))
        ])
      ]),
      _createElementVNode$5("div", _hoisted_23$1, [
        _cache[23] || (_cache[23] = _createElementVNode$5("div", { class: "side-title" }, "任务状态", -1)),
        _createElementVNode$5("div", _hoisted_24$1, [
          _cache[13] || (_cache[13] = _createElementVNode$5("i", { class: "ttdot teal" }, null, -1)),
          _cache[14] || (_cache[14] = _createElementVNode$5("b", null, "定时全量", -1)),
          _createElementVNode$5("span", null, _toDisplayString$7(intervalText.value) + " · " + _toDisplayString$7(running.value && status.value?.kind === 'full' ? '运行中' : '等待'), 1)
        ]),
        _createElementVNode$5("div", _hoisted_25$1, [
          _cache[15] || (_cache[15] = _createElementVNode$5("i", { class: "ttdot purple" }, null, -1)),
          _cache[16] || (_cache[16] = _createElementVNode$5("b", null, "增量扫描", -1)),
          _createElementVNode$5("span", null, _toDisplayString$7(running.value && status.value?.kind === 'incremental' ? '运行中' : '等待'), 1)
        ]),
        _createElementVNode$5("div", _hoisted_26$1, [
          _cache[17] || (_cache[17] = _createElementVNode$5("i", { class: "ttdot gold" }, null, -1)),
          _cache[18] || (_cache[18] = _createElementVNode$5("b", null, "探测续跑", -1)),
          _createElementVNode$5("span", null, _toDisplayString$7(running.value && phase.value === '探测技术参数' ? '进行中' : '空闲'), 1)
        ]),
        _cache[24] || (_cache[24] = _createElementVNode$5("div", { class: "panel-sep" }, null, -1)),
        _cache[25] || (_cache[25] = _createElementVNode$5("div", { class: "side-title" }, "Emby 状态", -1)),
        _createElementVNode$5("div", {
          class: _normalizeClass$4(["live", { off: !embyOnline.value }])
        }, [
          _cache[19] || (_cache[19] = _createElementVNode$5("i", null, null, -1)),
          _createElementVNode$5("b", null, _toDisplayString$7(embyOnline.value ? '在线' : '离线'), 1)
        ], 2),
        _createElementVNode$5("div", _hoisted_27$1, [
          _cache[20] || (_cache[20] = _createElementVNode$5("span", null, "服务器", -1)),
          _createElementVNode$5("b", null, _toDisplayString$7(servers.value.length) + " 台", 1)
        ]),
        _createElementVNode$5("div", _hoisted_28$1, [
          _cache[21] || (_cache[21] = _createElementVNode$5("span", null, "媒体库", -1)),
          _createElementVNode$5("b", null, _toDisplayString$7(libCount.value) + " 个", 1)
        ]),
        _createElementVNode$5("div", _hoisted_29$1, [
          _cache[22] || (_cache[22] = _createElementVNode$5("span", null, "上次扫描", -1)),
          _createElementVNode$5("b", null, _toDisplayString$7(lastScanText.value), 1)
        ]),
        (libNames.value.length)
          ? (_openBlock$7(), _createElementBlock$7("div", _hoisted_30$1, [
              (_openBlock$7(true), _createElementBlock$7(_Fragment$5, null, _renderList$5(libNames.value, (n) => {
                return (_openBlock$7(), _createElementBlock$7("span", { key: n }, _toDisplayString$7(n), 1))
              }), 128))
            ]))
          : _createCommentVNode$7("", true)
      ])
    ])
  ]))
}
}

};
const Dashboard = /*#__PURE__*/_export_sfc(_sfc_main$7, [['__scopeId',"data-v-53926909"]]);

const dts = "data:image/png;base64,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";

const dtshd = "data:image/png;base64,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";

const dtsx = "data:image/png;base64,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";

const aac = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADoAAAAcCAYAAAAwTqwDAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAACxIAAAsSAdLdfvwAAAUnSURBVFhHvdh5bFRVFMfxZ6kiLaJENLEKFhBDWKuQNCxBQZZGTEUgiJAoEBE1SBEUgiiL/gFBTQyiEmQTFEShAQsVlEKlKRSQRUFQiQipQKG0gI1sFq7fg+/U0+sUJiQzN/l03r2/c++b25l5swTOuRp91DMlDVlYhEL8iiMowVH8hh3IxWyMRU+kIhGyRsS14+1/A7MzGiZiCIpwCe46nMdezIes1cw/T7xV68zpndoGBXBXcQo/YB2WYgGWIBdbcRgXYOdcgmRvIR2J9rzxUHUwN/O+biiDi6ACn+AxpCABMieSJKTiEYxHNo7ArrcHk9HS3plYuvJnft/mLVEOF8EyNIfUXa9kdMIkbIVdP9u/U7EQLBzQ+iZshotgohRxey310QpdkIEe6ID7cat/UsZaYAJ24W8/j4Vg0aAH+8BFMEuLOI4kBWOQh2OohL/GeUi2HYsxCu1wg1m7rR7HUvDZ0+kL4TzHcJsWcezLQgn8edE6iLnIRG17h2IlWDqs8y44zzxbRF8lYA78enUKG/ABXsNojMEUzMZaHICds9+eK1aCL0Z0K4HzPGOL6KupYe47gXFoCFt/hV0rXO9eDMAcbPfzWAhWjMwoh/N0skX0RXNcCHNrN5pB63wNkIaH8DDa4x67fjwEK1/OPAHnecAW0RcTTK5kbmNojdUPqyE1l2HnncMhrMFoe65YCXLG9d8H5+loi+iLbJOr0dBcNcAq+LU1+cueK1aC3NcHr4LzDLJF9MUmk4uTaADNRR3kw9ZdS4k9V6wE66YOHQ/nmWmL6Is8k4t8aKayYGuiEZ+Nrp/2fCtUwhn7caMWcSzmhZlaDs1EArbB1kQjPhuVP/nvZOXDeXpoEcdiuMnEt9BM1MEh2JpoxG+jBTPH9YXzrNUijkUqzoaZKEYyNE/ET7BrRCN+Gy36eEotFMIZl9ErzNUy2JresPki2DwakTYqL5uReCk89nP5eDodfcyYugsTsByTkYr/vo/uWDyjAyrhjH2oC8lFGi5C8zxoJnrAzo9GpI3KB30Zl7eelHDMGghpRagFHb87HJO2B5XYi2Z2cvDjl7Omw3k+hGTqXdh8IDRLwEbY/FoibfQFaBsKP18GaWVoDx1/A9Km4g68ivOYZicH+3Lm1cYmOM8wSC6SsRuaHUUjaN4WZ2HnX42/0WR8hcMoRiGqvtZBHrWD+B6n8TY0+zwc09+o5GmfjtZaUOXAN0sa4iCccQ7dIbloiVJoXoi60HwE7Pyr8TfaBhchX/rlEapAK2j+HOTLegZWYRduh2TyujyFJmG/SrWO+v277LY4DmeUoyMkF11RAc1zkATNp8POr4m/0VG4jK5IwxlMgmTyelwDecrWx3BcQm9ILhstR+OwX6Vaxyouyk1HKZxRhi6QXPTCGWi+BvWg+Xuw8yOxG70FBZCWh9X/HrrNkFw2/gfkIrUSWyBtGiRfDPnHtAj7SeiHrnqCiI7uzGuHQ3DGn3gckovOKIbmW9AUmk+Ene+zG20Hedr+gq+xAfLFvBSNMATSZIPrsRGS7YT8NvUspC1AB8hHWWlvVttYJCf2FDTBNjjPWEgummIzNDuOTGjeDyWw89VJc773IW0wboZcmLrLAG0+5CIlj5i8/cijVQ9yhZX2JKRer8jyFJaWgzurbaomZfu31sOnKAudRgVmIBlSk4SZKIVkcvsKrvwmxG0TrMBJ6DriZ3OuJ/AU5CmsYwmQR1LILx+PhmOayweEFyFXV+nLZjMxBf3BP8MF/wAeG0A7+d463gAAAABJRU5ErkJggg==";

const ac3 = "data:image/png;base64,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";

const eac3 = "data:image/png;base64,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";

const flac = "data:image/png;base64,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";

const truehd = "data:image/png;base64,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";

const atmos = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACkAAAAkCAYAAAAU/hMoAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAACxIAAAsSAdLdfvwAAAUeSURBVFhHzdh5iFVVHMDxaS8N90zatcVsIQizlRainRYqCKqxBQui+iPaiDYNKYiI+iMKicoWW61IoaLN1DJtnVKLNjOX3A21RVNv3+975yd3Zs7N+efl+8Fn5r5zzj33vHPPNtNSFEWXtIxtm4VF+B1rsBor8BsWVlgGy1l+FRbDOk7LPaNKNjGHim1QgdmYhKmYm9KqeM8nmIzpWA/Tz8s9o0o2MYeKl2CjD0BP9MEQjMY6dGzgaxiK/uiNQVgA887OPaNKNjGHim2kDzgjkzcq5YWJ6NmhTDfMT/kNa+TS9IBzM3l9MSPlr8RxmTK90PCerGxkyr8n5X+IHTL5TdHI1pT/bEV+UzRyeMpv6kaWX/eOmfwt20jSyhPHtfHYTJn/pZH/tQSNTHlhArbIElRezHvAxXwwfM1rUW6kxuNw9IO9OBAN70nXPx/gtvgBpmBOSquyHNPgOHV7bPi22AZfl2PTQ4aN9noefq3gYcIxall/e+iwjlNzz6iSTWw22cRmk01sNv44ApPxKX7Ez/gGY1Fe7w7AY1gC4x943xUwfyeMS2l7pbRwFKbhM8zBT3gPF2E7uEu9g8GIewbgXYzxg4PY8MaRuA2PmkCswIHwwDDbBOJxXI87MdcE4gJsC7+g4T3xMJ0FwzpugvfaIcYhuKZ+WTyCuMdro9UPJ9avixcRBXQvjBuxX/2y1kvlMsNhPAMb+QU2Yn+Uy/nngvE0Iu18E4jL4eevsRb2oD36N95G7XWfBOMNbI2oxNdo3I2D65edvsgpMF7BzthcI/0yvXFmup6O3WAZt1tjNBxWxjHo1MhtEBVfBcNXM6R+WbyKrRBl4jXa+O7YXCMfgrvNt1iHh+GYtIxDynHq/drUIf6oamT05F04qH5ZvIzI1+kwTO9KTz4Ph0VfOI7/hOM/yp2DDViDQ1Nau0a+hCisO2A4keJ1T0S5jK/N8F5nt430Ib7SXLnymOyF+fiulOZzbOD3cGzW0v1xMgwH7mW4FLdiGQy/hBWuxh8YgSPheHwLxu2wrpm1T0VxH27AzTg6MT6GY89edEwa5c5xOXTyzMOeKW1TT9rt9kA5FsHxGGPwYiyGsRx/1S+L1+Hr86A7A5Ee4Tj09Zvu2uqsXQ/DdXBvRCOHYiXsyT1SWq2RvqZBGJh4vQ96IG4Ou+AEXAgngK8nvoS/d0fc78Otrw+cHPGMfeGStivKq4mcPJaxFx27tfRygaaVTWyQbigvX12WTUyOh2OmNX2+Fm2YhPfxJa6Ek8AJEfuuS9ELcKz62TH/Fdx2nRAxzt0O3QQcf0642Hk6ySYmT8H4HI4Pt0Bn81I4A712MrkjGWPgfZfUPhXFQmwP73eR9oxwCwzH6/2w8e7lriauFh3bUJNNhDPLXcHecCYPg+lOgCdgj8ZO4RbmymAvOUk87bgKeJhwcsxCvA2XMnvUf8M8gDfhPR0nUDvZRHiEMjzNfITyruCu4Zoan5+EvephwAPIVNg7npBckD32XQ3LOvs9qrky+HdOrMWmua5Gne1kE/EcjAXpt70a39bxVm6k5057M05THuNc8D3mRU+6QVjWnvQ4d1363A8uY+PhbhVvp51OCXC8uOi6E4yChwDHoBPEfCv0LBjl3TmcTK5vTjTXV3vFRdsF3p6cAIdMHFrc5Q6D6637v3W6EXS5kVbkCbp/Kc3XaGO9ttempGs9CE9HPiD+m2YdP8Dedxv0S/0CJ531OBEdEu5Cq2CeK0XUWVK0/Asc8KG+rCLc2QAAAABJRU5ErkJggg==";

const opus = "data:image/png;base64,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";

const lpcm = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACoAAAAhCAYAAACvBDmYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAACxIAAAsSAdLdfvwAAAVJSURBVFhH7dh9aJVlGMfxRz1uCrWWS5lTM9+15TI7nvlumrozJIRICioqMikrI1AI/Ccs+kdNi0R6p1SoEMpApaPmdpZ6LGgds9DUc9zKmWmlTefLrKfvb1z3uB2bJk3sjw588L6u+7qv59rZznMeDMIwDOrPTnPyMR6zcC/GoQf8Gl8OBuEu3Gcmow86oLUzXTAa9+Me3KwZbA71mgnXp8Dt+YMOxBqcwhmj9ToUwdU5BXgRR3Ea7kwDduMh5MI/o3gZ/GvofBnG4Ae4XuqzGrnNgx5vmNoZSYRtqEIeVCvdsR6t1TrnsRQRuHMPorXaAzjSIieNWIAuwbE/7szBY6hHeBGL4OrfstylnMLD0LkIXkNrdRdTgd7B4V+n9MI2hKYRXyHl5eRTqL4cZy3nZPEZqrycU42uyEfSclKPNE54OfXdhTNe7huUBbWHJ8ewE6H5Gd1R4OVkC/Kw0stJNUqgXvIC/H25GxFUermtGI6klzuIUch4uTTKg/01k0ZjJ0JTi+l41cvJKgzDXi8ns6A+vgT2YDeqMBO5qIA7txGDkfRyGZTggJdLIx58v29CDCmEphYrvdhZhH445+VOYATUx1eAMRjq5QpRCXc2gWIkvVwWUWS8XBrxoHr3+BhSCE0tluCslzuJYkz0cvI7RkB9fCV4HcsxHzOQjwq4swmoZ9LLZRFFxsulEQ92fj02hhRCU4MVXrwd5VDtVDTA7YnOa8+3Cn7NEihf4eUSKEbSy2URRcbLpREPkjvGxJBCaA5hJubgAfSG6qQQO+Bq5Xm4fRmJE3D7J1GGCCotJwkUI+nlsogi4+XSiAebK0tjSCE0degF7bVmKVyt1GMxBmEGvoO//y3ykI9Ky0kCxUh6uSyiyHi5NOLBhk2jYkghNHXoB+21Zgj2wNU7+3CsRU5egc4VotJykkAxkl4uiygyXi6NeLBufTSGFEJTh/7QXlseQSPcmbZUoxt0phCVcHsJFCPp5bKIIuPl0ogHaz+5vRRfIjRHMADaa0sEC3EO7lxLO1AEd6YnquD2t2A4vvByPyKKGi+3C+XBB2tH9sU8LMNLeA4F0N7FRFCKl7EXx3AEmzEfhfDr8/AElmMpZqMIc6EeuvYC9IHOK1b+WQwN1nx4Wwd0Ro79K8pp75/IRV8MwWD0QCe0rFPPCHQd0drP6bp+zp+pY9NjHgZikK31/KeH2RstvhYl6G5xD9yKayxW3XB0tniI0boTboHrpTMjoB6Kb7D4OotVp2s3PYNCcw3QWoFsxCZbq3gf3rT4DhzHXIufRAPGWfwGDqGnxUmjdT6ycL10Rmddr8dxGtMtVp2u7X6wBDZorUA+h2uuop/wnsWTcQ7zLH4Kek2E4ndwFEUWbzdad4N+iHct1hm91EPx001RGJZBsa6pa7tBNZNmax50MypsraIauOZ6R/VTu+Z6R89jvMVv4xe4d3Sb0fp66MKul87orHq4Xn/BvaOq07XdoJpJs/0/6H9m0EZMsPiqDqrm71s8BWruPkxqrviqDLoFVbZW0X6ssFi3lIOYbfEz0Mt96q/0oFu1ViC6h35k6xz0R54X68bc1eJp0H3X/Y3q9nQlB/1YawUShW7OLr4UfeN0tPVK/IbeFuse2h6Dqv9ilKJ50H9DX5dz4N7Ryx30T+i3pFh1qr/JYp1vekMUtCf9efjfTJc76BrUwg3a7IKgnSyEPmB6J/S/cXXQ37H2Wg6qW55e7iv0UUxFxOJmFwTtyF1I3/UHsMpiPTfo5T836FlgksVtajXZznS/HWvrYdDQ7lfdB3qY0YfTP9NCGPwNKbZohEBNOs4AAAAASUVORK5CYII=";

const ass = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAAAkCAYAAAB2UT9CAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAN1SURBVGhD7ZrvS1NRGMf96yoqin4RRfSiFxVlpWWZRUFBVoIh/SDSJCkR1KisFMlepG5TY3MyLCudv+dsW2q6zTWdT3vuPWf3bjtD4t5zTi/OFz6g9z7fC/f5Xs9z7sWiXJ3e0g0KfpA2s8UyKOyHtDtbrEIFP0jbdbEKFPxRzf8PUAFIRgUgGRWAZFQAklEBSEYFIBkVgGSkBXBpvwvW1zaAyueKMOtyuX3KA86OIIRm45CIr2vXWIr8AV9fBOpufGF6KFa8vJAWwMvHY6T1ulKpDbhyqI9ZS2lNezaMzJjyfArBmW09tnp5Ii2A2fEouW1Db59NMGuRypPuTRtI9ebpuG1e3kgJ4G7xILldgMGeMKwlU9rPkeAqFG9lez40T2s1qOBUDO6X+6BsjxNKdzmgutQLAVOgi+GEbV7eSAmg9/0cuV2AmrIh8DrC5DfQmsPy4NpN9a4h/y+lyhQqquKgsZxZ8fJGeAAlO3shvrKm3Sg+bfjE16YHIJWnO8T0NdX8IBWgDdD2F5NQecJd8C/GjBUvb4QH0HBnhLQCoKtlRjt2dnsPxJb1UHBnUn7Alec7t6MXAhP5cwPDHB74Ba+e+OHakYE8n1Uvb4QH8N27SG4ftOFIj5uXJWyI2UO5nF4acLtaSDhoXZ1BuLDbYauXJ0IDuH50ILMbwWFoPldd4tVPpDU/nX0ul5vHPkNb/Th8dS/AamyduAyNeBYKLi9WvDwQGkBH4xS5zc117/wQ8xq5YLPwBau7LZC11XxYwR7mZqx47UJYAHizCz8T5BY3V3/XfMaL6zMVzoiyvc6sa1OGTLspDBuPWfGKQFgA+FT9i5KJlLZXp/6VpSQ5k54RtewZMepbIhUAH1v1AY9Y8fJGWAC4vaTqaJxk1iDhuTipAmh+MJo5jssEFT7Jr+v8cPVwv7atxXXd0W4McdTzqm+2eHkjJICL+5yZt10U7sFZdUhnkzEnZsZWMsexYayhyRK+X2Bz7fDyRkgALY+MD2+hQJxZQ7l13E0qdeFnC3oO35LjUf19oZBwucHBar6mVS9PhASATzJVV/M0s8bM3GSMVIO2PJjP4dOM15j1R2GVfFJeXkyCf/i39pmh0JBFrHh5IWwGKNioACSjApCMCkAy6v9DJaI1n4pVoOAHaXu2WIUK+yHtZotlUNgHaTNRUdFfweCpAz4hQrcAAAAASUVORK5CYII=";

const pgs = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAAAkCAYAAAB2UT9CAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAP2SURBVGhD7ZrZTxNRFMb5Z9ziEqPGROP2oi9qjL7oizEGFRBFIeCDuIBLwIASEWNATVxQEVRQoxgXFHAlEhAQJagooiC0dKUbbY/3TO91ZtoLBdPptMn9kt9DZ+6ZSc4395x7b5oQrCmJQyDQDppmvngBgshD060Wb6BAO2jaA+INEGiPSH4MIAzQGWGAzggDdEYYoDPCAJ0RBuiMMEBnombAoas24MnnB3B5/DBo9kFjhwe2njJz4xkzdgxB1kUr1H1wQ9+QF5xuP7hH/dA/7IP6NjdkX7bBzCQDNxZZl2uCygYn9Ax4YcTlB88owB+TD561uiH1rIUboyW6G8BT7jUb9xmrsoeh/TvJWBh96/fCyv3DIfHHbtglw8fTgyYXTN+ujtOSmDQAv8plWUZV/HLy22QLkz2Ffgx6YXaKPBPW5pjAP8Hwglt21bu1RBcDWr+O/ruOX9viDCMU3rbTuwHhbzZm6rYhaCExTPgVX3rigNWHTTAr2QAL0gyQWGSBth717Dh4RZ5JpQ8d9CpA9y8vbDlphnm7DDBnpwE25pmh66ccO0DKGYvTGt0NUNLQ4aYjQKrT7HpSsYVeDSijzKqKY6AZ7cQELCN7S60wN1WeAfg8pqLqEVUcsuGoid4NCD+K4DFaELMGVDXKBtS8cdGrAO8+e1QxE+UAac5M2HyL747AGjKDcHbxxkcL3Q3AVc3STKP0VSpr9IkquQR9+e2lV9XXJwOujLr65OcwWUb88IKsnvJu2mHFvuh89Upisgk7yNISTWGxZpIkpnRSWpTPXbjHSO+EKnimLUo3wtMWeZYFC3sLzjxl6dKamDPA6wPIPK9OMq7TmXAPoLw3GQMYuJwtJCsd3HfYHKFLo5cfPVErTbobgGXHQWpyL1k23nvrgvVHTCGxytUN1m7lvf8xQMk0kmjcnJXXOVUlMNyGMFLEVBMeC0wOU2fv+LHHK+TlLHsP1namUdIG5u/ml5jHzXJ5KrkfulLSgrgwYFO+mUYGlFPO3ykjyv2E8j1Gq1zG8iv5jbypy0NHAFx45OCOiTRxYQDW49edcnKwVFx/7pR2t7i6wQ3V5gIz3HnlknoIk/I9ylmEO21cTWGjx70D9oSKevk+KrjXaEVcGIDg0cSwTZHdCeh0jVxGMNm8hssT7oTRGOX7tSJuDEDwPAhjwwkP41JKQk828fjBGsYELFXYlINjtSKuDEDw7CjtnBVq37ugz+CTygmuovB4uZqUoOQzlnFPM5eQmVBW64BPpJnbnX6pKRtI0pu7PdJmcKwGrRVRM0DARxigM8IAnREG6Iz4f6iOSMln4g0QaAdNu1q8gYLIQ9PNFy9AEDlomqkSEv4C9HnJSTaTop8AAAAASUVORK5CYII=";

const srt = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAAAkCAYAAAB2UT9CAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAANfSURBVGhD7ZrZS1RxFMf9D9qoiBbooQ16qp6KHnrqsaKXiOixCCpbndwtR1wKNCEDzUqlbLNyT9RW1Aoqa1IrzCiXCQ0d19FxOd0z99zx/sbjbQTHG9zfFz4v8/uegXu+d+75/S4T4q95YcdBEjyozby4AsnsQ+0WxRklwYParoozSIKPbP5/gAzAZGQAJiMDMBkZgMnIAExGBmAyMgCTMSWA7WkpkPOmFpq7OmFgZBhGxsbA2euC8kYHHMjNZmuOPciH6TQxMQFujwdae7qV7/gMe7OvCrWpzyrJGZjGxseF+mAy5wHYigpgXGmYkQrq38PCcyeEOqMAOIUXP/TVygCIbanJ3rs1EMWWFQm1Mw0Af1Xr4qO8tTIAQt+Ipt9O2JV1BVbG2GBZ1BnYmZEGDc52WgXocLmEWn0AH9p+CWsLbKGwIiYMDt/Ng1GleZqO3Lsl+PS0/OkiF8DBvOusZy6Y0wDwua/JXlE6ZX1H+iVaVbWW7mDEKAA9jc4OcgFElxayHsSSAYQW3KFLBu/wTawsh62pSTBfuYM5vx6jABYp82J1XDgcvX9bmC/7c7IEnx5LBrAk4pRwh2pyDQ1BRVMDRJY8go2JcWztTGcANnhx+En2uxBLBoCsuRAJZQ0OuvSpwjs4720dLI8+K9TNJAAMeXOKXaj3x7IBaGy5aIc4ZadT/bUJ+txuasWknn77IjyaAgngXetP2K0Mdv8tLIflA9CDuxg8nGXWvhS2qXuuZfg8/jMAa/DXlKTMEb0uP68Svns6LBcAPts1eZQ9+qpYG+srdnwkF0By1RPf50ZDOKv2Fa2owsOefp3Dkr+AroF+umSAqJLHrKempZkcAOkvqn2fGwWA86Ld1UOrAO5RD2xKiRc8/lgyAHzEaMKTKu7TNyTEwNKI096ZcON1Da2qwoOVVmsUAILvkPSqUmaLv0ePJQPAZnMDlxOehDEYrfZfASCFn+rJoWrfzUzWh1h2COPrh173EF06L3xU4VDW1wUSAA7l7sFBcqlnATx7cF7LBoCsT4iGNGW34uhog/7hYe9Q7uzvg7of372vKLgBHUgAyKH8XHKpOl9ezPosHYBkEhmAycgATEYGYDLy/6Em4m2+Js4gCR7UdlGcUTL7ULt5cQWS2YPaTAoJ+Qs1XKE+cqzO1QAAAABJRU5ErkJggg==";

const codH264 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADkAAAAdCAYAAAAQJcSlAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAACxIAAAsSAdLdfvwAAAViSURBVFhH3dhPaB1VFMfx2IZStK1RH2gX1aISKyoG/AdGMCK8havQiFFs8XWhO7G60IWL1GShoiUp1i5UCCEKLSLBmKKIbRX/VFMwQo1WooY0Y1trm2nSVFutXr+/m3vCzeRNIiHFkgOfzMy9Z+69Z96b9+alwjk3aUPPeC8OYhi7sDi0Z21CgqHgEI6cBw5jAHvjurJFHoULlJxX5FZYnvyO8fOE1jMW15UtUq+OLbwfeUW2wfKkFuXy5kW8xpmQuwQjOB63Z5PmWmQR0/I4dxkuxuJy/THlYEU454JM339CbgEpzm2R5F+KzfgSh3AE3+BFVFlelH87Xkc/juEwtmVyYs34DJ/i3tDmkTt7kaXusQQu2B+1Z70Ey5MifB/5NbAYxvjEro8eVEa5G3BaHcQp9OEndFtOyDNPIo51mOwnt4AU+UU+8s6xBC4YxN24K+NO7IDlSRE6X+NU4wXchItwJb6ARXXIW4M/fItznVgRjXGJ7YdjaYDiB5yZ2HUPwvqVW0CK/CLXb08SuDkoQueXxdhboPgLV4e2Ft/i3Ajq8Qz0Ni9haeb8O6BX/Cvcg7NQTCmS3AJS5Bf5cMePCdwcFKHzp2HclRiC4gMsCu3v+Rbn/gzi0P18WchbjQSD0P1+DSzWIl5/ASnyi3zotf0JXPAPzpRxGmdheVKEzp+CMa/A51BoodVR3x7fOnHf1uJmbFNDiMexFPv8kXOPQrdCoz+aiKdxFWz9BaTIL7Lxld4ELhjADViTUY0OWJ4UofMnMd4t+BYKfaDo3LjfXskDUdvlsA+iVqya2J0xdsPWX0CK/CIf2PxJAhdogdae9TIsT4rwfeRX4jGcgOJ9XI/lUBHLQ96zUKioW0NbfL89gSq8gXZ0hK0+oS30VfIUbJ0FpMgv8v7nP0zggn7470m2WW2wPCnC95G/HnFoQjkJfZ28GvJ0r+o+U/wCfcL+5o8mvkZWRmPGboTFlHuS3AJS5BfZ0NyTwAX98EWyzWqD5UkRvo98feLpy//rQN+3eleY5ij3OuzAr1DoweFNXGs5IS+mIjWOHh7uC20euQWkyC9y7XPdCVzQD18k26w2WJ4U4fu2f3xgESpnsMhyzVu7v1/V+dF3t2mb7ZN4jTofF2KZxov7yC0gxTkpshbl8uZFvMaZkLsEI5ixyKOwhQ8gr8itiIs8hTGc/B/Z/H9jNK4rW2QvDmIYu5BX5CboVR8KdPU0yXwazXEiordm7Di0Hn23li9yoSrbuNCUbVxoyjYuNP4Pv6RL0AOzHdfoWNvQpj7RY5V+FcRtop9HatNjWFNo64K151F+fP4UzL8RmtPatB7l6zxrU7+dr7XpWDna+vX7xFCQ/o2h33U6bg3HWrByFBuhhUvcVgcrXA/ionE0sR7b1O/nKUNjKWyeKZhf/8rQOuxii8aMi1JoKyn0YK85NaaOq/yJpXdHB5HCX7XsMRSzFamJ/aDw485CF0L5WvS0Ipm7FNbQFa1DVIQupPZ1nu3bK2h54tfiD9Z1/uzQjhQ10bGdpNBgGsiKUKjN3m6a0PJVtI6NnyeiMVSgnTMtR3OjCXVI3+4bsd+N9j8kzaELpAut9rLjSEXjlr01cFgdtn1BPbQQJSqybztF3Ba/klakJtZC1K99hdpFoa367eJ4zGtrakWT1gErRnRx7a1uFz3/lWxo2VkH9nmKb9nZpX2U4nb9IcoVOdM9aW9Hu39iOseKnVYk87ajD02B1mUXSzSvwm4d0Ro03/R7kkegEtSh/Xrsgb8CYd8+0eKbX9RmrBCdpwWoTQvwH2Sz0NxTLgRzdmHyomo9YS12MbXVHNnx1W6vqLas2VX8CzTggiSuIeWdAAAAAElFTkSuQmCC";

const codHevc = "data:image/png;base64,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";

const codAv1 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAWCAYAAACL6W/rAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAVpSURBVFhHpdd9TBNnHAfw693RFtpCOVpaeu2juABOxM4FIQYXWZBlcdnE7A2xc2bICjODqXEaGRgZJBjjBrgNwyASF6cuOjPjyxIkGh2+TKKY+LKpDVnUwHTaxYgJAn32cPmVPMBd75hf8vuD+z7P5T6X9Hpl1HLqatLVaxjh38gcJtNOxp7Kp0KtmKQbr95AeAVZ/RmZGuy6ufkmVKpx1l28iL7FGH1JZi3GzrcuXYJKMSsdZ89uRxjvItPg7OmBw/KZl6XP6iOXNRH25lbrVliimLjq1GoahvA3WD93+lyoFcMnTpuG9hIQBYudvX491LJJN/v9lQSkGbajWWiWg9X0i/0sz/CwTDZ8iillIsxaX1gPtWJi3163bjwsFOJMHg/Uk4JiCgtL0dCQZpjRqDP+HXQH5WBfk5m5NGYpLFWMs/uNbhrm6m3ohUoxjoZz52iY4/3Tp6EaF461WmcJO3cWEsgnZDTDit41FQ2SywnD6g7aDtKwZUftR2GpYixrZ62lYQjvwfqstCyoJ4WziyI6HgrRMLO3rAxqKSxns1ljN2x4Sezvf40gpgzr+CWxg4a5ZvAzdt0V74ZhXwyjYbObc8Ny2XBijIhGKkZoWPz2ku1QT4qlsKIC/UpAYdiWoSE22maDWkqC2N7+Arn4eWTCsGJ3MKgJhlw8GvkXjYRhP3U7u0eP+3fE7wjDqshkVsVVSRsixHHqnVM0TLzzwx1Gp9NBPS6OljNnaJj9g2PHoBrLRNgr9sOHU0xFRZpg1RVx1fgxwmHYx5tiN40en73QsJCGreh19TI68hchZn+Gn4YhfBwbcrw5UI+Fszud6PzICA0zeX0+qMcShr3sfvwYWcrLGXKXkqMLClRh5F7qAmdcARqWnBaVJnUswzaRJ2IYtpqMM9+YL21UCCsYBc+zzc9oWHzTuiaox2LxrV6NficggHkanj5lDRYL1GOxOrZtS7DW1/Os3Q6HGE2w3ExjLv6LtAAb/YKGSsqH5CuAhi3Yb9sPlWLsR3xHaJjYd6yPYVkWaimJe06epGG24v2q5w1HE2x3bcJuGvZ5TVwNVFJm5RnzaFjhoGdQb2PHfcAnxrR8znIahvAFbMzNzoWaYW12O/pzeJiGRXsLCqBWjSrMEsNaBs55BmhYulfvhVoKyzFc7QP3gzCsiMz0NZY1UMtGZ9abPQNfDdAwoXlLM9SMeaXfj24TEMDcbcGgjjcYoFaNKmzVYvMqfJk0APsj4ApANS7vtQgtNGzBtaRrUCnGtu+jfTTMff/8fYbnpbeXxEMdHTRM8Le1SZs0RhXW1eToomHhh4fcmwcNe52Meb5hPpxGNtFL5iyhYQjfxMb83HxWEAR0f2iIhhkzFi2CbZoSEZbmikrDneTo/4QltwkR77JOz+ndwe+DNExobWg1FxcXo0cEBDBxbx95sHAcbNOUiLB6n7X+eWCZTzxPWAs76fFMR2gtaaVh7ke3HyWe6DhBw+LLGhthueYowjiW4e61iPeeB5ZFJq7EXCKdUCHGvPQ8GobwP2RCmIbpZ2Znw3LNUYQtzohejA+QIxRsrlev+tvJd8t1i4Z5LjgvQCUfVseKfT/2KcFchwKyDyu1KMIOlNoO0LDrnUnXpUIlo++KNCyFTFSGIQNq2cQ3ljYqwaxltbWwbEqRhSXEsAmD33kGaVjlp7GVsCdiLIhHRSEUomHxjY6InxF9dlq2EixqRno6LJtSZGHlOZZy3EL+o2DJHj4Z9qgmrzOxk4a5H6Y+1BnYiF+ursDPgYmwpCNXrkA95cjCLpc7L9OwrnZHF6zXlOk+k4+GIfwijllmXwa1bKx1ZXUTYbGlGzdCPeVMhvX0/Ae8P24SmzUMgwAAAABJRU5ErkJggg==";

const codVp9 = "data:image/png;base64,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";

const res4k = "data:image/png;base64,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";

const res1080 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC4AAAAiCAYAAAAge+tMAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAACxIAAAsSAdLdfvwAAAZdSURBVFhHzdZ7rM91HMfxczh+x/24RaEmhGKIaDGtuZQ/UC6LarrOlEomXbQ2XWmmqKWr2RKtwuJsEcLSVZqwkRqRkrvcwnHw6/n6en/W+/fpe3SsP/LeHjvn+/2+P9/P+/v9fD7fzy+vrCguLMw7WbVqNXRAZ3RyOqKGckJYfiHaI86/CrUsJx/NEOd4utYWF6Gy2vm+zhrWSS/8jv3YZ/7AerT0N7N8dboFPl//b0ZHy6mOYhxEyEmzCxvwEe5E7XIVb508gWyKFaiZUvhwnLYc73vUt5zm2Grny+sE9ADNzlq8dVAJs5F2o6nKCTex/AqY5nK8d1HR8vrgmJ0/V/NQN/T7j7AOGmCdNfBO4S7f2PLrYKXlxEYpx/LGRteC49gLTZOjdi52Eg/6vnPCOuiKA9bA24Nkvoaw/Cux23I8zeVrLSeDOXY+Ngv6EGid9MNSpOV9hiLrOjeskxEu2duEHmgHfUFEX4AxKEWcvxGN7Z4NoYUd52gU7wkvw3K7QCMQ5+5AmyTRhzXSfJ1uiTEtFN1Qb947grR8LaqM3besUdSX6pqocE3VtIc8hOuSRB/WqC5WWeJ/NU73tPvei7SvzhokXx1Xg0ZHoxXn6gX1SBJ9WCNtMHqLcaNzVYL+dk9tPG/a+dhMFESFa76n1aAR65ok+rBGQ6EVHDc6V7+ild2zCF/Y+djoULTC8odBcz/O1QbX1FLPhBpYo8ku0VuLpzHOeQZfIy1/MarZPVtDu3Cco6HvGQq3XO2uH9v12EJUS5JDuEbLLCmWzNcQlq9P3FyX401UjuUNghZ2nPMzmoQ8yx2CtMWuERihnJywRi2hIY4baYPo6xtZfiPoN0Wcr0/jEOVY3nh3zVuCeqgCbWKDoU9uWu5qXOJrSMI6GAAtqrjRNrTwjSy/G7TJxPk70dZyVNQCOx/bjkVGX7LDSMvTCAzV/XwNyYF18qxL9pYj7afsQy7H+wrhp+yl0JRIyysPjd4kJD9xc8I6ONubmaKc0NDyK2KGy/HeQL7l6edxWRvUv9HnbwKKQt85YR3ozei3c9xYT3ybb2j59aHNI87XJjNMOZannwNxztloPemnr36/9Eah7zsn5hcU5JUWFDQszWRGlhYWPhoZxfmLlRNiHv+XZDK1uTYiypXR5DdRvjrk/+6ceyzKSZfJPEAdfUry85vvz8urVGz9lRnZbFYqoQg1U9RC7RTlydf/aTllqQHdN7SvjnxYtS50EoPxLb4x+v87rHTnRMeroGv6m3Zd18J1fy2+7vtLo9ylmIArkNTqi9YTvQUfO1CMXcnR33EK6zEPa3ESPg5gOebjRyjfx0Esw0Ls1olyhvrshpzC60JvJ8Rh3AcN26c64WIWLkE9NIJ/4D3QyOlaQzTFhwixF7dA/Ul3bEZ5Ywlq+8I7QJ0q1kCdF6IqlBxCb6gjumAF1HFrbIdCb1FzcjxWox164U8oZkL3fAEzoBfzFEIcwT4cgx5oG/yIHsKZ3+P8I3cgDOkYXI3+qAZfuOacFs7jyVE2+zyUo6mh0MNcgCn4CZ1wM0qgGIk6WAe9fc3b3lChipfQFcOga5fhVYTiSzEwFC1qEEJzaSdeRBX4whejMvRGFa+hIuYmR9nscYyAvg6NcSFCe3Wuh9AU2gLNdT2YXpLWheIRqJ7bsQA3oD7CNM4pXEOrxRLHJMSFL4IK1ypXhMLnJEdnppne1ABMRktoNDVVNKKDoHURCu8MX7hGW/V8nhxls7ORwbTkKCpcHYU56iOt8C+heflkcnRmrvocTRFd15RRjEYDbEyOstnh0MLdAM3lNuiJo1CocI2WpqRCa0Yv6vXkKCp8IMIc9JFW+G9oBS24H9APzaA3qNCbUUdToZcRrv8ChQrQPd+GpoI2J02PEGGqPIf9eBhaQ5qiipzCw3yNQ0OtG2sDCHEaL0NvTXNYC01vPSxsFdsHWqCaJsqbiHBdD3499CnU3G0PLdQQKlw7uL5cov7vhj7PCq2hvipaT6N5mxb6HGmowmcyhBrrYV7BJwjDHEIb1vvQA2rtKN+HHu4d6PuvDcqHpopehjav6fgAevMhVFMLFd4cW3XmPAlNDf0+0R4Qh17AWFRQ4bdCw3ACmuf/J83f93A/Ntmx6gqbkUZDm1ey+VyOm6BFdD64EapHf8OxNijNDH122TLz8v4CYkd5AY7sx+YAAAAASUVORK5CYII=";

const res720 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC4AAAAiCAYAAAAge+tMAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAACxIAAAsSAdLdfvwAAAX6SURBVFhHxdZ5iFZVGMfxd3TmHXXUcRyb0KzcUlvQ1LTFLMkEA5fSSlukVapJTQax7B+xSCmigtL2aCcoSSUVNQ2tLLPUBENIzTRzH9fScUan7+/6HDjv8bxvMwb5wId5597n3PPce5Z7U9libmFhqqZJkyL0RB/09vRCM+W4sPxCXI4w/wq0sJw8dESY49O5bmiNRmrn95UzrJOB+BOV2Gf2Yz26+BezfHX6G/x8/d6EXpbTFHNxEC4nZhd+wee4FyV1Kt46eRK1EcvRPFL4QzhpOb41KLOcTthix+vqOHQDHXMWbx0U4FPELjRDOe4ilt8Ab3k5vg/Q0PIG46gdr6/ZKHX9nhbWwblYZw18J3Cf39jyW2Kl5YQmKMfyJgfnnGPYC02Tv+1YqAbj/L4zwjroiwPWwLcHyXx1Yfk9sNtyfJrL11lOGp/Z8dBH0EagdTIUSxDLW4Zi6zozrJNyL9m3EQPQHdpBRDvARFQjzN+AtnbNNtDCDnM0ig+4h2G510AjEObuwGVJoh/WSPP1HUsMaaHognryviOI5WtRpe262UZRO9XVQeGaqrGbPIT+SaIf1qgUqyzxv5qia9p1H0Zs11mLZNfxatDoaLTCXD2gAUmiH9ZILxg9xbBRfVXhFrumXjyv2/HQh8gPCtd8j9WgEeubJPphjUZDKzhsVF/b0NWuWYxv7HiowhWtsPwx0NwPc/WC62Cpp0INrNGLXqLvZ0zFFM9T+A6x/EUosmteCr2FwxwN/Y2ucMvV23WenQ8tQFGS7MJrtNSSQsl8dWH52uJmeTm+55RjebdCCzvM2Yx2Ls9yRyG22DUC5crJCGvUBRrisJFeEEP8RpZ/HvRNEeZraxylHMub5p3zLUYrNIZeYiOhLTeWuxoX+DUkYR0MhxZV2GgrOvuNLL8f9JIJ83eim+WoqPl2PLQdC412ssOI5WkERut6fg3JP9bJ016y7yvEPmUf83J8K+A+ZdtDUyKWVxcaveeRfOJmhHWQ68m8pBzX0PIb4n0vx/ca8ixPn8fZXlD/RtvfdBS7vjPCOtCT0bdz2Fh3fJff0PLLoJdHmK+XzBjlWJ4+B8KcXLSe9Omr75dBKPT7zog5+fmp6vz8NtXp9PjqwsJJgQkcP185LmbzuyqdLuFceZArFeS3U7465PcNHHs8yIlLp8dSx+CqvLxOlalUwVzrL2vU1tZKAYrRPKIFSiLqkq/fsZxsmkHXde2bIg9WrRc6iJH4Ad979P+qiJXwc340YfvwvN+uLpS/BNNxCZJa/aJ1R28gjG0Ii1+Lo3CxC4vwBbbgJPz4Azq3HH/pwBnGevRDRuGlUFFhTIUbNuVo2C/Gr1D8hKtwDlpBT+VLuFiD3lBbeRRHcKaxGCV+4T2xB2HoZt7Ge5gCFf4g3JOrQBlmQU+1NYajCnryKlTnZ2MSNH8XQqHzlTiIw9iA3cgVh3Dqe5wfcg9OIFscxyPojs06QKjj1dAcVKE7oCc+EJpKB9AH10I3+jW00J6BQkXcjWG4A+1xJZYiW1RjhCtaXkCu0PBrOryS/Hd66Ma0gBrBXUtzW8UMgs5r2mjKjYNiPzTNGmMaPoHyNY81ErHIKFxPIddd1uB+dMbvOhDEMTwLTYPbsBcKLewLERY+FgoVrhHpAddmPJSjkYxFRuEa3u3IFtopOkDFh9NJF3JFj8ZOuNgHFXU9NHW+hfK04BWucE0PTSvFE9BmoJ0sFhmFj4DmaLZYgCZ4NfkvM+ZAHWk03sV8rIA60EjpZtpCRWsq6Tpqo3BTRQteC3sr+qMrNM1ikVG45leueBO6uPZqPzRFbkdD6Em6t9xN0MJTLMNF0G6j83rJqWCFK7yl/dXI6/fLCN8FLtTnEBVdBLc9ZYuN0FN389CFRkk7hZ7WPKPf7okrVMA6zMTH8Lc7N1W06+gGZ0A7lIrLFpvQWYV3gubw2QgVrpeTdhE3QrlCNzQZDVT4ndDmr1WvJ/h/UX9akFqo2tdVeKwGHdPC1pOeCK2R5OWj1/fNGHqWDDOxc6Jz2k41M7SWeGWmUv8A2+WYNNdCNvEAAAAASUVORK5CYII=";

const res480 = "data:image/png;base64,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";

const hdr10 = "data:image/png;base64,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";

const dv = "data:image/png;base64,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";

const hlg = "data:image/png;base64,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";

const sdr = "data:image/png;base64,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";

const fmtMkv = "data:image/png;base64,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";

const fmtMp4 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADsAAAAWCAYAAAB+F+RbAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAR6SURBVFhH3dd/TBNnGAfw3rWlP+i1tJZrodcjWaUWA1vNwohsyTZLHDHODpGx7R+XhRFdSVqajrmJfywDISaAMSFmJupmMnFgJM4tVcPcgkMzf2TGsEQ3zNyytQbHsHVaJ9Lbc837dlcohoNCMr7JN6T3Pr28n/Z6pZKbbfk3uaMsx30N/QH6KzTKcicH6AHJY1I9ZBp6g2O5Sugz0EIoyxVx+SNPj6CRZMxX3r/Ccp/BehD6PfQn6J/QOMeOxePs9YkJ67d371oOh0Lm1osX9TV79shzHQ70dFHZqG1qGgTCMDQErVJv2oSWJDNiIzFrTKEklGgsJfJsInvrQ+vDjGD/4jh2BHoBehLaA+2GfjgxQTk9HnSKWcUsX7GizxqLicb+A1t5bo1yDRpLia1SWemB9QXFfgT1c5y6oLoaneaxISQkud107txx2P6csNtaclrQWEoqduXsWiyspTYcJkiFAp1qxrygDQQOwtZFYSd/YScx9svzpvNoLCV1l8yXMPalR+wjsdiclsb/XkSpVEooVSpZXkEB9bLHwxyIRIRY9k2OU5ndbjSdNgaZ3d5uvX9fNPbyV+bLGPs7QDRaUotGE1HqSF3zJDuJseUAnxd2SpTFLtdUbE7Rzp1oeVr4y3ezaWioA7YvGtu5Q9+JsWHo8+tV69FoIsVulXsHHMdYR4e+I5NYPpb2W7eEWINz/360NC1PUX7/dtg6xh5mxsdnjXWvVbmF2Pe69F1oNJGq3frdQiy9QbUh49i2cDgF+2R3N1pKCSUrLKyHyxdj/XQw+K7xyJFZYx02uSP8syWMsf1X866i0USa4DHGVoUsoWyH3JFJrMq5bt3Uy1hnb25Gy8nwl6/LdPbsO7BtHtvKRCIGqdUqGtv7qbEXY4fjbFxPS2l+ljKSxk54jLHP9hh75o0lSZJQazQy1m6nNjY2Mgei0alYhaG8HE0nU0D5fK/BljG2TFNXxx8XjfXUUx6M/RHqqlXX8rOlNeqaLniMsYVbNFvmghXz1ZP3yvAwvI8EOlUiCtny5S7rvXsY+zp96hRaEo8tXikvFmKb9hn28bOb9xr2CrHaInnRQmKt3gcPsnLLytBpUAjCYRocXAvb5bFvM9GoVsayaFE8Fl5H4o/bzG2M/XwkPwFov5Z3DWPfGmVG+WMLhWW2jY4q2YoKdIpkdJTXWwpbxdiVmvp6tJSIaCx/vPeY8RjGfgd1rFas/gT+Ymxln7GPn8sIFn4IMN9EIvkHb9ygPzh9mnL5/aRSp0NPT0aWZbM9AZcvxr5ID0z7sTInbIOX8gqxrWfoM0JsSQPVwM/N+wYlItQyr9cG2xS+s/gGNdM/FTEox/4N/Y2bEetclbVKiP0CKsQuK5GX8HOLi/X5FgRLkhLy+jgzng4bGGPG4IsucYdcElg+h07knkiHfbU/tx+NLB3s1oA2kA5b5qN8aGRRsbPJnG5QfJylWaXpsGb4PKORpYOVSiXSC1EmKsS23WHuEPB5RiNLB8vn4yAdFGLr4HOMlhL5/2Alkn8BauV7e4Gq9gEAAAAASUVORK5CYII=";

const fmtIso = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADEAAAAWCAYAAABpNXSSAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAW2SURBVFhHpZh7TFNXHMd7H21v4ba9fdDHvb0XKAUkmm2ILNE6NSUIEvAxMQ5dxAmYAItThxAfLMiYW6ImDOYmRpxTYfGBhj98xRB0JCYq+I9hBqMQQR4JQnwgDyG9O+0O7HJr20v2SX4h6fecX84n9DxS2cgAOzLBc3w/qHZQGblkrswP1GLlYu4IdYRrs7QxfdF97Psl79mRtBGmJ7PHdHPdTW3pilI8whABh0sDxTAiOjVV56qutqx++JBZ2dvLLp2YsM0bHubojo4o4/nzDJmbK0e1WjjDFykShAE1LL1ovJgK8k9BRYPi+DhQTlAZoLaA2gmqnOcmqyapQxsPyVAEhdP9Qsx3uawH2tu573me2w1qK6jVoD4DNZ/nozieTwS1EtTntuHheE1JCSJDffsGk8BViGr9XfPdTSCTJMH/AqqO19fuqoUtPgiZnp/P1U1NccfAgiVIfAGqwPM37No1AtVoYJt/CSbh3KvZWwg+n6sEx1/nVauWrIJtZhGSlJnJXXe7uT/BYucosR/UdtONG7P+I8EkvulheoQScS3mFnKtai1G4zSiQBQoJacUCYYE/fGk42IJY8NPDbDNDJiJptk7IyPcDbBQgQT91ZMnZExeHh4SEYGgSiWK6XQq5fLlkYZTp5K5qSmhxFFQ6Zp9+2DLwBIqCqVKwWdCCdyIGmHsg7F+Q71Qgu680gmjGfQ/1tZy98HCBRLGrIYGBCcIOMQHA5GSsoEdHRVK/Gp79Spk+msVSEJjxaxiCfYwdRhRIko4ZE6gGq2WbR8bE0p4NnYggWkcZH6+UOJ3UOnqHTu8YSAJcL6gRUO2IfGesA8wA1RFWAVuJ+xwqCRUaWvWcE/B4gUSoYmbN8M4IIgMx7OZ3l6hxP6wxkZvGGxPpFbpqvxubLfTbW5xtpDbY7ajlJKCU/yiLSkrmyVR73ajhOikCYAL7A+hxDnby5feIJiECtwRW57Tzz8oITid2LGvxwxn159VJIYnwqk+GI6dPi2UoH9+9gxGkvhYvXOnUKIRlBxRKoNKeKBi8JiMDrojkITwiA1r/LYRs+qtcPoMxjOXLwslLD88eAAjScSGZmeLJQyY1SpJwgMGLr3IYk3xJy+YF1LuCaavrg9jzSyc7sX4x6VLsyQOtbbCSBJx5LZtYgkjRtOSJaZBMBkWkkKk6GusNUxvYq8/Cc8Ra2450QKnedFXnjgx6+tU1dUFI0nEa/bsEUsoEHCyzVVCjGKhdiFVEV9Bd23rEktw/D1esWjBIjhUpt1bXu6zsUP1ehgHJdlYXy+UqAPvKW/wfyVmQGQImbMwh3NXu4US6sLNhXCETJWcljZLAhyxpDMvD8YBwRCVKsc2NCSU+C7s6lVvGEii+JH1kfCycxzUHoSRX6yPSx8LJaiKXRUwkqGkWs3+PT4ulKDLOztRZfBjdr72wAHxZbdGvXu3NwwksfGk/qRQwjVoGyQcuAPGPuAOvYMdrxwXSmiKcopg7EVfUVMjlPA8O0xbb91CFWo1HOKDJSQrayM3OSmUOM6+fUuiOp13QCCJaBfhEj874vuZfl2Rpkgeq4hFSIxE5KgcjyQjyfyP8pmB4gGfPZGwIAG284Kzdjv717t3QgnPA5DJ6+5WzyssxEPsdgRRKLwPQCIpKcp44YL4FeuRWKctL4ctg++JLc2mZr83dpCnuPn2b7dhm1mEpmzaJJaYy1O80HznDgqeIbBdcAkqAo/IBs/xuUow3We6MZvJBtv4QKYXFHDnJifnKvGlqbk5BBWdaMEkPKjD8fCkJlOTVAlT074m3EH73TvTKOOWLbOUtLZKkci0vXmTqC0rQxG5HE7/DykS0+icSmd4ta6avWe5ZxuMGWQnlkywo2mjnh8KLPez7uuOph4lkmKT4HDJEFHJyboVlZWWjLY2JqW/3/tDQdzr1xz99Kkj7MoVliwoUKIGAxwuQib7B/5MsKC/iHqGAAAAAElFTkSuQmCC";

const fmtTs = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACUAAAAWCAYAAABHcFUAAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAMhSURBVEhLtZdvSBNhHMe3u9ttw7nd/ri53e42bU1FEHIusiWEQiZU+EJ6ESsCTRAhJYbgiwXWshcq4Z9IRUGQ9IUICUb5YiiMBBXf5AuRQtPpHCx7Jf5n1zN4ymvubHfqB76vfn/2gT177ia66U5xDzA08wbEC1IL8gDkNshVkMsgNJMD4gK5C/IIpB7kBUgXyHsmbbxpXJQA6ZXCQqKutTW9a36efBcKUR0HB5R3e5t8Egzqb01MqOxeLyazWmH7MRchhWi1Wt3AyAj9nWHoWZDPIMMgb0FegjwDeQxyD+TG4SFhaG4GUwgcP38psVwmN0x/maZ/gQ9MRqoIJJdh9Jr+frji/KWUjfWNNBNl+EpdohlGJS8rg2u4cR7RR2ypFLfZDUuckMGvQbaUoTcQkF8vL0fVJpMYw3FERhC4weHQFHZ3x0vZdKOjcA03fKUQQknQzE/QeyyFEDodLJ9A5xgaYkvlmZaXYYkbvlKoMc0YL0U8bWkRS6RS2HJ2eH99CIKYt75txZ8pcjgcJu77fJguMxN2CkfImVJ3vO7gPOhd0aihKhBQ5FVXIzhBwBF+CJFCtBqtafXHakIp1q+Peri7q80fHMRTnU44mhxCpGJgdrvdNLe0dJoU+0pIo8fGUNRohOOnI1QqhlgmlyurGxrIj+vrydxTVjIUwlGKguPcnEXqLwiKyhylpZqqnh6yeWPjtMszxxAIwCluzkUqDtyUn0+4fD5TxcpKvJQTRIkXFMDWxFyE1DFisYKurKSLolG2FJVaWwsbEsNXyrgwvsC+PFV1TU2wxInRsbjIlrIRPh8sJYavlKbvVR9byjwXiWCUzQbLJ8BSbDbKtbfHlrIqPR5YTgxfKVnxteL4xwz5aXNTWeHxSExZWWKpQiFGJRJMlZGhyK6pIUvD4ZNnyuGA6xIj5EzpJ8cmOW/0/7y6ZBumpuAaboRIYVbaSgbXgnylLOTaGo6azXANN0KkYmAWi0X/we9PVkpv9fslGPfZ+wehUn+QOlwutaezM719ZsbcG4lQ7fv71POdndgfh/Q7s7Pq3LY2GVFSAtshItFvJa+lmTpEPrAAAAAASUVORK5CYII=";

const ch20 = "data:image/png;base64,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";

const ch51 = "data:image/png;base64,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";

const ch71 = "data:image/png;base64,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";

const {openBlock:_openBlock$6,createElementBlock:_createElementBlock$6,createCommentVNode:_createCommentVNode$6,toDisplayString:_toDisplayString$6} = await importShared('vue');


const _hoisted_1$6 = ["src", "alt"];
const _hoisted_2$6 = {
  key: 1,
  class: "codec-text"
};

const {computed: computed$4} = await importShared('vue');


const _sfc_main$6 = {
  __name: 'CodecBadge',
  props: {
  codec: { type: String, default: '' },
  kind: { type: String, default: 'audio' },
  profile: { type: String, default: '' },
},
  setup(__props) {

const props = __props;

const src = computed$4(() => {
  const c = String(props.codec || '').toUpperCase().trim();
  const p = String(props.profile || '').toUpperCase().trim();
  if (!c) return ''
  if (props.kind === 'sub') {
    if (c.includes('PGS') || c.includes('HDMV')) return pgs
    if (c.includes('ASS') || c.includes('SSA')) return ass
    if (c.includes('SRT') || c.includes('SUBRIP') || c.includes('TEXT') || c.includes('TXT')) return srt
    return ''
  }
  if (props.kind === 'video') {
    if (c.includes('H264') || c.includes('AVC')) return codH264
    if (c.includes('HEVC') || c.includes('H265') || c.includes('H.265') || c.includes('VVC') || c.includes('H266')) return codHevc
    if (c.includes('AV1')) return codAv1
    if (c.includes('VP9')) return codVp9
    return ''
  }
  if (props.kind === 'res') {
    const res = { '2160P': res4k, '4K': res4k, UHD: res4k, '1080P': res1080, '720P': res720, '480P': res480 };
    return res[c] || (c.includes('2160') ? res4k : c.includes('1080') ? res1080 : c.includes('720') ? res720 : c.includes('480') ? res480 : '')
  }
  if (props.kind === 'hdr') {
    const h = { SDR: sdr, HDR10: hdr10, HDR: hdr10, HLG: hlg, DOLBYVISION: dv, DV: dv };
    return h[c] || (c.includes('DOLBY') || c.includes('DOVI') ? dv : c.includes('HDR') ? hdr10 : '')
  }
  if (props.kind === 'fmt') {
    const f = { MKV: fmtMkv, MP4: fmtMp4, ISO: fmtIso, TS: fmtTs, M2TS: fmtTs };
    return f[c] || ''
  }
  if (props.kind === 'ch') {
    if (/7[._]1|8\s*(ch|声道)?/.test(c)) return ch71
    if (/5[._]1|6\s*(ch|声道)?/.test(c)) return ch51
    if (/5[._]0/.test(c)) return ch51
    if (/2[._]0|^2$/.test(c)) return ch20
    return ''
  }
  // 音频：按 codec + profile 精确识别品牌
  if (c.includes('DTS') || p.includes('DTS')) {
    if (p.includes('X') || c.includes('DTSX') || c.includes('DTS-X')) return dtsx
    if (p.includes('MA') || p.includes('HD') || c.includes('HD')) return dtshd
    return dts
  }
  if (p.includes('ATMOS') || c.includes('ATMOS')) return atmos
  if (c.includes('TRUEHD')) return truehd
  if (c.includes('EAC3') || c.includes('EC3') || c.includes('DDP') || p.includes('DOLBY DIGITAL PLUS')) return eac3
  if (c.includes('AC3') || c.includes('AC-3')) return ac3
  if (c.includes('AAC')) return aac
  if (c.includes('FLAC')) return flac
  if (c.includes('OPUS') || c.includes('VORBIS')) return c.includes('OPUS') ? opus : ''
  if (c.includes('PCM')) return lpcm
  return ''
});

return (_ctx, _cache) => {
  return (src.value)
    ? (_openBlock$6(), _createElementBlock$6("img", {
        key: 0,
        src: src.value,
        class: "codec-badge",
        alt: __props.codec
      }, null, 8, _hoisted_1$6))
    : (_openBlock$6(), _createElementBlock$6("span", _hoisted_2$6, _toDisplayString$6((__props.codec || '—').toUpperCase()), 1))
}
}

};
const CodecBadge = /*#__PURE__*/_export_sfc(_sfc_main$6, [['__scopeId',"data-v-979ff4c3"]]);

const jp = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbCAMAAAA5zj1cAAAAOVBMVEW8AC3dfJPMPF7ILFHQTGvuvcjADzn////55urjkaXyzte9BTHqrbvDHEP++fr77/Hst8PmobHXZ4H4lhdsAAAAcUlEQVQ4y9XTuw6AIAyF4XKVclXf/2FNjDF0OMjgwj9/YWgLbZPRkjA4Zhc+YbB0Z8MYHp6efB7BmOgtRQyroQ6aCmEm0Q6hklBBqCXUEHoJPYRm9kUr4QkhS8gQttK70vBmHM1tRkyS/7me+Xtc+hdeTWcZDIhvaeAAAAAASUVORK5CYII=";

const cn = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbCAMAAAA5zj1cAAAAOVBMVEXuHCX3jRL//wDuISPyURvvLCH6ugrwPh7xSRz0ZxjwNyD1ehX+6QP7wgn/+AH5ow793wX3lhHzXBqicYSuAAAAX0lEQVQYGe3BSRKCQBAAweplVgYB//9YY/QMdHgmk7+kxB1janvhhjD5mzvD+XHn3CKbriIJsG3lXMqqOipTMa4MVSegvo5d+KqdC61gwmQ5GyG9E+ALMS0XYhKPR9wHPPwBnsz8tAoAAAAASUVORK5CYII=";

const us = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAVBAMAAADGNLEtAAAALVBMVEX////GU3LZjKGzGUINM2PsxtAYPWotT3hed5enma46WoBPa46zGkMkR3Jrgp+6ntXWAAAAiklEQVQY02Nwc0lJcQMSxghgw+CRVdaWkVXWooQEGFxaPLxKWjxcGJCBn1fJExAWRAJglUuAKlEEPdyXgA1A0e62LTu9bFt2CopF3iCh9LItKE5yX5tVe31tVgmq9pL0NLcy95RQJMAAdiUQo2ifCQUoKrECY0xgw6CEBWDXLogFYBfECrBahM1JAItMTcEiMDpsAAAAAElFTkSuQmCC";

const gb = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAUCAMAAADImI+JAAAANlBMVEX////w8vfyxcx8jbJCWpAOLHFVa5sBIWnIEC7WTGLnv8qAkLTheYpecqHx0digrMfz3+T21dqBS5WQAAAApUlEQVQoz8WTyxpFMAyEpyqOuhTv/7IntImmurAzC59kfsIIhA5wnn6iASMLgzbIT2Fk6joUaAUKBsiJm+kJ0iyuR1mQBam8Cex1dINkZ6EesSZwrR8JfdYWl7AcbCRw5ypytYmPpy6w3X6jL8HXL6PxOODgTPYEcnXmFe94cuBsdJzwpIFrRwK3WPkJLQqL2aUoUVisXjOvLizWWNyMVljrV0gz/wdhEi0lRIbcAAAAAElFTkSuQmCC";

const kr = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbCAMAAAA5zj1cAAAAvVBMVEX///8AR6DNLjrt7e6cnJwKCgoaGhrY2NiMjIxAQEB5eXmvr6+8vLyEhIQdQ5IgICCYmJivMUn59vfExMQ6OjrGxsaJiYlkZGReXl5wcHDQR1P55OYMT6TyyczH1ur+/f0RERGVlZWhoaEhISFoiLzZ4/HmvsZnOWx7n84HRZzlk5rOND/FLj3109XOMT3Ozs5HR0ff398zMzMgXqyFNl3dcXmWkrfkjpVKPXvCgpUmYq65zOXIqLuwvtqfudvB4UIoAAABKklEQVQ4y7WTWXeCMBCFmZCEQEBRW8oiKuC+Vbvv//9nFdLIaRPl+GDvS3KG73CTmRvD+D9Zpl4zLb02vHN6aq3nXOkgawfU/fNT06WsjVVuTzjB5PZ36ZpkJA9UczvahXb0s082XbHe2OFONccFpgGtvifLGCH0mFTeDqe5Yo75yCduuUlXSGiVCnOfcuWUlmeH5TLdIqltKsw9vUGsvHI3RrXiypydaPr0QHXWCG0apvMksRYsZmjZAI4fJFfq5bkBnMNsLTmA1wZwALCQGMDHCai6tfEGtVrDo7eWfRz0a/DzaB/rydTkVxUz4o+UyeQFo5mYtTm/B+iP38WsXZqpQbMjzg7pmUwMmR7GtejuyzT6ah59grU8Gqzw9IR7esLPfzNnv8KL6RtMsRLeZtvj3wAAAABJRU5ErkJggg==";

const fr = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbBAMAAAD8PtBdAAAAD1BMVEUAJlT////OESbvr7aqtsYrjF9NAAAAGUlEQVQoz2NgAAMWQTAwUgIDhlHBUUG8ggBpKyX5efKDZQAAAABJRU5ErkJggg==";

const de = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAYAgMAAAD16ldTAAAACVBMVEUAAADdAAD/zgDGIigcAAAAFUlEQVQY02NgoBEIhQPqMlfBAVWZANYST7G6bxb2AAAAAElFTkSuQmCC";

const es = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbCAMAAAA5zj1cAAAApVBMVEX6vQCtFRnBPxP3tgCkSRTxsQC9miCtkjL3ugDcdwrVkwndpwauUEi3k3ecLQyvGx01YomtXy3Zhha+gw+4LiCzn4jKeBKyYgjmoAOkXUK/RhC1kJmmKh+0oKCbYwN5OAWWHxSVi0HypQNcdGsDAgC9g1j6vgSWhnLfsSXCn169cE24eBuaNwzQaiOYagW8bxWIOhqoKhPLdq4yUHR+UgVZLWaBHkAs3esWAAAAk0lEQVQ4y+WTVxLDIAxESQwBAwb33tKc3sv9j5YbWJp8JvurNzsrzYpMkCI/BU6RIt9phqIcJSOpEGBu7c2WA+iXOWmbtTmTACh42PdelSgwp+d2nXdvTjuAc3X5vL6qJo4XQEZ9qd8PXaR7yDE5GFOf6XbNRrmB8cgcKaUraJm5z4NiE4RLH3FyIUaG6Pb85XN9AIg9CvrV7UGSAAAAAElFTkSuQmCC";

const pt = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbCAMAAAA5zj1cAAAA3lBMVEX/AAAAZgDjeAn6AAAEYwDcogDtUwqbtwDmXhr5QT76fHz+/v62xOLf5PJ6pgC/zgCpvAD1LwCYswCjuADuYyutwwD6MC/1ZwDXxADjjADuSgDsAADllgDkqgDo3wDkswDvIwDZ1wDSqQBclgDopwDpxADoaxJ+rADcjwreTADrNwCKqwA1fgBRhgDM0gAZbQDq6gDrOgD8EhLvRAr22M3qk1L6OTbsfip4lMmZrNg7hADjFADRggDyBADkmDXcvzH0dFOTrhryRjl9jiS2ozbcXEvrMwAAWgDz9fry9PltbfP7AAAA0ElEQVQ4y+XTxxKCQBAEUNgl56CIAZUgihkQzDn//w95t8rBs/b5naZ7CPItxKf8MKRGEf4CDstl0+s47SLYNaj7KKqvexUYDjTuhuMY9zkvhOBkOg0ZIcsEJtzYGICKMbZ4UZJE3toiBoAGq3ElUZbFEkdXEQDH7ATNF8vlYo7ajg1AljXz/CnLD4unG1UA+gp11WeSNNMPnaAGQMo1zygVhBTtm806dEdFHVxOScLvWi5d0Iw2JI+9fq1RKep6paoaHbT0b9bjM/j/fuYzfAEwIRPN3DfXmAAAAABJRU5ErkJggg==";

const ru = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbAgMAAABzfiX9AAAACVBMVEUAOabVKx7///95ANL1AAAAFUlEQVQY02NYBQcMtGLSAYTCAa2YAJQLWaccQRfwAAAAAElFTkSuQmCC";

const it = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbBAMAAAD8PtBdAAAAElBMVEXOKzcAkkb///+q28EBkkbvt7tlcfnnAAAAGUlEQVQoz2NwFAQBYSUwCGCAgFHBUUG8ggBTFC/I4rFoIQAAAABJRU5ErkJggg==";

const th = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbAgMAAABzfiX9AAAADFBMVEUtKkqlGTHMh5T09fiioZ6bAAAAIElEQVQY02MIhQMGgsxVcMDwHw4IM+kASHEOki9I8DwAW5h3iXM3AMAAAAAASUVORK5CYII=";

const vi = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbCAMAAAA5zj1cAAABI1BMVEX////asDTjtjb+/v7gszb9/f38/PwVJWT09fXdsTTTqTLquzjjxnPZrjTfx4StUGz6+vl6sM0Jerf18uvMozHQvorZxZD0xT3p2a3iu0rm1anbtEXi6Oh4qcXEnTHb0bHq7+8tiLm2bYOGrYt2oXz5+PTgvFfa4uXL3eeixdjl2boJfr5Qm8KYvdDYumfu5MjSsFPWtFXq4L/Mo7CubXZSjFqpPl7Moq/h0J+ajT/59u06j72wzt/D08XTrEirsL/owldZX3xYVFIAbKqoxayaRF1WUU3P2dnKt4KOtctcmmSWNlO3kZ2hYHKpVF7PxKa6lTltm3PEoKBNjbC6h2OTspezybbcsj4vdIRrpsSfn1e0rXqjtrO+vJl9rYO50byWssG9AX/AAAACEUlEQVQ4y7WTZ3OqQBSGl3rZhQURFAEFFBR7iyb29MT0ntvL//8VdyEadSa3fMkZZpiz5+F9dw9nAXiPELjNvMhv5pzw8k7YUkZLvC7zqY/SGpnQMpK9qKYhTZvSQIvLjNtEYnfxjTaQTJqG6aUVpjCFaFqqRh6MZRiDaJlI0SwiJVxcyrfaFMSINUTTIl4lw5CIl2WKBoswpNqt1UZGMgV1LIpwbzdMs8MhWw1396AoYp2i5NH6wRjZxg7N0vL+h0XsyyR1sC0zq9Nz5OFaHaQTjYMleED0ddRpxUAMM40Gk82Fz1m3jSj6ZAme0FBvp2PbrJqNFSt1vpyf+v6zBTE7v7i6PD6+vLpIsRhagtCIfkjypeNe0lNVLwieBFJMbRe2FGWrsJ3CbKrcGE/4FcjXG/mQ94PgFGjdmyV409X4upo8rTCvIKjk80UQPt35Akg0rws7irJTuG4mgDCun9XKK0Xg1VQAfgb9YMrJEPUisDeDMlfMkVizBkK9Qjbg9+9+ZG3cfLxXlPvHJrYF7+GsHNXL43DR7bhPR+f9/nd9Jju3vd6tI89099dDZdHojTkU/C+0malijBwHYVzNmOzXt+eXnw9dUEUU1elQFOoy3z7NubdJbnpeBC6GpRLELlAP8/wfL8WRR8aYLZXYNJjUkn8BARMNriRZnPA5eaj+67KNolEQ1Nzk/+4mA945fgOW9jqQYw3G7gAAAABJRU5ErkJggg==";

const idn = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbAgMAAABzfiX9AAAACVBMVEX/AAD/////f3/sDLJDAAAAFUlEQVQY02NgGFxgFRwwhMLBYGACAOpnMc9afqfwAAAAAElFTkSuQmCC";

const sa = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbCAMAAAA5zj1cAAAAQlBMVEUAVDBvnoohakoTYD9bkHkGWDU7e2ACVTFDgWaBq5kmbU95pZJRinFVjXU1d1pLhm2Os6OiwbMtclRkl4EKWje50MYuwG0pAAAAnklEQVQ4y+XTuQ4DMQgEULABj+9r9/9/NV0qK0qRajP1k9AgoEBfJdBDoRJdpD5cpEtTUtJ0HWEraXNp1sCoq0ssUo/QbY3ZyoZUKa5ice9H2GXbkI6SknCrSFHkCCtszlmQMTJ2he98Hg0Doy1nc9y5GXuzcoQ2B3oemfdwbQgyO3feYwruIu+8Nu8V60FHoZ/K+BzfueOUf3iFH8EXincH0Y/Lci4AAAAASUVORK5CYII=";

const tr = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbCAMAAAA5zj1cAAAARVBMVEXjChf70dPqRlDnMDvnLDflIi383N7jCxj////kFCHmJjL4v8Pwe4LvbnbtZW3sUlv+8PHlHSn0naL3trrpO0XyjZPyiZBeDlMuAAAAjUlEQVQ4y+WTyxKDIAwAw0NYQETR9v8/tQenehHl3ObE7OxAQhLx0hVeflZctOkQ/egAlf2DODhQU1zKdC/6BHk/xVvxBfWgw9AUPRAOapNYcy0aUCfVzC5ciwXWLwsVKI2nI7iTbrNTjRtl7sxRRnj3VC2SYP/qYB86o6BuIY65r9er7pse+4c7cyd+AOKjBXOHX0j9AAAAAElFTkSuQmCC";

const nl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbAgMAAABzfiX9AAAACVBMVEX///8hRouuHChfbmbQAAAAFUlEQVQY02NYBQcMtGLSAYTCAa2YAJQLWaccQRfwAAAAAElFTkSuQmCC";

const pl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAZAgMAAAA+toT2AAAACVBMVEXcFDz////tip5hJkzaAAAAFElEQVQY02MIhQOGAWOuggOGQQAAG50ufcR4g+sAAAAASUVORK5CYII=";

const se = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAZAgMAAAA+toT2AAAACVBMVEUAUpP+ywB/j0kXq4KkAAAAGklEQVQY02NgYGCYmsAAA7RmhsIBSUy6OhIASfMjv9uXrDcAAAAASUVORK5CYII=";

const dk = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAeBAMAAACs80HuAAAAElBMVEXIEC7////WTGPYV2zJFjPigZEAQ1emAAAAJ0lEQVQoz2NgAANHQWEGDDDsBZXAQFFQVAkBGASxAEoFsVo0gkMeAIyVE9snzfM0AAAAAElFTkSuQmCC";

const fi = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAYBAMAAAB6qqLzAAAAElBMVEW/ytoAL2z///8bRHw2W4sBL2zkHzVXAAAAKElEQVQY02NQAgFlQUERJQRgGISCYMAMFGRAAoKYQJR+glidNETCEwBPSDATCt0c6gAAAABJRU5ErkJggg==";

const no = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAdBAMAAAAqZzNAAAAAJFBMVEUAIFv///+6DC+/x9bNSmS6wtKircPAIUHGN1T//v56iqmMmrWaaF9zAAAAO0lEQVQoz2NQAoHCAIbEJiU4YBh+ghMFQQAoKAgHkgzGYLCBYbExAjBQCLCaidV2FxBwBAq6IMDwC3kAfHpfnYepGtcAAAAASUVORK5CYII=";

const cz = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbCAMAAAA5zj1cAAAASFBMVEX////J1eIpV4slP3NiMFTMFR709/nXFBoRRX7rio0SRHx4lrZniK01YZGdITa6ydovPW6lIDIUR4BiXoPr7/SrHi+yHCyJo78AN5mYAAAAgElEQVQ4y43MVw6DMAAEUfouDqGX+98UAoowxfbO99NE1RhpmaTRIMmqECGlKfeE6QGZxCKk+RQaDE5p5Z3akN9YhOzdU96kc8q77BcNbg3lS09oMrz1gO0MBZoshwLbCRCge3eFaQcI0LuzoH93wsDuD9MaUGB4t0Nl94PSbmsFe0sUwB2zTMMAAAAASUVORK5CYII=";

const hu = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAUBAMAAAANaGKIAAAAD1BMVEVHcFDOKTn///91lHzaXmqHQA4RAAAAHklEQVQY02MQxAIY6CboggUwKGEB9BM0xgIYBhQAADUyITX9PIBgAAAAAElFTkSuQmCC";

const gr = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbBAMAAAD8PtBdAAAAElBMVEX///8NXq/l7vceabQ5e73T4vEDTXxUAAAAL0lEQVQoz2MQFBRmUBREBQwkCzowIAPiBaEgEMVM4gUptJ1Cv1MIBLEAEgQH1HYACa0Xnvxthh0AAAAASUVORK5CYII=";

const il = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAdCAMAAADvl95BAAAAM1BMVEUAOLiOpuDe5fZ2k9k+aMn3+f1Kcc3///+/ze1aftEhUsEPQ7xjhdSmueYzX8bCz+7Aze2vtD63AAAAaElEQVQ4y+2TUQ7AIAhDUYGKOt39T7sLLINk/izZ+25KgZQQhMLCGoS+QHiZN3c0iwkr8+kKJZl11W6W5NmRy9Dj4FHYGZ0bARBq2cs4FQB0wneUkOMsgyMZ41sDWMxr72f+Kmyqwi0X1aYXnak9dEQAAAAASUVORK5CYII=";

const ua = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbAgMAAABzfiX9AAAACVBMVEUAW7v/1QCAmF1B+3A0AAAAFUlEQVQY02NgGFxgFRwwhMLBYGACAOpnMc9afqfwAAAAAElFTkSuQmCC";

const ro = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbBAMAAAD8PtBdAAAAD1BMVEXOESYAK3/80RaomTjtjxouJjzTAAAAGElEQVQoz2MQBANhJTBwYICAUcFRQbyCAK7MKQicBg83AAAAAElFTkSuQmCC";

const my = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAUCAMAAADImI+JAAAAP1BMVEUAAGbPNjkWElwtJFPlf3/YPz9mADPyv7/////MAAD+ywBKO0hkUD3tvQd5YTXPpRKZeiiLby4NCmC1kR2kgyQNwyLcAAAAiElEQVQoz62ROw7DQAgFJ2AnMftf+/5nTWFLSYHWW2Q6xBMjABw2h6ulrYZvcHE4Oy0F6F36Wb4cAMhJAYkxylhtFSCUVMJwoloEtJpZ1VFQrAESk6UsQ/VegB5yy2M1Ug4AVb07T99Lvja+OThdfz7zduDp4KofDquDq3HV6yTzwf+rl0mm1R+RJBEw0tYURgAAAABJRU5ErkJggg==";

const ind = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAbBAMAAAD8PtBdAAAAMFBMVEUEajj/aCD////f3/GpqNhPTa7MzOiOjMthX7f5+fxubLyFg8b4+Py+veF1dMD9/f41r+HyAAAATElEQVQoz2MQxAIYhoqgEhRoloZPgrHhgqZuKcEYgotNnK3QBfXb/J5koAsq722NuG2Ern2Z95YsDDOLTZzNMQRPuKX0YAiiuHMoAwA5/S6KfoLQ6QAAAABJRU5ErkJggg==";

const {unref:_unref,openBlock:_openBlock$5,createElementBlock:_createElementBlock$5,createCommentVNode:_createCommentVNode$5,toDisplayString:_toDisplayString$5} = await importShared('vue');


const _hoisted_1$5 = ["src", "alt"];
const _hoisted_2$5 = {
  key: 1,
  class: "flag-text"
};


const _sfc_main$5 = {
  __name: 'FlagIcon',
  props: { lang: { type: String, default: '' } },
  setup(__props) {

const props = __props;
const map = {
  japanese: jp, jpn: jp, ja: jp, 日语: jp, 日本: jp, 日文: jp,
  chinese: cn, chi: cn, zho: cn, zh: cn, cmn: cn, yue: cn, wuu: cn, 中文: cn, 国语: cn, 汉语: cn,
  'zh-cn': cn, 'zh-tw': cn, 'zh-hans': cn, 'zh-hant': cn, 简体: cn, 繁体: cn,
  english: us, eng: us, en: us, 英语: us, 英文: us,
  korean: kr, kor: kr, ko: kr, 韩语: kr, 韩文: kr,
  french: fr, fre: fr, fra: fr, fr: fr, 法语: fr,
  german: de, ger: de, deu: de, de: de, 德语: de,
  british: gb, 英国: gb,
  spanish: es, spa: es, 西班牙语: es, 西语: es,
  portuguese: pt, por: pt, 葡萄牙语: pt, 葡语: pt,
  russian: ru, rus: ru, 俄语: ru,
  italian: it, ita: it, 意大利语: it,
  thai: th, tha: th, 泰语: th,
  vietnamese: vi, vie: vi, 越南语: vi,
  indonesian: idn, ind: idn, 印尼语: idn,
  arabic: sa, ara: sa, 阿拉伯语: sa,
  turkish: tr, tur: tr, 土耳其语: tr,
  dutch: nl, nld: nl, dut: nl, 荷兰语: nl,
  polish: pl, pol: pl, 波兰语: pl,
  swedish: se, swe: se, 瑞典语: se,
  danish: dk, dan: dk, 丹麦语: dk,
  finnish: fi, fin: fi, 芬兰语: fi,
  norwegian: no, nor: no, 挪威语: no,
  czech: cz, ces: cz, cze: cz, 捷克语: cz,
  hungarian: hu, hun: hu, 匈牙利语: hu,
  greek: gr, ell: gr, gre: gr, 希腊语: gr,
  hebrew: il, heb: il, 希伯来语: il,
  ukrainian: ua, ukr: ua, 乌克兰语: ua,
  romanian: ro, ron: ro, rum: ro, 罗马尼亚语: ro,
  malay: my, msa: my, may: my, 马来语: my,
  hindi: ind, hin: ind, hi: ind, 印地语: ind,
};
const code = map[String(props.lang || '').trim().toLowerCase()] || '';

return (_ctx, _cache) => {
  return (_unref(code))
    ? (_openBlock$5(), _createElementBlock$5("img", {
        key: 0,
        src: _unref(code),
        class: "flag-icon",
        alt: __props.lang
      }, null, 8, _hoisted_1$5))
    : (_openBlock$5(), _createElementBlock$5("span", _hoisted_2$5, _toDisplayString$5(__props.lang || '未知'), 1))
}
}

};
const FlagIcon = /*#__PURE__*/_export_sfc(_sfc_main$5, [['__scopeId',"data-v-ba52438e"]]);

const {renderList:_renderList$4,Fragment:_Fragment$4,openBlock:_openBlock$4,createElementBlock:_createElementBlock$4,toDisplayString:_toDisplayString$4,createElementVNode:_createElementVNode$4,createVNode:_createVNode$1,createTextVNode:_createTextVNode$3,createCommentVNode:_createCommentVNode$4,withModifiers:_withModifiers$1} = await importShared('vue');


const _hoisted_1$4 = { class: "tr-label" };
const _hoisted_2$4 = { class: "tr-card" };
const _hoisted_3$4 = { class: "tr-head" };
const _hoisted_4$4 = { class: "tr-grid" };
const _hoisted_5$4 = { class: "tr-label" };
const _hoisted_6$4 = { class: "tr-card" };
const _hoisted_7$4 = { class: "tr-head" };
const _hoisted_8$4 = { class: "tr-grid" };
const _hoisted_9$4 = { class: "tr-label" };
const _hoisted_10$4 = { class: "attach-toggle" };
const _hoisted_11$4 = { class: "tr-head" };

const {ref: ref$4} = await importShared('vue');


const _sfc_main$4 = {
  __name: 'StreamTracks',
  props: {
  audio: { type: Array, default: () => [] },
  subs: { type: Array, default: () => [] },
  attachments: { type: Array, default: () => [] },
},
  setup(__props) {



const attachOpen = ref$4(false);

const LANG_NAME = {
  chi: 'Chinese', zho: 'Chinese', cmn: 'Chinese', yue: 'Chinese', wuu: 'Chinese',
  jpn: 'Japanese', eng: 'English', kor: 'Korean', fra: 'French', fre: 'French',
  deu: 'German', ger: 'German', spa: 'Spanish', rus: 'Russian', ita: 'Italian',
  por: 'Portuguese', tha: 'Thai', vie: 'Vietnamese', ind: 'Indonesian',
  ara: 'Arabic', tur: 'Turkish', und: 'Unknown',
};
function langName(l) {
  const k = String(l || '').toLowerCase();
  return LANG_NAME[k] || (k && k.length > 3 ? l : (l || '未知'))
}
function fmtRate(n) {
  const v = Number(n) || 0;
  return v >= 1e6 ? (v / 1e6).toFixed(1) + ' Mbps' : v ? Math.round(v / 1000) + ' Kbps' : '—'
}
function fmtSample(n) {
  return Number(n) ? Number(n).toLocaleString('en-US') + ' Hz' : '—'
}
function layoutOf(a) {
  return a.layout || (a.channels >= 8 ? '7.1' : a.channels >= 6 ? '5.1' : a.channels === 2 ? '2.0' : '')
}
function audioTitle(a) {
  const lang = langName(a.lang);
  const layout = layoutOf(a);
  return `${lang === '未知' ? '' : lang + ' '}${a.codec}${layout ? ' ' + layout : a.ch ? ' ' + a.ch + ' ch' : ''}`.trim()
}
function subTitle(s) {
  const lang = langName(s.lang);
  const marks = [];
  if (s.default) marks.push('默认');
  marks.push(s.format || '字幕');
  return `${lang === '未知' ? '' : lang + ' '}(${marks.join(' ')})`.trim()
}

return (_ctx, _cache) => {
  return (_openBlock$4(), _createElementBlock$4("div", {
    class: "stream-tracks",
    onClick: _cache[1] || (_cache[1] = _withModifiers$1(() => {}, ["stop"]))
  }, [
    (_openBlock$4(true), _createElementBlock$4(_Fragment$4, null, _renderList$4(__props.audio, (a, i) => {
      return (_openBlock$4(), _createElementBlock$4(_Fragment$4, {
        key: 'a' + i
      }, [
        _createElementVNode$4("div", _hoisted_1$4, "音轨 " + _toDisplayString$4(i + 1), 1),
        _createElementVNode$4("div", _hoisted_2$4, [
          _createElementVNode$4("div", _hoisted_3$4, [
            _createVNode$1(CodecBadge, {
              codec: a.codec,
              profile: a.profile,
              kind: "audio"
            }, null, 8, ["codec", "profile"]),
            _createVNode$1(CodecBadge, {
              codec: layoutOf(a) || String(a.channels || ''),
              kind: "ch"
            }, null, 8, ["codec"]),
            _createVNode$1(FlagIcon, {
              lang: a.lang
            }, null, 8, ["lang"]),
            _createElementVNode$4("b", null, _toDisplayString$4(audioTitle(a)), 1),
            _createElementVNode$4("span", null, _toDisplayString$4([a.default ? '默认' : '', a.external ? '外挂' : '内嵌'].filter(Boolean).join(' · ')), 1)
          ]),
          _createElementVNode$4("div", _hoisted_4$4, [
            _createElementVNode$4("span", null, [
              _cache[2] || (_cache[2] = _createTextVNode$3("标题 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(audioTitle(a)), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[3] || (_cache[3] = _createTextVNode$3("内嵌标题 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(a.title || '—'), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[4] || (_cache[4] = _createTextVNode$3("语言 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(langName(a.lang)), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[5] || (_cache[5] = _createTextVNode$3("编解码器 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(a.codec || '—'), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[6] || (_cache[6] = _createTextVNode$3("配置 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(a.profile || '—'), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[7] || (_cache[7] = _createTextVNode$3("布局 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(layoutOf(a) || '—'), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[8] || (_cache[8] = _createTextVNode$3("频道 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(a.ch) + " ch", 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[9] || (_cache[9] = _createTextVNode$3("比特率 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(a.bitrate || fmtRate(a.bitrateRaw)), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[10] || (_cache[10] = _createTextVNode$3("采样率 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(fmtSample(a.sampleRate)), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[11] || (_cache[11] = _createTextVNode$3("默认 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(a.default ? '是' : '否'), 1)
            ])
          ])
        ])
      ], 64))
    }), 128)),
    (_openBlock$4(true), _createElementBlock$4(_Fragment$4, null, _renderList$4(__props.subs, (s, i) => {
      return (_openBlock$4(), _createElementBlock$4(_Fragment$4, {
        key: 's' + i
      }, [
        _createElementVNode$4("div", _hoisted_5$4, "字幕 " + _toDisplayString$4(i + 1), 1),
        _createElementVNode$4("div", _hoisted_6$4, [
          _createElementVNode$4("div", _hoisted_7$4, [
            _createVNode$1(CodecBadge, {
              codec: s.format,
              kind: "sub"
            }, null, 8, ["codec"]),
            _createVNode$1(FlagIcon, {
              lang: s.lang
            }, null, 8, ["lang"]),
            _createElementVNode$4("b", null, _toDisplayString$4(subTitle(s)), 1),
            _createElementVNode$4("span", null, _toDisplayString$4([s.default ? '默认' : '', s.external ? '外挂' : '内嵌'].filter(Boolean).join(' · ')), 1)
          ]),
          _createElementVNode$4("div", _hoisted_8$4, [
            _createElementVNode$4("span", null, [
              _cache[12] || (_cache[12] = _createTextVNode$3("标题 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(subTitle(s)), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[13] || (_cache[13] = _createTextVNode$3("内嵌标题 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(s.title || '—'), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[14] || (_cache[14] = _createTextVNode$3("语言 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(langName(s.lang)), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[15] || (_cache[15] = _createTextVNode$3("编解码器 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(s.format || '—'), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[16] || (_cache[16] = _createTextVNode$3("默认 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(s.default ? '是' : '否'), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[17] || (_cache[17] = _createTextVNode$3("强制 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(s.forced ? '是' : '否'), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[18] || (_cache[18] = _createTextVNode$3("听力障碍 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(s.hi ? '是' : '否'), 1)
            ]),
            _createElementVNode$4("span", null, [
              _cache[19] || (_cache[19] = _createTextVNode$3("外部 ", -1)),
              _createElementVNode$4("b", null, _toDisplayString$4(s.external ? '是' : '否'), 1)
            ])
          ])
        ])
      ], 64))
    }), 128)),
    (__props.attachments.length)
      ? (_openBlock$4(), _createElementBlock$4(_Fragment$4, { key: 0 }, [
          _createElementVNode$4("div", {
            class: "attach-head",
            onClick: _cache[0] || (_cache[0] = $event => (attachOpen.value = !attachOpen.value))
          }, [
            _createElementVNode$4("span", _hoisted_9$4, "附件 " + _toDisplayString$4(__props.attachments.length), 1),
            _createElementVNode$4("span", _hoisted_10$4, _toDisplayString$4(attachOpen.value ? '收起' : '展开'), 1)
          ]),
          (attachOpen.value)
            ? (_openBlock$4(true), _createElementBlock$4(_Fragment$4, { key: 0 }, _renderList$4(__props.attachments, (x, i) => {
                return (_openBlock$4(), _createElementBlock$4("div", {
                  key: 'x' + i,
                  class: "tr-card attach"
                }, [
                  _createElementVNode$4("div", _hoisted_11$4, [
                    _createElementVNode$4("b", null, _toDisplayString$4(x.name), 1),
                    _createElementVNode$4("span", null, _toDisplayString$4(x.codec || '附件'), 1)
                  ])
                ]))
              }), 128))
            : _createCommentVNode$4("", true)
        ], 64))
      : _createCommentVNode$4("", true)
  ]))
}
}

};
const StreamTracks = /*#__PURE__*/_export_sfc(_sfc_main$4, [['__scopeId',"data-v-e981217f"]]);

const {toDisplayString:_toDisplayString$3,createElementVNode:_createElementVNode$3,createTextVNode:_createTextVNode$2,openBlock:_openBlock$3,createElementBlock:_createElementBlock$3,createCommentVNode:_createCommentVNode$3,createVNode:_createVNode,vModelText:_vModelText$1,withDirectives:_withDirectives$1,withModifiers:_withModifiers,normalizeClass:_normalizeClass$3,renderList:_renderList$3,Fragment:_Fragment$3,vShow:_vShow,vModelSelect:_vModelSelect,createStaticVNode:_createStaticVNode} = await importShared('vue');


const _hoisted_1$3 = { class: "efp-library" };
const _hoisted_2$3 = { class: "topbar" };
const _hoisted_3$3 = { class: "topbar-title" };
const _hoisted_4$3 = { class: "top-actions" };
const _hoisted_5$3 = ["disabled"];
const _hoisted_6$3 = { class: "main-grid" };
const _hoisted_7$3 = { class: "list-search" };
const _hoisted_8$3 = { class: "filter-search-row" };
const _hoisted_9$3 = { class: "global-search" };
const _hoisted_10$3 = ["aria-expanded"];
const _hoisted_11$3 = {
  key: 0,
  class: "filter-panel"
};
const _hoisted_12$3 = { class: "fp-row" };
const _hoisted_13$3 = { class: "fp-row" };
const _hoisted_14$2 = { class: "list-scroll" };
const _hoisted_15$2 = {
  key: 0,
  class: "empty-list"
};
const _hoisted_16$2 = {
  key: 1,
  class: "empty-list"
};
const _hoisted_17$2 = ["onClick"];
const _hoisted_18$1 = { class: "gcount" };
const _hoisted_19 = ["onClick"];
const _hoisted_20 = { class: "item-main" };
const _hoisted_21 = { class: "item-title" };
const _hoisted_22 = ["onClick"];
const _hoisted_23 = {
  key: 0,
  class: "empty-list"
};
const _hoisted_24 = { class: "hero" };
const _hoisted_25 = ["src"];
const _hoisted_26 = { class: "hero-content" };
const _hoisted_27 = { class: "poster" };
const _hoisted_28 = ["src"];
const _hoisted_29 = { key: 1 };
const _hoisted_30 = { class: "hero-text" };
const _hoisted_31 = { class: "d-title" };
const _hoisted_32 = ["src"];
const _hoisted_33 = { class: "head-actions" };
const _hoisted_34 = {
  key: 0,
  class: "ver-strip"
};
const _hoisted_35 = ["onClick"];
const _hoisted_36 = { class: "detail-scroll" };
const _hoisted_37 = { class: "status-label" };
const _hoisted_38 = ["title"];
const _hoisted_39 = { class: "status-actions" };
const _hoisted_40 = ["disabled"];
const _hoisted_41 = { class: "target-rules" };
const _hoisted_42 = { class: "tick" };
const _hoisted_43 = {
  key: 0,
  class: "tchip"
};
const _hoisted_44 = { class: "card" };
const _hoisted_45 = { class: "tiles" };
const _hoisted_46 = { class: "tile-top" };
const _hoisted_47 = { class: "tile-v" };
const _hoisted_48 = { key: 0 };
const _hoisted_49 = { class: "video-spec-grid" };
const _hoisted_50 = { class: "card" };
const _hoisted_51 = { class: "card-head" };
const _hoisted_52 = { class: "card-link" };
const _hoisted_53 = { class: "tracks-wrap" };
const _hoisted_54 = { class: "path" };
const _hoisted_55 = {
  key: 1,
  class: "card"
};
const _hoisted_56 = { class: "card-head" };
const _hoisted_57 = { class: "card-link" };
const _hoisted_58 = { class: "season-tabs" };
const _hoisted_59 = ["onClick"];
const _hoisted_60 = { class: "ep-filter-row" };
const _hoisted_61 = { class: "ep-search" };
const _hoisted_62 = ["aria-expanded"];
const _hoisted_63 = {
  key: 0,
  class: "filter-panel ep-filter-panel"
};
const _hoisted_64 = { class: "fp-row" };
const _hoisted_65 = { class: "ep-list" };
const _hoisted_66 = ["onClick"];
const _hoisted_67 = { class: "ep-head" };
const _hoisted_68 = { class: "ep-no" };
const _hoisted_69 = { class: "ep-title" };
const _hoisted_70 = { class: "ep-chev" };
const _hoisted_71 = {
  key: 0,
  class: "ep-chips"
};
const _hoisted_72 = { class: "echip res" };
const _hoisted_73 = { class: "echip hdr" };
const _hoisted_74 = { class: "echip" };
const _hoisted_75 = { class: "echip" };
const _hoisted_76 = { class: "echip aud" };
const _hoisted_77 = { class: "echip sub" };
const _hoisted_78 = {
  key: 1,
  class: "ep-panel"
};
const _hoisted_79 = { class: "card" };
const _hoisted_80 = { class: "tiles" };
const _hoisted_81 = { class: "tile-top" };
const _hoisted_82 = { class: "tile-v" };
const _hoisted_83 = { key: 0 };
const _hoisted_84 = { class: "video-spec-grid" };
const _hoisted_85 = { class: "card" };
const _hoisted_86 = { class: "card-head" };
const _hoisted_87 = { class: "card-link" };
const _hoisted_88 = { class: "tracks-wrap" };
const _hoisted_89 = { class: "path" };
const _hoisted_90 = {
  key: 0,
  class: "ep-dropdown"
};
const _hoisted_91 = { class: "ep-dropdown-card" };
const _hoisted_92 = { class: "modal-head" };
const _hoisted_93 = { class: "modal-title" };
const _hoisted_94 = { class: "mp-body" };
const _hoisted_95 = { class: "tiles" };
const _hoisted_96 = { class: "tile-top" };
const _hoisted_97 = { class: "tile-v" };
const _hoisted_98 = { key: 0 };
const _hoisted_99 = { class: "video-spec-grid" };
const _hoisted_100 = { class: "path" };
const _hoisted_101 = { class: "modal lib-modal-v5" };
const _hoisted_102 = { class: "modal-head" };
const _hoisted_103 = { class: "mp-body libv5-body" };
const _hoisted_104 = { class: "scope-row" };
const _hoisted_105 = { class: "lib-chips" };
const _hoisted_106 = ["onClick"];
const _hoisted_107 = {
  key: 0,
  class: "empty-list"
};
const _hoisted_108 = { class: "mp-section row-sec" };
const _hoisted_109 = { class: "seg-ctl" };
const _hoisted_110 = { class: "field-grid" };
const _hoisted_111 = { class: "fld" };
const _hoisted_112 = { class: "fld" };
const _hoisted_113 = { class: "fld" };
const _hoisted_114 = { class: "fld" };
const _hoisted_115 = { class: "mp-section row-sec" };
const _hoisted_116 = { class: "seg-ctl" };
const _hoisted_117 = {
  key: 0,
  class: "field-grid one"
};
const _hoisted_118 = { class: "fld" };
const _hoisted_119 = { class: "mp-box" };
const _hoisted_120 = ["value"];
const _hoisted_121 = {
  key: 1,
  class: "field-grid"
};
const _hoisted_122 = { class: "fld" };
const _hoisted_123 = { class: "fld" };
const _hoisted_124 = { class: "fld" };
const _hoisted_125 = { class: "fld" };
const _hoisted_126 = { class: "fld" };
const _hoisted_127 = { class: "fld" };
const _hoisted_128 = { class: "fld" };
const _hoisted_129 = { class: "fld" };
const _hoisted_130 = { class: "fld" };
const _hoisted_131 = { class: "mp-summary" };
const _hoisted_132 = { class: "modal-foot" };
const _hoisted_133 = ["disabled"];
const _hoisted_134 = { class: "modal wide" };
const _hoisted_135 = { class: "modal-head" };
const _hoisted_136 = { class: "modal-sub" };
const _hoisted_137 = { class: "mp-body" };
const _hoisted_138 = { class: "mp-section" };
const _hoisted_139 = { class: "mp-grid-3" };
const _hoisted_140 = { class: "mp-field" };
const _hoisted_141 = { class: "mp-box" };
const _hoisted_142 = { class: "mp-field" };
const _hoisted_143 = { class: "mp-box" };
const _hoisted_144 = { class: "mp-field" };
const _hoisted_145 = { class: "mp-box" };
const _hoisted_146 = { class: "mp-grid-3" };
const _hoisted_147 = { class: "mp-field" };
const _hoisted_148 = { class: "mp-box" };
const _hoisted_149 = { class: "mp-field" };
const _hoisted_150 = { class: "mp-box" };
const _hoisted_151 = { class: "modal-foot" };
const _hoisted_152 = { class: "modal sub-modal" };
const _hoisted_153 = { class: "modal-head" };
const _hoisted_154 = { class: "modal-sub" };
const _hoisted_155 = { class: "modal-tabs" };
const _hoisted_156 = {
  key: 0,
  class: "mp-body"
};
const _hoisted_157 = { class: "sub-tip" };
const _hoisted_158 = {
  key: 0,
  class: "mp-section"
};
const _hoisted_159 = { class: "seg-ctl" };
const _hoisted_160 = { class: "mp-section" };
const _hoisted_161 = { class: "mp-grid-3" };
const _hoisted_162 = { class: "mp-field" };
const _hoisted_163 = { class: "mp-box" };
const _hoisted_164 = { class: "mp-field" };
const _hoisted_165 = { class: "mp-box" };
const _hoisted_166 = { class: "mp-field" };
const _hoisted_167 = { class: "mp-box" };
const _hoisted_168 = { class: "mp-grid-3" };
const _hoisted_169 = { class: "mp-field" };
const _hoisted_170 = { class: "mp-box" };
const _hoisted_171 = { class: "mp-field" };
const _hoisted_172 = { class: "mp-box" };
const _hoisted_173 = { class: "mp-field" };
const _hoisted_174 = { class: "mp-box" };
const _hoisted_175 = { class: "mp-grid-2" };
const _hoisted_176 = { class: "mp-field" };
const _hoisted_177 = { class: "mp-box" };
const _hoisted_178 = { class: "mp-field" };
const _hoisted_179 = { class: "mp-box" };
const _hoisted_180 = { class: "mp-switch" };
const _hoisted_181 = { class: "mp-switch" };
const _hoisted_182 = {
  key: 1,
  class: "mp-body"
};
const _hoisted_183 = { class: "mp-grid-2" };
const _hoisted_184 = { class: "mp-field" };
const _hoisted_185 = { class: "mp-textarea" };
const _hoisted_186 = { class: "mp-field" };
const _hoisted_187 = { class: "mp-textarea" };
const _hoisted_188 = { class: "mp-field" };
const _hoisted_189 = { class: "mp-box" };
const _hoisted_190 = ["value"];
const _hoisted_191 = { class: "mp-grid-3" };
const _hoisted_192 = { class: "mp-field" };
const _hoisted_193 = { class: "mp-box" };
const _hoisted_194 = { class: "mp-field" };
const _hoisted_195 = { class: "mp-box" };
const _hoisted_196 = ["value"];
const _hoisted_197 = { class: "mp-field" };
const _hoisted_198 = { class: "mp-box" };
const _hoisted_199 = { class: "mp-field" };
const _hoisted_200 = { class: "mp-textarea" };
const _hoisted_201 = { class: "modal-foot" };
const _hoisted_202 = ["disabled"];

const {computed: computed$3,onMounted: onMounted$3,onUnmounted,ref: ref$3} = await importShared('vue');


const _sfc_main$3 = {
  __name: 'LibraryView',
  props: {
  api: { type: Object, default: () => ({}) },
  target: { type: String, default: '' },
  refreshKey: { type: Number, default: 0 },
  initialConfig: { type: Object, default: () => ({}) },
},
  emits: ['action', 'notify'],
  setup(__props, { emit: __emit }) {

const props = __props;
const emit = __emit;

/* ── state ── */
const items = ref$3([]);
const total = ref$3(0);
const washMap = ref$3({});
const libraryRules = ref$3({});
const selected = ref$3(null);
const agg = ref$3(null);
const poster = ref$3('');
const backdrop = ref$3('');
const logo = ref$3('');
const versionIdx = ref$3(0);
const seasonIdx = ref$3(0);
const expandedEp = ref$3('');
const epDetail = ref$3(null);
const streamsOpen = ref$3(true);
const loading = ref$3(false);
const loadingAgg = ref$3(false);
const scanning = ref$3(false);
const scanProgress = ref$3(0);
const scanDone = ref$3(false);
const scanAt = ref$3('');
let scanTimer = null;
let scanTimeout = null;
const submitting = ref$3(false);
const serverSkey = ref$3('');
const search = ref$3('');
const typeFilter = ref$3('');
const statusFilter = ref$3('all');
const listMode = ref$3('all'); // all | wash | skip
const libraryFilter = ref$3('');
const skipped = ref$3(new Set());
const showLibRules = ref$3(false);
const libRules = ref$3({});
const activeLib = ref$3('');
const libMatchMode = ref$3('params');
const ruleGroups = ref$3([]);
const ruleDraft = ref$3(newRuleDraft());
const showTarget = ref$3(false);
const targetForm = ref$3({ maxRes: 'auto', hdr: 'any', audio: 'any', minBitrate: 0, zhSub: false, maxOnly1080: false });
const showSub = ref$3(false);
const subKeyword = ref$3('');
const subTab = ref$3('basic');
const subScope = ref$3('season');
const subForm = ref$3({ total_episode: 1, start_episode: 0, quality: '', resolution: '', effect: '', site: '', downloader: '', save_path: '', wash: true, best_version_full: false, search_imdbid: true, include: '', exclude: '', filter_groups: '', episode_group: '', season: '', media_category: '', custom_words: '' });
ref$3('');
ref$3(false);
const filterOpen = ref$3(false);
const epFilterOpen = ref$3(false);
const collapsed = ref$3(new Set());
const mobileDetail = ref$3(false);

function showMobileDetail(it) {
  mobileDetail.value = true;
  selectItem(it);
}
function backToMobileList() {
  mobileDetail.value = false;
}

/* ── helpers ── */
const hdrShort = h => (h === 'DolbyVision' ? 'DV' : (h || 'SDR'));
const isZh = s => /中文|简体|繁体|粤语|国语|普通话/.test(String(s || ''));
const fmtSize = n => {
  const v = Number(n) || 0;
  return v >= 1024 ** 3 ? (v / 1024 ** 3).toFixed(1) + ' GB' : v ? (v / 1024 ** 2).toFixed(0) + ' MB' : '—'
};
const fmtRate = n => {
  const v = Number(n) || 0;
  return v >= 1e6 ? (v / 1e6).toFixed(1) + ' Mbps' : v ? Math.round(v / 1000) + ' Kbps' : '—'
};
const resClass = (w, h) => (Number(h) >= 2000 ? '2160p' : Number(h) >= 1000 ? '1080p' : Number(h) >= 700 ? '720p' : Number(h) ? '480p' : '');
const titleOf = it => it.title || it.name || '未命名';
async function ensureServer() {
  if (serverSkey.value) return true
  try {
    const st = await api.get(props.api, '/status');
    const s = st?.servers?.[0];
    if (s?.skey) { serverSkey.value = s.skey; return true }
  } catch (e) { /* ignore */ }
  return false
}

/* ── data loads ── */
async function load() {
  if (!(await ensureServer())) return
  loading.value = true;
  try {
    const [r, cfg] = await Promise.all([
      api.post(props.api, '/items', { server_id: serverSkey.value, page: 1, size: 5000 }),
      api.get(props.api, '/config').catch(() => ({})),
    ]);
    libraryRules.value = cfg?.library_rules || {};
    items.value = r?.items || [];
    total.value = Number(r?.total || items.value.length);
    if (!selected.value && items.value.length) selectItem(items.value[0]);
  } catch (e) { emit('notify', e.message || '加载失败'); }
  finally { loading.value = false; }
}
async function clearDatabase() {
  if (!window.confirm('确定重置数据库？会清空本地索引，之后需要重新扫描。')) return
  try {
    await api.post(props.api, '/clear_db', {});
    items.value = [];
    selected.value = null;
    agg.value = null;
    washMap.value = {};
    emit('notify', '数据库已重置');
  } catch (e) { emit('notify', e.message || '重置失败'); }
}

async function runWash() {
  if (!(await ensureServer())) return
  try {
    const r = await api.post(props.api, '/wash_check', { server_id: serverSkey.value });
    const m = {};
    for (const it of r?.items || []) m[it.item_id] = it;
    washMap.value = m;
  } catch (e) { emit('notify', e.message || '洗版检查失败'); }
}
async function startScan() {
  if (scanning.value) return
  if (!(await ensureServer())) return emit('notify', 'Emby 未连接')
  scanning.value = true;
  scanDone.value = false;
  scanProgress.value = 0;
  if (scanTimer) clearInterval(scanTimer);
  scanTimer = setInterval(() => { scanProgress.value = Math.min(100, scanProgress.value + 5); }, 140);
  try {
    const r = await api.post(props.api, '/scan', { server_id: serverSkey.value, mode: 'full' });
    emit('notify', r?.message || '扫描已开始');
    scanTimeout = setTimeout(async () => {
      try { await load(); await runWash(); } finally {
        if (scanTimer) clearInterval(scanTimer);
        scanProgress.value = 100;
        scanning.value = false;
        scanDone.value = true;
        scanAt.value = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      }
    }, 3000);
  } catch (e) { emit('notify', e.message || '扫描启动失败'); scanning.value = false; if (scanTimer) clearInterval(scanTimer); }
}

/* ── detail / mapping ── */
const versionSource = computed$3(() => {
  const m = agg.value?.movie;
  if (!m) return []
  if (Array.isArray(m.versions) && m.versions.length) return m.versions
  return [m]
});
const movie = computed$3(() => agg.value?.movie || null);
const currentVersion = computed$3(() => versionSource.value[Math.min(versionIdx.value, Math.max(0, versionSource.value.length - 1))] || null);

function videoOf(x) { return (x && (x.video?.[0] || x.versions?.[0]?.video?.[0] || x.versions?.[0] || x)) || {} }
function resOf(x) { const v = videoOf(x); return resClass(v.width, v.height) || v.res || x?.v_res_class || '—' }
function hdrOf(x) { const v = videoOf(x); return x?.v_hdr || v.hdr || 'SDR' }
function codecOf(x) { const v = videoOf(x); return (x?.v_codec || v.codec || '—').toUpperCase() }
function profileOf(x) { const v = videoOf(x); return x?.v_profile || v.profile || '' }
function bitrateOf(x) { return Number(x?.avg_bitrate || 0) / 1e6 }
function sizeOf(x) { return x?.size || 0 }
function pathOf(x) { return x?.path || '' }
function audioOf(x) {
  const a = x?.audio || x?.versions?.[0]?.audio || [];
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
  const s = x?.subtitle || x?.subs || x?.versions?.[0]?.subtitle || [];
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
  const s = String(f || '').toUpperCase();
  if (!s) return ''
  if (s.includes('PGS')) return 'PGS'
  if (s.includes('ASS') || s.includes('SSA')) return 'ASS'
  if (s.includes('SRT') || s.includes('SUBRIP')) return 'SRT'
  if (s.includes('VOBSUB') || s.includes('DVDSUB')) return 'VOBSUB'
  if (s.includes('TEXT')) return 'TXT'
  return s
}
function attachmentsOf(x) {
  const a = x?.attachments || x?.versions?.[0]?.attachments || [];
  return a.map((v, i) => ({
    name: v.title || (String(v.stype || '') === 'EmbeddedImage' ? `内嵌图片 ${i + 1}` : '附件'),
    codec: (v.codec || '').toUpperCase(),
    size: Number(v.bitrate || 0),
  }))
}
const audioCodecMatch = (req, a) => {
  const blob = `${a.codec} ${a.profile} ${a.title}`.toUpperCase().replace(/[- ]/g, '');
  const r = String(req || '').toUpperCase().replace(/[- ]/g, '');
  if (!r) return true
  if (r === 'ATMOS') return blob.includes('ATMOS')
  if (r === 'DTSHD' || r === 'DTSHDMA') return blob.includes('DTS') && (blob.includes('HD') || blob.includes('MA'))
  if (r === 'DTSX') return blob.includes('DTS') && blob.includes('X')
  if (r === 'TRUEHD') return blob.includes('TRUEHD')
  if (r === 'EAC3' || r === 'DDP') return blob.includes('EAC3') || blob.includes('DDP') || blob.includes('EC3')
  return blob.includes(r)
};
const channelMatch = (req, a) => {
  const want = String(req || '').toLowerCase().replace('ch', '').replace(/\s/g, '');
  const layout = String(a.layout || '').toLowerCase();
  if (!want) return true
  if (want === '5.1' || want === '51') return layout.includes('5.1') || a.channels === 6
  if (want === '7.1' || want === '71') return layout.includes('7.1') || a.channels === 8
  if (want === '2.0' || want === '20') return layout.includes('2.0') || a.channels === 2
  return layout.includes(want)
};
const subFormatMatch = (req, s) => {
  const norm = f => ({ SUBRIP: 'SRT', SSA: 'ASS', PGSSUB: 'PGS' })[f] || f;
  return norm(String(req || '').toUpperCase()) === norm(String(s.format || '').toUpperCase())
};
const hdrNorm = x => {
  const s = String(x || '').trim().toLowerCase();
  if (!s || s === 'sdr') return 'SDR'
  if (s === 'dv' || s.includes('dolby') || s.includes('dovi')) return 'DolbyVision'
  if (s.includes('hdr10+')) return 'HDR10+'
  if (s.includes('hdr10') || s === 'hdr') return 'HDR10'
  if (s === 'hlg') return 'HLG'
  return x
};
/* MP 规则第 1 优先：解析表达式并对照当前条目标签 */
function firstLevelExpr(rule) {
  const parts = String(rule || '').split('>').map(s => s.trim()).filter(Boolean);
  return parts[0] || ''
}
function atomsOf(expr) {
  const out = [];
  const re = /[A-Za-z0-9][A-Za-z0-9._-]*/g;
  let m;
  while ((m = re.exec(String(expr || '')))) {
    if (!out.includes(m[0])) out.push(m[0]);
  }
  return out
}
function normAtom(a) {
  const u = String(a || '').toUpperCase();
  const alias = { '2160P': '4K', UHD: '4K', FHD: '1080P', HDR10: 'HDR', HLG: 'HDR',
    DOLBYVISION: 'DV', DOVI: 'DV', 'BLU-RAY': 'BLU', BDRIP: 'BLU', REMUX: 'REMUX',
    'WEB-DL': 'WEB', WEBRIP: 'WEB', HDTV: 'TV', DVDRIP: 'DVD' };
  return alias[u] || u
}
function itemTags(x) {
  const tags = new Set();
  const v = videoOf(x);
  const w = Number(x?.v_width || v.width || 0);
  if (w >= 3820) tags.add('4K');
  else if (w >= 1900) tags.add('1080P');
  else if (w >= 1260) tags.add('720P');
  else if (w >= 680) tags.add('480P');
  else {
    const r = String(resOf(x) || '').toLowerCase();
    if (r.includes('2160') || r.includes('4k')) tags.add('4K');
    else if (r.includes('1080')) tags.add('1080P');
    else if (r.includes('720')) tags.add('720P');
    else if (r.includes('480')) tags.add('480P');
  }
  const fn = String(pathOf(x) || '').toLowerCase();
  if (/blu-?ray|bd[ _-]?remux|蓝光原盘/.test(fn)) tags.add('BLU');
  if (/remux|无损/.test(fn)) tags.add('REMUX');
  if (/web-?dl|webhd|webrip/.test(fn)) tags.add('WEB');
  if (/hdtv/.test(fn)) tags.add('TV');
  if (/dvd-?rip/.test(fn)) tags.add('DVD');
  if (zhSubs(x).length || Number(x?.has_zh_sub || 0)) tags.add('CN');
  const hdr = hdrNorm(hdrOf(x));
  if (hdr && hdr !== 'SDR') {
    tags.add('HDR');
    if (hdr === 'DolbyVision') tags.add('DV');
  }
  if (!tags.has('HDR') && /dolby.?vision|dovi|\bdv\b/.test(fn)) { tags.add('HDR'); tags.add('DV'); }
  else if (!tags.has('HDR') && /hdr10|hlg|\bhdr\b/.test(fn)) tags.add('HDR');
  if (!tags.has('CN') && /中字|简中|繁中|chinese|\bchs\b|\bcht\b|简体|繁体/.test(fn)) tags.add('CN');
  return tags
}
function mainAudio(x) { const a = audioOf(x); return a.find(v => v.default) || a[0] || { codec: '—', ch: '', lang: '' } }
function chText(x) {
  const a = mainAudio(x);
  const layout = a.layout || (a.channels >= 8 ? '7.1' : a.channels >= 6 ? '5.1' : a.channels === 2 ? '2.0' : '');
  if (layout) return layout
  return a.ch && a.ch !== '—' ? `${a.ch}ch` : '—'
}
function zhSubs(x) { return subsOf(x).filter(s => isZh(s.lang)) }
function movieTiles(x) {
  if (!x) return []
  const a = mainAudio(x);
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
  const name = (pathOf(x) || '').split('/').pop();
  if (!name) return ''
  const m = name.match(/-([A-Za-z0-9@._]+?)(?:\[[^\]]*\])?\.\w+$/);
  if (m) return m[1]
  const b = name.match(/\[([A-Za-z0-9@._-]{2,})\]\s*$/);
  return b ? b[1] : ''
}
function identifyBasis(x) {
  const name = (pathOf(x) || '').split('/').pop();
  return /(2160|1080|720|4k|hdr|dolby|dv|hevc|h\.?26[45]|av1|atmos|dts|truehd|ac3|aac|flac)/i.test(name) ? '文件名 + 参数' : '仅参数'
}

/* ── series mapping ── */
const seasons = computed$3(() => {
  const raw = agg.value?.seasons || [];
  return raw.map(s => ({
    no: s.season_no || s.no,
    total: s.episodes?.length || s.total || 0,
    eps: (s.episodes || []).map(ep => ({ ...ep, id: `${selected.value?.item_id}-${s.season_no || s.no}-${ep.episode_no || ep.no}` })),
  }))
});
const currentSeason = computed$3(() => seasons.value[Math.min(seasonIdx.value, Math.max(0, seasons.value.length - 1))] || null);
/* 季内筛选：搜索 + 全部 / 需洗 / 正常 */
const epSearch = ref$3('');
const epFilter = ref$3('all');
const seasonWashCount = computed$3(() => (currentSeason.value?.eps || []).filter(epBad).length);
const seasonOkCount = computed$3(() => Math.max(0, (currentSeason.value?.eps || []).length - seasonWashCount.value));
const filteredEps = computed$3(() => {
  let eps = currentSeason.value?.eps || [];
  if (epFilter.value === 'wash') eps = eps.filter(epBad);
  else if (epFilter.value === 'ok') eps = eps.filter(ep => !epBad(ep));
  const q = epSearch.value.trim().toLowerCase();
  if (q) eps = eps.filter(ep => `${ep.episode_no} ${ep.title || ''}`.toLowerCase().includes(q));
  return eps
});
computed$3(() => {
  const all = seasons.value.flatMap(s => s.eps);
  const totalEps = all.length;
  const fourK = all.filter(e => resOf(e) === '2160p').length;
  const hdr = all.filter(e => hdrOf(e) !== 'SDR').length;
  const hevc = all.filter(e => codecOf(e) === 'HEVC').length;
  const audio5 = all.filter(e => audioOf(e).some(a => /5\.1|7\.1|Atmos/i.test(a.ch))).length;
  const zh = all.filter(e => zhSubs(e).length).length;
  const avg = all.length ? (all.reduce((n, e) => n + bitrateOf(e), 0) / all.length) : 0;
  const subs = all.reduce((n, e) => n + subsOf(e).length, 0);
  return { total: totalEps, fourK, hdr, hevc, audio5, zh, subs, avg: avg.toFixed(1) }
});
computed$3(() => {
  const counts = {};
  for (const s of seasons.value) for (const e of s.eps) {
    const a = mainAudio(e);
    const k = `${a.codec || '—'} ${a.ch || ''}`.trim();
    counts[k] = (counts[k] || 0) + 1;
  }
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return entries.length ? { label: entries[0][0], count: entries[0][1] } : { label: '—', count: 0 }
});
function fieldOf(x, k) { return x?.[k] ?? movie.value?.[k] ?? '' }
function videoParams(x) {
  const v = videoOf(x);
  const w = fieldOf(x, 'v_width') || v.width || 0;
  const h = fieldOf(x, 'v_height') || v.height || 0;
  const fps = fieldOf(x, 'v_fps') || v.fps || 0;
  const a = mainAudio(x);
  const aspect = w && h ? (Math.abs(w / h - 16 / 9) < 0.05 ? '16:9' : `${(w / h).toFixed(2)}`) : '—';
  const colorPrim = fieldOf(x, 'v_color_primaries') || v.color_primaries || '—';
  const colorSpace = fieldOf(x, 'v_color_space') || v.color_space || '—';
  const colorTransfer = fieldOf(x, 'v_color_transfer') || v.color_transfer || '—';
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
  const it = selected.value;
  const w = it ? washMap.value[it.item_id] : null;
  if (!w) return false
  return (w.detail || []).some(d => Number(d.season) === Number(currentSeason.value?.no) && Number(d.no) === Number(ep.episode_no || ep.no))
}

/* ── list ── */
const groups = computed$3(() => {
  const q = search.value.trim().toLowerCase();
  const m = {};
  for (const it of items.value) {
    if (typeFilter.value && it.type !== typeFilter.value) continue
    const bad = !!washMap.value[it.item_id];
    const skippedIt = skipped.value.has(it.item_id);
    if (statusFilter.value === 'wash' && !bad) continue
    if (statusFilter.value === 'keep' && (bad || skippedIt)) continue
    if (statusFilter.value === 'skip' && !skippedIt) continue
    const lib = it.library_name || (it.type === 'Series' ? '剧集库' : '电影库');
    if (libraryFilter.value && lib !== libraryFilter.value) continue
    if (q && !titleOf(it).toLowerCase().includes(q)) continue
    if (listMode.value === 'wash' && !washMap.value[it.item_id]) continue
    if (listMode.value === 'skip' && !skipped.value.has(it.item_id)) continue
    m[lib] = m[lib] || [];
    m[lib].push(it);
  }
  return m
});
const libraryOptions = computed$3(() => [...new Set(items.value.map(it => it.library_name || (it.type === 'Series' ? '剧集库' : '电影库')))].sort());
computed$3(() => {
  let wash = 0, skip = 0;
  for (const it of items.value) {
    if (skipped.value.has(it.item_id)) skip++;
    else if (washMap.value[it.item_id]) wash++;
  }
  return { wash, keep: items.value.length - wash - skip, skip }
});
const washInfo = computed$3(() => selected.value ? washMap.value[selected.value.item_id] : null);
computed$3(() => Array.isArray(washInfo.value?.levels) ? washInfo.value.levels : []);
const isBad = it => !!(it && washMap.value[it.item_id]);
const isSkip = it => !!(it && skipped.value.has(it.item_id));

function toggleGroup(lib) {
  const s = new Set(collapsed.value);
  if (s.has(lib)) s.delete(lib); else s.add(lib);
  collapsed.value = s;
}
function selectItem(it) {
  selected.value = it;
  agg.value = null;
  versionIdx.value = 0;
  seasonIdx.value = 0;
  expandedEp.value = '';
  streamsOpen.value = true;
  poster.value = '';
  backdrop.value = '';
  logo.value = '';
  loadAggregate(it);
}
async function loadAggregate(it) {
  if (!it) return
  loadingAgg.value = true;
  try {
    const body = { server_id: serverSkey.value, item_id: it.item_id };
    if (it.type === 'Series') body.series_id = it.item_id;
    let r = await api.post(props.api, '/aggregate', body);
    if (it.type === 'Series' && !(r?.seasons || []).some(s => (s.episodes || []).length)) {
      try {
        const er = await api.post(props.api, '/items', { server_id: serverSkey.value, series_id: it.item_id, size: 100 });
        const eps = (er?.items || []).filter(e => e.type === 'Episode');
        const map = {};
        for (const e of eps) {
          const sn = e.season_no || 0;
          map[sn] = map[sn] || { season_no: sn, episodes: [] };
          map[sn].episodes.push(e);
        }
        r = { ...(r || {}), seasons: Object.values(map) };
      } catch (e) { /* keep aggregate */ }
    }
    agg.value = r || null;
    if (it.type === 'Series') {
      expandedEp.value = '';
    }
    loadImages(it);
  } catch (e) { emit('notify', e.message || '详情加载失败'); }
  finally { loadingAgg.value = false; }
}
async function loadImages(it) {
  let posterUrl = '';
  try {
    const p = await api.post(props.api, '/poster', { server_id: serverSkey.value, item_id: it.item_id, image_type: 'Primary', max_width: 300, max_height: 450 });
    posterUrl = p?.data_url || '';
    poster.value = posterUrl;
  } catch (e) { poster.value = ''; }
  try {
    const b = await api.post(props.api, '/poster', { server_id: serverSkey.value, item_id: it.item_id, image_type: 'Backdrop', max_width: 900, max_height: 506 });
    const bUrl = b?.data_url || '';
    backdrop.value = bUrl && bUrl !== posterUrl ? bUrl : '';
  } catch (e) { backdrop.value = ''; }
  if (!backdrop.value) {
    try {
      const th = await api.post(props.api, '/poster', { server_id: serverSkey.value, item_id: it.item_id, image_type: 'Thumb', max_width: 900, max_height: 506 });
      const thUrl = th?.data_url || '';
      if (thUrl && thUrl !== posterUrl) backdrop.value = thUrl;
    } catch (e) { /* no thumb */ }
  }
  try {
    const l = await api.post(props.api, '/poster', { server_id: serverSkey.value, item_id: it.item_id, image_type: 'Logo', max_width: 360, max_height: 100 });
    logo.value = l?.data_url || '';
  } catch (e) { logo.value = ''; }
}

function toggleSkip(it) {
  const s = new Set(skipped.value);
  if (s.has(it.item_id)) s.delete(it.item_id); else s.add(it.item_id);
  skipped.value = s;
}

/* ── subscribe ── */
function openSubscribe() {
  if (!selected.value) return
  subKeyword.value = titleOf(selected.value);
  const eps = selected.value.type === 'Series' ? (seasons.value || []).reduce((n, s) => n + (s.eps?.length || 0), 0) : 1;
  subForm.value = { total_episode: eps, start_episode: 0, quality: '', resolution: '', effect: '', site: '', downloader: '', save_path: '', wash: true, best_version_full: false, search_imdbid: true, include: '', exclude: '', filter_groups: '', episode_group: '', season: '', media_category: '', custom_words: '' };
  subTab.value = 'basic';
  subScope.value = 'season';
  showSub.value = true;
}
async function confirmSubscribe() {
  if (!selected.value) return
  submitting.value = true;
  try {
    const body = { server_id: serverSkey.value, item_id: selected.value.item_id, ...subForm.value };
    if (selected.value.type === 'Series') {
      if (subScope.value === 'series') {
        body.seasons = (seasons.value || []).map(s => ({ season: s.no, total: s.eps.length, episodes: s.eps.map(e => e.episode_no) }));
      } else if (currentSeason.value) {
        body.seasons = [{ season: currentSeason.value.no, total: currentSeason.value.eps.length, episodes: currentSeason.value.eps.filter(epBad).map(e => e.episode_no) }];
      }
    }
    const r = await api.post(props.api, '/subscribe', body);
    emit('notify', r?.message || '已添加订阅');
    showSub.value = false;
    emit('action');
  } catch (e) { emit('notify', e.message || '订阅失败'); }
  finally { submitting.value = false; }
}

/* ── library rules ── */
const ruleOptions = computed$3(() => ruleGroups.value.map(g => ({ title: g.name || g.rule || g, value: g.rule || g.name || g })));
function emptyCustom() {
  return {
    resolution: 'any', fps: 0, hdr: 'any', audio: 'any', min_bitrate: 0, zh_sub: false,
    sub_format: 'any', channels: 'any', codec: 'any', audio_codec: 'any',
    match_mode: 'params', file_include: '', file_exclude: '', file_ext: '', file_regex: '',
  }
}
function libCfg(name) {
  let v = libRules.value[name];
  if (typeof v === 'string') v = { mode: 'mp', rule: v };
  if (!v || typeof v !== 'object') v = { mode: 'global' };
  if (!v.mode) v.mode = 'global';
  if (!v.custom || typeof v.custom !== 'object') v.custom = emptyCustom();
  else {
    const def = emptyCustom();
    for (const k in def) if (!(k in v.custom)) v.custom[k] = def[k];
  }
  libRules.value[name] = v;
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
  const c = libCfg(activeLib.value).custom || {};
  const nz = (v, fallback) => (v && v !== 'any' ? v : fallback);
  const legacyAudio = String(c.audio || 'any');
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
  };
}
function switchLib(name) {
  activeLib.value = name;
  const c = libCfg(name).custom || {};
  libMatchMode.value = c.match_mode === 'filename' ? 'filename' : 'params';
  loadDraft();
}
const activeLibCfg = computed$3(() => {
  const v = activeLib.value ? libRules.value[activeLib.value] : null;
  return v && typeof v === 'object' ? v : { mode: 'custom', rule: '', custom: emptyCustom() }
});
function applyDraft() {
  if (!activeLib.value) return
  const d = ruleDraft.value;
  const v = libCfg(activeLib.value);
  if (v.mode !== 'mp') v.mode = 'custom';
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
  };
}
const ruleSummary = computed$3(() => {
  const d = ruleDraft.value;
  if (libMatchMode.value === 'filename') {
    const bits = [];
    if (d.fileInclude) bits.push(`含 ${d.fileInclude}`);
    if (d.fileExclude) bits.push(`排除 ${d.fileExclude}`);
    if (d.fileExt) bits.push(`扩展名 ${d.fileExt}`);
    if (d.fileRegex) bits.push('正则');
    return bits.length ? bits.join(' · ') : '未设置文件名规则（不做筛选）'
  }
  const cfg = activeLib.value ? libRules.value[activeLib.value] : null;
  if (cfg && cfg.mode === 'mp') return `MP 规则组：${cfg.rule || '跟随全局'} · 取第 1 优先`
  const bits = [];
  if (d.resolution !== '不限') bits.push(d.resolution + '画质');
  if (Number(d.fps) > 0) bits.push(d.fps + '帧率');
  if (d.hdr !== '不限') bits.push(d.hdr + '动态范围');
  if (d.audioCodec !== '不限') bits.push(d.audioCodec);
  if (d.channels !== '不限') bits.push(d.channels + '声道');
  if (Number(d.minBitrate) > 0) bits.push('≥' + d.minBitrate + ' Mbps');
  if (d.zhSub === '必须') bits.push('中字');
  if (d.subFormat !== '不限') bits.push(d.subFormat + '字幕');
  if (d.codec !== '不限') bits.push(d.codec);
  return bits.length ? '目标：' + bits.join(' · ') : '未设置参数（不做筛选）'
});
async function openLibRules() {
  try {
    const [cfg, rules] = await Promise.all([api.get(props.api, '/config'), api.get(props.api, '/wash_rules')]);
    const raw = cfg?.library_rules || {};
    const norm = {};
    for (const k in raw) {
      const v = raw[k];
      norm[k] = typeof v === 'string'
        ? { mode: 'mp', rule: v, custom: { ...emptyCustom(), match_mode: 'params' } }
        : { mode: v?.mode || 'global', rule: v?.rule || '', custom: { ...emptyCustom(), ...(v?.custom || {}) } };
    }
    libRules.value = norm;
    ruleGroups.value = rules?.all || rules?.rules || [];
    const first = selected.value?.library_name || libraryOptions.value[0] || '';
    activeLib.value = first;
    if (first) {
      const _c = libCfg(first).custom || {};
      libMatchMode.value = _c.match_mode === 'filename' ? 'filename' : 'params';
      loadDraft();
    }
    showLibRules.value = true;
  } catch (e) { emit('notify', e.message || '洗版规则读取失败'); }
}
async function saveTarget() {
  if (!selected.value) return
  const lib = selected.value.library_name || (selected.value.type === 'Series' ? '剧集库' : '电影库');
  const f = targetForm.value;
  const next = { ...(libRules.value || {}) };
  next[lib] = {
    mode: 'custom',
    custom: {
      resolution: f.maxOnly1080 ? '1080p' : (f.maxRes === 'auto' ? 'any' : f.maxRes),
      min_bitrate: Number(f.minBitrate) || 0,
      zh_sub: !!f.zhSub,
      audio: f.audio || 'any',
    },
  };
  try {
    await api.post(props.api, '/config', { library_rules: next });
    libRules.value = next;
    showTarget.value = false;
    emit('notify', '洗版目标已保存，正在重新判定');
    await runWash();
  } catch (e) { emit('notify', e.message || '保存失败'); }
}
async function saveLibRules() {
  try {
    applyDraft();
    await api.post(props.api, '/config', { library_rules: libRules.value });
    showLibRules.value = false;
    emit('notify', '洗版规则已保存');
    runWash();
  } catch (e) { emit('notify', e.message || '保存失败'); }
}

const currentRule = computed$3(() => {
  const lib = selected.value?.library_name || (selected.value?.type === 'Series' ? '剧集库' : '电影库');
  const lr = libraryRules.value[lib];
  return lr && typeof lr === 'object' ? lr : null
});
const targetChips = computed$3(() => {
  const x = selected.value?.type === 'Movie' ? currentVersion.value : currentSeason.value?.eps?.[0];
  if (!x) return []
  const lr = currentRule.value;
  if (!lr) return []
  if (lr.mode === 'mp') {
    const expr = firstLevelExpr(lr.rule || '');
    if (!expr) return [{ label: '跟随全局', ok: true }]
    const tags = itemTags(x);
    const chips = atomsOf(expr).map(a => ({ label: a, ok: tags.has(normAtom(a)) }));
    return chips
  }
  if (lr.mode === 'global') return [{ label: '跟随全局', ok: true }]
  const c = lr.custom || {};
  const out = [];
  const rank = { '480p': 0, '720p': 1, '1080p': 2, '2160p': 3 };
  if (c.resolution && c.resolution !== 'any') out.push({ label: `${c.resolution}画质`, ok: (rank[resOf(x)] ?? -1) >= (rank[c.resolution] ?? 0) });
  if (Number(c.fps) > 0) out.push({ label: `${c.fps}帧率`, ok: Number(x?.v_fps || videoOf(x).fps || 0) + 0.5 >= Number(c.fps) });
  if (c.hdr && c.hdr !== 'any') out.push({ label: `${c.hdr}动态范围`, ok: hdrNorm(hdrOf(x)) === hdrNorm(c.hdr) });
  if (c.audio_codec && c.audio_codec !== 'any') out.push({ label: c.audio_codec, ok: audioOf(x).some(a => audioCodecMatch(c.audio_codec, a)) });
  if (c.channels && c.channels !== 'any') out.push({ label: `${c.channels}声道`, ok: audioOf(x).some(a => channelMatch(c.channels, a)) });
  else if (c.audio && c.audio !== 'any') {
    const label = c.audio === 'atmos' ? 'Atmos' : c.audio === '71' ? '7.1声道' : '5.1声道';
    const ok = c.audio === 'atmos'
      ? audioOf(x).some(a => a.atmos)
      : audioOf(x).some(a => channelMatch(c.audio === '71' ? '7.1' : '5.1', a));
    out.push({ label, ok });
  }
  if (Number(c.min_bitrate) > 0) out.push({ label: `≥${c.min_bitrate}Mbps`, ok: Number(x?.avg_bitrate || 0) >= Number(c.min_bitrate) * 1e6 });
  if (c.zh_sub) out.push({ label: '中字', ok: zhSubs(x).length > 0 || Number(x?.has_zh_sub || 0) > 0 });
  if (c.sub_format && c.sub_format !== 'any') out.push({ label: c.sub_format, ok: subsOf(x).some(s => subFormatMatch(c.sub_format, s)) });
  if (c.codec && c.codec !== 'any') out.push({ label: c.codec, ok: String(codecOf(x)).toUpperCase() === String(c.codec).toUpperCase() });
  return out
});
const targetHint = computed$3(() => {
  if (!selected.value) return ''
  if (isSkip(selected.value)) return '已跳过'
  return isBad(selected.value) ? '不正常' : '正常'
});
const status = computed$3(() => {
  if (!selected.value) return { cls: '', label: '未选择', detail: '' }
  if (isSkip(selected.value)) return { cls: 'skip', label: '已跳过', detail: '不参与洗版' }
  if (isBad(selected.value)) return { cls: 'wash', label: '需洗', detail: (washInfo.value?.reasons || []).slice(0, 2).join(' · ') }
  return { cls: 'keep', label: '达标', detail: '按当前规则达标' }
});

onMounted$3(async () => { await ensureServer(); await runWash(); await load(); });
onUnmounted(() => {
  if (scanTimer) clearInterval(scanTimer);
  if (scanTimeout) clearTimeout(scanTimeout);
  scanTimer = null;
  scanTimeout = null;
});

return (_ctx, _cache) => {
  return (_openBlock$3(), _createElementBlock$3("div", _hoisted_1$3, [
    _createElementVNode$3("div", _hoisted_2$3, [
      _createElementVNode$3("div", _hoisted_3$3, [
        _cache[73] || (_cache[73] = _createTextVNode$2("媒体库 ", -1)),
        _createElementVNode$3("span", null, _toDisplayString$3(total.value), 1)
      ]),
      (mobileDetail.value)
        ? (_openBlock$3(), _createElementBlock$3("button", {
            key: 0,
            type: "button",
            class: "mobile-back",
            onClick: backToMobileList
          }, [...(_cache[74] || (_cache[74] = [
            _createTextVNode$2("‹ ", -1),
            _createElementVNode$3("span", null, "媒体库", -1)
          ]))]))
        : _createCommentVNode$3("", true),
      _createElementVNode$3("div", _hoisted_4$3, [
        _createElementVNode$3("button", {
          class: "mini-select",
          onClick: openLibRules
        }, [
          _createVNode(_sfc_main$8, { name: "target" }),
          _cache[75] || (_cache[75] = _createTextVNode$2("洗版规则", -1))
        ]),
        _createElementVNode$3("button", {
          class: "scan-btn",
          disabled: scanning.value,
          onClick: startScan
        }, [
          _createVNode(_sfc_main$8, { name: "scan" }),
          _cache[76] || (_cache[76] = _createTextVNode$2("扫描", -1))
        ], 8, _hoisted_5$3),
        _createElementVNode$3("button", {
          class: "mini-select",
          onClick: clearDatabase
        }, [
          _createVNode(_sfc_main$8, { name: "refresh" }),
          _cache[77] || (_cache[77] = _createTextVNode$2("重置库", -1))
        ]),
        _createElementVNode$3("div", {
          class: "icon-btn",
          onClick: load
        }, [
          _createVNode(_sfc_main$8, { name: "refresh" })
        ])
      ])
    ]),
    _createElementVNode$3("div", _hoisted_6$3, [
      _createElementVNode$3("section", {
        class: _normalizeClass$3(["pane list-pane", { 'mobile-hidden': mobileDetail.value }])
      }, [
        _createElementVNode$3("div", _hoisted_7$3, [
          _createElementVNode$3("div", _hoisted_8$3, [
            _createElementVNode$3("label", _hoisted_9$3, [
              _createVNode(_sfc_main$8, { name: "search" }),
              _withDirectives$1(_createElementVNode$3("input", {
                "onUpdate:modelValue": _cache[0] || (_cache[0] = $event => ((search).value = $event)),
                type: "text",
                placeholder: "搜索电影 / 剧集…"
              }, null, 512), [
                [_vModelText$1, search.value]
              ]),
              (search.value)
                ? (_openBlock$3(), _createElementBlock$3("button", {
                    key: 0,
                    type: "button",
                    class: "search-clear",
                    onMousedown: _cache[1] || (_cache[1] = _withModifiers($event => (search.value = ''), ["prevent"]))
                  }, "×", 32))
                : _createCommentVNode$3("", true)
            ]),
            _createElementVNode$3("button", {
              class: "filter-toggle",
              "aria-expanded": filterOpen.value ? 'true' : 'false',
              onClick: _cache[2] || (_cache[2] = _withModifiers($event => (filterOpen.value = !filterOpen.value), ["stop"]))
            }, [
              _createVNode(_sfc_main$8, {
                name: "chev",
                class: _normalizeClass$3({ up: filterOpen.value })
              }, null, 8, ["class"])
            ], 8, _hoisted_10$3)
          ]),
          (filterOpen.value)
            ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_11$3, [
                _createElementVNode$3("div", _hoisted_12$3, [
                  _cache[78] || (_cache[78] = _createElementVNode$3("span", { class: "fp-label" }, "类型", -1)),
                  _createElementVNode$3("button", {
                    class: _normalizeClass$3(["fp-chip", { on: !typeFilter.value }]),
                    onClick: _cache[3] || (_cache[3] = $event => (typeFilter.value = ''))
                  }, "全部", 2),
                  _createElementVNode$3("button", {
                    class: _normalizeClass$3(["fp-chip", { on: typeFilter.value === 'Movie' }]),
                    onClick: _cache[4] || (_cache[4] = $event => (typeFilter.value = 'Movie'))
                  }, "电影", 2),
                  _createElementVNode$3("button", {
                    class: _normalizeClass$3(["fp-chip", { on: typeFilter.value === 'Series' }]),
                    onClick: _cache[5] || (_cache[5] = $event => (typeFilter.value = 'Series'))
                  }, "剧集", 2)
                ]),
                _createElementVNode$3("div", _hoisted_13$3, [
                  _cache[79] || (_cache[79] = _createElementVNode$3("span", { class: "fp-label" }, "状态", -1)),
                  _createElementVNode$3("button", {
                    class: _normalizeClass$3(["fp-chip", { on: statusFilter.value === 'all' }]),
                    onClick: _cache[6] || (_cache[6] = $event => (statusFilter.value = 'all'))
                  }, "全部", 2),
                  _createElementVNode$3("button", {
                    class: _normalizeClass$3(["fp-chip wash", { on: statusFilter.value === 'wash' }]),
                    onClick: _cache[7] || (_cache[7] = $event => (statusFilter.value = 'wash'))
                  }, "需洗", 2),
                  _createElementVNode$3("button", {
                    class: _normalizeClass$3(["fp-chip ok", { on: statusFilter.value === 'keep' }]),
                    onClick: _cache[8] || (_cache[8] = $event => (statusFilter.value = 'keep'))
                  }, "正常", 2),
                  _createElementVNode$3("button", {
                    class: _normalizeClass$3(["fp-chip", { on: statusFilter.value === 'skip' }]),
                    onClick: _cache[9] || (_cache[9] = $event => (statusFilter.value = 'skip'))
                  }, "跳过", 2)
                ])
              ]))
            : _createCommentVNode$3("", true)
        ]),
        _createElementVNode$3("div", _hoisted_14$2, [
          (loading.value)
            ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_15$2, "加载中…"))
            : (!Object.keys(groups.value).length)
              ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_16$2, _toDisplayString$3(statusFilter.value === 'wash' ? '没有需洗条目，可切换状态筛选' : '没有匹配的条目'), 1))
              : _createCommentVNode$3("", true),
          (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(groups.value, (list, lib) => {
            return (_openBlock$3(), _createElementBlock$3(_Fragment$3, { key: lib }, [
              _createElementVNode$3("div", {
                class: "group-head",
                onClick: $event => (toggleGroup(lib))
              }, [
                _createVNode(_sfc_main$8, {
                  name: list[0]?.type === 'Series' ? 'tv' : 'film',
                  class: "gicon"
                }, null, 8, ["name"]),
                _createElementVNode$3("span", null, _toDisplayString$3(lib), 1),
                _createElementVNode$3("span", _hoisted_18$1, _toDisplayString$3(list.length), 1)
              ], 8, _hoisted_17$2),
              (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(list, (it) => {
                return _withDirectives$1((_openBlock$3(), _createElementBlock$3("div", {
                  key: it.item_id,
                  class: _normalizeClass$3(["item", { on: selected.value?.item_id === it.item_id }]),
                  onClick: $event => (showMobileDetail(it))
                }, [
                  _createElementVNode$3("span", {
                    class: _normalizeClass$3(["qdot", isSkip(it) ? 'skip' : isBad(it) ? 'bad' : 'good'])
                  }, null, 2),
                  _createElementVNode$3("div", _hoisted_20, [
                    _createElementVNode$3("div", _hoisted_21, _toDisplayString$3(titleOf(it)), 1)
                  ]),
                  _createElementVNode$3("button", {
                    class: _normalizeClass$3(["skip-btn", { on: isSkip(it) }]),
                    onClick: _withModifiers($event => (toggleSkip(it)), ["stop"])
                  }, _toDisplayString$3(isSkip(it) ? '↺' : '⊘'), 11, _hoisted_22)
                ], 10, _hoisted_19)), [
                  [_vShow, !collapsed.value.has(lib)]
                ])
              }), 128))
            ], 64))
          }), 128))
        ])
      ], 2),
      _createElementVNode$3("section", {
        class: _normalizeClass$3(["pane detail-pane", { 'mobile-active': mobileDetail.value }])
      }, [
        (!selected.value)
          ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_23, "选择左侧条目查看详情"))
          : (_openBlock$3(), _createElementBlock$3(_Fragment$3, { key: 1 }, [
              _createElementVNode$3("header", _hoisted_24, [
                (backdrop.value)
                  ? (_openBlock$3(), _createElementBlock$3("img", {
                      key: 0,
                      class: "hero-bg",
                      src: backdrop.value,
                      alt: ""
                    }, null, 8, _hoisted_25))
                  : _createCommentVNode$3("", true),
                _cache[80] || (_cache[80] = _createElementVNode$3("div", { class: "hero-shade" }, null, -1)),
                _createElementVNode$3("div", _hoisted_26, [
                  _createElementVNode$3("div", _hoisted_27, [
                    (poster.value)
                      ? (_openBlock$3(), _createElementBlock$3("img", {
                          key: 0,
                          src: poster.value,
                          alt: ""
                        }, null, 8, _hoisted_28))
                      : (_openBlock$3(), _createElementBlock$3("span", _hoisted_29, _toDisplayString$3(titleOf(selected.value)[0]), 1))
                  ]),
                  _createElementVNode$3("div", _hoisted_30, [
                    _createElementVNode$3("div", _hoisted_31, _toDisplayString$3(titleOf(selected.value)), 1),
                    (logo.value)
                      ? (_openBlock$3(), _createElementBlock$3("img", {
                          key: 0,
                          class: "hero-logo",
                          src: logo.value,
                          alt: ""
                        }, null, 8, _hoisted_32))
                      : _createCommentVNode$3("", true)
                  ]),
                  _createElementVNode$3("div", _hoisted_33, [
                    _createElementVNode$3("div", {
                      class: "icon-ghost",
                      onClick: _cache[10] || (_cache[10] = $event => (loadAggregate(selected.value)))
                    }, [
                      _createVNode(_sfc_main$8, { name: "refresh" })
                    ])
                  ])
                ])
              ]),
              (selected.value.type === 'Movie' && versionSource.value.length > 1)
                ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_34, [
                    _cache[81] || (_cache[81] = _createElementVNode$3("span", { class: "ver-label" }, "版本", -1)),
                    (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(versionSource.value, (v, i) => {
                      return (_openBlock$3(), _createElementBlock$3("button", {
                        key: i,
                        class: _normalizeClass$3(["ver-btn", { on: versionIdx.value === i }]),
                        onClick: $event => (versionIdx.value = i)
                      }, _toDisplayString$3(v.name || '版本 ' + (i + 1)) + " · " + _toDisplayString$3(resOf(v)) + " · " + _toDisplayString$3(fmtSize(sizeOf(v))), 11, _hoisted_35))
                    }), 128)),
                    _cache[82] || (_cache[82] = _createElementVNode$3("span", { class: "ver-hint" }, "切换后参数联动", -1))
                  ]))
                : _createCommentVNode$3("", true),
              _createElementVNode$3("div", _hoisted_36, [
                _createElementVNode$3("div", {
                  class: _normalizeClass$3(["status-bar", status.value.cls])
                }, [
                  _createElementVNode$3("span", _hoisted_37, [
                    _cache[83] || (_cache[83] = _createElementVNode$3("i", { class: "status-dot" }, null, -1)),
                    _createTextVNode$2(_toDisplayString$3(status.value.label), 1)
                  ]),
                  (isBad(selected.value))
                    ? (_openBlock$3(), _createElementBlock$3("button", {
                        key: 0,
                        class: "why-btn",
                        title: (washInfo.value?.reasons || []).join('\n'),
                        onClick: _cache[11] || (_cache[11] = $event => (emit('notify', (washInfo.value?.reasons || []).join(' · ') || '按当前规则不达标')))
                      }, "!", 8, _hoisted_38))
                    : _createCommentVNode$3("", true),
                  _createElementVNode$3("button", {
                    class: "skip-link",
                    onClick: _cache[12] || (_cache[12] = $event => (toggleSkip(selected.value)))
                  }, _toDisplayString$3(isSkip(selected.value) ? '取消跳过' : '跳过'), 1),
                  _createElementVNode$3("div", _hoisted_39, [
                    (!isSkip(selected.value))
                      ? (_openBlock$3(), _createElementBlock$3("button", {
                          key: 0,
                          class: "btn btn-primary",
                          disabled: submitting.value,
                          onClick: openSubscribe
                        }, [
                          _createVNode(_sfc_main$8, { name: "plus" }),
                          _createTextVNode$2(_toDisplayString$3(selected.value.type === 'Series' ? '订阅缺失季' : '订阅洗版'), 1)
                        ], 8, _hoisted_40))
                      : _createCommentVNode$3("", true)
                  ])
                ], 2),
                _createElementVNode$3("div", _hoisted_41, [
                  _cache[84] || (_cache[84] = _createElementVNode$3("b", null, "目标规则", -1)),
                  (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(targetChips.value, (c) => {
                    return (_openBlock$3(), _createElementBlock$3("span", {
                      key: c.label,
                      class: _normalizeClass$3(["tchip", c.ok ? 'ok' : 'bad'])
                    }, [
                      _createElementVNode$3("i", _hoisted_42, _toDisplayString$3(c.ok ? '☑' : '☒'), 1),
                      _createTextVNode$2(_toDisplayString$3(c.label), 1)
                    ], 2))
                  }), 128)),
                  (!targetChips.value.length)
                    ? (_openBlock$3(), _createElementBlock$3("span", _hoisted_43, "未设置目标"))
                    : _createCommentVNode$3("", true),
                  _createElementVNode$3("span", {
                    class: _normalizeClass$3(["target-hint", { ok: targetHint.value === '正常', bad: targetHint.value === '不正常' }])
                  }, _toDisplayString$3(targetHint.value), 3)
                ]),
                (selected.value.type === 'Movie' && currentVersion.value)
                  ? (_openBlock$3(), _createElementBlock$3(_Fragment$3, { key: 0 }, [
                      _createElementVNode$3("div", _hoisted_44, [
                        _cache[85] || (_cache[85] = _createElementVNode$3("div", { class: "card-head" }, [
                          _createElementVNode$3("div", { class: "card-title" }, [
                            _createElementVNode$3("span", { class: "bar" }),
                            _createTextVNode$2("视频参数")
                          ])
                        ], -1)),
                        _createElementVNode$3("div", _hoisted_45, [
                          (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(movieTiles(currentVersion.value), (t) => {
                            return (_openBlock$3(), _createElementBlock$3("div", {
                              key: t.l,
                              class: "tile"
                            }, [
                              _createElementVNode$3("div", _hoisted_46, [
                                _createVNode(_sfc_main$8, {
                                  name: t.i,
                                  class: _normalizeClass$3(t.c)
                                }, null, 8, ["name", "class"]),
                                _createTextVNode$2(_toDisplayString$3(t.l), 1)
                              ]),
                              _createElementVNode$3("div", _hoisted_47, [
                                _createTextVNode$2(_toDisplayString$3(t.v), 1),
                                (t.s)
                                  ? (_openBlock$3(), _createElementBlock$3("small", _hoisted_48, _toDisplayString$3(t.s), 1))
                                  : _createCommentVNode$3("", true)
                              ])
                            ]))
                          }), 128))
                        ]),
                        _createElementVNode$3("div", _hoisted_49, [
                          (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(videoParams(currentVersion.value), (p) => {
                            return (_openBlock$3(), _createElementBlock$3("div", {
                              key: p.k,
                              class: "video-spec"
                            }, [
                              _createElementVNode$3("span", null, _toDisplayString$3(p.k), 1),
                              _createElementVNode$3("b", null, _toDisplayString$3(p.v), 1)
                            ]))
                          }), 128))
                        ])
                      ]),
                      _createElementVNode$3("div", _hoisted_50, [
                        _createElementVNode$3("div", _hoisted_51, [
                          _cache[86] || (_cache[86] = _createElementVNode$3("div", { class: "card-title" }, [
                            _createElementVNode$3("span", { class: "bar" }),
                            _createTextVNode$2("音轨 / 字幕 / 附件")
                          ], -1)),
                          _createElementVNode$3("div", _hoisted_52, _toDisplayString$3(audioOf(currentVersion.value).length) + " 音轨 · " + _toDisplayString$3(subsOf(currentVersion.value).length) + " 字幕 · " + _toDisplayString$3(attachmentsOf(currentVersion.value).length) + " 附件", 1)
                        ]),
                        _createElementVNode$3("div", _hoisted_53, [
                          _createVNode(StreamTracks, {
                            audio: audioOf(currentVersion.value),
                            subs: subsOf(currentVersion.value),
                            attachments: attachmentsOf(currentVersion.value)
                          }, null, 8, ["audio", "subs", "attachments"])
                        ])
                      ]),
                      _createElementVNode$3("div", _hoisted_54, [
                        _createVNode(_sfc_main$8, { name: "folder" }),
                        _createElementVNode$3("span", null, _toDisplayString$3(pathOf(currentVersion.value)), 1)
                      ])
                    ], 64))
                  : (selected.value.type === 'Series')
                    ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_55, [
                        _createElementVNode$3("div", _hoisted_56, [
                          _cache[87] || (_cache[87] = _createElementVNode$3("div", { class: "card-title" }, [
                            _createElementVNode$3("span", { class: "bar" }),
                            _createTextVNode$2("剧集明细")
                          ], -1)),
                          _createElementVNode$3("div", _hoisted_57, "第 " + _toDisplayString$3(currentSeason.value?.no) + " 季 · " + _toDisplayString$3(currentSeason.value?.eps?.length) + " 集", 1)
                        ]),
                        _createElementVNode$3("div", _hoisted_58, [
                          (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(seasons.value, (s, i) => {
                            return (_openBlock$3(), _createElementBlock$3("button", {
                              key: s.no,
                              class: _normalizeClass$3(["season-tab", { on: seasonIdx.value === i }]),
                              onClick: $event => {seasonIdx.value = i; epFilter.value = 'all'; epSearch.value = '';}
                            }, [
                              _createTextVNode$2("第 " + _toDisplayString$3(s.no) + " 季", 1),
                              _createElementVNode$3("span", null, _toDisplayString$3(s.eps.length) + " 集", 1)
                            ], 10, _hoisted_59))
                          }), 128))
                        ]),
                        _createElementVNode$3("div", _hoisted_60, [
                          _createElementVNode$3("label", _hoisted_61, [
                            _createVNode(_sfc_main$8, { name: "search" }),
                            _withDirectives$1(_createElementVNode$3("input", {
                              "onUpdate:modelValue": _cache[13] || (_cache[13] = $event => ((epSearch).value = $event)),
                              placeholder: "搜索本季集数 / 标题…"
                            }, null, 512), [
                              [_vModelText$1, epSearch.value]
                            ]),
                            (epSearch.value)
                              ? (_openBlock$3(), _createElementBlock$3("button", {
                                  key: 0,
                                  onMousedown: _cache[14] || (_cache[14] = _withModifiers($event => (epSearch.value = ''), ["prevent"]))
                                }, "×", 32))
                              : _createCommentVNode$3("", true)
                          ]),
                          _createElementVNode$3("button", {
                            class: "filter-toggle",
                            "aria-expanded": epFilterOpen.value ? 'true' : 'false',
                            onClick: _cache[15] || (_cache[15] = _withModifiers($event => (epFilterOpen.value = !epFilterOpen.value), ["stop"]))
                          }, [
                            _createVNode(_sfc_main$8, {
                              name: "chev",
                              class: _normalizeClass$3({ up: epFilterOpen.value })
                            }, null, 8, ["class"])
                          ], 8, _hoisted_62)
                        ]),
                        (epFilterOpen.value)
                          ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_63, [
                              _createElementVNode$3("div", _hoisted_64, [
                                _cache[88] || (_cache[88] = _createElementVNode$3("span", { class: "fp-label" }, "状态", -1)),
                                _createElementVNode$3("button", {
                                  class: _normalizeClass$3(["fp-chip", { on: epFilter.value === 'all' }]),
                                  onClick: _cache[16] || (_cache[16] = $event => (epFilter.value = 'all'))
                                }, "全部 " + _toDisplayString$3(currentSeason.value?.eps?.length || 0), 3),
                                _createElementVNode$3("button", {
                                  class: _normalizeClass$3(["fp-chip wash", { on: epFilter.value === 'wash' }]),
                                  onClick: _cache[17] || (_cache[17] = $event => (epFilter.value = 'wash'))
                                }, "需洗 " + _toDisplayString$3(seasonWashCount.value), 3),
                                _createElementVNode$3("button", {
                                  class: _normalizeClass$3(["fp-chip ok", { on: epFilter.value === 'ok' }]),
                                  onClick: _cache[18] || (_cache[18] = $event => (epFilter.value = 'ok'))
                                }, "正常 " + _toDisplayString$3(seasonOkCount.value), 3)
                              ])
                            ]))
                          : _createCommentVNode$3("", true),
                        _createElementVNode$3("div", _hoisted_65, [
                          (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(filteredEps.value, (ep) => {
                            return (_openBlock$3(), _createElementBlock$3("div", {
                              key: ep.id,
                              class: _normalizeClass$3(["ep", { expanded: expandedEp.value === ep.id }]),
                              onClick: $event => (expandedEp.value = expandedEp.value === ep.id ? '' : ep.id)
                            }, [
                              _createElementVNode$3("div", _hoisted_67, [
                                _createElementVNode$3("span", _hoisted_68, "第 " + _toDisplayString$3(ep.episode_no) + " 集", 1),
                                _createElementVNode$3("span", _hoisted_69, _toDisplayString$3(ep.title || ''), 1),
                                _createElementVNode$3("span", {
                                  class: _normalizeClass$3(["qdot", epBad(ep) ? 'bad' : 'good'])
                                }, null, 2),
                                _createElementVNode$3("span", _hoisted_70, [
                                  _createVNode(_sfc_main$8, {
                                    name: "chev",
                                    class: _normalizeClass$3({ up: expandedEp.value === ep.id })
                                  }, null, 8, ["class"])
                                ])
                              ]),
                              (expandedEp.value !== ep.id)
                                ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_71, [
                                    _createElementVNode$3("span", _hoisted_72, _toDisplayString$3(resOf(ep)), 1),
                                    _createElementVNode$3("span", _hoisted_73, _toDisplayString$3(hdrShort(hdrOf(ep))), 1),
                                    _createElementVNode$3("span", _hoisted_74, _toDisplayString$3(codecOf(ep)), 1),
                                    _createElementVNode$3("span", _hoisted_75, _toDisplayString$3(fmtRate(ep.avg_bitrate)), 1),
                                    _createElementVNode$3("span", _hoisted_76, _toDisplayString$3(audioOf(ep).length) + " 音轨 · " + _toDisplayString$3(chText(ep)), 1),
                                    _createElementVNode$3("span", _hoisted_77, _toDisplayString$3(subsOf(ep).length) + " 字幕", 1)
                                  ]))
                                : _createCommentVNode$3("", true),
                              (expandedEp.value === ep.id)
                                ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_78, [
                                    _createElementVNode$3("div", _hoisted_79, [
                                      _cache[89] || (_cache[89] = _createElementVNode$3("div", { class: "card-head" }, [
                                        _createElementVNode$3("div", { class: "card-title" }, [
                                          _createElementVNode$3("span", { class: "bar" }),
                                          _createTextVNode$2("视频参数")
                                        ])
                                      ], -1)),
                                      _createElementVNode$3("div", _hoisted_80, [
                                        (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(movieTiles(ep), (t) => {
                                          return (_openBlock$3(), _createElementBlock$3("div", {
                                            key: t.l,
                                            class: "tile"
                                          }, [
                                            _createElementVNode$3("div", _hoisted_81, [
                                              _createVNode(_sfc_main$8, {
                                                name: t.i,
                                                class: _normalizeClass$3(t.c)
                                              }, null, 8, ["name", "class"]),
                                              _createTextVNode$2(_toDisplayString$3(t.l), 1)
                                            ]),
                                            _createElementVNode$3("div", _hoisted_82, [
                                              _createTextVNode$2(_toDisplayString$3(t.v), 1),
                                              (t.s)
                                                ? (_openBlock$3(), _createElementBlock$3("small", _hoisted_83, _toDisplayString$3(t.s), 1))
                                                : _createCommentVNode$3("", true)
                                            ])
                                          ]))
                                        }), 128))
                                      ]),
                                      _createElementVNode$3("div", _hoisted_84, [
                                        (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(videoParams(ep), (p) => {
                                          return (_openBlock$3(), _createElementBlock$3("div", {
                                            key: p.k,
                                            class: "video-spec"
                                          }, [
                                            _createElementVNode$3("span", null, _toDisplayString$3(p.k), 1),
                                            _createElementVNode$3("b", null, _toDisplayString$3(p.v), 1)
                                          ]))
                                        }), 128))
                                      ])
                                    ]),
                                    _createElementVNode$3("div", _hoisted_85, [
                                      _createElementVNode$3("div", _hoisted_86, [
                                        _cache[90] || (_cache[90] = _createElementVNode$3("div", { class: "card-title" }, [
                                          _createElementVNode$3("span", { class: "bar" }),
                                          _createTextVNode$2("音轨 / 字幕 / 附件")
                                        ], -1)),
                                        _createElementVNode$3("div", _hoisted_87, _toDisplayString$3(audioOf(ep).length) + " 音轨 · " + _toDisplayString$3(subsOf(ep).length) + " 字幕 · " + _toDisplayString$3(attachmentsOf(ep).length) + " 附件", 1)
                                      ]),
                                      _createElementVNode$3("div", _hoisted_88, [
                                        _createVNode(StreamTracks, {
                                          audio: audioOf(ep),
                                          subs: subsOf(ep),
                                          attachments: attachmentsOf(ep)
                                        }, null, 8, ["audio", "subs", "attachments"])
                                      ])
                                    ]),
                                    _createElementVNode$3("div", _hoisted_89, [
                                      _createVNode(_sfc_main$8, { name: "folder" }),
                                      _createElementVNode$3("span", null, _toDisplayString$3(pathOf(ep)), 1)
                                    ])
                                  ]))
                                : _createCommentVNode$3("", true)
                            ], 10, _hoisted_66))
                          }), 128))
                        ])
                      ]))
                    : _createCommentVNode$3("", true)
              ])
            ], 64))
      ], 2)
    ]),
    (epDetail.value)
      ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_90, [
          _createElementVNode$3("div", _hoisted_91, [
            _createElementVNode$3("div", _hoisted_92, [
              _createElementVNode$3("div", null, [
                _createElementVNode$3("div", _hoisted_93, "第 " + _toDisplayString$3(epDetail.value.episode_no) + " 集 " + _toDisplayString$3(epDetail.value.title || ''), 1),
                _cache[91] || (_cache[91] = _createElementVNode$3("div", { class: "modal-sub" }, "单集参数", -1))
              ]),
              _createElementVNode$3("button", {
                class: "modal-x",
                onClick: _cache[19] || (_cache[19] = $event => (epDetail.value = null))
              }, "×")
            ]),
            _createElementVNode$3("div", _hoisted_94, [
              _createElementVNode$3("div", _hoisted_95, [
                (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(movieTiles(epDetail.value), (t) => {
                  return (_openBlock$3(), _createElementBlock$3("div", {
                    key: t.l,
                    class: "tile"
                  }, [
                    _createElementVNode$3("div", _hoisted_96, [
                      _createVNode(_sfc_main$8, {
                        name: t.i,
                        class: _normalizeClass$3(t.c)
                      }, null, 8, ["name", "class"]),
                      _createTextVNode$2(_toDisplayString$3(t.l), 1)
                    ]),
                    _createElementVNode$3("div", _hoisted_97, [
                      _createTextVNode$2(_toDisplayString$3(t.v), 1),
                      (t.s)
                        ? (_openBlock$3(), _createElementBlock$3("small", _hoisted_98, _toDisplayString$3(t.s), 1))
                        : _createCommentVNode$3("", true)
                    ])
                  ]))
                }), 128))
              ]),
              _createElementVNode$3("div", _hoisted_99, [
                (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(videoParams(epDetail.value), (p) => {
                  return (_openBlock$3(), _createElementBlock$3("div", {
                    key: p.k,
                    class: "video-spec"
                  }, [
                    _createElementVNode$3("span", null, _toDisplayString$3(p.k), 1),
                    _createElementVNode$3("b", null, _toDisplayString$3(p.v), 1)
                  ]))
                }), 128))
              ]),
              _createVNode(StreamTracks, {
                audio: audioOf(epDetail.value),
                subs: subsOf(epDetail.value),
                attachments: attachmentsOf(epDetail.value)
              }, null, 8, ["audio", "subs", "attachments"]),
              _createElementVNode$3("div", _hoisted_100, [
                _createVNode(_sfc_main$8, { name: "folder" }),
                _createElementVNode$3("span", null, _toDisplayString$3(pathOf(epDetail.value)), 1)
              ])
            ])
          ])
        ]))
      : _createCommentVNode$3("", true),
    (showLibRules.value)
      ? (_openBlock$3(), _createElementBlock$3("div", {
          key: 1,
          class: "modal-mask",
          onClick: _cache[40] || (_cache[40] = _withModifiers($event => (showLibRules.value = false), ["self"]))
        }, [
          _createElementVNode$3("div", _hoisted_101, [
            _createElementVNode$3("div", _hoisted_102, [
              _cache[92] || (_cache[92] = _createElementVNode$3("div", null, [
                _createElementVNode$3("div", { class: "modal-title" }, "洗版规则"),
                _createElementVNode$3("div", { class: "modal-sub" }, "每个库单独保存 · 参数 / 文件名二选一")
              ], -1)),
              _createElementVNode$3("button", {
                class: "modal-x",
                onClick: _cache[20] || (_cache[20] = $event => (showLibRules.value = false))
              }, "×")
            ]),
            _createElementVNode$3("div", _hoisted_103, [
              _createElementVNode$3("div", _hoisted_104, [
                _cache[93] || (_cache[93] = _createElementVNode$3("span", { class: "scope-label" }, "媒体库", -1)),
                _createElementVNode$3("div", _hoisted_105, [
                  (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(libraryOptions.value, (name) => {
                    return (_openBlock$3(), _createElementBlock$3("button", {
                      key: name,
                      class: _normalizeClass$3(["lib-chip", { on: activeLib.value === name }]),
                      onClick: $event => (switchLib(name))
                    }, _toDisplayString$3(name), 11, _hoisted_106))
                  }), 128))
                ]),
                _cache[94] || (_cache[94] = _createElementVNode$3("span", { class: "scope-hint" }, "每库单独保存", -1))
              ]),
              (!activeLib.value)
                ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_107, "暂无媒体库"))
                : (_openBlock$3(), _createElementBlock$3(_Fragment$3, { key: 1 }, [
                    _createElementVNode$3("div", _hoisted_108, [
                      _cache[95] || (_cache[95] = _createElementVNode$3("div", { class: "mp-section-title" }, [
                        _createTextVNode$2("筛选方式"),
                        _createElementVNode$3("span", null, "二选一")
                      ], -1)),
                      _createElementVNode$3("div", _hoisted_109, [
                        _createElementVNode$3("button", {
                          class: _normalizeClass$3({ on: libMatchMode.value === 'params' }),
                          onClick: _cache[21] || (_cache[21] = $event => (libMatchMode.value = 'params'))
                        }, "参数", 2),
                        _createElementVNode$3("button", {
                          class: _normalizeClass$3({ on: libMatchMode.value === 'filename' }),
                          onClick: _cache[22] || (_cache[22] = $event => (libMatchMode.value = 'filename'))
                        }, "文件名", 2)
                      ])
                    ]),
                    (libMatchMode.value === 'filename')
                      ? (_openBlock$3(), _createElementBlock$3(_Fragment$3, { key: 0 }, [
                          _createElementVNode$3("div", _hoisted_110, [
                            _createElementVNode$3("div", _hoisted_111, [
                              _cache[96] || (_cache[96] = _createElementVNode$3("label", null, "包含（关键字 / 正则）", -1)),
                              _withDirectives$1(_createElementVNode$3("input", {
                                "onUpdate:modelValue": _cache[23] || (_cache[23] = $event => ((ruleDraft.value.fileInclude) = $event)),
                                placeholder: "如 2160p|HDR"
                              }, null, 512), [
                                [_vModelText$1, ruleDraft.value.fileInclude]
                              ])
                            ]),
                            _createElementVNode$3("div", _hoisted_112, [
                              _cache[97] || (_cache[97] = _createElementVNode$3("label", null, "排除（关键字 / 正则）", -1)),
                              _withDirectives$1(_createElementVNode$3("input", {
                                "onUpdate:modelValue": _cache[24] || (_cache[24] = $event => ((ruleDraft.value.fileExclude) = $event)),
                                placeholder: "如 CAM|TS"
                              }, null, 512), [
                                [_vModelText$1, ruleDraft.value.fileExclude]
                              ])
                            ]),
                            _createElementVNode$3("div", _hoisted_113, [
                              _cache[98] || (_cache[98] = _createElementVNode$3("label", null, "扩展名", -1)),
                              _withDirectives$1(_createElementVNode$3("input", {
                                "onUpdate:modelValue": _cache[25] || (_cache[25] = $event => ((ruleDraft.value.fileExt) = $event)),
                                placeholder: "如 mkv|mp4"
                              }, null, 512), [
                                [_vModelText$1, ruleDraft.value.fileExt]
                              ])
                            ]),
                            _createElementVNode$3("div", _hoisted_114, [
                              _cache[99] || (_cache[99] = _createElementVNode$3("label", null, "完整文件名正则（可选）", -1)),
                              _withDirectives$1(_createElementVNode$3("input", {
                                "onUpdate:modelValue": _cache[26] || (_cache[26] = $event => ((ruleDraft.value.fileRegex) = $event)),
                                placeholder: "如 ^\\[.*\\]"
                              }, null, 512), [
                                [_vModelText$1, ruleDraft.value.fileRegex]
                              ])
                            ])
                          ]),
                          _cache[100] || (_cache[100] = _createElementVNode$3("div", { class: "v5-hint" }, "参考 MP 命名识别：按包含 / 排除 / 扩展名 / 正则筛出需要洗版的条目", -1))
                        ], 64))
                      : (_openBlock$3(), _createElementBlock$3(_Fragment$3, { key: 1 }, [
                          _createElementVNode$3("div", _hoisted_115, [
                            _cache[101] || (_cache[101] = _createElementVNode$3("div", { class: "mp-section-title" }, [
                              _createTextVNode$2("目标来源"),
                              _createElementVNode$3("span", null, "二选一")
                            ], -1)),
                            _createElementVNode$3("div", _hoisted_116, [
                              _createElementVNode$3("button", {
                                class: _normalizeClass$3({ on: activeLibCfg.value.mode !== 'mp' }),
                                onClick: _cache[27] || (_cache[27] = $event => (activeLibCfg.value.mode = 'custom'))
                              }, "自定义参数", 2),
                              _createElementVNode$3("button", {
                                class: _normalizeClass$3({ on: activeLibCfg.value.mode === 'mp' }),
                                onClick: _cache[28] || (_cache[28] = $event => (activeLibCfg.value.mode = 'mp'))
                              }, "MP 规则组", 2)
                            ])
                          ]),
                          (activeLibCfg.value.mode === 'mp')
                            ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_117, [
                                _createElementVNode$3("div", _hoisted_118, [
                                  _cache[103] || (_cache[103] = _createElementVNode$3("label", null, "MP 规则组（默认使用优先级第 1 筛选）", -1)),
                                  _createElementVNode$3("div", _hoisted_119, [
                                    _createVNode(_sfc_main$8, { name: "target" }),
                                    _withDirectives$1(_createElementVNode$3("select", {
                                      "onUpdate:modelValue": _cache[29] || (_cache[29] = $event => ((activeLibCfg.value.rule) = $event))
                                    }, [
                                      _cache[102] || (_cache[102] = _createElementVNode$3("option", { value: "" }, "跟随全局", -1)),
                                      (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(ruleOptions.value, (o) => {
                                        return (_openBlock$3(), _createElementBlock$3("option", {
                                          key: o.value,
                                          value: o.value
                                        }, _toDisplayString$3(o.title), 9, _hoisted_120))
                                      }), 128))
                                    ], 512), [
                                      [_vModelSelect, activeLibCfg.value.rule]
                                    ])
                                  ])
                                ])
                              ]))
                            : (_openBlock$3(), _createElementBlock$3("div", _hoisted_121, [
                                _createElementVNode$3("div", _hoisted_122, [
                                  _cache[104] || (_cache[104] = _createElementVNode$3("label", null, "分辨率（可自定义）", -1)),
                                  _withDirectives$1(_createElementVNode$3("input", {
                                    list: "efpResList",
                                    "onUpdate:modelValue": _cache[30] || (_cache[30] = $event => ((ruleDraft.value.resolution) = $event))
                                  }, null, 512), [
                                    [_vModelText$1, ruleDraft.value.resolution]
                                  ]),
                                  _cache[105] || (_cache[105] = _createElementVNode$3("datalist", { id: "efpResList" }, [
                                    _createElementVNode$3("option", null, "不限"),
                                    _createElementVNode$3("option", null, "2160p"),
                                    _createElementVNode$3("option", null, "1080p"),
                                    _createElementVNode$3("option", null, "720p"),
                                    _createElementVNode$3("option", null, "480p")
                                  ], -1))
                                ]),
                                _createElementVNode$3("div", _hoisted_123, [
                                  _cache[106] || (_cache[106] = _createElementVNode$3("label", null, "帧率（可自定义）", -1)),
                                  _withDirectives$1(_createElementVNode$3("input", {
                                    list: "efpFpsList",
                                    "onUpdate:modelValue": _cache[31] || (_cache[31] = $event => ((ruleDraft.value.fps) = $event))
                                  }, null, 512), [
                                    [_vModelText$1, ruleDraft.value.fps]
                                  ]),
                                  _cache[107] || (_cache[107] = _createElementVNode$3("datalist", { id: "efpFpsList" }, [
                                    _createElementVNode$3("option", null, "23.976"),
                                    _createElementVNode$3("option", null, "24"),
                                    _createElementVNode$3("option", null, "25"),
                                    _createElementVNode$3("option", null, "30"),
                                    _createElementVNode$3("option", null, "50"),
                                    _createElementVNode$3("option", null, "60"),
                                    _createElementVNode$3("option", null, "120")
                                  ], -1))
                                ]),
                                _createElementVNode$3("div", _hoisted_124, [
                                  _cache[108] || (_cache[108] = _createElementVNode$3("label", null, "动态范围（可自定义）", -1)),
                                  _withDirectives$1(_createElementVNode$3("input", {
                                    list: "efpHdrList",
                                    "onUpdate:modelValue": _cache[32] || (_cache[32] = $event => ((ruleDraft.value.hdr) = $event))
                                  }, null, 512), [
                                    [_vModelText$1, ruleDraft.value.hdr]
                                  ]),
                                  _cache[109] || (_cache[109] = _createElementVNode$3("datalist", { id: "efpHdrList" }, [
                                    _createElementVNode$3("option", null, "不限"),
                                    _createElementVNode$3("option", null, "SDR"),
                                    _createElementVNode$3("option", null, "HDR10"),
                                    _createElementVNode$3("option", null, "HDR10+"),
                                    _createElementVNode$3("option", null, "DolbyVision"),
                                    _createElementVNode$3("option", null, "HLG")
                                  ], -1))
                                ]),
                                _createElementVNode$3("div", _hoisted_125, [
                                  _cache[110] || (_cache[110] = _createElementVNode$3("label", null, "音轨编码（可自定义）", -1)),
                                  _withDirectives$1(_createElementVNode$3("input", {
                                    list: "efpAudioCodecList",
                                    "onUpdate:modelValue": _cache[33] || (_cache[33] = $event => ((ruleDraft.value.audioCodec) = $event))
                                  }, null, 512), [
                                    [_vModelText$1, ruleDraft.value.audioCodec]
                                  ]),
                                  _cache[111] || (_cache[111] = _createStaticVNode("<datalist id=\"efpAudioCodecList\" data-v-73bb0020><option data-v-73bb0020>不限</option><option data-v-73bb0020>AAC</option><option data-v-73bb0020>AC3</option><option data-v-73bb0020>EAC3</option><option data-v-73bb0020>DTS</option><option data-v-73bb0020>DTS-HD</option><option data-v-73bb0020>DTS:X</option><option data-v-73bb0020>TrueHD</option><option data-v-73bb0020>Atmos</option><option data-v-73bb0020>FLAC</option><option data-v-73bb0020>LPCM</option><option data-v-73bb0020>Opus</option></datalist>", 1))
                                ]),
                                _createElementVNode$3("div", _hoisted_126, [
                                  _cache[112] || (_cache[112] = _createElementVNode$3("label", null, "最低码率 Mbps（可自定义）", -1)),
                                  _withDirectives$1(_createElementVNode$3("input", {
                                    list: "efpRateList",
                                    "onUpdate:modelValue": _cache[34] || (_cache[34] = $event => ((ruleDraft.value.minBitrate) = $event))
                                  }, null, 512), [
                                    [_vModelText$1, ruleDraft.value.minBitrate]
                                  ]),
                                  _cache[113] || (_cache[113] = _createElementVNode$3("datalist", { id: "efpRateList" }, [
                                    _createElementVNode$3("option", null, "5"),
                                    _createElementVNode$3("option", null, "10"),
                                    _createElementVNode$3("option", null, "20"),
                                    _createElementVNode$3("option", null, "40"),
                                    _createElementVNode$3("option", null, "80")
                                  ], -1))
                                ]),
                                _createElementVNode$3("div", _hoisted_127, [
                                  _cache[114] || (_cache[114] = _createElementVNode$3("label", null, "中文字幕（可自定义）", -1)),
                                  _withDirectives$1(_createElementVNode$3("input", {
                                    list: "efpZhList",
                                    "onUpdate:modelValue": _cache[35] || (_cache[35] = $event => ((ruleDraft.value.zhSub) = $event))
                                  }, null, 512), [
                                    [_vModelText$1, ruleDraft.value.zhSub]
                                  ]),
                                  _cache[115] || (_cache[115] = _createElementVNode$3("datalist", { id: "efpZhList" }, [
                                    _createElementVNode$3("option", null, "不限"),
                                    _createElementVNode$3("option", null, "必须")
                                  ], -1))
                                ]),
                                _createElementVNode$3("div", _hoisted_128, [
                                  _cache[116] || (_cache[116] = _createElementVNode$3("label", null, "字幕格式（可自定义）", -1)),
                                  _withDirectives$1(_createElementVNode$3("input", {
                                    list: "efpSubFormatList",
                                    "onUpdate:modelValue": _cache[36] || (_cache[36] = $event => ((ruleDraft.value.subFormat) = $event))
                                  }, null, 512), [
                                    [_vModelText$1, ruleDraft.value.subFormat]
                                  ]),
                                  _cache[117] || (_cache[117] = _createElementVNode$3("datalist", { id: "efpSubFormatList" }, [
                                    _createElementVNode$3("option", null, "不限"),
                                    _createElementVNode$3("option", null, "ASS"),
                                    _createElementVNode$3("option", null, "PGS"),
                                    _createElementVNode$3("option", null, "SRT")
                                  ], -1))
                                ]),
                                _createElementVNode$3("div", _hoisted_129, [
                                  _cache[118] || (_cache[118] = _createElementVNode$3("label", null, "声道（可自定义）", -1)),
                                  _withDirectives$1(_createElementVNode$3("input", {
                                    list: "efpChList",
                                    "onUpdate:modelValue": _cache[37] || (_cache[37] = $event => ((ruleDraft.value.channels) = $event))
                                  }, null, 512), [
                                    [_vModelText$1, ruleDraft.value.channels]
                                  ]),
                                  _cache[119] || (_cache[119] = _createElementVNode$3("datalist", { id: "efpChList" }, [
                                    _createElementVNode$3("option", null, "不限"),
                                    _createElementVNode$3("option", null, "2.0"),
                                    _createElementVNode$3("option", null, "5.0"),
                                    _createElementVNode$3("option", null, "5.1"),
                                    _createElementVNode$3("option", null, "6.1"),
                                    _createElementVNode$3("option", null, "7.1")
                                  ], -1))
                                ]),
                                _createElementVNode$3("div", _hoisted_130, [
                                  _cache[120] || (_cache[120] = _createElementVNode$3("label", null, "编码（可自定义）", -1)),
                                  _withDirectives$1(_createElementVNode$3("input", {
                                    list: "efpCodecList",
                                    "onUpdate:modelValue": _cache[38] || (_cache[38] = $event => ((ruleDraft.value.codec) = $event))
                                  }, null, 512), [
                                    [_vModelText$1, ruleDraft.value.codec]
                                  ]),
                                  _cache[121] || (_cache[121] = _createElementVNode$3("datalist", { id: "efpCodecList" }, [
                                    _createElementVNode$3("option", null, "不限"),
                                    _createElementVNode$3("option", null, "H264"),
                                    _createElementVNode$3("option", null, "HEVC"),
                                    _createElementVNode$3("option", null, "AV1"),
                                    _createElementVNode$3("option", null, "VP9")
                                  ], -1))
                                ])
                              ]))
                        ], 64)),
                    _createElementVNode$3("div", _hoisted_131, [
                      _createVNode(_sfc_main$8, { name: "target" }),
                      _createElementVNode$3("div", null, _toDisplayString$3(ruleSummary.value), 1)
                    ])
                  ], 64))
            ]),
            _createElementVNode$3("div", _hoisted_132, [
              _createElementVNode$3("button", {
                class: "btn btn-ghost",
                onClick: _cache[39] || (_cache[39] = $event => (showLibRules.value = false))
              }, "取消"),
              _cache[122] || (_cache[122] = _createElementVNode$3("div", { class: "spacer" }, null, -1)),
              _createElementVNode$3("button", {
                class: "btn btn-primary",
                disabled: !activeLib.value,
                onClick: saveLibRules
              }, "保存本库规则", 8, _hoisted_133)
            ])
          ])
        ]))
      : _createCommentVNode$3("", true),
    (showTarget.value)
      ? (_openBlock$3(), _createElementBlock$3("div", {
          key: 2,
          class: "modal-mask",
          onClick: _cache[48] || (_cache[48] = _withModifiers($event => (showTarget.value = false), ["self"]))
        }, [
          _createElementVNode$3("div", _hoisted_134, [
            _createElementVNode$3("div", _hoisted_135, [
              _createElementVNode$3("div", null, [
                _cache[123] || (_cache[123] = _createElementVNode$3("div", { class: "modal-title" }, "编辑洗版目标", -1)),
                _createElementVNode$3("div", _hoisted_136, _toDisplayString$3(selected.value?.title) + " · 保存后立即重新判定本库", 1)
              ]),
              _createElementVNode$3("button", {
                class: "modal-x",
                onClick: _cache[41] || (_cache[41] = $event => (showTarget.value = false))
              }, "×")
            ]),
            _createElementVNode$3("div", _hoisted_137, [
              _createElementVNode$3("div", _hoisted_138, [
                _cache[133] || (_cache[133] = _createElementVNode$3("div", { class: "mp-section-title" }, [
                  _createTextVNode$2("洗版判定"),
                  _createElementVNode$3("span", null, "决定这条要不要洗")
                ], -1)),
                _createElementVNode$3("div", _hoisted_139, [
                  _createElementVNode$3("div", _hoisted_140, [
                    _createElementVNode$3("div", _hoisted_141, [
                      _createVNode(_sfc_main$8, { name: "res" }),
                      _withDirectives$1(_createElementVNode$3("select", {
                        "onUpdate:modelValue": _cache[42] || (_cache[42] = $event => ((targetForm.value.maxRes) = $event))
                      }, [...(_cache[124] || (_cache[124] = [
                        _createElementVNode$3("option", { value: "auto" }, "自动（不限）", -1),
                        _createElementVNode$3("option", { value: "2160p" }, "2160p", -1),
                        _createElementVNode$3("option", { value: "1080p" }, "1080p", -1),
                        _createElementVNode$3("option", { value: "720p" }, "720p", -1)
                      ]))], 512), [
                        [_vModelSelect, targetForm.value.maxRes]
                      ])
                    ]),
                    _cache[125] || (_cache[125] = _createElementVNode$3("div", { class: "mp-hint" }, "目标分辨率", -1))
                  ]),
                  _createElementVNode$3("div", _hoisted_142, [
                    _createElementVNode$3("div", _hoisted_143, [
                      _createVNode(_sfc_main$8, { name: "hdr" }),
                      _withDirectives$1(_createElementVNode$3("select", {
                        "onUpdate:modelValue": _cache[43] || (_cache[43] = $event => ((targetForm.value.hdr) = $event))
                      }, [...(_cache[126] || (_cache[126] = [
                        _createElementVNode$3("option", { value: "any" }, "不限", -1),
                        _createElementVNode$3("option", { value: "sdr" }, "SDR", -1),
                        _createElementVNode$3("option", { value: "hdr10" }, "HDR10", -1),
                        _createElementVNode$3("option", { value: "dv" }, "Dolby Vision", -1)
                      ]))], 512), [
                        [_vModelSelect, targetForm.value.hdr]
                      ])
                    ]),
                    _cache[127] || (_cache[127] = _createElementVNode$3("div", { class: "mp-hint" }, "目标动态范围", -1))
                  ]),
                  _createElementVNode$3("div", _hoisted_144, [
                    _createElementVNode$3("div", _hoisted_145, [
                      _createVNode(_sfc_main$8, { name: "audio" }),
                      _withDirectives$1(_createElementVNode$3("select", {
                        "onUpdate:modelValue": _cache[44] || (_cache[44] = $event => ((targetForm.value.audio) = $event))
                      }, [...(_cache[128] || (_cache[128] = [
                        _createElementVNode$3("option", { value: "any" }, "不限", -1),
                        _createElementVNode$3("option", { value: "51" }, "5.1", -1),
                        _createElementVNode$3("option", { value: "71" }, "7.1", -1),
                        _createElementVNode$3("option", { value: "atmos" }, "Atmos", -1)
                      ]))], 512), [
                        [_vModelSelect, targetForm.value.audio]
                      ])
                    ]),
                    _cache[129] || (_cache[129] = _createElementVNode$3("div", { class: "mp-hint" }, "音轨要求", -1))
                  ])
                ]),
                _createElementVNode$3("div", _hoisted_146, [
                  _createElementVNode$3("div", _hoisted_147, [
                    _createElementVNode$3("div", _hoisted_148, [
                      _createVNode(_sfc_main$8, { name: "bitrate" }),
                      _withDirectives$1(_createElementVNode$3("input", {
                        "onUpdate:modelValue": _cache[45] || (_cache[45] = $event => ((targetForm.value.minBitrate) = $event)),
                        type: "number",
                        placeholder: "0"
                      }, null, 512), [
                        [
                          _vModelText$1,
                          targetForm.value.minBitrate,
                          void 0,
                          { number: true }
                        ]
                      ])
                    ]),
                    _cache[130] || (_cache[130] = _createElementVNode$3("div", { class: "mp-hint" }, "最低码率（Mbps，0=不限）", -1))
                  ]),
                  _createElementVNode$3("div", _hoisted_149, [
                    _createElementVNode$3("div", _hoisted_150, [
                      _createVNode(_sfc_main$8, { name: "sub" }),
                      _withDirectives$1(_createElementVNode$3("select", {
                        "onUpdate:modelValue": _cache[46] || (_cache[46] = $event => ((targetForm.value.zhSub) = $event))
                      }, [...(_cache[131] || (_cache[131] = [
                        _createElementVNode$3("option", { value: false }, "不限", -1),
                        _createElementVNode$3("option", { value: true }, "必须中字", -1)
                      ]))], 512), [
                        [_vModelSelect, targetForm.value.zhSub]
                      ])
                    ]),
                    _cache[132] || (_cache[132] = _createElementVNode$3("div", { class: "mp-hint" }, "中文字幕要求", -1))
                  ])
                ])
              ])
            ]),
            _createElementVNode$3("div", _hoisted_151, [
              _createElementVNode$3("button", {
                class: "btn btn-ghost",
                onClick: _cache[47] || (_cache[47] = $event => (showTarget.value = false))
              }, "取消"),
              _cache[134] || (_cache[134] = _createElementVNode$3("div", { class: "spacer" }, null, -1)),
              _createElementVNode$3("button", {
                class: "btn btn-primary",
                onClick: saveTarget
              }, "保存目标")
            ])
          ])
        ]))
      : _createCommentVNode$3("", true),
    (showSub.value)
      ? (_openBlock$3(), _createElementBlock$3("div", {
          key: 3,
          class: "modal-mask",
          onClick: _cache[72] || (_cache[72] = _withModifiers($event => (showSub.value = false), ["self"]))
        }, [
          _createElementVNode$3("div", _hoisted_152, [
            _createElementVNode$3("div", _hoisted_153, [
              _createElementVNode$3("div", null, [
                _cache[135] || (_cache[135] = _createElementVNode$3("div", { class: "modal-title" }, "编辑订阅", -1)),
                _createElementVNode$3("div", _hoisted_154, _toDisplayString$3(selected.value?.title) + " · 参数与 MP 订阅一致", 1)
              ]),
              _createElementVNode$3("button", {
                class: "modal-x",
                onClick: _cache[49] || (_cache[49] = $event => (showSub.value = false))
              }, "×")
            ]),
            _createElementVNode$3("div", _hoisted_155, [
              _createElementVNode$3("button", {
                class: _normalizeClass$3(["modal-tab", { on: subTab.value === 'basic' }]),
                onClick: _cache[50] || (_cache[50] = $event => (subTab.value = 'basic'))
              }, "基础", 2),
              _createElementVNode$3("button", {
                class: _normalizeClass$3(["modal-tab", { on: subTab.value === 'adv' }]),
                onClick: _cache[51] || (_cache[51] = $event => (subTab.value = 'adv'))
              }, "进阶", 2)
            ]),
            (subTab.value === 'basic')
              ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_156, [
                  _createElementVNode$3("div", _hoisted_157, _toDisplayString$3(selected.value?.type === 'Series' ? 'MP 按季订阅；请选择只补当前季，还是整剧订阅。' : '将为该电影创建一条 MP 洗版订阅。'), 1),
                  (selected.value?.type === 'Series')
                    ? (_openBlock$3(), _createElementBlock$3("div", _hoisted_158, [
                        _cache[136] || (_cache[136] = _createElementVNode$3("div", { class: "mp-section-title" }, [
                          _createTextVNode$2("订阅范围"),
                          _createElementVNode$3("span", null, "确认按季还是整剧")
                        ], -1)),
                        _createElementVNode$3("div", _hoisted_159, [
                          _createElementVNode$3("button", {
                            class: _normalizeClass$3({ on: subScope.value === 'season' }),
                            onClick: _cache[52] || (_cache[52] = $event => (subScope.value = 'season'))
                          }, "按季订阅", 2),
                          _createElementVNode$3("button", {
                            class: _normalizeClass$3({ on: subScope.value === 'series' }),
                            onClick: _cache[53] || (_cache[53] = $event => (subScope.value = 'series'))
                          }, "整剧订阅", 2)
                        ])
                      ]))
                    : _createCommentVNode$3("", true),
                  _createElementVNode$3("div", _hoisted_160, [
                    _createElementVNode$3("div", _hoisted_161, [
                      _createElementVNode$3("div", _hoisted_162, [
                        _createElementVNode$3("div", _hoisted_163, [
                          _createVNode(_sfc_main$8, { name: "search" }),
                          _withDirectives$1(_createElementVNode$3("input", {
                            "onUpdate:modelValue": _cache[54] || (_cache[54] = $event => ((subKeyword).value = $event)),
                            type: "text",
                            placeholder: "搜索关键词"
                          }, null, 512), [
                            [_vModelText$1, subKeyword.value]
                          ])
                        ]),
                        _cache[137] || (_cache[137] = _createElementVNode$3("div", { class: "mp-hint" }, "搜索关键词", -1))
                      ]),
                      _createElementVNode$3("div", _hoisted_164, [
                        _createElementVNode$3("div", _hoisted_165, [
                          _createVNode(_sfc_main$8, { name: "tv" }),
                          _withDirectives$1(_createElementVNode$3("input", {
                            "onUpdate:modelValue": _cache[55] || (_cache[55] = $event => ((subForm.value.total_episode) = $event)),
                            type: "number",
                            placeholder: "8"
                          }, null, 512), [
                            [
                              _vModelText$1,
                              subForm.value.total_episode,
                              void 0,
                              { number: true }
                            ]
                          ])
                        ]),
                        _cache[138] || (_cache[138] = _createElementVNode$3("div", { class: "mp-hint" }, "剧集总集数", -1))
                      ]),
                      _createElementVNode$3("div", _hoisted_166, [
                        _createElementVNode$3("div", _hoisted_167, [
                          _createVNode(_sfc_main$8, { name: "play" }),
                          _withDirectives$1(_createElementVNode$3("input", {
                            "onUpdate:modelValue": _cache[56] || (_cache[56] = $event => ((subForm.value.start_episode) = $event)),
                            type: "number",
                            placeholder: "1"
                          }, null, 512), [
                            [
                              _vModelText$1,
                              subForm.value.start_episode,
                              void 0,
                              { number: true }
                            ]
                          ])
                        ]),
                        _cache[139] || (_cache[139] = _createElementVNode$3("div", { class: "mp-hint" }, "开始订阅集数", -1))
                      ])
                    ]),
                    _createElementVNode$3("div", _hoisted_168, [
                      _createElementVNode$3("div", _hoisted_169, [
                        _createElementVNode$3("div", _hoisted_170, [
                          _createVNode(_sfc_main$8, { name: "star" }),
                          _withDirectives$1(_createElementVNode$3("select", {
                            "onUpdate:modelValue": _cache[57] || (_cache[57] = $event => ((subForm.value.quality) = $event))
                          }, [...(_cache[140] || (_cache[140] = [
                            _createStaticVNode("<option value=\"\" data-v-73bb0020>全部</option><option value=\"BluRay\" data-v-73bb0020>蓝光</option><option value=\"Remux\" data-v-73bb0020>Remux</option><option value=\"WEB-DL\" data-v-73bb0020>WEB-DL</option><option value=\"HDTV\" data-v-73bb0020>HDTV</option>", 5)
                          ]))], 512), [
                            [_vModelSelect, subForm.value.quality]
                          ])
                        ]),
                        _cache[141] || (_cache[141] = _createElementVNode$3("div", { class: "mp-hint" }, "订阅资源质量", -1))
                      ]),
                      _createElementVNode$3("div", _hoisted_171, [
                        _createElementVNode$3("div", _hoisted_172, [
                          _createVNode(_sfc_main$8, { name: "res" }),
                          _withDirectives$1(_createElementVNode$3("select", {
                            "onUpdate:modelValue": _cache[58] || (_cache[58] = $event => ((subForm.value.resolution) = $event))
                          }, [...(_cache[142] || (_cache[142] = [
                            _createElementVNode$3("option", { value: "" }, "全部", -1),
                            _createElementVNode$3("option", { value: "2160p" }, "4K", -1),
                            _createElementVNode$3("option", { value: "1080p" }, "1080p", -1),
                            _createElementVNode$3("option", { value: "720p" }, "720p", -1)
                          ]))], 512), [
                            [_vModelSelect, subForm.value.resolution]
                          ])
                        ]),
                        _cache[143] || (_cache[143] = _createElementVNode$3("div", { class: "mp-hint" }, "订阅资源分辨率", -1))
                      ]),
                      _createElementVNode$3("div", _hoisted_173, [
                        _createElementVNode$3("div", _hoisted_174, [
                          _createVNode(_sfc_main$8, { name: "hdr" }),
                          _withDirectives$1(_createElementVNode$3("select", {
                            "onUpdate:modelValue": _cache[59] || (_cache[59] = $event => ((subForm.value.effect) = $event))
                          }, [...(_cache[144] || (_cache[144] = [
                            _createStaticVNode("<option value=\"\" data-v-73bb0020>全部</option><option value=\"DolbyVision\" data-v-73bb0020>杜比视界</option><option value=\"Atmos\" data-v-73bb0020>杜比全景声</option><option value=\"HDR\" data-v-73bb0020>HDR</option><option value=\"SDR\" data-v-73bb0020>SDR</option>", 5)
                          ]))], 512), [
                            [_vModelSelect, subForm.value.effect]
                          ])
                        ]),
                        _cache[145] || (_cache[145] = _createElementVNode$3("div", { class: "mp-hint" }, "订阅资源特效", -1))
                      ])
                    ]),
                    _createElementVNode$3("div", _hoisted_175, [
                      _createElementVNode$3("div", _hoisted_176, [
                        _createElementVNode$3("div", _hoisted_177, [
                          _createVNode(_sfc_main$8, { name: "download" }),
                          _withDirectives$1(_createElementVNode$3("select", {
                            "onUpdate:modelValue": _cache[60] || (_cache[60] = $event => ((subForm.value.downloader) = $event))
                          }, [...(_cache[146] || (_cache[146] = [
                            _createElementVNode$3("option", { value: "" }, "默认", -1),
                            _createElementVNode$3("option", { value: "1" }, "下载器1", -1),
                            _createElementVNode$3("option", { value: "2" }, "下载器2", -1)
                          ]))], 512), [
                            [_vModelSelect, subForm.value.downloader]
                          ])
                        ]),
                        _cache[147] || (_cache[147] = _createElementVNode$3("div", { class: "mp-hint" }, "下载器", -1))
                      ])
                    ]),
                    _createElementVNode$3("div", _hoisted_178, [
                      _createElementVNode$3("div", _hoisted_179, [
                        _createVNode(_sfc_main$8, { name: "folder" }),
                        _withDirectives$1(_createElementVNode$3("input", {
                          "onUpdate:modelValue": _cache[61] || (_cache[61] = $event => ((subForm.value.save_path) = $event)),
                          type: "text",
                          placeholder: "/media/movies/"
                        }, null, 512), [
                          [_vModelText$1, subForm.value.save_path]
                        ])
                      ]),
                      _cache[148] || (_cache[148] = _createElementVNode$3("div", { class: "mp-hint" }, "指定保存路径，留空自动使用下载目录", -1))
                    ]),
                    _createElementVNode$3("div", _hoisted_180, [
                      _cache[149] || (_cache[149] = _createElementVNode$3("div", null, [
                        _createElementVNode$3("b", null, "全量洗版"),
                        _createElementVNode$3("span", null, "只下载覆盖全集的整包资源，不按单集拆包")
                      ], -1)),
                      _createElementVNode$3("button", {
                        class: _normalizeClass$3(["switch", { on: subForm.value.best_version_full }]),
                        onClick: _cache[62] || (_cache[62] = $event => (subForm.value.best_version_full = !subForm.value.best_version_full))
                      }, null, 2)
                    ]),
                    _createElementVNode$3("div", _hoisted_181, [
                      _cache[150] || (_cache[150] = _createElementVNode$3("div", null, [
                        _createElementVNode$3("b", null, "使用 IMDb 搜索"),
                        _createElementVNode$3("span", null, "开启后使用 IMDbID 精确搜索资源")
                      ], -1)),
                      _createElementVNode$3("button", {
                        class: _normalizeClass$3(["switch", { on: subForm.value.search_imdbid }]),
                        onClick: _cache[63] || (_cache[63] = $event => (subForm.value.search_imdbid = !subForm.value.search_imdbid))
                      }, null, 2)
                    ])
                  ])
                ]))
              : (_openBlock$3(), _createElementBlock$3("div", _hoisted_182, [
                  _createElementVNode$3("div", _hoisted_183, [
                    _createElementVNode$3("div", _hoisted_184, [
                      _createElementVNode$3("div", _hoisted_185, [
                        _withDirectives$1(_createElementVNode$3("textarea", {
                          "onUpdate:modelValue": _cache[64] || (_cache[64] = $event => ((subForm.value.include) = $event)),
                          placeholder: "包含：关键字、正则"
                        }, null, 512), [
                          [_vModelText$1, subForm.value.include]
                        ])
                      ]),
                      _cache[151] || (_cache[151] = _createElementVNode$3("div", { class: "mp-hint" }, "包含规则，支持正则表达式", -1))
                    ]),
                    _createElementVNode$3("div", _hoisted_186, [
                      _createElementVNode$3("div", _hoisted_187, [
                        _withDirectives$1(_createElementVNode$3("textarea", {
                          "onUpdate:modelValue": _cache[65] || (_cache[65] = $event => ((subForm.value.exclude) = $event)),
                          placeholder: "排除：关键字、正则"
                        }, null, 512), [
                          [_vModelText$1, subForm.value.exclude]
                        ])
                      ]),
                      _cache[152] || (_cache[152] = _createElementVNode$3("div", { class: "mp-hint" }, "排除规则，支持正则表达式", -1))
                    ])
                  ]),
                  _createElementVNode$3("div", _hoisted_188, [
                    _createElementVNode$3("div", _hoisted_189, [
                      _createVNode(_sfc_main$8, { name: "target" }),
                      _withDirectives$1(_createElementVNode$3("select", {
                        "onUpdate:modelValue": _cache[66] || (_cache[66] = $event => ((subForm.value.filter_groups) = $event))
                      }, [
                        _cache[153] || (_cache[153] = _createElementVNode$3("option", { value: "" }, "全部规则组", -1)),
                        (_openBlock$3(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(ruleOptions.value, (o) => {
                          return (_openBlock$3(), _createElementBlock$3("option", {
                            key: o.value,
                            value: o.value
                          }, _toDisplayString$3(o.title), 9, _hoisted_190))
                        }), 128))
                      ], 512), [
                        [_vModelSelect, subForm.value.filter_groups]
                      ])
                    ]),
                    _cache[154] || (_cache[154] = _createElementVNode$3("div", { class: "mp-hint" }, "按选定的过滤规则组对订阅进行过滤", -1))
                  ]),
                  _createElementVNode$3("div", _hoisted_191, [
                    _createElementVNode$3("div", _hoisted_192, [
                      _createElementVNode$3("div", _hoisted_193, [
                        _createVNode(_sfc_main$8, { name: "tv" }),
                        _withDirectives$1(_createElementVNode$3("select", {
                          "onUpdate:modelValue": _cache[67] || (_cache[67] = $event => ((subForm.value.episode_group) = $event))
                        }, [...(_cache[155] || (_cache[155] = [
                          _createElementVNode$3("option", { value: "" }, "默认", -1),
                          _createElementVNode$3("option", { value: "tmdb" }, "TMDB 播出顺序", -1)
                        ]))], 512), [
                          [_vModelSelect, subForm.value.episode_group]
                        ])
                      ]),
                      _cache[156] || (_cache[156] = _createElementVNode$3("div", { class: "mp-hint" }, "按特定剧集组识别和刮削", -1))
                    ]),
                    _createElementVNode$3("div", _hoisted_194, [
                      _createElementVNode$3("div", _hoisted_195, [
                        _createVNode(_sfc_main$8, { name: "calendar" }),
                        _withDirectives$1(_createElementVNode$3("select", {
                          "onUpdate:modelValue": _cache[68] || (_cache[68] = $event => ((subForm.value.season) = $event))
                        }, [
                          _cache[157] || (_cache[157] = _createElementVNode$3("option", { value: "" }, "全部季", -1)),
                          (_openBlock$3(), _createElementBlock$3(_Fragment$3, null, _renderList$3(10, (n) => {
                            return _createElementVNode$3("option", {
                              key: n,
                              value: String(n)
                            }, "第 " + _toDisplayString$3(n) + " 季", 9, _hoisted_196)
                          }), 64))
                        ], 512), [
                          [_vModelSelect, subForm.value.season]
                        ])
                      ]),
                      _cache[158] || (_cache[158] = _createElementVNode$3("div", { class: "mp-hint" }, "指定任意季订阅", -1))
                    ]),
                    _createElementVNode$3("div", _hoisted_197, [
                      _createElementVNode$3("div", _hoisted_198, [
                        _createVNode(_sfc_main$8, { name: "tag" }),
                        _withDirectives$1(_createElementVNode$3("input", {
                          "onUpdate:modelValue": _cache[69] || (_cache[69] = $event => ((subForm.value.media_category) = $event)),
                          type: "text",
                          placeholder: "自定义类别"
                        }, null, 512), [
                          [_vModelText$1, subForm.value.media_category]
                        ])
                      ]),
                      _cache[159] || (_cache[159] = _createElementVNode$3("div", { class: "mp-hint" }, "指定类别名称，留空自动识别", -1))
                    ])
                  ]),
                  _createElementVNode$3("div", _hoisted_199, [
                    _createElementVNode$3("div", _hoisted_200, [
                      _withDirectives$1(_createElementVNode$3("textarea", {
                        "onUpdate:modelValue": _cache[70] || (_cache[70] = $event => ((subForm.value.custom_words) = $event)),
                        placeholder: "每行一条：包含/排除、替换或集偏移"
                      }, null, 512), [
                        [_vModelText$1, subForm.value.custom_words]
                      ])
                    ]),
                    _cache[160] || (_cache[160] = _createElementVNode$3("div", { class: "mp-hint" }, "自定义识别词", -1))
                  ])
                ])),
            _createElementVNode$3("div", _hoisted_201, [
              _createElementVNode$3("button", {
                class: "btn btn-ghost",
                onClick: _cache[71] || (_cache[71] = $event => (showSub.value = false))
              }, "取消"),
              _cache[161] || (_cache[161] = _createElementVNode$3("div", { class: "spacer" }, null, -1)),
              _createElementVNode$3("button", {
                class: "btn btn-primary",
                disabled: submitting.value,
                onClick: confirmSubscribe
              }, _toDisplayString$3(submitting.value ? '提交中…' : '保存并订阅'), 9, _hoisted_202)
            ])
          ])
        ]))
      : _createCommentVNode$3("", true)
  ]))
}
}

};
const Library = /*#__PURE__*/_export_sfc(_sfc_main$3, [['__scopeId',"data-v-73bb0020"]]);

const {createElementVNode:_createElementVNode$2,normalizeClass:_normalizeClass$2,toDisplayString:_toDisplayString$2,createTextVNode:_createTextVNode$1,openBlock:_openBlock$2,createElementBlock:_createElementBlock$2,createCommentVNode:_createCommentVNode$2,renderList:_renderList$2,Fragment:_Fragment$2} = await importShared('vue');


const _hoisted_1$2 = { class: "waiting-page" };
const _hoisted_2$2 = { class: "waiting-head" };
const _hoisted_3$2 = { class: "waiting-filters" };
const _hoisted_4$2 = { class: "wait-tabs" };
const _hoisted_5$2 = {
  key: 0,
  class: "wait-empty"
};
const _hoisted_6$2 = {
  key: 1,
  class: "wait-empty"
};
const _hoisted_7$2 = {
  key: 2,
  class: "waiting-grid"
};
const _hoisted_8$2 = { class: "wait-poster" };
const _hoisted_9$2 = ["src", "onError"];
const _hoisted_10$2 = {
  key: 1,
  class: "wait-poster-ph"
};
const _hoisted_11$2 = { class: "wait-badge" };
const _hoisted_12$2 = { class: "wait-title" };
const _hoisted_13$2 = { class: "wait-sub" };
const _hoisted_14$1 = { class: "wait-actions" };
const _hoisted_15$1 = ["onClick"];
const _hoisted_16$1 = ["onClick"];
const _hoisted_17$1 = ["onClick"];

const {computed: computed$2,onMounted: onMounted$2,ref: ref$2} = await importShared('vue');


const _sfc_main$2 = {
  __name: 'WaitingView',
  props: {
  api: { type: Object, default: () => ({}) },
  target: { type: String, default: '' },
  refreshKey: { type: Number, default: 0 },
  initialConfig: { type: Object, default: () => ({}) },
},
  emits: ['action', 'notify'],
  setup(__props, { emit: __emit }) {

const props = __props;
const emit = __emit;

const items = ref$2([]);
const wash = ref$2({});
const waiting = ref$2([]);
const hidden = ref$2(new Set());
const loading = ref$2(false);
const serverSkey = ref$2('');
const filterType = ref$2('');
const tab = ref$2('confirm');
const posterFallback = ref$2({});
const posterTried = ref$2(new Set());

async function fillPoster(it) {
  const id = it.item_id;
  if (!id || posterTried.value.has(id)) return
  const s = new Set(posterTried.value);
  s.add(id);
  posterTried.value = s;
  try {
    const r = await api.post(props.api, '/poster', {
      server_id: serverSkey.value, item_id: id, image_type: 'Primary', max_width: 300, max_height: 450,
    });
    if (r?.data_url) posterFallback.value = { ...posterFallback.value, [id]: r.data_url };
  } catch (e) { /* 无海报 */ }
}
function posterOf(it) {
  return posterFallback.value[it.item_id] || it.poster || ''
}

const candidates = computed$2(() => {
  const subscribed = new Set(waiting.value.map(x => x.item_id));
  const posterMap = {};
  for (const it of items.value) posterMap[it.item_id] = it.poster_url || '';
  return Object.values(wash.value)
    .filter(it => !subscribed.has(it.item_id) && !hidden.value.has(it.item_id))
    .map(it => ({
      ...it,
      season: 0,
      poster: it.poster || posterMap[it.item_id] || '',
      reason: (it.reasons || []).slice(0, 2).join(' · '),
      candidate: true,
    }))
});
const shown = computed$2(() => {
  const base = tab.value === 'confirm' ? candidates.value : waiting.value;
  return base.filter(it => !filterType.value || it.type === filterType.value)
});

async function ensureServer() {
  if (serverSkey.value) return true
  try {
    const st = await api.get(props.api, '/status');
    const s = st?.servers?.[0];
    if (s?.skey) { serverSkey.value = s.skey; return true }
  } catch (e) { /* ignore */ }
  return false
}
async function load() {
  if (!(await ensureServer())) return
  loading.value = true;
  try {
    const [r, w, wt] = await Promise.all([
      api.post(props.api, '/items', { server_id: serverSkey.value, page: 1, size: 5000 }),
      api.post(props.api, '/wash_check', { server_id: serverSkey.value }),
      api.post(props.api, '/wait_list', { server_id: serverSkey.value }),
    ]);
    items.value = r?.items || [];
    const m = {};
    for (const it of w?.items || []) m[it.item_id] = it;
    wash.value = m;
    waiting.value = wt?.items || [];
  } catch (e) { emit('notify', e.message || '加载失败'); }
  finally { loading.value = false; }
}
async function subscribeOne(it) {
  try {
    const r = await api.post(props.api, '/subscribe', { server_id: serverSkey.value, item_id: it.item_id });
    emit('notify', r?.message || '已添加订阅');
    await load();
    tab.value = 'washing';
  } catch (e) { emit('notify', e.message || '订阅失败'); }
}
async function skipCandidate(it) {
  const s = new Set(hidden.value);
  s.add(it.item_id);
  hidden.value = s;
  emit('notify', '已从待确认列表跳过');
}
async function deleteWashing(it) {
  try {
    const r = await api.post(props.api, '/skip_subscription', {
      server_id: serverSkey.value, item_id: it.item_id, season: it.season || 0,
    });
    emit('notify', r?.message || '已删除订阅');
    await load();
  } catch (e) { emit('notify', e.message || '删除失败'); }
}
onMounted$2(load);

return (_ctx, _cache) => {
  return (_openBlock$2(), _createElementBlock$2("div", _hoisted_1$2, [
    _createElementVNode$2("div", _hoisted_2$2, [
      _cache[5] || (_cache[5] = _createElementVNode$2("div", { class: "waiting-head-left" }, [
        _createElementVNode$2("div", { class: "waiting-title" }, "洗版等待"),
        _createElementVNode$2("div", { class: "waiting-sub" }, "待确认订阅 / 正在洗")
      ], -1)),
      _createElementVNode$2("div", _hoisted_3$2, [
        _createElementVNode$2("button", {
          class: _normalizeClass$2(["wf", { on: !filterType.value }]),
          onClick: _cache[0] || (_cache[0] = $event => (filterType.value = ''))
        }, "全部", 2),
        _createElementVNode$2("button", {
          class: _normalizeClass$2(["wf", { on: filterType.value === 'Movie' }]),
          onClick: _cache[1] || (_cache[1] = $event => (filterType.value = 'Movie'))
        }, "电影", 2),
        _createElementVNode$2("button", {
          class: _normalizeClass$2(["wf", { on: filterType.value === 'Series' }]),
          onClick: _cache[2] || (_cache[2] = $event => (filterType.value = 'Series'))
        }, "剧集", 2),
        _createElementVNode$2("button", {
          class: "wf",
          onClick: load
        }, "刷新")
      ])
    ]),
    _createElementVNode$2("div", _hoisted_4$2, [
      _createElementVNode$2("button", {
        class: _normalizeClass$2(["wait-tab", { on: tab.value === 'confirm' }]),
        onClick: _cache[3] || (_cache[3] = $event => (tab.value = 'confirm'))
      }, [
        _cache[6] || (_cache[6] = _createTextVNode$1("待确认订阅 ", -1)),
        _createElementVNode$2("em", null, _toDisplayString$2(candidates.value.length), 1)
      ], 2),
      _createElementVNode$2("button", {
        class: _normalizeClass$2(["wait-tab", { on: tab.value === 'washing' }]),
        onClick: _cache[4] || (_cache[4] = $event => (tab.value = 'washing'))
      }, [
        _cache[7] || (_cache[7] = _createTextVNode$1("正在洗 ", -1)),
        _createElementVNode$2("em", null, _toDisplayString$2(waiting.value.length), 1)
      ], 2)
    ]),
    (loading.value)
      ? (_openBlock$2(), _createElementBlock$2("div", _hoisted_5$2, "加载中…"))
      : (!shown.value.length)
        ? (_openBlock$2(), _createElementBlock$2("div", _hoisted_6$2, [
            _createTextVNode$1(_toDisplayString$2(tab.value === 'confirm' ? '没有待确认的条目' : '没有正在洗的订阅') + " ", 1),
            _cache[8] || (_cache[8] = _createElementVNode$2("span", null, "在媒体库把需洗条目加入订阅后，会出现在这里", -1))
          ]))
        : (_openBlock$2(), _createElementBlock$2("div", _hoisted_7$2, [
            (_openBlock$2(true), _createElementBlock$2(_Fragment$2, null, _renderList$2(shown.value, (it) => {
              return (_openBlock$2(), _createElementBlock$2("div", {
                key: it.item_id + '-' + (it.season || 0),
                class: "wait-card"
              }, [
                _createElementVNode$2("div", _hoisted_8$2, [
                  (posterOf(it))
                    ? (_openBlock$2(), _createElementBlock$2("img", {
                        key: 0,
                        src: posterOf(it),
                        class: "wait-poster-img",
                        alt: "",
                        onError: $event => (fillPoster(it))
                      }, null, 40, _hoisted_9$2))
                    : (_openBlock$2(), _createElementBlock$2("div", _hoisted_10$2, _toDisplayString$2((it.title || '?')[0]), 1)),
                  _createElementVNode$2("span", _hoisted_11$2, _toDisplayString$2(tab.value === 'confirm' ? '待确认' : '正在洗'), 1)
                ]),
                _createElementVNode$2("div", _hoisted_12$2, _toDisplayString$2(it.title), 1),
                _createElementVNode$2("div", _hoisted_13$2, _toDisplayString$2(it.reason || ''), 1),
                _createElementVNode$2("div", _hoisted_14$1, [
                  (tab.value === 'confirm')
                    ? (_openBlock$2(), _createElementBlock$2(_Fragment$2, { key: 0 }, [
                        _createElementVNode$2("button", {
                          class: "wait-sub-btn",
                          onClick: $event => (subscribeOne(it))
                        }, "订阅", 8, _hoisted_15$1),
                        _createElementVNode$2("button", {
                          class: "wait-skip",
                          onClick: $event => (skipCandidate(it))
                        }, "跳过", 8, _hoisted_16$1)
                      ], 64))
                    : (_openBlock$2(), _createElementBlock$2("button", {
                        key: 1,
                        class: "wait-skip",
                        onClick: $event => (deleteWashing(it))
                      }, "删除订阅", 8, _hoisted_17$1))
                ])
              ]))
            }), 128))
          ]))
  ]))
}
}

};
const Waiting = /*#__PURE__*/_export_sfc(_sfc_main$2, [['__scopeId',"data-v-e173f169"]]);

const {createElementVNode:_createElementVNode$1,normalizeClass:_normalizeClass$1,vModelText:_vModelText,withDirectives:_withDirectives,openBlock:_openBlock$1,createElementBlock:_createElementBlock$1,createCommentVNode:_createCommentVNode$1,renderList:_renderList$1,Fragment:_Fragment$1,toDisplayString:_toDisplayString$1} = await importShared('vue');


const _hoisted_1$1 = { class: "page-pane" };
const _hoisted_2$1 = { class: "page-head" };
const _hoisted_3$1 = { class: "page-actions" };
const _hoisted_4$1 = ["disabled"];
const _hoisted_5$1 = { class: "settings-grid" };
const _hoisted_6$1 = { class: "set-card" };
const _hoisted_7$1 = { class: "set-row" };
const _hoisted_8$1 = { class: "set-row" };
const _hoisted_9$1 = { class: "set-row" };
const _hoisted_10$1 = {
  class: "set-card",
  style: {"margin-top":"12px"}
};
const _hoisted_11$1 = {
  key: 0,
  class: "dash-empty"
};
const _hoisted_12$1 = { class: "libgroup-head" };
const _hoisted_13$1 = { class: "libgroup-url" };
const _hoisted_14 = { class: "libgroup-count" };
const _hoisted_15 = { class: "libgrid" };
const _hoisted_16 = ["checked", "onChange"];
const _hoisted_17 = {
  class: "set-card",
  style: {"margin-top":"12px"}
};
const _hoisted_18 = {
  key: 0,
  class: "dash-empty"
};

const {computed: computed$1,onMounted: onMounted$1,ref: ref$1} = await importShared('vue');


const _sfc_main$1 = {
  __name: 'SettingsView',
  props: {
  api: { type: Object, default: () => ({}) },
  target: { type: String, default: '' },
  refreshKey: { type: Number, default: 0 },
  initialConfig: { type: Object, default: () => ({}) },
},
  emits: ['action', 'notify', 'navigate'],
  setup(__props, { emit: __emit }) {

const props = __props;
const emit = __emit;

const enabled = ref$1(false);
const notifyOn = ref$1(false);
const scanInterval = ref$1(0);
const movieRule = ref$1('');
const tvRule = ref$1('');
const ruleGroups = ref$1([]);
const servers = ref$1([]);
const libraryRules = ref$1({});
const selectedMap = ref$1({});
ref$1(false);
const saving = ref$1(false);
ref$1(false);

computed$1(() => ruleGroups.value.map(g => ({ title: g.name || g.rule || g, value: g.rule || g.name || g })));
computed$1(() => {
  const names = new Set();
  for (const sv of servers.value || []) for (const l of (sv.libraries || [])) if (l.Name) names.add(l.Name);
  return [...names].sort()
});

function isChecked(skey, id) { return !!((selectedMap.value[skey] || {})[id]) }
function setChecked(skey, id, v) {
  if (!selectedMap.value[skey]) selectedMap.value[skey] = {};
  selectedMap.value[skey][id] = !!v;
}
function libCount(skey) { return Object.keys(selectedMap.value[skey] || {}).filter(k => selectedMap.value[skey][k]).length }

async function load() {
  try {
    const [cfg, libs, rules] = await Promise.all([
      api.get(props.api, '/config'),
      api.get(props.api, '/emby_libraries'),
      api.get(props.api, '/wash_rules'),
    ]);
    enabled.value = !!cfg.enabled;
    notifyOn.value = !!cfg.notify;
    scanInterval.value = cfg.scan_interval || 0;
    movieRule.value = cfg.wash_default_movie_rule || '';
    tvRule.value = cfg.wash_default_tv_rule || '';
    const raw = cfg.library_rules || {};
    const norm = {};
    for (const k in raw) {
      const v = raw[k];
      norm[k] = typeof v === 'string'
        ? { mode: 'mp', rule: v, custom: { resolution: 'any', min_bitrate: 0, zh_sub: false, audio: 'any' } }
        : { mode: v?.mode || 'global', rule: v?.rule || '',
            custom: { resolution: 'any', min_bitrate: 0, zh_sub: false, audio: 'any', ...(v?.custom || {}) } };
    }
    libraryRules.value = norm;
    const data = libs?.data ?? (Array.isArray(libs) ? libs : []);
    servers.value = Array.isArray(data) ? data : [];
    ruleGroups.value = rules?.all || rules?.rules || [];
    const sel = cfg.selected_libraries || {};
    const sm = {};
    for (const k in sel) {
      sm[k] = {};
      for (const id of (sel[k] || [])) sm[k][String(id)] = true;
    }
    selectedMap.value = sm;
  } catch (e) { emit('notify', e.message || '加载失败'); }
}
async function save() {
  saving.value = true;
  try {
    const selectedLibraries = {};
    for (const sv of servers.value || []) {
      const m = selectedMap.value[sv.skey] || {};
      selectedLibraries[sv.skey] = Object.keys(m).filter(id => m[id]);
    }
    await api.post(props.api, '/config', {
      enabled: enabled.value,
      selected_libraries: selectedLibraries,
      notify: notifyOn.value,
      scan_interval: Number(scanInterval.value) || 0,
      wash_default_movie_rule: movieRule.value || '',
      wash_default_tv_rule: tvRule.value || '',
      library_rules: libraryRules.value,
    });
    emit('notify', '配置已保存');
    emit('action');
  } catch (e) { emit('notify', e.message || '保存失败'); }
  finally { saving.value = false; }
}
onMounted$1(load);

return (_ctx, _cache) => {
  return (_openBlock$1(), _createElementBlock$1("div", _hoisted_1$1, [
    _createElementVNode$1("div", _hoisted_2$1, [
      _cache[3] || (_cache[3] = _createElementVNode$1("div", null, [
        _createElementVNode$1("div", { class: "page-title" }, "设置"),
        _createElementVNode$1("div", { class: "page-sub" }, "扫描、订阅、媒体库")
      ], -1)),
      _createElementVNode$1("div", _hoisted_3$1, [
        _createElementVNode$1("button", {
          class: "btn btn-primary",
          disabled: saving.value,
          onClick: save
        }, "保存设置", 8, _hoisted_4$1)
      ])
    ]),
    _createElementVNode$1("div", _hoisted_5$1, [
      _createElementVNode$1("section", _hoisted_6$1, [
        _cache[7] || (_cache[7] = _createElementVNode$1("div", { class: "set-title" }, "基础", -1)),
        _createElementVNode$1("div", _hoisted_7$1, [
          _cache[4] || (_cache[4] = _createElementVNode$1("div", null, [
            _createElementVNode$1("b", null, "启用插件"),
            _createElementVNode$1("span", null, "关闭后不再定时扫描")
          ], -1)),
          _createElementVNode$1("button", {
            class: _normalizeClass$1(["switch", { on: enabled.value }]),
            onClick: _cache[0] || (_cache[0] = $event => (enabled.value = !enabled.value))
          }, null, 2)
        ]),
        _createElementVNode$1("div", _hoisted_8$1, [
          _cache[5] || (_cache[5] = _createElementVNode$1("div", null, [
            _createElementVNode$1("b", null, "通知"),
            _createElementVNode$1("span", null, "任务完成/失败推送 MP")
          ], -1)),
          _createElementVNode$1("button", {
            class: _normalizeClass$1(["switch", { on: notifyOn.value }]),
            onClick: _cache[1] || (_cache[1] = $event => (notifyOn.value = !notifyOn.value))
          }, null, 2)
        ]),
        _createElementVNode$1("div", _hoisted_9$1, [
          _cache[6] || (_cache[6] = _createElementVNode$1("div", null, [
            _createElementVNode$1("b", null, "扫描周期"),
            _createElementVNode$1("span", null, "分钟，0 为关闭")
          ], -1)),
          _withDirectives(_createElementVNode$1("input", {
            class: "set-line",
            type: "number",
            "onUpdate:modelValue": _cache[2] || (_cache[2] = $event => ((scanInterval).value = $event))
          }, null, 512), [
            [
              _vModelText,
              scanInterval.value,
              void 0,
              { number: true }
            ]
          ])
        ])
      ])
    ]),
    _createElementVNode$1("section", _hoisted_10$1, [
      _cache[8] || (_cache[8] = _createElementVNode$1("div", { class: "set-title" }, "Emby 媒体库（扫描范围）", -1)),
      _cache[9] || (_cache[9] = _createElementVNode$1("div", {
        class: "efp-hint",
        style: {"font-size":"11px","opacity":".6","margin-bottom":"8px"}
      }, "勾选需要扫描/入库的媒体库；未勾选的库不会出现在媒体库页。", -1)),
      (!servers.value.length)
        ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_11$1, "未检测到 Emby 服务 —— 请先在 MP 接入 Emby"))
        : _createCommentVNode$1("", true),
      (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(servers.value, (sv) => {
        return (_openBlock$1(), _createElementBlock$1("div", {
          key: sv.skey,
          class: "libgroup"
        }, [
          _createElementVNode$1("div", _hoisted_12$1, [
            _createElementVNode$1("span", null, _toDisplayString$1(sv.server_name || sv.skey), 1),
            _createElementVNode$1("span", _hoisted_13$1, _toDisplayString$1(sv.server_url), 1),
            _createElementVNode$1("span", _hoisted_14, _toDisplayString$1(libCount(sv.skey)) + "/" + _toDisplayString$1((sv.libraries || []).length) + " 已选", 1)
          ]),
          _createElementVNode$1("div", _hoisted_15, [
            (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1((sv.libraries || []), (l) => {
              return (_openBlock$1(), _createElementBlock$1("label", {
                key: sv.skey + '-' + l.Id,
                class: "lib-cb"
              }, [
                _createElementVNode$1("input", {
                  type: "checkbox",
                  checked: isChecked(sv.skey, l.Id),
                  onChange: $event => (setChecked(sv.skey, l.Id, $event.target.checked))
                }, null, 40, _hoisted_16),
                _createElementVNode$1("span", null, _toDisplayString$1(l.Name), 1),
                _createElementVNode$1("em", null, _toDisplayString$1(l.Type || ''), 1)
              ]))
            }), 128))
          ])
        ]))
      }), 128))
    ]),
    _createElementVNode$1("section", _hoisted_17, [
      _cache[10] || (_cache[10] = _createElementVNode$1("div", { class: "set-title" }, "连接", -1)),
      (!servers.value.length)
        ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_18, "未连接 Emby"))
        : _createCommentVNode$1("", true),
      (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(servers.value, (sv) => {
        return (_openBlock$1(), _createElementBlock$1("div", {
          key: 'conn-' + sv.skey,
          class: "conn-row"
        }, [
          _createElementVNode$1("b", null, _toDisplayString$1(sv.server_name || sv.skey), 1),
          _createElementVNode$1("span", null, _toDisplayString$1(sv.server_url || ''), 1)
        ]))
      }), 128))
    ])
  ]))
}
}

};
const Settings = /*#__PURE__*/_export_sfc(_sfc_main$1, [['__scopeId',"data-v-04a29cb6"]]);

const {createElementVNode:_createElementVNode,openBlock:_openBlock,createElementBlock:_createElementBlock,renderList:_renderList,Fragment:_Fragment,createCommentVNode:_createCommentVNode,toDisplayString:_toDisplayString,createTextVNode:_createTextVNode,normalizeClass:_normalizeClass,resolveDynamicComponent:_resolveDynamicComponent,createBlock:_createBlock} = await importShared('vue');


const _hoisted_1 = { class: "efp-design" };
const _hoisted_2 = { class: "app" };
const _hoisted_3 = { class: "nav" };
const _hoisted_4 = { class: "brand" };
const _hoisted_5 = { class: "brand-mark" };
const _hoisted_6 = {
  class: "i",
  style: {"width":"16px","height":"16px","color":"#fff"},
  viewBox: "0 0 24 24"
};
const _hoisted_7 = ["onClick"];
const _hoisted_8 = {
  key: 0,
  class: "i",
  viewBox: "0 0 24 24"
};
const _hoisted_9 = {
  key: 1,
  class: "i",
  viewBox: "0 0 24 24"
};
const _hoisted_10 = {
  key: 2,
  class: "i",
  viewBox: "0 0 24 24"
};
const _hoisted_11 = {
  key: 3,
  class: "i",
  viewBox: "0 0 24 24"
};
const _hoisted_12 = { class: "content" };
const _hoisted_13 = {
  key: 0,
  class: "efp-toast"
};

const {computed,getCurrentInstance,onMounted,ref} = await importShared('vue');


const _sfc_main = {
  __name: 'AppFrame',
  props: {
  api: { type: Object, default: () => ({}) },
  nativeSubscribe: { type: Function, default: null },
  navKey: { type: String, default: 'main' },
  pluginId: { type: String, default: 'EmbyFileParam' },
  sourcePluginId: { type: String, default: '' },
  initialConfig: { type: Object, default: () => ({}) },
},
  emits: ['action', 'layout', 'close', 'save'],
  setup(__props, { emit: __emit }) {

const props = __props;
const emit = __emit;
const instance = getCurrentInstance();

const navItems = [
  { key: 'dashboard', title: '仪表盘' },
  { key: 'library', title: '媒体库' },
  { key: 'waiting', title: '洗版等待' },
  { key: 'settings', title: '设置' },
];
const active = ref('dashboard');
onMounted(() => { instance?.emit('layout', { maxWidth: '68rem' }); });
const toast = ref('');
let toastTimer = null;
function notify(msg) {
  toast.value = String(msg || '');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.value = ''; }, 2600);
}
const views = { dashboard: Dashboard, library: Library, waiting: Waiting, settings: Settings };
const currentView = computed(() => views[active.value] || Library);

function closePlugin() {
  try { emit('close'); } catch (e) {
    try { if (window.history.length > 1) window.history.back(); else if (window.close) window.close(); } catch (e2) {}
  }
}

return (_ctx, _cache) => {
  return (_openBlock(), _createElementBlock("div", _hoisted_1, [
    _createElementVNode("div", _hoisted_2, [
      _createElementVNode("aside", _hoisted_3, [
        _createElementVNode("div", _hoisted_4, [
          _createElementVNode("div", _hoisted_5, [
            (_openBlock(), _createElementBlock("svg", _hoisted_6, [...(_cache[2] || (_cache[2] = [
              _createElementVNode("rect", {
                x: "3",
                y: "4",
                width: "18",
                height: "16",
                rx: "2"
              }, null, -1),
              _createElementVNode("path", { d: "M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" }, null, -1)
            ]))]))
          ]),
          _cache[3] || (_cache[3] = _createElementVNode("div", null, [
            _createElementVNode("div", { class: "brand-title" }, "文件参数提取"),
            _createElementVNode("div", { class: "brand-sub" }, "EMBY FILE PARAM")
          ], -1))
        ]),
        _cache[8] || (_cache[8] = _createElementVNode("div", { class: "nav-sep" }, null, -1)),
        (_openBlock(), _createElementBlock(_Fragment, null, _renderList(navItems, (item) => {
          return _createElementVNode("div", {
            key: item.key,
            class: _normalizeClass(["nav-item", { active: active.value === item.key }]),
            onClick: $event => (active.value = item.key)
          }, [
            (item.key === 'dashboard')
              ? (_openBlock(), _createElementBlock("svg", _hoisted_8, [...(_cache[4] || (_cache[4] = [
                  _createElementVNode("rect", {
                    x: "3",
                    y: "3",
                    width: "7.5",
                    height: "7.5",
                    rx: "1.6"
                  }, null, -1),
                  _createElementVNode("rect", {
                    x: "13.5",
                    y: "3",
                    width: "7.5",
                    height: "7.5",
                    rx: "1.6"
                  }, null, -1),
                  _createElementVNode("rect", {
                    x: "3",
                    y: "13.5",
                    width: "7.5",
                    height: "7.5",
                    rx: "1.6"
                  }, null, -1),
                  _createElementVNode("rect", {
                    x: "13.5",
                    y: "13.5",
                    width: "7.5",
                    height: "7.5",
                    rx: "1.6"
                  }, null, -1)
                ]))]))
              : (item.key === 'library')
                ? (_openBlock(), _createElementBlock("svg", _hoisted_9, [...(_cache[5] || (_cache[5] = [
                    _createElementVNode("rect", {
                      x: "3",
                      y: "4.5",
                      width: "18",
                      height: "15",
                      rx: "2.2"
                    }, null, -1),
                    _createElementVNode("path", { d: "M3 9h18M8 4.5v15M16 4.5v15" }, null, -1)
                  ]))]))
                : (item.key === 'waiting')
                  ? (_openBlock(), _createElementBlock("svg", _hoisted_10, [...(_cache[6] || (_cache[6] = [
                      _createElementVNode("path", { d: "M4 6.5h11M4 12h8M4 17.5h6" }, null, -1),
                      _createElementVNode("path", { d: "M17 12.2l4 2.2-4 2.2z" }, null, -1)
                    ]))]))
                  : (_openBlock(), _createElementBlock("svg", _hoisted_11, [...(_cache[7] || (_cache[7] = [
                      _createElementVNode("circle", {
                        cx: "12",
                        cy: "12",
                        r: "3"
                      }, null, -1),
                      _createElementVNode("path", { d: "M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" }, null, -1)
                    ]))])),
            _createTextVNode(" " + _toDisplayString(item.title), 1)
          ], 10, _hoisted_7)
        }), 64)),
        _cache[9] || (_cache[9] = _createElementVNode("div", { class: "nav-foot" }, [
          _createElementVNode("div", { class: "emby-chip" }, [
            _createElementVNode("span", { class: "dot ok" }),
            _createElementVNode("b", null, "Emby"),
            _createElementVNode("em", null, "在线")
          ]),
          _createElementVNode("div", { class: "foot-sub" }, "文件参数插件")
        ], -1))
      ]),
      _createElementVNode("main", _hoisted_12, [
        (_openBlock(), _createBlock(_resolveDynamicComponent(currentView.value), {
          api: props.api,
          target: active.value,
          "initial-config": props.initialConfig,
          onAction: _cache[0] || (_cache[0] = $event => (emit('action', $event))),
          onNotify: notify,
          onNavigate: _cache[1] || (_cache[1] = $event => (active.value = $event))
        }, null, 40, ["api", "target", "initial-config"])),
        (toast.value)
          ? (_openBlock(), _createElementBlock("div", _hoisted_13, _toDisplayString(toast.value), 1))
          : _createCommentVNode("", true)
      ]),
      _createElementVNode("button", {
        type: "button",
        class: "close",
        title: "关闭插件",
        onClick: closePlugin
      }, "×")
    ])
  ]))
}
}

};
const AppFrame = /*#__PURE__*/_export_sfc(_sfc_main, [['__scopeId',"data-v-221f4836"]]);

export { AppFrame as A };
