/**
 * 投送状态单一数据源：播放页、迷你条、系统媒体键都从这里读取设备状态。
 * 所有投送命令串行发送，避免快速点击造成 play/pause 反序。
 */
import { ref } from 'vue'
import client from './api/client'

/** 设备真实传输状态：PLAYING / PAUSED_PLAYBACK / STOPPED / TRANSITIONING / UNKNOWN ... */
export const castTransportState = ref('')
/** 在线歌曲投送时设备实际拉到的格式（flac / mp3） */
export const castOnlineCodec = ref('')
/** 是否有投送命令正在执行 */
export const castCommandPending = ref(false)

const ACTIVE_STATES = ['PLAYING', 'TRANSITIONING']
let commandChain = Promise.resolve()

export function applyCastSession(session) {
  if (!session || typeof session !== 'object') return
  castTransportState.value = String(session.transport_state || '').toUpperCase()
  castOnlineCodec.value = String(session.online_codec || '')
}

export function resetCastState() {
  castTransportState.value = ''
  castOnlineCodec.value = ''
}

/** 设备是否真的在播放（以设备回报状态为准，不看本地乐观值）。 */
export function isCastPlaying() {
  return ACTIVE_STATES.includes(castTransportState.value)
}

/** 串行发送投送控制命令；失败会抛出错误，由调用方处理。 */
export function sendCastCommand(api, payload) {
  const run = async () => {
    castCommandPending.value = true
    try {
      return await client.post(api, '/cast/control', payload)
    } finally {
      castCommandPending.value = false
    }
  }
  commandChain = commandChain.then(run, run)
  return commandChain
}

/** 主动拉取一次投送会话状态，并同步到共享状态。 */
export async function refreshCastState(api) {
  const data = await client.get(api, '/cast/state')
  applyCastSession(data.session)
  return data
}
