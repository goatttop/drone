import React, { useState, useEffect, useRef } from 'react';
import Layout from '../components/Layout';
import { Task, Drone, Route, TaskFormData, BatchImportResult } from '../types/task';
import { hasPermission, logPermissionAction, validatePermission } from '../utils/permission';
import { taskService } from '../services/taskService';

const TaskScheduling: React.FC = () => {
  // 操作权限配置
  const canCreateTask = hasPermission('create_task');
  const canEditTask = hasPermission('edit_task');
  const canDeleteTask = hasPermission('delete_task');
  const canImportTask = hasPermission('import_task');
  
  // 状态管理
  const [tasks, setTasks] = useState<Task[]>([]);

  // 初始化任务数据并订阅变化
  useEffect(() => {
    // 订阅任务数据变化
    const unsubscribe = taskService.subscribe((updatedTasks) => {
      setTasks(updatedTasks);
    });

    // 清理函数
    return () => unsubscribe();
  }, []);
  
  const [drones] = useState<Drone[]>([
    { 
      id: '1', 
      name: '无人机1', 
      model: 'DJI Mavic 3', 
      status: 'available', 
      location: { latitude: 39.9042, longitude: 116.4074, altitude: 0 },
      performance: {
        maxSpeed: 72, // km/h
        maxAltitude: 6000, // m
        batteryLife: 46, // min
        payloadCapacity: 0.5, // kg
        operationalRange: 15 // km
      },
      createdAt: '2025-01-01T00:00:00Z', 
      updatedAt: '2025-01-01T00:00:00Z' 
    },
    { 
      id: '2', 
      name: '无人机2', 
      model: 'DJI Mavic 3 Pro', 
      status: 'available', 
      location: { latitude: 39.9043, longitude: 116.4075, altitude: 0 },
      performance: {
        maxSpeed: 72, // km/h
        maxAltitude: 6000, // m
        batteryLife: 47, // min
        payloadCapacity: 0.5, // kg
        operationalRange: 20 // km
      },
      createdAt: '2025-01-01T00:00:00Z', 
      updatedAt: '2025-01-01T00:00:00Z' 
    },
    { 
      id: '3', 
      name: '无人机3', 
      model: 'DJI Phantom 4 RTK', 
      status: 'available', 
      location: { latitude: 39.9041, longitude: 116.4073, altitude: 0 },
      performance: {
        maxSpeed: 57, // km/h
        maxAltitude: 6000, // m
        batteryLife: 30, // min
        payloadCapacity: 0.1, // kg
        operationalRange: 5 // km
      },
      createdAt: '2025-01-01T00:00:00Z', 
      updatedAt: '2025-01-01T00:00:00Z' 
    },
    { 
      id: '4', 
      name: '无人机4', 
      model: 'DJI Air 3', 
      status: 'busy', 
      location: { latitude: 39.9044, longitude: 116.4076, altitude: 0 },
      performance: {
        maxSpeed: 68, // km/h
        maxAltitude: 6000, // m
        batteryLife: 46, // min
        payloadCapacity: 0.2, // kg
        operationalRange: 18 // km
      },
      createdAt: '2025-01-01T00:00:00Z', 
      updatedAt: '2025-01-01T00:00:00Z' 
    },
  ]);
  
  // 计算两个坐标点之间的距离（haversine公式）
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // 地球半径（km）
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c * 1000; // 转换为米
  };

  // 初始化航线数据
  const initializeRoutes = (): Route[] => {
    const routeWaypoints = [
      [{ latitude: 39.9042, longitude: 116.4074, altitude: 100 }, { latitude: 39.9052, longitude: 116.4084, altitude: 150 }, { latitude: 39.9062, longitude: 116.4094, altitude: 100 }],
      [{ latitude: 39.9043, longitude: 116.4075, altitude: 100 }, { latitude: 39.9053, longitude: 116.4085, altitude: 120 }, { latitude: 39.9063, longitude: 116.4095, altitude: 100 }],
      [{ latitude: 39.9041, longitude: 116.4073, altitude: 100 }, { latitude: 39.9051, longitude: 116.4083, altitude: 130 }, { latitude: 39.9061, longitude: 116.4093, altitude: 100 }],
      [{ latitude: 39.9044, longitude: 116.4076, altitude: 100 }, { latitude: 39.9054, longitude: 116.4086, altitude: 140 }, { latitude: 39.9064, longitude: 116.4096, altitude: 100 }],
      [{ latitude: 39.9045, longitude: 116.4077, altitude: 100 }, { latitude: 39.9055, longitude: 116.4087, altitude: 110 }, { latitude: 39.9065, longitude: 116.4097, altitude: 100 }],
    ];

    return [
      { 
        id: '1', 
        name: '航线1', 
        description: '风机1巡检航线', 
        droneId: '1', 
        startPoint: routeWaypoints[0][0],
        endPoint: routeWaypoints[0][routeWaypoints[0].length - 1],
        waypoints: routeWaypoints[0],
        geospatialInfo: {
          totalDistance: calculateDistance(routeWaypoints[0][0].latitude, routeWaypoints[0][0].longitude, routeWaypoints[0][routeWaypoints[0].length - 1].latitude, routeWaypoints[0][routeWaypoints[0].length - 1].longitude),
          estimatedFlightTime: 5,
          maxAltitude: 150,
          minAltitude: 100,
          boundingBox: {
            north: Math.max(...routeWaypoints[0].map(wp => wp.latitude)),
            south: Math.min(...routeWaypoints[0].map(wp => wp.latitude)),
            east: Math.max(...routeWaypoints[0].map(wp => wp.longitude)),
            west: Math.min(...routeWaypoints[0].map(wp => wp.longitude))
          }
        },
        status: 'active',
        createdAt: '2025-01-01T00:00:00Z', 
        updatedAt: '2025-01-01T00:00:00Z' 
      },
      { 
        id: '2', 
        name: '航线2', 
        description: '风机2巡检航线', 
        droneId: '2', 
        startPoint: routeWaypoints[1][0],
        endPoint: routeWaypoints[1][routeWaypoints[1].length - 1],
        waypoints: routeWaypoints[1],
        geospatialInfo: {
          totalDistance: calculateDistance(routeWaypoints[1][0].latitude, routeWaypoints[1][0].longitude, routeWaypoints[1][routeWaypoints[1].length - 1].latitude, routeWaypoints[1][routeWaypoints[1].length - 1].longitude),
          estimatedFlightTime: 6,
          maxAltitude: 120,
          minAltitude: 100,
          boundingBox: {
            north: Math.max(...routeWaypoints[1].map(wp => wp.latitude)),
            south: Math.min(...routeWaypoints[1].map(wp => wp.latitude)),
            east: Math.max(...routeWaypoints[1].map(wp => wp.longitude)),
            west: Math.min(...routeWaypoints[1].map(wp => wp.longitude))
          }
        },
        status: 'active',
        createdAt: '2025-01-01T00:00:00Z', 
        updatedAt: '2025-01-01T00:00:00Z' 
      },
      { 
        id: '3', 
        name: '航线3', 
        description: '风机3巡检航线', 
        droneId: '3', 
        startPoint: routeWaypoints[2][0],
        endPoint: routeWaypoints[2][routeWaypoints[2].length - 1],
        waypoints: routeWaypoints[2],
        geospatialInfo: {
          totalDistance: calculateDistance(routeWaypoints[2][0].latitude, routeWaypoints[2][0].longitude, routeWaypoints[2][routeWaypoints[2].length - 1].latitude, routeWaypoints[2][routeWaypoints[2].length - 1].longitude),
          estimatedFlightTime: 7,
          maxAltitude: 130,
          minAltitude: 100,
          boundingBox: {
            north: Math.max(...routeWaypoints[2].map(wp => wp.latitude)),
            south: Math.min(...routeWaypoints[2].map(wp => wp.latitude)),
            east: Math.max(...routeWaypoints[2].map(wp => wp.longitude)),
            west: Math.min(...routeWaypoints[2].map(wp => wp.longitude))
          }
        },
        status: 'active',
        createdAt: '2025-01-01T00:00:00Z', 
        updatedAt: '2025-01-01T00:00:00Z' 
      },
      { 
        id: '4', 
        name: '航线4', 
        description: '风机4巡检航线', 
        droneId: '4', 
        startPoint: routeWaypoints[3][0],
        endPoint: routeWaypoints[3][routeWaypoints[3].length - 1],
        waypoints: routeWaypoints[3],
        geospatialInfo: {
          totalDistance: calculateDistance(routeWaypoints[3][0].latitude, routeWaypoints[3][0].longitude, routeWaypoints[3][routeWaypoints[3].length - 1].latitude, routeWaypoints[3][routeWaypoints[3].length - 1].longitude),
          estimatedFlightTime: 8,
          maxAltitude: 140,
          minAltitude: 100,
          boundingBox: {
            north: Math.max(...routeWaypoints[3].map(wp => wp.latitude)),
            south: Math.min(...routeWaypoints[3].map(wp => wp.latitude)),
            east: Math.max(...routeWaypoints[3].map(wp => wp.longitude)),
            west: Math.min(...routeWaypoints[3].map(wp => wp.longitude))
          }
        },
        status: 'active',
        createdAt: '2025-01-01T00:00:00Z', 
        updatedAt: '2025-01-01T00:00:00Z' 
      },
      { 
        id: '5', 
        name: '航线5', 
        description: '风机5巡检航线', 
        droneId: '1', 
        startPoint: routeWaypoints[4][0],
        endPoint: routeWaypoints[4][routeWaypoints[4].length - 1],
        waypoints: routeWaypoints[4],
        geospatialInfo: {
          totalDistance: calculateDistance(routeWaypoints[4][0].latitude, routeWaypoints[4][0].longitude, routeWaypoints[4][routeWaypoints[4].length - 1].latitude, routeWaypoints[4][routeWaypoints[4].length - 1].longitude),
          estimatedFlightTime: 9,
          maxAltitude: 110,
          minAltitude: 100,
          boundingBox: {
            north: Math.max(...routeWaypoints[4].map(wp => wp.latitude)),
            south: Math.min(...routeWaypoints[4].map(wp => wp.latitude)),
            east: Math.max(...routeWaypoints[4].map(wp => wp.longitude)),
            west: Math.min(...routeWaypoints[4].map(wp => wp.longitude))
          }
        },
        status: 'active',
        createdAt: '2025-01-01T00:00:00Z', 
        updatedAt: '2025-01-01T00:00:00Z' 
      },
    ];
  };

  const [routes] = useState<Route[]>(initializeRoutes());
  
  const [selectedDroneId, setSelectedDroneId] = useState<string>('');
  const [filteredRoutes, setFilteredRoutes] = useState<Route[]>([]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formData, setFormData] = useState<TaskFormData>({
    name: '',
    description: '',
    priority: 'medium',
    droneId: '',
    routeId: '',
  });
  
  const [errors, setErrors] = useState<Partial<Record<keyof TaskFormData, string>>>({});
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // 任务管理相关状态
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // 批量导入相关状态
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importResult, setImportResult] = useState<BatchImportResult | null>(null);
  const [importLoading, setImportLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // 分页、排序和搜索相关状态
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<keyof Task>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filteredTasks, setFilteredTasks] = useState<Task[]>(tasks);
  
  // 计算无人机到航线起点的距离
  const calculateDistanceFromDroneToRoute = (drone: Drone, route: Route): number => {
    return calculateDistance(
      drone.location.latitude,
      drone.location.longitude,
      route.startPoint.latitude,
      route.startPoint.longitude
    );
  };

  // 基于地图位置的最优航线推荐功能
  const getRecommendedRoutes = (droneId: string): Route[] => {
    const drone = drones.find(d => d.id === droneId);
    if (!drone) return [];

    // 过滤与无人机匹配且状态活跃的航线
    const matchedRoutes = routes.filter(route => 
      (route.droneId === droneId || route.droneId === '') && route.status === 'active'
    );

    // 根据距离、飞行时间等参数排序航线
    return matchedRoutes.sort((a, b) => {
      // 计算无人机到航线起点的距离
      const distanceA = calculateDistanceFromDroneToRoute(drone, a);
      const distanceB = calculateDistanceFromDroneToRoute(drone, b);

      // 1. 首先考虑无人机到航线起点的距离
      if (distanceA !== distanceB) {
        return distanceA - distanceB; // 距离近的优先
      }

      // 2. 其次考虑航线的预计飞行时间
      if (a.geospatialInfo.estimatedFlightTime !== b.geospatialInfo.estimatedFlightTime) {
        return a.geospatialInfo.estimatedFlightTime - b.geospatialInfo.estimatedFlightTime; // 飞行时间短的优先
      }

      // 3. 最后考虑航线的总距离
      return a.geospatialInfo.totalDistance - b.geospatialInfo.totalDistance; // 距离短的优先
    });
  };

  // 根据所选无人机过滤航线
  useEffect(() => {
    if (selectedDroneId) {
      // 使用智能匹配算法获取推荐航线
      const recommendedRoutes = getRecommendedRoutes(selectedDroneId);
      setFilteredRoutes(recommendedRoutes);
      // 重置航线选择
      setFormData(prev => ({ ...prev, routeId: '' }));
    } else {
      setFilteredRoutes([]);
    }
  }, [selectedDroneId, routes, drones]);

  // 当表单数据中的无人机ID变化时，自动推荐最优航线
  useEffect(() => {
    if (formData.droneId) {
      const recommendedRoutes = getRecommendedRoutes(formData.droneId);
      if (recommendedRoutes.length > 0 && !formData.routeId) {
        // 如果还没有选择航线，自动选择推荐的第一条航线
        setFormData(prev => ({ ...prev, routeId: recommendedRoutes[0].id }));
      }
    }
  }, [formData.droneId]);
  
  // 筛选、排序和分页逻辑
  useEffect(() => {
    // 筛选任务
    let result = [...tasks];
    
    // 搜索筛选
    if (searchTerm) {
      result = result.filter(task => 
        task.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        task.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        task.droneName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        task.routeName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // 排序
    result.sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];
      
      // 处理日期类型
      if (sortField === 'createdAt' || sortField === 'updatedAt') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }
      
      // 处理字符串类型
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }
      
      if (aVal < bVal) {
        return sortOrder === 'asc' ? -1 : 1;
      }
      if (aVal > bVal) {
        return sortOrder === 'asc' ? 1 : -1;
      }
      return 0;
    });
    
    setFilteredTasks(result);
    // 重置到第一页
    setCurrentPage(1);
  }, [tasks, searchTerm, sortField, sortOrder]);
  
  // 计算分页数据
  const totalPages = Math.ceil(filteredTasks.length / pageSize);
  const paginatedTasks = filteredTasks.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  
  // 处理排序
  const handleSort = (field: keyof Task) => {
    if (sortField === field) {
      // 切换排序顺序
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      // 设置新的排序字段和默认排序顺序
      setSortField(field);
      setSortOrder('asc');
    }
  };
  
  // 处理分页
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };
  
  // 处理每页显示数量变化
  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };
  
  // 表单验证
  const validateForm = () => {
    const newErrors: Partial<Record<keyof TaskFormData, string>> = {};
    
    if (!formData.name.trim()) {
      newErrors.name = '任务名称不能为空';
    } else if (formData.name.length > 50) {
      newErrors.name = '任务名称不能超过50个字符';
    }
    
    if (!formData.description.trim()) {
      newErrors.description = '任务描述不能为空';
    } else if (formData.description.length > 500) {
      newErrors.description = '任务描述不能超过500个字符';
    }
    
    if (!formData.droneId) {
      newErrors.droneId = '请选择无人机';
    }
    
    if (!formData.routeId) {
      newErrors.routeId = '请选择航线';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  // 处理表单输入变化
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // 清除对应字段的错误信息
    if (errors[name as keyof TaskFormData]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name as keyof TaskFormData];
        return newErrors;
      });
    }
    
    // 如果是无人机选择，更新selectedDroneId
    if (name === 'droneId') {
      setSelectedDroneId(value);
    }
  };
  
  // 处理任务创建
  const handleCreateTask = async () => {
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    
    try {
      // 模拟API请求延迟
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // 获取无人机和航线名称
      const droneName = drones.find(d => d.id === formData.droneId)?.name || '';
      const routeName = routes.find(r => r.id === formData.routeId)?.name || '';
      
      // 使用taskService创建新任务
      taskService.addTask({
        name: formData.name,
        description: formData.description,
        status: 'pending',
        priority: formData.priority,
        droneId: formData.droneId,
        droneName,
        routeId: formData.routeId,
        routeName,
        progress: 0,
      });
      
      // 重置表单
      setFormData({
        name: '',
        description: '',
        priority: 'medium',
        droneId: '',
        routeId: '',
      });
      setSelectedDroneId('');
      setFilteredRoutes([]);
      
      // 关闭模态框
      setIsCreateModalOpen(false);
      
      // 显示成功消息
      setSuccessMessage('任务创建成功');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      setErrorMessage('任务创建失败，请稍后重试');
      setTimeout(() => setErrorMessage(null), 3000);
    } finally {
      setLoading(false);
    }
  };
  
  // 下载导入模板
  const downloadImportTemplate = () => {
    // CSV模板内容
    const csvContent = `任务名称,任务描述,优先级,无人机ID,航线ID
任务1,描述1,medium,1,1
任务2,描述2,high,2,2
`;
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', '任务导入模板.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  // 解析CSV文件
  const parseCSV = (fileContent: string): Array<Record<string, string>> => {
    const lines = fileContent.split('\n');
    const headers = lines[0].split(',').map(header => header.trim());
    const results: Array<Record<string, string>> = [];
    
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim()) {
        const values = lines[i].split(',').map(value => value.trim());
        const row: Record<string, string> = {};
        
        headers.forEach((header, index) => {
          row[header] = values[index] || '';
        });
        
        results.push(row);
      }
    }
    
    return results;
  };
  
  // 验证导入数据
  const validateImportData = (data: Array<Record<string, string>>) => {
    const errors: Array<{ row: number; error: string }> = [];
    const validData: TaskFormData[] = [];
    
    data.forEach((row, index) => {
      const rowErrors: string[] = [];
      
      // 验证任务名称
      if (!row['任务名称']?.trim()) {
        rowErrors.push('任务名称不能为空');
      } else if (row['任务名称'].length > 50) {
        rowErrors.push('任务名称不能超过50个字符');
      }
      
      // 验证任务描述
      if (!row['任务描述']?.trim()) {
        rowErrors.push('任务描述不能为空');
      } else if (row['任务描述'].length > 500) {
        rowErrors.push('任务描述不能超过500个字符');
      }
      
      // 验证优先级
      const priorityMap: Record<string, 'high' | 'medium' | 'low'> = {
        '高': 'high',
        '中': 'medium',
        '低': 'low',
        'high': 'high',
        'medium': 'medium',
        'low': 'low',
      };
      
      if (!row['优先级'] || !priorityMap[row['优先级']]) {
        rowErrors.push('优先级必须为高、中或低');
      }
      
      // 验证无人机ID
      if (!row['无人机ID']) {
        rowErrors.push('无人机ID不能为空');
      } else if (!drones.some(drone => drone.id === row['无人机ID'])) {
        rowErrors.push('无人机ID不存在');
      }
      
      // 验证航线ID
      if (!row['航线ID']) {
        rowErrors.push('航线ID不能为空');
      } else if (!routes.some(route => route.id === row['航线ID'])) {
        rowErrors.push('航线ID不存在');
      }
      
      // 验证航线是否属于所选无人机
      const droneId = row['无人机ID'];
      const routeId = row['航线ID'];
      if (droneId && routeId) {
        const route = routes.find(r => r.id === routeId);
        if (route && route.droneId !== droneId) {
          rowErrors.push('航线不属于所选无人机');
        }
      }
      
      if (rowErrors.length > 0) {
        errors.push({ row: index + 2, error: rowErrors.join(', ') });
      } else {
        validData.push({
          name: row['任务名称'].trim(),
          description: row['任务描述'].trim(),
          priority: priorityMap[row['优先级']],
          droneId: row['无人机ID'],
          routeId: row['航线ID'],
        });
      }
    });
    
    return { validData, errors };
  };
  
  // 处理文件选择
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // 检查文件类型
    if (!file.name.endsWith('.csv') && !file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      setErrorMessage('请选择CSV或Excel文件');
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      setImportLoading(true);
      setImportResult(null);
      
      try {
        const content = event.target?.result as string;
        let parsedData: Array<Record<string, string>> = [];
        
        if (file.name.endsWith('.csv')) {
          parsedData = parseCSV(content);
        } else {
          // 简单处理Excel文件（仅支持CSV格式）
          setErrorMessage('当前仅支持CSV格式文件');
          setTimeout(() => setErrorMessage(null), 3000);
          setImportLoading(false);
          return;
        }
        
        // 验证数据
        const { validData, errors } = validateImportData(parsedData);
        
        // 执行批量导入
        const importedTasks: Task[] = [];
        
        for (const data of validData) {
          const drone = drones.find(d => d.id === data.droneId);
          const route = routes.find(r => r.id === data.routeId);
          
          if (drone && route) {
            // 使用taskService添加导入的任务
            const importedTask = await taskService.addTask({
              name: data.name,
              description: data.description,
              status: 'pending',
              priority: data.priority,
              droneId: data.droneId,
              droneName: drone.name,
              routeId: data.routeId,
              routeName: route.name,
              progress: 0,
            });
            importedTasks.push(importedTask);
          }
        }
        
        // 设置导入结果
        setImportResult({
          successCount: importedTasks.length,
          failureCount: errors.length,
          errors,
        });
        
        // 显示成功消息
        if (importedTasks.length > 0) {
          setSuccessMessage(`成功导入${importedTasks.length}条任务`);
          setTimeout(() => setSuccessMessage(null), 3000);
        }
        
        if (errors.length > 0) {
          setErrorMessage(`导入失败${errors.length}条任务，请查看导入结果`);
          setTimeout(() => setErrorMessage(null), 3000);
        }
        
      } catch (error) {
        setErrorMessage('文件解析失败，请检查文件格式');
        setTimeout(() => setErrorMessage(null), 3000);
      } finally {
        setImportLoading(false);
      }
    };
    
    reader.readAsText(file);
  };
  
  // 打开文件选择对话框
  const openFileDialog = () => {
    fileInputRef.current?.click();
  };
  
  // 重置文件输入
  const resetFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  // 关闭导入模态框
  const closeImportModal = () => {
    setIsImportModalOpen(false);
    setImportResult(null);
    resetFileInput();
  };
  
  // 查看任务详情
  const viewTask = (task: Task) => {
    setSelectedTask(task);
    setIsViewModalOpen(true);
  };
  
  // 编辑任务
  const editTask = (task: Task) => {
    setSelectedTask(task);
    setFormData({
      name: task.name,
      description: task.description,
      priority: task.priority,
      droneId: task.droneId,
      routeId: task.routeId,
    });
    setSelectedDroneId(task.droneId);
    setIsEditModalOpen(true);
  };
  
  // 处理任务更新
  const handleUpdateTask = async () => {
    if (!selectedTask) return;
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    
    try {
      // 模拟API请求延迟
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // 获取无人机和航线名称
      const droneName = drones.find(d => d.id === formData.droneId)?.name || '';
      const routeName = routes.find(r => r.id === formData.routeId)?.name || '';
      
      // 使用taskService更新任务
      taskService.updateTask(selectedTask.id, {
        name: formData.name,
        description: formData.description,
        priority: formData.priority,
        droneId: formData.droneId,
        droneName,
        routeId: formData.routeId,
        routeName,
      });
      
      // 重置表单
      setFormData({
        name: '',
        description: '',
        priority: 'medium',
        droneId: '',
        routeId: '',
      });
      setSelectedDroneId('');
      setFilteredRoutes([]);
      setSelectedTask(null);
      
      // 关闭模态框
      setIsEditModalOpen(false);
      
      // 显示成功消息
      setSuccessMessage('任务更新成功');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      setErrorMessage('任务更新失败，请稍后重试');
      setTimeout(() => setErrorMessage(null), 3000);
    } finally {
      setLoading(false);
    }
  };
  
  // 确认删除任务
  const confirmDeleteTask = (task: Task) => {
    setSelectedTask(task);
    setIsDeleteModalOpen(true);
  };
  
  // 处理任务删除
  const handleDeleteTask = async () => {
    if (!selectedTask) return;
    
    // 根据任务状态验证不同的权限
    const isHistoryTask = selectedTask.status === 'completed' || selectedTask.status === 'error';
    const requiredPermission = isHistoryTask ? 'delete_history_task' : 'delete_task';
    const permissionName = isHistoryTask ? '删除历史任务' : '删除任务';
    
    // 验证权限
    if (!validatePermission(requiredPermission, 'delete', `task_${selectedTask.id}`)) {
      setErrorMessage(`您没有${permissionName}的权限`);
      setTimeout(() => setErrorMessage(null), 3000);
      return;
    }
    
    setLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    
    try {
      // 模拟API请求延迟
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // 使用taskService删除任务
      const success = await taskService.deleteTask(selectedTask.id);
      
      if (success) {
        // 关闭模态框
        setIsDeleteModalOpen(false);
        setSelectedTask(null);
        
        // 显示成功消息
        setSuccessMessage(`${permissionName}成功`);
        setTimeout(() => setSuccessMessage(null), 3000);
        
        // 记录成功日志
        logPermissionAction('delete', `task_${selectedTask.id}`, true, `${permissionName}: ${selectedTask.name}`);
      } else {
        throw new Error('任务不存在');
      }
    } catch (error) {
      setErrorMessage(`${permissionName}失败，请稍后重试`);
      setTimeout(() => setErrorMessage(null), 3000);
      
      // 记录失败日志
      logPermissionAction('delete', `task_${selectedTask.id}`, false, `${permissionName}失败: ${selectedTask.name}`);
    } finally {
      setLoading(false);
    }
  };

  // 开始任务
  const handleStartTask = async (task: Task) => {
    setLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    
    try {
      // 模拟API请求延迟
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // 使用taskService开始任务
      const updatedTask = await taskService.startTask(task.id);
      
      if (updatedTask) {
        setSuccessMessage('任务已开始执行');
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        throw new Error('任务无法开始');
      }
    } catch (error) {
      setErrorMessage('任务开始失败，请稍后重试');
      setTimeout(() => setErrorMessage(null), 3000);
    } finally {
      setLoading(false);
    }
  };

  // 完成任务
  const handleCompleteTask = async (task: Task) => {
    setLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    
    try {
      // 模拟API请求延迟
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // 使用taskService完成任务
      const updatedTask = await taskService.completeTask(task.id);
      
      if (updatedTask) {
        setSuccessMessage('任务已成功完成');
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        throw new Error('任务无法完成');
      }
    } catch (error) {
      setErrorMessage('任务完成失败，请稍后重试');
      setTimeout(() => setErrorMessage(null), 3000);
    } finally {
      setLoading(false);
    }
  };

  // 标记任务为异常
  const handleErrorTask = async (task: Task) => {
    setLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    
    try {
      // 模拟API请求延迟
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // 使用taskService将任务标记为异常
      const updatedTask = await taskService.errorTask(task.id);
      
      if (updatedTask) {
        setSuccessMessage('任务已标记为异常');
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        throw new Error('任务无法标记为异常');
      }
    } catch (error) {
      setErrorMessage('标记任务异常失败，请稍后重试');
      setTimeout(() => setErrorMessage(null), 3000);
    } finally {
      setLoading(false);
    }
  };

  // 恢复异常任务
  const handleRecoverTask = async (task: Task) => {
    setLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    
    try {
      // 模拟API请求延迟
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // 使用taskService恢复异常任务
      const updatedTask = await taskService.recoverTask(task.id);
      
      if (updatedTask) {
        setSuccessMessage('任务已恢复为待执行状态');
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        throw new Error('任务无法恢复');
      }
    } catch (error) {
      setErrorMessage('恢复任务失败，请稍后重试');
      setTimeout(() => setErrorMessage(null), 3000);
    } finally {
      setLoading(false);
    }
  };
  
  // 关闭详情模态框
  const closeViewModal = () => {
    setIsViewModalOpen(false);
    setSelectedTask(null);
  };
  
  // 关闭编辑模态框
  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setSelectedTask(null);
    setFormData({
      name: '',
      description: '',
      priority: 'medium',
      droneId: '',
      routeId: '',
    });
    setSelectedDroneId('');
    setFilteredRoutes([]);
    setErrors({});
  };
  
  // 关闭删除模态框
  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setSelectedTask(null);
  };
  
  // 获取优先级样式
  const getPriorityStyle = (priority: Task['priority']) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };
  
  // 获取状态样式
  const getStatusStyle = (status: Task['status']) => {
    switch (status) {
      case 'pending':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'running':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'completed':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'error':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* 页面标题和操作按钮 */}
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            无人机任务调度管理
          </h2>
          <div className="flex space-x-3">
            {canCreateTask && (
              <button className="btn btn-primary" 
                onClick={() => setIsCreateModalOpen(true)}
              >
                + 新建任务
              </button>
            )}
            {canImportTask && (
              <button className="btn btn-secondary" onClick={() => setIsImportModalOpen(true)}>
                批量导入
              </button>
            )}
          </div>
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

        {/* 搜索区域 */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 dark:shadow-gray-700/30 transition-all duration-300 hover:shadow-md">
          <div className="relative">
            <input
              type="text"
              placeholder="搜索任务名称、描述、无人机或航线..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-all duration-200"
            />
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        </div>

        {/* 任务列表 */}
        <div className="card overflow-hidden shadow-sm dark:shadow-gray-700/30 transition-all duration-300 hover:shadow-md">
          {/* 表格容器 */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th 
                    className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                    onClick={() => handleSort('name')}
                  >
                    任务名称
                    {sortField === 'name' && (
                      <span className="ml-1">
                        {sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </th>
                  <th 
                    className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                    onClick={() => handleSort('priority')}
                  >
                    优先级
                    {sortField === 'priority' && (
                      <span className="ml-1">
                        {sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </th>
                  <th 
                    className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                    onClick={() => handleSort('droneName')}
                  >
                    分配无人机
                    {sortField === 'droneName' && (
                      <span className="ml-1">
                        {sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </th>
                  <th 
                    className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                    onClick={() => handleSort('routeName')}
                  >
                    航线名称
                    {sortField === 'routeName' && (
                      <span className="ml-1">
                        {sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </th>
                  <th 
                    className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                    onClick={() => handleSort('createdAt')}
                  >
                    创建时间
                    {sortField === 'createdAt' && (
                      <span className="ml-1">
                        {sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </th>
                  <th 
                    className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white"
                    onClick={() => handleSort('status')}
                  >
                    状态
                    {sortField === 'status' && (
                      <span className="ml-1">
                        {sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedTasks.map((task) => (
                  <tr key={task.id} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="py-3 px-4 text-sm font-medium text-gray-900 dark:text-white">
                      {task.name}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityStyle(task.priority)}`}>
                        {task.priority === 'high' ? '高' : task.priority === 'medium' ? '中' : '低'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                      {task.droneName}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                      {task.routeName}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                      {new Date(task.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusStyle(task.status)}`}>
                        {task.status === 'pending' ? '待执行' : task.status === 'running' ? '执行中' : task.status === 'completed' ? '已完成' : '异常'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {/* 查看按钮 - 最常用，始终显示 */}
                        <button 
                          className="btn btn-primary btn-sm px-3 py-1 text-xs flex items-center gap-1"
                          onClick={() => viewTask(task)}
                          title="查看任务详情"
                        >
                          <span>👁️</span>
                          <span className="hidden sm:inline">查看</span>
                        </button>
                        
                        {/* 智能操作按钮组 - 根据任务状态动态显示 */}
                        {canEditTask && (
                          <>
                            {/* 待执行任务：开始 */}
                            {task.status === 'pending' && (
                              <button 
                                className="btn btn-success btn-sm px-3 py-1 text-xs flex items-center gap-1"
                                onClick={() => handleStartTask(task)}
                                title="开始任务"
                              >
                                <span>▶️</span>
                                <span className="hidden sm:inline">开始</span>
                              </button>
                            )}
                            
                            {/* 执行中任务：完成 */}
                            {task.status === 'running' && (
                              <button 
                                className="btn btn-success btn-sm px-3 py-1 text-xs flex items-center gap-1"
                                onClick={() => handleCompleteTask(task)}
                                title="完成任务"
                              >
                                <span>✅</span>
                                <span className="hidden sm:inline">完成</span>
                              </button>
                            )}
                            
                            {/* 异常任务：恢复 */}
                            {task.status === 'error' && (
                              <button 
                                className="btn btn-primary btn-sm px-3 py-1 text-xs flex items-center gap-1"
                                onClick={() => handleRecoverTask(task)}
                                title="恢复任务"
                              >
                                <span>🔄</span>
                                <span className="hidden sm:inline">恢复</span>
                              </button>
                            )}
                          </>
                        )}
                        
                        {/* 更多操作下拉菜单 */}
                        <div className="relative">
                          <button 
                            className="btn btn-secondary btn-sm px-3 py-1 text-xs flex items-center gap-1"
                            onClick={() => {
                              const dropdown = document.getElementById(`dropdown-${task.id}`);
                              if (dropdown) {
                                dropdown.classList.toggle('hidden');
                              }
                            }}
                            title="更多操作"
                          >
                            <span>⋮</span>
                            <span className="hidden sm:inline">更多</span>
                          </button>
                          
                          {/* 下拉菜单内容 */}
                          <div 
                            id={`dropdown-${task.id}`} 
                            className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 shadow-lg rounded-md py-1 z-10 hidden border border-gray-200 dark:border-gray-700"
                          >
                            {/* 根据任务状态显示的操作 */}
                            {canEditTask && (
                              <>
                                {/* 标记为异常 - 对所有状态可见 */}
                                <button 
                                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                                  onClick={() => {
                                    handleErrorTask(task);
                                    const dropdown = document.getElementById(`dropdown-${task.id}`);
                                    if (dropdown) {
                                      dropdown.classList.add('hidden');
                                    }
                                  }}
                                >
                                  <span>⚠️</span>
                                  <span>标记异常</span>
                                </button>
                                
                                {/* 编辑按钮 */}
                                <button 
                                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                                  onClick={() => {
                                    editTask(task);
                                    const dropdown = document.getElementById(`dropdown-${task.id}`);
                                    if (dropdown) {
                                      dropdown.classList.add('hidden');
                                    }
                                  }}
                                >
                                  <span>✏️</span>
                                  <span>编辑</span>
                                </button>
                              </>
                            )}
                            
                            {/* 删除按钮 */}
                            {canDeleteTask && (
                              <>
                                <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                                <button 
                                  className="block w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                                  onClick={() => {
                                    confirmDeleteTask(task);
                                    const dropdown = document.getElementById(`dropdown-${task.id}`);
                                    if (dropdown) {
                                      dropdown.classList.add('hidden');
                                    }
                                  }}
                                >
                                  <span>🗑️</span>
                                  <span>删除</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* 分页控件 */}
          {totalPages > 1 && (
            <div className="bg-white dark:bg-gray-800 px-4 py-3 flex items-center justify-between border-t border-gray-200 dark:border-gray-700 sm:px-6">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  上一页
                </button>
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  下一页
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700 dark:text-gray-400">
                    显示第 <span className="font-medium">{currentPage}</span> 页，共 <span className="font-medium">{totalPages}</span> 页
                    （总共 <span className="font-medium">{filteredTasks.length}</span> 条记录）
                  </p>
                </div>
                <div>
                  <div className="flex items-center space-x-4">
                    {/* 每页显示数量 */}
                    <div className="flex items-center">
                      <label className="text-sm text-gray-700 dark:text-gray-400 mr-2">每页显示：</label>
                      <select
                        value={pageSize}
                        onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                        className="text-sm px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      >
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                      </select>
                    </div>
                    
                    {/* 页码按钮 */}
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handlePageChange(1)}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-2 py-1 rounded-md text-sm font-medium text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        首页
                      </button>
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-2 py-1 rounded-md text-sm font-medium text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        上一页
                      </button>
                      
                      {/* 页码范围 */}
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum: number;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }
                        
                        return (
                          <button
                            key={pageNum}
                            onClick={() => handlePageChange(pageNum)}
                            className={`relative inline-flex items-center px-3 py-1 rounded-md text-sm font-medium ${currentPage === pageNum 
                              ? 'bg-blue-50 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 border border-blue-300 dark:border-blue-700' 
                              : 'text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                      
                      {totalPages > 5 && (
                        <span className="px-2 py-1 text-sm text-gray-500 dark:text-gray-400">...</span>
                      )}
                      
                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="relative inline-flex items-center px-2 py-1 rounded-md text-sm font-medium text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        下一页
                      </button>
                      <button
                        onClick={() => handlePageChange(totalPages)}
                        disabled={currentPage === totalPages}
                        className="relative inline-flex items-center px-2 py-1 rounded-md text-sm font-medium text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        末页
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* 新建任务模态框 */}
        {isCreateModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    新建任务
                  </h3>
                  <button 
                    onClick={() => setIsCreateModalOpen(false)}
                    className="text-gray-400 hover:text-gray-500 dark:text-gray-500 dark:hover:text-gray-400"
                  >
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                <form onSubmit={(e) => {
                  e.preventDefault();
                  handleCreateTask();
                }}>
                  <div className="space-y-4">
                    {/* 任务名称 */}
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        任务名称 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.name ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
                        placeholder="请输入任务名称"
                        maxLength={50}
                      />
                      {errors.name && (
                        <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.name}</p>
                      )}
                    </div>
                    
                    {/* 任务描述 */}
                    <div>
                      <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        任务描述 <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        id="description"
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.description ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
                        placeholder="请输入任务描述"
                        rows={4}
                        maxLength={500}
                      ></textarea>
                      {errors.description && (
                        <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.description}</p>
                      )}
                    </div>
                    
                    {/* 优先级 */}
                    <div>
                      <label htmlFor="priority" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        优先级 <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="priority"
                        name="priority"
                        value={formData.priority}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      >
                        <option value="high">高</option>
                        <option value="medium">中</option>
                        <option value="low">低</option>
                      </select>
                    </div>
                    
                    {/* 无人机选择 */}
                    <div>
                      <label htmlFor="droneId" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        无人机选择 <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="droneId"
                        name="droneId"
                        value={formData.droneId}
                        onChange={handleInputChange}
                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.droneId ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
                      >
                        <option value="">请选择无人机</option>
                        {drones.map(drone => (
                          <option key={drone.id} value={drone.id}>
                            {drone.name} ({drone.model})
                          </option>
                        ))}
                      </select>
                      {errors.droneId && (
                        <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.droneId}</p>
                      )}
                    </div>
                    
                    {/* 航线选择 */}
                    <div>
                      <label htmlFor="routeId" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        航线选择 <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="routeId"
                        name="routeId"
                        value={formData.routeId}
                        onChange={handleInputChange}
                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.routeId ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
                        disabled={!selectedDroneId}
                      >
                        <option value="">请选择航线</option>
                        {filteredRoutes.map(route => (
                          <option key={route.id} value={route.id}>
                            {route.name}
                          </option>
                        ))}
                      </select>
                      {errors.routeId && (
                        <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.routeId}</p>
                      )}
                      {!selectedDroneId && (
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">请先选择无人机</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="mt-6 flex justify-end space-x-3">
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={() => setIsCreateModalOpen(false)}
                      disabled={loading}
                    >
                      取消
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary"
                      disabled={loading}
                    >
                      {loading ? '提交中...' : '提交'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
        
        {/* 批量导入模态框 */}
        {isImportModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    批量导入任务
                  </h3>
                  <button 
                    onClick={closeImportModal}
                    className="text-gray-400 hover:text-gray-500 dark:text-gray-500 dark:hover:text-gray-400"
                  >
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                {/* 模板下载 */}
                <div className="mb-6">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    请下载导入模板，填写数据后导入：
                  </p>
                  <button 
                    onClick={downloadImportTemplate}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200"
                  >
                    <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    下载CSV模板
                  </button>
                </div>
                
                {/* 文件上传区域 */}
                <div className="mb-6">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    选择要导入的CSV或Excel文件：
                  </p>
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center">
                    {importLoading ? (
                      <div className="flex flex-col items-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
                        <p className="text-gray-600 dark:text-gray-400">文件解析中...</p>
                      </div>
                    ) : (
                      <div>
                        <svg className="h-12 w-12 text-gray-400 dark:text-gray-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        <p className="text-gray-600 dark:text-gray-400 mb-4">
                          拖拽文件到此处或
                        </p>
                        <button 
                          onClick={openFileDialog}
                          className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200"
                        >
                          选择文件
                        </button>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                          支持CSV和Excel文件，文件大小不超过5MB
                        </p>
                      </div>
                    )}
                    {/* 隐藏的文件输入 */}
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept=".csv,.xlsx,.xls"
                      className="hidden"
                    />
                  </div>
                </div>
                
                {/* 导入结果 */}
                {importResult && (
                  <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">导入结果</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">成功数量：</p>
                        <p className="text-xl font-semibold text-green-600 dark:text-green-400">{importResult.successCount}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">失败数量：</p>
                        <p className="text-xl font-semibold text-red-600 dark:text-red-400">{importResult.failureCount}</p>
                      </div>
                    </div>
                    
                    {/* 错误信息 */}
                    {importResult.errors.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white mb-2">错误详情：</p>
                        <div className="max-h-40 overflow-y-auto">
                          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-600">
                            <thead className="bg-gray-100 dark:bg-gray-700">
                              <tr>
                                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">行号</th>
                                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">错误信息</th>
                              </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-600">
                              {importResult.errors.map((error, index) => (
                                <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                  <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{error.row}</td>
                                  <td className="px-3 py-2 whitespace-nowrap text-sm text-red-500 dark:text-red-400">{error.error}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                <div className="mt-6 flex justify-end">
                  <button 
                    onClick={closeImportModal}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200"
                    disabled={importLoading}
                  >
                    关闭
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* 查看任务详情模态框 */}
        {isViewModalOpen && selectedTask && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    任务详情
                  </h3>
                  <button 
                    onClick={closeViewModal}
                    className="text-gray-400 hover:text-gray-500 dark:text-gray-500 dark:hover:text-gray-400"
                  >
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">任务名称</p>
                      <p className="text-lg font-medium text-gray-900 dark:text-white">{selectedTask.name}</p>
                    </div>
                    
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">优先级</p>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityStyle(selectedTask.priority)}`}>
                        {selectedTask.priority === 'high' ? '高' : selectedTask.priority === 'medium' ? '中' : '低'}
                      </span>
                    </div>
                  </div>
                  
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">任务描述</p>
                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{selectedTask.description}</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">分配无人机</p>
                      <p className="text-gray-700 dark:text-gray-300">{selectedTask.droneName}</p>
                    </div>
                    
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">航线名称</p>
                      <p className="text-gray-700 dark:text-gray-300">{selectedTask.routeName}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">创建时间</p>
                      <p className="text-gray-700 dark:text-gray-300">{new Date(selectedTask.createdAt).toLocaleString()}</p>
                    </div>
                    
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">更新时间</p>
                      <p className="text-gray-700 dark:text-gray-300">{new Date(selectedTask.updatedAt).toLocaleString()}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">状态</p>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusStyle(selectedTask.status)}`}>
                        {selectedTask.status === 'pending' ? '待执行' : selectedTask.status === 'running' ? '执行中' : selectedTask.status === 'completed' ? '已完成' : '异常'}
                      </span>
                    </div>
                    
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">进度</p>
                      <div className="flex items-center">
                        <div className="w-32 bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 mr-2">
                          <div 
                            className={`h-2.5 rounded-full ${selectedTask.status === 'completed' ? 'bg-green-500' : selectedTask.status === 'error' ? 'bg-red-500' : 'bg-blue-500'}`}
                            style={{ width: `${selectedTask.progress}%` }}
                          ></div>
                        </div>
                        <span className="text-sm text-gray-700 dark:text-gray-300">{selectedTask.progress}%</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="mt-6 flex justify-end">
                  <button 
                    onClick={closeViewModal}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200"
                  >
                    关闭
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* 编辑任务模态框 */}
        {isEditModalOpen && selectedTask && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    编辑任务
                  </h3>
                  <button 
                    onClick={closeEditModal}
                    className="text-gray-400 hover:text-gray-500 dark:text-gray-500 dark:hover:text-gray-400"
                  >
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                <form onSubmit={(e) => {
                  e.preventDefault();
                  handleUpdateTask();
                }}>
                  <div className="space-y-4">
                    {/* 任务名称 */}
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        任务名称 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.name ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
                        placeholder="请输入任务名称"
                        maxLength={50}
                      />
                      {errors.name && (
                        <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.name}</p>
                      )}
                    </div>
                    
                    {/* 任务描述 */}
                    <div>
                      <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        任务描述 <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        id="description"
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.description ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
                        placeholder="请输入任务描述"
                        rows={4}
                        maxLength={500}
                      ></textarea>
                      {errors.description && (
                        <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.description}</p>
                      )}
                    </div>
                    
                    {/* 优先级 */}
                    <div>
                      <label htmlFor="priority" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        优先级 <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="priority"
                        name="priority"
                        value={formData.priority}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      >
                        <option value="high">高</option>
                        <option value="medium">中</option>
                        <option value="low">低</option>
                      </select>
                    </div>
                    
                    {/* 无人机选择 */}
                    <div>
                      <label htmlFor="droneId" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        无人机选择 <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="droneId"
                        name="droneId"
                        value={formData.droneId}
                        onChange={handleInputChange}
                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.droneId ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
                      >
                        <option value="">请选择无人机</option>
                        {drones.map(drone => (
                          <option key={drone.id} value={drone.id}>
                            {drone.name} ({drone.model})
                          </option>
                        ))}
                      </select>
                      {errors.droneId && (
                        <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.droneId}</p>
                      )}
                    </div>
                    
                    {/* 航线选择 */}
                    <div>
                      <label htmlFor="routeId" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        航线选择 <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="routeId"
                        name="routeId"
                        value={formData.routeId}
                        onChange={handleInputChange}
                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.routeId ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}`}
                        disabled={!selectedDroneId}
                      >
                        <option value="">请选择航线</option>
                        {filteredRoutes.map(route => (
                          <option key={route.id} value={route.id}>
                            {route.name}
                          </option>
                        ))}
                      </select>
                      {errors.routeId && (
                        <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.routeId}</p>
                      )}
                      {!selectedDroneId && (
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">请先选择无人机</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="mt-6 flex justify-end space-x-3">
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={closeEditModal}
                      disabled={loading}
                    >
                      取消
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary"
                      disabled={loading}
                    >
                      {loading ? '更新中...' : '更新'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
        
        {/* 删除任务确认模态框 */}
        {isDeleteModalOpen && selectedTask && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    确认删除
                  </h3>
                  <button 
                    onClick={closeDeleteModal}
                    className="text-gray-400 hover:text-gray-500 dark:text-gray-500 dark:hover:text-gray-400"
                  >
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                <div className="mb-6">
                  <p className="text-gray-600 dark:text-gray-400 mb-2">
                    您确定要删除任务 <span className="font-medium text-gray-900 dark:text-white">{selectedTask.name}</span> 吗？
                  </p>
                  <p className="text-sm text-red-500 dark:text-red-400">
                    此操作不可恢复，请谨慎操作。
                  </p>
                </div>
                
                <div className="flex justify-end space-x-3">
                  <button 
                    onClick={closeDeleteModal}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200"
                    disabled={loading}
                  >
                    取消
                  </button>
                  <button 
                    onClick={handleDeleteTask}
                    className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-all duration-200"
                    disabled={loading}
                  >
                    {loading ? '删除中...' : '删除'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default TaskScheduling;