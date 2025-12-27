// 导入MSW的http和HttpResponse工具，用于定义和处理API请求
import { http, HttpResponse } from 'msw'

// 模拟用户数据，用于测试登录和用户信息获取功能
// 包含管理员和普通用户两种角色
const users = [
  { id: 1, username: 'admin', password: 'admin123', role: 'admin' },
  { id: 2, username: 'user', password: 'user123', role: 'user' }
]

// 登录请求数据接口定义
// 用于TypeScript类型检查，确保登录请求的数据格式正确
interface LoginRequest {
  username: string  // 用户名
  password: string  // 密码
}

// API请求处理程序数组
// 包含系统中所有需要模拟的API端点
// 每个处理程序定义了如何响应特定的API请求
// MSW会根据请求的方法和路径匹配对应的处理程序

export const handlers = [
  // 登录API处理程序
  // 处理POST /api/login请求，用于用户身份验证
  http.post('/api/login', async ({ request }) => {
    // 解析请求体，获取用户名和密码
    const { username, password } = await request.json() as LoginRequest
    
    // 在模拟用户数据中查找匹配的用户
    const user = users.find(u => u.username === username && u.password === password)
    
    // 如果未找到匹配的用户，返回401未授权响应
    if (!user) {
      return HttpResponse.json(
        { message: '用户名或密码错误' },  // 错误信息
        { status: 401 }  // HTTP状态码
      )
    }
    
    // 如果找到匹配的用户，返回200成功响应
    // 响应包含模拟的JWT token和用户信息
    return HttpResponse.json({
      token: 'mock-jwt-token-' + user.id,  // 模拟的JWT token，包含用户ID
      user: {  // 用户信息
        id: user.id,
        username: user.username,
        role: user.role
      }
    })
  }),
  
  // 获取当前用户信息API处理程序
  // 处理GET /api/user请求，用于获取当前登录用户的信息
  http.get('/api/user', ({ request }) => {
    // 从请求头中获取Authorization头，检查是否包含有效的token
    const authHeader = request.headers.get('Authorization')
    
    // 如果Authorization头不存在或格式不正确，返回401未授权响应
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        { message: '未授权' },
        { status: 401 }
      )
    }
    
    // 解析token，提取用户ID
    const token = authHeader.split(' ')[1]  // 提取Bearer后面的token部分
    const userId = parseInt(token.split('-').pop() || '0')  // 从token中提取用户ID
    
    // 在模拟用户数据中查找对应的用户
    const user = users.find(u => u.id === userId)
    
    // 如果未找到对应的用户（token无效），返回401未授权响应
    if (!user) {
      return HttpResponse.json(
        { message: '无效的token' },
        { status: 401 }
      )
    }
    
    // 如果token有效，返回200成功响应，包含用户信息
    return HttpResponse.json({
      id: user.id,
      username: user.username,
      role: user.role
    })
  }),
  
  // 删除历史任务API处理程序
  // 处理DELETE /api/history-tasks/:id请求，用于删除历史任务
  http.delete('/api/history-tasks/:id', ({ request, params }) => {
    // 从请求头中获取Authorization头，检查是否包含有效的token
    const authHeader = request.headers.get('Authorization')
    
    // 如果Authorization头不存在或格式不正确，返回401未授权响应
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        { message: '未授权' },
        { status: 401 }
      )
    }
    
    // 解析token，提取用户ID
    const token = authHeader.split(' ')[1]  // 提取Bearer后面的token部分
    const userId = parseInt(token.split('-').pop() || '0')  // 从token中提取用户ID
    
    // 在模拟用户数据中查找对应的用户
    const user = users.find(u => u.id === userId)
    
    // 如果未找到对应的用户（token无效），返回401未授权响应
    if (!user) {
      return HttpResponse.json(
        { message: '无效的token' },
        { status: 401 }
      )
    }
    
    // 检查用户是否为管理员，只有管理员才能删除历史任务
    if (user.role !== 'admin') {
      // 记录权限拒绝日志
      console.log(`Permission denied: User ${user.username} (${user.role}) attempted to delete history task ${params.id}`)
      return HttpResponse.json(
        { message: '您没有删除历史任务的权限' },
        { status: 403 }
      )
    }
    
    // 记录成功操作日志
    console.log(`History task deleted: User ${user.username} deleted history task ${params.id}`)
    
    // 如果权限验证通过，返回204成功响应（无内容）
    return new HttpResponse(null, { status: 204 })
  })
]