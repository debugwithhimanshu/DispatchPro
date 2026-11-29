import React, { useState, useMemo, useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext.jsx';
import Header from './components/Header.jsx';
import HeroSection from './components/HeroSection.jsx';
import DashboardStats from './components/DashboardStats.jsx';
import RouteMap from './components/RouteMap.jsx';
import OperationsPanel from './components/OperationsPanel.jsx';
import StrategyComparison from './components/StrategyComparison.jsx';
import StopTimeline from './components/StopTimeline.jsx';
import StopsEditor from './components/StopsEditor.jsx';
import ManualSimulator from './components/ManualSimulator.jsx';
import TestRunner from './components/TestRunner.jsx';
import DispatchPrintSheet from './components/DispatchPrintSheet.jsx';
import SavedPlansModal from './components/SavedPlansModal.jsx';
import { downloadDriverManifestPDF } from './utils/pdfExport.js';

import {
  INITIAL_STOPS,
  DEFAULT_CAPACITY,
  DEFAULT_DEPARTURE_TIME,
  DEFAULT_SERVICE_TIME,
  DEFAULT_SPEED,
  DEFAULT_RIDERS,
  DEFAULT_FUEL_COST,
  DEFAULT_FIXED_COST
} from './data/sampleStops.js';
import { optimizeRoutes, applyFailedStops, validateStops } from './utils/optimizer.js';

const STORAGE_KEY = 'dispatchpro_state_v1';

function getStoredState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.stops)) {
      return {
        stops: parsed.stops,
        config: {
          riderCount: parsed.config?.riderCount ?? DEFAULT_RIDERS,
          capacity: parsed.config?.capacity ?? DEFAULT_CAPACITY,
          departureTime: parsed.config?.departureTime ?? DEFAULT_DEPARTURE_TIME,
          serviceTime: parsed.config?.serviceTime ?? DEFAULT_SERVICE_TIME,
          speed: parsed.config?.speed ?? DEFAULT_SPEED,
          fuelCost: parsed.config?.fuelCost ?? DEFAULT_FUEL_COST,
          fixedCost: parsed.config?.fixedCost ?? DEFAULT_FIXED_COST
        },
        failedStopIds: new Set(Array.isArray(parsed.failedStopIds) ? parsed.failedStopIds : [])
      };
    }
  } catch (err) {
    console.warn('Failed to load saved state from localStorage:', err);
  }
  return null;
}

function MainApp() {
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'simulator' | 'tests' | 'print'
  
  // Restore from localStorage or default
  const savedState = useMemo(() => getStoredState(), []);

  const [stops, setStops] = useState(() => savedState?.stops || INITIAL_STOPS);
  const [selectedStrategy, setSelectedStrategy] = useState('optimal'); // 'baseline' | 'nearestNeighbor' | 'optimal'
  const [currentScenario, setCurrentScenario] = useState('A');
  const [failedStopIds, setFailedStopIds] = useState(() => savedState?.failedStopIds || new Set());
  const [isSavedPlansModalOpen, setIsSavedPlansModalOpen] = useState(false);

  // Feature 11: Undo / Redo History Stack (Max 50 entries)
  const [history, setHistory] = useState(() => [savedState?.stops || INITIAL_STOPS]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const updateStopsWithHistory = (newStops) => {
    setStops(newStops);
    setHistory(prev => {
      const sliced = prev.slice(0, historyIndex + 1);
      const nextHist = [...sliced, newStops];
      if (nextHist.length > 50) {
        return nextHist.slice(nextHist.length - 50);
      }
      return nextHist;
    });
    setHistoryIndex(prev => {
      const slicedLength = Math.min(historyIndex + 1, prev.length);
      return Math.min(slicedLength, 49);
    });
  };

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const handleUndo = () => {
    if (historyIndex > 0) {
      const nextIndex = historyIndex - 1;
      setHistoryIndex(nextIndex);
      setStops(history[nextIndex]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setStops(history[nextIndex]);
    }
  };

  // Keyboard shortcuts: Ctrl+Z (Undo), Ctrl+Shift+Z or Ctrl+Y (Redo)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      const key = e.key.toLowerCase();
      const isInput = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA';

      if (key === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          handleRedo();
        } else if (!isInput) {
          e.preventDefault();
          handleUndo();
        }
      } else if (key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [history, historyIndex]);

  // Fleet operational configuration
  const [config, setConfig] = useState(() => savedState?.config || {
    riderCount: DEFAULT_RIDERS,
    capacity: DEFAULT_CAPACITY,
    departureTime: DEFAULT_DEPARTURE_TIME,
    serviceTime: DEFAULT_SERVICE_TIME,
    speed: DEFAULT_SPEED,
    fuelCost: DEFAULT_FUEL_COST,
    fixedCost: DEFAULT_FIXED_COST
  });

  // Feature 1: Auto-save state to localStorage on every change
  useEffect(() => {
    try {
      const stateToSave = {
        stops,
        config,
        failedStopIds: Array.from(failedStopIds)
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch (err) {
      console.warn('Failed to auto-save state to localStorage:', err);
    }
  }, [stops, config, failedStopIds]);

  const handleUpdateConfig = (key, value) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  // Toggle stop failure
  const handleToggleFailed = (stopId) => {
    setFailedStopIds(prev => {
      const next = new Set(prev);
      if (next.has(stopId)) {
        next.delete(stopId);
      } else {
        next.add(stopId);
      }
      return next;
    });
  };

  // Filter out failed stops
  const { activeStops, failedStops } = useMemo(() => {
    return applyFailedStops(stops, failedStopIds);
  }, [stops, failedStopIds]);

  // Validation
  const validation = useMemo(() => {
    return validateStops(stops);
  }, [stops]);

  // Reactive Optimization Computation
  const optimizationResult = useMemo(() => {
    if (!validation.valid) {
      return {
        isValid: false,
        errors: validation.errors,
        baseline: null,
        nearestNeighbor: null,
        optimal: null,
        improvement: null
      };
    }

    return optimizeRoutes(activeStops, {
      riderCount: config.riderCount,
      capacity: config.capacity,
      departureTime: config.departureTime,
      serviceTime: config.serviceTime,
      speed: config.speed
    });
  }, [activeStops, config, validation]);

  // Selected Strategy Object
  const selectedStrategyData = useMemo(() => {
    if (!optimizationResult || !optimizationResult.isValid) return null;
    return optimizationResult[selectedStrategy] || optimizationResult.optimal;
  }, [optimizationResult, selectedStrategy]);

  // Stop row edit handlers
  const handleUpdateStop = (index, field, value) => {
    const copy = [...stops];
    copy[index] = { ...copy[index], [field]: value };
    updateStopsWithHistory(copy);
  };

  const getNextStopId = () => {
    let maxNum = 0;
    stops.forEach(s => {
      const match = String(s.stop_id).match(/^D(\d+)$/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    let nextNum = maxNum + 1;
    let nextId = `D${nextNum}`;
    while (stops.some(s => s.stop_id === nextId)) {
      nextNum++;
      nextId = `D${nextNum}`;
    }
    return nextId;
  };

  const handleAddStop = () => {
    const nextId = getNextStopId();
    const newStop = {
      stop_id: nextId,
      x: Math.floor(Math.random() * 8) + 1,
      y: Math.floor(Math.random() * 8) + 1,
      packages: 1,
      window_start: '09:00',
      window_end: '11:00',
      service_time: 2
    };
    updateStopsWithHistory([...stops, newStop]);
  };

  // Feature 2: Click-to-add stop on the map
  const handleAddStopAtCoord = (x, y) => {
    const nextId = getNextStopId();
    const newStop = {
      stop_id: nextId,
      x: Number(x),
      y: Number(y),
      packages: 1,
      window_start: '09:00',
      window_end: '12:00',
      service_time: 2
    };
    updateStopsWithHistory([...stops, newStop]);
  };

  const handleDeleteStop = (index) => {
    const stopToDelete = stops[index];
    if (stopToDelete) {
      setFailedStopIds(prev => {
        const next = new Set(prev);
        next.delete(stopToDelete.stop_id);
        return next;
      });
    }
    const newStops = stops.filter((_, i) => i !== index);
    updateStopsWithHistory(newStops);
  };

  const handleResetStops = () => {
    updateStopsWithHistory(INITIAL_STOPS);
    setFailedStopIds(new Set());
    setConfig({
      riderCount: DEFAULT_RIDERS,
      capacity: DEFAULT_CAPACITY,
      departureTime: DEFAULT_DEPARTURE_TIME,
      serviceTime: DEFAULT_SERVICE_TIME,
      speed: DEFAULT_SPEED,
      fuelCost: DEFAULT_FUEL_COST,
      fixedCost: DEFAULT_FIXED_COST
    });
    setCurrentScenario('A');
  };

  // Feature 1: Reset to default data clears localStorage
  const handleResetToDefault = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    handleResetStops();
    setSelectedStrategy('optimal');
  };

  // Feature 7: Drag stop updates coordinates live and recalculates
  const handleUpdateStopCoordinates = (stopId, x, y, isFinal = true) => {
    const idx = stops.findIndex(s => s.stop_id === stopId);
    if (idx === -1) return;
    if (stops[idx].x === x && stops[idx].y === y && !isFinal) return;

    const copy = [...stops];
    copy[idx] = { ...copy[idx], x, y };

    if (isFinal) {
      updateStopsWithHistory(copy);
    } else {
      setStops(copy);
    }
  };

  // Feature 9: Load saved plan snapshot
  const handleLoadSavedPlan = (savedPlan) => {
    if (!savedPlan) return;
    if (Array.isArray(savedPlan.stops)) updateStopsWithHistory(savedPlan.stops);
    if (savedPlan.config) setConfig(savedPlan.config);
    if (Array.isArray(savedPlan.failedStopIds)) setFailedStopIds(new Set(savedPlan.failedStopIds));
  };

  // Feature 8: Download driver manifest as PDF
  const handleDownloadPDF = () => {
    if (!selectedStrategyData) return;
    downloadDriverManifestPDF({
      strategyData: selectedStrategyData,
      scenarioName: `Scenario ${currentScenario}`,
      config
    });
  };

  const handleImportStops = (newStops) => {
    updateStopsWithHistory(newStops);
    setFailedStopIds(new Set());
  };

  // Feature 12: Full Plan Export as JSON
  const handleExportFullPlan = () => {
    const planData = {
      app: 'DispatchPro',
      version: '1.0',
      exportTimestamp: new Date().toISOString(),
      stops,
      config,
      failedStopIds: Array.from(failedStopIds),
      metrics: selectedStrategyData?.metrics || {}
    };

    const blob = new Blob([JSON.stringify(planData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dispatchpro_full_plan_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Feature 12: Full Plan Import from JSON
  const handleImportFullPlan = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const parsed = JSON.parse(text);

        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Invalid JSON file format.');
        }

        if (!Array.isArray(parsed.stops)) {
          throw new Error('Incompatible format: Missing "stops" array in JSON file.');
        }

        const validRes = validateStops(parsed.stops);
        if (!validRes.valid) {
          alert(`Plan Import Failed: Invalid stops data.\n${validRes.errors.join('\n')}`);
          return;
        }

        updateStopsWithHistory(parsed.stops);

        if (parsed.config && typeof parsed.config === 'object') {
          setConfig(prev => ({
            ...prev,
            riderCount: Number(parsed.config.riderCount) || prev.riderCount,
            capacity: Number(parsed.config.capacity) || prev.capacity,
            departureTime: parsed.config.departureTime || prev.departureTime,
            serviceTime: Number(parsed.config.serviceTime) ?? prev.serviceTime,
            speed: Number(parsed.config.speed) || prev.speed,
            fuelCost: Number(parsed.config.fuelCost) ?? prev.fuelCost,
            fixedCost: Number(parsed.config.fixedCost) ?? prev.fixedCost
          }));
        }

        if (Array.isArray(parsed.failedStopIds)) {
          setFailedStopIds(new Set(parsed.failedStopIds));
        } else {
          setFailedStopIds(new Set());
        }

        alert(`Full Plan imported successfully! Loaded ${parsed.stops.length} stops.`);
      } catch (err) {
        alert(`Failed to import plan: ${err.message || 'Corrupt or unreadable JSON file.'}`);
      }
    };
    reader.readAsText(file);
  };

  // Scenario Presets
  const handleLoadScenarioA = () => {
    handleResetStops();
    setCurrentScenario('A');
    setSelectedStrategy('optimal');
  };

  const handleLoadScenarioB = () => {
    updateStopsWithHistory(INITIAL_STOPS);
    setFailedStopIds(new Set());
    setCurrentScenario('B');
    setActiveTab('simulator');
  };

  const handleLoadScenarioC = () => {
    updateStopsWithHistory(INITIAL_STOPS);
    setFailedStopIds(new Set());
    setConfig(prev => ({ ...prev, capacity: 3 }));
    setCurrentScenario('C');
    setSelectedStrategy('optimal');
  };

  return (
    <div className="min-h-screen bg-theme-bg text-theme-text flex flex-col font-sans transition-colors selection:bg-theme-accentBg selection:text-theme-accent overflow-x-hidden">
      {/* 1. Header & Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onRunAcceptanceTests={() => setActiveTab('tests')}
        onOpenSavedPlans={() => setIsSavedPlansModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 overflow-x-hidden">
        {/* PRINT SHEET TAB */}
        {activeTab === 'print' && (
          <DispatchPrintSheet
            strategyData={selectedStrategyData}
            selectedStrategyName={selectedStrategyData?.strategyName || selectedStrategy}
            scenarioName={`Scenario ${currentScenario}`}
            onBack={() => setActiveTab('dashboard')}
            config={config}
          />
        )}

        {/* TESTS RUNNER TAB */}
        {activeTab === 'tests' && (
          <div className="no-print">
            <TestRunner currentStops={stops} />
          </div>
        )}

        {/* MANUAL SIMULATOR TAB */}
        {activeTab === 'simulator' && (
          <div className="no-print">
            <ManualSimulator stops={stops} config={config} />
          </div>
        )}

        {/* DASHBOARD / CONTROL CENTER TAB */}
        {activeTab === 'dashboard' && (
          <div className="no-print">
            {/* 2. Editorial Hero Section */}
            <HeroSection
              scenarioName={`Scenario ${currentScenario}`}
              riderCount={config.riderCount}
              activeStopsCount={activeStops.length}
              onOptimize={() => {
                setSelectedStrategy('optimal');
              }}
              onVerify={() => setActiveTab('tests')}
            />

            {/* 3. Five Key Operational Metrics */}
            <DashboardStats
              selectedStrategyData={selectedStrategyData}
              baselineData={optimizationResult?.baseline}
              improvement={optimizationResult?.improvement}
              config={config}
            />

            {/* 4. Two-Column Workspace: Map (Left ~67%) + Operations Panel (Right ~33%) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-8 items-stretch">
              {/* Left Column: Interactive Route Map */}
              <div className="lg:col-span-8 flex flex-col">
                <RouteMap
                  stops={activeStops}
                  strategyData={selectedStrategyData}
                  selectedStrategy={selectedStrategy}
                  onSelectStrategy={setSelectedStrategy}
                  onAddStopAtCoord={handleAddStopAtCoord}
                  onUpdateStopCoordinates={handleUpdateStopCoordinates}
                />
              </div>

              {/* Right Column: Operations Panel */}
              <div className="lg:col-span-4 flex flex-col">
                <OperationsPanel
                  config={config}
                  onUpdateConfig={handleUpdateConfig}
                  onLoadScenarioA={handleLoadScenarioA}
                  onLoadScenarioB={handleLoadScenarioB}
                  onLoadScenarioC={handleLoadScenarioC}
                  currentScenario={currentScenario}
                  optimizationResult={optimizationResult}
                  selectedStrategyData={selectedStrategyData}
                  onOptimize={() => setSelectedStrategy('optimal')}
                  onResetToDefault={handleResetToDefault}
                  onOpenSavedPlans={() => setIsSavedPlansModalOpen(true)}
                  onDownloadPDF={handleDownloadPDF}
                  onExportFullPlan={handleExportFullPlan}
                  onImportFullPlan={handleImportFullPlan}
                />
              </div>
            </div>

            {/* 5. Four Strategies Comparison */}
            <StrategyComparison
              optimizationResult={optimizationResult}
              selectedStrategy={selectedStrategy}
              onSelectStrategy={setSelectedStrategy}
              config={config}
            />

            {/* 6. Why This Route? Decision & Timeline Matrix */}
            {selectedStrategyData && (
              <StopTimeline
                strategyData={selectedStrategyData}
                selectedStrategyName={selectedStrategyData.strategyName}
                config={config}
              />
            )}

            {/* 7. Delivery Stops Matrix (Editable Table) */}
            <StopsEditor
              stops={stops}
              onUpdateStop={handleUpdateStop}
              onAddStop={handleAddStop}
              onDeleteStop={handleDeleteStop}
              onResetStops={handleResetStops}
              onResetToDefault={handleResetToDefault}
              onImportStops={handleImportStops}
              validationErrors={validation.errors}
              failedStopIds={failedStopIds}
              onToggleFailed={handleToggleFailed}
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onExportFullPlan={handleExportFullPlan}
              onImportFullPlan={handleImportFullPlan}
            />
          </div>
        )}
      </main>

      {/* Saved Plans & Plan Comparison Modal */}
      <SavedPlansModal
        isOpen={isSavedPlansModalOpen}
        onClose={() => setIsSavedPlansModalOpen(false)}
        currentStops={stops}
        currentConfig={config}
        currentFailedStopIds={failedStopIds}
        optimizationResult={optimizationResult}
        onLoadPlan={handleLoadSavedPlan}
      />

      {/* Editorial Footer */}
      <footer className="no-print bg-theme-surface border-t border-theme-border py-4 text-center text-xs font-mono text-theme-muted transition-colors">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <span>DISPATCHPRO • SOBHASARIA HACKFEST 2026 / H04</span>
          <span>SWISS EDITORIAL SYSTEM • LIGHT / DARK / AUTO MODES</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <MainApp />
    </ThemeProvider>
  );
}
