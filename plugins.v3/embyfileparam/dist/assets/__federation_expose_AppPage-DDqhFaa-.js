import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { A as AppFrame } from './AppFrame-BEfPAw1e.js';

const {openBlock:_openBlock,createBlock:_createBlock} = await importShared('vue');


const _sfc_main = {
  __name: 'AppPage',
  props: {
  api: { type: Object, default: () => ({}) },
  nativeSubscribe: { type: Function, default: null },
  navKey: { type: String, default: 'main' },
  pluginId: { type: String, default: 'EmbyFileParam' },
  sourcePluginId: { type: String, default: '' },
  initialConfig: { type: Object, default: () => ({}) },
},
  emits: ['action', 'layout', 'close', 'save'],
  setup(__props) {




return (_ctx, _cache) => {
  return (_openBlock(), _createBlock(AppFrame, {
    api: __props.api,
    "native-subscribe": __props.nativeSubscribe,
    "nav-key": __props.navKey,
    "plugin-id": __props.pluginId,
    "source-plugin-id": __props.sourcePluginId,
    "initial-config": __props.initialConfig,
    onAction: _cache[0] || (_cache[0] = $event => (_ctx.$emit('action', $event))),
    onLayout: _cache[1] || (_cache[1] = $event => (_ctx.$emit('layout', $event))),
    onClose: _cache[2] || (_cache[2] = $event => (_ctx.$emit('close'))),
    onSave: _cache[3] || (_cache[3] = $event => (_ctx.$emit('save', $event)))
  }, null, 8, ["api", "native-subscribe", "nav-key", "plugin-id", "source-plugin-id", "initial-config"]))
}
}

};

export { _sfc_main as default };
