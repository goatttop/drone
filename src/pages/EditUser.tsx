import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Layout from '../components/Layout'

const EditUser: React.FC = () => {
  const navigate = useNavigate()
  const { userId } = useParams<{ userId: string }>()
  
  // 表单状态
  const [formData, setFormData] = useState({
    username: '',
    name: '',
    role: '普通用户', // 默认普通用户
    status: '启用', // 默认启用
    password: '',
    confirmPassword: ''
  })
  
  // 错误信息状态
  const [errors, setErrors] = useState<Record<string, string>>({})
  
  // 成功信息状态
  const [success, setSuccess] = useState('')
  
  // 加载状态
  const [loading, setLoading] = useState(false)
  
  // 密码复杂度验证正则 - 降低要求，只需要长度不少于6位
  const passwordRegex = /^.{6,}$/
  
  // 从localStorage加载用户数据
  useEffect(() => {
    const loadUserData = () => {
      // 从localStorage获取现有用户数据
      const usersStr = localStorage.getItem('users')
      if (usersStr) {
        const users = JSON.parse(usersStr)
        const user = users.find((u: any) => u.id === userId)
        
        if (user) {
          setFormData({
            username: user.username,
            name: user.name,
            role: user.role === 'admin' ? '管理员' : '普通用户',
            status: user.status,
            password: '',
            confirmPassword: ''
          })
        } else {
          // 用户不存在，返回用户管理页面
          navigate('/user-management')
        }
      } else {
        // 没有用户数据，返回用户管理页面
        navigate('/user-management')
      }
    }
    
    loadUserData()
  }, [userId, navigate])
  
  // 处理表单输入变化
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    
    // 清除对应字段的错误信息
    setErrors(prev => {
      const newErrors = { ...prev }
      
      // 如果是密码相关字段，清除两个字段的错误
      if (name === 'password' || name === 'confirmPassword') {
        delete newErrors.password
        delete newErrors.confirmPassword
      } else {
        delete newErrors[name]
      }
      
      return newErrors
    })
  }
  
  // 表单验证
  const validateForm = () => {
    const newErrors: Record<string, string> = {}
    
    // 用户名验证
    if (!formData.username.trim()) {
      newErrors.username = '用户名不能为空'
    } else if (formData.username.length < 3) {
      newErrors.username = '用户名长度不能少于3个字符'
    }
    
    // 姓名验证
    if (!formData.name.trim()) {
      newErrors.name = '姓名不能为空'
    }
    
    // 如果填写了密码，进行密码验证
    if (formData.password) {
        if (!passwordRegex.test(formData.password)) {
          newErrors.password = '密码长度不少于6位'
        }
        
        // 确认密码验证
        if (formData.password !== formData.confirmPassword) {
          newErrors.confirmPassword = '两次输入的密码不一致'
        }
      }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }
  
  // 处理表单提交
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }
    
    setLoading(true)
    setSuccess('')
    
    // 模拟API请求
    setTimeout(() => {
      // 从localStorage获取现有用户数据
      let existingUsers = []
      const usersStr = localStorage.getItem('users')
      if (usersStr) {
        existingUsers = JSON.parse(usersStr)
      }
      
      // 检查用户名是否已存在（排除当前用户）
      const usernameExists = existingUsers.some((user: any) => user.username === formData.username && user.id !== userId)
      if (usernameExists) {
        setErrors({ username: '用户名已存在' })
        setLoading(false)
        return
      }
      
      // 更新用户对象
      const updatedUsers = existingUsers.map((user: any) => {
        if (user.id === userId) {
          const updatedUser = {
            ...user,
            username: formData.username,
            name: formData.name,
            role: formData.role === '管理员' ? 'admin' : 'user', // 转换为系统内部角色标识
            status: formData.status,
            // 只有当密码不为空时才更新密码
            ...(formData.password && { password: formData.password })
          }
          return updatedUser
        }
        return user
      })
      
      // 保存到localStorage
      localStorage.setItem('users', JSON.stringify(updatedUsers))
      
      // 显示成功信息
      setSuccess('用户信息更新成功！')
      
      // 重置密码字段
      setFormData(prev => ({
        ...prev,
        password: '',
        confirmPassword: ''
      }))
      
      setLoading(false)
      
      // 3秒后自动跳转回用户管理页面
      setTimeout(() => {
        navigate('/user-management')
      }, 3000)
    }, 1500)
  }
  
  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">编辑用户</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            编辑用户信息和密码，密码为空则不更新
          </p>
        </div>
        
        {/* 成功信息 */}
        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative" role="alert">
            <strong className="font-bold">成功！</strong>
            <span className="block sm:inline"> {success}</span>
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 用户基本信息 */}
          <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">用户基本信息</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* 用户名 */}
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  用户名 *
                </label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  className={`mt-1 block w-full px-3 py-2 border ${errors.username ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white`}
                  placeholder="请输入用户名"
                />
                {errors.username && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.username}</p>
                )}
              </div>
              
              {/* 姓名 */}
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  姓名 *
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className={`mt-1 block w-full px-3 py-2 border ${errors.name ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white`}
                  placeholder="请输入姓名"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name}</p>
                )}
              </div>
              
              {/* 角色 */}
              <div>
                <label htmlFor="role" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  角色
                </label>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  disabled={formData.username === 'admin'} // 系统管理员角色不可修改
                >
                  <option value="普通用户">普通用户</option>
                  <option value="管理员">管理员</option>
                </select>
              </div>
              
              {/* 账号状态 */}
              <div>
                <label htmlFor="status" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  账号状态
                </label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="启用">启用</option>
                  <option value="禁用">禁用</option>
                </select>
              </div>
            </div>
          </div>
          
          {/* 密码修改 */}
          <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">密码修改</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              留空则不修改密码
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* 密码 */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  新密码
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`mt-1 block w-full px-3 py-2 border ${errors.password ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white`}
                  placeholder="请输入新密码"
                />
                {errors.password && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.password}</p>
                )}
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  密码长度不少于6位
                </p>
              </div>
              
              {/* 确认密码 */}
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  确认新密码
                </label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={`mt-1 block w-full px-3 py-2 border ${errors.confirmPassword ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white`}
                  placeholder="请再次输入新密码"
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.confirmPassword}</p>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={() => navigate('/user-management')}
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:hover:bg-gray-600"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '更新中...' : '保存更新'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  )
}

export default EditUser
