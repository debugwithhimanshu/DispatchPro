import React from 'react';
import { Package, Navigation, AlertTriangle, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';

export default function RiderRouteCard({ riderIndex, route, showLegDetails, onToggleLegDetails, fuelCost = 10, fixedCost = 50 }) {
  const isOverCapacity = route.isCapacityExceeded;
  const riderCost = route ? (Number(route.totalDistance || 0) * Number(fuelCost) + Number(fixedCost)) : 0;

  return (
    <div className={`border bg-theme-surface mb-2 overflow-hidden transition-colors font-mono ${isOverCapacity ? 'border-theme-error' : 'border-theme-border'}`}>
      {/* Header */}
      <div className="px-3 py-2 bg-theme-secondary border-b border-theme-border flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-theme-accentBg text-theme-accent border border-theme-border flex items-center justify-center text-xs font-bold">
            R{riderIndex + 1}
          </div>
          <span className="text-xs font-bold text-theme-text font-sans">Rider {riderIndex + 1}</span>
          <span className="text-[11px] text-theme-muted font-mono">{route.departureTime} → {route.returnTimeFormatted}</span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="flex items-center gap-0.5 text-theme-success font-semibold bg-theme-elevated px-2 py-0.5 border border-theme-border">
            ₹{riderCost.toLocaleString('en-IN')}
          </span>
          <span className={`flex items-center gap-1 font-medium ${isOverCapacity ? 'text-theme-error' : 'text-theme-muted'}`}>
            <Package className="w-3 h-3" />{route.totalPackages}/{route.capacity}
          </span>
          <span className="flex items-center gap-1 text-theme-muted font-medium">
            <Navigation className="w-3 h-3" />{route.totalDistance}u
          </span>
        </div>
      </div>

      <div className="px-3 py-2.5">
        {/* Sequence */}
        <div className="flex flex-wrap items-center gap-1 text-xs font-mono">
          <span className="px-1.5 py-0.5 bg-theme-secondary text-theme-muted border border-theme-border text-[10px]">DEPOT</span>
          {route.orderedStops.map((stop, idx) => (
            <React.Fragment key={stop.stop_id}>
              <ArrowRight className="w-3 h-3 text-theme-muted opacity-40 shrink-0" />
              <span className={`px-1.5 py-0.5 border text-[10px] font-semibold ${
                route.legs[idx]?.status === 'LATE'
                  ? 'bg-theme-accentBg text-theme-error border-theme-error'
                  : 'bg-theme-surface text-theme-text border-theme-border'
              }`}>
                {stop.stop_id}
              </span>
            </React.Fragment>
          ))}
          <ArrowRight className="w-3 h-3 text-theme-muted opacity-40 shrink-0" />
          <span className="px-1.5 py-0.5 bg-theme-secondary text-theme-muted border border-theme-border text-[10px]">DEPOT</span>
        </div>

        {isOverCapacity && (
          <div className="mt-2 flex items-center gap-1.5 text-xs text-theme-error bg-theme-accentBg border border-theme-error p-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />{route.capacityViolationDetails}
          </div>
        )}

        <button
          onClick={onToggleLegDetails}
          className="mt-2.5 flex items-center gap-1 text-xs text-theme-accent hover:underline transition-colors"
        >
          {showLegDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{showLegDetails ? 'Hide details' : 'View leg details'}</span>
        </button>

        {showLegDetails && (
          <div className="mt-2 overflow-x-auto border border-theme-border">
            <table className="w-full text-[10px] font-mono text-left">
              <thead className="bg-theme-secondary text-theme-muted uppercase border-b border-theme-border">
                <tr>
                  {['Stop', 'Dist', 'Arrival', 'Wait', 'Service', 'Window', 'Status'].map(h => (
                    <th key={h} className="px-2 py-1.5">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-theme-border text-theme-text">
                {route.legs.map((leg, i) => (
                  <tr key={i} className={leg.status === 'LATE' ? 'bg-theme-accentBg/60' : 'hover:bg-theme-secondary/40'}>
                    <td className="px-2 py-1 font-bold">{leg.stop_id}</td>
                    <td className="px-2 py-1">{leg.distance}</td>
                    <td className="px-2 py-1">{leg.rawArrivalTimeFormatted}</td>
                    <td className="px-2 py-1">{leg.waitMinutes > 0 ? `${leg.waitMinutes}m` : '—'}</td>
                    <td className="px-2 py-1">{leg.serviceStartTimeFormatted}–{leg.serviceEndTimeFormatted}</td>
                    <td className="px-2 py-1">{leg.windowStart}–{leg.windowEnd}</td>
                    <td className={`px-2 py-1 font-semibold ${leg.status === 'LATE' ? 'text-theme-error' : 'text-theme-success'}`}>
                      {leg.status === 'LATE' ? `LATE +${Math.round(leg.minutesLate)}m` : 'ON TIME'}
                    </td>
                  </tr>
                ))}
                <tr className="bg-theme-secondary text-theme-muted font-semibold">
                  <td className="px-2 py-1">↩ Depot</td>
                  <td className="px-2 py-1">{route.returnDistance}</td>
                  <td className="px-2 py-1">{route.returnTimeFormatted}</td>
                  <td colSpan={3} className="px-2 py-1">—</td>
                  <td className="px-2 py-1 text-theme-accent">CLOSED</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
