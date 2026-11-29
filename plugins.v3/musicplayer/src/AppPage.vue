<script setup>
import MusicLibrary from './components/MusicLibrary.vue'

defineProps({
  // 原生 App 容器可能不注入 axios 实例，插件内部会回落到桥接请求
  api: { type: Object, default: null },
  // MoviePilot App 注入的插件 SDK（含 native.audio 能力）
  hostSdk: { type: Object, default: null },
  pluginId: { type: String, default: 'MusicPlayer' },
  navKey: { type: String, default: 'main' },
})
</script>

<template>
  <MusicLibrary :api="api" :host-sdk="hostSdk" mode="page" />
</template>
