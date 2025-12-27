// 导入MSW的setupWorker函数，用于创建浏览器端的服务工作者
import { setupWorker } from 'msw/browser'
// 导入API请求处理程序，定义了如何处理不同的API请求
import { handlers } from './handlers'

// 配置并创建MSW服务工作者
// 服务工作者用于在浏览器环境中拦截和模拟API请求，便于开发和测试
// handlers参数包含了所有API请求的处理逻辑
export const worker = setupWorker(...handlers)