/**
 * 插件 API 封装：宿主注入的 api 以 /api/v1 为 baseURL。
 * 在 MoviePilot App 容器里没有注入对象时，回落到 bridge 的 api.request。
 */
import { bridgeRequest } from '../bridge'

const PLUGIN_ID = 'MusicPlayer'

function unwrap(response) {
  const body = response && Object.prototype.hasOwnProperty.call(response, 'success')
    ? response
    : (response?.data ?? response)
  if (body?.success === false) {
    const error = new Error(body.message || '请求失败')
    error.code = body.code
    throw error
  }
  return body?.data ?? body ?? {}
}

/** 优先用宿主注入的 axios 实例；容器里没注入时用 window 上的全局对象。 */
function resolveApi(api) {
  if (api?.get && api?.post) return api
  if (window.MoviePilotAPI?.get) return window.MoviePilotAPI
  return null
}

async function get(api, path, params = {}) {
  const instance = resolveApi(api)
  if (!instance) {
    return unwrap(
      await bridgeRequest({
        method: 'GET',
        path: `/api/v1/plugin/${PLUGIN_ID}${path}`,
        params,
      }),
    )
  }
  return unwrap(await instance.get(`plugin/${PLUGIN_ID}${path}`, { params }))
}

async function post(api, path, data = {}) {
  const instance = resolveApi(api)
  if (!instance) {
    return unwrap(
      await bridgeRequest({
        method: 'POST',
        path: `/api/v1/plugin/${PLUGIN_ID}${path}`,
        data,
      }),
    )
  }
  return unwrap(await instance.post(`plugin/${PLUGIN_ID}${path}`, data))
}

/** 宿主 axios 的 baseURL，用于拼音频与封面地址。 */
function apiBase() {
  const base = window.MoviePilotAPI?.defaults?.baseURL
  if (base) return String(base).replace(/\/$/, '')
  return '/api/v1'
}

/** 把后端返回的相对地址转成可直接使用的 URL；已经是绝对地址的原样返回。 */
function assetUrl(relative) {
  if (!relative) return ''
  const text = String(relative)
  if (/^(https?:)?\/\//i.test(text) || text.startsWith('data:') || text.startsWith('blob:')) {
    return text
  }
  return `${apiBase()}/${text.replace(/^\//, '')}`
}

export default { get, post, apiBase, assetUrl }
