import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { a as api } from './client-C5_Ees0Q.js';

const {resolveComponent:_resolveComponent,openBlock:_openBlock,createBlock:_createBlock,createCommentVNode:_createCommentVNode,toDisplayString:_toDisplayString,createElementVNode:_createElementVNode,createTextVNode:_createTextVNode,withCtx:_withCtx,createVNode:_createVNode,Fragment:_Fragment,createElementBlock:_createElementBlock,mergeProps:_mergeProps} = await importShared('vue');


const _hoisted_1 = { class: "text-h5" };
const _hoisted_2 = { class: "text-caption mt-1" };

const {onMounted,ref} = await importShared('vue');


const _sfc_main = {
  __name: 'Dashboard',
  props: {
  config: { type: Object, default: () => ({}) },
  allowRefresh: { type: Boolean, default: true },
  api: { type: Object, default: () => ({}) },
  pluginId: { type: String, default: 'EmbyFileParam' },
  sourcePluginId: { type: String, default: '' },
  nativeSubscribe: { type: Function, default: null },
},
  emits: ['action'],
  setup(__props, { emit: __emit }) {

const props = __props;
const loading = ref(true);
const stat = ref({ movies: 0, series: 0, episodes: 0 });

async function load() {
  loading.value = true;
  try {
    const s = await api.get(props.api, '/status');
    const servers = s?.servers || [];
    for (const sv of servers) {
      stat.value.movies += sv?.stats?.movies || 0;
      stat.value.series += sv?.stats?.series || 0;
      stat.value.episodes += sv?.stats?.episodes || 0;
    }
  } catch (e) {
    stat.value = { movies: 0, series: 0, episodes: 0 };
  }
  loading.value = false;
}
onMounted(load);

return (_ctx, _cache) => {
  const _component_v_progress_circular = _resolveComponent("v-progress-circular");
  const _component_v_icon = _resolveComponent("v-icon");
  const _component_v_btn = _resolveComponent("v-btn");
  const _component_v_card_text = _resolveComponent("v-card-text");
  const _component_v_card = _resolveComponent("v-card");
  const _component_v_hover = _resolveComponent("v-hover");

  return (_openBlock(), _createBlock(_component_v_hover, null, {
    default: _withCtx(({ isHovering, props: hoverProps }) => [
      _createVNode(_component_v_card, _mergeProps(hoverProps, { class: "w-100" }), {
        default: _withCtx(() => [
          _createVNode(_component_v_card_text, { class: "text-center pa-4" }, {
            default: _withCtx(() => [
              (loading.value)
                ? (_openBlock(), _createBlock(_component_v_progress_circular, {
                    key: 0,
                    indeterminate: "",
                    size: "32",
                    color: "primary"
                  }))
                : (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                    _createElementVNode("div", _hoisted_1, _toDisplayString(stat.value.movies + stat.value.series + stat.value.episodes), 1),
                    _cache[1] || (_cache[1] = _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "已解析文件", -1)),
                    _createElementVNode("div", _hoisted_2, _toDisplayString(stat.value.movies) + " 电影 / " + _toDisplayString(stat.value.series) + " 剧集 / " + _toDisplayString(stat.value.episodes) + " 单集", 1),
                    (__props.allowRefresh)
                      ? (_openBlock(), _createBlock(_component_v_btn, {
                          key: 0,
                          size: "x-small",
                          variant: "flat",
                          class: "mt-1",
                          color: "primary",
                          onClick: load
                        }, {
                          default: _withCtx(() => [
                            _createVNode(_component_v_icon, { size: "16" }, {
                              default: _withCtx(() => [...(_cache[0] || (_cache[0] = [
                                _createTextVNode("mdi-refresh", -1)
                              ]))]),
                              _: 1
                            })
                          ]),
                          _: 1
                        }))
                      : _createCommentVNode("", true)
                  ], 64))
            ]),
            _: 1
          })
        ]),
        _: 1
      }, 16)
    ]),
    _: 1
  }))
}
}

};

export { _sfc_main as default };
