import { describe, it, expect } from 'vitest';
import {
  buildClarkeWrightSolution,
  optimizeRoutes,
  buildOptimalSolution,
  calculateRoute,
  manhattanDistance
} from '../utils/optimizer.js';
import { INITIAL_STOPS } from '../data/sampleStops.js';

describe('Phase 2 New Features Acceptance Tests', () => {
  it('Clarke-Wright Savings: builds valid closed routes respecting capacity', () => {
    const cw = buildClarkeWrightSolution(INITIAL_STOPS, {
      riderCount: 2,
      capacity: 4
    });

    expect(cw.strategyName).toBe('Clarke-Wright Savings');
    expect(cw.isHeuristicMode).toBe(true);
    expect(cw.routes.length).toBe(2);

    // Each rider capacity <= 4
    cw.routes.forEach(r => {
      expect(r.totalPackages).toBeLessThanOrEqual(4);
      expect(r.isCapacityExceeded).toBe(false);
      expect(r.returnLeg).toBeDefined();
    });

    // All 7 packages assigned across the 6 initial stops
    expect(cw.metrics.totalAssignedPackages).toBe(7);
    expect(cw.metrics.assignedStopIds.length).toBe(6);
  });

  it('Clarke-Wright Savings: included in optimizeRoutes report', () => {
    const report = optimizeRoutes(INITIAL_STOPS);
    expect(report.clarkeWright).toBeDefined();
    expect(report.clarkeWright.metrics.totalDistance).toBeGreaterThan(0);
    expect(report.clarkeWright.metrics.totalAssignedPackages).toBe(7);
  });

  it('Stops > 8: optimizer evaluates heuristic mode cleanly without exact search timeout', () => {
    // Generate 10 stops (> 8)
    const largeStops = [
      ...INITIAL_STOPS,
      { stop_id: 'D7', x: 2, y: 1, packages: 1, window_start: '09:00', window_end: '12:00', service_time: 2 },
      { stop_id: 'D8', x: 6, y: 3, packages: 1, window_start: '09:00', window_end: '12:00', service_time: 2 },
      { stop_id: 'D9', x: 4, y: 6, packages: 1, window_start: '09:00', window_end: '12:00', service_time: 2 },
      { stop_id: 'D10', x: 1, y: 5, packages: 1, window_start: '09:00', window_end: '12:00', service_time: 2 },
    ];

    const optimal = buildOptimalSolution(largeStops, {
      riderCount: 3,
      capacity: 4
    });

    expect(optimal.isExact).toBe(false);
    expect(optimal.isHeuristicMode).toBe(true);
    expect(optimal.routes.length).toBe(3);
    optimal.routes.forEach(r => {
      expect(r.isCapacityExceeded).toBe(false);
    });
  });
});
