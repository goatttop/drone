import { Equipment, HistoricalPerformance, Alert } from '../pages/EquipmentDetail';

// 设备数据存储键名
const STORAGE_KEY = 'equipmentData';

// 风机型号为GW155-4.5MW，额定功率4.5MW = 4500kW
const ratedPower = 4500;

// 正常运行范围
const normalWindSpeed = { min: 3, max: 25 };
const normalRotorSpeed = { min: 10, max: 20 };
const normalTemperature = { min: 20, max: 50 };
const normalVibration = { min: 0.1, max: 0.8 };

// 初始设备数据
const initialEquipmentData: Record<string, Equipment> = {
  '风机1': {
    id: 'fan-1',
    name: '风机1',
    type: '风力发电机',
    model: 'GW155-4.5MW',
    manufacturer: '金风科技',
    commissionDate: '2020-05-15',
    status: '正常',
    powerOutput: 4250,
    windSpeed: 8.5,
    rotorSpeed: 16.2,
    temperature: 42,
    vibration: 0.35,
    historicalPerformance: [
      { date: '2023-05-01', power: 4300 },
      { date: '2023-05-02', power: 4200 },
      { date: '2023-05-03', power: 4100 },
      { date: '2023-05-04', power: 4400 },
      { date: '2023-05-05', power: 4250 },
    ],
    alerts: [],
  },
  '风机2': {
    id: 'fan-2',
    name: '风机2',
    type: '风力发电机',
    model: 'GW155-4.5MW',
    manufacturer: '金风科技',
    commissionDate: '2020-05-20',
    status: '正常',
    powerOutput: 4320,
    windSpeed: 9.2,
    rotorSpeed: 17.1,
    temperature: 43,
    vibration: 0.32,
    historicalPerformance: [
      { date: '2023-05-01', power: 4350 },
      { date: '2023-05-02', power: 4280 },
      { date: '2023-05-03', power: 4150 },
      { date: '2023-05-04', power: 4420 },
      { date: '2023-05-05', power: 4320 },
    ],
    alerts: [],
  },
  '风机3': {
    id: 'fan-3',
    name: '风机3',
    type: '风力发电机',
    model: 'GW155-4.5MW',
    manufacturer: '金风科技',
    commissionDate: '2020-05-25',
    status: '异常',
    powerOutput: 0,
    windSpeed: 7.8,
    rotorSpeed: 0,
    temperature: 58,
    vibration: 1.2,
    historicalPerformance: [
      { date: '2023-05-01', power: 4280 },
      { date: '2023-05-02', power: 4190 },
      { date: '2023-05-03', power: 0 },
      { date: '2023-05-04', power: 0 },
      { date: '2023-05-05', power: 0 },
    ],
    alerts: [
      { id: 'alert-1', type: '温度过高', message: '设备温度超过阈值 (58°C)', level: '严重', time: '2023-05-03 14:32:15' },
      { id: 'alert-2', type: '振动异常', message: '设备振动超过阈值 (1.2 mm/s)', level: '严重', time: '2023-05-03 14:32:15' },
      { id: 'alert-3', type: '功率缺失', message: '设备输出功率为0', level: '紧急', time: '2023-05-03 14:35:22' },
    ],
  },
  '风机4': {
    id: 'fan-4',
    name: '风机4',
    type: '风力发电机',
    model: 'GW155-4.5MW',
    manufacturer: '金风科技',
    commissionDate: '2020-06-01',
    status: '维护中',
    powerOutput: 0,
    windSpeed: 8.1,
    rotorSpeed: 0,
    temperature: 35,
    vibration: 0.2,
    historicalPerformance: [
      { date: '2023-05-01', power: 4310 },
      { date: '2023-05-02', power: 4220 },
      { date: '2023-05-03', power: 0 },
      { date: '2023-05-04', power: 0 },
      { date: '2023-05-05', power: 0 },
    ],
    alerts: [
      { id: 'alert-4', type: '计划维护', message: '设备正在进行计划维护', level: '信息', time: '2023-05-03 08:00:00' },
    ],
  },
  '风机5': {
    id: 'fan-5',
    name: '风机5',
    type: '风力发电机',
    model: 'GW155-4.5MW',
    manufacturer: '金风科技',
    commissionDate: '2020-06-05',
    status: '正常',
    powerOutput: 4400,
    windSpeed: 9.8,
    rotorSpeed: 17.8,
    temperature: 41,
    vibration: 0.3,
    historicalPerformance: [
      { date: '2023-05-01', power: 4380 },
      { date: '2023-05-02', power: 4300 },
      { date: '2023-05-03', power: 4250 },
      { date: '2023-05-04', power: 4450 },
      { date: '2023-05-05', power: 4400 },
    ],
    alerts: [],
  },
  '风机6': {
    id: 'fan-6',
    name: '风机6',
    type: '风力发电机',
    model: 'GW155-4.5MW',
    manufacturer: '金风科技',
    commissionDate: '2020-06-10',
    status: '正常',
    powerOutput: 4350,
    windSpeed: 9.5,
    rotorSpeed: 17.5,
    temperature: 40,
    vibration: 0.28,
    historicalPerformance: [
      { date: '2023-05-01', power: 4400 },
      { date: '2023-05-02', power: 4320 },
      { date: '2023-05-03', power: 4280 },
      { date: '2023-05-04', power: 4450 },
      { date: '2023-05-05', power: 4350 },
    ],
    alerts: [],
  },
  '风机7': {
    id: 'fan-7',
    name: '风机7',
    type: '风力发电机',
    model: 'GW155-4.5MW',
    manufacturer: '金风科技',
    commissionDate: '2020-06-15',
    status: '正常',
    powerOutput: 4280,
    windSpeed: 8.8,
    rotorSpeed: 16.8,
    temperature: 42,
    vibration: 0.31,
    historicalPerformance: [
      { date: '2023-05-01', power: 4320 },
      { date: '2023-05-02', power: 4250 },
      { date: '2023-05-03', power: 4180 },
      { date: '2023-05-04', power: 4380 },
      { date: '2023-05-05', power: 4280 },
    ],
    alerts: [],
  },
  '风机8': {
    id: 'fan-8',
    name: '风机8',
    type: '风力发电机',
    model: 'GW155-4.5MW',
    manufacturer: '金风科技',
    commissionDate: '2020-06-20',
    status: '正常',
    powerOutput: 4320,
    windSpeed: 9.2,
    rotorSpeed: 17.2,
    temperature: 41,
    vibration: 0.29,
    historicalPerformance: [
      { date: '2023-05-01', power: 4360 },
      { date: '2023-05-02', power: 4290 },
      { date: '2023-05-03', power: 4220 },
      { date: '2023-05-04', power: 4420 },
      { date: '2023-05-05', power: 4320 },
    ],
    alerts: [],
  },
  '风机9': {
    id: 'fan-9',
    name: '风机9',
    type: '风力发电机',
    model: 'GW155-4.5MW',
    manufacturer: '金风科技',
    commissionDate: '2020-06-25',
    status: '正常',
    powerOutput: 4290,
    windSpeed: 9.0,
    rotorSpeed: 17.0,
    temperature: 43,
    vibration: 0.33,
    historicalPerformance: [
      { date: '2023-05-01', power: 4330 },
      { date: '2023-05-02', power: 4260 },
      { date: '2023-05-03', power: 4190 },
      { date: '2023-05-04', power: 4390 },
      { date: '2023-05-05', power: 4290 },
    ],
    alerts: [],
  },
  '风机10': {
    id: 'fan-10',
    name: '风机10',
    type: '风力发电机',
    model: 'GW155-4.5MW',
    manufacturer: '金风科技',
    commissionDate: '2020-07-01',
    status: '正常',
    powerOutput: 4310,
    windSpeed: 9.3,
    rotorSpeed: 17.3,
    temperature: 40,
    vibration: 0.27,
    historicalPerformance: [
      { date: '2023-05-01', power: 4370 },
      { date: '2023-05-02', power: 4300 },
      { date: '2023-05-03', power: 4230 },
      { date: '2023-05-04', power: 4410 },
      { date: '2023-05-05', power: 4310 },
    ],
    alerts: [],
  },
};

// 生成模拟数据的函数，符合风机运行逻辑
const generateMockData = (currentData: Equipment): Equipment => {
  // 生成符合逻辑的模拟数据
  let windSpeed = currentData.windSpeed + (Math.random() - 0.5) * 0.5;
  windSpeed = Math.max(normalWindSpeed.min, Math.min(normalWindSpeed.max, windSpeed));
  
  // 功率输出与风速的关系：风速在切入风速(3m/s)到额定风速(12m/s)之间时，功率随风速增加而增加
  let powerOutput: number;
  if (windSpeed < normalWindSpeed.min) {
    powerOutput = 0;
  } else if (windSpeed < 12) {
    // 风速在3-12m/s之间，功率随风速增加而增加
    powerOutput = ratedPower * Math.pow((windSpeed - normalWindSpeed.min) / (12 - normalWindSpeed.min), 3);
  } else if (windSpeed < normalWindSpeed.max) {
    // 风速在12-25m/s之间，保持额定功率
    powerOutput = ratedPower;
  } else {
    // 风速超过25m/s，停机保护
    powerOutput = 0;
  }
  powerOutput = Math.round(powerOutput);
  
  // 转子转速与风速的关系
  let rotorSpeed = currentData.rotorSpeed + (Math.random() - 0.5) * 0.5;
  rotorSpeed = Math.max(normalRotorSpeed.min, Math.min(normalRotorSpeed.max, rotorSpeed));
  rotorSpeed = parseFloat(rotorSpeed.toFixed(1));
  
  // 温度与运行状态的关系
  let temperature = currentData.temperature + (Math.random() - 0.5) * 1;
  temperature = Math.max(normalTemperature.min, Math.min(normalTemperature.max, temperature));
  temperature = Math.round(temperature);
  
  // 振动与运行状态的关系
  let vibration = currentData.vibration + (Math.random() - 0.5) * 0.02;
  vibration = Math.max(normalVibration.min, Math.min(normalVibration.max, vibration));
  vibration = parseFloat(vibration.toFixed(2));
  
  // 状态判断
  let status = currentData.status;
  if (temperature > 55 || vibration > 1.0 || (windSpeed < normalWindSpeed.min && status === '正常')) {
    status = '异常';
  } else if (windSpeed >= normalWindSpeed.min && temperature <= 50 && vibration <= 0.8 && status === '异常') {
    status = '正常';
  }
  
  return {
    ...currentData,
    windSpeed: parseFloat(windSpeed.toFixed(1)),
    powerOutput,
    rotorSpeed,
    temperature,
    vibration,
    status
  };
};

// 数据变更监听器类型
type EquipmentChangeListener = (equipment: Equipment) => void;

type EquipmentStatsListener = (stats: any) => void;

// 设备数据服务类
class EquipmentService {
  private equipmentData: Record<string, Equipment> = {};
  private equipmentListeners: Map<string, EquipmentChangeListener[]> = new Map();
  private statsListeners: EquipmentStatsListener[] = [];

  constructor() {
    this.loadEquipmentData();
    // 初始化时与后端数据同步
    this.syncWithBackend();
  }

  // 从localStorage加载设备数据
  private loadEquipmentData(): void {
    try {
      const storedData = localStorage.getItem(STORAGE_KEY);
      if (storedData) {
        this.equipmentData = JSON.parse(storedData);
      } else {
        this.equipmentData = initialEquipmentData;
        this.saveEquipmentData();
      }
    } catch (error) {
      console.error('Failed to load equipment data:', error);
      this.equipmentData = initialEquipmentData;
      this.saveEquipmentData();
    }
  }

  // 模拟从后端获取设备数据的API调用
  private async fetchFromBackend(): Promise<Record<string, Equipment>> {
    // 模拟API请求延迟
    return new Promise((resolve) => {
      setTimeout(() => {
        // 这里可以替换为实际的API调用
        // 模拟返回设备数据
        resolve({...initialEquipmentData});
      }, 500);
    });
  }

  // 与后端数据同步
  async syncWithBackend(): Promise<void> {
    try {
      // 从后端获取最新数据
      const backendData = await this.fetchFromBackend();
      
      // 合并后端数据与本地数据，优先使用后端数据
      this.equipmentData = {
        ...this.equipmentData,
        ...backendData
      };
      
      // 保存合并后的数据到localStorage
      this.saveEquipmentData();
      
      console.log('设备数据已与后端同步');
    } catch (error) {
      console.error('与后端同步设备数据失败:', error);
      // 同步失败时，继续使用本地数据
    }
  }

  // 定期与后端数据同步
  startPeriodicSync(interval: number = 60000): () => void {
    const syncInterval = setInterval(() => {
      this.syncWithBackend();
    }, interval);
    
    // 返回清理函数
    return () => clearInterval(syncInterval);
  }

  // 保存设备数据到localStorage
  private saveEquipmentData(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.equipmentData));
      this.notifyAllListeners();
    } catch (error) {
      console.error('Failed to save equipment data:', error);
    }
  }

  // 注册设备数据变更监听器
  subscribeToEquipment(name: string, listener: EquipmentChangeListener): () => void {
    if (!this.equipmentListeners.has(name)) {
      this.equipmentListeners.set(name, []);
    }
    const listeners = this.equipmentListeners.get(name) as EquipmentChangeListener[];
    listeners.push(listener);
    // 立即通知新注册的监听器
    listener(this.equipmentData[name]);
    // 返回取消订阅函数
    return () => {
      const updatedListeners = listeners.filter(l => l !== listener);
      if (updatedListeners.length === 0) {
        this.equipmentListeners.delete(name);
      } else {
        this.equipmentListeners.set(name, updatedListeners);
      }
    };
  }

  // 注册设备统计数据监听器
  subscribeToStats(listener: EquipmentStatsListener): () => void {
    this.statsListeners.push(listener);
    // 立即通知新注册的监听器
    listener(this.getEquipmentStats());
    // 返回取消订阅函数
    return () => {
      this.statsListeners = this.statsListeners.filter(l => l !== listener);
    };
  }

  // 通知所有监听器数据变更
  private notifyAllListeners(): void {
    // 通知设备数据监听器
    this.equipmentListeners.forEach((listeners, name) => {
      const equipment = this.equipmentData[name];
      listeners.forEach(listener => listener({ ...equipment }));
    });
    // 通知统计数据监听器
    const stats = this.getEquipmentStats();
    this.statsListeners.forEach(listener => listener(stats));
  }

  // 获取所有设备
  getAllEquipment(): Equipment[] {
    return Object.values(this.equipmentData);
  }

  // 根据名称获取设备
  getEquipmentByName(name: string): Equipment | undefined {
    return this.equipmentData[name];
  }

  // 获取设备统计数据
  getEquipmentStats() {
    const equipmentList = this.getAllEquipment();
    const total = equipmentList.length;
    const normal = equipmentList.filter(e => e.status === '正常').length;
    const abnormal = equipmentList.filter(e => e.status === '异常').length;
    const maintenance = equipmentList.filter(e => e.status === '维护中').length;
    
    // 计算平均功率输出
    const totalPower = equipmentList.reduce((sum, e) => sum + e.powerOutput, 0);
    const avgPower = total > 0 ? Math.round(totalPower / total) : 0;
    
    return {
      total,
      normal,
      abnormal,
      maintenance,
      avgPower,
      ratedPower
    };
  }

  // 更新设备数据
  updateEquipment(name: string, updates: Partial<Equipment>): Equipment | null {
    const equipment = this.equipmentData[name];
    if (!equipment) {
      return null;
    }

    const updatedEquipment: Equipment = {
      ...equipment,
      ...updates
    };

    this.equipmentData[name] = updatedEquipment;
    this.saveEquipmentData();
    return updatedEquipment;
  }

  // 生成并更新模拟数据
  updateWithMockData(name: string): Equipment | null {
    const equipment = this.equipmentData[name];
    if (!equipment) {
      return null;
    }

    const updatedEquipment = generateMockData(equipment);
    this.equipmentData[name] = updatedEquipment;
    this.saveEquipmentData();
    return updatedEquipment;
  }

  // 批量更新所有设备的模拟数据
  updateAllWithMockData(): void {
    Object.keys(this.equipmentData).forEach(name => {
      this.equipmentData[name] = generateMockData(this.equipmentData[name]);
    });
    this.saveEquipmentData();
  }

  // 添加新设备
  addEquipment(equipment: Equipment): Equipment {
    this.equipmentData[equipment.name] = equipment;
    this.saveEquipmentData();
    return equipment;
  }

  // 获取设备历史性能数据
  getHistoricalPerformance(name: string): HistoricalPerformance[] {
    const equipment = this.equipmentData[name];
    return equipment ? equipment.historicalPerformance : [];
  }

  // 获取设备告警信息
  getAlerts(name: string): Alert[] {
    const equipment = this.equipmentData[name];
    return equipment ? equipment.alerts : [];
  }
}

// 导出单例实例
export const equipmentService = new EquipmentService();
