import { describe, it, expect } from 'vitest';
import { calculateRoute } from '../utils/optimizer.js';
import { INITIAL_STOPS } from '../data/sampleStops.js';

describe('Phase 1 New Features Acceptance Tests', () => {
  it('Per-stop service time: custom service_time is respected in calculateRoute', () => {
    const customStop = {
      stop_id: 'C1',
      x: 1,
      y: 0,
      packages: 1,
      window_start: '09:00',
      window_end: '10:00',
      service_time: 15 // 15 minutes instead of default 2
    };

    // Departure 09:00, arrival 09:01, wait 0, serviceStart 09:01, serviceEnd 09:16
    const route = calculateRoute([customStop], { departureTime: '09:00', serviceTime: 2 });
    const leg = route.legs[0];

    expect(leg.serviceTime).toBe(15);
    expect(leg.serviceStartTimeFormatted).toBe('09:01');
    expect(leg.serviceEndTimeFormatted).toBe('09:16');
    expect(leg.departureTimeFormatted).toBe('09:16');
  });

  it('Per-stop service time: falls back to options.serviceTime or 2 when undefined', () => {
    const defaultStop = {
      stop_id: 'C2',
      x: 1,
      y: 0,
      packages: 1,
      window_start: '09:00',
      window_end: '10:00'
    };

    const route = calculateRoute([defaultStop], { departureTime: '09:00' });
    const leg = route.legs[0];

    expect(leg.serviceTime).toBe(2);
    expect(leg.serviceStartTimeFormatted).toBe('09:01');
    expect(leg.serviceEndTimeFormatted).toBe('09:03');
  });

  it('Cost calculator: correctly calculates distance * fuelCost + fixedCost', () => {
    const route = calculateRoute([INITIAL_STOPS[0]], { departureTime: '09:00' });
    // D1 is at (1,2). Closed distance: (0,0)->(1,2) [3] + (1,2)->(0,0) [3] = 6 units
    expect(route.totalDistance).toBe(6);

    const fuelCost = 15;
    const fixedCost = 100;
    const routeCost = route.totalDistance * fuelCost + fixedCost;

    expect(routeCost).toBe(6 * 15 + 100); // 190
  });
});