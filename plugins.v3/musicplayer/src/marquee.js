/**
 * 长标题自动横向滚动：只在文字超出父容器时启动，未超出时保持静止。
 * 用法：<span v-marquee>标题</span>，父元素需要 overflow:hidden。
 */
function refresh(el) {
  const text = el.textContent || ''
  if (el.dataset.mpMarqueeText === text) return
  el.dataset.mpMarqueeText = text
  el.classList.remove('mp-marquee-run')
  el.style.removeProperty('--mp-marquee-distance')
  el.style.removeProperty('--mp-marquee-duration')
  const parent = el.parentElement
  if (!parent) return
  requestAnimationFrame(() => {
    const distance = el.offsetWidth - parent.clientWidth
    if (distance <= 4) return
    el.style.setProperty('--mp-marquee-distance', `-${distance}px`)
    el.style.setProperty('--mp-marquee-duration', `${Math.min(32, Math.max(8, distance / 18 + 4))}s`)
    el.classList.add('mp-marquee-run')
  })
}

export const vMarquee = {
  mounted: refresh,
  updated: refresh,
}
