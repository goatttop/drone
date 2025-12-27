import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { useNavigate, useParams } from 'react-router-dom';
import { equipmentService } from '../services/equipmentService';

interface EquipmentDetailProps {
  // 可以在这里添加props类型定义
}

// 定义设备类型
export interface HistoricalPerformance {
  date: string;
  power: number;
}

export interface Alert {
  id: string;
  type: string;
  message: string;
  level: string;
  time: string;
}

export interface Equipment {
  id: string;
  name: string;
  type: string;
  model: string;
  manufacturer: string;
  commissionDate: string;
  status: string;
  powerOutput: number;
  windSpeed: number;
  rotorSpeed: number;
  temperature: number;
  vibration: number;
  historicalPerformance: HistoricalPerformance[];
  alerts: Alert[];
}

const EquipmentDetail: React.FC<EquipmentDetailProps> = () => {
  const navigate = useNavigate();
  const { name } = useParams<{ name: string }>();
  
  // 配置参数：数据刷新间隔（毫秒）
  const [refreshInterval, setRefreshInterval] = useState<number>(30000); // 默认30秒
  
  // 刷新模式：固定间隔或特定时间点
  const [refreshMode, setRefreshMode] = useState<'interval' | 'specific'>('interval');
  
  // 特定时间点设置
  const [specificHour, setSpecificHour] = useState<number>(12); // 默认12点
  const [specificMinute, setSpecificMinute] = useState<number>(0); // 默认0分
  
  // 下次刷新时间显示
  const [nextRefreshTime, setNextRefreshTime] = useState<string>('');
  
  // 获取设备数据，添加状态管理
  const [equipment, setEquipment] = useState<Equipment>(equipmentService.getEquipmentByName(name || '风机1') || {
    id: '',
    name: '',
    type: '',
    model: '',
    manufacturer: '',
    commissionDate: '',
    status: '',
    powerOutput: 0,
    windSpeed: 0,
    rotorSpeed: 0,
    temperature: 0,
    vibration: 0,
    historicalPerformance: [],
    alerts: []
  });

  // 添加定时器ID状态，用于清理
  const [intervalId, setIntervalId] = useState<ReturnType<typeof setTimeout> | null>(null);
  
  // 计算下次刷新时间
  useEffect(() => {
    const now = new Date();
    let nextRefresh: Date;
    
    if (refreshMode === 'interval') {
      // 固定间隔模式
      const nextRefreshTime = now.getTime() + refreshInterval;
      nextRefresh = new Date(nextRefreshTime);
    } else {
      // 特定时间点模式
      nextRefresh = new Date();
      nextRefresh.setHours(specificHour, specificMinute, 0, 0);
      
      // 如果当前时间已经过了设定时间，则设置为明天的同一时间
      if (nextRefresh < now) {
        nextRefresh.setDate(nextRefresh.getDate() + 1);
      }
    }
    
    // 格式化下次刷新时间显示
    const formattedTime = nextRefresh.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    
    setNextRefreshTime(formattedTime);
  }, [refreshMode, refreshInterval, specificHour, specificMinute]);
  
  // 实现数据实时更新
  useEffect(() => {
    // 订阅设备数据变更
    const unsubscribe = equipmentService.subscribeToEquipment(name || '风机1', (updatedEquipment) => {
      setEquipment(updatedEquipment);
    });
    
    // 基于系统时间的精确刷新逻辑
    const refreshData = () => {
      equipmentService.updateWithMockData(name || '风机1');
    };
    
    let initialTimer: ReturnType<typeof setTimeout>;
    
    if (refreshMode === 'interval') {
      // 固定间隔模式
      // 计算到下一个整时间点的延迟
      const now = Date.now();
      const nextRefreshTime = Math.ceil(now / refreshInterval) * refreshInterval;
      const delay = nextRefreshTime - now;
      
      // 设置初始延迟定时器
      initialTimer = setTimeout(() => {
        refreshData();
        // 之后按固定间隔执行
        const intervalTimer = setInterval(refreshData, refreshInterval);
        
        // 保存定时器ID到组件状态，便于清理
        setIntervalId(intervalTimer);
      }, delay);
    } else {
      // 特定时间点模式
      const now = new Date();
      const targetTime = new Date();
      targetTime.setHours(specificHour, specificMinute, 0, 0);
      
      // 如果当前时间已经过了设定时间，则设置为明天的同一时间
      if (targetTime < now) {
        targetTime.setDate(targetTime.getDate() + 1);
      }
      
      const delay = targetTime.getTime() - now.getTime();
      
      // 设置初始延迟定时器
      initialTimer = setTimeout(() => {
        refreshData();
        // 之后每天同一时间执行
        const intervalTimer = setInterval(() => {
          refreshData();
        }, 24 * 60 * 60 * 1000); // 24小时
        
        // 保存定时器ID到组件状态，便于清理
        setIntervalId(intervalTimer);
      }, delay);
    }
    
    // 清理函数
    return () => {
      unsubscribe();
      clearTimeout(initialTimer);
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [name, refreshInterval, refreshMode, specificHour, specificMinute]);
  
  // 处理返回按钮点击
  const handleBackToDashboard = () => {
    navigate('/dashboard');
  };
  

  
  return (
    <Layout>
      <div className="space-y-6">
        {/* 页面标题和返回按钮 */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            设备详细信息 - {equipment.name}
          </h1>
          <button
            onClick={handleBackToDashboard}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200"
          >
            ← 返回仪表盘
          </button>
        </div>
        
        {/* 设备基本信息 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">基本参数</h2>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">设备类型</p>
                  <p className="font-medium text-gray-900 dark:text-white">{equipment.type}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">型号</p>
                  <p className="font-medium text-gray-900 dark:text-white">{equipment.model}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">制造商</p>
                  <p className="font-medium text-gray-900 dark:text-white">{equipment.manufacturer}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">投运日期</p>
                  <p className="font-medium text-gray-900 dark:text-white">{equipment.commissionDate}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">设备ID</p>
                  <p className="font-medium text-gray-900 dark:text-white">{equipment.id}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">当前状态</p>
                  <p className={`font-medium text-${equipment.status === '正常' ? 'green' : equipment.status === '异常' ? 'red' : 'yellow'}-600 dark:text-${equipment.status === '正常' ? 'green' : equipment.status === '异常' ? 'red' : 'yellow'}-400`}>
                    {equipment.status}
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          {/* 运行状态数据 - 可视化展示 */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">运行状态</h2>
            <div className="space-y-3">
              {/* 状态指示器 */}
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-500 dark:text-gray-400">设备状态</span>
                <div className={`flex items-center space-x-2 px-3 py-1 rounded-full ${equipment.status === '正常' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : equipment.status === '异常' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'}`}>
                  <div className={`w-2 h-2 rounded-full ${equipment.status === '正常' ? 'bg-green-500' : equipment.status === '异常' ? 'bg-red-500' : 'bg-yellow-500'} animate-pulse`}></div>
                  <span className="text-sm font-medium">{equipment.status}</span>
                </div>
              </div>
              
              {/* 输出功率 - 进度条 */}
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500 dark:text-gray-400">输出功率</p>
                  <p className="font-medium text-gray-900 dark:text-white">{equipment.powerOutput} kW / 4500 kW</p>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mt-1">
                  <div 
                    className={`h-3 rounded-full transition-all duration-1000 ease-in-out ${equipment.powerOutput < 1000 ? 'bg-blue-500' : equipment.powerOutput < 3000 ? 'bg-green-500' : 'bg-purple-500'}`}
                    style={{ width: `${(equipment.powerOutput / 4500) * 100}%` }}
                  ></div>
                </div>
              </div>
              
              {/* 风速 - 进度条 */}
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500 dark:text-gray-400">风速</p>
                  <p className="font-medium text-gray-900 dark:text-white">{equipment.windSpeed} m/s</p>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mt-1">
                  <div 
                    className={`h-3 rounded-full transition-all duration-1000 ease-in-out ${equipment.windSpeed < 8 ? 'bg-blue-500' : equipment.windSpeed < 15 ? 'bg-green-500' : 'bg-orange-500'}`}
                    style={{ width: `${(equipment.windSpeed / 25) * 100}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  <span>3 m/s</span>
                  <span>12 m/s</span>
                  <span>25 m/s</span>
                </div>
              </div>
              
              {/* 转子转速 - 进度条 */}
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500 dark:text-gray-400">转子转速</p>
                  <p className="font-medium text-gray-900 dark:text-white">{equipment.rotorSpeed} rpm</p>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mt-1">
                  <div 
                    className={`h-3 rounded-full transition-all duration-1000 ease-in-out ${equipment.rotorSpeed < 13 ? 'bg-blue-500' : equipment.rotorSpeed < 18 ? 'bg-green-500' : 'bg-orange-500'}`}
                    style={{ width: `${(equipment.rotorSpeed / 20) * 100}%` }}
                  ></div>
                </div>
              </div>
              
              {/* 设备温度 - 进度条 */}
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500 dark:text-gray-400">设备温度</p>
                  <p className="font-medium text-gray-900 dark:text-white">{equipment.temperature} °C</p>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mt-1">
                  <div 
                    className={`h-3 rounded-full transition-all duration-1000 ease-in-out ${equipment.temperature < 30 ? 'bg-blue-500' : equipment.temperature < 45 ? 'bg-green-500' : equipment.temperature < 55 ? 'bg-yellow-500' : 'bg-red-500'}`}
                    style={{ width: `${(equipment.temperature / 60) * 100}%` }}
                  ></div>
                </div>
              </div>
              
              {/* 振动幅度 - 进度条 */}
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500 dark:text-gray-400">振动幅度</p>
                  <p className="font-medium text-gray-900 dark:text-white">{equipment.vibration} mm/s</p>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mt-1">
                  <div 
                    className={`h-3 rounded-full transition-all duration-1000 ease-in-out ${equipment.vibration < 0.3 ? 'bg-green-500' : equipment.vibration < 0.6 ? 'bg-yellow-500' : 'bg-red-500'}`}
                    style={{ width: `${(equipment.vibration / 1.5) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* 数据刷新设置 */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">数据设置</h2>
          <div className="space-y-6">
            {/* 刷新模式选择 */}
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">刷新模式</p>
              <div className="flex space-x-4">
                <label className="flex items-center">
                  <input 
                    type="radio" 
                    name="refreshMode" 
                    value="interval" 
                    checked={refreshMode === 'interval'} 
                    onChange={(e) => setRefreshMode(e.target.value as 'interval' | 'specific')}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">固定间隔</span>
                </label>
                <label className="flex items-center">
                  <input 
                    type="radio" 
                    name="refreshMode" 
                    value="specific" 
                    checked={refreshMode === 'specific'}
                    onChange={(e) => setRefreshMode(e.target.value as 'interval' | 'specific')}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">特定时间点</span>
                </label>
              </div>
            </div>
            
            {/* 固定间隔设置 */}
            {refreshMode === 'interval' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm text-gray-500 dark:text-gray-400">数据刷新间隔</p>
                  <select
                    value={refreshInterval}
                    onChange={(e) => setRefreshInterval(parseInt(e.target.value))}
                    className="px-3 py-1.5 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value={15000}>15秒</option>
                    <option value={30000}>30秒</option>
                    <option value={60000}>1分钟</option>
                    <option value={120000}>2分钟</option>
                    <option value={300000}>5分钟</option>
                    <option value={600000}>10分钟</option>
                    <option value={1800000}>30分钟</option>
                    <option value={3600000}>1小时</option>
                  </select>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div 
                    className="h-2 rounded-full bg-blue-500 transition-all duration-500"
                    style={{ width: `${Math.min((refreshInterval / 3600000) * 100, 100)}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
                  <span>15秒</span>
                  <span>30分钟</span>
                  <span>1小时</span>
                </div>
              </div>
            )}
            
            {/* 特定时间点设置 */}
            {refreshMode === 'specific' && (
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">刷新时间点</p>
                <div className="grid grid-cols-2 gap-4">
                  <select
                    value={specificHour}
                    onChange={(e) => setSpecificHour(parseInt(e.target.value))}
                    className="px-3 py-1.5 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {Array.from({ length: 24 }, (_, i) => (
                      <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
                    ))}
                  </select>
                  <select
                    value={specificMinute}
                    onChange={(e) => setSpecificMinute(parseInt(e.target.value))}
                    className="px-3 py-1.5 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {Array.from({ length: 60 }, (_, i) => (
                      <option key={i} value={i}>{String(i).padStart(2, '0')}</option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">数据将在每天的 {String(specificHour).padStart(2, '0')}:{String(specificMinute).padStart(2, '0')} 准时刷新</p>
              </div>
            )}
            
            {/* 刷新状态显示 */}
            <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-md">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">下次刷新时间</p>
                <span className="text-sm font-medium text-gray-900 dark:text-white">{nextRefreshTime}</span>
              </div>
            </div>
          </div>
        </div>
        
        {/* 历史性能指标 - 可视化图表 */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">历史性能指标</h2>
          <div className="overflow-x-auto">
            <div className="min-w-[600px] space-y-4">
              {equipment.historicalPerformance.map((performance, index) => (
                <div key={index} className="flex items-center space-x-4">
                  <div className="w-16 text-sm font-medium text-gray-900 dark:text-white">{performance.date}</div>
                  <div className="flex-1">
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                      <div 
                        className="h-4 rounded-full bg-blue-500 transition-all duration-1000 ease-out"
                        style={{ width: `${(performance.power / 4500) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="w-20 text-right font-medium text-gray-900 dark:text-white">{performance.power} kW</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* 告警信息 */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">告警信息</h2>
          {equipment.alerts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      告警类型
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      告警信息
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      严重程度
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      发生时间
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {equipment.alerts.map((alert) => (
                    <tr key={alert.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-200">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        {alert.type}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {alert.message}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${alert.level === '紧急' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' : alert.level === '严重' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200' : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'}`}>
                          {alert.level}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {alert.time}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-green-500 text-4xl mb-4">✅</div>
              <p className="text-gray-600 dark:text-gray-400">当前设备运行正常，无告警信息</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default EquipmentDetail;