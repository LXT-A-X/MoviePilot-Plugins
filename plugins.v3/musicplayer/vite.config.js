import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import federation from '@originjs/vite-plugin-federation'
import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// 产物输出到插件目录下的 dist，node_modules 等构建依赖不入库
const outDir = fileURLToPath(new URL('./dist', import.meta.url))

function removeUnreachableSharedAssets() {
  return {
    name: 'remove-unreachable-shared-assets',
    closeBundle() {
      // Vuetify 样式由宿主提供，产物里不允许带全局样式
      rmSync(`${outDir}/assets/__federation_shared_vuetify`, { recursive: true, force: true })
    },
  }
}

export default defineConfig({
  plugins: [
    vue(),
    federation({
      name: 'MusicPlayer',
      filename: 'remoteEntry.js',
      exposes: {
        './AppPage': './src/AppPage.vue',
        './Page': './src/Page.vue',
        './Config': './src/Config.vue',
        './Dashboard': './src/Dashboard.vue',
      },
      shared: {
        vue: { requiredVersion: false, generate: false, singleton: true },
        vuetify: { requiredVersion: false, generate: false, singleton: true },
        'vuetify/styles': { requiredVersion: false, generate: false, singleton: true },
      },
      format: 'esm',
    }),
    removeUnreachableSharedAssets(),
  ],
  build: {
    target: 'esnext',
    minify: false,
    cssCodeSplit: true,
    emptyOutDir: true,
    outDir,
    assetsDir: 'assets',
  },
  server: {
    port: 5011,
    cors: true,
  },
})
