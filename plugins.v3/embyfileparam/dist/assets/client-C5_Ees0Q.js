/**
 * client.js - Emby 文件参数提取 API 封装
 * 宿主注入 api 模块（/api/v1/plugin/EmbyFileParam/xxx），本节 get/post 封装统一处理 success 包裹
 */
const PLUGIN_ID = 'EmbyFileParam';

function unwrap(response) {
  const body = response && Object.prototype.hasOwnProperty.call(response, 'success')
    ? response
    : (response?.data ?? response);
  if (body?.success === false) {
    const err = new Error(body.message || '请求失败');
    err.code = body.code;
    throw err
  }
  return body?.data ?? body ?? {}
}

async function get(api, path, params = {}) {
  return unwrap(await api.get(`plugin/${PLUGIN_ID}${path}`, { params }))
}

async function post(api, path, data = {}) {
  return unwrap(await api.post(`plugin/${PLUGIN_ID}${path}`, data))
}

const api = { get, post };

export { api as a };
