import React, { useRef } from 'react';
import { Plus, Trash2, Ban, CheckCircle, Undo2, Redo2, Download, Upload } from 'lucide-react';
import { exportToCSV, exportToJSON, parseCSV, parseJSON } from '../utils/csv.js';

export default function StopsEditor({
  stops,
  onUpdateStop,
  onAddStop,
  onDeleteStop,
  onResetStops,
  onResetToDefault,
  onImportStops,
  validationErrors,
  failedStopIds,
  onToggleFailed,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onExportFullPlan,
  onImportFullPlan
}) {
  const fileInputRef = useRef(null);
  const planFileInputRef = useRef(null);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result;
        let parsedStops = [];
        if (file.name.endsWith('.json')) {
          parsedStops = parseJSON(text);
        } else {
          parsedStops = parseCSV(text);
        }
        onImportStops(parsedStops);
      } catch (err) {
        alert(`Failed to import file: ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const downloadFile = (content, filename, type) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCSV = () => {
    const csv = exportToCSV(stops);
    downloadFile(csv, 'dispatch_stops.csv', 'text/csv');
  };

  const handleExportJSON = () => {
    const json = exportToJSON(stops);
    downloadFile(json, 'dispatch_stops.json', 'application/json');
  };

  return (
    <section className="mb-8 border border-theme-border bg-theme-surface transition-colors">
      {/* Table Header and Toolbar */}
      <div className="p-4 sm:p-5 border-b border-theme-border flex flex-col md:flex-row md:items-center justify-between gap-3 bg-theme-secondary">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-theme-accent font-semibold mb-0.5">
            05 / DELIVERY MATRIX
          </div>
          <h2 className="text-xl font-bold tracking-tight text-theme-text">
            Delivery Stops
          </h2>
          <p className="text-xs font-mono text-theme-muted mt-0.5">
            Edit coordinates, demand, and delivery windows. Route calculations respond immediately.
          </p>
        </div>

        {/* Toolbar Buttons */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          {/* Undo / Redo Controls */}
          <div className="flex items-center border border-theme-border bg-theme-surface">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className={`min-h-[40px] px-2.5 py-1.5 flex items-center gap-1 transition-colors ${
                canUndo
                  ? 'hover:bg-theme-elevated text-theme-text'
                  : 'text-theme-muted opacity-40 cursor-not-allowed'
              }`}
              title="Undo stop edit (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <div className="w-[1px] h-5 bg-theme-border" />
            <button
              onClick={onRedo}
              disabled={!canRedo}
              className={`min-h-[40px] px-2.5 py-1.5 flex items-center gap-1 transition-colors ${
                canRedo
                  ? 'hover:bg-theme-elevated text-theme-text'
                  : 'text-theme-muted opacity-40 cursor-not-allowed'
              }`}
              title="Redo stop edit (Ctrl+Shift+Z or Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span>Redo</span>
            </button>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".csv,.json"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] px-3 py-1.5 bg-theme-surface border border-theme-border hover:bg-theme-elevated text-theme-text font-medium"
            title="Import stops CSV or JSON"
          >
            Import Stops
          </button>
          <button
            onClick={handleExportCSV}
            className="min-h-[40px] px-2.5 py-1.5 bg-theme-surface border border-theme-border hover:bg-theme-elevated text-theme-text font-medium"
            title="Export stops as CSV"
          >
            CSV
          </button>
          <button
            onClick={handleExportJSON}
            className="min-h-[40px] px-2.5 py-1.5 bg-theme-surface border border-theme-border hover:bg-theme-elevated text-theme-text font-medium"
            title="Export stops as JSON"
          >
            JSON
          </button>

          {/* Full Plan Export / Import (Phase 3) */}
          {onExportFullPlan && (
            <button
              onClick={onExportFullPlan}
              className="min-h-[40px] px-3 py-1.5 bg-theme-surface border border-theme-border hover:bg-theme-elevated text-theme-accent font-medium flex items-center gap-1"
              title="Export complete plan (stops + config + failures) as JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Plan</span>
            </button>
          )}

          {onImportFullPlan && (
            <>
              <input
                type="file"
                ref={planFileInputRef}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportFullPlan(file);
                  e.target.value = '';
                }}
                accept=".json,application/json"
                className="hidden"
              />
              <button
                onClick={() => planFileInputRef.current?.click()}
                className="min-h-[40px] px-3 py-1.5 bg-theme-surface border border-theme-border hover:bg-theme-elevated text-theme-accent font-medium flex items-center gap-1"
                title="Import complete plan JSON file"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Plan</span>
              </button>
            </>
          )}

          <button
            onClick={onResetToDefault || onResetStops}
            className="min-h-[40px] px-3 py-1.5 bg-theme-surface border border-theme-border hover:bg-theme-accentBg text-theme-error font-medium"
            title="Clear stored data and reload defaults"
          >
            Reset
          </button>
          <button
            onClick={onAddStop}
            className="min-h-[40px] px-3.5 py-1.5 bg-theme-text hover:opacity-90 text-theme-bg font-bold uppercase tracking-wider flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Stop</span>
          </button>
        </div>
      </div>

      {/* Validation Errors banner */}
      {validationErrors && validationErrors.length > 0 && (
        <div className="p-3 bg-theme-accentBg border-b border-theme-error text-xs font-mono text-theme-error">
          <strong>Validation Errors:</strong>
          <ul className="list-disc list-inside mt-1 space-y-0.5">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Stops Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-mono">
          <thead className="bg-theme-secondary text-theme-muted uppercase border-b border-theme-border">
            <tr>
              <th className="px-3 py-2.5">Stop ID</th>
              <th className="px-3 py-2.5">X Coord</th>
              <th className="px-3 py-2.5">Y Coord</th>
              <th className="px-3 py-2.5">Packages</th>
              <th className="px-3 py-2.5">Service (min)</th>
              <th className="px-3 py-2.5">Window Start</th>
              <th className="px-3 py-2.5">Window End</th>
              <th className="px-3 py-2.5 text-center">Status</th>
              <th className="px-3 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-theme-border">
            {stops.map((stop, index) => {
              const isFailed = failedStopIds?.has(stop.stop_id);
              return (
                <tr
                  key={index}
                  className={`hover:bg-theme-secondary/50 transition-colors ${
                    isFailed ? 'bg-theme-accentBg/60 opacity-60' : ''
                  }`}
                >
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={stop.stop_id}
                      onChange={(e) => onUpdateStop(index, 'stop_id', e.target.value)}
                      className="w-20 min-h-[36px] px-2 py-1 font-bold text-xs text-theme-text border border-theme-border bg-theme-surface focus:border-theme-accent focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={stop.x}
                      onChange={(e) => onUpdateStop(index, 'x', Number(e.target.value))}
                      className="w-16 min-h-[36px] px-2 py-1 text-xs text-theme-text border border-theme-border bg-theme-surface focus:border-theme-accent focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={stop.y}
                      onChange={(e) => onUpdateStop(index, 'y', Number(e.target.value))}
                      className="w-16 min-h-[36px] px-2 py-1 text-xs text-theme-text border border-theme-border bg-theme-surface focus:border-theme-accent focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="1"
                      value={stop.packages}
                      onChange={(e) => onUpdateStop(index, 'packages', parseInt(e.target.value, 10) || 1)}
                      className="w-16 min-h-[36px] px-2 py-1 font-bold text-xs text-theme-accent border border-theme-border bg-theme-surface focus:border-theme-accent focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      value={stop.service_time !== undefined && stop.service_time !== null ? stop.service_time : 2}
                      onChange={(e) => onUpdateStop(index, 'service_time', Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-16 min-h-[36px] px-2 py-1 text-xs text-theme-text border border-theme-border bg-theme-surface focus:border-theme-accent focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="time"
                      value={stop.window_start}
                      onChange={(e) => onUpdateStop(index, 'window_start', e.target.value)}
                      className="w-24 min-h-[36px] px-2 py-1 text-xs text-theme-text border border-theme-border bg-theme-surface focus:border-theme-accent focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="time"
                      value={stop.window_end}
                      onChange={(e) => onUpdateStop(index, 'window_end', e.target.value)}
                      className="w-24 min-h-[36px] px-2 py-1 text-xs text-theme-text border border-theme-border bg-theme-surface focus:border-theme-accent focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => onToggleFailed(stop.stop_id)}
                      className={`inline-flex items-center justify-center min-h-[36px] gap-1 px-2.5 py-1 text-xs font-bold uppercase tracking-wider border transition-colors ${
                        isFailed
                          ? 'border-theme-error bg-theme-error text-theme-surface'
                          : 'border-theme-success bg-theme-elevated text-theme-success hover:bg-theme-secondary'
                      }`}
                      title={isFailed ? 'Restore to planning' : 'Mark as failed delivery'}
                    >
                      {isFailed ? (
                        <>
                          <Ban className="w-3.5 h-3.5" />
                          <span>FAILED</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>ACTIVE</span>
                        </>
                      )}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      onClick={() => onDeleteStop(index)}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center p-1 text-theme-muted hover:text-theme-error transition-colors"
                      title="Delete Stop"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
