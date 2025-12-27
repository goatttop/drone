import React, { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, GeoJSON } from 'react-leaflet'
import { useNavigate } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { taskService } from '../services/taskService'
import { equipmentService } from '../services/equipmentService'

const Dashboard: React.FC = () => {
  const navigate = useNavigate()
  
  // 任务统计数据
  const [stats, setStats] = useState([
    { title: '待执行任务', value: 0, color: 'blue', status: 'pending' },
    { title: '正在执行任务', value: 0, color: 'green', status: 'running' },
    { title: '已完成任务', value: 0, color: 'purple', status: 'completed' },
    { title: '异常任务', value: 0, color: 'red', status: 'error' },
  ])

  // 使用taskService获取实时任务统计数据
  useEffect(() => {
    // 更新统计数据的函数
    const updateStats = () => {
      const taskStats = taskService.getTaskStats()
      setStats([
        { title: '待执行任务', value: taskStats.pending, color: 'blue', status: 'pending' },
        { title: '正在执行任务', value: taskStats.running, color: 'green', status: 'running' },
        { title: '已完成任务', value: taskStats.completed, color: 'purple', status: 'completed' },
        { title: '异常任务', value: taskStats.error, color: 'red', status: 'error' },
      ])
    }

    // 初始更新
    updateStats()

    // 订阅任务数据变化
    const unsubscribe = taskService.subscribe(updateStats)

    // 清理函数
    return () => unsubscribe()
  }, [])
  
  // 处理统计卡片点击
  const handleStatCardClick = (status: string) => {
    navigate(`/task-records/${status}`)
  }

  // 设备状态数据 - 从equipmentService获取
  const [deviceStatus, setDeviceStatus] = useState([
    { name: '风机1', status: '正常', color: 'green' },
    { name: '风机2', status: '正常', color: 'green' },
    { name: '风机3', status: '异常', color: 'red' },
    { name: '风机4', status: '维护中', color: 'yellow' },
    { name: '风机5', status: '正常', color: 'green' },
    { name: '风机6', status: '正常', color: 'green' },
    { name: '风机7', status: '正常', color: 'green' },
    { name: '风机8', status: '正常', color: 'green' },
    { name: '风机9', status: '正常', color: 'green' },
    { name: '风机10', status: '正常', color: 'green' },
  ])

  const droneStatus = [
    { name: '无人机1', status: '执行任务中', battery: 75 },
    { name: '无人机2', status: '待命', battery: 90 },
    { name: '无人机3', status: '充电中', battery: 25 },
    { name: '无人机4', status: '执行任务中', battery: 60 },
  ]

  // 计算所有风机坐标的中心点
  const calculateCenter = () => {
    const latitudes = windTurbines.map(t => t.position[0])
    const longitudes = windTurbines.map(t => t.position[1])
    const centerLat = (Math.max(...latitudes) + Math.min(...latitudes)) / 2
    const centerLng = (Math.max(...longitudes) + Math.min(...longitudes)) / 2
    return [centerLat, centerLng] as [number, number]
  }
  
  // 风机位置数据（重新校准，与箱式变压器等设施保持安全距离）
  const windTurbines = [
    { id: 1, name: '风机1', position: [40.812, 116.209] as [number, number], status: '正常', power: 2500 },
    { id: 2, name: '风机2', position: [40.807, 116.213] as [number, number], status: '正常', power: 2450 },
    { id: 3, name: '风机3', position: [40.797, 116.218] as [number, number], status: '异常', power: 0 },
    { id: 4, name: '风机4', position: [40.792, 116.209] as [number, number], status: '维护中', power: 0 },
    { id: 5, name: '风机5', position: [40.802, 116.203] as [number, number], status: '正常', power: 2600 },
    { id: 6, name: '风机6', position: [40.817, 116.206] as [number, number], status: '正常', power: 2550 },
    { id: 7, name: '风机7', position: [40.804, 116.223] as [number, number], status: '正常', power: 2480 },
    { id: 8, name: '风机8', position: [40.800, 116.200] as [number, number], status: '正常', power: 2520 },
    { id: 9, name: '风机9', position: [40.814, 116.216] as [number, number], status: '正常', power: 2490 },
    { id: 10, name: '风机10', position: [40.809, 116.206] as [number, number], status: '正常', power: 2510 },
  ]
  
  // 地图初始位置状态
  const [mapCenter, setMapCenter] = useState<[number, number]>(calculateCenter())
  
  // 地图初始化状态
  const [mapInitialized, setMapInitialized] = useState(false)
  
  // 自动定位到用户当前地理位置
  const locateUser = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          setMapCenter([latitude, longitude])
        },
        (error) => {
          console.error('获取地理位置失败:', error)
          // 如果获取失败，继续使用默认位置
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      )
    } else {
      console.error('浏览器不支持地理定位')
    }
  }
  
  // 地图加载完成后自动定位
  useEffect(() => {
    if (mapInitialized) {
      locateUser()
    }
  }, [mapInitialized])

  // 从equipmentService获取设备状态数据并启动定期同步
  useEffect(() => {
    // 获取设备数据并更新状态
    const updateDeviceStatus = () => {
      const equipmentList = equipmentService.getAllEquipment()
      const updatedDeviceStatus = equipmentList.map(equipment => ({
        name: equipment.name,
        status: equipment.status,
        color: equipment.status === '正常' ? 'green' : equipment.status === '异常' ? 'red' : 'yellow'
      }))
      setDeviceStatus(updatedDeviceStatus)
    }

    // 初始化获取设备数据
    updateDeviceStatus()

    // 订阅设备统计数据变化
    const unsubscribe = equipmentService.subscribeToStats(() => {
      updateDeviceStatus()
    })

    // 启动定期同步，每60秒同步一次
    const stopSync = equipmentService.startPeriodicSync()

    // 清理函数
    return () => {
      unsubscribe()
      stopSync()
    }
  }, [])
  
  // 无人机位置数据（充电中的无人机位于停机坪合理范围内，与droneStatus数组保持一致）
  const drones = [
    { id: 1, name: '无人机1', position: [40.808, 116.212] as [number, number], status: '执行任务中' }, // 风机2附近
    { id: 2, name: '无人机2', position: [40.8005, 116.2055] as [number, number], status: '待命' }, // 停机坪附近
    { id: 3, name: '无人机3', position: [40.80, 116.205] as [number, number], status: '充电中' }, // 停机坪位置：[116.205, 40.80]（GeoJSON坐标：[经度, 纬度]）
    { id: 4, name: '无人机4', position: [40.8025, 116.2035] as [number, number], status: '执行任务中' }, // 风机5附近，与droneStatus数组保持一致
  ]

  // GeoJSON数据状态
  const [geoJSONData, setGeoJSONData] = useState<any>(null)
  
  // 加载GeoJSON数据
  useEffect(() => {
    const loadGeoJSON = async () => {
      try {
        // 使用fetch API加载GeoJSON文件
        const response = await fetch('/windfarm.geojson')
        if (response.ok) {
          const data = await response.json()
          setGeoJSONData(data)
        } else {
          console.error('Failed to load GeoJSON:', response.statusText)
        }
      } catch (error) {
        console.error('Error loading GeoJSON:', error)
      }
    }
    
    loadGeoJSON()
  }, [])

  // 自定义标记组件
  const CustomMarker = ({ position, status, type = 'turbine', children }: { position: [number, number], status: string, type?: 'turbine' | 'drone', children: React.ReactNode }) => {
    // 根据状态设置标记颜色
    const getMarkerColor = () => {
      switch (status) {
        case '正常':
        case '执行任务中':
          return 'green'
        case '异常':
          return 'red'
        case '维护中':
        case '充电中':
          return 'yellow'
        case '待命':
          return 'blue'
        default:
          return 'gray'
      }
    }

    // 根据类型创建不同形状的图标
    let iconHtml = ''
    if (type === 'drone') {
      // 无人机使用三角形图标，使用内联样式确保颜色正确显示
      const color = getMarkerColor()
      const colorMap: Record<string, string> = {
        green: '#10b981',
        red: '#ef4444',
        yellow: '#f59e0b',
        blue: '#3b82f6',
        gray: '#6b7280'
      }
      const borderColor = colorMap[color]
      const baseColor = colorMap[color]
      
      iconHtml = `<div style="width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; transform: rotate(180deg);">
                    <div style="width: 0; height: 0; border-left: 8px solid transparent; border-right: 8px solid transparent; border-bottom: 16px solid ${borderColor}; box-shadow: 0 2px 4px rgba(0,0,0,0.2); position: relative;">
                      <div style="position: absolute; bottom: 0; left: -8px; width: 16px; height: 4px; background-color: ${baseColor}; opacity: 0.8;"></div>
                    </div>
                  </div>`
    } else {
      // 风机使用圆形图标
      const color = getMarkerColor()
      const colorMap: Record<string, string> = {
        green: '#10b981',
        red: '#ef4444',
        yellow: '#f59e0b',
        blue: '#3b82f6',
        gray: '#6b7280'
      }
      const bgColor = colorMap[color]
      
      iconHtml = `<div style="width: 20px; height: 20px; border-radius: 50%; background-color: ${bgColor}; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.2);"></div>`
    }

    // 创建自定义图标
    const markerIcon = L.divIcon({
      className: `custom-marker ${type}-marker`,
      html: iconHtml,
      iconSize: type === 'drone' ? [24, 24] : [20, 20],
      iconAnchor: type === 'drone' ? [12, 12] : [10, 10],
    })

    return <Marker position={position} icon={markerIcon}>{children}</Marker>
  }

  // 地图事件组件
  const MapEvents = () => {
    const map = useMapEvents({
      click: (e) => {
        console.log('地图点击位置:', e.latlng)
      },
      moveend: () => {
        console.log('地图移动结束:', map.getCenter())
      },
      load: () => {
        console.log('地图加载完成')
        setMapInitialized(true)
        // 地图加载完成后调用一次invalidateSize，确保地图完整显示
        map.invalidateSize()
      },
      zoomend: () => {
        console.log('地图缩放结束:', map.getZoom())
        // 修复缩放时区域缺失问题
        map.invalidateSize()
      }
    })
    return null
  }

  // GeoJSON样式配置
  const geoJSONStyle = (feature: any) => {
    switch (feature.properties.type) {
      case 'boundary':
        return {
          fillColor: '#f0f0f0',
          weight: 2,
          opacity: 1,
          color: '#808080', // 将边界颜色从蓝色改为灰色
          fillOpacity: 0.3
        }
      case 'road':
        return {
          color: feature.properties.class === 'primary' ? '#8b4513' : '#a0522d',
          weight: feature.properties.class === 'primary' ? 4 : 2,
          opacity: 0.8
        }
      case 'power_line':
        return {
          display: 'none' // 移除集电线路显示
        }
      case 'water':
        return {
          fillColor: '#1e90ff',
          weight: 1,
          opacity: 1,
          color: '#1e90ff',
          fillOpacity: 0.6
        }
      case 'vegetation':
        return {
          fillColor: feature.properties.density === 'high' ? '#228b22' : '#32cd32',
          weight: 1,
          opacity: 1,
          color: '#228b22',
          fillOpacity: 0.5
        }
      default:
        return {
          fillColor: '#ffffff',
          weight: 1,
          opacity: 1,
          color: '#000000',
          fillOpacity: 0.1
        }
    }
  }

  // GeoJSON点标记样式
  const geoJSONPointToLayer = (feature: any, latlng: any) => {
    let iconColor = '#336699'
    let iconSize: [number, number] = [20, 20]
    let iconText = ''
    
    switch (feature.properties.function) {
      case 'control':
        iconColor = '#ff6347'
        iconSize = [25, 25]
        iconText = '控'
        break
      case 'drone_base':
        iconColor = '#4682b4'
        iconText = '机'
        break
      case 'substation':
        iconColor = '#ffd700'
        iconText = '变'
        break
      case 'office':
        iconColor = '#9370db'
        iconText = '办'
        break
      case 'weather_station':
        iconColor = '#1e90ff'
        iconText = '气'
        break
      case 'transformer':
        iconColor = '#32cd32'
        iconText = '变'
        break
      default:
        iconColor = '#336699'
        iconText = '设'
    }
    
    const icon = L.divIcon({
      className: 'geo-marker',
      html: `<div class="w-6 h-6 rounded-full bg-${iconColor} border-2 border-white shadow-lg flex items-center justify-center text-white font-bold text-xs">
              ${iconText}
            </div>`,
      iconSize: iconSize,
      iconAnchor: [iconSize[0]/2, iconSize[1]/2] as [number, number],
    })
    
    return L.marker(latlng, { icon })
  }

  // GeoJSON弹窗配置
  const geoJSONOnEachFeature = (feature: any, layer: any) => {
    if (feature.properties && feature.properties.name) {
      let popupContent = `<div class="p-1.5 text-xs">
        <h4 class="font-semibold text-gray-900 dark:text-white mb-1">${feature.properties.name}</h4>
        <div class="space-y-0.5">
          <p>类型: ${feature.properties.type}</p>`
      
      if (feature.properties.class) {
        popupContent += `<p>等级: ${feature.properties.class === 'primary' ? '主要' : '次要'}</p>`
      }
      
      if (feature.properties.function) {
        let functionText = ''
        switch (feature.properties.function) {
          case 'control':
            functionText = '控制中心'
            break
          case 'drone_base':
            functionText = '无人机停机坪'
            break
          case 'substation':
            functionText = '变电站'
            break
          case 'office':
            functionText = '办公区'
            break
          case 'weather_station':
            functionText = '气象站'
            break
          case 'transformer':
            functionText = '箱式变压器'
            break
          default:
            functionText = '其他设施'
        }
        popupContent += `<p>功能: ${functionText}</p>`
      }
      
      if (feature.properties.density) {
        popupContent += `<p>密度: ${feature.properties.density === 'high' ? '高' : '中'}</p>`
      }
      
      if (feature.properties.area) {
        popupContent += `<p>面积: ${feature.properties.area} 平方米</p>`
      }
      
      if (feature.properties.voltage) {
        popupContent += `<p>电压: ${feature.properties.voltage}</p>`
      }
      
      popupContent += `</div></div>`
      
      layer.bindPopup(popupContent, {
        minWidth: 120,
        maxWidth: 180,
        closeButton: false
      })
    }
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* 统计卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <div 
              key={index} 
              className="card cursor-pointer hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 active:scale-95"
              onClick={() => handleStatCardClick(stat.status)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{stat.title}</p>
                  <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                    {stat.value}
                  </h3>
                </div>
                <div className={`w-12 h-12 rounded-full bg-${stat.color}-100 dark:bg-${stat.color}-900 flex items-center justify-center`}>
                  <span className={`text-${stat.color}-600 dark:text-${stat.color}-400 text-xl`}>
                    {stat.title === '待执行任务' && '⏳'}
                    {stat.title === '正在执行任务' && '▶️'}
                    {stat.title === '已完成任务' && '✅'}
                    {stat.title === '异常任务' && '⚠️'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 设备状态和无人机状态 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 设备状态 */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              设备状态监控
            </h3>
            <div className="overflow-x-auto">
              <div className="flex space-x-4 min-w-max pb-1">
                {deviceStatus.map((device, index) => (
                  <div 
                    key={index} 
                    className="w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 flex flex-col items-center justify-center p-4 h-48"
                  >
                    <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mb-3">
                      <span className="text-2xl">⚡</span>
                    </div>
                    <h4 className="text-base font-medium text-gray-900 dark:text-white mb-2">
                      {device.name}
                    </h4>
                    <span className={`px-3 py-1 text-xs font-medium rounded-full bg-${device.color}-100 text-${device.color}-800 dark:bg-${device.color}-900 dark:text-${device.color}-200 mb-3`}>
                      {device.status}
                    </span>
                    <button
                      onClick={() => navigate(`/equipment-detail/${device.name}`)}
                      className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded-md text-gray-700 bg-white dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200"
                    >
                      👁️ 查看详情
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 无人机状态 */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              无人机状态
            </h3>
            <div className="space-y-2">
              {droneStatus.map((drone, index) => (
                <div 
                  key={index} 
                  className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm hover:shadow-md transition-all duration-200"
                >
                  <div className="flex items-center space-x-2">
                    <div className={`w-8 h-8 rounded-full bg-${drone.status === '执行任务中' ? 'green' : drone.status === '待命' ? 'blue' : 'yellow'}-100 dark:bg-${drone.status === '执行任务中' ? 'green' : drone.status === '待命' ? 'blue' : 'yellow'}-900 flex items-center justify-center transition-all duration-300`}>
                      <span className={`text-${drone.status === '执行任务中' ? 'green' : drone.status === '待命' ? 'blue' : 'yellow'}-600 dark:text-${drone.status === '执行任务中' ? 'green' : drone.status === '待命' ? 'blue' : 'yellow'}-400`}>
                        🚁
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {drone.name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {drone.status}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-24">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500 dark:text-gray-400">电量</span>
                        <span className={`text-xs font-medium ${drone.status === '充电中' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-900 dark:text-white'}`}>
                          {drone.battery}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-1">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ease-in-out animate-pulse ${drone.status === '充电中' ? 'bg-blue-500' : `bg-${drone.battery > 50 ? 'green' : drone.battery > 20 ? 'yellow' : 'red'}-500`}`}
                          style={{ width: `${drone.battery}%` }}
                        ></div>
                      </div>
                    </div>
                    <button
                      onClick={() => navigate(`/drone-monitoring/${drone.name}`)}
                      className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs font-medium rounded hover:bg-blue-200 dark:hover:bg-blue-800 transition-all duration-200"
                    >
                      实时监控
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 地图概览 */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            风电场地图概览
          </h3>
          <div className="h-80 rounded-lg overflow-hidden relative">
            {/* 修复地图容器样式，确保地图能正确渲染 */}
            <style>{`
              .leaflet-container {
                width: 100% !important;
                height: 100% !important;
                min-height: 0 !important;
              }
              .leaflet-map-pane {
                z-index: 1;
              }
              .leaflet-tile-pane {
                z-index: 2;
              }
              .leaflet-overlay-pane {
                z-index: 3;
              }
              .leaflet-shadow-pane {
                z-index: 4;
              }
              .leaflet-marker-pane {
                z-index: 5;
              }
              .leaflet-popup-pane {
                z-index: 6;
              }
            `}</style>
            <MapContainer 
              center={mapCenter} 
              zoom={13.5} 
              scrollWheelZoom={true} 
              className="h-full w-full"
              style={{ 
                height: '100%', 
                width: '100%',
                minHeight: 0 
              }}
              whenReady={() => {
                setMapInitialized(true)
              }}
            >
              {/* 基础地图图层 */}
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                minZoom={3}
                maxZoom={18}
                tileSize={256}
                zoomOffset={0}
              />
              
              {/* 地图事件监听 */}
              <MapEvents />
              
              {/* 完整GeoJSON地图数据 */}
              {geoJSONData && (
                <GeoJSON
                  data={geoJSONData}
                  style={geoJSONStyle}
                  pointToLayer={geoJSONPointToLayer}
                  onEachFeature={geoJSONOnEachFeature}
                />
              )}
              
              {/* 风机标记 - 显示在GeoJSON图层之上 */}
              {windTurbines.map((turbine) => (
                <CustomMarker key={turbine.id} position={turbine.position} status={turbine.status}>
                  <Popup minWidth={150} maxWidth={200} closeButton={false}>
                    <div className="p-1.5 text-xs">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-1">{turbine.name}</h4>
                      <div className="space-y-0.5">
                        <p>
                          状态: <span className={`font-medium text-${turbine.status === '正常' ? 'green' : turbine.status === '异常' ? 'red' : 'yellow'}-600`}>
                            {turbine.status}
                          </span>
                        </p>
                        <p>
                          功率: <span className="font-medium">{turbine.power} kW</span>
                        </p>
                        <p>
                          位置: {turbine.position[0].toFixed(4)}, {turbine.position[1].toFixed(4)}
                        </p>
                      </div>
                    </div>
                  </Popup>
                </CustomMarker>
              ))}
              
              {/* 无人机标记 - 显示在GeoJSON图层之上 */}
              {drones.map((drone) => (
                <CustomMarker key={drone.id} position={drone.position} status={drone.status} type="drone">
                  <Popup minWidth={150} maxWidth={200} closeButton={false}>
                    <div className="p-1.5 text-xs">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-1">{drone.name}</h4>
                      <div className="space-y-0.5">
                        <p>
                          状态: <span className={`font-medium text-${drone.status === '执行任务中' ? 'green' : drone.status === '待命' ? 'blue' : 'yellow'}-600`}>
                            {drone.status}
                          </span>
                        </p>
                        <p>
                          位置: {drone.position[0].toFixed(4)}, {drone.position[1].toFixed(4)}
                        </p>
                      </div>
                    </div>
                  </Popup>
                </CustomMarker>
              ))}
            </MapContainer>
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default Dashboard