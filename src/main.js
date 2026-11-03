import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { __tcDebug } from './utils/cloud.js'

export function createApp() {
  const app = createSSRApp(App)
  app.use(createPinia())
  // 调试入口：浏览器 Console 可直接调 window.__tcDebug()，返回 client+server 双端身份快照
  if (typeof window !== 'undefined' && typeof __tcDebug === 'function') {
    window.__tcDebug = __tcDebug
  }
  return {
    app
  }
}
