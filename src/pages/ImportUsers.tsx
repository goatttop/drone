import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'

const ImportUsers: React.FC = () => {
  const navigate = useNavigate()
  
  // 状态管理
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [previewData, setPreviewData] = useState<any[]>([])
  const [showPreview, setShowPreview] = useState(false)
  
  // 处理文件选择
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      // 验证文件类型
      if (selectedFile.type !== 'text/csv' && !selectedFile.name.endsWith('.csv')) {
        setError('请选择CSV格式的文件')
        return
      }
      
      // 验证文件大小（限制为5MB）
      if (selectedFile.size > 5 * 1024 * 1024) {
        setError('文件大小不能超过5MB')
        return
      }
      
      setFile(selectedFile)
      setError('')
      setSuccess('')
      setShowPreview(false)
      setPreviewData([])
    }
  }
  
  // 预览CSV文件内容
  const handlePreview = () => {
    if (!file) {
      setError('请先选择文件')
      return
    }
    
    setLoading(true)
    const reader = new FileReader()
    
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string
        const lines = content.split('\n').filter(line => line.trim())
        
        if (lines.length === 0) {
          throw new Error('文件内容为空')
        }
        
        // 解析CSV头
        const headers = lines[0].split(',').map(header => header.trim())
        
        // 验证必要的列
        const requiredHeaders = ['username', 'name', 'role', 'status', 'password']
        const missingHeaders = requiredHeaders.filter(header => !headers.includes(header))
        
        if (missingHeaders.length > 0) {
          throw new Error(`缺少必要的列: ${missingHeaders.join(', ')}`)
        }
        
        // 解析数据行
        const data = lines.slice(1).map((line) => {
          const values = line.split(',').map(value => value.trim())
          const row: any = {}
          headers.forEach((header, i) => {
            row[header] = values[i] || ''
          })
          return row
        })
        
        setPreviewData(data)
        setShowPreview(true)
        setError('')
      } catch (err) {
        setError(`解析文件失败: ${err instanceof Error ? err.message : '未知错误'}`)
      } finally {
        setLoading(false)
      }
    }
    
    reader.onerror = () => {
      setError('读取文件失败')
      setLoading(false)
    }
    
    reader.readAsText(file)
  }
  
  // 处理文件上传
  const handleUpload = () => {
    if (!file) {
      setError('请先选择文件')
      return
    }
    
    setLoading(true)
    setError('')
    setSuccess('')
    
    // 模拟API请求
    setTimeout(() => {
      console.log('批量导入用户:', file.name)
      console.log('导入数据:', previewData)
      
      // 显示成功信息
      setSuccess(`成功导入 ${previewData.length} 个用户！`)
      setFile(null)
      setPreviewData([])
      setShowPreview(false)
      
      setLoading(false)
      
      // 3秒后自动跳转回用户管理页面
      setTimeout(() => {
        navigate('/user-management')
      }, 3000)
    }, 2000)
  }
  
  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">批量导入用户</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            上传CSV文件批量导入用户信息
          </p>
        </div>
        
        {/* 错误信息 */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
            <strong className="font-bold">错误！</strong>
            <span className="block sm:inline"> {error}</span>
          </div>
        )}
        
        {/* 成功信息 */}
        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative" role="alert">
            <strong className="font-bold">成功！</strong>
            <span className="block sm:inline"> {success}</span>
          </div>
        )}
        
        <div className="space-y-4">
          {/* 文件上传区域 */}
          <div className="p-6 border-2 border-dashed border-gray-300 rounded-lg text-center hover:border-indigo-500 transition-colors dark:border-gray-600 dark:hover:border-indigo-500">
            <input
              type="file"
              id="file-upload"
              accept=".csv"
              onChange={handleFileChange}
              className="sr-only"
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              <div className="flex flex-col items-center justify-center space-y-2">
                <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  点击或拖拽文件到此处上传
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500">
                  支持CSV格式文件，大小不超过5MB
                </p>
              </div>
            </label>
            
            {file && (
              <div className="mt-4 flex items-center justify-center space-x-2">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-sm font-medium text-gray-900 dark:text-white">{file.name}</span>
              </div>
            )}
          </div>
          
          {/* 操作按钮 */}
          <div className="flex items-center justify-center space-x-3">
            <button
              type="button"
              onClick={handlePreview}
              disabled={!file || loading}
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '处理中...' : '预览数据'}
            </button>
            <button
              type="button"
              onClick={handleUpload}
              disabled={!file || loading || !showPreview}
              className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '导入中...' : '确认导入'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/user-management')}
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:hover:bg-gray-600"
            >
              取消
            </button>
          </div>
        </div>
        
        {/* 数据预览 */}
        {showPreview && previewData.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">数据预览</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800">
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-500 dark:border-gray-700 dark:text-gray-300">序号</th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-500 dark:border-gray-700 dark:text-gray-300">用户名</th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-500 dark:border-gray-700 dark:text-gray-300">姓名</th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-500 dark:border-gray-700 dark:text-gray-300">角色</th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-500 dark:border-gray-700 dark:text-gray-300">状态</th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-500 dark:border-gray-700 dark:text-gray-300">密码</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.slice(0, 10).map((row, index) => (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="border border-gray-300 px-4 py-2 text-sm text-gray-900 dark:border-gray-700 dark:text-white">{index + 1}</td>
                      <td className="border border-gray-300 px-4 py-2 text-sm text-gray-900 dark:border-gray-700 dark:text-white">{row.username}</td>
                      <td className="border border-gray-300 px-4 py-2 text-sm text-gray-900 dark:border-gray-700 dark:text-white">{row.name}</td>
                      <td className="border border-gray-300 px-4 py-2 text-sm text-gray-900 dark:border-gray-700 dark:text-white">{row.role}</td>
                      <td className="border border-gray-300 px-4 py-2">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${row.status === '启用' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
                          {row.status}
                        </span>
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-sm text-gray-900 dark:border-gray-700 dark:text-white">{row.password ? '******' : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {previewData.length > 10 && (
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                仅显示前10条数据，共 {previewData.length} 条
              </p>
            )}
          </div>
        )}
      </div>
    </Layout>
  )
}

export default ImportUsers
