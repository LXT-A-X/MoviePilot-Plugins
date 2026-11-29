import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { _ as _export_sfc, c as client } from './_plugin-vue_export-helper-BGDhcPVA.js';

const {openBlock:_openBlock,createElementBlock:_createElementBlock,createCommentVNode:_createCommentVNode,createElementVNode:_createElementVNode,vModelCheckbox:_vModelCheckbox,withDirectives:_withDirectives,vModelText:_vModelText,toDisplayString:_toDisplayString,createTextVNode:_createTextVNode,vModelSelect:_vModelSelect,Fragment:_Fragment,createStaticVNode:_createStaticVNode} = await importShared('vue');


const _hoisted_1 = { class: "mpc-root" };
const _hoisted_2 = {
  key: 0,
  class: "mpc-loading"
};
const _hoisted_3 = { class: "mpc-head" };
const _hoisted_4 = { class: "mpc-switch" };
const _hoisted_5 = { class: "mpc-card" };
const _hoisted_6 = { class: "mpc-card" };
const _hoisted_7 = { class: "mpc-row" };
const _hoisted_8 = { class: "mpc-row" };
const _hoisted_9 = { class: "mpc-value" };
const _hoisted_10 = { class: "mpc-actions" };
const _hoisted_11 = ["disabled"];
const _hoisted_12 = {
  key: 0,
  class: "mpc-meta"
};
const _hoisted_13 = { class: "mpc-card" };
const _hoisted_14 = { class: "mpc-check" };
const _hoisted_15 = { class: "mpc-check" };
const _hoisted_16 = { class: "mpc-check" };
const _hoisted_17 = { class: "mpc-check" };
const _hoisted_18 = { class: "mpc-check" };
const _hoisted_19 = { class: "mpc-check" };
const _hoisted_20 = { class: "mpc-check" };
const _hoisted_21 = { class: "mpc-check" };
const _hoisted_22 = { class: "mpc-card" };
const _hoisted_23 = { class: "mpc-row" };
const _hoisted_24 = { class: "mpc-row" };
const _hoisted_25 = { class: "mpc-card" };
const _hoisted_26 = { class: "mpc-check" };
const _hoisted_27 = { class: "mpc-row" };
const _hoisted_28 = { class: "mpc-row" };
const _hoisted_29 = { class: "mpc-check" };
const _hoisted_30 = { class: "mpc-row" };
const _hoisted_31 = { class: "mpc-row" };
const _hoisted_32 = { class: "mpc-check" };
const _hoisted_33 = { class: "mpc-check" };
const _hoisted_34 = { class: "mpc-advanced" };
const _hoisted_35 = { class: "mpc-check" };
const _hoisted_36 = { class: "mpc-check" };
const _hoisted_37 = { class: "mpc-check" };
const _hoisted_38 = { class: "mpc-row" };
const _hoisted_39 = { class: "mpc-row" };
const _hoisted_40 = { class: "mpc-card" };
const _hoisted_41 = {
  key: 0,
  class: "mpc-netease-user"
};
const _hoisted_42 = ["src"];
const _hoisted_43 = {
  key: 1,
  class: "mpc-netease-avatar"
};
const _hoisted_44 = { class: "mpc-netease-info" };
const _hoisted_45 = { class: "mpc-netease-actions" };
const _hoisted_46 = ["disabled"];
const _hoisted_47 = ["disabled"];
const _hoisted_48 = {
  key: 1,
  class: "mpc-netease-user empty"
};
const _hoisted_49 = {
  class: "mpc-row",
  style: {"margin-top":"12px"}
};
const _hoisted_50 = { class: "mpc-card" };
const _hoisted_51 = { class: "mpc-check" };
const _hoisted_52 = { class: "mpc-row" };
const _hoisted_53 = ["disabled"];
const _hoisted_54 = { class: "mpc-row" };
const _hoisted_55 = { class: "mpc-row" };
const _hoisted_56 = { class: "mpc-row" };
const _hoisted_57 = { class: "mpc-row" };
const _hoisted_58 = { class: "mpc-foot" };
const _hoisted_59 = ["disabled"];
const _hoisted_60 = {
  key: 0,
  class: "mpc-message"
};

const {computed,onMounted,ref} = await importShared('vue');


const _sfc_main = {
  __name: 'SettingsPanel',
  props: {
  api: { type: Object, required: true },
},
  emits: ['saved', 'netease-login'],
  setup(__props, { emit: __emit }) {

const props = __props;
const emit = __emit;

const loading = ref(true);
const saving = ref(false);
const message = ref('');
const stats = ref(null);
const neteaseAccount = ref({ logged_in: false, profile: {} });
const neteaseBusy = ref(false);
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
});

const scanText = computed(() => {
  const scan = stats.value?.scan || {};
  if (scan.running) {
    return `扫描中：${scan.phase || ''} ${scan.files || 0} 个文件${scan.current ? ' · ' + scan.current : ''}`
  }
  return scan.message || '未扫描'
});

function splitLines(text) {
  return String(text || '')
    .replace(/，/g, ',')
    .replace(/\r/g, '\n')
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

async function load() {
  loading.value = true;
  try {
    const [config, status, netease] = await Promise.all([
      client.get(props.api, '/config'),
      client.get(props.api, '/stats'),
      client.get(props.api, '/netease/status', { refresh: 1 }).catch(() => null),
    ]);
    if (netease) {
      neteaseAccount.value = {
        logged_in: !!netease.logged_in,
        profile: netease.profile || {},
      };
    }
    stats.value = status;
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
    };
  } catch (error) {
    message.value = error.message || '配置加载失败';
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  message.value = '';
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
    });
    message.value = '配置已保存';
    await load();
    emit('saved');
  } catch (error) {
    message.value = error.message || '保存失败';
  } finally {
    saving.value = false;
  }
}

async function scan() {
  try {
    const result = await client.post(props.api, '/scan', {});
    message.value = result.started ? '已开始扫描' : '扫描正在进行中';
    await load();
  } catch (error) {
    message.value = error.message || '触发扫描失败';
  }
}

async function clearDatabase() {
  if (!window.confirm('确定清空曲库数据库？清空后需要重新扫描。')) return
  try {
    await client.post(props.api, '/database/clear', {});
    message.value = '数据库已清空，请点击「立即扫描」重建';
    await load();
    emit('saved');
  } catch (error) {
    message.value = error.message || '清空失败';
  }
}

async function neteaseLogout() {
  if (!window.confirm('确定退出网易云账号？')) return
  neteaseBusy.value = true;
  try {
    await client.post(props.api, '/netease/logout', {});
    neteaseAccount.value = { logged_in: false, profile: {} };
    message.value = '已退出网易云账号';
  } catch (error) {
    message.value = error.message || '退出失败';
  } finally {
    neteaseBusy.value = false;
  }
}

function switchNeteaseAccount() {
  emit('netease-login');
}

onMounted(load);

return (_ctx, _cache) => {
  return (_openBlock(), _createElementBlock("div", _hoisted_1, [
    (loading.value)
      ? (_openBlock(), _createElementBlock("div", _hoisted_2, "加载中…"))
      : (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
          _createElementVNode("header", _hoisted_3, [
            _cache[37] || (_cache[37] = _createElementVNode("div", null, [
              _createElementVNode("h2", null, "音乐播放器设置"),
              _createElementVNode("p", null, "本地文件夹音乐库，扫描后自动解析标签、封面与歌词。")
            ], -1)),
            _createElementVNode("label", _hoisted_4, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[0] || (_cache[0] = $event => ((form.value.enabled) = $event)),
                type: "checkbox"
              }, null, 512), [
                [_vModelCheckbox, form.value.enabled]
              ]),
              _cache[36] || (_cache[36] = _createElementVNode("span", null, "启用插件", -1))
            ])
          ]),
          _createElementVNode("section", _hoisted_5, [
            _cache[38] || (_cache[38] = _createElementVNode("h3", null, "本地音乐", -1)),
            _cache[39] || (_cache[39] = _createElementVNode("p", { class: "mpc-hint" }, "填写 MoviePilot 容器内可访问的目录，每行一个，例如 /media/music。", -1)),
            _withDirectives(_createElementVNode("textarea", {
              "onUpdate:modelValue": _cache[1] || (_cache[1] = $event => ((form.value.local_dirs_text) = $event)),
              rows: "3",
              placeholder: "/media/music\n/media/music2"
            }, null, 512), [
              [_vModelText, form.value.local_dirs_text]
            ])
          ]),
          _createElementVNode("section", _hoisted_6, [
            _cache[42] || (_cache[42] = _createElementVNode("h3", null, "扫描", -1)),
            _createElementVNode("div", _hoisted_7, [
              _cache[40] || (_cache[40] = _createElementVNode("label", null, "自动扫描间隔（分钟，0 为关闭）", -1)),
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[2] || (_cache[2] = $event => ((form.value.scan_interval) = $event)),
                type: "number",
                min: "0",
                max: "1440"
              }, null, 512), [
                [
                  _vModelText,
                  form.value.scan_interval,
                  void 0,
                  { number: true }
                ]
              ])
            ]),
            _createElementVNode("div", _hoisted_8, [
              _cache[41] || (_cache[41] = _createElementVNode("label", null, "当前状态", -1)),
              _createElementVNode("span", _hoisted_9, _toDisplayString(scanText.value), 1)
            ]),
            _createElementVNode("div", _hoisted_10, [
              _createElementVNode("button", {
                class: "mpc-btn",
                disabled: !form.value.enabled,
                onClick: scan
              }, "立即扫描", 8, _hoisted_11),
              _createElementVNode("button", {
                class: "mpc-btn danger",
                onClick: clearDatabase
              }, "清空数据库"),
              (stats.value)
                ? (_openBlock(), _createElementBlock("span", _hoisted_12, " 曲目 " + _toDisplayString(stats.value.stats?.tracks || 0) + " · 专辑 " + _toDisplayString(stats.value.stats?.albums || 0) + " · ffmpeg " + _toDisplayString(stats.value.ffmpeg ? '可用' : '未找到'), 1))
                : _createCommentVNode("", true)
            ])
          ]),
          _createElementVNode("section", _hoisted_13, [
            _cache[51] || (_cache[51] = _createElementVNode("h3", null, "在线补全", -1)),
            _createElementVNode("label", _hoisted_14, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[3] || (_cache[3] = $event => ((form.value.online_cover) = $event)),
                type: "checkbox"
              }, null, 512), [
                [_vModelCheckbox, form.value.online_cover]
              ]),
              _cache[43] || (_cache[43] = _createTextVNode(" 缺失封面时在线补图（iTunes / 网易云）", -1))
            ]),
            _createElementVNode("label", _hoisted_15, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[4] || (_cache[4] = $event => ((form.value.online_lyrics) = $event)),
                type: "checkbox"
              }, null, 512), [
                [_vModelCheckbox, form.value.online_lyrics]
              ]),
              _cache[44] || (_cache[44] = _createTextVNode(" 缺失歌词时在线补词", -1))
            ]),
            _createElementVNode("label", _hoisted_16, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[5] || (_cache[5] = $event => ((form.value.online_backdrop) = $event)),
                type: "checkbox"
              }, null, 512), [
                [_vModelCheckbox, form.value.online_backdrop]
              ]),
              _cache[45] || (_cache[45] = _createTextVNode(" 加载艺人/专辑背景图", -1))
            ]),
            _createElementVNode("label", _hoisted_17, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[6] || (_cache[6] = $event => ((form.value.online_metadata) = $event)),
                type: "checkbox"
              }, null, 512), [
                [_vModelCheckbox, form.value.online_metadata]
              ]),
              _cache[46] || (_cache[46] = _createTextVNode(" 缺失专辑/艺人时在线刮削歌曲元数据（网易云） ", -1))
            ]),
            _createElementVNode("label", _hoisted_18, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[7] || (_cache[7] = $event => ((form.value.metadata_writeback) = $event)),
                type: "checkbox"
              }, null, 512), [
                [_vModelCheckbox, form.value.metadata_writeback]
              ]),
              _cache[47] || (_cache[47] = _createTextVNode(" 刮削成功后自动写入歌曲文件（专辑/艺人/封面） ", -1))
            ]),
            _cache[52] || (_cache[52] = _createElementVNode("p", { class: "mpc-hint" }, "自动写入会修改音乐文件标签；不勾选时只更新插件曲库。保存后点「立即扫描」生效。", -1)),
            _cache[53] || (_cache[53] = _createElementVNode("p", { class: "mpc-hint" }, "歌词源（按下面顺序依次尝试）：", -1)),
            _createElementVNode("label", _hoisted_19, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[8] || (_cache[8] = $event => ((form.value.lyric_sources) = $event)),
                type: "checkbox",
                value: "netease"
              }, null, 512), [
                [_vModelCheckbox, form.value.lyric_sources]
              ]),
              _cache[48] || (_cache[48] = _createTextVNode(" 网易云音乐", -1))
            ]),
            _createElementVNode("label", _hoisted_20, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[9] || (_cache[9] = $event => ((form.value.lyric_sources) = $event)),
                type: "checkbox",
                value: "qq"
              }, null, 512), [
                [_vModelCheckbox, form.value.lyric_sources]
              ]),
              _cache[49] || (_cache[49] = _createTextVNode(" QQ 音乐", -1))
            ]),
            _createElementVNode("label", _hoisted_21, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[10] || (_cache[10] = $event => ((form.value.lyric_sources) = $event)),
                type: "checkbox",
                value: "lrclib"
              }, null, 512), [
                [_vModelCheckbox, form.value.lyric_sources]
              ]),
              _cache[50] || (_cache[50] = _createTextVNode(" LRCLIB（国际网络）", -1))
            ])
          ]),
          _createElementVNode("section", _hoisted_22, [
            _cache[56] || (_cache[56] = _createElementVNode("h3", null, "歌词显示", -1)),
            _createElementVNode("div", _hoisted_23, [
              _cache[54] || (_cache[54] = _createElementVNode("label", null, "主歌词字号（px）", -1)),
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[11] || (_cache[11] = $event => ((form.value.lyrics_font_size) = $event)),
                type: "number",
                min: "12",
                max: "40"
              }, null, 512), [
                [
                  _vModelText,
                  form.value.lyrics_font_size,
                  void 0,
                  { number: true }
                ]
              ]),
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[12] || (_cache[12] = $event => ((form.value.lyrics_color) = $event)),
                class: "mpc-color",
                type: "color",
                title: "主歌词颜色"
              }, null, 512), [
                [_vModelText, form.value.lyrics_color]
              ])
            ]),
            _createElementVNode("div", _hoisted_24, [
              _cache[55] || (_cache[55] = _createElementVNode("label", null, "翻译字号（px）", -1)),
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[13] || (_cache[13] = $event => ((form.value.lyrics_translation_size) = $event)),
                type: "number",
                min: "10",
                max: "32"
              }, null, 512), [
                [
                  _vModelText,
                  form.value.lyrics_translation_size,
                  void 0,
                  { number: true }
                ]
              ]),
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[14] || (_cache[14] = $event => ((form.value.lyrics_translation_color) = $event)),
                class: "mpc-color",
                type: "color",
                title: "翻译颜色"
              }, null, 512), [
                [_vModelText, form.value.lyrics_translation_color]
              ])
            ]),
            _cache[57] || (_cache[57] = _createElementVNode("p", { class: "mpc-hint" }, "颜色同时作用于播放页歌词；保存后立即生效。", -1))
          ]),
          _createElementVNode("section", _hoisted_25, [
            _cache[73] || (_cache[73] = _createElementVNode("h3", null, "DLNA 投送", -1)),
            _createElementVNode("label", _hoisted_26, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[15] || (_cache[15] = $event => ((form.value.cast_enabled) = $event)),
                type: "checkbox"
              }, null, 512), [
                [_vModelCheckbox, form.value.cast_enabled]
              ]),
              _cache[58] || (_cache[58] = _createTextVNode(" 启用投送（自动发现局域网 DLNA 设备）", -1))
            ]),
            _createElementVNode("div", _hoisted_27, [
              _cache[60] || (_cache[60] = _createElementVNode("label", null, "投送格式", -1)),
              _withDirectives(_createElementVNode("select", {
                "onUpdate:modelValue": _cache[16] || (_cache[16] = $event => ((form.value.cast_codec) = $event))
              }, [...(_cache[59] || (_cache[59] = [
                _createStaticVNode("<option value=\"auto\" data-v-c06ffd04>自动（设备支持就直出）</option><option value=\"mp3\" data-v-c06ffd04>MP3（最通用）</option><option value=\"aac\" data-v-c06ffd04>AAC（同体积音质更好）</option><option value=\"adts\" data-v-c06ffd04>AAC ADTS（部分设备只支持这个）</option><option value=\"flac\" data-v-c06ffd04>FLAC（无损，部分设备不支持）</option><option value=\"wav\" data-v-c06ffd04>WAV（最兼容但占空间）</option>", 6)
              ]))], 512), [
                [_vModelSelect, form.value.cast_codec]
              ])
            ]),
            _createElementVNode("div", _hoisted_28, [
              _cache[61] || (_cache[61] = _createElementVNode("label", null, "有损码率（kbps）", -1)),
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[17] || (_cache[17] = $event => ((form.value.cast_bitrate) = $event)),
                type: "number",
                min: "64",
                max: "320",
                step: "32"
              }, null, 512), [
                [
                  _vModelText,
                  form.value.cast_bitrate,
                  void 0,
                  { number: true }
                ]
              ])
            ]),
            _createElementVNode("label", _hoisted_29, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[18] || (_cache[18] = $event => ((form.value.cast_pretranscode_next) = $event)),
                type: "checkbox"
              }, null, 512), [
                [_vModelCheckbox, form.value.cast_pretranscode_next]
              ]),
              _cache[62] || (_cache[62] = _createTextVNode(" 预转码下一首", -1))
            ]),
            _createElementVNode("div", _hoisted_30, [
              _cache[63] || (_cache[63] = _createElementVNode("label", null, "预取条数（0-3）", -1)),
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[19] || (_cache[19] = $event => ((form.value.cast_preload_count) = $event)),
                type: "number",
                min: "0",
                max: "3"
              }, null, 512), [
                [
                  _vModelText,
                  form.value.cast_preload_count,
                  void 0,
                  { number: true }
                ]
              ])
            ]),
            _createElementVNode("div", _hoisted_31, [
              _cache[64] || (_cache[64] = _createElementVNode("label", null, "播放后延迟删除（秒）", -1)),
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[20] || (_cache[20] = $event => ((form.value.cast_delete_delay_sec) = $event)),
                type: "number",
                min: "0",
                max: "600"
              }, null, 512), [
                [
                  _vModelText,
                  form.value.cast_delete_delay_sec,
                  void 0,
                  { number: true }
                ]
              ])
            ]),
            _createElementVNode("label", _hoisted_32, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[21] || (_cache[21] = $event => ((form.value.cast_keep_cache) = $event)),
                type: "checkbox"
              }, null, 512), [
                [_vModelCheckbox, form.value.cast_keep_cache]
              ]),
              _cache[65] || (_cache[65] = _createTextVNode(" 保留投送缓存（按容量 LRU 清理）", -1))
            ]),
            _createElementVNode("label", _hoisted_33, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[22] || (_cache[22] = $event => ((form.value.media_session_enabled) = $event)),
                type: "checkbox"
              }, null, 512), [
                [_vModelCheckbox, form.value.media_session_enabled]
              ]),
              _cache[66] || (_cache[66] = _createTextVNode(" 注册系统媒体通知（Media Session）", -1))
            ]),
            _createElementVNode("details", _hoisted_34, [
              _cache[72] || (_cache[72] = _createElementVNode("summary", null, "高级：发现与地址", -1)),
              _createElementVNode("label", _hoisted_35, [
                _withDirectives(_createElementVNode("input", {
                  "onUpdate:modelValue": _cache[23] || (_cache[23] = $event => ((form.value.cast_discovery_enabled) = $event)),
                  type: "checkbox"
                }, null, 512), [
                  [_vModelCheckbox, form.value.cast_discovery_enabled]
                ]),
                _cache[67] || (_cache[67] = _createTextVNode(" 后台自动发现设备", -1))
              ]),
              _createElementVNode("label", _hoisted_36, [
                _withDirectives(_createElementVNode("input", {
                  "onUpdate:modelValue": _cache[24] || (_cache[24] = $event => ((form.value.cast_scan_lan) = $event)),
                  type: "checkbox"
                }, null, 512), [
                  [_vModelCheckbox, form.value.cast_scan_lan]
                ]),
                _cache[68] || (_cache[68] = _createTextVNode(" 允许 LAN 单播扫描（bridge 网络建议开）", -1))
              ]),
              _createElementVNode("label", _hoisted_37, [
                _withDirectives(_createElementVNode("input", {
                  "onUpdate:modelValue": _cache[25] || (_cache[25] = $event => ((form.value.cast_scan_http) = $event)),
                  type: "checkbox"
                }, null, 512), [
                  [_vModelCheckbox, form.value.cast_scan_http]
                ]),
                _cache[69] || (_cache[69] = _createTextVNode(" 刷新时额外做 HTTP 描述探测", -1))
              ]),
              _createElementVNode("div", _hoisted_38, [
                _cache[70] || (_cache[70] = _createElementVNode("label", null, "扫描网段（留空自动）", -1)),
                _withDirectives(_createElementVNode("input", {
                  "onUpdate:modelValue": _cache[26] || (_cache[26] = $event => ((form.value.cast_scan_subnet) = $event)),
                  type: "text",
                  placeholder: "192.168.1.0/24"
                }, null, 512), [
                  [_vModelText, form.value.cast_scan_subnet]
                ])
              ]),
              _createElementVNode("div", _hoisted_39, [
                _cache[71] || (_cache[71] = _createElementVNode("label", null, "API 基址覆盖（留空自动）", -1)),
                _withDirectives(_createElementVNode("input", {
                  "onUpdate:modelValue": _cache[27] || (_cache[27] = $event => ((form.value.cast_api_base_override) = $event)),
                  type: "text",
                  placeholder: "http://192.168.1.10:3001"
                }, null, 512), [
                  [_vModelText, form.value.cast_api_base_override]
                ])
              ])
            ]),
            _cache[74] || (_cache[74] = _createElementVNode("p", { class: "mpc-hint" }, "设备开启 DLNA 就会自动出现，不用填设备 IP；bridge 网络下自动使用 LAN 单播扫描。", -1))
          ]),
          _createElementVNode("section", _hoisted_40, [
            _cache[80] || (_cache[80] = _createElementVNode("h3", null, "网易云账号", -1)),
            (neteaseAccount.value.logged_in)
              ? (_openBlock(), _createElementBlock("div", _hoisted_41, [
                  (neteaseAccount.value.profile?.avatarUrl)
                    ? (_openBlock(), _createElementBlock("img", {
                        key: 0,
                        src: neteaseAccount.value.profile.avatarUrl,
                        alt: "",
                        onError: _cache[28] || (_cache[28] = $event => ($event.target.style.display = 'none'))
                      }, null, 40, _hoisted_42))
                    : (_openBlock(), _createElementBlock("span", _hoisted_43, _toDisplayString((neteaseAccount.value.profile?.nickname || '网').slice(0, 1)), 1)),
                  _createElementVNode("div", _hoisted_44, [
                    _createElementVNode("b", null, _toDisplayString(neteaseAccount.value.profile?.nickname || '网易云用户'), 1),
                    _createElementVNode("i", null, [
                      _cache[75] || (_cache[75] = _createTextVNode("已登录", -1)),
                      (neteaseAccount.value.profile?.userId)
                        ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                            _createTextVNode(" · UID " + _toDisplayString(neteaseAccount.value.profile.userId), 1)
                          ], 64))
                        : _createCommentVNode("", true)
                    ])
                  ]),
                  _createElementVNode("div", _hoisted_45, [
                    _createElementVNode("button", {
                      class: "mpc-btn",
                      disabled: neteaseBusy.value,
                      onClick: switchNeteaseAccount
                    }, "切换账号", 8, _hoisted_46),
                    _createElementVNode("button", {
                      class: "mpc-btn danger",
                      disabled: neteaseBusy.value,
                      onClick: neteaseLogout
                    }, "退出登录", 8, _hoisted_47)
                  ])
                ]))
              : (_openBlock(), _createElementBlock("div", _hoisted_48, [
                  _cache[76] || (_cache[76] = _createElementVNode("span", { class: "mpc-netease-avatar" }, "网", -1)),
                  _cache[77] || (_cache[77] = _createElementVNode("div", { class: "mpc-netease-info" }, [
                    _createElementVNode("b", null, "未登录"),
                    _createElementVNode("i", null, "登录后可在网易云页在线听歌、同步我喜欢与歌单")
                  ], -1)),
                  _createElementVNode("div", { class: "mpc-netease-actions" }, [
                    _createElementVNode("button", {
                      class: "mpc-btn primary",
                      onClick: switchNeteaseAccount
                    }, "去登录")
                  ])
                ])),
            _createElementVNode("div", _hoisted_49, [
              _cache[79] || (_cache[79] = _createElementVNode("label", null, "在线音质", -1)),
              _withDirectives(_createElementVNode("select", {
                "onUpdate:modelValue": _cache[29] || (_cache[29] = $event => ((form.value.netease_quality) = $event))
              }, [...(_cache[78] || (_cache[78] = [
                _createStaticVNode("<option value=\"standard\" data-v-c06ffd04>标准 128k</option><option value=\"higher\" data-v-c06ffd04>较高 192k</option><option value=\"exhigh\" data-v-c06ffd04>极高 320k</option><option value=\"lossless\" data-v-c06ffd04>无损 FLAC</option><option value=\"hires\" data-v-c06ffd04>Hi-Res（需会员）</option>", 5)
              ]))], 512), [
                [_vModelSelect, form.value.netease_quality]
              ])
            ]),
            _cache[81] || (_cache[81] = _createElementVNode("p", { class: "mpc-hint" }, "没有对应会员时会自动降到可播放的音质。", -1))
          ]),
          _createElementVNode("section", _hoisted_50, [
            _cache[89] || (_cache[89] = _createElementVNode("h3", null, "播放与转码", -1)),
            _createElementVNode("label", _hoisted_51, [
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[30] || (_cache[30] = $event => ((form.value.fade_enabled) = $event)),
                type: "checkbox"
              }, null, 512), [
                [_vModelCheckbox, form.value.fade_enabled]
              ]),
              _cache[82] || (_cache[82] = _createTextVNode(" 音频淡入淡出（开始播放从小到大，暂停/切歌从大到小） ", -1))
            ]),
            _createElementVNode("div", _hoisted_52, [
              _cache[83] || (_cache[83] = _createElementVNode("label", null, "淡化时长（秒）", -1)),
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[31] || (_cache[31] = $event => ((form.value.fade_seconds) = $event)),
                type: "number",
                min: "0.2",
                max: "5",
                step: "0.1",
                disabled: !form.value.fade_enabled
              }, null, 8, _hoisted_53), [
                [
                  _vModelText,
                  form.value.fade_seconds,
                  void 0,
                  { number: true }
                ]
              ])
            ]),
            _createElementVNode("div", _hoisted_54, [
              _cache[85] || (_cache[85] = _createElementVNode("label", null, "转码策略", -1)),
              _withDirectives(_createElementVNode("select", {
                "onUpdate:modelValue": _cache[32] || (_cache[32] = $event => ((form.value.transcode_codec) = $event))
              }, [...(_cache[84] || (_cache[84] = [
                _createElementVNode("option", { value: "auto" }, "自动（能直出就直出）", -1),
                _createElementVNode("option", { value: "flac" }, "全部转 FLAC（无损）", -1),
                _createElementVNode("option", { value: "aac" }, "全部转 AAC（省流量）", -1)
              ]))], 512), [
                [_vModelSelect, form.value.transcode_codec]
              ])
            ]),
            _createElementVNode("div", _hoisted_55, [
              _cache[86] || (_cache[86] = _createElementVNode("label", null, "AAC 码率（kbps）", -1)),
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[33] || (_cache[33] = $event => ((form.value.transcode_bitrate) = $event)),
                type: "number",
                min: "64",
                max: "1024",
                step: "32"
              }, null, 512), [
                [
                  _vModelText,
                  form.value.transcode_bitrate,
                  void 0,
                  { number: true }
                ]
              ])
            ]),
            _createElementVNode("div", _hoisted_56, [
              _cache[87] || (_cache[87] = _createElementVNode("label", null, "转码缓存上限（MB）", -1)),
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[34] || (_cache[34] = $event => ((form.value.cache_max_mb) = $event)),
                type: "number",
                min: "128",
                max: "102400",
                step: "256"
              }, null, 512), [
                [
                  _vModelText,
                  form.value.cache_max_mb,
                  void 0,
                  { number: true }
                ]
              ])
            ]),
            _createElementVNode("div", _hoisted_57, [
              _cache[88] || (_cache[88] = _createElementVNode("label", null, "ffmpeg 路径（留空自动探测）", -1)),
              _withDirectives(_createElementVNode("input", {
                "onUpdate:modelValue": _cache[35] || (_cache[35] = $event => ((form.value.ffmpeg_path) = $event)),
                type: "text",
                placeholder: "/usr/local/bin/ffmpeg"
              }, null, 512), [
                [_vModelText, form.value.ffmpeg_path]
              ])
            ])
          ]),
          _createElementVNode("footer", _hoisted_58, [
            _createElementVNode("button", {
              class: "mpc-btn primary",
              disabled: saving.value,
              onClick: save
            }, _toDisplayString(saving.value ? '保存中…' : '保存配置'), 9, _hoisted_59),
            (message.value)
              ? (_openBlock(), _createElementBlock("span", _hoisted_60, _toDisplayString(message.value), 1))
              : _createCommentVNode("", true)
          ])
        ], 64))
  ]))
}
}

};
const SettingsPanel = /*#__PURE__*/_export_sfc(_sfc_main, [['__scopeId',"data-v-c06ffd04"]]);

export { SettingsPanel as S };
