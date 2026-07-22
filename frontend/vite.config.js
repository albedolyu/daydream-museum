import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// 端口写死：前端 5184，/api 代理到后端 8702（127.0.0.1 避免 Windows localhost IPv6 解析问题）
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // host 0.0.0.0：避免 localhost 解析成 ::1 后只绑 IPv6，127.0.0.1 反而打不开
  server: { host: '0.0.0.0', port: 5184, strictPort: true, proxy: { '/api': 'http://127.0.0.1:8702' } }
})
