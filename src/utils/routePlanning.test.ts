import { describe, it, expect } from 'vitest';
import { 
  calculateDistance, 
  getDistance, 
  generateInitialRoute, 
  twoOptOptimization, 
  calculateAngle, 
  calculateTotalTurnAngle, 
  calculateRouteLength
} from './routePlanningUtils';

describe('Route Planning Utilities', () => {
  describe('calculateDistance', () => {
    it('should calculate the correct distance between two points', () => {
      const point1: [number, number] = [40.81, 116.21];
      const point2: [number, number] = [40.82, 116.22];
      
      const distance = calculateDistance(point1, point2);
      expect(distance).toBeGreaterThan(0);
      expect(distance).toBeLessThan(2000); // 两点之间距离应小于2公里
    });
    
    it('should return 0 when the same point is provided', () => {
      const point: [number, number] = [40.81, 116.21];
      
      const distance = calculateDistance(point, point);
      expect(distance).toBe(0);
    });
  });
  
  describe('getDistance', () => {
    it('should calculate the correct haversine distance between two points', () => {
      const point1: [number, number] = [40.81, 116.21];
      const point2: [number, number] = [40.82, 116.22];
      
      const distance = getDistance(point1, point2);
      expect(distance).toBeGreaterThan(0);
      expect(typeof distance).toBe('number');
    });
  });
  
  describe('generateInitialRoute', () => {
    it('should generate a route with the same number of points as input', () => {
      const positions: [number, number][] = [
        [40.81, 116.21],
        [40.82, 116.22],
        [40.83, 116.23],
        [40.84, 116.24]
      ];
      
      const route = generateInitialRoute(positions);
      expect(route).toHaveLength(positions.length);
    });
    
    it('should return the same array when less than 3 points are provided', () => {
      const positions: [number, number][] = [[40.81, 116.21], [40.82, 116.22]];
      
      const route = generateInitialRoute(positions);
      expect(route).toEqual(positions);
    });
  });
  
  describe('twoOptOptimization', () => {
    it('should optimize a route to be shorter than the original', () => {
      const originalRoute: [number, number][] = [
        [40.81, 116.21],
        [40.84, 116.24],
        [40.82, 116.22],
        [40.83, 116.23],
        [40.85, 116.25]
      ];
      
      const optimizedRoute = twoOptOptimization(originalRoute);
      
      const originalDistance = calculateRouteLength(originalRoute);
      const optimizedDistance = calculateRouteLength(optimizedRoute);
      
      expect(optimizedDistance).toBeLessThanOrEqual(originalDistance);
    });
    
    it('should return the same route when less than 4 points are provided', () => {
      const shortRoute: [number, number][] = [
        [40.81, 116.21],
        [40.82, 116.22],
        [40.83, 116.23]
      ];
      
      const optimizedRoute = twoOptOptimization(shortRoute);
      expect(optimizedRoute).toEqual(shortRoute);
    });
  });
  
  describe('calculateRouteLength', () => {
    it('should calculate the correct total length of a route', () => {
      const route: [number, number][] = [
        [40.81, 116.21],
        [40.82, 116.22],
        [40.83, 116.23]
      ];
      
      const length = calculateRouteLength(route);
      expect(length).toBeGreaterThan(0);
      expect(length).toBeLessThan(4000); // 总长度应小于4公里
    });
    
    it('should return 0 for a route with less than 2 points', () => {
      const shortRoute1: [number, number][] = [];
      const shortRoute2: [number, number][] = [[40.81, 116.21]];
      
      expect(calculateRouteLength(shortRoute1)).toBe(0);
      expect(calculateRouteLength(shortRoute2)).toBe(0);
    });
  });
  
  describe('calculateAngle', () => {
    it('should calculate the correct angle between two vectors', () => {
      const vector1: [number, number] = [1, 0]; // 水平向右
      const vector2: [number, number] = [0, 1]; // 垂直向上
      
      const angle = calculateAngle(vector1, vector2);
      expect(angle).toBeCloseTo(Math.PI / 2, 5); // 90度，即π/2弧度
    });
    
    it('should return 0 for parallel vectors in the same direction', () => {
      const vector1: [number, number] = [1, 0];
      const vector2: [number, number] = [2, 0];
      
      const angle = calculateAngle(vector1, vector2);
      expect(angle).toBeCloseTo(0, 5);
    });
    
    it('should return π for parallel vectors in opposite directions', () => {
      const vector1: [number, number] = [1, 0];
      const vector2: [number, number] = [-1, 0];
      
      const angle = calculateAngle(vector1, vector2);
      expect(angle).toBeCloseTo(Math.PI, 5); // 180度，即π弧度
    });
  });
  
  describe('calculateTotalTurnAngle', () => {
    it('should calculate the total turn angle for a route', () => {
      const route: [number, number][] = [
        [40.81, 116.21],
        [40.82, 116.22],
        [40.83, 116.21],
        [40.84, 116.22]
      ];
      
      const totalAngle = calculateTotalTurnAngle(route);
      expect(totalAngle).toBeGreaterThan(0);
    });
    
    it('should return 0 for a route with less than 3 points', () => {
      const shortRoute1: [number, number][] = [];
      const shortRoute2: [number, number][] = [[40.81, 116.21]];
      const shortRoute3: [number, number][] = [[40.81, 116.21], [40.82, 116.22]];
      
      expect(calculateTotalTurnAngle(shortRoute1)).toBe(0);
      expect(calculateTotalTurnAngle(shortRoute2)).toBe(0);
      expect(calculateTotalTurnAngle(shortRoute3)).toBe(0);
    });
  });
});
