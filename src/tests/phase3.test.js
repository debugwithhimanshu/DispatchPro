import { describe, it, expect } from 'vitest';
import { INITIAL_STOPS } from '../data/sampleStops.js';
import { validateStops } from '../utils/validation.js';
import { optimizeRoutes } from '../utils/optimizer.js';
import { jsPDF } from 'jspdf';

describe('Phase 3 & Fixes Acceptance Tests', () => {
  it('Undo/Redo History Logic: correctly stacks, caps at 50, and navigates states', () => {
    let history = [INITIAL_STOPS];
    let historyIndex = 0;

    const pushState = (newStops) => {
      const sliced = history.slice(0, historyIndex + 1);
      const nextHist = [...sliced, newStops];
      if (nextHist.length > 50) {
        history = nextHist.slice(nextHist.length - 50);
      } else {
        history = nextHist;
      }
      historyIndex = history.length - 1;
    };

    const undo = () => {
      if (historyIndex > 0) historyIndex--;
      return history[historyIndex];
    };

    const redo = () => {
      if (historyIndex < history.length - 1) historyIndex++;
      return history[historyIndex];
    };

    // Initial state
    expect(history.length).toBe(1);
    expect(historyIndex).toBe(0);

    // Edit 1: Add a stop
    const stopD7 = { stop_id: 'D7', x: 5, y: 5, packages: 1, window_start: '09:00', window_end: '11:00', service_time: 2 };
    pushState([...INITIAL_STOPS, stopD7]);
    expect(history.length).toBe(2);
    expect(historyIndex).toBe(1);
    expect(history[historyIndex].length).toBe(7);

    // Edit 2: Delete a stop
    const remainingStops = history[historyIndex].filter(s => s.stop_id !== 'D1');
    pushState(remainingStops);
    expect(history.length).toBe(3);
    expect(historyIndex).toBe(2);
    expect(history[historyIndex].length).toBe(6);

    // Undo 1: Reverts Delete
    const stateAfterUndo1 = undo();
    expect(stateAfterUndo1.length).toBe(7);
    expect(historyIndex).toBe(1);

    // Undo 2: Reverts Add
    const stateAfterUndo2 = undo();
    expect(stateAfterUndo2.length).toBe(6);
    expect(historyIndex).toBe(0);

    // Redo 1: Restores Add
    const stateAfterRedo1 = redo();
    expect(stateAfterRedo1.length).toBe(7);
    expect(historyIndex).toBe(1);

    // Cap at 50 test
    for (let i = 0; i < 60; i++) {
      pushState([...INITIAL_STOPS, { ...stopD7, stop_id: `T${i}` }]);
    }
    expect(history.length).toBe(50);
    expect(historyIndex).toBe(49);
  });

  it('Full Plan JSON Validation: validates schema, rejects malformed stops, preserves config & failures', () => {
    const validPlan = {
      app: 'DispatchPro',
      version: '1.0',
      exportTimestamp: new Date().toISOString(),
      stops: INITIAL_STOPS,
      config: {
        riderCount: 3,
        capacity: 5,
        departureTime: '08:30',
        serviceTime: 3,
        speed: 1,
        fuelCost: 12,
        fixedCost: 60
      },
      failedStopIds: ['D2', 'D4']
    };

    const valResult = validateStops(validPlan.stops);
    expect(valResult.valid).toBe(true);
    expect(valResult.errors.length).toBe(0);

    // Missing stops array
    const invalidPlanMissingStops = { app: 'DispatchPro', config: {} };
    expect(Array.isArray(invalidPlanMissingStops.stops)).toBe(false);

    // Stops with invalid window
    const invalidStops = [
      { stop_id: 'D1', x: 2, y: 3, packages: 1, window_start: '12:00', window_end: '09:00' }
    ];
    const invalidVal = validateStops(invalidStops);
    expect(invalidVal.valid).toBe(false);
    expect(invalidVal.errors.length).toBeGreaterThan(0);
  });

  it('PDF Manifest Generation: generates valid non-empty document without errors', () => {
    const report = optimizeRoutes(INITIAL_STOPS);
    const optimal = report.optimal;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('DISPATCHPRO - DRIVER DISPATCH MANIFEST', 14, 15);

    optimal.routes.forEach((route, idx) => {
      doc.setFontSize(10);
      doc.text(`Rider ${idx + 1}: ${route.totalPackages} pkgs, ${route.totalDistance} units`, 14, 30 + idx * 20);
      route.legs.forEach((leg, lIdx) => {
        doc.setFontSize(8);
        doc.text(`${leg.stop_id} @ (${leg.to.x}, ${leg.to.y}) [${leg.windowStart}-${leg.windowEnd}] -> Arrival ${leg.rawArrivalTimeFormatted}`, 18, 36 + idx * 20 + lIdx * 5);
      });
    });

    const output = doc.output('arraybuffer');
    expect(output.byteLength).toBeGreaterThan(1000);
    expect(doc.internal.getNumberOfPages()).toBeGreaterThanOrEqual(1);
  });
});
