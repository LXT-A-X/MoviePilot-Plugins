/**
 * 构建后清理：Vuetify 全局样式由宿主提供，联邦产物不得携带。
 */
import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const targets = [
  '../dist/assets/__federation_shared_vuetify',
]

for (const target of targets) {
  const path = fileURLToPath(new URL(target, import.meta.url))
  rmSync(path, { recursive: true, force: true })
  console.log('[clean] removed', path)
}
