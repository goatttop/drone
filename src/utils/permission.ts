// 角色定义
export type Role = 'admin' | 'user';

// 权限定义
export type Permission = 'create_task' | 'edit_task' | 'delete_task' | 'import_task' | 'export_task' | 'delete_history_task';

// 权限配置：角色 -> 权限列表
export const rolePermissions: Record<Role, Permission[]> = {
  admin: ['create_task', 'edit_task', 'delete_task', 'import_task', 'export_task', 'delete_history_task'],
  user: ['create_task', 'edit_task', 'export_task']
};

// 用户信息接口
export interface User {
  id: string;
  username: string;
  role: Role;
  [key: string]: any;
}

/**
 * 从localStorage获取当前用户信息
 * @returns 当前用户信息或null
 */
export const getCurrentUser = (): User | null => {
  try {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      return JSON.parse(userStr) as User;
    }
  } catch (error) {
    console.error('Failed to parse user info:', error);
  }
  return null;
};

/**
 * 获取当前用户角色
 * @returns 当前用户角色或默认角色
 */
export const getCurrentRole = (): Role => {
  const user = getCurrentUser();
  return user?.role || 'user';
};

/**
 * 检查用户是否具有特定权限
 * @param permission 需要检查的权限
 * @returns 用户是否具有该权限
 */
export const hasPermission = (permission: Permission): boolean => {
  const role = getCurrentRole();
  return rolePermissions[role].includes(permission);
};

/**
 * 检查用户是否为管理员
 * @returns 用户是否为管理员
 */
export const isAdmin = (): boolean => {
  return getCurrentRole() === 'admin';
};

/**
 * 检查用户是否为普通用户
 * @returns 用户是否为普通用户
 */
export const isUser = (): boolean => {
  return getCurrentRole() === 'user';
};

/**
 * 记录权限操作日志
 * @param action 操作类型
 * @param resource 操作资源
 * @param success 是否成功
 * @param details 详细信息
 */
export const logPermissionAction = (
  action: string,
  resource: string,
  success: boolean,
  details?: string
): void => {
  const user = getCurrentUser();
  const logEntry = {
    timestamp: new Date().toISOString(),
    userId: user?.id || 'unknown',
    username: user?.username || 'unknown',
    role: getCurrentRole(),
    action,
    resource,
    success,
    details
  };
  
  // 这里可以将日志发送到服务器
  console.log('Permission Log:', logEntry);
  
  // 也可以存储到localStorage用于调试
  try {
    const logs = JSON.parse(localStorage.getItem('permission_logs') || '[]');
    logs.push(logEntry);
    localStorage.setItem('permission_logs', JSON.stringify(logs));
  } catch (error) {
    console.error('Failed to save permission log:', error);
  }
};

/**
 * 验证权限并记录日志
 * @param permission 需要验证的权限
 * @param action 操作类型
 * @param resource 操作资源
 * @returns 是否通过权限验证
 */
export const validatePermission = (
  permission: Permission,
  action: string,
  resource: string
): boolean => {
  const allowed = hasPermission(permission);
  logPermissionAction(action, resource, allowed);
  
  if (!allowed) {
    console.warn(`Permission denied: ${getCurrentRole()} role does not have ${permission} permission`);
  }
  
  return allowed;
};