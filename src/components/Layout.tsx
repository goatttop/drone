// 导入React核心库
import React from 'react'
// 导入React Router DOM的Link组件和useLocation钩子
// Link用于创建导航链接，useLocation用于获取当前路由信息
import { Link, useLocation } from 'react-router-dom'
// 导入权限管理相关函数
import { getCurrentUser } from '../utils/permission'

// Layout组件的属性接口定义
// 用于TypeScript类型检查，确保组件接收正确的属性
interface LayoutProps {
  children: React.ReactNode  // 子组件，用于渲染页面内容
}

// Layout组件定义
// 系统的主要布局组件，包含侧边导航栏和主内容区域
// 所有受保护的页面都将使用此布局组件
const Layout: React.FC<LayoutProps> = ({ children }) => {
  // 获取当前路由信息，用于高亮当前导航项
  const location = useLocation()
  // 获取当前用户信息
  const currentUser = getCurrentUser()

  // 导航菜单项配置
  // 包含系统中所有功能模块的导航信息
  // 每个导航项包含名称和对应的路由路径
  const navItems = [
    { name: '仪表盘', path: '/dashboard' },          // 系统概览和关键指标
    { name: '任务调度', path: '/task-scheduling' },  // 无人机任务管理
    { name: '航线规划', path: '/route-planning' },  // 无人机飞行航线规划
    { name: '数据分析', path: '/data-analysis' },  // 巡检数据分析
    { name: '设备状态', path: '/equipment-status' },  // 无人机设备管理
    { name: '用户管理', path: '/user-management', requireAdmin: true },  // 系统用户管理
  ]
  
  // 根据用户权限过滤导航菜单项
  const filteredNavItems = navItems.filter(item => {
    // 如果不需要管理员权限，或者用户是管理员，则显示该菜单项
    if (item.requireAdmin) {
      return currentUser?.role === 'admin'
    }
    return true
  })

  return (
    // 整体布局容器，使用flex布局，高度为屏幕高度
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900">
      {/* 侧边导航栏 */}
      <aside className="w-64 bg-white dark:bg-gray-800 shadow-md flex flex-col">
        {/* Logo区域 */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h1 className="text-xl font-bold text-blue-600 dark:text-blue-400">
            风电运维无人机调度系统
          </h1>
        </div>

        {/* 导航菜单区域 */}
        <nav className="flex-1 p-4 overflow-y-auto">
          <ul className="space-y-2">
            {/* 遍历导航菜单项，生成导航链接 */}
            {filteredNavItems.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}  // 导航目标路径
                  // 动态添加active类，根据当前路由高亮显示
                  className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* 用户信息区域 */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between whitespace-nowrap">
            {/* 用户头像和基本信息 */}
            <div className="flex items-center space-x-3 whitespace-nowrap">
              <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center whitespace-nowrap">
                <span className="text-blue-600 dark:text-blue-400 font-medium whitespace-nowrap">
                  {currentUser?.username?.charAt(0)?.toUpperCase() || 'U'}
                </span>
              </div>
              <div className="whitespace-nowrap">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                  {currentUser?.username || '未知用户'}
                </p>
                <div className="flex items-center space-x-2">
                  <p className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {currentUser?.role === 'admin' ? '管理员' : '普通用户'}
                  </p>
                  <span className={`px-1.5 py-0.5 text-xs font-medium rounded-full ${currentUser?.role === 'admin' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'}`}>
                    {currentUser?.role || 'user'}
                  </span>
                </div>
              </div>
            </div>
            {/* 退出登录按钮 */}
            <button 
              className="text-sm text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 whitespace-nowrap"
              onClick={() => {
                // 清除localStorage中的token和用户信息，实现退出登录
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                localStorage.removeItem('permission_logs');
                // 重定向到登录页面
                window.location.href = '/';
              }}
            >
              退出
            </button>
          </div>
        </div>
      </aside>

      {/* 主内容区域 */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* 顶部导航栏 */}
        <header className="bg-white dark:bg-gray-800 shadow-sm px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {/* 页面标题，根据当前路由动态显示 */}
            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
              {navItems.find(item => item.path === location.pathname)?.name || '首页'}
            </h2>
          </div>
          <div></div>
        </header>

        {/* 页面内容区域 */}
        <div className="flex-1 p-6 overflow-y-auto">
          {/* 渲染子组件，即具体页面内容 */}
          {children}
        </div>
      </main>
    </div>
  )
}

// 导出Layout组件，供其他页面使用
export default Layout