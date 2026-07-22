import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
// 排印三声部（本地打包，不依赖运行时 CDN）
// 思源宋体：题字与正文的刻字声部
import '@fontsource/noto-serif-sc/chinese-simplified-400.css'
import '@fontsource/noto-serif-sc/chinese-simplified-600.css'
import '@fontsource/noto-serif-sc/chinese-simplified-900.css'
// 霞鹜文楷：策展人手迹声部
import 'lxgw-wenkai-screen-webfont/lxgwwenkaiscreen.css'
// Cormorant Garamond：拉丁与数字的铜版声部
import '@fontsource/cormorant-garamond/400.css'
import '@fontsource/cormorant-garamond/400-italic.css'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/cormorant-garamond/600.css'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
