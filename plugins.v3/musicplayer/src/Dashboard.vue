<script setup>
/**
 * MoviePilot 仪表盘小组件：跨页面显示当前播放并控制。
 * 播放状态来自 playback 单例，与插件弹窗/全页共享。
 */
import { computed } from 'vue'
import { current, playing, progress, duration, toggle, next, prev, seekTo } from './playback'

const props = defineProps({
  api: { type: Object, default: null },
  config: { type: Object, default: null },
  allowRefresh: { type: Boolean, default: true },
  pluginId: { type: String, default: 'MusicPlayer' },
  sourcePluginId: { type: String, default: '' },
  nativeSubscribe: { type: Object, default: null },
})

const emptyTitle = computed(() => props.config?.attrs?.title || '音乐播放器')

function assetUrl(relative) {
  if (!relative) return ''
  const base = props.api?.defaults?.baseURL || window.MoviePilotAPI?.defaults?.baseURL || '/api/v1'
  return `${String(base).replace(/\/$/, '')}/${String(relative).replace(/^\//, '')}`
}

const coverUrl = computed(() => assetUrl(current.value?.cover_url))
function displayTitle(track) {
  if (!track) return ''
  const name = String(track.title || '')
  const zh = String(track.title_zh || '').trim()
  return zh && zh !== name.trim() ? `${name} · ${zh}` : name
}
const title = computed(() => displayTitle(current.value) || '音乐播放器')
const artist = computed(() => {
  const track = current.value
  if (!track) return ''
  return [track.artist, track.album].filter(Boolean).join(' · ')
})
const progressPct = computed(() =>
  duration.value ? Math.min(100, Math.max(0, (progress.value / duration.value) * 100)) : 0,
)

function fmt(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const value = Math.floor(seconds)
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`
}

function openPlayer() {
  location.hash = `#/plugin-app/${props.pluginId || 'MusicPlayer'}/main`
}

function onSeek(event) {
  if (!duration.value) return
  const rect = event.currentTarget.getBoundingClientRect()
  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
  seekTo(ratio * duration.value)
}

function hideCover(event) {
  event.target.style.display = 'none'
}
</script>

<template>
  <div class="mp-dash">
    <div v-if="!current" class="mp-dash-empty" @click="openPlayer">
      <div class="mp-dash-disc">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6zm-2 14a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"
          />
        </svg>
      </div>
      <div class="mp-dash-empty-text">
        <div class="mp-dash-empty-title">{{ emptyTitle }}</div>
        <div class="mp-dash-empty-sub">打开音乐库挑选歌曲</div>
      </div>
    </div>

    <template v-else>
      <div class="mp-dash-head">
        <button class="mp-dash-cover" title="打开音乐库" @click="openPlayer">
          <img v-if="coverUrl" :src="coverUrl" alt="" @error="hideCover" />
          <svg v-else viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6zm-2 14a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"
            />
          </svg>
        </button>
        <button class="mp-dash-meta" title="打开音乐库" @click="openPlayer">
          <span class="mp-dash-title">{{ title }}</span>
          <span class="mp-dash-artist">{{ artist || '未知艺人' }}</span>
        </button>
        <span v-if="playing" class="mp-dash-eq" aria-hidden="true"><i></i><i></i><i></i></span>
      </div>

      <div class="mp-dash-progress" title="点击跳转" @click="onSeek">
        <span class="mp-dash-fill" :style="{ width: `${progressPct}%` }"></span>
      </div>

      <div class="mp-dash-foot">
        <span class="mp-dash-time">{{ fmt(progress) }} / {{ fmt(duration) }}</span>
        <div class="mp-dash-controls">
          <button title="上一首" @click="prev">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
            </svg>
          </button>
          <button class="mp-dash-play" :title="playing ? '暂停' : '播放'" @click="toggle">
            <svg v-if="playing" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
            </svg>
            <svg v-else viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
          <button title="下一首" @click="next">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
            </svg>
          </button>
        </div>
        <button class="mp-dash-open" title="打开音乐库" @click="openPlayer">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7zM5 5h5V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5h-2v5H5V5z" />
          </svg>
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.mp-dash {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 128px;
  height: 100%;
  padding: 12px 14px;
  border-radius: var(--app-surface-radius, 12px);
  border: 1px solid rgba(var(--v-border-color, 255, 255, 255), 0.14);
  background:
    linear-gradient(135deg, rgba(var(--v-theme-primary, 139, 92, 246), 0.12), transparent 60%),
    rgba(var(--v-theme-surface, 24, 24, 30), 0.82);
  color: rgba(var(--v-theme-on-surface, 255, 255, 255), 0.92);
  backdrop-filter: blur(14px);
  overflow: hidden;
}

.mp-dash-empty {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 100%;
  cursor: pointer;
}

.mp-dash-disc,
.mp-dash-cover {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border: 0;
  border-radius: 10px;
  background: rgba(var(--v-theme-primary, 139, 92, 246), 0.16);
  color: rgb(var(--v-theme-primary, 196, 154, 255));
  overflow: hidden;
}

.mp-dash-disc svg,
.mp-dash-cover svg {
  width: 26px;
  height: 26px;
  fill: currentColor;
}

.mp-dash-cover {
  padding: 0;
  cursor: pointer;
}

.mp-dash-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.mp-dash-empty-title {
  font-size: 15px;
  font-weight: 600;
}

.mp-dash-empty-sub {
  margin-top: 2px;
  font-size: 12px;
  opacity: 0.55;
}

.mp-dash-head {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.mp-dash-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.mp-dash-title {
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mp-dash-artist {
  font-size: 12px;
  opacity: 0.58;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mp-dash-eq {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 14px;
  margin-left: auto;
  padding-right: 2px;
}

.mp-dash-eq i {
  width: 3px;
  border-radius: 2px;
  background: rgb(var(--v-theme-primary, 196, 154, 255));
  animation: mp-dash-bounce 900ms ease-in-out infinite;
}

.mp-dash-eq i:nth-child(1) {
  height: 60%;
  animation-delay: -200ms;
}

.mp-dash-eq i:nth-child(2) {
  height: 100%;
  animation-delay: -500ms;
}

.mp-dash-eq i:nth-child(3) {
  height: 45%;
  animation-delay: -100ms;
}

@keyframes mp-dash-bounce {
  0%,
  100% {
    transform: scaleY(0.45);
  }
  50% {
    transform: scaleY(1);
  }
}

.mp-dash-progress {
  position: relative;
  height: 4px;
  border-radius: 999px;
  background: rgba(var(--v-theme-on-surface, 255, 255, 255), 0.14);
  cursor: pointer;
  overflow: hidden;
}

.mp-dash-fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: inherit;
  background: rgb(var(--v-theme-primary, 139, 92, 246));
}

.mp-dash-foot {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
}

.mp-dash-time {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  opacity: 0.55;
  white-space: nowrap;
}

.mp-dash-controls {
  display: flex;
  align-items: center;
  gap: 2px;
  margin: 0 auto;
}

.mp-dash-controls button,
.mp-dash-open {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  cursor: pointer;
  opacity: 0.85;
}

.mp-dash-controls button:hover,
.mp-dash-open:hover {
  background: rgba(var(--v-theme-on-surface, 255, 255, 255), 0.08);
  opacity: 1;
}

.mp-dash-controls button:disabled {
  opacity: 0.3;
  cursor: default;
}

.mp-dash-controls svg,
.mp-dash-open svg {
  width: 18px;
  height: 18px;
  fill: currentColor;
}

.mp-dash-controls .mp-dash-play {
  width: 34px;
  height: 34px;
  background: rgb(var(--v-theme-primary, 139, 92, 246));
  color: rgb(var(--v-theme-on-primary, 255, 255, 255));
  opacity: 1;
}

.mp-dash-controls .mp-dash-play svg {
  width: 20px;
  height: 20px;
}

.mp-dash-open {
  opacity: 0.5;
}
</style>
