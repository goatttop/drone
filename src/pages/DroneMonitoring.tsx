import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { useNavigate, useParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, GeoJSON } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface DroneMonitoringProps {
  // 可以在这里添加props类型定义
}

// 定义无人机类型
interface Drone {
  id: string;
  name: string;
  status: string;
  position: [number, number];
  altitude: number;
  speed: number;
  battery: number;
  heading: number;
  pitch: number;
  roll: number;
  yaw: number;
  cameraAngle: number;
  signalStrength: number;
  temperature: number;
  mission: string;
  missionProgress: number;
  lastUpdate: string;
}

// 模拟无人机实时数据（充电中的无人机位于停机坪合理范围内）
const mockDroneData: Record<string, Drone> = {
  '无人机1': {
    id: 'drone-1',
    name: '无人机1',
    status: '执行任务中',
    position: [40.808, 116.212] as [number, number],
    altitude: 150,
    speed: 25,
    battery: 75,
    heading: 135,
    pitch: 5,
    roll: -2,
    yaw: 135,
    cameraAngle: 45,
    signalStrength: 92,
    temperature: 32,
    mission: '巡检任务',
    missionProgress: 65,
    lastUpdate: new Date().toISOString(),
  },
  '无人机2': {
    id: 'drone-2',
    name: '无人机2',
    status: '待命',
    position: [40.8005, 116.2055] as [number, number], // 停机坪附近
    altitude: 0,
    speed: 0,
    battery: 90,
    heading: 0,
    pitch: 0,
    roll: 0,
    yaw: 0,
    cameraAngle: 0,
    signalStrength: 98,
    temperature: 28,
    mission: '无任务',
    missionProgress: 0,
    lastUpdate: new Date().toISOString(),
  },
  '无人机3': {
    id: 'drone-3',
    name: '无人机3',
    status: '充电中',
    position: [40.80, 116.205] as [number, number], // 停机坪位置：[116.205, 40.80]（GeoJSON坐标：[经度, 纬度]）
    altitude: 0,
    speed: 0,
    battery: 25,
    heading: 0,
    pitch: 0,
    roll: 0,
    yaw: 0,
    cameraAngle: 0,
    signalStrength: 95,
    temperature: 26,
    mission: '充电中',
    missionProgress: 0,
    lastUpdate: new Date().toISOString(),
  },
  '无人机4': {
    id: 'drone-4',
    name: '无人机4',
    status: '执行任务中',
    position: [40.8025, 116.2035] as [number, number], // 风机5附近
    altitude: 120,
    speed: 20,
    battery: 60,
    heading: 90,
    pitch: 3,
    roll: 1,
    yaw: 90,
    cameraAngle: 30,
    signalStrength: 93,
    temperature: 27,
    mission: '巡检任务',
    missionProgress: 45,
    lastUpdate: new Date().toISOString(),
  },
};



// 自定义标记组件
const CustomMarker = ({ position, status, type = 'drone', children }: { position: [number, number], status: string, type?: 'turbine' | 'drone', children: React.ReactNode }) => {
  // 根据状态设置标记颜色
  const getMarkerColor = () => {
    switch (status) {
      case '正常':
      case '执行任务中':
        return 'green';
      case '异常':
        return 'red';
      case '维护中':
      case '充电中':
        return 'yellow';
      case '待命':
        return 'blue';
      default:
        return 'gray';
    }
  };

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
                  <div style="width: 0; height: 0; border-left: 8px solid transparent; border-right: 8px solid transparent; border-bottom: 16px solid ${borderColor}; box-shadow: 0 2px 4px rgba(0,0,0,0.2); position: relative; animation: pulse 2s infinite;">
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
    
    iconHtml = `<div style="width: 20px; height: 20px; border-radius: 50%; background-color: ${bgColor}; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.2); animation: pulse 2s infinite;"></div>`
  }

  // 创建自定义图标
  const markerIcon = L.divIcon({
    className: `custom-marker ${type}-marker`,
    html: iconHtml,
    iconSize: type === 'drone' ? [24, 24] : [20, 20],
    iconAnchor: type === 'drone' ? [12, 12] : [10, 10],
  });

  return <Marker position={position} icon={markerIcon}>{children}</Marker>;
};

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
      };
    case 'road':
      return {
        color: feature.properties.class === 'primary' ? '#8b4513' : '#a0522d',
        weight: feature.properties.class === 'primary' ? 4 : 2,
        opacity: 0.8
      };
    case 'power_line':
      return {
        display: 'none' // 移除集电线路显示
      };
    case 'water':
      return {
        fillColor: '#1e90ff',
        weight: 1,
        opacity: 1,
        color: '#1e90ff',
        fillOpacity: 0.6
      };
    case 'vegetation':
      return {
        fillColor: feature.properties.density === 'high' ? '#228b22' : '#32cd32',
        weight: 1,
        opacity: 1,
        color: '#228b22',
        fillOpacity: 0.5
      };
    default:
      return {
        fillColor: '#ffffff',
        weight: 1,
        opacity: 1,
        color: '#000000',
        fillOpacity: 0.1
      };
  }
};

// GeoJSON点标记样式
const geoJSONPointToLayer = (feature: any, latlng: any) => {
  let iconColor = '#336699';
  let iconSize: [number, number] = [20, 20];
  let iconText = '';
  
  switch (feature.properties.function) {
    case 'control':
      iconColor = '#ff6347';
      iconSize = [25, 25];
      iconText = '控';
      break;
    case 'drone_base':
      iconColor = '#4682b4';
      iconText = '机';
      break;
    case 'substation':
      iconColor = '#ffd700';
      iconText = '变';
      break;
    case 'office':
      iconColor = '#9370db';
      iconText = '办';
      break;
    case 'weather_station':
      iconColor = '#1e90ff';
      iconText = '气';
      break;
    case 'transformer':
      iconColor = '#32cd32';
      iconText = '变';
      break;
    default:
      iconColor = '#336699';
      iconText = '设';
  }
  
  const icon = L.divIcon({
    className: 'geo-marker',
    html: `<div class="w-6 h-6 rounded-full bg-${iconColor} border-2 border-white shadow-lg flex items-center justify-center text-white font-bold text-xs">
              ${iconText}
            </div>`,
    iconSize: iconSize,
    iconAnchor: [iconSize[0]/2, iconSize[1]/2] as [number, number],
  });
  
  return L.marker(latlng, { icon });
};

// GeoJSON弹窗配置
const geoJSONOnEachFeature = (feature: any, layer: any) => {
  if (feature.properties && feature.properties.name) {
    let popupContent = `<div class="p-1.5 text-xs">
      <h4 class="font-semibold text-gray-900 dark:text-white mb-1">${feature.properties.name}</h4>
      <div class="space-y-0.5">
        <p>类型: ${feature.properties.type}</p>`;
  
    if (feature.properties.class) {
      popupContent += `<p>等级: ${feature.properties.class === 'primary' ? '主要' : '次要'}</p>`;
    }
  
    if (feature.properties.function) {
      let functionText = '';
      switch (feature.properties.function) {
        case 'control':
          functionText = '控制中心';
          break;
        case 'drone_base':
          functionText = '无人机停机坪';
          break;
        case 'substation':
          functionText = '变电站';
          break;
        case 'office':
          functionText = '办公区';
          break;
        case 'weather_station':
          functionText = '气象站';
          break;
        case 'transformer':
          functionText = '箱式变压器';
          break;
        default:
          functionText = '其他设施';
      }
      popupContent += `<p>功能: ${functionText}</p>`;
    }
  
    if (feature.properties.density) {
      popupContent += `<p>密度: ${feature.properties.density === 'high' ? '高' : '中'}</p>`;
    }
  
    if (feature.properties.area) {
      popupContent += `<p>面积: ${feature.properties.area} 平方米</p>`;
    }
  
    if (feature.properties.voltage) {
      popupContent += `<p>电压: ${feature.properties.voltage}</p>`;
    }
  
    popupContent += `</div></div>`;
  
    layer.bindPopup(popupContent, {
      minWidth: 120,
      maxWidth: 180,
      closeButton: false
    });
  }
};

const DroneMonitoring: React.FC<DroneMonitoringProps> = () => {
  const navigate = useNavigate();
  const { name } = useParams<{ name: string }>();
  
  // 地图初始位置状态
  const [mapCenter, setMapCenter] = useState<[number, number]>([40.8045, 116.2115]);
  
  // 地图初始化状态
  const [mapInitialized, setMapInitialized] = useState(false);
  
  // 自动定位到用户当前地理位置
  const locateUser = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setMapCenter([latitude, longitude]);
        },
        (error) => {
          console.error('获取地理位置失败:', error);
          // 如果获取失败，继续使用默认位置
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } else {
      console.error('浏览器不支持地理定位');
    }
  };
  
  // 地图加载完成后自动定位
  useEffect(() => {
    if (mapInitialized) {
      locateUser();
    }
  }, [mapInitialized]);
  
  // 获取无人机数据
  const [drone, setDrone] = useState<Drone>(mockDroneData[name || '无人机1'] as Drone);
  // 所有无人机数据，用于地图显示
  const [allDrones, setAllDrones] = useState<Record<string, Drone>>(mockDroneData);
  // GeoJSON数据状态（与风电场地图概览保持一致）
  const [geoJSONData, setGeoJSONData] = useState<any>(null);
  
  // 加载GeoJSON数据（与风电场地图概览保持一致）
  useEffect(() => {
    const loadGeoJSON = async () => {
      try {
        // 使用fetch API加载GeoJSON文件
        const response = await fetch('/windfarm.geojson');
        if (response.ok) {
          const data = await response.json();
          setGeoJSONData(data);
        } else {
          console.error('Failed to load GeoJSON:', response.statusText);
        }
      } catch (error) {
        console.error('Error loading GeoJSON:', error);
      }
    };
    
    loadGeoJSON();
  }, []);
  
  // 模拟实时数据更新
  useEffect(() => {
    const interval = setInterval(() => {
      setAllDrones(prevDrones => {
        const updatedDrones = { ...prevDrones };
        
        // 更新所有无人机数据
        Object.keys(updatedDrones).forEach(droneName => {
          const drone = updatedDrones[droneName];
          updatedDrones[droneName] = {
            ...drone,
            lastUpdate: new Date().toISOString(),
            battery: drone.status === '充电中' 
              ? Math.min(drone.battery + 1, 100)
              : Math.max(drone.battery - 0.5, 0),
            missionProgress: drone.status === '执行任务中' 
              ? Math.min(drone.missionProgress + 0.5, 100)
              : drone.missionProgress,
            // 模拟执行任务中无人机的位置移动
            position: drone.status === '执行任务中' 
              ? [
                  drone.position[0] + (Math.random() - 0.5) * 0.001,
                  drone.position[1] + (Math.random() - 0.5) * 0.001
                ] as [number, number]
              : drone.position,
          };
        });
        
        return updatedDrones;
      });
      
      // 更新当前无人机数据
      setDrone(prevDrone => ({
        ...prevDrone,
        lastUpdate: new Date().toISOString(),
        battery: prevDrone.status === '充电中' 
          ? Math.min(prevDrone.battery + 1, 100)
          : Math.max(prevDrone.battery - 0.5, 0),
        missionProgress: prevDrone.status === '执行任务中' 
          ? Math.min(prevDrone.missionProgress + 0.5, 100)
          : prevDrone.missionProgress,
        // 模拟执行任务中无人机的位置移动
        position: prevDrone.status === '执行任务中' 
          ? [
              prevDrone.position[0] + (Math.random() - 0.5) * 0.001,
              prevDrone.position[1] + (Math.random() - 0.5) * 0.001
            ] as [number, number]
          : prevDrone.position,
      }));
    }, 5000);
    
    return () => clearInterval(interval);
  }, [drone.status]);
  
  // 处理返回按钮点击
  const handleBackToDashboard = () => {
    navigate('/dashboard');
  };
  
  // 地图事件组件
  const MapEvents = () => {
    const map = useMapEvents({
      click: (e) => {
        console.log('地图点击位置:', e.latlng);
      },
      moveend: () => {
        console.log('地图移动结束:', map.getCenter());
      },
      load: () => {
        console.log('地图加载完成');
        setMapInitialized(true);
        // 地图加载完成后调用一次invalidateSize，确保地图完整显示
        map.invalidateSize();
      },
      zoomend: () => {
        console.log('地图缩放结束:', map.getZoom());
        // 修复缩放时区域缺失问题
        map.invalidateSize();
      }
    });
    return null;
  };
  
  return (
    <Layout>
      <div className="space-y-6">
        {/* 页面标题和返回按钮 */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            无人机实时监控 - {drone.name}
          </h1>
          <button
            onClick={handleBackToDashboard}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200"
          >
            ← 返回仪表盘
          </button>
        </div>
        
        {/* 无人机实时位置 */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">实时位置</h2>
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
              .locate-button {
                position: absolute;
                bottom: 1rem;
                right: 1rem;
                z-index: 1000;
                background-color: white;
                border: none;
                border-radius: 50%;
                width: 2.5rem;
                height: 2.5rem;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: all 0.3s ease;
              }
              .locate-button:hover {
                background-color: #f0f0f0;
                transform: scale(1.1);
              }
              .locate-button:active {
                transform: scale(0.95);
              }
            `}</style>
            {/* 手动定位按钮 */}
            <button 
              className="locate-button" 
              onClick={locateUser}
              title="定位到当前位置"
            >
              📍
            </button>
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
            >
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
              
              {/* 所有无人机标记 */}
              {Object.values(allDrones).map((droneItem) => (
                <CustomMarker 
                  key={droneItem.id} 
                  position={droneItem.position} 
                  status={droneItem.status}
                  type="drone"
                >
                  <Popup minWidth={150} maxWidth={200} closeButton={false}>
                    <div className="p-1.5 text-xs">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-1">{droneItem.name}</h4>
                      <div className="space-y-0.5">
                        <p>状态: <span className={`font-medium text-${droneItem.status === '执行任务中' ? 'green' : droneItem.status === '待命' ? 'blue' : 'yellow'}-600`}>
                          {droneItem.status}
                        </span></p>
                        <p>高度: {droneItem.altitude} 米</p>
                        <p>速度: {droneItem.speed} km/h</p>
                        <p>电量: {droneItem.battery.toFixed(1)}%</p>
                        <p>位置: {droneItem.position[0].toFixed(4)}, {droneItem.position[1].toFixed(4)}</p>
                        <p>最后更新: {new Date(droneItem.lastUpdate).toLocaleTimeString('zh-CN')}</p>
                      </div>
                    </div>
                  </Popup>
                </CustomMarker>
              ))}
              
              {/* 当前选中的无人机标记，使用更大的图标突出显示 */}
              <Marker 
                position={drone.position} 
                icon={L.divIcon({
                  className: 'selected-drone-marker',
                  html: `<div class="w-8 h-8 rounded-full bg-red-500 border-2 border-white shadow-lg flex items-center justify-center text-white font-bold text-sm animate-pulse">
                          🚁
                        </div>`,
                  iconSize: [32, 32],
                  iconAnchor: [16, 16],
                })}
              >
                <Popup minWidth={180} maxWidth={250} closeButton={false}>
                  <div className="p-2 text-xs">
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-1">{drone.name} <span className="text-red-600 dark:text-red-400">(当前)</span></h4>
                    <div className="space-y-0.5">
                      <p>状态: <span className={`font-medium text-${drone.status === '执行任务中' ? 'green' : drone.status === '待命' ? 'blue' : 'yellow'}-600`}>{drone.status}</span></p>
                      <p>高度: {drone.altitude} 米</p>
                      <p>速度: {drone.speed} km/h</p>
                      <p>电量: {drone.battery.toFixed(1)}%</p>
                      <p>航向角: {drone.heading}°</p>
                      <p>温度: {drone.temperature} °C</p>
                      <p>任务: {drone.mission}</p>
                      <p>任务进度: {drone.missionProgress.toFixed(1)}%</p>
                      <p>位置: {drone.position[0].toFixed(4)}, {drone.position[1].toFixed(4)}</p>
                      <p>最后更新: {new Date(drone.lastUpdate).toLocaleTimeString('zh-CN')}</p>
                    </div>
                  </div>
                </Popup>
              </Marker>
            </MapContainer>
          </div>
        </div>
        
        {/* 飞行参数和状态指标 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 飞行参数 */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">飞行参数</h2>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">高度</p>
                  <p className="font-medium text-gray-900 dark:text-white">{drone.altitude} 米</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">速度</p>
                  <p className="font-medium text-gray-900 dark:text-white">{drone.speed} km/h</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">航向角</p>
                  <p className="font-medium text-gray-900 dark:text-white">{drone.heading}°</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">俯仰角</p>
                  <p className="font-medium text-gray-900 dark:text-white">{drone.pitch}°</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">横滚角</p>
                  <p className="font-medium text-gray-900 dark:text-white">{drone.roll}°</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">偏航角</p>
                  <p className="font-medium text-gray-900 dark:text-white">{drone.yaw}°</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">摄像头角度</p>
                  <p className="font-medium text-gray-900 dark:text-white">{drone.cameraAngle}°</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">信号强度</p>
                  <div className="flex items-center">
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                      <div 
                        className="h-2.5 rounded-full bg-blue-500"
                        style={{ width: `${drone.signalStrength}%` }}
                      ></div>
                    </div>
                    <span className="ml-2 font-medium text-gray-900 dark:text-white">{drone.signalStrength}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* 关键状态指标 */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">状态指标</h2>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">当前状态</p>
                  <p className={`font-medium text-${drone.status === '执行任务中' ? 'green' : drone.status === '待命' ? 'blue' : 'yellow'}-600 dark:text-${drone.status === '执行任务中' ? 'green' : drone.status === '待命' ? 'blue' : 'yellow'}-400`}>
                    {drone.status}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">电池电量</p>
                  <div className="flex items-center">
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                      <div 
                        className={`h-2.5 rounded-full ${drone.battery > 50 ? 'bg-green-500' : drone.battery > 20 ? 'bg-yellow-500' : 'bg-red-500'}`}
                        style={{ width: `${drone.battery}%` }}
                      ></div>
                    </div>
                    <span className="ml-2 font-medium text-gray-900 dark:text-white">{drone.battery.toFixed(1)}%</span>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">任务名称</p>
                  <p className="font-medium text-gray-900 dark:text-white">{drone.mission}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">任务进度</p>
                  <div className="flex items-center">
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                      <div 
                        className="h-2.5 rounded-full bg-blue-500"
                        style={{ width: `${drone.missionProgress}%` }}
                      ></div>
                    </div>
                    <span className="ml-2 font-medium text-gray-900 dark:text-white">{drone.missionProgress.toFixed(1)}%</span>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">设备温度</p>
                  <p className="font-medium text-gray-900 dark:text-white">{drone.temperature} °C</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">最后更新</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {new Date(drone.lastUpdate).toLocaleTimeString('zh-CN')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* 摄像头画面 */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">摄像头画面</h2>
          <div className="relative bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden aspect-video">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="text-6xl mb-4">📹</div>
                <h3 className="text-xl font-medium text-gray-500 dark:text-gray-400 mb-2">{drone.name} 实时画面</h3>
                <p className="text-gray-500 dark:text-gray-400">正在传输摄像头数据...</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">最后更新: {new Date(drone.lastUpdate).toLocaleString('zh-CN')}</p>
              </div>
            </div>
            {/* 模拟摄像头数据覆盖层 */}
            <div className="absolute top-4 left-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-md text-sm">
              🔴 直播中
            </div>
            <div className="absolute top-4 right-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-md text-sm">
              分辨率: 1920x1080
            </div>
            <div className="absolute bottom-4 left-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-md text-sm">
              摄像头角度: {drone.cameraAngle}°
            </div>
            <div className="absolute bottom-4 right-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-md text-sm">
              帧率: 30 FPS
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default DroneMonitoring;