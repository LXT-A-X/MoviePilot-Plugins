import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { S as SettingsPanel } from './SettingsPanel-D0_oii0S.js';
import { _ as _export_sfc } from './_plugin-vue_export-helper-BGDhcPVA.js';

const {createElementVNode:_createElementVNode,createVNode:_createVNode,openBlock:_openBlock,createElementBlock:_createElementBlock} = await importShared('vue');


const _hoisted_1 = { class: "mp-config" };
const _hoisted_2 = { class: "mp-config-bar" };
const _hoisted_3 = { class: "mp-config-body" };

const {onMounted} = await importShared('vue');


const _sfc_main = {
  __name: 'Config',
  props: {
  api: { type: Object, required: true },
  initialConfig: { type: Object, default: () => ({}) },
},
  emits: ['close', 'layout', 'save'],
  setup(__props, { emit: __emit }) {



const emit = __emit;

onMounted(() => {
  // 与主窗口保持同一宽度；手机 PC 模式用接近 16:9 的窗口
  const coarse = window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  let maxWidth = '76vw';
  if (coarse && window.innerWidth > 760) maxWidth = 'min(92vw, 960px)';
  else if (coarse || window.innerWidth <= 1024) maxWidth = 'calc(100vw - 12px)';
  emit('layout', { maxWidth });
});

return (_ctx, _cache) => {
  return (_openBlock(), _createElementBlock("div", _hoisted_1, [
    _createElementVNode("div", _hoisted_2, [
      _cache[1] || (_cache[1] = _createElementVNode("span", { class: "mp-config-title" }, "音乐播放器设置", -1)),
      _createElementVNode("button", {
        class: "mp-config-close",
        title: "关闭",
        onClick: _cache[0] || (_cache[0] = $event => (emit('close')))
      }, "✕")
    ]),
    _createElementVNode("div", _hoisted_3, [
      _createVNode(SettingsPanel, { api: __props.api }, null, 8, ["api"])
    ])
  ]))
}
}

};
const Config = /*#__PURE__*/_export_sfc(_sfc_main, [['__scopeId',"data-v-d9daa5dd"]]);

export { Config as default };
