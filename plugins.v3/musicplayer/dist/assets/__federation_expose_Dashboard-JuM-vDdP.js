import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { c as current, d as duration, p as progress, a as playing, b as prev, t as toggle, n as next, s as seekTo } from './playback-DilfCeWL.js';
import { _ as _export_sfc } from './_plugin-vue_export-helper-BGDhcPVA.js';

const {unref:_unref,createElementVNode:_createElementVNode,openBlock:_openBlock,createElementBlock:_createElementBlock,toDisplayString:_toDisplayString,createCommentVNode:_createCommentVNode,normalizeStyle:_normalizeStyle,Fragment:_Fragment} = await importShared('vue');


const _hoisted_1 = { class: "mp-dash" };
const _hoisted_2 = { class: "mp-dash-empty-text" };
const _hoisted_3 = { class: "mp-dash-empty-title" };
const _hoisted_4 = { class: "mp-dash-head" };
const _hoisted_5 = ["src"];
const _hoisted_6 = {
  key: 1,
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_7 = { class: "mp-dash-title" };
const _hoisted_8 = { class: "mp-dash-artist" };
const _hoisted_9 = {
  key: 0,
  class: "mp-dash-eq",
  "aria-hidden": "true"
};
const _hoisted_10 = { class: "mp-dash-foot" };
const _hoisted_11 = { class: "mp-dash-time" };
const _hoisted_12 = { class: "mp-dash-controls" };
const _hoisted_13 = ["title"];
const _hoisted_14 = {
  key: 0,
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};
const _hoisted_15 = {
  key: 1,
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
};

const {computed} = await importShared('vue');


const _sfc_main = {
  __name: 'Dashboard',
  props: {
  api: { type: Object, default: null },
  config: { type: Object, default: null },
  allowRefresh: { type: Boolean, default: true },
  pluginId: { type: String, default: 'MusicPlayer' },
  sourcePluginId: { type: String, default: '' },
  nativeSubscribe: { type: Object, default: null },
},
  setup(__props) {

/**
 * MoviePilot 仪表盘小组件：跨页面显示当前播放并控制。
 * 播放状态来自 playback 单例，与插件弹窗/全页共享。
 */
const props = __props;

const emptyTitle = computed(() => props.config?.attrs?.title || '音乐播放器');

function assetUrl(relative) {
  if (!relative) return ''
  const base = props.api?.defaults?.baseURL || window.MoviePilotAPI?.defaults?.baseURL || '/api/v1';
  return `${String(base).replace(/\/$/, '')}/${String(relative).replace(/^\//, '')}`
}

const coverUrl = computed(() => assetUrl(current.value?.cover_url));
function displayTitle(track) {
  if (!track) return ''
  const name = String(track.title || '');
  const zh = String(track.title_zh || '').trim();
  return zh && zh !== name.trim() ? `${name} · ${zh}` : name
}
const title = computed(() => displayTitle(current.value) || '音乐播放器');
const artist = computed(() => {
  const track = current.value;
  if (!track) return ''
  return [track.artist, track.album].filter(Boolean).join(' · ')
});
const progressPct = computed(() =>
  duration.value ? Math.min(100, Math.max(0, (progress.value / duration.value) * 100)) : 0,
);

function fmt(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const value = Math.floor(seconds);
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`
}

function openPlayer() {
  location.hash = `#/plugin-app/${props.pluginId || 'MusicPlayer'}/main`;
}

function onSeek(event) {
  if (!duration.value) return
  const rect = event.currentTarget.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  seekTo(ratio * duration.value);
}

function hideCover(event) {
  event.target.style.display = 'none';
}

return (_ctx, _cache) => {
  return (_openBlock(), _createElementBlock("div", _hoisted_1, [
    (!_unref(current))
      ? (_openBlock(), _createElementBlock("div", {
          key: 0,
          class: "mp-dash-empty",
          onClick: openPlayer
        }, [
          _cache[4] || (_cache[4] = _createElementVNode("div", { class: "mp-dash-disc" }, [
            _createElementVNode("svg", {
              viewBox: "0 0 24 24",
              "aria-hidden": "true"
            }, [
              _createElementVNode("path", { d: "M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6zm-2 14a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" })
            ])
          ], -1)),
          _createElementVNode("div", _hoisted_2, [
            _createElementVNode("div", _hoisted_3, _toDisplayString(emptyTitle.value), 1),
            _cache[3] || (_cache[3] = _createElementVNode("div", { class: "mp-dash-empty-sub" }, "打开音乐库挑选歌曲", -1))
          ])
        ]))
      : (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
          _createElementVNode("div", _hoisted_4, [
            _createElementVNode("button", {
              class: "mp-dash-cover",
              title: "打开音乐库",
              onClick: openPlayer
            }, [
              (coverUrl.value)
                ? (_openBlock(), _createElementBlock("img", {
                    key: 0,
                    src: coverUrl.value,
                    alt: "",
                    onError: hideCover
                  }, null, 40, _hoisted_5))
                : (_openBlock(), _createElementBlock("svg", _hoisted_6, [...(_cache[5] || (_cache[5] = [
                    _createElementVNode("path", { d: "M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6zm-2 14a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" }, null, -1)
                  ]))]))
            ]),
            _createElementVNode("button", {
              class: "mp-dash-meta",
              title: "打开音乐库",
              onClick: openPlayer
            }, [
              _createElementVNode("span", _hoisted_7, _toDisplayString(title.value), 1),
              _createElementVNode("span", _hoisted_8, _toDisplayString(artist.value || '未知艺人'), 1)
            ]),
            (_unref(playing))
              ? (_openBlock(), _createElementBlock("span", _hoisted_9, [...(_cache[6] || (_cache[6] = [
                  _createElementVNode("i", null, null, -1),
                  _createElementVNode("i", null, null, -1),
                  _createElementVNode("i", null, null, -1)
                ]))]))
              : _createCommentVNode("", true)
          ]),
          _createElementVNode("div", {
            class: "mp-dash-progress",
            title: "点击跳转",
            onClick: onSeek
          }, [
            _createElementVNode("span", {
              class: "mp-dash-fill",
              style: _normalizeStyle({ width: `${progressPct.value}%` })
            }, null, 4)
          ]),
          _createElementVNode("div", _hoisted_10, [
            _createElementVNode("span", _hoisted_11, _toDisplayString(fmt(_unref(progress))) + " / " + _toDisplayString(fmt(_unref(duration))), 1),
            _createElementVNode("div", _hoisted_12, [
              _createElementVNode("button", {
                title: "上一首",
                onClick: _cache[0] || (_cache[0] = (...args) => (_unref(prev) && _unref(prev)(...args)))
              }, [...(_cache[7] || (_cache[7] = [
                _createElementVNode("svg", {
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true"
                }, [
                  _createElementVNode("path", { d: "M6 6h2v12H6zm3.5 6 8.5 6V6z" })
                ], -1)
              ]))]),
              _createElementVNode("button", {
                class: "mp-dash-play",
                title: _unref(playing) ? '暂停' : '播放',
                onClick: _cache[1] || (_cache[1] = (...args) => (_unref(toggle) && _unref(toggle)(...args)))
              }, [
                (_unref(playing))
                  ? (_openBlock(), _createElementBlock("svg", _hoisted_14, [...(_cache[8] || (_cache[8] = [
                      _createElementVNode("path", { d: "M6 5h4v14H6zm8 0h4v14h-4z" }, null, -1)
                    ]))]))
                  : (_openBlock(), _createElementBlock("svg", _hoisted_15, [...(_cache[9] || (_cache[9] = [
                      _createElementVNode("path", { d: "M8 5v14l11-7z" }, null, -1)
                    ]))]))
              ], 8, _hoisted_13),
              _createElementVNode("button", {
                title: "下一首",
                onClick: _cache[2] || (_cache[2] = (...args) => (_unref(next) && _unref(next)(...args)))
              }, [...(_cache[10] || (_cache[10] = [
                _createElementVNode("svg", {
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true"
                }, [
                  _createElementVNode("path", { d: "M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" })
                ], -1)
              ]))])
            ]),
            _createElementVNode("button", {
              class: "mp-dash-open",
              title: "打开音乐库",
              onClick: openPlayer
            }, [...(_cache[11] || (_cache[11] = [
              _createElementVNode("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                _createElementVNode("path", { d: "M14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7zM5 5h5V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5h-2v5H5V5z" })
              ], -1)
            ]))])
          ])
        ], 64))
  ]))
}
}

};
const Dashboard = /*#__PURE__*/_export_sfc(_sfc_main, [['__scopeId',"data-v-f3ec2426"]]);

export { Dashboard as default };
