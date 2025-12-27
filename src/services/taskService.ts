import { Task } from '../types/task';

// 任务数据存储键名
const STORAGE_KEY = 'droneTasks';



// 模拟API请求延迟
const API_DELAY = 500;

// 初始化任务数据
const initialTasks: Task[] = [
  { id: '1', name: '风机1巡检', description: '对风机1进行全面巡检', status: 'pending', priority: 'high', droneId: '1', droneName: '无人机1', routeId: '1', routeName: '航线1', createdAt: '2025-11-30T09:00:00Z', updatedAt: '2025-11-30T09:00:00Z', progress: 0 },
  { id: '2', name: '风机2巡检', description: '对风机2进行全面巡检', status: 'pending', priority: 'medium', droneId: '2', droneName: '无人机2', routeId: '2', routeName: '航线2', createdAt: '2025-11-30T10:30:00Z', updatedAt: '2025-11-30T10:30:00Z', progress: 0 },
  { id: '3', name: '风机3故障排查', description: '对风机3进行故障排查', status: 'running', priority: 'high', droneId: '4', droneName: '无人机4', routeId: '4', routeName: '航线4', createdAt: '2025-11-29T14:00:00Z', updatedAt: '2025-11-29T14:00:00Z', progress: 50 },
  { id: '4', name: '风机4例行巡检', description: '对风机4进行例行巡检', status: 'pending', priority: 'low', droneId: '3', droneName: '无人机3', routeId: '3', routeName: '航线3', createdAt: '2025-12-01T08:00:00Z', updatedAt: '2025-12-01T08:00:00Z', progress: 0 },
  { id: '5', name: '风机5叶片检查', description: '对风机5叶片进行详细检查', status: 'completed', priority: 'medium', droneId: '1', droneName: '无人机1', routeId: '5', routeName: '航线5', createdAt: '2025-11-28T15:00:00Z', updatedAt: '2025-11-28T15:00:00Z', progress: 100 },
];

// 数据变更监听器类型
type TaskChangeListener = (tasks: Task[]) => void;

// 任务数据服务类
class TaskService {
  private tasks: Task[] = [];
  private listeners: TaskChangeListener[] = [];

  constructor() {
    this.loadTasks();
    // 初始化时从API同步数据
    this.syncTasksFromApi();
    // 启动定期备份机制，每30分钟备份一次
    this.startPeriodicBackup(30 * 60 * 1000);
  }

  // 模拟从API获取所有任务
  private async fetchTasksFromApi(): Promise<Task[]> {
    // 模拟API请求延迟
    await new Promise(resolve => setTimeout(resolve, API_DELAY));
    
    // 模拟API请求成功，返回当前任务列表
    // 实际项目中，这里应该是真实的API调用
    return Promise.resolve(this.tasks);
  }

  // 模拟保存任务到API
  private async saveTaskToApi(task: Task): Promise<Task> {
    // 模拟API请求延迟
    await new Promise(resolve => setTimeout(resolve, API_DELAY));
    
    // 模拟API请求成功，返回保存的任务
    return Promise.resolve(task);
  }

  // 模拟更新API中的任务
  private async updateTaskInApi(id: string, updates: Partial<Task>): Promise<Task | null> {
    // 模拟API请求延迟
    await new Promise(resolve => setTimeout(resolve, API_DELAY));
    
    // 模拟API请求成功，返回更新后的任务
    const task = this.getTaskById(id);
    if (!task) {
      return Promise.resolve(null);
    }
    const updatedTask = { ...task, ...updates, updatedAt: new Date().toISOString() };
    return Promise.resolve(updatedTask);
  }

  // 模拟从API删除任务
  private async deleteTaskFromApi(id: string): Promise<boolean> {
    // 模拟API请求延迟
    await new Promise(resolve => setTimeout(resolve, API_DELAY));
    
    // 模拟API请求成功，返回删除结果
    console.log(`模拟从API删除任务: ${id}`);
    return Promise.resolve(true);
  }

  // 模拟备份任务到API
  private async backupTasksToApi(): Promise<boolean> {
    // 模拟API请求延迟
    await new Promise(resolve => setTimeout(resolve, API_DELAY));
    
    // 模拟API请求成功，返回备份结果
    console.log('任务数据已备份到后端:', new Date().toISOString());
    return Promise.resolve(true);
  }

  // 从localStorage加载任务数据
  private loadTasks(): void {
    try {
      const storedTasks = localStorage.getItem(STORAGE_KEY);
      if (storedTasks) {
        this.tasks = JSON.parse(storedTasks);
      } else {
        this.tasks = initialTasks;
        this.saveTasks();
      }
    } catch (error) {
      console.error('Failed to load tasks from localStorage:', error);
      this.tasks = initialTasks;
      this.saveTasks();
    }
  }

  // 保存任务数据到localStorage
  private saveTasks(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.tasks));
      this.notifyListeners();
    } catch (error) {
      console.error('Failed to save tasks to localStorage:', error);
    }
  }

  // 与API同步任务数据
  async syncTasksFromApi(): Promise<void> {
    try {
      // 从API获取最新任务数据
      const apiTasks = await this.fetchTasksFromApi();
      
      // 更新本地任务数据
      if (apiTasks.length > 0) {
        this.tasks = apiTasks;
        this.saveTasks();
      }
      
      console.log('任务数据已与API同步:', new Date().toISOString());
    } catch (error) {
      console.error('Failed to sync tasks from API:', error);
    }
  }

  // 启动定期备份机制
  startPeriodicBackup(interval: number): void {
    setInterval(() => {
      this.backupTasksToApi();
    }, interval);
  }

  // 注册数据变更监听器
  subscribe(listener: TaskChangeListener): () => void {
    this.listeners.push(listener);
    // 立即通知新注册的监听器
    listener(this.tasks);
    // 返回取消订阅函数
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // 通知所有监听器数据变更
  private notifyListeners(): void {
    this.listeners.forEach(listener => listener([...this.tasks]));
  }

  // 获取所有任务
  getAllTasks(): Task[] {
    return [...this.tasks];
  }

  // 根据状态获取任务
  getTasksByStatus(status: Task['status']): Task[] {
    return this.tasks.filter(task => task.status === status);
  }

  // 根据ID获取任务
  getTaskById(id: string): Task | undefined {
    return this.tasks.find(task => task.id === id);
  }

  // 添加任务
  async addTask(task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<Task> {
    const newTask: Task = {
      ...task,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    try {
      // 保存到API
      await this.saveTaskToApi(newTask);
      
      // 更新本地缓存
      this.tasks.unshift(newTask);
      this.saveTasks();
    } catch (error) {
      console.error('添加任务失败:', error);
    }
    
    return newTask;
  }

  // 更新任务
  async updateTask(id: string, updates: Partial<Task>): Promise<Task | null> {
    const taskIndex = this.tasks.findIndex(task => task.id === id);
    if (taskIndex === -1) {
      return null;
    }

    const updatedTask: Task = {
      ...this.tasks[taskIndex],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    try {
      // 更新到API
      await this.updateTaskInApi(id, updates);
      
      // 更新本地缓存
      this.tasks[taskIndex] = updatedTask;
      this.saveTasks();
    } catch (error) {
      console.error('更新任务失败:', error);
    }

    return updatedTask;
  }

  // 删除任务
  async deleteTask(id: string): Promise<boolean> {
    const initialLength = this.tasks.length;
    
    try {
      // 从API删除
      await this.deleteTaskFromApi(id);
      
      // 从本地缓存删除
      this.tasks = this.tasks.filter(task => task.id !== id);
      
      if (this.tasks.length < initialLength) {
        this.saveTasks();
        return true;
      }
    } catch (error) {
      console.error('删除任务失败:', error);
    }
    
    return false;
  }

  // 获取任务统计数据
  getTaskStats() {
    const total = this.tasks.length;
    const pending = this.getTasksByStatus('pending').length;
    const running = this.getTasksByStatus('running').length;
    const completed = this.getTasksByStatus('completed').length;
    const error = this.getTasksByStatus('error').length;

    return {
      total,
      pending,
      running,
      completed,
      error
    };
  }

  // 更新任务状态
  async updateTaskStatus(id: string, status: Task['status']): Promise<Task | null> {
    return this.updateTask(id, { status });
  }

  // 更新任务进度
  async updateTaskProgress(id: string, progress: number): Promise<Task | null> {
    return this.updateTask(id, { progress });
  }

  // 开始任务：待执行 → 执行中
  async startTask(id: string): Promise<Task | null> {
    const task = this.getTaskById(id);
    if (!task) {
      return null;
    }

    if (task.status !== 'pending') {
      console.error(`Task ${id} cannot be started from status ${task.status}`);
      return null;
    }

    return this.updateTask(id, {
      status: 'running',
      progress: 0
    });
  }

  // 完成任务：执行中 → 已完成
  async completeTask(id: string): Promise<Task | null> {
    const task = this.getTaskById(id);
    if (!task) {
      return null;
    }

    if (task.status !== 'running') {
      console.error(`Task ${id} cannot be completed from status ${task.status}`);
      return null;
    }

    return this.updateTask(id, {
      status: 'completed',
      progress: 100
    });
  }

  // 将任务标记为异常：任意状态 → 异常
  async errorTask(id: string): Promise<Task | null> {
    const task = this.getTaskById(id);
    if (!task) {
      return null;
    }

    return this.updateTask(id, {
      status: 'error',
      progress: Math.min(task.progress, 100)
    });
  }

  // 恢复异常任务：异常 → 待执行
  async recoverTask(id: string): Promise<Task | null> {
    const task = this.getTaskById(id);
    if (!task) {
      return null;
    }

    if (task.status !== 'error') {
      console.error(`Task ${id} cannot be recovered from status ${task.status}`);
      return null;
    }

    return this.updateTask(id, {
      status: 'pending',
      progress: 0
    });
  }
}

// 导出单例实例
export const taskService = new TaskService();