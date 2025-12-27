// 导入React Router DOM的核心组件
// BrowserRouter（别名Router）：提供路由上下文，管理应用的路由状态
// Routes：路由容器，包含所有路由规则
// Route：定义单个路由规则，关联路径和组件
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'

// 导入页面组件
import Login from './pages/Login'                    // 登录页面
import Dashboard from './pages/Dashboard'            // 仪表盘页面
import TaskScheduling from './pages/TaskScheduling'  // 任务调度页面
import RoutePlanning from './pages/RoutePlanning'    // 航线规划页面
import DataAnalysis from './pages/DataAnalysis'      // 数据分析页面
import EquipmentStatus from './pages/EquipmentStatus'  // 设备状态页面
import UserManagement from './pages/UserManagement'  // 用户管理页面
import TaskRecords from './pages/TaskRecords'        // 任务记录页面
import EquipmentDetail from './pages/EquipmentDetail'  // 设备详细信息页面
import DroneMonitoring from './pages/DroneMonitoring'  // 无人机实时监控页面
import ImportEquipment from './pages/ImportEquipment'  // 导入设备页面
import AddUser from './pages/AddUser'                // 新增用户页面
import EditUser from './pages/EditUser'              // 编辑用户页面
import ImportUsers from './pages/ImportUsers'        // 批量导入用户页面
import RoleManagement from './pages/RoleManagement'  // 角色管理页面

// 导入路由保护组件
import PrivateRoute from './components/PrivateRoute'  // 确保只有登录用户才能访问受保护路由

// App组件定义
// 应用的根组件，负责配置和管理所有路由
function App() {
  return (
    // Router组件包裹整个应用，提供路由功能
    <Router>
      {/* Routes组件包含所有路由规则 */}
      <Routes>
        {/* 登录页面路由，路径为根路径，无需登录即可访问 */}
        <Route path="/" element={<Login />} />
        
        {/* 受保护的路由组 */}
        {/* 使用PrivateRoute组件包裹所有需要登录才能访问的路由 */}
        {/* 受保护路由组 */}
      <Route element={<PrivateRoute />}>
        {/* 仪表盘页面路由 */}
        <Route path="/dashboard" element={<Dashboard />} />
        {/* 任务调度页面路由 */}
        <Route path="/task-scheduling" element={<TaskScheduling />} />
        {/* 航线规划页面路由 */}
        <Route path="/route-planning" element={<RoutePlanning />} />
        {/* 数据分析页面路由 */}
        <Route path="/data-analysis" element={<DataAnalysis />} />
        {/* 设备状态页面路由 */}
        <Route path="/equipment-status" element={<EquipmentStatus />} />
        {/* 导入设备页面路由 */}
        <Route path="/import-equipment" element={<ImportEquipment />} />
        {/* 用户管理页面路由 */}
        <Route path="/user-management" element={<UserManagement />} />
        {/* 新增用户页面路由 */}
        <Route path="/add-user" element={<AddUser />} />
        {/* 编辑用户页面路由 */}
        <Route path="/edit-user/:userId" element={<EditUser />} />
        {/* 批量导入用户页面路由 */}
        <Route path="/import-users" element={<ImportUsers />} />
        {/* 角色管理页面路由 */}
        <Route path="/role-management" element={<RoleManagement />} />
        {/* 任务记录页面路由 */}
        <Route path="/task-records/:status" element={<TaskRecords />} />
        {/* 设备详细信息页面路由 */}
        <Route path="/equipment-detail/:name" element={<EquipmentDetail />} />
        {/* 无人机实时监控页面路由 */}
        <Route path="/drone-monitoring/:name" element={<DroneMonitoring />} />
      </Route>
      </Routes>
    </Router>
  )
}

// 导出App组件，供main.tsx文件导入和渲染
export default App