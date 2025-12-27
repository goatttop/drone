import React, { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { useNavigate } from 'react-router-dom'
import { equipmentService } from '../services/equipmentService'
import { taskService } from '../services/taskService'
import ReactECharts from 'echarts-for-react'
import { Equipment } from './EquipmentDetail'
import { Task } from '../types/task'

const EquipmentStatus: React.FC = () => {
  const navigate = useNavigate()
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([])
  const [stats, setStats] = useState({
    total: 0,
    normal: 0,
    abnormal: 0,
    maintenance: 0
  })

  // 任务记录相关状态
  const [tasks, setTasks] = useState<Task[]>([])
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([])
  const [searchKeyword, setSearchKeyword] = useState('')
  const [taskFilter, setTaskFilter] = useState('all') // 全部、已完成、执行中、待执行、异常
  const [taskCategory, setTaskCategory] = useState('all') // 全部、正常巡检、维修、故障排查
  const [currentPage, setCurrentPage] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pageSize = 5 // 每页显示5条记录（常量，不需要setter）
  
  // 分页信息
  const totalPages = Math.ceil(filteredTasks.length / pageSize)
  const currentTasks = filteredTasks.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  
  // 任务分类函数
  const getTaskCategory = (task: Task): '正常巡检' | '维修' | '故障排查' => {
    const taskName = task.name.toLowerCase()
    const taskDesc = task.description.toLowerCase()
    
    // 基于任务名称或描述判断任务类型
    if (taskName.includes('故障') || taskDesc.includes('故障') || 
        taskName.includes('排查') || taskDesc.includes('排查')) {
      return '故障排查'
    } else if (taskName.includes('维修') || taskDesc.includes('维修') ||
               taskName.includes('维护') || taskDesc.includes('维护')) {
      return '维修'
    } else if (taskName.includes('巡检') || taskDesc.includes('巡检') ||
               taskName.includes('检查') || taskDesc.includes('检查')) {
      return '正常巡检'
    } else {
      // 默认分类为正常巡检
      return '正常巡检'
    }
  }
  
  // 任务分类统计
  const categoryStats = tasks.reduce((stats, task) => {
    const category = getTaskCategory(task)
    stats.total++
    stats[category] = (stats[category] || 0) + 1
    
    // 按状态统计
    stats[`${category}_${task.status}`] = (stats[`${category}_${task.status}`] || 0) + 1
    
    return stats
  }, {
    total: 0,
    '正常巡检': 0,
    '维修': 0,
    '故障排查': 0,
    '正常巡检_pending': 0,
    '正常巡检_running': 0,
    '正常巡检_completed': 0,
    '正常巡检_error': 0,
    '维修_pending': 0,
    '维修_running': 0,
    '维修_completed': 0,
    '维修_error': 0,
    '故障排查_pending': 0,
    '故障排查_running': 0,
    '故障排查_completed': 0,
    '故障排查_error': 0
  } as any)

  // 初始化获取设备数据和统计信息
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      setError(null)
      
      try {
        // 获取设备数据
        const equipment = equipmentService.getAllEquipment()
        setEquipmentList(equipment)
        
        // 计算统计信息
        const total = equipment.length
        const normal = equipment.filter(e => e.status === '正常').length
        const abnormal = equipment.filter(e => e.status === '异常').length
        const maintenance = equipment.filter(e => e.status === '维护中').length
        
        setStats({ total, normal, abnormal, maintenance })
        
        // 获取任务数据
        const tasksData = taskService.getAllTasks()
        setTasks(tasksData)
        setFilteredTasks(tasksData)
      } catch (err) {
        setError('获取数据失败，请稍后重试')
        console.error('获取数据失败:', err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()

    // 订阅设备数据变化，实现实时更新
    const unsubscribeEquipment = equipmentService.subscribeToStats(() => {
      fetchData()
    })
    
    // 订阅任务数据变化，实现实时更新
    const unsubscribeTasks = taskService.subscribe((updatedTasks) => {
      setTasks(updatedTasks)
      setFilteredTasks(updatedTasks)
    })

    // 启动数据自动刷新，每30秒刷新一次
    const refreshInterval = setInterval(() => {
      fetchData()
    }, 30000)

    return () => {
      unsubscribeEquipment()
      unsubscribeTasks()
      clearInterval(refreshInterval)
    }
  }, [])
  
  // 根据搜索关键词和筛选条件过滤任务
  useEffect(() => {
    let result = [...tasks]
    
    // 根据状态筛选
    if (taskFilter !== 'all') {
      result = result.filter(task => task.status === taskFilter)
    }
    
    // 根据分类筛选
    if (taskCategory !== 'all') {
      result = result.filter(task => getTaskCategory(task) === taskCategory)
    }
    
    // 根据搜索关键词筛选（匹配风机编号、任务名称、任务类型等）
    if (searchKeyword) {
      const keyword = searchKeyword.toLowerCase()
      result = result.filter(task => 
        task.name.toLowerCase().includes(keyword) ||
        task.description.toLowerCase().includes(keyword) ||
        task.droneName.toLowerCase().includes(keyword) ||
        task.routeName.toLowerCase().includes(keyword)
      )
    }
    
    // 按更新时间倒序排列
    result.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    
    setFilteredTasks(result)
    setCurrentPage(1) // 重置到第一页
  }, [tasks, searchKeyword, taskFilter, taskCategory])

  return (
    <Layout>
      <div className="space-y-6">
        {/* 页面标题和操作按钮 */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            设备状态记录
          </h2>
          <div className="flex flex-wrap gap-3">
            <button 
              className="btn btn-primary flex items-center gap-2 hover:shadow-lg transition-all duration-200 transform hover:-translate-y-1"
              onClick={() => navigate('/import-equipment')}
            >
              <span>+</span>
              <span>新增设备</span>
            </button>
            <button 
              className="btn btn-secondary flex items-center gap-2 hover:shadow-lg transition-all duration-200 transform hover:-translate-y-1"
              onClick={() => navigate('/import-equipment')}
            >
              <span>📥</span>
              <span>批量导入</span>
            </button>
          </div>
        </div>

        {/* 设备状态概览、待维护设备和最近维护记录 - 竖向排列布局 */}
        <div className="grid grid-cols-1 gap-6">
          {/* 设备状态概览 */}
          <div className="card hover:shadow-md transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                设备状态概览
              </h3>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                共 {stats.total} 台设备
              </div>
            </div>
            <div className="space-y-4">
              {[
                { status: '正常', count: stats.normal, color: 'green' },
                { status: '异常', count: stats.abnormal, color: 'red' },
                { status: '维护中', count: stats.maintenance, color: 'yellow' },
              ].map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg transition-all duration-200 hover:bg-gray-100 dark:hover:bg-gray-800">
                  <div className="flex items-center space-x-3">
                    <div className={`w-4 h-4 rounded-full bg-${item.color}-500 shadow-lg`}></div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {item.status}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className="text-xl font-bold text-gray-900 dark:text-white">
                      {item.count}
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      台
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 待维护设备 */}
          <div className="card hover:shadow-md transition-all duration-300">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              待维护设备
            </h3>
            {/* 竖向滚轮滚动，最多显示5台设备 */}
            <div className="max-h-[400px] overflow-y-auto pr-2 space-y-3">
              {equipmentList
                // 只显示需要维护的设备（状态为异常或维护中）
                .filter(equipment => equipment.status === '异常' || equipment.status === '维护中')
                .map((equipment, index) => (
                  <div 
                    key={index} 
                    className="flex items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:shadow-lg transition-all duration-200 hover:border-blue-500 dark:hover:border-blue-400 cursor-pointer transform hover:-translate-y-0.5"
                    // 点击跳转到设备详细信息页面
                    onClick={() => navigate(`/equipment-detail/${equipment.name}`)}
                  >
                    <div className="flex items-center space-x-4 w-full">
                      {/* 设备图标和名称 */}
                      <div className="flex items-center space-x-3 flex-1">
                        <div className={`w-6 h-6 rounded-full bg-${equipment.status === '异常' ? 'red' : 'yellow'}-100 dark:bg-${equipment.status === '异常' ? 'red' : 'yellow'}-900 flex items-center justify-center`}>
                          <span className="text-sm font-bold text-${equipment.status === '异常' ? 'red' : 'yellow'}-600 dark:text-${equipment.status === '异常' ? 'red' : 'yellow'}-400">
                            {index + 1}
                          </span>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-900 dark:text-white">
                            {equipment.name}
                          </span>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full bg-${equipment.status === '异常' ? 'red' : 'yellow'}-100 text-${equipment.status === '异常' ? 'red' : 'yellow'}-800 dark:bg-${equipment.status === '异常' ? 'red' : 'yellow'}-900 dark:text-${equipment.status === '异常' ? 'red' : 'yellow'}-200`}>
                              {equipment.status}
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {equipment.model}
                            </span>
                          </div>
                        </div>
                      </div>
                      {/* 查看详情图标 */}
                      <div className="text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                ))
              }
            </div>
            {/* 设备数量统计 */}
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="text-sm text-gray-500 dark:text-gray-400">
                共 {equipmentList.filter(equipment => equipment.status === '异常' || equipment.status === '维护中').length} 台设备需要维护
              </div>
            </div>
          </div>

          {/* 最近维修记录 */}
            <div className="card hover:shadow-md transition-all duration-300">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                最近维修记录
              </h3>
              
              {/* 错误提示 */}
              {error && (
                <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-md mb-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                    <span>{error}</span>
                    <button 
                      onClick={() => setError(null)}
                      className="ml-auto hover:text-red-900 dark:hover:text-red-100"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}
              
              {/* 搜索和筛选 */}
              <div className="space-y-3 mb-4">
              {/* 搜索框 */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="搜索维修记录..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white pr-10"
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                {searchKeyword && (
                  <button 
                    onClick={() => setSearchKeyword('')}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
              
              {/* 任务状态筛选 */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">任务状态</label>
                  <select
                    value={taskFilter}
                    onChange={(e) => setTaskFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="all">全部状态</option>
                    <option value="pending">待执行</option>
                    <option value="running">执行中</option>
                    <option value="completed">已完成</option>
                    <option value="error">异常</option>
                  </select>
                </div>
                
                {/* 任务分类筛选 */}
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">任务分类</label>
                  <select
                    value={taskCategory}
                    onChange={(e) => setTaskCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="all">全部分类</option>
                    <option value="正常巡检">正常巡检</option>
                    <option value="维修">维修</option>
                    <option value="故障排查">故障排查</option>
                  </select>
                </div>
              </div>
            </div>
            
            {/* 数据统计分析部分 */}
            <div className="space-y-6">
              {/* 数据可视化图表 */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 任务类型分布饼图 */}
                <div className="card p-4">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-4">任务类型分布</h4>
                  <div className="h-64">
                    <ReactECharts
                      option={{
                        tooltip: {
                          trigger: 'item'
                        },
                        legend: {
                          orient: 'vertical',
                          right: 10,
                          top: 'center',
                          textStyle: {
                            color: '#6b7280'
                          },
                          formatter: (name: string) => {
                            const value = categoryStats[name as '正常巡检' | '维修' | '故障排查'] || 0
                            const total = categoryStats.total || 1
                            const percent = ((value / total) * 100).toFixed(1)
                            return `${name}: ${value} (${percent}%)`
                          }
                        },
                        series: [
                          {
                            name: '任务类型',
                            type: 'pie',
                            radius: ['40%', '70%'],
                            avoidLabelOverlap: false,
                            itemStyle: {
                              borderRadius: 10,
                              borderColor: '#fff',
                              borderWidth: 2
                            },
                            label: {
                              show: false,
                              position: 'center'
                            },
                            emphasis: {
                              label: {
                                show: true,
                                fontSize: 20,
                                fontWeight: 'bold'
                              }
                            },
                            labelLine: {
                              show: false
                            },
                            data: [
                              {
                                value: categoryStats['正常巡检'],
                                name: '正常巡检',
                                itemStyle: {
                                  color: '#3b82f6'
                                }
                              },
                              {
                                value: categoryStats['维修'],
                                name: '维修',
                                itemStyle: {
                                  color: '#10b981'
                                }
                              },
                              {
                                value: categoryStats['故障排查'],
                                name: '故障排查',
                                itemStyle: {
                                  color: '#f59e0b'
                                }
                              }
                            ]
                          }
                        ]
                      }}
                    />
                  </div>
                </div>

                {/* 任务状态分布柱状图 */}
                <div className="card p-4">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-4">任务状态分布</h4>
                  <div className="h-64">
                    <ReactECharts
                      option={{
                        tooltip: {
                          trigger: 'axis',
                          axisPointer: {
                            type: 'shadow'
                          }
                        },
                        grid: {
                          left: '3%',
                          right: '4%',
                          bottom: '3%',
                          containLabel: true
                        },
                        xAxis: {
                          type: 'value',
                          axisLabel: {
                            color: '#6b7280'
                          }
                        },
                        yAxis: {
                          type: 'category',
                          data: ['待执行', '执行中', '已完成', '异常'],
                          axisLabel: {
                            color: '#6b7280'
                          }
                        },
                        series: [
                          {
                            name: '任务数量',
                            type: 'bar',
                            data: [
                              categoryStats['正常巡检_pending'] + categoryStats['维修_pending'] + categoryStats['故障排查_pending'],
                              categoryStats['正常巡检_running'] + categoryStats['维修_running'] + categoryStats['故障排查_running'],
                              categoryStats['正常巡检_completed'] + categoryStats['维修_completed'] + categoryStats['故障排查_completed'],
                              categoryStats['正常巡检_error'] + categoryStats['维修_error'] + categoryStats['故障排查_error']
                            ],
                            itemStyle: {
                              color: function(params: any) {
                                const colorList = ['#f59e0b', '#3b82f6', '#10b981', '#ef4444']
                                return colorList[params.dataIndex]
                              }
                            }
                          }
                        ]
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* 分类统计卡片 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-blue-50 dark:bg-blue-900/30 p-3 rounded-lg">
                  <div className="text-xs text-blue-600 dark:text-blue-400 mb-1">正常巡检</div>
                  <div className="flex items-center justify-between">
                    <div className="text-xl font-bold text-gray-900 dark:text-white">{categoryStats['正常巡检']}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">条记录</div>
                  </div>
                </div>
                <div className="bg-green-50 dark:bg-green-900/30 p-3 rounded-lg">
                  <div className="text-xs text-green-600 dark:text-green-400 mb-1">维修</div>
                  <div className="flex items-center justify-between">
                    <div className="text-xl font-bold text-gray-900 dark:text-white">{categoryStats['维修']}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">条记录</div>
                  </div>
                </div>
                <div className="bg-yellow-50 dark:bg-yellow-900/30 p-3 rounded-lg">
                  <div className="text-xs text-yellow-600 dark:text-yellow-400 mb-1">故障排查</div>
                  <div className="flex items-center justify-between">
                    <div className="text-xl font-bold text-gray-900 dark:text-white">{categoryStats['故障排查']}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">条记录</div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* 任务记录列表 - 竖向滚动 */}
            <div className="max-h-[400px] overflow-y-auto pr-2 space-y-3">
              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="flex flex-col items-center space-y-2">
                    <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                    <span className="text-sm text-gray-500 dark:text-gray-400">加载中...</span>
                  </div>
                </div>
              ) : currentTasks.length > 0 ? (
                currentTasks.map((task) => {
                  const category = getTaskCategory(task)
                  
                  // 根据分类设置不同的样式
                  const categoryStyle = {
                    '正常巡检': {
                      bg: 'bg-blue-100 dark:bg-blue-900/30',
                      text: 'text-blue-800 dark:text-blue-400',
                      border: 'border-blue-200 dark:border-blue-800'
                    },
                    '维修': {
                      bg: 'bg-green-100 dark:bg-green-900/30',
                      text: 'text-green-800 dark:text-green-400',
                      border: 'border-green-200 dark:border-green-800'
                    },
                    '故障排查': {
                      bg: 'bg-yellow-100 dark:bg-yellow-900/30',
                      text: 'text-yellow-800 dark:text-yellow-400',
                      border: 'border-yellow-200 dark:border-yellow-800'
                    }
                  }[category]
                  
                  return (
                    <div 
                      key={task.id} 
                      className={`p-4 border rounded-lg hover:shadow-lg transition-all duration-200 hover:border-blue-500 dark:hover:border-blue-400 ${categoryStyle.bg} ${categoryStyle.border}`}
                    >
                      {/* 任务基本信息 */}
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {task.name}
                        </span>
                        <div className="flex items-center gap-2">
                          {/* 任务分类标签 */}
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${categoryStyle.bg} ${categoryStyle.text} border ${categoryStyle.border}`}>
                            {category}
                          </span>
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full bg-${
                            task.status === 'completed' ? 'green' :
                            task.status === 'running' ? 'blue' :
                            task.status === 'pending' ? 'yellow' :
                            'red'
                          }-100 text-${
                            task.status === 'completed' ? 'green' :
                            task.status === 'running' ? 'blue' :
                            task.status === 'pending' ? 'yellow' :
                            'red'
                          }-800 dark:bg-${
                            task.status === 'completed' ? 'green' :
                            task.status === 'running' ? 'blue' :
                            task.status === 'pending' ? 'yellow' :
                            'red'
                          }-900 dark:text-${
                            task.status === 'completed' ? 'green' :
                            task.status === 'running' ? 'blue' :
                            task.status === 'pending' ? 'yellow' :
                            'red'
                          }-200`}>
                            {task.status === 'pending' ? '待执行' :
                             task.status === 'running' ? '执行中' :
                             task.status === 'completed' ? '已完成' :
                             '异常'}
                          </span>
                        </div>
                      </div>
                      
                      {/* 任务详情 */}
                      <div className="space-y-1 text-xs text-gray-500 dark:text-gray-400">
                        <p className="line-clamp-1">{task.description}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>无人机: {task.droneName}</span>
                          <span>航线: {task.routeName}</span>
                          <span>优先级: {task.priority === 'high' ? '高' : task.priority === 'medium' ? '中' : '低'}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>执行时间: {new Date(task.updatedAt).toLocaleString()}</span>
                          {task.status === 'running' && (
                            <span>进度: {task.progress}%</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="flex items-center justify-center h-32 text-gray-500 dark:text-gray-400">
                  暂无维修记录
                </div>
              )}
            </div>
          
          {/* 分页控件 */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  共 {filteredTasks.length} 条记录，第 {currentPage} / {totalPages} 页
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1 border border-gray-200 dark:border-gray-700 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    上一页
                  </button>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 border border-gray-200 dark:border-gray-700 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    下一页
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default EquipmentStatus