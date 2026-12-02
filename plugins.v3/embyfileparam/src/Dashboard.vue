<script setup>
import { onMounted, ref } from 'vue'
import api from './api/client.js'

const props = defineProps({
  config: { type: Object, default: () => ({}) },
  allowRefresh: { type: Boolean, default: true },
  api: { type: Object, default: () => ({}) },
  pluginId: { type: String, default: 'EmbyFileParam' },
  sourcePluginId: { type: String, default: '' },
  nativeSubscribe: { type: Function, default: null },
})
const emit = defineEmits(['action'])
const loading = ref(true)
const stat = ref({ movies: 0, series: 0, episodes: 0 })

async function load() {
  loading.value = true
  try {
    const s = await api.get(props.api, '/status')
    const servers = s?.servers || []
    for (const sv of servers) {
      stat.value.movies += sv?.stats?.movies || 0
      stat.value.series += sv?.stats?.series || 0
      stat.value.episodes += sv?.stats?.episodes || 0
    }
  } catch (e) {
    stat.value = { movies: 0, series: 0, episodes: 0 }
  }
  loading.value = false
}
onMounted(load)
</script>

<template>
  <v-hover>
    <template #default="{ isHovering, props: hoverProps }">
      <v-card v-bind="hoverProps" class="w-100">
        <v-card-text class="text-center pa-4">
          <v-progress-circular v-if="loading" indeterminate size="32" color="primary"></v-progress-circular>
          <template v-else>
            <div class="text-h5">{{ stat.movies + stat.series + stat.episodes }}</div>
            <div class="text-caption text-medium-emphasis">已解析文件</div>
            <div class="text-caption mt-1">{{ stat.movies }} 电影 / {{ stat.series }} 剧集 / {{ stat.episodes }} 单集</div>
            <v-btn v-if="allowRefresh" size="x-small" variant="flat" class="mt-1" color="primary" @click="load">
              <v-icon size="16">mdi-refresh</v-icon>
            </v-btn>
          </template>
        </v-card-text>
      </v-card>
    </template>
  </v-hover>
</template>