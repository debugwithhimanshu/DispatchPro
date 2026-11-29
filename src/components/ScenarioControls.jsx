import React from 'react';
import { SlidersHorizontal } from 'lucide-react';

const inputCls =
  'w-full min-h-[44px] px-2.5 py-1.5 text-xs font-mono border border-theme-border bg-theme-secondary text-theme-text font-bold focus:border-theme-accent focus:outline-none transition-colors';

const SCENARIOS = [
  { id: 'A', label: 'Scenario A', desc: 'Default (Cap 4)', handler: 'A' },
  { id: 'B', label: 'Scenario B', desc: 'Late Delivery Demo', handler: 'B' },
  { id: 'C', label: 'Scenario C', desc: 'Capacity 3 Stress', handler: 'C' },
];

export default function ScenarioControls({
  config,
  onUpdateConfig,
  onLoadScenarioA,
  onLoadScenarioB,
  onLoadScenarioC,
  currentScenario,
}) {
  const handlers = { A: onLoadScenarioA, B: onLoadScenarioB, C: onLoadScenarioC };

  return (
    <div className="bg-theme-surface border border-theme-border p-4 mb-6 transition-colors font-mono">
      <div className="flex flex-col md:flex-row md:items-center gap-5">

        {/* Scenarios */}
        <div className="flex-1">
          <p className="text-xs font-semibold text-theme-muted uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-theme-accent" /> Preset Scenarios
          </p>
          <div className="flex flex-wrap gap-2">
            {SCENARIOS.map(sc => (
              <button
                key={sc.id}
                onClick={handlers[sc.id]}
                className={`min-h-[44px] px-3 py-1.5 text-xs border transition-colors flex items-center gap-1.5 ${
                  currentScenario === sc.id
                    ? 'bg-theme-accent text-theme-surface border-theme-accent font-bold'
                    : 'bg-theme-secondary text-theme-text border-theme-border hover:bg-theme-elevated'
                }`}
              >
                <span>{sc.label}</span>
                <span className={`text-[10px] ${currentScenario === sc.id ? 'opacity-80' : 'text-theme-muted'}`}>
                  {sc.desc}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="hidden md:block w-px h-12 bg-theme-border" />

        {/* Config inputs */}
        <div className="flex flex-wrap items-end gap-3 sm:gap-4">
          {[
            { label: 'Riders', key: 'riderCount', type: 'number', min: 1, max: 5, width: 'w-20' },
            { label: 'Capacity', key: 'capacity', type: 'number', min: 1, width: 'w-20' },
            { label: 'Departure', key: 'departureTime', type: 'time', width: 'w-28' },
            { label: 'Service (min)', key: 'serviceTime', type: 'number', min: 0, width: 'w-24' },
            { label: 'Fuel (₹/u)', key: 'fuelCost', type: 'number', min: 0, width: 'w-24' },
            { label: 'Fixed (₹)', key: 'fixedCost', type: 'number', min: 0, width: 'w-24' },
          ].map(({ label, key, type, min, max, width }) => (
            <div key={key}>
              <label className="block text-[11px] uppercase tracking-wider text-theme-muted mb-1">{label}</label>
              <input
                type={type}
                min={min}
                max={max}
                value={config[key]}
                onChange={e =>
                  onUpdateConfig(key, type === 'number' ? parseInt(e.target.value, 10) || min || 0 : e.target.value)
                }
                className={`${inputCls} ${width}`}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
