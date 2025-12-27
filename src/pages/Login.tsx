// 导入React核心库和useState钩子
import React, { useState } from 'react'
// 导入React Router DOM的useNavigate钩子，用于页面导航
import { useNavigate } from 'react-router-dom'

// Login组件定义
// 系统登录页面组件，负责用户身份验证和登录状态管理
// 用户需要输入正确的用户名和密码才能登录系统
const Login: React.FC = () => {
  // 用户名状态，用于存储用户输入的用户名
  const [username, setUsername] = useState('')
  // 密码状态，用于存储用户输入的密码
  const [password, setPassword] = useState('')
  // 加载状态，用于显示登录请求的加载过程
  const [isLoading, setIsLoading] = useState(false)
  // 错误状态，用于存储表单验证错误和登录失败错误
  // 包含用户名错误、密码错误和通用错误信息
  const [errors, setErrors] = useState<{ username?: string; password?: string; general?: string }>({})
  // 导航钩子，用于登录成功后跳转到仪表盘页面
  const navigate = useNavigate()

  // 表单验证函数
  // 检查用户名和密码是否为空，返回验证结果
  const validateForm = (): boolean => {
    // 初始化错误对象
    const newErrors: { username?: string; password?: string } = {}
    
    // 检查用户名是否为空
    if (!username.trim()) {
      newErrors.username = '请输入用户名'
    }
    
    // 检查密码是否为空
    if (!password.trim()) {
      newErrors.password = '请输入密码'
    }
    
    // 更新错误状态
    setErrors(newErrors)
    // 返回验证结果，true表示验证通过，false表示验证失败
    return Object.keys(newErrors).length === 0
  }

  // 登录表单提交处理函数
  // 处理用户登录请求，包括表单验证、发送请求和处理响应
  const handleSubmit = async (e: React.FormEvent) => {
    // 阻止表单默认提交行为
    e.preventDefault()
    
    // 重置错误状态
    setErrors({})
    
    // 执行表单验证
    if (!validateForm()) {
      // 如果验证失败，直接返回，不执行后续登录逻辑
      return
    }
    
    // 设置加载状态为true，显示加载提示
    setIsLoading(true)
    
    try {
      // 模拟用户数据，实际项目中应该从后端API获取
      // 这里使用localStorage模拟后端存储
      let users = []
      const usersStr = localStorage.getItem('users')
      if (usersStr) {
        users = JSON.parse(usersStr)
      } else {
        // 如果localStorage中没有用户数据，初始化一些模拟数据
        users = [
          { id: '1', username: 'admin', password: 'Admin@123', name: '系统管理员', role: 'admin', status: '启用', email: 'admin@example.com' },
          { id: '2', username: 'user1', password: 'User@123', name: '普通用户张三', role: 'user', status: '启用', email: 'user1@example.com' },
        ]
        localStorage.setItem('users', JSON.stringify(users))
      }
      
      // 验证用户名和密码
      const user = users.find((u: { id: string; username: string; password: string; name: string; role: string; status: string; email: string }) => u.username === username && u.password === password)
      
      if (!user) {
        throw new Error('用户名或密码错误')
      }
      
      if (user.status !== '启用') {
        throw new Error('账号已被禁用')
      }
      
      // 登录成功，生成模拟token
      const mockToken = 'mock-jwt-token-' + Date.now()
      
      // 登录成功，将token和用户信息保存到localStorage
      // token用于后续请求的身份验证
      // user信息用于显示当前登录用户的基本信息
      localStorage.setItem('token', mockToken)
      localStorage.setItem('user', JSON.stringify(user))
      
      // 登录成功后，跳转到仪表盘页面
      navigate('/dashboard')
    } catch (error) {
      // 处理登录失败的情况
      // 将错误信息保存到错误状态中，显示给用户
      setErrors({
        general: error instanceof Error ? error.message : '登录失败，请重试'
      })
    } finally {
      // 无论登录成功还是失败，都将加载状态设置为false
      setIsLoading(false)
    }
  }

  return (
    // 登录页面整体容器，使用flex布局居中显示
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center p-4">
      {/* 登录表单卡片 */}
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-lg shadow-xl overflow-hidden">
        <div className="p-8">
          {/* 系统标题和登录提示 */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white">
              风电运维无人机调度系统
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              请登录您的账户
            </p>
          </div>

          {/* 登录表单 */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 通用错误提示，用于显示登录失败等通用错误 */}
            {errors.general && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {errors.general}
              </div>
            )}
            
            {/* 用户名输入框 */}
            <div>
              <label htmlFor="username" className="form-label">
                用户名
              </label>
              <input
                type="text"
                id="username"
                // 动态添加错误样式，当username字段有错误时显示红色边框
                className={`form-input ${errors.username ? 'border-red-500' : ''}`}
                value={username}
                // 更新用户名状态
                onChange={(e) => setUsername(e.target.value)}
                placeholder="请输入用户名"
              />
              {/* 用户名错误提示 */}
              {errors.username && (
                <p className="mt-1 text-sm text-red-600">{errors.username}</p>
              )}
            </div>

            {/* 密码输入框 */}
            <div>
              <label htmlFor="password" className="form-label">
                密码
              </label>
              <input
                type="password"
                id="password"
                // 动态添加错误样式，当password字段有错误时显示红色边框
                className={`form-input ${errors.password ? 'border-red-500' : ''}`}
                value={password}
                // 更新密码状态
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入密码"
              />
              {/* 密码错误提示 */}
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password}</p>
              )}
            </div>

            {/* 记住我和忘记密码选项 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                  记住我
                </label>
              </div>

              <div className="text-sm">
                <button
                  type="button"
                  onClick={() => {
                    // 重置管理员密码功能
                    const confirmReset = window.confirm('确定要重置管理员密码为默认值吗？\n默认密码: Admin@123');
                    if (confirmReset) {
                      // 获取现有用户数据
                      let users = [];
                      const usersStr = localStorage.getItem('users');
                      if (usersStr) {
                        users = JSON.parse(usersStr);
                      }
                      
                      // 查找并重置管理员密码
                      const adminIndex = users.findIndex((u: { id: string; username: string; password: string; name: string; role: string; status: string; email: string }) => u.username === 'admin');
                      if (adminIndex !== -1) {
                        users[adminIndex].password = 'Admin@123';
                        localStorage.setItem('users', JSON.stringify(users));
                        alert('管理员密码已重置为: Admin@123');
                      } else {
                        // 如果管理员用户不存在，创建一个新的
                        users.push({
                          id: '1',
                          username: 'admin',
                          password: 'Admin@123',
                          name: '系统管理员',
                          role: 'admin',
                          status: '启用',
                          email: 'admin@example.com'
                        });
                        localStorage.setItem('users', JSON.stringify(users));
                        alert('管理员用户已创建，密码为: Admin@123');
                      }
                    }
                  }}
                  className="font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400"
                >
                  重置管理员密码
                </button>
              </div>
            </div>

            {/* 登录按钮 */}
            <div>
              <button
                type="submit"
                className="btn btn-primary w-full"
                // 当加载状态为true时，禁用按钮
                disabled={isLoading}
              >
                {/* 根据加载状态显示不同的按钮文本 */}
                {isLoading ? '登录中...' : '登录'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// 导出Login组件，供App.tsx中的路由配置使用
export default Login