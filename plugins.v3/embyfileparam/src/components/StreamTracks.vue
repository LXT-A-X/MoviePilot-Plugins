<script setup>
import { ref } from 'vue'
import CodecBadge from './CodecBadge.vue'
import FlagIcon from './FlagIcon.vue'

defineProps({
  audio: { type: Array, default: () => [] },
  subs: { type: Array, default: () => [] },
  attachments: { type: Array, default: () => [] },
})

const attachOpen = ref(false)

const LANG_NAME = {
  chi: 'Chinese', zho: 'Chinese', cmn: 'Chinese', yue: 'Chinese', wuu: 'Chinese',
  jpn: 'Japanese', eng: 'English', kor: 'Korean', fra: 'French', fre: 'French',
  deu: 'German', ger: 'German', spa: 'Spanish', rus: 'Russian', ita: 'Italian',
  por: 'Portuguese', tha: 'Thai', vie: 'Vietnamese', ind: 'Indonesian',
  ara: 'Arabic', tur: 'Turkish', und: 'Unknown',
}
function langName(l) {
  const k = String(l || '').toLowerCase()
  return LANG_NAME[k] || (k && k.length > 3 ? l : (l || '未知'))
}
function fmtRate(n) {
  const v = Number(n) || 0
  return v >= 1e6 ? (v / 1e6).toFixed(1) + ' Mbps' : v ? Math.round(v / 1000) + ' Kbps' : '—'
}
function fmtSample(n) {
  return Number(n) ? Number(n).toLocaleString('en-US') + ' Hz' : '—'
}
function layoutOf(a) {
  return a.layout || (a.channels >= 8 ? '7.1' : a.channels >= 6 ? '5.1' : a.channels === 2 ? '2.0' : '')
}
function audioTitle(a) {
  const lang = langName(a.lang)
  const layout = layoutOf(a)
  return `${lang === '未知' ? '' : lang + ' '}${a.codec}${layout ? ' ' + layout : a.ch ? ' ' + a.ch + ' ch' : ''}`.trim()
}
function subTitle(s) {
  const lang = langName(s.lang)
  const marks = []
  if (s.default) marks.push('默认')
  marks.push(s.format || '字幕')
  return `${lang === '未知' ? '' : lang + ' '}(${marks.join(' ')})`.trim()
}
</script>

<template>
  <div class="stream-tracks" @click.stop>
    <template v-for="(a, i) in audio" :key="'a' + i">
      <div class="tr-label">音轨 {{ i + 1 }}</div>
      <div class="tr-card">
        <div class="tr-head">
          <CodecBadge :codec="a.codec" :profile="a.profile" kind="audio"/>
          <CodecBadge :codec="layoutOf(a) || String(a.channels || '')" kind="ch"/>
          <FlagIcon :lang="a.lang"/>
          <b>{{ audioTitle(a) }}</b>
          <span>{{ [a.default ? '默认' : '', a.external ? '外挂' : '内嵌'].filter(Boolean).join(' · ') }}</span>
        </div>
        <div class="tr-grid">
          <span>标题 <b>{{ audioTitle(a) }}</b></span>
          <span>内嵌标题 <b>{{ a.title || '—' }}</b></span>
          <span>语言 <b>{{ langName(a.lang) }}</b></span>
          <span>编解码器 <b>{{ a.codec || '—' }}</b></span>
          <span>配置 <b>{{ a.profile || '—' }}</b></span>
          <span>布局 <b>{{ layoutOf(a) || '—' }}</b></span>
          <span>频道 <b>{{ a.ch }} ch</b></span>
          <span>比特率 <b>{{ a.bitrate || fmtRate(a.bitrateRaw) }}</b></span>
          <span>采样率 <b>{{ fmtSample(a.sampleRate) }}</b></span>
          <span>默认 <b>{{ a.default ? '是' : '否' }}</b></span>
        </div>
      </div>
    </template>

    <template v-for="(s, i) in subs" :key="'s' + i">
      <div class="tr-label">字幕 {{ i + 1 }}</div>
      <div class="tr-card">
        <div class="tr-head">
          <CodecBadge :codec="s.format" kind="sub"/>
          <FlagIcon :lang="s.lang"/>
          <b>{{ subTitle(s) }}</b>
          <span>{{ [s.default ? '默认' : '', s.external ? '外挂' : '内嵌'].filter(Boolean).join(' · ') }}</span>
        </div>
        <div class="tr-grid">
          <span>标题 <b>{{ subTitle(s) }}</b></span>
          <span>内嵌标题 <b>{{ s.title || '—' }}</b></span>
          <span>语言 <b>{{ langName(s.lang) }}</b></span>
          <span>编解码器 <b>{{ s.format || '—' }}</b></span>
          <span>默认 <b>{{ s.default ? '是' : '否' }}</b></span>
          <span>强制 <b>{{ s.forced ? '是' : '否' }}</b></span>
          <span>听力障碍 <b>{{ s.hi ? '是' : '否' }}</b></span>
          <span>外部 <b>{{ s.external ? '是' : '否' }}</b></span>
        </div>
      </div>
    </template>

    <template v-if="attachments.length">
      <div class="attach-head" @click="attachOpen = !attachOpen">
        <span class="tr-label">附件 {{ attachments.length }}</span>
        <span class="attach-toggle">{{ attachOpen ? '收起' : '展开' }}</span>
      </div>
      <template v-if="attachOpen">
        <template v-for="(x, i) in attachments" :key="'x' + i">
          <div class="tr-card attach">
            <div class="tr-head"><b>{{ x.name }}</b><span>{{ x.codec || '附件' }}</span></div>
          </div>
        </template>
      </template>
    </template>
  </div>
</template>

<style scoped>
.stream-tracks { display: flex; flex-direction: column; gap: 5px; }
.tr-label { font-size: 9px; color: #8d9aab; margin-top: 3px; }
.tr-card { border: 1px solid rgba(255,255,255,.07); border-radius: 6px; overflow: hidden; background: rgba(255,255,255,.015); }
.tr-head { display: flex; align-items: center; gap: 6px; padding: 6px 8px; background: rgba(255,255,255,.03);
  font-size: 9.5px; color: #dbe4ef; min-height: 27px; }
.tr-head b { font-weight: 600; }
.tr-head span { margin-left: auto; color: #7d8897; font-size: 8.5px; white-space: nowrap; }
.tr-grid { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 3px 12px; padding: 7px 8px; font-size: 8.5px; color: #7d8897; }
.tr-grid span { min-width: 0; display: flex; gap: 4px; align-items: baseline; }
.tr-grid b { color: #c7d3e0; font-weight: 400; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tr-card.attach .tr-head { background: transparent; }
.attach-head { display: flex; align-items: center; gap: 6px; margin-top: 3px; cursor: pointer; user-select: none; }
.attach-head .tr-label { margin: 0; }
.attach-toggle { margin-left: auto; font-size: 8.5px; color: #a78bfa; }
</style>
