import React, { useState, useEffect } from 'react';
import { X, BookmarkPlus, FolderOpen, Trash2, ArrowLeftRight, Check, AlertCircle, Calendar } from 'lucide-react';

const SAVED_PLANS_KEY = 'dispatchpro_saved_plans_v1';

export function getSavedPlans() {
  try {
    const raw = localStorage.getItem(SAVED_PLANS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

export function savePlansToStorage(plans) {
  try {
    localStorage.setItem(SAVED_PLANS_KEY, JSON.stringify(plans));
  } catch (err) {
    console.error('Failed to save plans to localStorage:', err);
  }
}

export default function SavedPlansModal({
  isOpen,
  onClose,
  currentStops,
  currentConfig,
  currentFailedStopIds,
  optimizationResult,
  onLoadPlan
}) {
  const [plans, setPlans] = useState([]);
  const [planName, setPlanName] = useState('');
  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'save' | 'compare'
  const [selectedPlanAId, setSelectedPlanAId] = useState('');
  const [selectedPlanBId, setSelectedPlanBId] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  useEffect(() => {
    if (isOpen) {
      const loaded = getSavedPlans();
      setPlans(loaded);
      if (loaded.length >= 2) {
        setSelectedPlanAId(loaded[0].id);
        setSelectedPlanBId(loaded[1].id);
      } else if (loaded.length === 1) {
        setSelectedPlanAId(loaded[0].id);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentMetrics = optimizationResult?.optimal?.metrics || optimizationResult?.baseline?.metrics || {};
  const fuelCost = currentConfig.fuelCost ?? 10;
  const fixedCost = currentConfig.fixedCost ?? 50;
  const currentTotalDistance = currentMetrics.totalDistance !== undefined ? currentMetrics.totalDistance : 0;
  const currentRidersCount = optimizationResult?.optimal?.routes?.length || currentConfig.riderCount || 2;
  const currentTotalCost = typeof currentTotalDistance === 'number'
    ? currentTotalDistance * fuelCost + currentRidersCount * fixedCost
    : 0;

  const handleSaveCurrentPlan = (e) => {
    e.preventDefault();
    const finalName = planName.trim() || `Plan ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const newPlan = {
      id: `plan_${Date.now()}`,
      name: finalName,
      createdAt: new Date().toISOString(),
      stops: JSON.parse(JSON.stringify(currentStops)),
      config: JSON.parse(JSON.stringify(currentConfig)),
      failedStopIds: Array.from(currentFailedStopIds),
      metrics: {
        totalDistance: currentTotalDistance,
        totalAssignedPackages: currentMetrics.totalAssignedPackages || 0,
        totalDemandPackages: currentMetrics.totalDemandPackages || 0,
        totalLateStops: currentMetrics.totalLateStops || 0,
        totalStopsCount: currentStops.length,
        totalCost: currentTotalCost,
        riderCount: currentConfig.riderCount,
        capacity: currentConfig.capacity
      }
    };

    const updated = [newPlan, ...plans];
    setPlans(updated);
    savePlansToStorage(updated);
    if (!selectedPlanAId || !updated.some(p => p.id === selectedPlanAId)) {
      setSelectedPlanAId(newPlan.id);
    }
    if (!selectedPlanBId || !updated.some(p => p.id === selectedPlanBId)) {
      setSelectedPlanBId(updated[1]?.id || newPlan.id);
    }
    setPlanName('');
    setActiveTab('list');
    setFeedbackMsg({ type: 'success', text: `Plan "${finalName}" saved successfully!` });
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  const handleDeletePlan = (planId, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this saved plan?')) return;
    const updated = plans.filter(p => p.id !== planId);
    setPlans(updated);
    savePlansToStorage(updated);
    if (selectedPlanAId === planId) setSelectedPlanAId(updated[0]?.id || '');
    if (selectedPlanBId === planId) setSelectedPlanBId(updated[1]?.id || updated[0]?.id || '');
  };

  const handleApplyPlan = (plan) => {
    onLoadPlan(plan);
    onClose();
  };

  // Robust fallback resolution ensures planA and planB always resolve when plans exist
  const effectivePlanAId = (selectedPlanAId && plans.some(p => p.id === selectedPlanAId))
    ? selectedPlanAId
    : plans[0]?.id || '';
  const effectivePlanBId = (selectedPlanBId && plans.some(p => p.id === selectedPlanBId))
    ? selectedPlanBId
    : (plans[1]?.id || plans[0]?.id || '');

  const planA = plans.find(p => p.id === effectivePlanAId);
  const planB = plans.find(p => p.id === effectivePlanBId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs font-mono">
      <div className="bg-theme-surface border border-theme-border text-theme-text w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl transition-colors">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-theme-border flex items-center justify-between bg-theme-secondary">
          <div className="flex items-center space-x-2">
            <span className="text-xs uppercase tracking-widest text-theme-accent font-semibold">
              PLAN ARCHIVE
            </span>
            <span className="text-theme-border">|</span>
            <h3 className="text-base font-bold text-theme-text font-sans">
              Saved Dispatch Plans & Comparison
            </h3>
          </div>

          <button
            onClick={onClose}
            className="p-1 text-theme-muted hover:text-theme-text transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-theme-border bg-theme-surface text-xs font-bold">
          <button
            onClick={() => setActiveTab('list')}
            className={`flex-1 min-h-[44px] py-2.5 px-2 sm:px-4 uppercase tracking-wider flex items-center justify-center gap-1.5 sm:gap-2 border-b-2 transition-colors ${
              activeTab === 'list'
                ? 'border-theme-accent text-theme-accent bg-theme-accentBg/20'
                : 'border-transparent text-theme-muted hover:text-theme-text'
            }`}
          >
            <FolderOpen className="w-4 h-4 shrink-0" />
            <span>
              <span className="hidden sm:inline">Saved Plans</span>
              <span className="sm:hidden">Plans</span> ({plans.length})
            </span>
          </button>

          <button
            onClick={() => setActiveTab('save')}
            className={`flex-1 min-h-[44px] py-2.5 px-2 sm:px-4 uppercase tracking-wider flex items-center justify-center gap-1.5 sm:gap-2 border-b-2 transition-colors ${
              activeTab === 'save'
                ? 'border-theme-accent text-theme-accent bg-theme-accentBg/20'
                : 'border-transparent text-theme-muted hover:text-theme-text'
            }`}
          >
            <BookmarkPlus className="w-4 h-4 shrink-0" />
            <span>
              <span className="hidden sm:inline">Save Current Snapshot</span>
              <span className="sm:hidden">Save</span>
            </span>
          </button>

          <button
            onClick={() => setActiveTab('compare')}
            className={`flex-1 min-h-[44px] py-2.5 px-2 sm:px-4 uppercase tracking-wider flex items-center justify-center gap-1.5 sm:gap-2 border-b-2 transition-colors ${
              activeTab === 'compare'
                ? 'border-theme-accent text-theme-accent bg-theme-accentBg/20'
                : 'border-transparent text-theme-muted hover:text-theme-text'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4 shrink-0" />
            <span>
              <span className="hidden sm:inline">Compare Plans</span>
              <span className="sm:hidden">Compare</span>
            </span>
          </button>
        </div>

        {/* Feedback message banner */}
        {feedbackMsg && (
          <div className="p-3 bg-theme-accentBg text-theme-accent text-xs font-bold border-b border-theme-border flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>{feedbackMsg.text}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="p-5 overflow-y-auto flex-1">
          {/* TAB 1: LIST PLANS */}
          {activeTab === 'list' && (
            <div>
              {plans.length === 0 ? (
                <div className="text-center py-10 border border-dashed border-theme-border text-theme-muted">
                  <BookmarkPlus className="w-8 h-8 mx-auto mb-2 text-theme-muted opacity-60" />
                  <p className="text-sm font-semibold">No saved plans yet.</p>
                  <p className="text-xs mt-1">Switch to "Save Current Snapshot" to preserve this route scenario.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {plans.map((p) => {
                    const m = p.metrics || {};
                    const dateStr = new Date(p.createdAt).toLocaleString('en-IN', {
                      dateStyle: 'short',
                      timeStyle: 'short'
                    });

                    return (
                      <div
                        key={p.id}
                        className="border border-theme-border bg-theme-surface hover:border-theme-muted p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                      >
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-sm text-theme-text font-sans">{p.name}</span>
                            <span className="text-[10px] text-theme-muted flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {dateStr}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-theme-muted">
                            <span>Stops: <strong className="text-theme-text">{m.totalStopsCount || p.stops?.length || 0}</strong></span>
                            <span>Distance: <strong className="text-theme-text">{m.totalDistance || 0}u</strong></span>
                            <span>Pkgs: <strong className="text-theme-text">{m.totalAssignedPackages || 0}/{m.totalDemandPackages || 0}</strong></span>
                            <span>Late: <strong className={m.totalLateStops > 0 ? 'text-theme-error' : 'text-theme-success'}>{m.totalLateStops || 0}</strong></span>
                            <span>Est. Cost: <strong className="text-theme-text">₹{(m.totalCost || 0).toLocaleString('en-IN')}</strong></span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleApplyPlan(p)}
                            className="min-h-[44px] px-3.5 py-2 bg-theme-accent hover:bg-theme-accentHover text-theme-surface font-bold text-xs uppercase tracking-wider transition-colors shadow-2xs"
                          >
                            Load Plan
                          </button>
                          <button
                            onClick={(e) => handleDeletePlan(p.id, e)}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 border border-theme-border text-theme-muted hover:text-theme-error hover:border-theme-error transition-colors"
                            title="Delete snapshot"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SAVE PLAN */}
          {activeTab === 'save' && (
            <form onSubmit={handleSaveCurrentPlan} className="space-y-4 max-w-lg mx-auto py-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-theme-muted font-bold mb-1.5">
                  Plan Snapshot Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Scenario A - Fleet 2 Riders 4 Cap"
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 border border-theme-border bg-theme-secondary text-theme-text font-bold text-xs focus:border-theme-accent focus:outline-none"
                  autoFocus
                />
              </div>

              {/* Current Metrics Preview */}
              <div className="p-3 border border-theme-border bg-theme-secondary text-xs space-y-1.5">
                <span className="text-[10px] uppercase text-theme-muted font-bold">Snapshot Data Preview</span>
                <div className="flex justify-between">
                  <span className="text-theme-muted">Total Stops & Packages:</span>
                  <span className="font-bold text-theme-text">{currentStops.length} stops ({currentMetrics.totalAssignedPackages || 0} pkgs)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-theme-muted">Total Distance:</span>
                  <span className="font-bold text-theme-text">{currentTotalDistance} units</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-theme-muted">Riders / Capacity:</span>
                  <span className="font-bold text-theme-text">{currentConfig.riderCount} riders, {currentConfig.capacity} max pkgs</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-theme-muted">Estimated Cost:</span>
                  <span className="font-bold text-theme-accent">₹{currentTotalCost.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 px-4 bg-theme-text text-theme-bg font-bold text-xs uppercase tracking-widest hover:opacity-90 transition-opacity"
              >
                Confirm & Save Snapshot
              </button>
            </form>
          )}

          {/* TAB 3: COMPARE PLANS */}
          {activeTab === 'compare' && (
            <div>
              {plans.length < 2 ? (
                <div className="text-center py-10 border border-dashed border-theme-border text-theme-muted">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-60" />
                  <p className="text-sm font-semibold">At least 2 saved plans required for comparison.</p>
                  <p className="text-xs mt-1">Save multiple plan variants to view metrics side-by-side.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Selectors */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block uppercase tracking-wider text-theme-muted font-bold mb-1">
                        Select Plan A
                      </label>
                      <select
                        value={effectivePlanAId}
                        onChange={(e) => setSelectedPlanAId(e.target.value)}
                        className="w-full min-h-[44px] px-2.5 py-1.5 border border-theme-border bg-theme-secondary text-theme-text font-bold focus:border-theme-accent focus:outline-none"
                      >
                        {plans.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block uppercase tracking-wider text-theme-muted font-bold mb-1">
                        Select Plan B
                      </label>
                      <select
                        value={effectivePlanBId}
                        onChange={(e) => setSelectedPlanBId(e.target.value)}
                        className="w-full min-h-[44px] px-2.5 py-1.5 border border-theme-border bg-theme-secondary text-theme-text font-bold focus:border-theme-accent focus:outline-none"
                      >
                        {plans.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Side-by-Side Comparison Matrix */}
                  {planA && planB && (
                    <div className="overflow-x-auto border border-theme-border">
                      <table className="w-full text-left text-xs font-mono">
                        <thead className="bg-theme-secondary border-b border-theme-border uppercase text-theme-muted">
                          <tr>
                            <th className="p-3">Key Metric</th>
                            <th className="p-3 text-right">Plan A: {planA.name}</th>
                            <th className="p-3 text-right">Plan B: {planB.name}</th>
                            <th className="p-3 text-right">Delta (B vs A)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-theme-border">
                          {/* Distance */}
                          <tr>
                            <td className="p-3 font-semibold text-theme-muted">Total Distance</td>
                            <td className="p-3 text-right font-bold tabular-nums">{planA.metrics?.totalDistance ?? 0}u</td>
                            <td className="p-3 text-right font-bold tabular-nums">{planB.metrics?.totalDistance ?? 0}u</td>
                            <td className="p-3 text-right font-bold tabular-nums">
                              {(() => {
                                const diff = (planB.metrics?.totalDistance ?? 0) - (planA.metrics?.totalDistance ?? 0);
                                const isBetter = diff < 0;
                                return (
                                  <span className={isBetter ? 'text-theme-success' : diff > 0 ? 'text-theme-error' : 'text-theme-muted'}>
                                    {diff > 0 ? `+${diff}u` : `${diff}u`}
                                  </span>
                                );
                              })()}
                            </td>
                          </tr>

                          {/* Packages Delivered */}
                          <tr>
                            <td className="p-3 font-semibold text-theme-muted">Assigned Packages</td>
                            <td className="p-3 text-right tabular-nums">{planA.metrics?.totalAssignedPackages ?? 0} / {planA.metrics?.totalDemandPackages ?? 0}</td>
                            <td className="p-3 text-right tabular-nums">{planB.metrics?.totalAssignedPackages ?? 0} / {planB.metrics?.totalDemandPackages ?? 0}</td>
                            <td className="p-3 text-right font-bold tabular-nums">
                              {(() => {
                                const diff = (planB.metrics?.totalAssignedPackages ?? 0) - (planA.metrics?.totalAssignedPackages ?? 0);
                                return (
                                  <span className={diff > 0 ? 'text-theme-success' : diff < 0 ? 'text-theme-error' : 'text-theme-muted'}>
                                    {diff > 0 ? `+${diff}` : diff} pkgs
                                  </span>
                                );
                              })()}
                            </td>
                          </tr>

                          {/* Lateness Violations */}
                          <tr>
                            <td className="p-3 font-semibold text-theme-muted">Late Deliveries</td>
                            <td className="p-3 text-right tabular-nums">{planA.metrics?.totalLateStops ?? 0}</td>
                            <td className="p-3 text-right tabular-nums">{planB.metrics?.totalLateStops ?? 0}</td>
                            <td className="p-3 text-right font-bold tabular-nums">
                              {(() => {
                                const diff = (planB.metrics?.totalLateStops ?? 0) - (planA.metrics?.totalLateStops ?? 0);
                                return (
                                  <span className={diff < 0 ? 'text-theme-success' : diff > 0 ? 'text-theme-error' : 'text-theme-muted'}>
                                    {diff > 0 ? `+${diff}` : diff} late
                                  </span>
                                );
                              })()}
                            </td>
                          </tr>

                          {/* Total Cost */}
                          <tr>
                            <td className="p-3 font-semibold text-theme-muted">Estimated Fleet Cost</td>
                            <td className="p-3 text-right font-bold text-theme-accent tabular-nums">₹{(planA.metrics?.totalCost ?? 0).toLocaleString('en-IN')}</td>
                            <td className="p-3 text-right font-bold text-theme-accent tabular-nums">₹{(planB.metrics?.totalCost ?? 0).toLocaleString('en-IN')}</td>
                            <td className="p-3 text-right font-bold tabular-nums">
                              {(() => {
                                const diff = (planB.metrics?.totalCost ?? 0) - (planA.metrics?.totalCost ?? 0);
                                return (
                                  <span className={diff < 0 ? 'text-theme-success' : diff > 0 ? 'text-theme-error' : 'text-theme-muted'}>
                                    {diff > 0 ? `+₹${diff.toLocaleString('en-IN')}` : `-₹${Math.abs(diff).toLocaleString('en-IN')}`}
                                  </span>
                                );
                              })()}
                            </td>
                          </tr>

                          {/* Total Stops */}
                          <tr>
                            <td className="p-3 font-semibold text-theme-muted">Stop Count</td>
                            <td className="p-3 text-right tabular-nums">{planA.stops?.length ?? 0} stops</td>
                            <td className="p-3 text-right tabular-nums">{planB.stops?.length ?? 0} stops</td>
                            <td className="p-3 text-right text-theme-muted tabular-nums">
                              {((planB.stops?.length ?? 0) - (planA.stops?.length ?? 0)) >= 0 ? `+${(planB.stops?.length ?? 0) - (planA.stops?.length ?? 0)}` : (planB.stops?.length ?? 0) - (planA.stops?.length ?? 0)}
                            </td>
                          </tr>

                          {/* Capacity Config */}
                          <tr>
                            <td className="p-3 font-semibold text-theme-muted">Riders / Capacity</td>
                            <td className="p-3 text-right tabular-nums">{planA.config?.riderCount ?? 2}R / {planA.config?.capacity ?? 4}cap</td>
                            <td className="p-3 text-right tabular-nums">{planB.config?.riderCount ?? 2}R / {planB.config?.capacity ?? 4}cap</td>
                            <td className="p-3 text-right text-theme-muted tabular-nums">—</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-theme-border bg-theme-secondary flex justify-between items-center text-xs text-theme-muted">
          <span>Storage: Browser localStorage</span>
          <button
            onClick={onClose}
            className="px-3 py-1.5 border border-theme-border bg-theme-surface text-theme-text font-semibold hover:bg-theme-elevated"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
