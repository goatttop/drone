import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Layout from '../components/Layout'

const UserManagement: React.FC = () => {
  // 用户列表 - 从localStorage动态加载
  const [users, setUsers] = useState([
    { id: '1', username: 'admin', name: '系统管理员', role: '管理员', status: '启用', email: 'admin@example.com' },
    { id: '2', username: 'user1', name: '普通用户张三', role: '普通用户', status: '启用', email: 'user1@example.com' },
    { id: '3', username: 'user2', name: '普通用户李四', role: '普通用户', status: '启用', email: 'user2@example.com' },
    { id: '4', username: 'user3', name: '普通用户王五', role: '普通用户', status: '禁用', email: 'user3@example.com' },
  ])
  
  // 从localStorage加载用户数据
  useEffect(() => {
    const loadUsers = () => {
      const usersStr = localStorage.getItem('users')
      if (usersStr) {
        const loadedUsers = JSON.parse(usersStr).map((user: any) => ({
          ...user,
          // 将内部角色标识转换为显示名称
          role: user.role === 'admin' ? '管理员' : '普通用户'
        }))
        setUsers(loadedUsers)
      }
    }
    
    loadUsers()
    
    // 监听localStorage变化，实时更新用户列表
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'users') {
        loadUsers()
      }
    }
    
    window.addEventListener('storage', handleStorageChange)
    
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  return (
    <Layout>
      <div className="space-y-6">
        {/* 页面标题和操作按钮 */}
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            用户权限管理
          </h2>
          <div className="flex space-x-3">
            <Link to="/add-user" className="btn btn-primary">
              + 新增用户
            </Link>
            <Link to="/import-users" className="btn btn-secondary">
              批量导入
            </Link>
          </div>
        </div>

        {/* 用户列表 */}
        <div className="card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                    用户名
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                    姓名
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                    角色
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                    状态
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-gray-200 dark:border-gray-700">
                    <td className="py-3 px-4 text-sm font-medium text-gray-900 dark:text-white">
                      {user.username}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                      {user.name}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                      {user.role}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${user.status === '启用' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
                        {user.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex space-x-2">
                        <Link to={`/edit-user/${user.id}`} className="btn btn-primary btn-sm px-3 py-1 text-xs">
                          编辑
                        </Link>
                        <button className="btn btn-danger btn-sm px-3 py-1 text-xs">
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 角色管理链接 */}
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                角色管理
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                管理系统角色和权限
              </p>
            </div>
            <Link to="/role-management" className="btn btn-primary btn-sm px-4 py-2 text-xs">
              进入角色管理
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default UserManagement