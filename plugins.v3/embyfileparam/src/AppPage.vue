<script setup>
import AppFrame from './components/AppFrame.vue'

defineProps({
  api: { type: Object, default: () => ({}) },
  nativeSubscribe: { type: Function, default: null },
  navKey: { type: String, default: 'main' },
  pluginId: { type: String, default: 'EmbyFileParam' },
  sourcePluginId: { type: String, default: '' },
  initialConfig: { type: Object, default: () => ({}) },
})
defineEmits(['action', 'layout', 'close', 'save'])
</script>

<template>
  <AppFrame
    :api="api" :native-subscribe="nativeSubscribe" :nav-key="navKey"
    :plugin-id="pluginId" :source-plugin-id="sourcePluginId" :initial-config="initialConfig"
    @action="$emit('action', $event)" @layout="$emit('layout', $event)"
    @close="$emit('close')" @save="$emit('save', $event)"
  />
</template>
