<script setup>
import { onMounted } from 'vue'
import SettingsPanel from './components/SettingsPanel.vue'

defineProps({
  api: { type: Object, required: true },
  initialConfig: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['close', 'layout', 'save'])

onMounted(() => {
  // 与主窗口保持同一宽度；手机 PC 模式用接近 16:9 的窗口
  const coarse = window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
  let maxWidth = '76vw'
  if (coarse && window.innerWidth > 760) maxWidth = 'min(92vw, 960px)'
  else if (coarse || window.innerWidth <= 1024) maxWidth = 'calc(100vw - 12px)'
  emit('layout', { maxWidth })
})
</script>

<template>
  <div class="mp-config">
    <div class="mp-config-bar">
      <span class="mp-config-title">音乐播放器设置</span>
      <button class="mp-config-close" title="关闭" @click="emit('close')">✕</button>
    </div>
    <div class="mp-config-body">
      <SettingsPanel :api="api" />
    </div>
  </div>
</template>

<style scoped>
.mp-config {
  display: flex;
  flex-direction: column;
  height: min(860px, calc(100vh - 180px));
  min-height: 560px;
  background: #0a0b11;
}
.mp-config-bar {
  height: 44px;
  flex: none;
  display: flex;
  align-items: center;
  padding: 0 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.mp-config-title {
  font-size: 13px;
  font-weight: 700;
  color: #eef0f6;
}
.mp-config-close {
  margin-left: auto;
  width: 26px;
  height: 26px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: #9aa1b2;
  cursor: pointer;
}
.mp-config-close:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #eef0f6;
}
.mp-config-body {
  flex: 1;
  overflow-y: auto;
  padding: 14px 20px 10px;
}
@media (max-width: 760px) {
  .mp-config { height: calc(100vh - 120px); min-height: 420px; }
  .mp-config-body { padding: 10px 12px 8px; }
}
</style>
