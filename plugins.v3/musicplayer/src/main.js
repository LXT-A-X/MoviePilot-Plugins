import { createApp } from 'vue'
import Page from './Page.vue'

// 本地预览入口：宿主环境由模块联邦直接加载 Page/AppPage
createApp(Page, { api: window.MoviePilotAPI }).mount('#app')
