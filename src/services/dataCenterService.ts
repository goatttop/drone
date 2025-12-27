import { Equipment } from '../pages/EquipmentDetail';
import { Task } from '../types/task';
import { equipmentService } from './equipmentService';
import { taskService } from './taskService';

// 历史数据存储键名
const HISTORY_DATA_KEY = 'analysisHistoryData';

// 数据分析所需数据类型
export interface DeviceStatusDistribution {
  normal: number;
  abnormal: number;
  maintenance: number;
  total: number;
}

export interface TaskCompletionData {
  completed: number;
  running: number;
  pending: number;
  error: number;
  total: number;
}

export interface WindTurbineTrendData {
  id: string;
  windTurbineName: string;
  time: string;
  power: number;
  windSpeed: number;
  temperature: number;
  vibration: number;
  status: string;
}

export interface AnalysisData {
  deviceStatusDistribution: DeviceStatusDistribution;
  taskCompletionData: TaskCompletionData;
  windTurbineTrendData: WindTurbineTrendData[];
  updateTime: string;
}

// 历史数据存储结构
interface HistoricalDataStore {
  windTurbineTrendData: WindTurbineTrendData[];
  updateTime: string;
}

// 数据变更监听器类型
type DataChangeListener = (data: AnalysisData) => void;

// 中央数据服务类
class DataCenterService {
  private listeners: DataChangeListener[] = [];
  private analysisData: AnalysisData = {
    deviceStatusDistribution: {
      normal: 0,
      abnormal: 0,
      maintenance: 0,
      total: 0
    },
    taskCompletionData: {
      completed: 0,
      running: 0,
      pending: 0,
      error: 0,
      total: 0
    },
    windTurbineTrendData: [],
    updateTime: new Date().toISOString()
  };
  private historicalDataStore: HistoricalDataStore = {
    windTurbineTrendData: [],
    updateTime: new Date().toISOString()
  };
  private syncInterval: number | null = null;
  private saveInterval: number | null = null;
  private syncIntervalTime: number = 30000; // 默认30秒同步一次
  private saveIntervalTime: number = 60000; // 默认60秒保存一次历史数据

  constructor() {
    // 从localStorage加载历史数据
    this.loadHistoricalData();
    
    // 初始化数据
    this.updateAllData();
    
    // 订阅设备状态变化
    this.subscribeToEquipmentChanges();
    
    // 订阅任务状态变化
    this.subscribeToTaskChanges();
    
    // 启动定期同步
    this.startPeriodicSync();
    
    // 启动定期保存历史数据
    this.startPeriodicSave();
  }

  // 从localStorage加载历史数据
  private loadHistoricalData(): void {
    try {
      const storedData = localStorage.getItem(HISTORY_DATA_KEY);
      if (storedData) {
        this.historicalDataStore = JSON.parse(storedData);
        // 确保数据格式正确
        if (!this.historicalDataStore.windTurbineTrendData) {
          this.historicalDataStore.windTurbineTrendData = [];
        }
        if (!this.historicalDataStore.updateTime) {
          this.historicalDataStore.updateTime = new Date().toISOString();
        }
      } else {
        // 初始化历史数据存储
        this.historicalDataStore = {
          windTurbineTrendData: [],
          updateTime: new Date().toISOString()
        };
      }
    } catch (error) {
      console.error('Failed to load historical data:', error);
      // 初始化历史数据存储
      this.historicalDataStore = {
        windTurbineTrendData: [],
        updateTime: new Date().toISOString()
      };
    }
  }

  // 保存历史数据到localStorage
  private saveHistoricalData(): void {
    try {
      localStorage.setItem(HISTORY_DATA_KEY, JSON.stringify(this.historicalDataStore));
      console.log('Historical data saved to localStorage:', new Date().toISOString());
    } catch (error) {
      console.error('Failed to save historical data:', error);
    }
  }

  // 订阅设备状态变化
  private subscribeToEquipmentChanges(): void {
    // 监听设备统计数据变化
    equipmentService.subscribeToStats(() => {
      this.updateDeviceStatusDistribution();
      this.updateWindTurbineTrendData();
      this.saveHistoricalData(); // 设备状态变化时保存历史数据
      this.notifyListeners();
    });
  }

  // 订阅任务状态变化
  private subscribeToTaskChanges(): void {
    // 监听任务数据变化
    taskService.subscribe(() => {
      this.updateTaskCompletionData();
      this.notifyListeners();
    });
  }

  // 更新设备状态分布数据
  private updateDeviceStatusDistribution(): void {
    const stats = equipmentService.getEquipmentStats();
    this.analysisData.deviceStatusDistribution = {
      normal: stats.normal,
      abnormal: stats.abnormal,
      maintenance: stats.maintenance,
      total: stats.total
    };
  }

  // 更新任务完成情况数据
  private updateTaskCompletionData(): void {
    const stats = taskService.getTaskStats();
    this.analysisData.taskCompletionData = {
      completed: stats.completed,
      running: stats.running,
      pending: stats.pending,
      error: stats.error,
      total: stats.total
    };
  }

  // 更新风机运行趋势数据
  private updateWindTurbineTrendData(): void {
    const equipmentList = equipmentService.getAllEquipment();
    const now = new Date();
    const timeString = now.toISOString().slice(0, 19).replace('T', ' ');
    
    // 为每个风机生成趋势数据
    const trendData: WindTurbineTrendData[] = equipmentList.map(equipment => ({
      id: `${equipment.name}-${now.getTime()}`,
      windTurbineName: equipment.name,
      time: timeString,
      power: equipment.powerOutput,
      windSpeed: equipment.windSpeed,
      temperature: equipment.temperature,
      vibration: equipment.vibration,
      status: equipment.status
    }));
    
    // 更新当前分析数据
    this.analysisData.windTurbineTrendData = [...this.analysisData.windTurbineTrendData.slice(-100), ...trendData];
    
    // 更新历史数据存储
    this.historicalDataStore.windTurbineTrendData = [...this.historicalDataStore.windTurbineTrendData.slice(-1000), ...trendData];
    this.historicalDataStore.updateTime = new Date().toISOString();
  }

  // 更新所有数据
  private updateAllData(): void {
    this.updateDeviceStatusDistribution();
    this.updateTaskCompletionData();
    this.updateWindTurbineTrendData();
    this.analysisData.updateTime = new Date().toISOString();
  }

  // 启动定期同步
  public startPeriodicSync(interval: number = this.syncIntervalTime): void {
    // 清除现有定时器
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }
    
    // 启动新定时器
    this.syncInterval = setInterval(() => {
      this.updateAllData();
      this.notifyListeners();
    }, interval);
  }

  // 启动定期保存历史数据
  public startPeriodicSave(interval: number = this.saveIntervalTime): void {
    // 清除现有定时器
    if (this.saveInterval) {
      clearInterval(this.saveInterval);
    }
    
    // 启动新定时器
    this.saveInterval = setInterval(() => {
      this.saveHistoricalData();
    }, interval);
  }

  // 停止定期同步
  public stopPeriodicSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  // 停止定期保存
  public stopPeriodicSave(): void {
    if (this.saveInterval) {
      clearInterval(this.saveInterval);
      this.saveInterval = null;
    }
  }

  // 手动触发数据同步
  public syncData(): void {
    this.updateAllData();
    this.notifyListeners();
  }

  // 手动保存历史数据
  public saveData(): void {
    this.saveHistoricalData();
  }

  // 获取最新的数据分析数据
  public getAnalysisData(): AnalysisData {
    return { ...this.analysisData };
  }

  // 获取设备状态分布数据
  public getDeviceStatusDistribution(): DeviceStatusDistribution {
    return { ...this.analysisData.deviceStatusDistribution };
  }

  // 获取任务完成情况数据
  public getTaskCompletionData(): TaskCompletionData {
    return { ...this.analysisData.taskCompletionData };
  }

  // 获取风机运行趋势数据
  public getWindTurbineTrendData(): WindTurbineTrendData[] {
    return [...this.analysisData.windTurbineTrendData];
  }

  // 订阅数据变化
  public subscribe(listener: DataChangeListener): () => void {
    this.listeners.push(listener);
    // 立即通知新注册的监听器
    listener(this.getAnalysisData());
    // 返回取消订阅函数
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // 通知所有监听器
  private notifyListeners(): void {
    const data = this.getAnalysisData();
    this.listeners.forEach(listener => listener(data));
  }

  // 获取特定风机的历史趋势数据
  public getWindTurbineHistoryData(windTurbineName: string, limit: number = 24): WindTurbineTrendData[] {
    // 从历史数据存储中查询
    const filteredData = this.historicalDataStore.windTurbineTrendData
      .filter(data => data.windTurbineName === windTurbineName)
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, limit);
    
    // 如果历史数据不足，使用当前数据补充
    if (filteredData.length < limit) {
      const currentData = this.analysisData.windTurbineTrendData
        .filter(data => data.windTurbineName === windTurbineName)
        .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
        .slice(0, limit - filteredData.length);
      
      return [...filteredData, ...currentData];
    }
    
    return filteredData;
  }

  // 获取指定时间范围的历史数据
  public getHistoryDataByTimeRange(startTime: string, endTime: string): WindTurbineTrendData[] {
    const start = new Date(startTime).getTime();
    const end = new Date(endTime).getTime();
    
    return this.historicalDataStore.windTurbineTrendData
      .filter(data => {
        const dataTime = new Date(data.time).getTime();
        return dataTime >= start && dataTime <= end;
      })
      .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
  }

  // 获取所有风机的历史数据统计
  public getWindTurbineStats(): Record<string, {
    averagePower: number;
    maxPower: number;
    minPower: number;
    averageTemperature: number;
    averageWindSpeed: number;
    statusDistribution: Record<string, number>;
  }> {
    const stats: Record<string, any> = {};
    
    this.historicalDataStore.windTurbineTrendData.forEach(data => {
      if (!stats[data.windTurbineName]) {
        stats[data.windTurbineName] = {
          averagePower: 0,
          maxPower: 0,
          minPower: Infinity,
          averageTemperature: 0,
          averageWindSpeed: 0,
          statusDistribution: {},
          count: 0
        };
      }
      
      const turbineStats = stats[data.windTurbineName];
      turbineStats.count += 1;
      
      // 累计功率数据
      turbineStats.averagePower += data.power;
      turbineStats.maxPower = Math.max(turbineStats.maxPower, data.power);
      turbineStats.minPower = Math.min(turbineStats.minPower, data.power);
      
      // 累计温度数据
      turbineStats.averageTemperature += data.temperature;
      
      // 累计风速数据
      turbineStats.averageWindSpeed += data.windSpeed;
      
      // 统计状态分布
      if (!turbineStats.statusDistribution[data.status]) {
        turbineStats.statusDistribution[data.status] = 0;
      }
      turbineStats.statusDistribution[data.status] += 1;
    });
    
    // 计算平均值
    Object.keys(stats).forEach(key => {
      const turbineStats = stats[key];
      if (turbineStats.count > 0) {
        turbineStats.averagePower = Math.round(turbineStats.averagePower / turbineStats.count);
        turbineStats.averageTemperature = Math.round(turbineStats.averageTemperature / turbineStats.count);
        turbineStats.averageWindSpeed = parseFloat((turbineStats.averageWindSpeed / turbineStats.count).toFixed(1));
        
        // 移除临时的count属性
        delete turbineStats.count;
      }
    });
    
    return stats;
  }

  // 清理旧历史数据，保留指定天数
  public cleanupOldData(daysToKeep: number = 7): void {
    const cutoffTime = new Date().getTime() - (daysToKeep * 24 * 60 * 60 * 1000);
    
    const oldLength = this.historicalDataStore.windTurbineTrendData.length;
    this.historicalDataStore.windTurbineTrendData = this.historicalDataStore.windTurbineTrendData
      .filter(data => new Date(data.time).getTime() >= cutoffTime);
    
    const removedCount = oldLength - this.historicalDataStore.windTurbineTrendData.length;
    console.log(`Cleaned up ${removedCount} old historical data records, kept ${this.historicalDataStore.windTurbineTrendData.length} records`);
    
    // 保存清理后的数据
    this.saveHistoricalData();
  }

  // 获取设备状态详情
  public getDeviceStatusDetail(): Equipment[] {
    return equipmentService.getAllEquipment();
  }

  // 获取任务详情
  public getTaskDetail(): Task[] {
    return taskService.getAllTasks();
  }

  // 根据筛选条件获取历史数据
  public getHistoryDataByFilters(filters: {
    startTime?: string;
    endTime?: string;
    windTurbineNumber?: string;
    droneNumber?: string[];
    dataType?: string;
  }): WindTurbineTrendData[] {
    let filteredData = [...this.historicalDataStore.windTurbineTrendData];
    
    // 时间范围筛选
    if (filters.startTime && filters.endTime) {
      const start = new Date(filters.startTime).getTime();
      const end = new Date(filters.endTime).getTime();
      filteredData = filteredData.filter(data => {
        const dataTime = new Date(data.time).getTime();
        return dataTime >= start && dataTime <= end;
      });
    }
    
    // 风机编号筛选
    if (filters.windTurbineNumber) {
      filteredData = filteredData.filter(data => 
        data.windTurbineName === filters.windTurbineNumber
      );
    }
    
    // 数据类型筛选
    if (filters.dataType && filters.dataType !== 'all') {
      // 这里可以根据实际需求添加数据类型筛选逻辑
      // 例如：根据dataType筛选不同类型的数据
    }
    
    return filteredData.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
  }
}

// 导出单例实例
export const dataCenterService = new DataCenterService();
