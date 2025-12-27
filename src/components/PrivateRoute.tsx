// 导入React核心库
import React from 'react'
// 导入React Router DOM的Navigate、Outlet和useLocation组件
// Navigate用于页面重定向，Outlet用于渲染嵌套路由的子组件，useLocation用于获取当前路由信息
import { Navigate, Outlet, useLocation } from 'react-router-dom'
// 导入权限管理工具函数
import { getCurrentUser, hasPermission, logPermissionAction } from '../utils/permission'

// 定义路由权限配置
// 记录每个路由需要的权限
const routePermissions: Record<string, string[]> = {
  '/dashboard': ['create_task', 'edit_task', 'export_task'], // 仪表盘页面，普通用户和管理员都可访问
  '/task-scheduling': ['create_task', 'edit_task', 'delete_task', 'import_task'], // 任务调度页面，需要管理员权限
  '/route-planning': ['create_task', 'edit_task'], // 航线规划页面，普通用户和管理员都可访问
  '/data-analysis': ['export_task'], // 数据分析页面，普通用户和管理员都可访问
  '/equipment-status': ['export_task'], // 设备状态页面，普通用户和管理员都可访问
  '/user-management': ['create_task', 'edit_task', 'delete_task'], // 用户管理页面，需要管理员权限
  '/add-user': ['create_task'], // 新增用户页面，需要管理员权限
  '/import-users': ['import_task'], // 批量导入用户页面，需要管理员权限
  '/task-records': ['export_task'], // 任务记录页面，普通用户和管理员都可访问
  '/equipment-detail': ['export_task'], // 设备详细信息页面，普通用户和管理员都可访问
  '/drone-monitoring': ['export_task'], // 无人机实时监控页面，普通用户和管理员都可访问
  '/import-equipment': ['import_task'], // 导入设备页面，需要管理员权限
}

// PrivateRoute组件定义
// 路由保护组件，用于确保只有已登录且具有相应权限的用户才能访问受保护的路由
// 所有需要登录才能访问的页面都应嵌套在此组件下
const PrivateRoute: React.FC = () => {
  // 从localStorage中获取token，检查用户是否已登录
  // token是用户登录成功后由服务器返回并存储在localStorage中的
  const token = localStorage.getItem('token')
  // 获取当前用户信息
  const user = getCurrentUser()
  // 获取当前路由信息
  const location = useLocation()
  
  // 如果token不存在，重定向到登录页面
  if (!token || !user) {
    return <Navigate to="/" replace /> 
  }
  
  // 检查当前路由是否需要特定权限
  const requiredPermissions = Object.keys(routePermissions).find(route => 
    location.pathname.startsWith(route)
  )
  
  // 如果路由需要特定权限，检查用户是否具有相应权限
  if (requiredPermissions) {
    const permissions = routePermissions[requiredPermissions]
    // 检查用户是否具有路由所需的任何一个权限
    const hasRequiredPermission = permissions.some(permission => hasPermission(permission as any))
    
    if (!hasRequiredPermission) {
      // 记录权限拒绝日志
      logPermissionAction(
        '访问拒绝',
        location.pathname,
        false,
        `用户 ${user.username} (${user.role}) 尝试访问没有权限的页面`
      )
      // 重定向到仪表盘页面
      return <Navigate to="/dashboard" replace /> 
    }
  }
  
  // 如果token存在且用户具有相应权限，渲染Outlet组件，允许访问受保护的路由
  // Outlet组件会渲染当前路由匹配的子组件，即具体的页面内容
  return <Outlet /> 
}

// 导出PrivateRoute组件，供App.tsx中的路由配置使用
export default PrivateRoute