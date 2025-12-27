import React, { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import ReactECharts from 'echarts-for-react'
import Flatpickr from 'react-flatpickr'
import 'flatpickr/dist/themes/material_blue.css'
import { isAdmin } from '../utils/permission'
import { dataCenterService } from '../services/dataCenterService'

// 模拟数据类型
type FilterState = {
  startTime: string
  endTime: string
  windTurbineNumber: string
  droneNumber: string[]
  dataType: string
}

type Report = {
  id: number
  name: string
  generateTime: string
  type: string
  format: string
  generator: string
  status: '已完成' | '生成中'
}

// 图表数据类型
type LineChartDataItem = {
  time: string
  value: number
}

type BarChartDataItem = {
  name: string
  value: number
}

type PieChartDataItem = {
  name: string
  value: number
}

type ChartData = {
  lineChartData: LineChartDataItem[]
  temperatureLineChartData?: LineChartDataItem[]
  vibrationLineChartData?: LineChartDataItem[]
  barChartData: BarChartDataItem[]
  pieChartData: PieChartDataItem[]
}

const DataAnalysis: React.FC = () => {
  // 筛选条件状态
  const [filters, setFilters] = useState<FilterState>({
    startTime: '',
    endTime: '',
    windTurbineNumber: '',
    droneNumber: [],
    dataType: 'all'
  })

  // 加载状态
  const [loading, setLoading] = useState(false)

  // 图表数据
  const [chartData, setChartData] = useState<ChartData>({
    lineChartData: [],
    barChartData: [],
    pieChartData: []
  })

  // 报告列表 - 使用localStorage实现持久化
  const [reports, setReports] = useState<Report[]>(() => {
    const savedReports = localStorage.getItem('inspectionReports')
    if (savedReports) {
      return JSON.parse(savedReports)
    }
    // 默认报告数据
    const defaultReports = [
      { id: 1, name: '风机1巡检报告', generateTime: '2025-01-15 10:30:00', type: '日报', format: 'PDF', generator: '系统', status: '已完成' },
      { id: 2, name: '风机2巡检报告', generateTime: '2025-01-15 11:00:00', type: '日报', format: 'Word', generator: '系统', status: '已完成' },
      { id: 3, name: '风机3巡检报告', generateTime: '2025-01-15 11:30:00', type: '日报', format: 'PDF', generator: '系统', status: '已完成' },
      { id: 4, name: '风机4巡检报告', generateTime: '2025-01-15 12:00:00', type: '日报', format: 'PDF', generator: '系统', status: '已完成' },
      { id: 5, name: '风机5巡检报告', generateTime: '2025-01-15 12:30:00', type: '日报', format: 'Word', generator: '系统', status: '已完成' },
      { id: 6, name: '风机6巡检报告', generateTime: '2025-01-15 13:00:00', type: '日报', format: 'PDF', generator: '系统', status: '已完成' },
      { id: 7, name: '风机7巡检报告', generateTime: '2025-01-15 13:30:00', type: '日报', format: 'Word', generator: '系统', status: '已完成' },
      { id: 8, name: '风机8巡检报告', generateTime: '2025-01-15 14:00:00', type: '日报', format: 'PDF', generator: '系统', status: '已完成' },
      { id: 9, name: '风机9巡检报告', generateTime: '2025-01-15 14:30:00', type: '日报', format: 'Word', generator: '系统', status: '已完成' },
      { id: 10, name: '风机10巡检报告', generateTime: '2025-01-15 15:00:00', type: '日报', format: 'PDF', generator: '系统', status: '已完成' },
      { id: 11, name: '2025-01-15风电场景巡检周报', generateTime: '2025-01-15 16:00:00', type: '周报', format: 'PDF', generator: '系统', status: '已完成' },
      { id: 12, name: '2025-01-15风电场景巡检月报', generateTime: '2025-01-15 17:00:00', type: '月报', format: 'Word', generator: '系统', status: '生成中' }
    ]
    localStorage.setItem('inspectionReports', JSON.stringify(defaultReports))
    return defaultReports
  })

  // 保存报告列表到localStorage
  useEffect(() => {
    localStorage.setItem('inspectionReports', JSON.stringify(reports))
  }, [reports])

  // 报告生成配置
  const [reportConfig, setReportConfig] = useState({
    type: '日报',
    format: 'PDF',
    title: '',
    includeLineChart: true,
    includeBarChart: true,
    includePieChart: true,
    includeDataTable: true
  })

  // 数据导出配置
  const [exportConfig, setExportConfig] = useState({
    content: 'data',
    format: 'png',
    range: 'current'
  })

  // 搜索配置
  const [searchConfig, setSearchConfig] = useState({
    keyword: '',
    results: [] as Report[],
    totalCount: 0,
    currentPage: 1,
    pageSize: 5 // 每页显示5条记录
  })

  // 弹窗状态
  const [showReportModal, setShowReportModal] = useState(false)
  const [showExportModal, setShowExportModal] = useState(false)
  const [showDataDetailModal, setShowDataDetailModal] = useState(false)
  const [showReportViewModal, setShowReportViewModal] = useState(false)
  const [showReportEditModal, setShowReportEditModal] = useState(false)
  const [showReportDeleteModal, setShowReportDeleteModal] = useState(false)

  // 当前报告
  const [currentReport, setCurrentReport] = useState<Report | null>(null)

  // 选中的数据点
  const [selectedDataPoint, setSelectedDataPoint] = useState<any>(null)

  // 从数据中心获取图表数据
  const generateChartData = () => {
    // 从数据中心获取设备状态分布数据
    const deviceStatus = dataCenterService.getDeviceStatusDistribution()
    
    // 从数据中心获取任务完成情况数据
    const taskCompletion = dataCenterService.getTaskCompletionData()
    
    // 使用筛选条件从数据中心获取历史数据
    const filteredHistoryData = dataCenterService.getHistoryDataByFilters(filters)
    
    // 从数据中心获取风机运行趋势数据
    const windTurbineTrend = dataCenterService.getWindTurbineTrendData()
    
    // 生成巡检数据趋势（折线图）- 使用筛选后的数据或最近24个数据点
    let powerLineChartData: LineChartDataItem[] = []
    let temperatureLineChartData: LineChartDataItem[] = []
    let vibrationLineChartData: LineChartDataItem[] = []
    
    // 确定要使用的数据来源
    const sourceData = filteredHistoryData.length > 0 ? filteredHistoryData : windTurbineTrend.slice(-24)
    
    // 如果数据仍然为空，生成一些默认数据
    const finalData = sourceData.length > 0 ? sourceData : []
    
    // 生成不同类型的数据
    if (finalData.length > 0) {
      // 使用实际数据
      powerLineChartData = finalData.map((item) => ({
        time: item.time.split(' ')[1], // 只使用时间部分
        value: item.power
      }))
      
      temperatureLineChartData = finalData.map((item) => ({
        time: item.time.split(' ')[1],
        value: item.temperature
      }))
      
      vibrationLineChartData = finalData.map((item) => ({
        time: item.time.split(' ')[1],
        value: item.vibration
      }))
    } else {
      // 生成默认数据
      for (let i = 0; i < 24; i++) {
        const time = `${i}:00`
        powerLineChartData.push({ time, value: 0 })
        temperatureLineChartData.push({ time, value: 0 })
        vibrationLineChartData.push({ time, value: 0 })
      }
    }

    // 生成设备状态对比（柱状图）
    const barChartData: BarChartDataItem[] = [
      { name: '正常', value: deviceStatus.normal },
      { name: '异常', value: deviceStatus.abnormal },
      { name: '维护中', value: deviceStatus.maintenance }
    ]

    // 生成任务完成情况（饼图）
    const pieChartData: PieChartDataItem[] = [
      { name: '已完成', value: taskCompletion.completed },
      { name: '进行中', value: taskCompletion.running },
      { name: '未开始', value: taskCompletion.pending + taskCompletion.error }
    ]

    // 根据数据类型选择返回的数据
    if (filters.dataType === 'power') {
      return {
        lineChartData: powerLineChartData,
        barChartData,
        pieChartData
      }
    } else if (filters.dataType === 'temperature') {
      return {
        lineChartData: temperatureLineChartData,
        barChartData,
        pieChartData
      }
    } else if (filters.dataType === 'vibration') {
      return {
        lineChartData: vibrationLineChartData,
        barChartData,
        pieChartData
      }
    } else {
      // 全部数据，返回功率数据作为默认展示
      return {
        lineChartData: powerLineChartData,
        temperatureLineChartData,
        vibrationLineChartData,
        barChartData,
        pieChartData
      }
    }
  }

  // 初始化搜索配置
  useEffect(() => {
    setSearchConfig(prev => ({
      ...prev,
      results: reports,
      totalCount: reports.length
    }))
  }, [reports])

  // 处理筛选条件变化
  const handleFilterChange = (key: keyof FilterState, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }))
  }

  // 处理查询
  const handleQuery = () => {
    setLoading(true)
    
    // 使用数据中心获取实时数据
    setTimeout(() => {
      const newChartData = generateChartData()
      setChartData(newChartData)
      setLoading(false)
    }, 500)
  }

  // 订阅数据变化，实时更新图表
  useEffect(() => {
    // 初始化获取数据
    handleQuery()
    
    // 订阅数据中心的数据变化
    const unsubscribe = dataCenterService.subscribe(() => {
      const newChartData = generateChartData()
      setChartData(newChartData)
    })
    
    // 清理函数
    return () => {
      unsubscribe()
    }
  }, [])

  // 处理图表点击
  const handleChartClick = (params: any) => {
    setSelectedDataPoint(params.data)
    setShowDataDetailModal(true)
  }

  // 处理报告生成
  const handleGenerateReport = () => {
    // 生成新报告对象
    const newReport: Report = {
      id: Date.now(), // 使用时间戳作为唯一ID
      name: reportConfig.title || `${reportConfig.type}报告_${new Date().toISOString().slice(0, 10)}`,
      generateTime: new Date().toISOString(),
      type: reportConfig.type,
      format: reportConfig.format,
      generator: '系统',
      status: '已完成'
    }

    // 添加到报告列表
    setReports(prev => [...prev, newReport])
    
    // 显示成功提示
    alert(`报告 "${newReport.name}" 已成功生成并添加到报告列表`)
    
    setShowReportModal(false)
  }



  // 处理数据导出
  const handleExportData = async () => {
    if (exportConfig.content === 'data') {
      await exportDataToExcel()
    } else {
      exportCharts()
    }

    setShowExportModal(false)
  }

  // 导出数据到Excel
  const exportDataToExcel = async () => {
    const XLSX = await import('xlsx')
    const workbook = XLSX.utils.book_new()

    // 收集所有数据
    const allData = [
      ...chartData.lineChartData.map((item: any) => ({ ...item, type: '巡检数据趋势' })),
      ...chartData.barChartData.map((item: any) => ({ ...item, type: '设备状态对比' })),
      ...chartData.pieChartData.map((item: any) => ({ ...item, type: '任务完成情况' }))
    ]

    // 创建数据工作表
    const dataSheet = XLSX.utils.json_to_sheet(allData)
    XLSX.utils.book_append_sheet(workbook, dataSheet, '分析数据')

    // 添加报告列表数据
    const reportsSheet = XLSX.utils.json_to_sheet(reports)
    XLSX.utils.book_append_sheet(workbook, reportsSheet, '巡检报告列表')

    // 保存Excel文件
    XLSX.writeFile(workbook, `数据分析导出_${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  // 导出图表
  const exportCharts = () => {
    // 这里可以使用html2canvas实现图表导出
    // 由于图表是动态生成的，实际项目中需要获取图表DOM元素并转换为图片
    alert('图表导出功能已触发，实际项目中会使用html2canvas将图表转换为图片导出')
  }

  // 处理报告搜索 - 默认使用模糊匹配
  const handleSearch = (keyword: string) => {
    let filteredReports = reports

    if (keyword) {
      // 默认使用模糊匹配
      filteredReports = reports.filter(report => 
        report.name.toLowerCase().includes(keyword.toLowerCase())
      )
    }

    setSearchConfig(prev => ({
      ...prev,
      keyword,
      results: filteredReports,
      totalCount: filteredReports.length,
      currentPage: 1
    }))
  }

  // 清空搜索
  const clearSearch = () => {
    setSearchConfig(prev => ({
      ...prev,
      keyword: '',
      results: reports,
      totalCount: reports.length,
      currentPage: 1
    }))
  }

  // 查看报告
  const viewReport = (report: Report) => {
    setCurrentReport(report)
    setShowReportViewModal(true)
  }

  // 编辑报告
  const editReport = (report: Report) => {
    setCurrentReport(report)
    setShowReportEditModal(true)
  }

  // 下载报告
  const downloadReport = async (report: Report) => {
    try {
      // 根据报告格式选择下载方式
      if (report.format === 'PDF') {
        // 使用jspdf实现PDF下载
        const { jsPDF } = await import('jspdf')
        const doc = new jsPDF()
        
        // 添加报告内容
        doc.setFontSize(18)
        doc.text(report.name, 14, 22)
        
        doc.setFontSize(12)
        doc.text(`报告类型: ${report.type}`, 14, 35)
        doc.text(`生成时间: ${report.generateTime}`, 14, 42)
        doc.text(`生成人: ${report.generator}`, 14, 49)
        doc.text(`状态: ${report.status}`, 14, 56)
        
        doc.setFontSize(14)
        doc.text('报告内容', 14, 70)
        doc.setFontSize(10)
        doc.text('这里是报告的详细内容，包含巡检数据、分析结果和建议。', 14, 80)
        
        // 保存PDF
        doc.save(`${report.name}.pdf`)
        
        // 显示成功提示
        alert(`报告 "${report.name}" 已成功下载为PDF格式`)
      } else {
        // 使用xlsx实现Excel下载
        const XLSX = await import('xlsx')
        const workbook = XLSX.utils.book_new()
        
        // 创建报告信息工作表
        const reportInfo = [
          { 项目: '报告名称', 值: report.name },
          { 项目: '报告类型', 值: report.type },
          { 项目: '生成时间', 值: report.generateTime },
          { 项目: '生成人', 值: report.generator },
          { 项目: '状态', 值: report.status }
        ]
        
        const infoSheet = XLSX.utils.json_to_sheet(reportInfo)
        XLSX.utils.book_append_sheet(workbook, infoSheet, '报告信息')
        
        // 创建示例数据工作表
        const sampleData = [
          { 时间: '09:00', 数据值: 65, 状态: '正常' },
          { 时间: '10:00', 数据值: 72, 状态: '正常' },
          { 时间: '11:00', 数据值: 85, 状态: '警告' },
          { 时间: '12:00', 数据值: 68, 状态: '正常' },
          { 时间: '13:00', 数据值: 75, 状态: '正常' }
        ]
        
        const dataSheet = XLSX.utils.json_to_sheet(sampleData)
        XLSX.utils.book_append_sheet(workbook, dataSheet, '巡检数据')
        
        // 保存Excel文件
        XLSX.writeFile(workbook, `${report.name}.xlsx`)
        
        // 显示成功提示
        alert(`报告 "${report.name}" 已成功下载为Excel格式`)
      }
    } catch (error) {
      console.error('报告下载失败:', error)
      // 显示错误提示
      alert(`报告下载失败，请稍后重试。错误信息: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  // 删除报告
  const deleteReport = (report: Report) => {
    setCurrentReport(report)
    setShowReportDeleteModal(true)
  }

  // 确认删除报告
  const confirmDeleteReport = () => {
    // 检查用户是否为管理员
    if (!isAdmin()) {
      alert('权限不足，只有管理员才能删除报告')
      setShowReportDeleteModal(false)
      return
    }
    // 这里实现报告删除逻辑
    alert(`报告 "${currentReport?.name}" 已删除`)
    setShowReportDeleteModal(false)
    // 重新加载报告列表
    // 实际项目中会调用API删除报告并刷新列表
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* 页面标题和操作按钮 */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            数据分析与报告生成
          </h2>
          <div className="flex space-x-3">
            <button className="btn btn-primary" onClick={() => setShowReportModal(true)}>
              生成报告
            </button>
            <button className="btn btn-secondary" onClick={() => setShowExportModal(true)}>
              导出数据
            </button>
          </div>
        </div>

        {/* 筛选条件区域 */}
        <div className="card p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 mb-4">
            {/* 时间范围筛选 */}
            <div className="space-y-2 lg:col-span-4">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">时间范围</label>
              <div className="flex space-x-2">
                <Flatpickr
                  value={filters.startTime}
                  onChange={(date) => handleFilterChange('startTime', date ? date[0].toISOString() : '')}
                  options={{
                    enableTime: false,
                    dateFormat: 'Y-m-d'
                  }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white placeholder:text-gray-400"
                />
                <Flatpickr
                  value={filters.endTime}
                  onChange={(date) => handleFilterChange('endTime', date ? date[0].toISOString() : '')}
                  options={{
                    enableTime: false,
                    dateFormat: 'Y-m-d'
                  }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white placeholder:text-gray-400"
                />
              </div>
            </div>

            {/* 风机编号筛选 */}
            <div className="space-y-2 lg:col-span-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">风机编号</label>
              <input
                type="text"
                placeholder="搜索风机编号"
                value={filters.windTurbineNumber}
                onChange={(e) => handleFilterChange('windTurbineNumber', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>

            {/* 无人机编号筛选 */}
            <div className="space-y-2 lg:col-span-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">无人机编号</label>
              <input
                type="text"
                placeholder="模糊搜索无人机编号"
                onChange={(e) => handleFilterChange('droneNumber', [e.target.value])}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>

            {/* 数据类型筛选 */}
            <div className="space-y-2 lg:col-span-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">数据类型</label>
              <select
                value={filters.dataType}
                onChange={(e) => handleFilterChange('dataType', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="all">全部数据</option>
                <option value="temperature">温度数据</option>
                <option value="vibration">振动数据</option>
                <option value="power">功率数据</option>
              </select>
            </div>

            {/* 查询按钮 */}
            <div className="flex items-end lg:col-span-2">
              <button 
                className="btn btn-primary w-full" 
                onClick={handleQuery}
                disabled={loading}
              >
                {loading ? '查询中...' : '查询'}
              </button>
            </div>
          </div>
        </div>

        {/* 数据分析结果展示区域 */}
        <div className="card p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-4">数据分析结果</h3>
          
          {/* 三个图表集成在一个模块中 */}
          <div className="space-y-6">
            {/* 功率数据图表 */}
            {(filters.dataType === 'power' || filters.dataType === 'all') && (
              <div>
                <h4 className="text-md font-medium text-gray-700 dark:text-gray-300 mb-3 text-blue-600">功率巡检数据随时间变化趋势</h4>
                <div className="h-80 bg-gray-50 dark:bg-gray-700 rounded-lg p-4 shadow-sm border-l-4 border-blue-500">
                  {chartData.lineChartData.length > 0 ? (
                    <ReactECharts
                      option={{
                        tooltip: {
                          trigger: 'axis',
                          formatter: '{b}: {c} kW'
                        },
                        xAxis: {
                          type: 'category',
                          data: chartData.lineChartData.map(item => item.time),
                          name: '时间',
                          nameLocation: 'middle',
                          nameGap: 30,
                          axisLabel: {
                            interval: Math.floor(chartData.lineChartData.length / 8),
                            rotate: 30
                          }
                        },
                        yAxis: {
                          type: 'value',
                          name: '功率 (kW)',
                          nameLocation: 'middle',
                          nameGap: 50,
                          axisLabel: {
                            formatter: '{value} kW'
                          }
                        },
                        series: [
                          {
                            name: '功率数据',
                            data: chartData.lineChartData.map(item => item.value),
                            type: 'line',
                            smooth: true,
                            itemStyle: {
                              color: '#3b82f6'
                            },
                            lineStyle: {
                              width: 2
                            },
                            symbol: 'circle',
                            symbolSize: 6
                          }
                        ]
                      }}
                      onEvents={{
                        click: handleChartClick
                      }}
                      style={{ height: '100%', width: '100%' }}
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
                      点击查询按钮生成功率数据趋势图
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {/* 温度数据图表 */}
            {(filters.dataType === 'temperature' || filters.dataType === 'all') && (
              <div>
                <h4 className="text-md font-medium text-gray-700 dark:text-gray-300 mb-3 text-red-600">温度巡检数据随时间变化趋势</h4>
                <div className="h-80 bg-gray-50 dark:bg-gray-700 rounded-lg p-4 shadow-sm border-l-4 border-red-500">
                  {Array.isArray(chartData.temperatureLineChartData) && chartData.temperatureLineChartData.length > 0 ? (
                    <ReactECharts
                      option={{
                        tooltip: {
                          trigger: 'axis',
                          formatter: '{b}: {c} °C'
                        },
                        xAxis: {
                          type: 'category',
                          data: chartData.temperatureLineChartData?.map(item => item.time),
                          name: '时间',
                          nameLocation: 'middle',
                          nameGap: 30,
                          axisLabel: {
                            interval: Math.floor((chartData.temperatureLineChartData?.length || 0) / 8),
                            rotate: 30
                          }
                        },
                        yAxis: {
                          type: 'value',
                          name: '温度 (°C)',
                          nameLocation: 'middle',
                          nameGap: 50,
                          axisLabel: {
                            formatter: '{value} °C'
                          }
                        },
                        series: [
                          {
                            name: '温度数据',
                            data: chartData.temperatureLineChartData?.map(item => item.value) || [],
                            type: 'line',
                            smooth: true,
                            itemStyle: {
                              color: '#ef4444'
                            },
                            lineStyle: {
                              width: 2
                            },
                            symbol: 'circle',
                            symbolSize: 6
                          }
                        ]
                      }}
                      onEvents={{
                        click: handleChartClick
                      }}
                      style={{ height: '100%', width: '100%' }}
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
                      点击查询按钮生成温度数据趋势图
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {/* 振动数据图表 */}
            {(filters.dataType === 'vibration' || filters.dataType === 'all') && (
              <div>
                <h4 className="text-md font-medium text-gray-700 dark:text-gray-300 mb-3 text-green-600">振动巡检数据随时间变化趋势</h4>
                <div className="h-80 bg-gray-50 dark:bg-gray-700 rounded-lg p-4 shadow-sm border-l-4 border-green-500">
                  {Array.isArray(chartData.vibrationLineChartData) && chartData.vibrationLineChartData.length > 0 ? (
                    <ReactECharts
                      option={{
                        tooltip: {
                          trigger: 'axis',
                          formatter: '{b}: {c} mm/s'
                        },
                        xAxis: {
                          type: 'category',
                          data: chartData.vibrationLineChartData?.map(item => item.time),
                          name: '时间',
                          nameLocation: 'middle',
                          nameGap: 30,
                          axisLabel: {
                            interval: Math.floor((chartData.vibrationLineChartData?.length || 0) / 8),
                            rotate: 30
                          }
                        },
                        yAxis: {
                          type: 'value',
                          name: '振动 (mm/s)',
                          nameLocation: 'middle',
                          nameGap: 50,
                          axisLabel: {
                            formatter: '{value} mm/s'
                          }
                        },
                        series: [
                          {
                            name: '振动数据',
                            data: chartData.vibrationLineChartData?.map(item => item.value) || [],
                            type: 'line',
                            smooth: true,
                            itemStyle: {
                              color: '#10b981'
                            },
                            lineStyle: {
                              width: 2
                            },
                            symbol: 'circle',
                            symbolSize: 6
                          }
                        ]
                      }}
                      onEvents={{
                        click: handleChartClick
                      }}
                      style={{ height: '100%', width: '100%' }}
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
                      点击查询按钮生成振动数据趋势图
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 辅助信息：设备状态和任务完成情况 */}
            {(filters.dataType === 'all') && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 柱状图 - 不同设备状态分布对比 */}
                <div>
                  <h4 className="text-md font-medium text-gray-700 dark:text-gray-300 mb-3">不同设备状态分布对比</h4>
                  <div className="h-60 bg-gray-50 dark:bg-gray-700 rounded-lg p-4 shadow-sm border-l-4 border-purple-500">
                    {chartData.barChartData.length > 0 ? (
                      <ReactECharts
                        option={{
                          tooltip: {
                            trigger: 'axis',
                            formatter: '{b}: {c}'
                          },
                          xAxis: {
                            type: 'category',
                            data: chartData.barChartData.map(item => item.name)
                          },
                          yAxis: {
                            type: 'value'
                          },
                          series: [{
                            data: chartData.barChartData.map(item => item.value),
                            type: 'bar',
                            itemStyle: {
                              color: '#a855f7'
                            }
                          }]
                        }}
                        onEvents={{
                          click: handleChartClick
                        }}
                        style={{ height: '100%', width: '100%' }}
                      />
                    ) : (
                      <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
                        点击查询按钮生成设备状态对比图
                      </div>
                    )}
                  </div>
                </div>

                {/* 饼图 - 无人机任务完成情况 */}
                <div>
                  <h4 className="text-md font-medium text-gray-700 dark:text-gray-300 mb-3">无人机任务完成情况占比</h4>
                  <div className="h-60 bg-gray-50 dark:bg-gray-700 rounded-lg p-4 shadow-sm border-l-4 border-orange-500">
                    {chartData.pieChartData.length > 0 ? (
                      <ReactECharts
                        option={{
                          tooltip: {
                            trigger: 'item',
                            formatter: '{b}: {c} ({d}%)'
                          },
                          legend: {
                            orient: 'vertical',
                            right: 10,
                            top: 'center',
                            textStyle: {
                              fontSize: 12
                            }
                          },
                          series: [{
                            name: '任务完成情况',
                            type: 'pie',
                            radius: '60%',
                            center: ['40%', '50%'],
                            data: chartData.pieChartData,
                            emphasis: {
                              itemStyle: {
                                shadowBlur: 10,
                                shadowOffsetX: 0,
                                shadowColor: 'rgba(0, 0, 0, 0.5)'
                              }
                            },
                            itemStyle: {
                              color: (params: any) => {
                                const colors = ['#f97316', '#10b981', '#3b82f6'];
                                return colors[params.dataIndex];
                              }
                            }
                          }]
                        }}
                        onEvents={{
                          click: handleChartClick
                        }}
                        style={{ height: '100%', width: '100%' }}
                      />
                    ) : (
                      <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
                        点击查询按钮生成任务完成情况饼图
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 巡检报告列表 */}
        <div className="card p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md">
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">巡检报告列表</h3>
                {searchConfig.keyword && (
                  <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    找到 {searchConfig.totalCount} 条结果
                  </div>
                )}
              </div>
              
              {/* 搜索功能区域 */}
              <div className="relative max-w-md w-full">
                <input
                  type="text"
                  placeholder="搜索报告名称..."
                  value={searchConfig.keyword}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white pl-10"
                />
                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                {searchConfig.keyword && (
                  <button 
                    onClick={clearSearch}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          
          <div className="max-h-[400px] overflow-y-auto overflow-x-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-white dark:bg-gray-800">
                <tr className="border-b border-gray-300 dark:border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                    报告名称 <span className="ml-1">▼</span>
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                    生成时间 <span className="ml-1">▼</span>
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                    报告类型
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                    格式
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                    生成人
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                    状态
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {/* 计算当前页显示的数据 */}
                {(() => {
                  const displayData = searchConfig.keyword ? searchConfig.results : reports;
                  const startIndex = (searchConfig.currentPage - 1) * searchConfig.pageSize;
                  const endIndex = startIndex + searchConfig.pageSize;
                  const currentPageData = displayData.slice(startIndex, endIndex);
                  
                  return currentPageData.map((report) => (
                    <tr key={report.id} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="py-3 px-4 text-sm font-medium text-gray-900 dark:text-white cursor-pointer hover:text-blue-600 dark:hover:text-blue-400">
                        <span onClick={() => viewReport(report)}>{report.name}</span>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                        {report.generateTime}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                        {report.type}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                        {report.format}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                        {report.generator}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${report.status === '已完成' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'}`}>
                          {report.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex space-x-2">
                          <button 
                            className="btn btn-primary btn-sm px-3 py-1 text-xs"
                            onClick={() => viewReport(report)}
                          >
                            查看
                          </button>
                          <button 
                            className="btn btn-secondary btn-sm px-3 py-1 text-xs"
                            onClick={() => downloadReport(report)}
                          >
                            下载
                          </button>
                          <button 
                            className="btn bg-blue-500 hover:bg-blue-600 text-white btn-sm px-3 py-1 text-xs"
                            onClick={() => editReport(report)}
                          >
                            编辑
                          </button>
                          {isAdmin() && (
                            <button 
                              className="btn btn-danger btn-sm px-3 py-1 text-xs"
                              onClick={() => deleteReport(report)}
                            >
                              删除
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
          
          {/* 分页控件 */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mt-4">
            <div className="text-sm text-gray-700 dark:text-gray-300">
              共 {(searchConfig.keyword ? searchConfig.results.length : reports.length)} 条记录，当前第 {searchConfig.currentPage} 页，共 {Math.ceil((searchConfig.keyword ? searchConfig.results.length : reports.length) / searchConfig.pageSize)} 页
            </div>
            <div className="flex space-x-2">
              <button 
                className="btn btn-secondary btn-sm px-3 py-1 text-xs" 
                onClick={() => setSearchConfig(prev => ({ ...prev, currentPage: prev.currentPage - 1 }))}
                disabled={searchConfig.currentPage === 1}
              >
                上一页
              </button>
              <button className="btn btn-primary btn-sm px-3 py-1 text-xs">
                {searchConfig.currentPage}
              </button>
              <button 
                className="btn btn-secondary btn-sm px-3 py-1 text-xs" 
                onClick={() => setSearchConfig(prev => ({ ...prev, currentPage: prev.currentPage + 1 }))}
                disabled={searchConfig.currentPage === Math.ceil((searchConfig.keyword ? searchConfig.results.length : reports.length) / searchConfig.pageSize)}
              >
                下一页
              </button>
            </div>
          </div>
          </div>
        </div>

        {/* 报告生成弹窗 - 居中显示 */}
        {showReportModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">生成报告</h3>
                <button onClick={() => setShowReportModal(false)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="space-y-4">
                {/* 报告类型选择 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">报告类型</label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input 
                        type="radio" 
                        name="reportType" 
                        value="日报" 
                        className="mr-2" 
                        checked={reportConfig.type === '日报'}
                        onChange={(e) => setReportConfig(prev => ({ ...prev, type: e.target.value }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">日报</span>
                    </label>
                    <label className="flex items-center">
                      <input 
                        type="radio" 
                        name="reportType" 
                        value="周报" 
                        className="mr-2" 
                        checked={reportConfig.type === '周报'}
                        onChange={(e) => setReportConfig(prev => ({ ...prev, type: e.target.value }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">周报</span>
                    </label>
                    <label className="flex items-center">
                      <input 
                        type="radio" 
                        name="reportType" 
                        value="月报" 
                        className="mr-2" 
                        checked={reportConfig.type === '月报'}
                        onChange={(e) => setReportConfig(prev => ({ ...prev, type: e.target.value }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">月报</span>
                    </label>
                  </div>
                </div>
                
                {/* 报告格式选择 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">报告格式</label>
                  <div className="flex space-x-4">
                    <label className="flex items-center">
                      <input 
                        type="radio" 
                        name="reportFormat" 
                        value="Word" 
                        className="mr-2" 
                        checked={reportConfig.format === 'Word'}
                        onChange={(e) => setReportConfig(prev => ({ ...prev, format: e.target.value }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">Word</span>
                    </label>
                    <label className="flex items-center">
                      <input 
                        type="radio" 
                        name="reportFormat" 
                        value="PDF" 
                        className="mr-2" 
                        checked={reportConfig.format === 'PDF'}
                        onChange={(e) => setReportConfig(prev => ({ ...prev, format: e.target.value }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">PDF</span>
                    </label>
                  </div>
                </div>
                
                {/* 报告标题 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">报告标题</label>
                  <input
                    type="text"
                    placeholder="请输入报告标题"
                    value={reportConfig.title}
                    onChange={(e) => setReportConfig(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                
                {/* 报告内容选项 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">报告内容</label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input 
                        type="checkbox" 
                        className="mr-2" 
                        checked={reportConfig.includeLineChart}
                        onChange={(e) => setReportConfig(prev => ({ ...prev, includeLineChart: e.target.checked }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">包含折线图</span>
                    </label>
                    <label className="flex items-center">
                      <input 
                        type="checkbox" 
                        className="mr-2" 
                        checked={reportConfig.includeBarChart}
                        onChange={(e) => setReportConfig(prev => ({ ...prev, includeBarChart: e.target.checked }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">包含柱状图</span>
                    </label>
                    <label className="flex items-center">
                      <input 
                        type="checkbox" 
                        className="mr-2" 
                        checked={reportConfig.includePieChart}
                        onChange={(e) => setReportConfig(prev => ({ ...prev, includePieChart: e.target.checked }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">包含饼图</span>
                    </label>
                    <label className="flex items-center">
                      <input 
                        type="checkbox" 
                        className="mr-2" 
                        checked={reportConfig.includeDataTable}
                        onChange={(e) => setReportConfig(prev => ({ ...prev, includeDataTable: e.target.checked }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">包含数据表格</span>
                    </label>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button onClick={() => setShowReportModal(false)} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">
                  取消
                </button>
                <button 
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium"
                  onClick={() => handleGenerateReport()}
                >
                  生成报告
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* 数据导出弹窗 - 居中显示 */}
        {showExportModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">导出数据</h3>
                <button onClick={() => setShowExportModal(false)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="space-y-4">
                {/* 导出内容选择 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">导出内容</label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input 
                        type="radio" 
                        name="exportContent" 
                        value="data" 
                        className="mr-2" 
                        checked={exportConfig.content === 'data'}
                        onChange={(e) => setExportConfig(prev => ({ ...prev, content: e.target.value }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">当前分析数据 (Excel)</span>
                    </label>
                    <label className="flex items-center">
                      <input 
                        type="radio" 
                        name="exportContent" 
                        value="charts" 
                        className="mr-2" 
                        checked={exportConfig.content === 'charts'}
                        onChange={(e) => setExportConfig(prev => ({ ...prev, content: e.target.value }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">全部图表 (图片)</span>
                    </label>
                    <label className="flex items-center">
                      <input 
                        type="radio" 
                        name="exportContent" 
                        value="singleChart" 
                        className="mr-2" 
                        checked={exportConfig.content === 'singleChart'}
                        onChange={(e) => setExportConfig(prev => ({ ...prev, content: e.target.value }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">单个图表 (图片)</span>
                    </label>
                  </div>
                </div>
                
                {/* 图片格式选择 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">图片格式</label>
                  <select 
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    value={exportConfig.format}
                    onChange={(e) => setExportConfig(prev => ({ ...prev, format: e.target.value }))}
                  >
                    <option value="png">PNG</option>
                    <option value="jpg">JPG</option>
                  </select>
                </div>
                
                {/* 导出范围选择 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">导出范围</label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input 
                        type="radio" 
                        name="exportRange" 
                        value="current" 
                        className="mr-2" 
                        checked={exportConfig.range === 'current'}
                        onChange={(e) => setExportConfig(prev => ({ ...prev, range: e.target.value }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">当前筛选数据</span>
                    </label>
                    <label className="flex items-center">
                      <input 
                        type="radio" 
                        name="exportRange" 
                        value="all" 
                        className="mr-2" 
                        checked={exportConfig.range === 'all'}
                        onChange={(e) => setExportConfig(prev => ({ ...prev, range: e.target.value }))}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">全部数据</span>
                    </label>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button onClick={() => setShowExportModal(false)} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">
                  取消
                </button>
                <button 
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium"
                  onClick={() => handleExportData()}
                >
                  导出
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* 数据详情弹窗 - 居中显示 */}
        {showDataDetailModal && selectedDataPoint && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">数据详情</h3>
                <button onClick={() => setShowDataDetailModal(false)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-md">
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">原始数据记录</h4>
                  <pre className="text-sm text-gray-900 dark:text-white overflow-auto max-h-40">
                    {JSON.stringify(selectedDataPoint, null, 2)}
                  </pre>
                </div>
              </div>
              
              <div className="flex justify-end mt-6">
                <button onClick={() => setShowDataDetailModal(false)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium">
                  关闭
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* 报告查看弹窗 - 居中显示 */}
        {showReportViewModal && currentReport && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-3xl p-6 overflow-y-auto max-h-[90vh] shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">查看报告</h3>
                <button onClick={() => setShowReportViewModal(false)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-md">
                  <h4 className="text-md font-medium text-gray-700 dark:text-gray-300 mb-2">报告基本信息</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-500 dark:text-gray-400">报告名称</label>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{currentReport.name}</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 dark:text-gray-400">生成时间</label>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{currentReport.generateTime}</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 dark:text-gray-400">报告类型</label>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{currentReport.type}</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 dark:text-gray-400">格式</label>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{currentReport.format}</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 dark:text-gray-400">生成人</label>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{currentReport.generator}</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 dark:text-gray-400">状态</label>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{currentReport.status}</p>
                    </div>
                  </div>
                </div>
                
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-md">
                  <h4 className="text-md font-medium text-gray-700 dark:text-gray-300 mb-2">报告内容</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    这里显示报告的详细内容，包括图表、数据表格和分析结果。
                    实际项目中，这里会根据报告类型和配置显示完整的报告内容。
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end mt-6">
                <button onClick={() => setShowReportViewModal(false)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium">
                  关闭
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* 报告编辑弹窗 - 居中显示 */}
        {showReportEditModal && currentReport && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">编辑报告</h3>
                <button onClick={() => setShowReportEditModal(false)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">报告名称</label>
                  <input
                    type="text"
                    placeholder="请输入报告名称"
                    value={currentReport.name}
                    onChange={(e) => setCurrentReport(prev => prev ? { ...prev, name: e.target.value } : null)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">报告类型</label>
                  <select
                    value={currentReport.type}
                    onChange={(e) => setCurrentReport(prev => prev ? { ...prev, type: e.target.value } : null)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="日报">日报</option>
                    <option value="周报">周报</option>
                    <option value="月报">月报</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">报告格式</label>
                  <select
                    value={currentReport.format}
                    onChange={(e) => setCurrentReport(prev => prev ? { ...prev, format: e.target.value } : null)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="PDF">PDF</option>
                    <option value="Word">Word</option>
                  </select>
                </div>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button onClick={() => setShowReportEditModal(false)} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">
                  取消
                </button>
                <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium">
                  保存修改
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* 报告删除弹窗 - 居中显示 */}
        {showReportDeleteModal && currentReport && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">删除报告</h3>
                <button onClick={() => setShowReportDeleteModal(false)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  确定要删除报告 "{currentReport.name}" 吗？此操作不可恢复。
                </p>
                
                <div className="p-4 bg-yellow-50 dark:bg-yellow-900/30 rounded-md">
                  <p className="text-sm text-yellow-800 dark:text-yellow-200">
                    注意：只有管理员可以删除报告。
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button onClick={() => setShowReportDeleteModal(false)} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">
                  取消
                </button>
                <button onClick={confirmDeleteReport} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md text-sm font-medium">
                  确认删除
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}

export default DataAnalysis