import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { logPermissionAction } from '../utils/permission'

// 权限定义
type Permission = 'create_task' | 'edit_task' | 'delete_task' | 'import_task' | 'export_task' | 'delete_history_task'

// 角色定义
interface Role {
  name: string
  description: string
  permissions: Permission[]
}

const RoleManagement: React.FC = () => {
  const navigate = useNavigate()
  
  // 状态管理
  const [roles, setRoles] = useState<Role[]>([
    {
      name: '管理员',
      description: '拥有系统所有权限',
      permissions: ['create_task', 'edit_task', 'delete_task', 'import_task', 'export_task', 'delete_history_task']
    },
    {
      name: '普通用户',
      description: '拥有基础操作权限',
      permissions: ['create_task', 'edit_task', 'export_task']
    }
  ])
  
  // 当前选中的角色
  const [selectedRole, setSelectedRole] = useState<string>('管理员')
  
  // 角色权限编辑状态
  const [editingRole, setEditingRole] = useState<Role | null>(null)
  
  // 成功信息状态
  const [success, setSuccess] = useState('')
  
  // 加载角色关联用户
  const [roleUsers, setRoleUsers] = useState<any[]>([])
  
  // 所有用户列表
  const [allUsers, setAllUsers] = useState<any[]>([])
  
  // 待分配角色的用户
  const [userToAssign, setUserToAssign] = useState<string>('')
  
  // 待分配的角色
  const [roleToAssign, setRoleToAssign] = useState<string>('管理员')
  
  // 权限选项
  const permissionOptions: { value: Permission; label: string }[] = [
    { value: 'create_task', label: '创建任务' },
    { value: 'edit_task', label: '编辑任务' },
    { value: 'delete_task', label: '删除任务' },
    { value: 'import_task', label: '导入任务' },
    { value: 'export_task', label: '导出任务' },
    { value: 'delete_history_task', label: '删除历史任务' }
  ]
  
  // 从localStorage加载角色关联用户和所有用户数据
  useEffect(() => {
    const loadRoleUsers = () => {
      // 从localStorage获取现有用户数据
      const usersStr = localStorage.getItem('users')
      if (usersStr) {
        const users = JSON.parse(usersStr)
        // 转换内部角色标识为显示名称
        const roleMap = {
          'admin': '管理员',
          'user': '普通用户'
        }
        
        // 保存所有用户数据
        setAllUsers(users)
        
        // 过滤出当前角色的用户
        const filteredUsers = users.filter((user: any) => {
          const userRole = roleMap[user.role as keyof typeof roleMap] || '普通用户'
          return userRole === selectedRole
        })
        setRoleUsers(filteredUsers)
      }
    }
    
    loadRoleUsers()
  }, [selectedRole])
  
  // 开始编辑角色权限
  const startEditRole = (roleName: string) => {
    const role = roles.find(r => r.name === roleName)
    if (role) {
      setEditingRole({ ...role })
    }
  }
  
  // 取消编辑角色权限
  const cancelEditRole = () => {
    setEditingRole(null)
  }
  
  // 保存角色权限
  const saveRolePermissions = () => {
    if (!editingRole) return
    
    // 更新角色权限
    const updatedRoles = roles.map(role => {
      if (role.name === editingRole.name) {
        return editingRole
      }
      return role
    })
    
    setRoles(updatedRoles)
    setEditingRole(null)
    setSuccess(`角色 ${editingRole.name} 的权限已更新！`)
    
    // 记录权限变更日志
    logPermissionAction(
      '更新角色权限',
      `role: ${editingRole.name}`,
      true,
      `权限变更：${JSON.stringify(editingRole.permissions)}`
    )
    
    // 3秒后清除成功信息
    setTimeout(() => {
      setSuccess('')
    }, 3000)
  }
  
  // 为用户分配角色
  const assignRoleToUser = () => {
    if (!userToAssign) return
    
    // 从localStorage获取现有用户数据
    const usersStr = localStorage.getItem('users')
    if (usersStr) {
      const users = JSON.parse(usersStr)
      
      // 更新用户角色
      const updatedUsers = users.map((user: any) => {
        if (user.id === userToAssign) {
          const updatedUser = {
            ...user,
            role: roleToAssign === '管理员' ? 'admin' : 'user'
          }
          return updatedUser
        }
        return user
      })
      
      // 保存到localStorage
      localStorage.setItem('users', JSON.stringify(updatedUsers))
      
      // 重新加载角色关联用户
      const roleMap = {
        'admin': '管理员',
        'user': '普通用户'
      }
      const filteredUsers = updatedUsers.filter((user: any) => {
        const userRole = roleMap[user.role as keyof typeof roleMap] || '普通用户'
        return userRole === selectedRole
      })
      setRoleUsers(filteredUsers)
      
      // 更新所有用户列表
      setAllUsers(updatedUsers)
      
      // 显示成功信息
      setSuccess('用户角色分配成功！')
      
      // 重置表单
      setUserToAssign('')
      
      // 3秒后清除成功信息
      setTimeout(() => {
        setSuccess('')
      }, 3000)
    }
  }
  
  // 更新角色权限
  const updateRolePermission = (permission: Permission, checked: boolean) => {
    if (!editingRole) return
    
    let updatedPermissions: Permission[]
    if (checked) {
      // 添加权限
      updatedPermissions = [...editingRole.permissions, permission]
    } else {
      // 移除权限
      updatedPermissions = editingRole.permissions.filter(p => p !== permission)
    }
    
    setEditingRole(prev => {
      if (!prev) return null
      return {
        ...prev,
        permissions: updatedPermissions
      }
    })
  }
  
  return (
    <Layout>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
        {/* 页面头部 */}
        <div className="mb-8">
          <div className="flex items-center mb-2">
            {/* 返回上一界面按钮 */}
            <button
              onClick={() => navigate('/user-management')}
              className="mr-4 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors duration-200 text-sm font-medium"
            >
              ← 返回用户管理
            </button>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">角色管理</h1>
          </div>
          <p className="text-gray-600 dark:text-gray-400 text-sm">
            管理系统角色和权限，实现精细化的权限控制
          </p>
        </div>
        
        {/* 成功信息 */}
        {success && (
          <div className="mb-6 p-4 bg-green-100 dark:bg-green-900 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-200 rounded-lg flex items-center">
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
            </svg>
            <span className="font-medium">{success}</span>
          </div>
        )}
        
        {/* 主要内容区域 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 角色权限管理 */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">角色权限管理</h2>
              
              {/* 角色列表 */}
              <div className="space-y-4">
                {roles.map((role) => (
                  <div key={role.name} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white">{role.name}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{role.description}</p>
                      </div>
                      <button
                        onClick={() => startEditRole(role.name)}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors duration-200 text-sm font-medium"
                      >
                        编辑权限
                      </button>
                    </div>
                    
                    {/* 权限列表 */}
                    <div className="flex flex-wrap gap-2">
                      {role.permissions.map((permission) => {
                        const option = permissionOptions.find(opt => opt.value === permission)
                        return (
                          <span key={permission} className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full text-sm font-medium">
                            {option?.label || permission}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
              
              {/* 角色权限编辑表单 */}
              {editingRole && (
                <div className="mt-6 bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">编辑角色权限</h3>
                    <button
                      onClick={cancelEditRole}
                      className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors duration-200 text-sm font-medium"
                    >
                      取消
                    </button>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-md font-medium text-gray-900 dark:text-white mb-2">{editingRole.name} - 权限设置</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{editingRole.description}</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {permissionOptions.map((option) => (
                          <div key={option.value} className="flex items-center space-x-3 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors duration-200">
                            <input
                              type="checkbox"
                              id={`permission-${option.value}`}
                              checked={editingRole.permissions.includes(option.value)}
                              onChange={(e) => updateRolePermission(option.value, e.target.checked)}
                              className="h-5 w-5 text-indigo-600 focus:ring-indigo-500 border-gray-300 dark:border-gray-600 rounded"
                            />
                            <label htmlFor={`permission-${option.value}`} className="text-sm font-medium text-gray-900 dark:text-white cursor-pointer">
                              {option.label}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex justify-end">
                      <button
                        onClick={saveRolePermissions}
                        className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors duration-200 text-sm font-medium"
                      >
                        保存权限
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* 角色用户管理 */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">角色用户管理</h2>
              
              {/* 角色选择 */}
              <div className="mb-6">
                <label htmlFor="role-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  选择角色查看关联用户
                </label>
                <select
                  id="role-select"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 text-sm"
                >
                  <option value="管理员">管理员</option>
                  <option value="普通用户">普通用户</option>
                </select>
              </div>
              
              {/* 用户角色分配 */}
              <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">分配角色给用户</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* 用户选择 */}
                  <div>
                    <label htmlFor="user-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      选择用户
                    </label>
                    <select
                      id="user-select"
                      value={userToAssign}
                      onChange={(e) => setUserToAssign(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 text-sm"
                    >
                      <option value="">请选择用户</option>
                      {allUsers.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.username} - {user.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  {/* 角色选择 */}
                  <div>
                    <label htmlFor="role-assign" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      分配角色
                    </label>
                    <select
                      id="role-assign"
                      value={roleToAssign}
                      onChange={(e) => setRoleToAssign(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 text-sm"
                    >
                      <option value="管理员">管理员</option>
                      <option value="普通用户">普通用户</option>
                    </select>
                  </div>
                  
                  {/* 分配按钮 */}
                  <div className="flex items-end">
                    <button
                      onClick={assignRoleToUser}
                      disabled={!userToAssign}
                      className="w-full px-4 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg transition-colors duration-200 text-sm font-medium"
                    >
                      分配角色
                    </button>
                  </div>
                </div>
              </div>
              
              {/* 角色关联用户列表 */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">{selectedRole} - 关联用户</h3>
                
                {roleUsers.length === 0 ? (
                  <div className="p-8 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
                    <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z" clipRule="evenodd"></path>
                    </svg>
                    <p className="text-gray-600 dark:text-gray-400">
                      当前角色下没有关联用户
                    </p>
                  </div>
                ) : (
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-200 dark:bg-gray-800">
                          <tr>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">用户名</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">姓名</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">状态</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                          {roleUsers.map((user) => (
                            <tr key={user.id} className="hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors duration-150">
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{user.username}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">{user.name}</td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${user.status === '启用' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
                                  {user.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default RoleManagement
