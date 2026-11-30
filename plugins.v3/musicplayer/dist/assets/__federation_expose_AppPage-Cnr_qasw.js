import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { M as MusicLibrary } from './MusicLibrary-Bnkg_NMd.js';

const {openBlock:_openBlock,createBlock:_createBlock} = await importShared('vue');


const _sfc_main = {
  __name: 'AppPage',
  props: {
  // 原生 App 容器可能不注入 axios 实例，插件内部会回落到桥接请求
  api: { type: Object, default: null },
  // MoviePilot App 注入的插件 SDK（含 native.audio 能力）
  hostSdk: { type: Object, default: null },
  pluginId: { type: String, default: 'MusicPlayer' },
  navKey: { type: String, default: 'main' },
},
  setup(__props) {



return (_ctx, _cache) => {
  return (_openBlock(), _createBlock(MusicLibrary, {
    api: __props.api,
    "host-sdk": __props.hostSdk,
    mode: "page"
  }, null, 8, ["api", "host-sdk"]))
}
}

};

export { _sfc_main as default };
