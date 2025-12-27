// 无人机类型定义
export interface Drone {
  id: string;
  name: string;
  model: string;
  status: 'available' | 'busy' | 'maintenance';
  // 位置信息
  location: {
    latitude: number;
    longitude: number;
    altitude: number;
  };
  // 性能参数
  performance: {
    maxSpeed: number; // 最大速度（km/h）
    maxAltitude: number; // 最大飞行高度（m）
    batteryLife: number; // 电池寿命（min）
    payloadCapacity: number; // 有效载荷（kg）
    operationalRange: number; // 操作范围（km）
  };
  createdAt: string;
  updatedAt: string;
}

// 航线类型定义
export interface Route {
  id: string;
  name: string;
  description: string;
  droneId: string;
  // 起点和终点
  startPoint: {
    latitude: number;
    longitude: number;
    altitude: number;
  };
  endPoint: {
    latitude: number;
    longitude: number;
    altitude: number;
  };
  waypoints: Array<{
    latitude: number;
    longitude: number;
    altitude: number;
  }>;
  // 航线地理信息
  geospatialInfo: {
    totalDistance: number; // 总距离（m）
    estimatedFlightTime: number; // 预计飞行时间（min）
    maxAltitude: number; // 最大飞行高度（m）
    minAltitude: number; // 最小飞行高度（m）
    // 航线覆盖区域
    boundingBox: {
      north: number;
      south: number;
      east: number;
      west: number;
    };
  };
  // 航线状态
  status: 'active' | 'inactive' | 'maintenance';
  createdAt: string;
  updatedAt: string;
}

// 任务类型定义
export interface Task {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  priority: 'high' | 'medium' | 'low';
  createdAt: string;
  updatedAt: string;
  droneId: string;
  droneName: string;
  routeId: string;
  routeName: string;
  progress: number;
}

// 任务表单数据类型
export interface TaskFormData {
  name: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  droneId: string;
  routeId: string;
}

// 批量导入结果类型
export interface BatchImportResult {
  successCount: number;
  failureCount: number;
  errors: Array<{
    row: number;
    error: string;
  }>;
}
