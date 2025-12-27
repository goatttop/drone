import React, { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, GeoJSON, Polyline, CircleMarker } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Route } from '../types/task'
import { 
  calculateDistance, 
  calculateRouteLength, 
  generateInitialRoute, 
  twoOptOptimization, 
  calculateTotalTurnAngle 
} from '../utils/routePlanningUtils'

const RoutePlanning: React.FC = () => {
  // 航线规划相关状态
  const initialPosition = [40.8045, 116.2115] as [number, number];
  
  // 无人机数据（与DroneMonitoring保持一致）
  const [drones] = useState([
    { id: '1', name: '无人机1', status: '执行任务中', position: [40.808, 116.212] as [number, number], battery: 75 }, // 风机2附近
    { id: '2', name: '无人机2', status: '待命', position: [40.8005, 116.2055] as [number, number], battery: 90 }, // 停机坪附近
    { id: '3', name: '无人机3', status: '充电中', position: [40.80, 116.205] as [number, number], battery: 25 }, // 停机坪位置
    { id: '4', name: '无人机4', status: '执行任务中', position: [40.8025, 116.2035] as [number, number], battery: 60 }, // 风机5附近
  ]);
  
  // 风机位置数据（与Dashboard保持一致，重新校准）
  const [windTurbines] = useState([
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
  ]);
  
  // 地图状态 - 使用与其他地图组件一致的缩放级别
  const [mapCenter, setMapCenter] = useState(initialPosition);
  const [mapZoom, setMapZoom] = useState(13.5);
  const [geoJSONData, setGeoJSONData] = useState<any>(null);
  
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
  
  // 航线规划状态
  const [selectedTurbines, setSelectedTurbines] = useState<number[]>(() => {
    // 从localStorage恢复选中的风机数据
    const saved = localStorage.getItem('selectedTurbines');
    return saved ? JSON.parse(saved) : [];
  });
  const [waypoints, setWaypoints] = useState<[number, number][]>([]);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizationResult, setOptimizationResult] = useState<{ distanceReduction: number; turnAngleReduction: number } | null>(null);
  
  // 风机选择相关状态
  const [maxTurbineSelection] = useState(15); // 最大选择数量限制
  
  // 航线列表相关状态
  const [routes, setRoutes] = useState<Route[]>(() => {
    // 从localStorage加载航线数据
    const savedRoutes = localStorage.getItem('routes');
    if (savedRoutes) {
      return JSON.parse(savedRoutes);
    }
    // 初始航线数据
    return [
      { id: '1', name: '航线1', description: '风机1巡检航线', droneId: '1', waypoints: [{ latitude: 39.9042, longitude: 116.4074, altitude: 100 }], createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' },
      { id: '2', name: '航线2', description: '风机2巡检航线', droneId: '2', waypoints: [{ latitude: 39.9042, longitude: 116.4074, altitude: 100 }], createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' },
      { id: '3', name: '航线3', description: '风机3巡检航线', droneId: '3', waypoints: [{ latitude: 39.9042, longitude: 116.4074, altitude: 100 }], createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' },
      { id: '4', name: '航线4', description: '风机4巡检航线', droneId: '4', waypoints: [{ latitude: 39.9042, longitude: 116.4074, altitude: 100 }], createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' },
      { id: '5', name: '航线5', description: '风机5巡检航线', droneId: '1', waypoints: [{ latitude: 39.9042, longitude: 116.4074, altitude: 100 }], createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' },
    ];
  });
  const [highlightedRouteId, setHighlightedRouteId] = useState<string | null>(null); // 高亮显示的航线ID
  
  // 航线列表相关状态
  const [searchRouteTerm, setSearchRouteTerm] = useState('');
  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    const saved = localStorage.getItem('searchHistory');
    return saved ? JSON.parse(saved) : [];
  });
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [newRouteName, setNewRouteName] = useState('');
  const [newRouteDescription, setNewRouteDescription] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // 航线详情相关状态
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [currentRoute, setCurrentRoute] = useState<Route | null>(null);
  
  // 航线编辑相关状态
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editRouteName, setEditRouteName] = useState('');
  const [editRouteDescription, setEditRouteDescription] = useState('');
  
  // 删除确认相关状态
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [routeToDelete, setRouteToDelete] = useState<string | null>(null);
  
  // 防抖搜索
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchRouteTerm);
  
  // 防抖处理，500ms延迟
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchRouteTerm);
      // 保存搜索历史
      if (searchRouteTerm && !searchHistory.includes(searchRouteTerm)) {
        const newHistory = [searchRouteTerm, ...searchHistory].slice(0, 10); // 保留最近10条
        setSearchHistory(newHistory);
        localStorage.setItem('searchHistory', JSON.stringify(newHistory));
      }
    }, 500);
    
    return () => clearTimeout(timer);
  }, [searchRouteTerm, searchHistory]);
  
  // 航线数据持久化
  useEffect(() => {
    localStorage.setItem('routes', JSON.stringify(routes));
  }, [routes]);
  
  // 过滤航线列表
  const filteredRoutes = routes.filter(route => {
    if (!debouncedSearchTerm) return true;
    const lowerCaseTerm = debouncedSearchTerm.toLowerCase();
    return route.name.toLowerCase().includes(lowerCaseTerm) || route.description.toLowerCase().includes(lowerCaseTerm);
  });
  

  
  // 加载GeoJSON数据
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
    }
    
    loadGeoJSON();
  }, []);
  
  // 持久化存储选中的风机数据
  useEffect(() => {
    localStorage.setItem('selectedTurbines', JSON.stringify(selectedTurbines));
  }, [selectedTurbines]);
  
  // 地图相关辅助函数
  
  // 自定义标记组件
  const CustomMarker = ({ position, status, isSelected, onClick, type = 'turbine', children }: { position: [number, number], status: string, isSelected: boolean, onClick: () => void, type?: 'turbine' | 'drone', children: React.ReactNode }) => {
    // 根据状态设置标记颜色 - 与其他地图组件保持一致的颜色编码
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
      const selectedStyle = isSelected ? 'box-shadow: 0 0 0 2px #ef4444, 0 2px 4px rgba(0,0,0,0.2); transform: scale(1.25);' : 'box-shadow: 0 2px 4px rgba(0,0,0,0.2); transform: scale(1);'
      
      iconHtml = `<div style="width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; transform: rotate(180deg);">
                    <div style="width: 0; height: 0; border-left: 8px solid transparent; border-right: 8px solid transparent; border-bottom: 16px solid ${borderColor}; ${selectedStyle} position: relative; transition: all 0.3s ease;">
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
      const selectedStyle = isSelected ? 'border: 2px solid #ef4444; box-shadow: 0 0 0 2px #ef4444, 0 2px 4px rgba(0,0,0,0.2); transform: scale(1.25);' : 'border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.2); transform: scale(1);'
      
      iconHtml = `<div style="width: 20px; height: 20px; border-radius: 50%; background-color: ${bgColor}; ${selectedStyle} transition: all 0.3s ease;"></div>`
    }

    // 创建自定义图标
    const markerIcon = L.divIcon({
      className: `custom-marker ${type}-marker`,
      html: iconHtml,
      iconSize: type === 'drone' ? [24, 24] : [20, 20],
      iconAnchor: type === 'drone' ? [12, 12] : [10, 10],
    });

    return <Marker position={position} icon={markerIcon} eventHandlers={{ click: onClick }}>{children}</Marker>;
  };



  // 地图事件组件
  const MapEvents = () => {
    const map = useMapEvents({
      click: (e) => {
        const clickPoint = [e.latlng.lat, e.latlng.lng] as [number, number];
        
        // 查找点击位置附近的风机（50米范围内）
        const clickedTurbine = windTurbines.find(turbine => {
          const distance = calculateDistance(turbine.position, clickPoint);
          return distance <= 50; // 50米范围内
        });
        
        if (clickedTurbine) {
          handleTurbineSelect(clickedTurbine.id);
          console.log(`点击了风机${clickedTurbine.id}`);
          console.log(`当前选中的风机列表: ${selectedTurbines}`);
        }
      },
      moveend: () => {
        setMapCenter([map.getCenter().lat, map.getCenter().lng] as [number, number]);
        setMapZoom(map.getZoom());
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
      },
    });
    return null;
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
    
    switch (feature.properties.function) {
      case 'control':
        iconColor = '#ff6347';
        iconSize = [25, 25];
        break;
      case 'drone_base':
        iconColor = '#4682b4';
        break;
      case 'substation':
        iconColor = '#ffd700';
        break;
    }
    
    const icon = L.divIcon({
      className: 'geo-marker',
      html: `<div class="w-6 h-6 rounded-full bg-${iconColor} border-2 border-white shadow-lg flex items-center justify-center text-white font-bold text-xs">
              ${feature.properties.function === 'control' ? '控' : feature.properties.function === 'drone_base' ? '机' : '变'}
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
        popupContent += `<p>功能: ${feature.properties.function === 'control' ? '控制中心' : feature.properties.function === 'drone_base' ? '无人机停机坪' : '变电站'}</p>`;
      }
      
      if (feature.properties.density) {
        popupContent += `<p>密度: ${feature.properties.density === 'high' ? '高' : '中'}</p>`;
      }
      
      if (feature.properties.area) {
        popupContent += `<p>面积: ${feature.properties.area} 平方米</p>`;
      }
      
      popupContent += `</div></div>`;
      
      layer.bindPopup(popupContent, {
        minWidth: 120,
        maxWidth: 180,
        closeButton: false
      });
    }
  };
  

  
  // 风机选择处理
  const handleTurbineSelect = (turbineId: number) => {
    setSelectedTurbines(prev => {
      if (prev.includes(turbineId)) {
        // 如果已选中，取消选择
        return prev.filter(id => id !== turbineId);
      } else {
        // 采用多选模式：添加到现有选择，实现累积效果
        if (prev.length >= maxTurbineSelection) {
          setErrorMessage(`最多只能选择${maxTurbineSelection}个风机`);
          setTimeout(() => setErrorMessage(null), 3000);
          return prev;
        }
        return [...prev, turbineId];
      }
    });
  };
  


  // 绘制航线功能
  const handleDrawRoute = () => {
    if (selectedTurbines.length < 2) {
      setErrorMessage('请至少选择2个风机');
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    
    // 检查selectedTurbines列表，确保所有选中的风机都存在
    console.log('选中的风机ID列表:', selectedTurbines);
    
    // 获取选中风机的位置，过滤掉无效的风机ID
    const selectedTurbinePositions = selectedTurbines
      .map(id => {
        const turbine = windTurbines.find(t => t.id === id);
        return turbine ? turbine.position : null;
      })
      .filter((position): position is [number, number] => position !== null);
    
    // 再次检查过滤后的位置列表
    console.log('生成航线的位置列表:', selectedTurbinePositions);
    
    if (selectedTurbinePositions.length < 2) {
      setErrorMessage('选中的有效风机数量不足2个');
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    
    // 生成初始航线（使用贪婪算法优化顺序）
    const initialRoute = generateInitialRoute(selectedTurbinePositions);
    
    setWaypoints(initialRoute);
    
    // 显示成功消息
    setSuccessMessage(`初始航线生成成功，包含${selectedTurbinePositions.length}个风机`);
    setTimeout(() => setSuccessMessage(null), 3000);
  };
  
  // 优化航线功能
  const handleOptimizeRoute = async () => {
    if (waypoints.length < 2) {
      setErrorMessage('请先绘制航线');
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    
    setIsOptimizing(true);
    setOptimizationResult(null);
    
    try {
      // 模拟优化算法延迟
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // 计算优化前的数据
      const oldDistance = calculateRouteLength(waypoints);
      const oldTurnAngle = calculateTotalTurnAngle(waypoints);
      
      // 第一步：使用2-opt算法优化节点顺序，减少总距离
      const optimizedByDistance = twoOptOptimization(waypoints);
      
      // 计算优化后的距离和拐弯角度
      const newDistance = calculateRouteLength(optimizedByDistance);
      const newTurnAngle = calculateTotalTurnAngle(optimizedByDistance);
      
      // 计算优化前后的对比数据
      const distanceReduction = oldDistance > 0 ? ((oldDistance - newDistance) / oldDistance) * 100 : 0;
      const turnAngleReduction = oldTurnAngle > 0 ? ((oldTurnAngle - newTurnAngle) / oldTurnAngle) * 100 : 0;
      
      setWaypoints(optimizedByDistance);
      setOptimizationResult({ 
        distanceReduction: parseFloat(distanceReduction.toFixed(2)),
        turnAngleReduction: parseFloat(turnAngleReduction.toFixed(2))
      });
      
      setSuccessMessage(`航线优化完成，距离减少了${distanceReduction.toFixed(2)}%，拐弯角度减少了${turnAngleReduction.toFixed(2)}%`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      setErrorMessage('航线优化失败，请重试');
      setTimeout(() => setErrorMessage(null), 3000);
    } finally {
      setIsOptimizing(false);
    }
  };
  
  // 保存航线功能
  const handleSaveRoute = () => {
    if (waypoints.length < 2) {
      setErrorMessage('请先绘制航线');
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    
    setIsSaveModalOpen(true);
  };
  
  // 确认保存航线
  const confirmSaveRoute = () => {
    if (!newRouteName.trim()) {
      setErrorMessage('航线名称不能为空');
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    
    // 生成新航线ID
    const newRouteId = `route_${Date.now()}`;
    
    // 创建新航线对象
    const newRoute: Route = {
      id: newRouteId,
      name: newRouteName.trim(),
      description: newRouteDescription.trim(),
      droneId: '1', // 默认无人机ID，实际项目中应从用户选择获取
      // 设置起点和终点
      startPoint: waypoints.length > 0 ? {
        latitude: waypoints[0][0],
        longitude: waypoints[0][1],
        altitude: 100 // 默认高度
      } : {
        latitude: 39.9042,
        longitude: 116.4074,
        altitude: 100
      },
      endPoint: waypoints.length > 0 ? {
        latitude: waypoints[waypoints.length - 1][0],
        longitude: waypoints[waypoints.length - 1][1],
        altitude: 100 // 默认高度
      } : {
        latitude: 39.9062,
        longitude: 116.4094,
        altitude: 100
      },
      waypoints: waypoints.map(point => ({
        latitude: point[0],
        longitude: point[1],
        altitude: 100 // 默认高度，实际项目中应支持自定义
      })),
      // 计算地理空间信息
      geospatialInfo: {
        totalDistance: waypoints.length > 1 ? 2000 : 0, // 默认距离，实际项目中应计算
        estimatedFlightTime: waypoints.length > 1 ? 5 : 0, // 默认飞行时间，实际项目中应计算
        maxAltitude: 150, // 默认最大高度
        minAltitude: 100, // 默认最小高度
        // 默认边界框
        boundingBox: {
          north: Math.max(...waypoints.map(point => point[0]), 39.9062),
          south: Math.min(...waypoints.map(point => point[0]), 39.9042),
          east: Math.max(...waypoints.map(point => point[1]), 116.4094),
          west: Math.min(...waypoints.map(point => point[1]), 116.4074)
        }
      },
      status: 'active', // 默认状态为活跃
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    // 更新航线列表，将新航线置顶
    setRoutes(prev => [newRoute, ...prev]);
    
    // 高亮显示新保存的航线
    setHighlightedRouteId(newRouteId);
    
    // 3秒后取消高亮
    setTimeout(() => {
      setHighlightedRouteId(null);
    }, 3000);
    
    // 显示成功消息
    setSuccessMessage('航线保存成功');
    setTimeout(() => setSuccessMessage(null), 3000);
    
    // 关闭对话框并重置表单
    setIsSaveModalOpen(false);
    setNewRouteName('');
    setNewRouteDescription('');
  };
  
  // 取消编辑航线
  const handleCancelEdit = () => {
    setWaypoints([]);
    setSelectedTurbines([]);
    setOptimizationResult(null);
  };
  
  return (
    <Layout>
      <div className="space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            航线规划
          </h2>
        </div>
        
        {/* 成功/错误消息 */}
        {successMessage && (
          <div className="bg-green-100 border border-green-200 text-green-800 px-4 py-3 rounded-md dark:bg-green-900/50 dark:border-green-800 dark:text-green-200">
            {successMessage}
          </div>
        )}
        
        {errorMessage && (
          <div className="bg-red-100 border border-red-200 text-red-800 px-4 py-3 rounded-md dark:bg-red-900/50 dark:border-red-800 dark:text-red-200">
            {errorMessage}
          </div>
        )}

        {/* 航线规划区域 */}
        <div className="card">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 左侧：地图展示区域 */}
            <div className="lg:col-span-2">
              <div className="h-96 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 relative">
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
                  zoom={mapZoom} 
                  scrollWheelZoom={true} 
                  className="h-full w-full"
                  style={{ 
                    height: '100%', 
                    width: '100%',
                    minHeight: 0 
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
                    <CustomMarker 
                      key={turbine.id} 
                      position={turbine.position} 
                      status={turbine.status}
                      isSelected={selectedTurbines.includes(turbine.id)}
                      onClick={() => handleTurbineSelect(turbine.id)}
                    >
                      <Popup minWidth={150} maxWidth={250} closeButton={false} autoPan={true} className="custom-popup">
                        <div className="p-2 text-sm bg-white text-gray-900 rounded shadow-sm">
                          <h4 className="font-bold text-lg mb-2">{turbine.name}</h4>
                          <div className="space-y-1">
                            <p className="flex items-center">
                              <span className="mr-2">状态:</span>
                              <span className={`font-medium ${turbine.status === '正常' ? 'text-green-600' : turbine.status === '异常' ? 'text-red-600' : 'text-yellow-600'}`}>
                                {turbine.status}
                              </span>
                            </p>
                            <p className="flex items-center">
                              <span className="mr-2">功率:</span>
                              <span className="font-medium">{turbine.power} kW</span>
                            </p>
                            <p className="flex items-start">
                              <span className="mr-2">位置:</span>
                              <span className="font-medium">{turbine.position[0].toFixed(5)}, {turbine.position[1].toFixed(5)}</span>
                            </p>
                            <button 
                              className={`w-full mt-3 py-1.5 px-3 rounded-md font-medium transition-all duration-200 ${selectedTurbines.includes(turbine.id) ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-blue-500 text-white hover:bg-blue-600'}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTurbineSelect(turbine.id);
                              }}
                            >
                              {selectedTurbines.includes(turbine.id) ? '取消选择' : '选择'}
                            </button>
                          </div>
                        </div>
                      </Popup>
                    </CustomMarker>
                  ))}
                  

                  {/* 已绘制的航线 */}
                  {waypoints.length > 1 && (
                    <Polyline 
                      positions={waypoints} 
                      color="orange" 
                      weight={3} 
                      opacity={0.8} 
                      dashArray={[10, 5]}
                    />
                  )}
                  
                  {/* 航线节点 */}
                  {waypoints.map((waypoint, index) => (
                    <CircleMarker 
                      key={index} 
                      center={waypoint} 
                      radius={6} 
                      color="red" 
                      fillColor="white" 
                      fillOpacity={1} 
                      weight={2}
                    >
                      <Popup minWidth={100} maxWidth={150} closeButton={false}>
                        <div className="p-1.5 text-xs">
                          <h4 className="font-semibold text-gray-900 dark:text-white mb-1">节点 {index + 1}</h4>
                          <div className="space-y-0.5">
                            <p>位置: {waypoint[0].toFixed(4)}, {waypoint[1].toFixed(4)}</p>

                          </div>
                        </div>
                      </Popup>
                    </CircleMarker>
                  ))}
                  
                  {/* 无人机标记 - 显示在所有图层之上 */}
                  {drones.map((drone) => (
                    <CustomMarker 
                      key={drone.id} 
                      position={drone.position} 
                      status={drone.status}
                      type="drone"
                      isSelected={false}
                      onClick={() => console.log('点击了无人机:', drone.name)}
                    >
                      <Popup minWidth={150} maxWidth={250} closeButton={false}>
                        <div className="p-2 text-sm bg-white text-gray-900 rounded shadow-sm">
                          <h4 className="font-bold text-lg mb-2">{drone.name}</h4>
                          <div className="space-y-1">
                            <p className="flex items-center">
                              <span className="mr-2">状态:</span>
                              <span className={`font-medium ${drone.status === '执行任务中' ? 'text-green-600' : drone.status === '待命' ? 'text-blue-600' : 'text-yellow-600'}`}>
                                {drone.status}
                              </span>
                            </p>
                            <p className="flex items-center">
                              <span className="mr-2">电量:</span>
                              <span className="font-medium">{drone.battery}%</span>
                            </p>
                            <p className="flex items-start">
                              <span className="mr-2">位置:</span>
                              <span className="font-medium">{drone.position[0].toFixed(5)}, {drone.position[1].toFixed(5)}</span>
                            </p>
                          </div>
                        </div>
                      </Popup>
                    </CustomMarker>
                  ))}
                </MapContainer>
              </div>
            </div>
            
            {/* 右侧：功能操作模块 */}
            <div className="space-y-4">
              {/* 功能按钮区 */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-2">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                  功能操作
                </h4>
                <div className="space-y-1.5">
                  <button 
                    className="btn btn-primary w-full py-1.5 text-sm"
                    onClick={handleDrawRoute}
                  >
                    绘制航线
                  </button>
                  <button 
                    className="btn btn-secondary w-full py-1.5 text-sm"
                    onClick={handleOptimizeRoute}
                    disabled={isOptimizing || waypoints.length < 2}
                  >
                    {isOptimizing ? '优化中...' : '优化航线'}
                  </button>
                  <button 
                    className="btn btn-secondary w-full py-1.5 text-sm"
                    onClick={handleSaveRoute}
                    disabled={waypoints.length < 2}
                  >
                    保存航线
                  </button>
                  <button 
                    className="btn btn-danger w-full py-1.5 text-sm"
                    onClick={handleCancelEdit}
                  >
                    取消编辑
                  </button>
                </div>
                
                {/* 优化结果显示 */}
                {optimizationResult && (
                  <div className="mt-2 p-2 bg-green-100 dark:bg-green-900/50 rounded-md">
                    <p className="text-xs text-green-800 dark:text-green-200 mb-1 font-medium">
                      优化结果:
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      <div className="bg-white/50 dark:bg-gray-800/50 p-1.5 rounded">
                        <span className="text-gray-600 dark:text-gray-400">距离减少:</span>
                        <span className="font-medium text-green-800 dark:text-green-200 ml-1">{optimizationResult.distanceReduction}%</span>
                      </div>
                      <div className="bg-white/50 dark:bg-gray-800/50 p-1.5 rounded">
                        <span className="text-gray-600 dark:text-gray-400">拐弯角度减少:</span>
                        <span className="font-medium text-green-800 dark:text-green-200 ml-1">{optimizationResult.turnAngleReduction}%</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* 地图下方：已选中风机信息 */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 mt-6">
            <div className="p-3 border-b border-gray-200 dark:border-gray-700">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                已选中风机 ({selectedTurbines.length})
              </h4>
              {/* 选择数量信息 */}
              <div className="mt-2">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs text-gray-700 dark:text-gray-300">选择数量</span>
                  <span className="text-xs font-medium text-gray-900 dark:text-white">
                    {selectedTurbines.length} / {maxTurbineSelection}
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-blue-500 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${(selectedTurbines.length / maxTurbineSelection) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
            <div className="max-h-48 overflow-y-auto">
              {selectedTurbines.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400 text-center py-6">
                  未选择风机
                </p>
              ) : (
                <ul>
                  {selectedTurbines.map(id => {
                    const turbine = windTurbines.find(t => t.id === id);
                    return turbine ? (
                      <li key={id} className="text-xs flex justify-between items-center p-3 border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                        <div className="flex items-center">
                          <div className={`w-2 h-2 rounded-full mr-2 bg-${turbine.status === '正常' ? 'green' : turbine.status === '异常' ? 'red' : 'yellow'}-500`}></div>
                          <span className="font-medium text-gray-900 dark:text-white">{turbine.name}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className={`text-xs px-1.5 py-0.5 rounded-full bg-${turbine.status === '正常' ? 'green' : turbine.status === '异常' ? 'red' : 'yellow'}-100 text-${turbine.status === '正常' ? 'green' : turbine.status === '异常' ? 'red' : 'yellow'}-800 dark:bg-${turbine.status === '正常' ? 'green' : turbine.status === '异常' ? 'red' : 'yellow'}-900 dark:text-${turbine.status === '正常' ? 'green' : turbine.status === '异常' ? 'red' : 'yellow'}-200`}>
                            {turbine.status}
                          </span>
                          <button 
                            className="text-red-500 hover:text-red-600 transition-colors p-1 rounded-full hover:bg-red-100 dark:hover:bg-red-900/30"
                            onClick={() => handleTurbineSelect(id)}
                            title="取消选择"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </li>
                    ) : null;
                  })}
                </ul>
              )}
            </div>
          </div>
          
          {/* 航线列表展示区 */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                航线列表
              </h4>
              <div className="relative w-64">
                <div className="flex items-center">
                  <input
                    type="text"
                    placeholder="搜索航线名称..."
                    value={searchRouteTerm}
                    onChange={(e) => setSearchRouteTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white text-sm"
                  />
                  {searchRouteTerm && (
                    <button 
                      className="absolute right-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                      onClick={() => setSearchRouteTerm('')}
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
                <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 pointer-events-none">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                {/* 搜索历史提示 */}
                {searchHistory.length > 0 && !searchRouteTerm && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-10">
                    <div className="p-2 border-b border-gray-200 dark:border-gray-700">
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">搜索历史</p>
                    </div>
                    <ul className="max-h-40 overflow-y-auto">
                      {searchHistory.map((term, index) => (
                        <li key={index}>
                          <button 
                            className="w-full text-left p-2 text-sm text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                            onClick={() => setSearchRouteTerm(term)}
                          >
                            <div className="flex items-center">
                              <svg className="h-3 w-3 mr-2 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16l2.879-2.879m0 0a3 3 0 104.243-4.242 3 3 0 00-4.243 4.242zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              {term}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <div className="p-2 border-t border-gray-200 dark:border-gray-700">
                      <button 
                        className="w-full text-left p-1 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                        onClick={() => {
                          setSearchHistory([]);
                          localStorage.removeItem('searchHistory');
                        }}
                      >
                        清除搜索历史
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th 
                      className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                    >
                      航线名称
                    </th>
                    <th 
                      className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                    >
                      创建时间
                    </th>
                    <th 
                      className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                    >
                      更新时间
                    </th>
                    <th 
                      className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                    >
                      风机数量
                    </th>
                    <th 
                      className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                    >
                      航线长度
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoutes.map((route) => (
                    <tr 
                      key={route.id} 
                      className={`border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-all duration-200 ${highlightedRouteId === route.id ? 'bg-yellow-50 dark:bg-yellow-900/30' : ''}`}
                    >
                      <td className="py-3 px-4 text-sm font-medium text-gray-900 dark:text-white">
                        <span dangerouslySetInnerHTML={{ __html: route.name.replace(new RegExp(debouncedSearchTerm, 'gi'), match => `<span class="bg-yellow-200 dark:bg-yellow-900/30">${match}</span>`) }}></span>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                        {new Date(route.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                        {new Date(route.updatedAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                        {route.waypoints.length}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                        {/* 计算航线长度 */}
                        {calculateRouteLength(route.waypoints.map(wp => [wp.latitude, wp.longitude] as [number, number])).toFixed(2)} m
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex space-x-1.5">
                          <button 
                            className="btn btn-primary btn-sm px-2 py-0.5 text-xs"
                            onClick={() => {
                              setCurrentRoute(route);
                              setIsDetailModalOpen(true);
                            }}
                          >
                            查看
                          </button>
                          <button 
                            className="btn btn-secondary btn-sm px-2 py-0.5 text-xs"
                            onClick={() => {
                              setCurrentRoute(route);
                              setEditRouteName(route.name);
                              setEditRouteDescription(route.description);
                              setIsEditModalOpen(true);
                            }}
                          >
                            编辑
                          </button>
                          <button 
                            className="btn btn-danger btn-sm px-2 py-0.5 text-xs"
                            onClick={() => {
                              setRouteToDelete(route.id);
                              setIsDeleteModalOpen(true);
                            }}
                          >
                            删除
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        
        {/* 保存航线模态框 */}
        {isSaveModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" style={{zIndex: 1000}}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md" style={{zIndex: 1001}}>
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    保存航线
                  </h3>
                  <button 
                    onClick={() => setIsSaveModalOpen(false)}
                    className="text-gray-400 hover:text-gray-500 dark:text-gray-500 dark:hover:text-gray-400"
                  >
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                <form onSubmit={(e) => {
                  e.preventDefault();
                  confirmSaveRoute();
                }}>
                  <div className="space-y-4">
                    {/* 航线名称 */}
                    <div>
                      <label htmlFor="routeName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        航线名称 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="routeName"
                        name="routeName"
                        value={newRouteName}
                        onChange={(e) => setNewRouteName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="请输入航线名称"
                        maxLength={50}
                      />
                    </div>
                    
                    {/* 航线描述 */}
                    <div>
                      <label htmlFor="routeDescription" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        航线描述
                      </label>
                      <textarea
                        id="routeDescription"
                        name="routeDescription"
                        value={newRouteDescription}
                        onChange={(e) => setNewRouteDescription(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="请输入航线描述（可选）"
                        rows={3}
                        maxLength={200}
                      ></textarea>
                    </div>
                  </div>
                  
                  <div className="mt-6 flex justify-end space-x-3">
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={() => setIsSaveModalOpen(false)}
                    >
                      取消
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary"
                    >
                      保存
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
        
        {/* 航线详情模态框 */}
        {isDetailModalOpen && currentRoute && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" style={{zIndex: 1000}}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl overflow-hidden" style={{zIndex: 1001}}>
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    航线详情
                  </h3>
                  <button 
                    onClick={() => setIsDetailModalOpen(false)}
                    className="text-gray-400 hover:text-gray-500 dark:text-gray-500 dark:hover:text-gray-400"
                  >
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* 航线基本信息 */}
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">基本信息</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">航线名称</label>
                        <p className="text-sm text-gray-900 dark:text-white font-medium">{currentRoute.name}</p>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">航线描述</label>
                        <p className="text-sm text-gray-900 dark:text-white">{currentRoute.description || '无描述'}</p>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">创建时间</label>
                        <p className="text-sm text-gray-900 dark:text-white">{new Date(currentRoute.createdAt).toLocaleString()}</p>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">更新时间</label>
                        <p className="text-sm text-gray-900 dark:text-white">{new Date(currentRoute.updatedAt).toLocaleString()}</p>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">风机数量</label>
                        <p className="text-sm text-gray-900 dark:text-white">{currentRoute.waypoints.length}</p>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">航线长度</label>
                        <p className="text-sm text-gray-900 dark:text-white">
                          {calculateRouteLength(currentRoute.waypoints.map(wp => [wp.latitude, wp.longitude] as [number, number])).toFixed(2)} m
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {/* 航线地图可视化 */}
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">航线地图</h4>
                    <div className="h-64 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                      <MapContainer 
                        center={[currentRoute.waypoints[0]?.latitude || 40.8, currentRoute.waypoints[0]?.longitude || 116.2]} 
                        zoom={14} 
                        scrollWheelZoom={true} 
                        className="h-full w-full"
                      >
                        <TileLayer
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        
                        {/* 航线 */}
                        {currentRoute.waypoints.length > 1 && (
                          <Polyline 
                            positions={currentRoute.waypoints.map(wp => [wp.latitude, wp.longitude] as [number, number])} 
                            color="blue" 
                            weight={3} 
                            opacity={0.8} 
                            dashArray={[10, 5]}
                          />
                        )}
                        
                        {/* 航线节点 */}
                        {currentRoute.waypoints.map((waypoint, index) => (
                          <CircleMarker 
                            key={index} 
                            center={[waypoint.latitude, waypoint.longitude] as [number, number]} 
                            radius={6} 
                            color="red" 
                            fillColor="white" 
                            fillOpacity={1} 
                            weight={2}
                          >
                            <Popup minWidth={100} maxWidth={150}>
                              <div className="p-1.5 text-xs">
                                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">节点 {index + 1}</h4>
                                <div className="space-y-0.5">
                                  <p>纬度: {waypoint.latitude.toFixed(4)}</p>
                                  <p>经度: {waypoint.longitude.toFixed(4)}</p>
                                  <p>高度: {waypoint.altitude} m</p>
                                </div>
                              </div>
                            </Popup>
                          </CircleMarker>
                        ))}
                      </MapContainer>
                    </div>
                  </div>
                </div>
                
                <div className="mt-6 flex justify-end">
                  <button 
                    className="btn btn-primary"
                    onClick={() => setIsDetailModalOpen(false)}
                  >
                    返回列表
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* 航线编辑模态框 */}
        {isEditModalOpen && currentRoute && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" style={{zIndex: 1000}}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md" style={{zIndex: 1001}}>
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    编辑航线
                  </h3>
                  <button 
                    onClick={() => setIsEditModalOpen(false)}
                    className="text-gray-400 hover:text-gray-500 dark:text-gray-500 dark:hover:text-gray-400"
                  >
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                <form onSubmit={(e) => {
                  e.preventDefault();
                  // 验证表单
                  if (!editRouteName.trim()) {
                    setErrorMessage('航线名称不能为空');
                    setTimeout(() => setErrorMessage(null), 3000);
                    return;
                  }
                  
                  // 更新航线
                  setRoutes(prev => prev.map(route => {
                    if (route.id === currentRoute.id) {
                      return {
                        ...route,
                        name: editRouteName.trim(),
                        description: editRouteDescription.trim(),
                        updatedAt: new Date().toISOString()
                      };
                    }
                    return route;
                  }));
                  
                  // 显示成功消息
                  setSuccessMessage('航线编辑成功');
                  setTimeout(() => setSuccessMessage(null), 3000);
                  
                  // 关闭模态框
                  setIsEditModalOpen(false);
                }}>
                  <div className="space-y-4">
                    {/* 航线名称 */}
                    <div>
                      <label htmlFor="editRouteName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        航线名称 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="editRouteName"
                        name="editRouteName"
                        value={editRouteName}
                        onChange={(e) => setEditRouteName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="请输入航线名称"
                        maxLength={50}
                      />
                    </div>
                    
                    {/* 航线描述 */}
                    <div>
                      <label htmlFor="editRouteDescription" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        航线描述
                      </label>
                      <textarea
                        id="editRouteDescription"
                        name="editRouteDescription"
                        value={editRouteDescription}
                        onChange={(e) => setEditRouteDescription(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="请输入航线描述（可选）"
                        rows={3}
                        maxLength={200}
                      ></textarea>
                    </div>
                  </div>
                  
                  <div className="mt-6 flex justify-between space-x-3">
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={() => {
                        // 重置表单
                        setEditRouteName(currentRoute.name);
                        setEditRouteDescription(currentRoute.description);
                      }}
                    >
                      重置
                    </button>
                    <div className="flex space-x-3">
                      <button 
                        type="button" 
                        className="btn btn-secondary" 
                        onClick={() => setIsEditModalOpen(false)}
                      >
                        取消
                      </button>
                      <button 
                        type="submit" 
                        className="btn btn-primary"
                      >
                        保存
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
        
        {/* 删除确认模态框 */}
        {isDeleteModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" style={{zIndex: 1000}}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-sm" style={{zIndex: 1001}}>
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    确认删除
                  </h3>
                  <button 
                    onClick={() => setIsDeleteModalOpen(false)}
                    className="text-gray-400 hover:text-gray-500 dark:text-gray-500 dark:hover:text-gray-400"
                  >
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                <p className="text-gray-900 dark:text-white mb-6">
                  确定要删除这条航线吗？此操作不可恢复。
                </p>
                
                <div className="flex justify-end space-x-3">
                  <button 
                    className="btn btn-secondary"
                    onClick={() => setIsDeleteModalOpen(false)}
                  >
                    取消
                  </button>
                  <button 
                    className="btn btn-danger"
                    onClick={() => {
                      if (routeToDelete) {
                        // 执行删除操作
                        setRoutes(prev => prev.filter(route => route.id !== routeToDelete));
                        
                        // 显示成功消息
                        setSuccessMessage('航线删除成功');
                        setTimeout(() => setSuccessMessage(null), 3000);
                        
                        // 关闭模态框
                        setIsDeleteModalOpen(false);
                        setRouteToDelete(null);
                      }
                    }}
                  >
                    确认删除
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}

export default RoutePlanning