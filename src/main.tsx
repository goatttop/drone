// 导入React核心库
import React from 'react'
// 导入ReactDOM的createRoot函数，用于创建React应用的根节点
import ReactDOM from 'react-dom/client'
// 导入App组件，应用的根组件
import App from './App.tsx'
// 导入全局样式文件
import './index.css'

// 创建React应用的根节点
// 使用React.StrictMode包裹App组件，开启严格模式
// 严格模式会进行额外的检查和警告，帮助开发者发现潜在问题
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// 在开发环境中启动MSW（Mock Service Worker）
// import.meta.env.DEV是Vite提供的环境变量，用于判断是否为开发环境
if (import.meta.env.DEV) {
  // 动态导入MSW配置，仅在开发环境中加载
  import('./mocks/browser').then(({ worker }) => {
    // 启动MSW服务工作者，用于拦截和模拟API请求
    worker.start()
      .then(() => {
        console.log('MSW服务工作者启动成功')
      })
      .catch((error) => {
        console.error('MSW服务工作者启动失败:', error)
      })
  })
}