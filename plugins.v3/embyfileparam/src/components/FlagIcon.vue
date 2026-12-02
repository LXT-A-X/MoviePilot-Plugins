<script setup>
import jp from '../assets/flags/jp.png'
import cn from '../assets/flags/cn.png'
import us from '../assets/flags/us.png'
import gb from '../assets/flags/gb.png'
import kr from '../assets/flags/kr.png'
import fr from '../assets/flags/fr.png'
import de from '../assets/flags/de.png'
import es from '../assets/flags/es.png'
import pt from '../assets/flags/pt.png'
import ru from '../assets/flags/ru.png'
import it from '../assets/flags/it.png'
import th from '../assets/flags/th.png'
import vi from '../assets/flags/vi.png'
import idn from '../assets/flags/id.png'
import sa from '../assets/flags/sa.png'
import tr from '../assets/flags/tr.png'
import nl from '../assets/flags/nl.png'
import pl from '../assets/flags/pl.png'
import se from '../assets/flags/se.png'
import dk from '../assets/flags/dk.png'
import fi from '../assets/flags/fi.png'
import no from '../assets/flags/no.png'
import cz from '../assets/flags/cz.png'
import hu from '../assets/flags/hu.png'
import gr from '../assets/flags/gr.png'
import il from '../assets/flags/il.png'
import ua from '../assets/flags/ua.png'
import ro from '../assets/flags/ro.png'
import my from '../assets/flags/my.png'
import ind from '../assets/flags/in.png'

const props = defineProps({ lang: { type: String, default: '' } })
const map = {
  japanese: jp, jpn: jp, ja: jp, 日语: jp, 日本: jp, 日文: jp,
  chinese: cn, chi: cn, zho: cn, zh: cn, cmn: cn, yue: cn, wuu: cn, 中文: cn, 国语: cn, 汉语: cn,
  'zh-cn': cn, 'zh-tw': cn, 'zh-hans': cn, 'zh-hant': cn, 简体: cn, 繁体: cn,
  english: us, eng: us, en: us, 英语: us, 英文: us,
  korean: kr, kor: kr, ko: kr, 韩语: kr, 韩文: kr,
  french: fr, fre: fr, fra: fr, fr: fr, 法语: fr,
  german: de, ger: de, deu: de, de: de, 德语: de,
  british: gb, 英国: gb,
  spanish: es, spa: es, 西班牙语: es, 西语: es,
  portuguese: pt, por: pt, 葡萄牙语: pt, 葡语: pt,
  russian: ru, rus: ru, 俄语: ru,
  italian: it, ita: it, 意大利语: it,
  thai: th, tha: th, 泰语: th,
  vietnamese: vi, vie: vi, 越南语: vi,
  indonesian: idn, ind: idn, 印尼语: idn,
  arabic: sa, ara: sa, 阿拉伯语: sa,
  turkish: tr, tur: tr, 土耳其语: tr,
  dutch: nl, nld: nl, dut: nl, 荷兰语: nl,
  polish: pl, pol: pl, 波兰语: pl,
  swedish: se, swe: se, 瑞典语: se,
  danish: dk, dan: dk, 丹麦语: dk,
  finnish: fi, fin: fi, 芬兰语: fi,
  norwegian: no, nor: no, 挪威语: no,
  czech: cz, ces: cz, cze: cz, 捷克语: cz,
  hungarian: hu, hun: hu, 匈牙利语: hu,
  greek: gr, ell: gr, gre: gr, 希腊语: gr,
  hebrew: il, heb: il, 希伯来语: il,
  ukrainian: ua, ukr: ua, 乌克兰语: ua,
  romanian: ro, ron: ro, rum: ro, 罗马尼亚语: ro,
  malay: my, msa: my, may: my, 马来语: my,
  hindi: ind, hin: ind, hi: ind, 印地语: ind,
}
const code = map[String(props.lang || '').trim().toLowerCase()] || ''
</script>

<template>
  <img v-if="code" :src="code" class="flag-icon" :alt="lang">
  <span v-else class="flag-text">{{ lang || '未知' }}</span>
</template>

<style scoped>
.flag-icon { width: 27px; height: 18px; object-fit: cover; border-radius: 2px; vertical-align: middle; }
.flag-text { font-size: 9px; color: #8d9aab; }
</style>
