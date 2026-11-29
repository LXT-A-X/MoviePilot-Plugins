<script setup>
import { computed, onMounted, ref } from 'vue'
import client from '../api/client'

const props = defineProps({
  api: { type: Object, required: true },
})
const emit = defineEmits(['saved', 'netease-login'])

const loading = ref(true)
const saving = ref(false)
const message = ref('')
const stats = ref(null)
const neteaseAccount = ref({ logged_in: false, profile: {} })
const neteaseBusy = ref(false)
const form = ref({
  enabled: true,
  local_dirs_text: '',
  scan_interval: 0,
  online_cover: true,
  online_lyrics: true,
  online_backdrop: true,
  online_metadata: true,
  metadata_writeback: false,
  lyric_sources: ['netease', 'qq', 'lrclib'],
  lyrics_font_size: 22,
  lyrics_color: '#ffffff',
  lyrics_translation_size: 15,
  lyrics_translation_color: '#b9b4c7',
  cast_enabled: true,
  cast_codec: 'auto',
  cast_bitrate: 320,
  cast_pretranscode_next: true,
  cast_preload_count: 1,
  cast_keep_cache: false,
  cast_delete_delay_sec: 45,
  cast_discovery_enabled: true,
  cast_scan_lan: true,
  cast_scan_http: true,
  cast_scan_subnet: '',
  cast_api_base_override: '',
  media_session_enabled: true,
  transcode_codec: 'auto',
  transcode_bitrate: 320,
  fade_enabled: true,
  fade_seconds: 1,
  cache_max_mb: 2048,
  ffmpeg_path: '',
  netease_quality: 'exhigh',
})

const scanText = computed(() => {
  const scan = stats.value?.scan || {}
  if (scan.running) {
    return `扫描中：${scan.phase || ''} ${scan.files || 0} 个文件${scan.current ? ' · ' + scan.current : ''}`
  }
  return scan.message || '未扫描'
})

function splitLines(text) {
  return String(text || '')
    .replace(/，/g, ',')
    .replace(/\r/g, '\n')
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

async function load() {
  loading.value = true
  try {
    const [config, status, netease] = await Promise.all([
      client.get(props.api, '/config'),
      client.get(props.api, '/stats'),
      client.get(props.api, '/netease/status', { refresh: 1 }).catch(() => null),
    ])
    if (netease) {
      neteaseAccount.value = {
        logged_in: !!netease.logged_in,
        profile: netease.profile || {},
      }
    }
    stats.value = status
    form.value = {
      enabled: !!config.enabled,
      local_dirs_text: (config.local_dirs || []).join('\n'),
      scan_interval: Number(config.scan_interval) || 0,
      online_cover: !!config.online_cover,
      online_lyrics: !!config.online_lyrics,
      online_backdrop: !!config.online_backdrop,
      online_metadata: config.online_metadata !== false,
      metadata_writeback: !!config.metadata_writeback,
      lyric_sources: config.lyric_sources?.length ? [...config.lyric_sources] : ['netease', 'qq', 'lrclib'],
      lyrics_font_size: Number(config.lyrics_font_size) || 22,
      lyrics_color: config.lyrics_color || '#ffffff',
      lyrics_translation_size: Number(config.lyrics_translation_size) || 15,
      lyrics_translation_color: config.lyrics_translation_color || '#b9b4c7',
      cast_enabled: config.cast_enabled !== false,
      cast_codec: config.cast_codec || 'auto',
      cast_bitrate: Number(config.cast_bitrate) || 320,
      cast_pretranscode_next: config.cast_pretranscode_next !== false,
      cast_preload_count: Number(config.cast_preload_count) || 0,
      cast_keep_cache: !!config.cast_keep_cache,
      cast_delete_delay_sec: Number(config.cast_delete_delay_sec) || 0,
      cast_discovery_enabled: config.cast_discovery_enabled !== false,
      cast_scan_lan: config.cast_scan_lan !== false,
      cast_scan_http: config.cast_scan_http !== false,
      cast_scan_subnet: config.cast_scan_subnet || '',
      cast_api_base_override: config.cast_api_base_override || '',
      media_session_enabled: config.media_session_enabled !== false,
      transcode_codec: config.transcode_codec || 'auto',
      transcode_bitrate: Number(config.transcode_bitrate) || 320,
      fade_enabled: config.fade_enabled !== false,
      fade_seconds: Number(config.fade_seconds) || 1,
      cache_max_mb: Number(config.cache_max_mb) || 2048,
      ffmpeg_path: config.ffmpeg_path || '',
      netease_quality: config.netease_quality || 'exhigh',
    }
  } catch (error) {
    message.value = error.message || '配置加载失败'
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  message.value = ''
  try {
    await client.post(props.api, '/config', {
      enabled: form.value.enabled,
      local_dirs: splitLines(form.value.local_dirs_text),
      scan_interval: Number(form.value.scan_interval) || 0,
      online_cover: form.value.online_cover,
      online_lyrics: form.value.online_lyrics,
      online_backdrop: form.value.online_backdrop,
      online_metadata: form.value.online_metadata,
      metadata_writeback: form.value.metadata_writeback,
      lyric_sources: ['netease', 'qq', 'lrclib'].filter((name) => form.value.lyric_sources.includes(name)),
      lyrics_font_size: Number(form.value.lyrics_font_size) || 22,
      lyrics_color: form.value.lyrics_color,
      lyrics_translation_size: Number(form.value.lyrics_translation_size) || 15,
      lyrics_translation_color: form.value.lyrics_translation_color,
      cast_enabled: form.value.cast_enabled,
      cast_codec: form.value.cast_codec,
      cast_bitrate: Number(form.value.cast_bitrate) || 320,
      cast_pretranscode_next: form.value.cast_pretranscode_next,
      cast_preload_count: Number(form.value.cast_preload_count) || 0,
      cast_keep_cache: form.value.cast_keep_cache,
      cast_delete_delay_sec: Number(form.value.cast_delete_delay_sec) || 0,
      cast_discovery_enabled: form.value.cast_discovery_enabled,
      cast_scan_lan: form.value.cast_scan_lan,
      cast_scan_http: form.value.cast_scan_http,
      cast_scan_subnet: form.value.cast_scan_subnet,
      cast_api_base_override: form.value.cast_api_base_override,
      media_session_enabled: form.value.media_session_enabled,
      transcode_codec: form.value.transcode_codec,
      transcode_bitrate: Number(form.value.transcode_bitrate) || 320,
      fade_enabled: form.value.fade_enabled,
      fade_seconds: Number(form.value.fade_seconds) || 1,
      cache_max_mb: Number(form.value.cache_max_mb) || 2048,
      ffmpeg_path: form.value.ffmpeg_path,
      netease_quality: form.value.netease_quality,
    })
    message.value = '配置已保存'
    await load()
    emit('saved')
  } catch (error) {
    message.value = error.message || '保存失败'
  } finally {
    saving.value = false
  }
}

async function scan() {
  try {
    const result = await client.post(props.api, '/scan', {})
    message.value = result.started ? '已开始扫描' : '扫描正在进行中'
    await load()
  } catch (error) {
    message.value = error.message || '触发扫描失败'
  }
}

async function clearDatabase() {
  if (!window.confirm('确定清空曲库数据库？清空后需要重新扫描。')) return
  try {
    await client.post(props.api, '/database/clear', {})
    message.value = '数据库已清空，请点击「立即扫描」重建'
    await load()
    emit('saved')
  } catch (error) {
    message.value = error.message || '清空失败'
  }
}

async function neteaseLogout() {
  if (!window.confirm('确定退出网易云账号？')) return
  neteaseBusy.value = true
  try {
    await client.post(props.api, '/netease/logout', {})
    neteaseAccount.value = { logged_in: false, profile: {} }
    message.value = '已退出网易云账号'
  } catch (error) {
    message.value = error.message || '退出失败'
  } finally {
    neteaseBusy.value = false
  }
}

function switchNeteaseAccount() {
  emit('netease-login')
}

onMounted(load)
</script>

<template>
  <div class="mpc-root">
    <div v-if="loading" class="mpc-loading">加载中…</div>
    <template v-else>
      <header class="mpc-head">
        <div>
          <h2>音乐播放器设置</h2>
          <p>本地文件夹音乐库，扫描后自动解析标签、封面与歌词。</p>
        </div>
        <label class="mpc-switch">
          <input v-model="form.enabled" type="checkbox" />
          <span>启用插件</span>
        </label>
      </header>

      <section class="mpc-card">
        <h3>本地音乐</h3>
        <p class="mpc-hint">填写 MoviePilot 容器内可访问的目录，每行一个，例如 /media/music。</p>
        <textarea v-model="form.local_dirs_text" rows="3" placeholder="/media/music&#10;/media/music2" />
      </section>

      <section class="mpc-card">
        <h3>扫描</h3>
        <div class="mpc-row">
          <label>自动扫描间隔（分钟，0 为关闭）</label>
          <input v-model.number="form.scan_interval" type="number" min="0" max="1440" />
        </div>
        <div class="mpc-row">
          <label>当前状态</label>
          <span class="mpc-value">{{ scanText }}</span>
        </div>
        <div class="mpc-actions">
          <button class="mpc-btn" :disabled="!form.enabled" @click="scan">立即扫描</button>
          <button class="mpc-btn danger" @click="clearDatabase">清空数据库</button>
          <span v-if="stats" class="mpc-meta">
            曲目 {{ stats.stats?.tracks || 0 }} · 专辑 {{ stats.stats?.albums || 0 }} ·
            ffmpeg {{ stats.ffmpeg ? '可用' : '未找到' }}
          </span>
        </div>
      </section>

      <section class="mpc-card">
        <h3>在线补全</h3>
        <label class="mpc-check"><input v-model="form.online_cover" type="checkbox" /> 缺失封面时在线补图（iTunes / 网易云）</label>
        <label class="mpc-check"><input v-model="form.online_lyrics" type="checkbox" /> 缺失歌词时在线补词</label>
        <label class="mpc-check"><input v-model="form.online_backdrop" type="checkbox" /> 加载艺人/专辑背景图</label>
        <label class="mpc-check">
          <input v-model="form.online_metadata" type="checkbox" />
          缺失专辑/艺人时在线刮削歌曲元数据（网易云）
        </label>
        <label class="mpc-check">
          <input v-model="form.metadata_writeback" type="checkbox" />
          刮削成功后自动写入歌曲文件（专辑/艺人/封面）
        </label>
        <p class="mpc-hint">自动写入会修改音乐文件标签；不勾选时只更新插件曲库。保存后点「立即扫描」生效。</p>
        <p class="mpc-hint">歌词源（按下面顺序依次尝试）：</p>
        <label class="mpc-check"><input v-model="form.lyric_sources" type="checkbox" value="netease" /> 网易云音乐</label>
        <label class="mpc-check"><input v-model="form.lyric_sources" type="checkbox" value="qq" /> QQ 音乐</label>
        <label class="mpc-check"><input v-model="form.lyric_sources" type="checkbox" value="lrclib" /> LRCLIB（国际网络）</label>
      </section>

      <section class="mpc-card">
        <h3>歌词显示</h3>
        <div class="mpc-row">
          <label>主歌词字号（px）</label>
          <input v-model.number="form.lyrics_font_size" type="number" min="12" max="40" />
          <input v-model="form.lyrics_color" class="mpc-color" type="color" title="主歌词颜色" />
        </div>
        <div class="mpc-row">
          <label>翻译字号（px）</label>
          <input v-model.number="form.lyrics_translation_size" type="number" min="10" max="32" />
          <input v-model="form.lyrics_translation_color" class="mpc-color" type="color" title="翻译颜色" />
        </div>
        <p class="mpc-hint">颜色同时作用于播放页歌词；保存后立即生效。</p>
      </section>

      <section class="mpc-card">
        <h3>DLNA 投送</h3>
        <label class="mpc-check"><input v-model="form.cast_enabled" type="checkbox" /> 启用投送（自动发现局域网 DLNA 设备）</label>
        <div class="mpc-row">
          <label>投送格式</label>
          <select v-model="form.cast_codec">
            <option value="auto">自动（设备支持就直出）</option>
            <option value="mp3">MP3（最通用）</option>
            <option value="aac">AAC（同体积音质更好）</option>
            <option value="adts">AAC ADTS（部分设备只支持这个）</option>
            <option value="flac">FLAC（无损，部分设备不支持）</option>
            <option value="wav">WAV（最兼容但占空间）</option>
          </select>
        </div>
        <div class="mpc-row">
          <label>有损码率（kbps）</label>
          <input v-model.number="form.cast_bitrate" type="number" min="64" max="320" step="32" />
        </div>
        <label class="mpc-check"><input v-model="form.cast_pretranscode_next" type="checkbox" /> 预转码下一首</label>
        <div class="mpc-row">
          <label>预取条数（0-3）</label>
          <input v-model.number="form.cast_preload_count" type="number" min="0" max="3" />
        </div>
        <div class="mpc-row">
          <label>播放后延迟删除（秒）</label>
          <input v-model.number="form.cast_delete_delay_sec" type="number" min="0" max="600" />
        </div>
        <label class="mpc-check"><input v-model="form.cast_keep_cache" type="checkbox" /> 保留投送缓存（按容量 LRU 清理）</label>
        <label class="mpc-check"><input v-model="form.media_session_enabled" type="checkbox" /> 注册系统媒体通知（Media Session）</label>
        <details class="mpc-advanced">
          <summary>高级：发现与地址</summary>
          <label class="mpc-check"><input v-model="form.cast_discovery_enabled" type="checkbox" /> 后台自动发现设备</label>
          <label class="mpc-check"><input v-model="form.cast_scan_lan" type="checkbox" /> 允许 LAN 单播扫描（bridge 网络建议开）</label>
          <label class="mpc-check"><input v-model="form.cast_scan_http" type="checkbox" /> 刷新时额外做 HTTP 描述探测</label>
          <div class="mpc-row">
            <label>扫描网段（留空自动）</label>
            <input v-model="form.cast_scan_subnet" type="text" placeholder="192.168.1.0/24" />
          </div>
          <div class="mpc-row">
            <label>API 基址覆盖（留空自动）</label>
            <input v-model="form.cast_api_base_override" type="text" placeholder="http://192.168.1.10:3001" />
          </div>
        </details>
        <p class="mpc-hint">设备开启 DLNA 就会自动出现，不用填设备 IP；bridge 网络下自动使用 LAN 单播扫描。</p>
      </section>

      <section class="mpc-card">
        <h3>网易云账号</h3>
        <div v-if="neteaseAccount.logged_in" class="mpc-netease-user">
          <img
            v-if="neteaseAccount.profile?.avatarUrl"
            :src="neteaseAccount.profile.avatarUrl"
            alt=""
            @error="$event.target.style.display = 'none'"
          />
          <span v-else class="mpc-netease-avatar">{{ (neteaseAccount.profile?.nickname || '网').slice(0, 1) }}</span>
          <div class="mpc-netease-info">
            <b>{{ neteaseAccount.profile?.nickname || '网易云用户' }}</b>
            <i>已登录<template v-if="neteaseAccount.profile?.userId"> · UID {{ neteaseAccount.profile.userId }}</template></i>
          </div>
          <div class="mpc-netease-actions">
            <button class="mpc-btn" :disabled="neteaseBusy" @click="switchNeteaseAccount">切换账号</button>
            <button class="mpc-btn danger" :disabled="neteaseBusy" @click="neteaseLogout">退出登录</button>
          </div>
        </div>
        <div v-else class="mpc-netease-user empty">
          <span class="mpc-netease-avatar">网</span>
          <div class="mpc-netease-info">
            <b>未登录</b>
            <i>登录后可在网易云页在线听歌、同步我喜欢与歌单</i>
          </div>
          <div class="mpc-netease-actions">
            <button class="mpc-btn primary" @click="switchNeteaseAccount">去登录</button>
          </div>
        </div>

        <div class="mpc-row" style="margin-top: 12px">
          <label>在线音质</label>
          <select v-model="form.netease_quality">
            <option value="standard">标准 128k</option>
            <option value="higher">较高 192k</option>
            <option value="exhigh">极高 320k</option>
            <option value="lossless">无损 FLAC</option>
            <option value="hires">Hi-Res（需会员）</option>
          </select>
        </div>
        <p class="mpc-hint">没有对应会员时会自动降到可播放的音质。</p>
      </section>

      <section class="mpc-card">
        <h3>播放与转码</h3>
        <label class="mpc-check">
          <input v-model="form.fade_enabled" type="checkbox" />
          音频淡入淡出（开始播放从小到大，暂停/切歌从大到小）
        </label>
        <div class="mpc-row">
          <label>淡化时长（秒）</label>
          <input
            v-model.number="form.fade_seconds"
            type="number"
            min="0.2"
            max="5"
            step="0.1"
            :disabled="!form.fade_enabled"
          />
        </div>
        <div class="mpc-row">
          <label>转码策略</label>
          <select v-model="form.transcode_codec">
            <option value="auto">自动（能直出就直出）</option>
            <option value="flac">全部转 FLAC（无损）</option>
            <option value="aac">全部转 AAC（省流量）</option>
          </select>
        </div>
        <div class="mpc-row">
          <label>AAC 码率（kbps）</label>
          <input v-model.number="form.transcode_bitrate" type="number" min="64" max="1024" step="32" />
        </div>
        <div class="mpc-row">
          <label>转码缓存上限（MB）</label>
          <input v-model.number="form.cache_max_mb" type="number" min="128" max="102400" step="256" />
        </div>
        <div class="mpc-row">
          <label>ffmpeg 路径（留空自动探测）</label>
          <input v-model="form.ffmpeg_path" type="text" placeholder="/usr/local/bin/ffmpeg" />
        </div>
      </section>

      <footer class="mpc-foot">
        <button class="mpc-btn primary" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存配置' }}</button>
        <span v-if="message" class="mpc-message">{{ message }}</span>
      </footer>
    </template>
  </div>
</template>

<style scoped>
.mpc-root {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 4px 2px 18px;
  color: #eef0f6;
  font-family: system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
}
.mpc-loading { padding: 40px 0; text-align: center; font-size: 13px; color: #9aa1b2; }
.mpc-head { display: flex; align-items: flex-start; gap: 12px; }
.mpc-head h2 { font-size: 17px; }
.mpc-head p { margin-top: 4px; font-size: 12px; color: #9aa1b2; }
.mpc-switch { margin-left: auto; display: flex; align-items: center; gap: 7px; font-size: 12.5px; white-space: nowrap; }
.mpc-card { padding: 14px 16px; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; background: rgba(255, 255, 255, 0.03); }
.mpc-card h3 { margin-bottom: 10px; font-size: 13.5px; }
.mpc-hint { margin: 6px 0 8px; font-size: 11.5px; line-height: 1.6; color: #6b7280; }
.mpc-card textarea,
.mpc-card input[type="text"],
.mpc-card input[type="number"],
.mpc-card select {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  outline: 0;
  background: rgba(0, 0, 0, 0.25);
  color: #eef0f6;
  font-size: 12.5px;
  font-family: inherit;
}
.mpc-card textarea:focus,
.mpc-card input:focus,
.mpc-card select:focus { border-color: rgba(139, 92, 246, 0.6); }
.mpc-check { display: flex; align-items: center; gap: 8px; margin: 6px 0; font-size: 12.5px; color: #c7cad3; }
.mpc-advanced { margin-top: 10px; padding-top: 8px; border-top: 1px dashed rgba(255, 255, 255, 0.08); }
.mpc-advanced summary { font-size: 12px; color: #9aa1b2; cursor: pointer; }
.mpc-advanced[open] summary { margin-bottom: 6px; }
.mpc-row { display: flex; align-items: center; gap: 12px; margin: 8px 0; }
.mpc-row label { width: 190px; flex: none; font-size: 12px; color: #9aa1b2; }
.mpc-row input,
.mpc-row select { flex: 1; }
.mpc-row input.mpc-color { flex: none; width: 52px; height: 30px; padding: 2px; cursor: pointer; }
.mpc-value { font-size: 12px; color: #c7cad3; line-height: 1.5; }
.mpc-actions { display: flex; align-items: center; gap: 12px; margin-top: 10px; }
.mpc-meta { font-size: 11.5px; color: #6b7280; }
.mpc-foot { display: flex; align-items: center; gap: 12px; }
.mpc-btn {
  padding: 8px 16px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.05);
  color: #eef0f6;
  font-size: 12.5px;
  cursor: pointer;
}
.mpc-btn:hover { background: rgba(255, 255, 255, 0.09); }
.mpc-btn.primary { border-color: transparent; background: linear-gradient(135deg, #8b5cf6, #a855f7); font-weight: 600; }
.mpc-btn.ghost { margin-top: 8px; }
.mpc-btn.danger { border-color: rgba(239, 68, 68, 0.45); color: #fca5a5; }
.mpc-btn:disabled { opacity: 0.5; cursor: default; }
.mpc-message { font-size: 12px; color: #a7f3d0; }

/* 网易云账号卡片 */
.mpc-netease-user {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid rgba(139, 92, 246, 0.22);
  border-radius: 12px;
  background: rgba(139, 92, 246, 0.08);
  flex-wrap: wrap;
}
.mpc-netease-user img,
.mpc-netease-avatar {
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 50%;
  object-fit: cover;
  display: grid;
  place-items: center;
  background: rgba(139, 92, 246, 0.2);
  border: 1px solid rgba(139, 92, 246, 0.35);
  color: #c4b5fd;
  font-size: 16px;
  font-weight: 700;
}
.mpc-netease-info { flex: 1; min-width: 0; }
.mpc-netease-info b { display: block; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mpc-netease-info i { display: block; margin-top: 3px; font-style: normal; font-size: 10.5px; color: #9aa1b2; }
.mpc-netease-actions { display: flex; gap: 8px; flex: none; }
.mpc-netease-actions .mpc-btn { margin-top: 0; }
.mpc-netease-user.empty { border-color: rgba(255, 255, 255, 0.1); background: rgba(255, 255, 255, 0.03); }
.mpc-netease-user.empty .mpc-netease-avatar { background: rgba(255, 255, 255, 0.08); border-color: rgba(255, 255, 255, 0.14); color: #9aa1b2; }
@media (max-width: 760px) {
  .mpc-head { flex-wrap: wrap; }
  .mpc-card { padding: 12px; }
  .mpc-row { flex-direction: column; align-items: stretch; gap: 6px; }
  .mpc-row label { width: auto; }
  .mpc-row input.mpc-color { width: 100%; height: 34px; }
  .mpc-card input,
  .mpc-card textarea,
  .mpc-card select { font-size: 16px; }
  .mpc-actions { flex-wrap: wrap; }
}
</style>
