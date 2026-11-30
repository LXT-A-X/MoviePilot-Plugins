import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { M as MusicLibrary } from './MusicLibrary-Bnkg_NMd.js';

const {openBlock:_openBlock,createBlock:_createBlock} = await importShared('vue');


const {onBeforeUnmount,onMounted} = await importShared('vue');


const _sfc_main = {
  __name: 'Page',
  props: {
  // 原生 App 容器可能不注入 axios 实例，插件内部会回落到桥接请求
  api: { type: Object, default: null },
  // MoviePilot App 注入的插件 SDK（含 native.audio 能力）
  hostSdk: { type: Object, default: null },
  pluginId: { type: String, default: 'MusicPlayer' },
  show_switch: { type: Boolean, default: true },
},
  emits: ['close', 'action', 'layout', 'switch'],
  setup(__props, { emit: __emit }) {

const emit = __emit;

/**
 * 宿主的 VDialog 在 <960px 时会 fullscreen。
 * 如果这时还下发 max-width，它会变成 .v-overlay__content 上的内联样式，
 * 覆盖 fullscreen 的 max-width:100%；而 fullscreen 又固定 left:0 / margin:0，
 * 结果就是弹窗贴左、右侧留一条空白。所以窄屏必须让宿主保持 100%。
 */
function syncLayout() {
  const width = window.innerWidth || document.documentElement?.clientWidth || 0;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  if (width < 960) {
    emit('layout', { maxWidth: '100%' });
    return
  }
  // 宽屏：手机/Pad PC 模式用接近 16:9 的窗口，PC 保持 76vw
  emit('layout', { maxWidth: coarse ? 'min(92vw, 960px)' : '76vw' });
}

onMounted(() => {
  syncLayout();
  window.addEventListener('resize', syncLayout);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncLayout);
});

return (_ctx, _cache) => {
  return (_openBlock(), _createBlock(MusicLibrary, {
    api: __props.api,
    "host-sdk": __props.hostSdk,
    "plugin-id": __props.pluginId,
    mode: "dialog",
    onClose: _cache[0] || (_cache[0] = $event => (emit('close')))
  }, null, 8, ["api", "host-sdk", "plugin-id"]))
}
}

};

export { _sfc_main as default };
