<script setup>
import { computed } from 'vue'
import dts from '../assets/logos/aud_dts.png'
import dtshd from '../assets/logos/dtshd.png'
import dtsx from '../assets/logos/aud_dtsx.png'
import aac from '../assets/logos/aud_aac.png'
import ac3 from '../assets/logos/aud_ac3.png'
import eac3 from '../assets/logos/aud_eac3.png'
import flac from '../assets/logos/aud_flac.png'
import truehd from '../assets/logos/truehd.png'
import atmos from '../assets/logos/atmos.png'
import opus from '../assets/logos/aud_opus.png'
import lpcm from '../assets/logos/aud_lpcm.png'
import ass from '../assets/logos/sub_ass.png'
import pgs from '../assets/logos/sub_pgs.png'
import srt from '../assets/logos/sub_srt.png'
import codH264 from '../assets/logos/cod_h264.png'
import codHevc from '../assets/logos/cod_hevc.png'
import codAv1 from '../assets/logos/cod_av1.png'
import codVp9 from '../assets/logos/cod_vp9.png'
import res4k from '../assets/logos/res_4k.png'
import res1080 from '../assets/logos/res_1080p.png'
import res720 from '../assets/logos/res_720p.png'
import res480 from '../assets/logos/res_480p.png'
import hdr10 from '../assets/logos/hdr10.png'
import dv from '../assets/logos/dolbyvision.png'
import hlg from '../assets/logos/hlg.png'
import sdr from '../assets/logos/sdr.png'
import fmtMkv from '../assets/logos/fmt_mkv.png'
import fmtMp4 from '../assets/logos/fmt_mp4.png'
import fmtIso from '../assets/logos/fmt_iso.png'
import fmtTs from '../assets/logos/fmt_ts.png'
import ch20 from '../assets/logos/ch_2_0.png'
import ch51 from '../assets/logos/ch_5_1.png'
import ch71 from '../assets/logos/ch_7_1.png'

const props = defineProps({
  codec: { type: String, default: '' },
  kind: { type: String, default: 'audio' },
  profile: { type: String, default: '' },
})

const src = computed(() => {
  const c = String(props.codec || '').toUpperCase().trim()
  const p = String(props.profile || '').toUpperCase().trim()
  if (!c) return ''
  if (props.kind === 'sub') {
    if (c.includes('PGS') || c.includes('HDMV')) return pgs
    if (c.includes('ASS') || c.includes('SSA')) return ass
    if (c.includes('SRT') || c.includes('SUBRIP') || c.includes('TEXT') || c.includes('TXT')) return srt
    return ''
  }
  if (props.kind === 'video') {
    if (c.includes('H264') || c.includes('AVC')) return codH264
    if (c.includes('HEVC') || c.includes('H265') || c.includes('H.265') || c.includes('VVC') || c.includes('H266')) return codHevc
    if (c.includes('AV1')) return codAv1
    if (c.includes('VP9')) return codVp9
    return ''
  }
  if (props.kind === 'res') {
    const res = { '2160P': res4k, '4K': res4k, UHD: res4k, '1080P': res1080, '720P': res720, '480P': res480 }
    return res[c] || (c.includes('2160') ? res4k : c.includes('1080') ? res1080 : c.includes('720') ? res720 : c.includes('480') ? res480 : '')
  }
  if (props.kind === 'hdr') {
    const h = { SDR: sdr, HDR10: hdr10, HDR: hdr10, HLG: hlg, DOLBYVISION: dv, DV: dv }
    return h[c] || (c.includes('DOLBY') || c.includes('DOVI') ? dv : c.includes('HDR') ? hdr10 : '')
  }
  if (props.kind === 'fmt') {
    const f = { MKV: fmtMkv, MP4: fmtMp4, ISO: fmtIso, TS: fmtTs, M2TS: fmtTs }
    return f[c] || ''
  }
  if (props.kind === 'ch') {
    if (/7[._]1|8\s*(ch|声道)?/.test(c)) return ch71
    if (/5[._]1|6\s*(ch|声道)?/.test(c)) return ch51
    if (/5[._]0/.test(c)) return ch51
    if (/2[._]0|^2$/.test(c)) return ch20
    return ''
  }
  // 音频：按 codec + profile 精确识别品牌
  if (c.includes('DTS') || p.includes('DTS')) {
    if (p.includes('X') || c.includes('DTSX') || c.includes('DTS-X')) return dtsx
    if (p.includes('MA') || p.includes('HD') || c.includes('HD')) return dtshd
    return dts
  }
  if (p.includes('ATMOS') || c.includes('ATMOS')) return atmos
  if (c.includes('TRUEHD')) return truehd
  if (c.includes('EAC3') || c.includes('EC3') || c.includes('DDP') || p.includes('DOLBY DIGITAL PLUS')) return eac3
  if (c.includes('AC3') || c.includes('AC-3')) return ac3
  if (c.includes('AAC')) return aac
  if (c.includes('FLAC')) return flac
  if (c.includes('OPUS') || c.includes('VORBIS')) return c.includes('OPUS') ? opus : ''
  if (c.includes('PCM')) return lpcm
  return ''
})
</script>

<template>
  <img v-if="src" :src="src" class="codec-badge" :alt="codec">
  <span v-else class="codec-text">{{ (codec || '—').toUpperCase() }}</span>
</template>

<style scoped>
.codec-badge { height: 18px; max-width: 56px; object-fit: contain; vertical-align: middle; }
.codec-text { display: inline-block; font-size: 9px; font-weight: 700; letter-spacing: .3px; color: #cbd5e1;
  border: 1px solid rgba(255,255,255,.12); border-radius: 3px; padding: 2px 4px; line-height: 1; }
</style>
