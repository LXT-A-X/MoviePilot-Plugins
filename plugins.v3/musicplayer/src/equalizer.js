/**
 * 网页播放调音：在音频源和分析器之间串入 1~16 段 BiquadFilter。
 * 只影响浏览器里解码的声音；投送到设备时音频不在浏览器解码，无法生效。
 */

export const BAND_COUNTS = [1, 2, 3, 5, 7, 10, 16]
export const MAX_GAIN = 12
export const DEFAULT_BANDS = 10

const peaking = (freq, q) => ({ freq, type: 'peaking', q })

// 频率点固定下来：不同段数之间切换时用户能对上大致位置
const LAYOUTS = {
  1: [peaking(1000, 0.7)],
  2: [{ freq: 200, type: 'lowshelf' }, { freq: 4000, type: 'highshelf' }],
  3: [
    { freq: 200, type: 'lowshelf' },
    peaking(1000, 1),
    { freq: 4000, type: 'highshelf' },
  ],
  5: [60, 250, 1000, 4000, 12000].map((freq) => peaking(freq, 1.0)),
  7: [60, 150, 400, 1000, 2400, 6000, 15000].map((freq) => peaking(freq, 1.1)),
  10: [31, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000].map((freq) => peaking(freq, 1.3)),
  16: [25, 40, 63, 100, 160, 250, 400, 630, 1000, 1600, 2500, 4000, 6300, 10000, 16000, 20000]
    .map((freq) => peaking(freq, 2.0)),
}

export function bandLayout(count) {
  return LAYOUTS[normalizeBands(count)]
}

export function normalizeBands(count) {
  const value = Number(count) || DEFAULT_BANDS
  return BAND_COUNTS.includes(value) ? value : DEFAULT_BANDS
}

export function flatGains(count) {
  return new Array(normalizeBands(count)).fill(0)
}

/**
 * 软削波曲线：0.7 以下完全线性（不改变正常声音），0.7~1 用斜率从 1 平滑降到 0 的三次曲线压到 1.0。
 * 关键是拐点处斜率必须是 1 且全程 ≤1：上一版用 tanh 归一化，拐点斜率 2.07，
 * 反而把 0.7~0.95 的信号放大了，才会出现「只加 1dB 也滋滋」。
 */
function makeSoftClipCurve() {
  const size = 4096
  const curve = new Float32Array(size)
  const knee = 0.7
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1
    const a = Math.abs(x)
    if (a <= knee) {
      curve[i] = x
    } else {
      // u+u²-u³：f(0)=0、f'(0)=1、f(1)=1、f'(1)=0，单调且不放大
      const u = Math.min(1, (a - knee) / (1 - knee))
      const y = knee + (1 - knee) * (u + u * u - u * u * u)
      curve[i] = x < 0 ? -y : y
    }
  }
  return curve
}

/**
 * 建一条 EQ 链：input → preamp → 滤波器… → 软削波 → output。
 * output 由调用方接到分析器/输出增益上。
 */
export function createEqualizer(ctx, input) {
  const output = ctx.createGain()
  const preamp = ctx.createGain()
  // 末级软削波：只处理越过 0.7 的峰值，正常电平完全不参与
  const shaper = ctx.createWaveShaper()
  shaper.curve = makeSoftClipCurve()
  // 4 倍过采样，避免非线性产生的高频镜像变成“滋滋”声
  shaper.oversample = '4x'
  let filters = []
  let layoutCount = 0
  let enabled = true
  let gains = []
  let manualPreamp = 0
  let autoPreamp = true

  const smooth = (param, value) => {
    try {
      param.setTargetAtTime(value, ctx.currentTime, 0.03)
    } catch {
      param.value = value
    }
  }

  /** 自动 headroom：按最大提升量再多留 1.5dB，保证提升后峰值离 0dBFS 有余量。 */
  function applyPreamp() {
    let compensation = 0
    if (autoPreamp && gains.length) {
      const maxBoost = Math.max(0, ...gains.map((value) => Number(value) || 0))
      if (maxBoost > 0) compensation = -(maxBoost + 1.5)
    }
    const db = compensation + (Number(manualPreamp) || 0)
    smooth(preamp.gain, enabled ? Math.pow(10, db / 20) : 1)
  }

  /**
   * 路由入口/出口：调音关闭时直接把输入接到 output，
   * 把滤波器与 4x 过采样削波器整条链从音频图里摘掉。
   * 手机锁屏/后台时这条链的 CPU 才是 underrun 爆音的主要来源。
   */
  function route() {
    try {
      input.disconnect()
    } catch {
      /* 忽略 */
    }
    try {
      shaper.disconnect()
    } catch {
      /* 忽略 */
    }
    if (enabled) {
      input.connect(preamp)
      shaper.connect(output)
    } else {
      input.connect(output)
    }
  }

  function rebuild(count) {
    // 先断开旧链再按新段数接上，输出节点保持不变，切换段数不会中断播放
    try {
      input.disconnect()
    } catch {
      /* 忽略 */
    }
    try {
      preamp.disconnect()
    } catch {
      /* 忽略 */
    }
    try {
      shaper.disconnect()
    } catch {
      /* 忽略 */
    }
    for (const filter of filters) {
      try {
        filter.disconnect()
      } catch {
        /* 忽略 */
      }
    }
    filters = []
    layoutCount = normalizeBands(count)
    let node = preamp
    for (const band of bandLayout(layoutCount)) {
      const filter = ctx.createBiquadFilter()
      filter.type = band.type
      filter.frequency.value = band.freq
      if (filter.type === 'peaking') filter.Q.value = band.q || 1
      filter.gain.value = 0
      node.connect(filter)
      node = filter
      filters.push(filter)
    }
    node.connect(shaper)
    route()
  }

  rebuild(DEFAULT_BANDS)

  return {
    output,
    get bands() {
      return layoutCount
    },
    setBands(count, nextGains) {
      const next = normalizeBands(count)
      if (next !== layoutCount) rebuild(next)
      this.setGains(nextGains)
    },
    setGains(nextGains) {
      gains = Array.isArray(nextGains) ? nextGains.map((value) => Number(value) || 0) : []
      filters.forEach((filter, index) => {
        const raw = Number(gains[index]) || 0
        const value = Math.max(-MAX_GAIN, Math.min(MAX_GAIN, raw))
        smooth(filter.gain, enabled ? value : 0)
      })
      applyPreamp()
    },
    setPreamp(db) {
      manualPreamp = Number(db) || 0
      applyPreamp()
    },
    setAutoPreamp(flag) {
      autoPreamp = !!flag
      applyPreamp()
    },
    setEnabled(next) {
      enabled = !!next
      if (!enabled) {
        filters.forEach((filter) => smooth(filter.gain, 0))
        smooth(preamp.gain, 1)
        route()
        return
      }
      // 先把滤波器/前级设到目标值，再接入链路，避免用上一组参数瞬间出声
      filters.forEach((filter, index) => {
        const raw = Number(gains[index]) || 0
        smooth(filter.gain, Math.max(-MAX_GAIN, Math.min(MAX_GAIN, raw)))
      })
      applyPreamp()
      route()
    },
  }
}
