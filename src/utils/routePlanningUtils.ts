// 计算两点之间的距离（使用Haversine公式）
export const calculateDistance = (point1: [number, number], point2: [number, number]): number => {
  const R = 6371e3; // 地球半径（米）
  const φ1 = (point1[0] * Math.PI) / 180;
  const φ2 = (point2[0] * Math.PI) / 180;
  const Δφ = ((point2[0] - point1[0]) * Math.PI) / 180;
  const Δλ = ((point2[1] - point1[1]) * Math.PI) / 180;
  
  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  return R * c;
};

// 计算两个点之间的直线距离（与calculateDistance相同，为了测试一致性）
export const getDistance = (point1: [number, number], point2: [number, number]): number => {
  const R = 6371e3; // 地球半径（米）
  const φ1 = (point1[0] * Math.PI) / 180;
  const φ2 = (point2[0] * Math.PI) / 180;
  const Δφ = ((point2[0] - point1[0]) * Math.PI) / 180;
  const Δλ = ((point2[1] - point1[1]) * Math.PI) / 180;
  
  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  return R * c;
};

// 计算航线总长度
export const calculateRouteLength = (waypoints: [number, number][]): number => {
  if (waypoints.length < 2) return 0;
  
  let totalLength = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    totalLength += calculateDistance(waypoints[i], waypoints[i + 1]);
  }
  
  return totalLength;
};

// 使用简单的贪婪算法生成初始航线（按地理位置排序）
export const generateInitialRoute = (positions: [number, number][]): [number, number][] => {
  if (positions.length <= 2) {
    return positions;
  }
  
  // 复制数组，避免修改原始数据
  const remaining = [...positions];
  const route: [number, number][] = [];
  
  // 从第一个点开始
  route.push(remaining.shift()!);
  
  // 贪婪地选择最近的下一个点
  while (remaining.length > 0) {
    const lastPoint = route[route.length - 1];
    let nearestIndex = 0;
    let minDistance = getDistance(lastPoint, remaining[0]);
    
    for (let i = 1; i < remaining.length; i++) {
      const distance = getDistance(lastPoint, remaining[i]);
      if (distance < minDistance) {
        minDistance = distance;
        nearestIndex = i;
      }
    }
    
    // 将最近的点添加到航线中
    route.push(remaining.splice(nearestIndex, 1)[0]);
  }
  
  return route;
};

// 实现2-opt优化算法，用于解决TSP问题
export const twoOptOptimization = (route: [number, number][]): [number, number][] => {
  const n = route.length;
  if (n < 4) return route;
  
  let improved = true;
  let bestRoute = [...route];
  let bestDistance = calculateRouteLength(bestRoute);
  
  while (improved) {
    improved = false;
    
    for (let i = 1; i < n - 2; i++) {
      for (let j = i + 1; j < n - 1; j++) {
        // 尝试交换i和j之间的路径
        const newRoute = [...bestRoute];
        newRoute.splice(i, j - i + 1, ...bestRoute.slice(i, j + 1).reverse());
        
        const newDistance = calculateRouteLength(newRoute);
        if (newDistance < bestDistance) {
          bestRoute = newRoute;
          bestDistance = newDistance;
          improved = true;
        }
      }
    }
  }
  
  return bestRoute;
};

// 计算两个向量之间的夹角（弧度）
export const calculateAngle = (vector1: [number, number], vector2: [number, number]): number => {
  const dotProduct = vector1[0] * vector2[0] + vector1[1] * vector2[1];
  const magnitude1 = Math.sqrt(vector1[0] ** 2 + vector1[1] ** 2);
  const magnitude2 = Math.sqrt(vector2[0] ** 2 + vector2[1] ** 2);
  
  if (magnitude1 === 0 || magnitude2 === 0) return 0;
  
  const cosAngle = dotProduct / (magnitude1 * magnitude2);
  return Math.acos(Math.max(-1, Math.min(1, cosAngle))); // 确保值在[-1, 1]范围内
};

// 计算航线的总拐弯角度（弧度）
export const calculateTotalTurnAngle = (route: [number, number][]): number => {
  if (route.length < 3) return 0;
  
  let totalAngle = 0;
  
  for (let i = 1; i < route.length - 1; i++) {
    const prevPoint = route[i - 1];
    const currentPoint = route[i];
    const nextPoint = route[i + 1];
    
    // 计算向量
    const vector1: [number, number] = [
      prevPoint[0] - currentPoint[0],
      prevPoint[1] - currentPoint[1]
    ];
    const vector2: [number, number] = [
      nextPoint[0] - currentPoint[0],
      nextPoint[1] - currentPoint[1]
    ];
    
    // 计算夹角
    const angle = calculateAngle(vector1, vector2);
    totalAngle += angle;
  }
  
  return totalAngle;
};
