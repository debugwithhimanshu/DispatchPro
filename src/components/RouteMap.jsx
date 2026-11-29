import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Plus, Clock } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { timeToMinutes, minutesToTime } from '../utils/optimizer.js';

export default function RouteMap({
  stops = [],
  strategyData,
  selectedStrategy,
  onSelectStrategy,
  onAddStopAtCoord,
  onUpdateStopCoordinates
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const depot = { x: 0, y: 0 };
  const svgRef = useRef(null);

  // Palettes tuned for dark/light themes
  const RIDER_PALETTE = [
    { stroke: isDark ? '#E27A55' : '#C65332', bg: isDark ? 'bg-[#E27A55]' : 'bg-[#C65332]', name: 'Rider 1' },
    { stroke: isDark ? '#48A89A' : '#2A7A6E', bg: isDark ? 'bg-[#48A89A]' : 'bg-[#2A7A6E]', name: 'Rider 2' },
    { stroke: isDark ? '#A2C258' : '#6B8E23', bg: isDark ? 'bg-[#A2C258]' : 'bg-[#6B8E23]', name: 'Rider 3' },
    { stroke: isDark ? '#D89868' : '#8B5A2B', bg: isDark ? 'bg-[#D89868]' : 'bg-[#8B5A2B]', name: 'Rider 4' }
  ];

  // Theme-aware tokens for SVG canvas rendering
  const mapTheme = useMemo(() => {
    if (isDark) {
      return {
        canvasBg: 'bg-[#181916]',
        canvasBorder: 'border-[#353630]',
        gridLine: '#2E2F29',
        axisLine: '#4E5045',
        tickText: '#A4A299',
        depotBoxFill: '#F4F0E8',
        depotBoxStroke: '#181916',
        depotText: '#F4F0E8',
        stopText: '#F4F0E8',
        stopSubtext: '#A4A299',
        stopStroke: '#22231F',
        badgeBg: '#181916',
        badgeBorder: '#FFB020',
        badgeText: '#FFB020'
      };
    } else {
      return {
        canvasBg: 'bg-[#FAF8F3]',
        canvasBorder: 'border-[#DAD6CC]',
        gridLine: '#E4DFD3',
        axisLine: '#B0ABA0',
        tickText: '#77766F',
        depotBoxFill: '#242520',
        depotBoxStroke: '#242520',
        depotText: '#242520',
        stopText: '#242520',
        stopSubtext: '#6A6963',
        stopStroke: '#FFFFFF',
        badgeBg: '#242520',
        badgeBorder: '#C65332',
        badgeText: '#FFFFFF'
      };
    }
  }, [isDark]);

  // Drag stop state
  const [draggingStopId, setDraggingStopId] = useState(null);
  const [dragPos, setDragPos] = useState(null); // { x: dataX, y: dataY }
  const throttleTimeoutRef = useRef(null);

  // Calculate SVG bounds with padding
  const { minX, maxX, minY, maxY, scale, width, height, pad } = useMemo(() => {
    let allX = [depot.x, ...stops.map(s => Number(s.x) || 0)];
    let allY = [depot.y, ...stops.map(s => Number(s.y) || 0)];

    let min_x = Math.min(...allX);
    let max_x = Math.max(...allX);
    let min_y = Math.min(...allY);
    let max_y = Math.max(...allY);

    if (max_x - min_x < 6) {
      max_x += 3;
      min_x -= 3;
    }
    if (max_y - min_y < 6) {
      max_y += 3;
      min_y -= 3;
    }

    const svgWidth = 720;
    const svgHeight = 480;
    const padding = 54;

    const spanX = (max_x - min_x) || 1;
    const spanY = (max_y - min_y) || 1;

    const scaleX = (svgWidth - 2 * padding) / spanX;
    const scaleY = (svgHeight - 2 * padding) / spanY;
    const unifiedScale = Math.min(scaleX, scaleY);

    return {
      minX: min_x,
      maxX: max_x,
      minY: min_y,
      maxY: max_y,
      scale: unifiedScale,
      width: svgWidth,
      height: svgHeight,
      pad: padding
    };
  }, [stops]);

  const toSvgX = (x) => pad + (x - minX) * scale;
  const toSvgY = (y) => height - pad - (y - minY) * scale;

  const routes = strategyData?.routes || [];
  const unassigned = strategyData?.metrics?.unassignedStops || [];
  const unassignedIds = new Set(unassigned.map(u => u.stop_id));
  const totalDistance = strategyData?.metrics?.totalDistance !== undefined ? strategyData.metrics.totalDistance : '--';

  const xTicks = [];
  for (let x = Math.floor(minX); x <= Math.ceil(maxX); x += 2) {
    xTicks.push(x);
  }
  const yTicks = [];
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y += 2) {
    yTicks.push(y);
  }

  // --- Feature 2: Add Stop Mode State & Handler ---
  const [isAddStopMode, setIsAddStopMode] = useState(false);

  const handleMapClick = (e) => {
    if (!isAddStopMode || !onAddStopAtCoord) return;
    if (e.target.closest('[data-no-add]')) return;

    const svg = svgRef.current;
    if (!svg) return;

    const rect = svg.getBoundingClientRect();
    const clickSvgX = ((e.clientX - rect.left) / rect.width) * width;
    const clickSvgY = ((e.clientY - rect.top) / rect.height) * height;

    // Convert SVG coords back to data coords
    const dataX = Math.round(minX + (clickSvgX - pad) / scale);
    const dataY = Math.round(minY + (height - pad - clickSvgY) / scale);

    onAddStopAtCoord(dataX, dataY);
  };

  // --- Feature 7: Drag Stops on Map (Window-level Pointer Handling) ---
  const activeDragRef = useRef(null);

  const handlePointerDownStop = (e, stop) => {
    if (isAddStopMode) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return; // left click only for mouse; allow touch/pen
    e.preventDefault();
    e.stopPropagation();

    const stopId = stop.stop_id;
    const initialPos = { x: Number(stop.x), y: Number(stop.y) };
    setDraggingStopId(stopId);
    setDragPos(initialPos);
    activeDragRef.current = {
      stopId,
      ...initialPos,
      bounds: { minX, minY, scale, width, height, pad }
    };
  };

  useEffect(() => {
    if (!draggingStopId) return;

    const handleWindowPointerMove = (e) => {
      e.preventDefault();
      const svg = svgRef.current;
      if (!svg || !activeDragRef.current) return;
      const rect = svg.getBoundingClientRect();
      const bounds = activeDragRef.current.bounds || { minX, minY, scale, width, height, pad };
      const clickSvgX = ((e.clientX - rect.left) / rect.width) * bounds.width;
      const clickSvgY = ((e.clientY - rect.top) / rect.height) * bounds.height;

      const dataX = Math.round(bounds.minX + (clickSvgX - bounds.pad) / bounds.scale);
      const dataY = Math.round(bounds.minY + (bounds.height - bounds.pad - clickSvgY) / bounds.scale);

      setDragPos({ x: dataX, y: dataY });
      activeDragRef.current.x = dataX;
      activeDragRef.current.y = dataY;

      if (!throttleTimeoutRef.current && onUpdateStopCoordinates) {
        throttleTimeoutRef.current = setTimeout(() => {
          throttleTimeoutRef.current = null;
          if (activeDragRef.current) {
            onUpdateStopCoordinates(activeDragRef.current.stopId, activeDragRef.current.x, activeDragRef.current.y, false);
          }
        }, 30);
      }
    };

    const handleWindowPointerUp = (e) => {
      e.preventDefault();
      if (throttleTimeoutRef.current) {
        clearTimeout(throttleTimeoutRef.current);
        throttleTimeoutRef.current = null;
      }

      const dragInfo = activeDragRef.current;
      if (dragInfo && onUpdateStopCoordinates) {
        onUpdateStopCoordinates(dragInfo.stopId, dragInfo.x, dragInfo.y, true);
      }

      setDraggingStopId(null);
      setDragPos(null);
      activeDragRef.current = null;
    };

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: false });
    window.addEventListener('pointerup', handleWindowPointerUp, { passive: false });
    window.addEventListener('pointercancel', handleWindowPointerUp, { passive: false });

    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerUp);
    };
  }, [draggingStopId, minX, minY, scale, width, height, pad, onUpdateStopCoordinates]);

  // --- Feature 3: Route Animation Controls & State ---
  const { minDepartureMinutes, maxReturnMinutes } = useMemo(() => {
    if (!routes || routes.length === 0) {
      return { minDepartureMinutes: 540, maxReturnMinutes: 660 };
    }
    const depMins = Math.min(...routes.map(r => r.departureMinutes || 540));
    const retMins = Math.max(...routes.map(r => r.returnTime || depMins + 60));
    return { minDepartureMinutes: depMins, maxReturnMinutes: Math.max(depMins + 1, retMins) };
  }, [routes]);

  const [simTime, setSimTime] = useState(minDepartureMinutes);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 1, 2, 4

  // Reset or constrain simTime if timeline changes
  useEffect(() => {
    setSimTime(prev => {
      if (prev < minDepartureMinutes || prev > maxReturnMinutes) {
        return minDepartureMinutes;
      }
      return prev;
    });
  }, [minDepartureMinutes, maxReturnMinutes]);

  // RequestAnimationFrame animation loop
  useEffect(() => {
    if (!isPlaying) return;

    let animId;
    let lastTime = performance.now();

    const loop = (time) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      // 1 real second = 2.5 simulation minutes * playbackSpeed
      const simDelta = dt * 2.5 * playbackSpeed;

      setSimTime(prev => {
        const next = prev + simDelta;
        if (next >= maxReturnMinutes) {
          setIsPlaying(false);
          return maxReturnMinutes;
        }
        return next;
      });

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [isPlaying, playbackSpeed, maxReturnMinutes]);

  // Compute live rider positions and statuses from timeline
  const riderStates = useMemo(() => {
    return routes.map((route) => {
      if (!route || !route.legs || route.legs.length === 0) {
        return {
          x: depot.x,
          y: depot.y,
          isServing: false,
          servingStopId: null,
          statusText: 'Idle at Depot'
        };
      }

      // Pre-departure
      if (simTime <= route.departureMinutes) {
        return {
          x: depot.x,
          y: depot.y,
          isServing: false,
          servingStopId: null,
          statusText: `Ready at Depot (Departs ${route.departureTime})`
        };
      }

      // Along legs
      for (let i = 0; i < route.legs.length; i++) {
        const leg = route.legs[i];

        // Travel on leg
        if (simTime >= leg.departureFromPrevTime && simTime < leg.rawArrivalTime) {
          const duration = leg.rawArrivalTime - leg.departureFromPrevTime;
          const progress = duration > 0 ? (simTime - leg.departureFromPrevTime) / duration : 1;
          const clamped = Math.min(Math.max(progress, 0), 1);
          return {
            x: leg.from.x + clamped * (leg.to.x - leg.from.x),
            y: leg.from.y + clamped * (leg.to.y - leg.from.y),
            isServing: false,
            servingStopId: null,
            statusText: `Traveling to ${leg.stop_id}`
          };
        }

        // Early arrival: waiting for window start
        if (simTime >= leg.rawArrivalTime && simTime < leg.serviceStartTime) {
          return {
            x: leg.to.x,
            y: leg.to.y,
            isServing: false,
            servingStopId: null,
            statusText: `Waiting at ${leg.stop_id} (Window ${leg.windowStart})`
          };
        }

        // Actively serving stop
        if (simTime >= leg.serviceStartTime && simTime < leg.serviceEndTime) {
          return {
            x: leg.to.x,
            y: leg.to.y,
            isServing: true,
            servingStopId: leg.stop_id,
            statusText: `Serving ${leg.stop_id} (${leg.stop.packages} pkg)`
          };
        }
      }

      // Return leg back to depot
      const returnLeg = route.returnLeg;
      if (returnLeg && simTime >= returnLeg.departureTime && simTime < returnLeg.arrivalTime) {
        const duration = returnLeg.arrivalTime - returnLeg.departureTime;
        const progress = duration > 0 ? (simTime - returnLeg.departureTime) / duration : 1;
        const clamped = Math.min(Math.max(progress, 0), 1);
        return {
          x: returnLeg.from.x + clamped * (depot.x - returnLeg.from.x),
          y: returnLeg.from.y + clamped * (depot.y - returnLeg.from.y),
          isServing: false,
          servingStopId: null,
          statusText: 'Returning to Depot'
        };
      }

      // Route complete at depot
      return {
        x: depot.x,
        y: depot.y,
        isServing: false,
        servingStopId: null,
        statusText: `Completed (${route.returnTimeFormatted})`
      };
    });
  }, [routes, simTime, depot.x, depot.y]);

  // Set of stop IDs currently being served
  const activeServingStopIds = useMemo(() => {
    const set = new Set();
    riderStates.forEach(rs => {
      if (rs.isServing && rs.servingStopId) {
        set.add(rs.servingStopId);
      }
    });
    return set;
  }, [riderStates]);

  const handleTogglePlay = () => {
    if (simTime >= maxReturnMinutes) {
      setSimTime(minDepartureMinutes);
      setIsPlaying(true);
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const handleResetAnimation = () => {
    setIsPlaying(false);
    setSimTime(minDepartureMinutes);
  };

  return (
    <div className="border border-theme-border bg-theme-surface p-5 h-full flex flex-col justify-between transition-colors">
      {/* Map Header & Strategy Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-theme-border mb-3">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono uppercase tracking-widest text-theme-accent font-semibold">
              01 / CARTESIAN GRID
            </span>
            <span className="text-theme-border">|</span>
            <span className="text-xs font-mono text-theme-muted">
              DEPOT (0,0) → STOPS → DEPOT
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-theme-text">
            Interactive Route Plan
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {/* Add Stop Mode Toggle Button */}
          <button
            onClick={() => setIsAddStopMode(!isAddStopMode)}
            className={`min-h-[40px] px-3 py-1.5 text-xs font-mono uppercase font-bold tracking-wider border transition-colors flex items-center gap-1.5 ${
              isAddStopMode
                ? 'bg-theme-accent text-theme-surface border-theme-accent shadow-sm'
                : 'border-theme-border bg-theme-secondary text-theme-text hover:bg-theme-surface'
            }`}
            title="Toggle Add Stop mode to click anywhere on map and add a stop"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAddStopMode ? 'Add Stop: ON' : 'Add Stop Mode'}</span>
          </button>

          {/* Strategy Switcher with Live Distance */}
          <div className="flex items-center overflow-x-auto max-w-full border border-theme-border bg-theme-secondary p-0.5 text-xs font-mono whitespace-nowrap">
            <button
              onClick={() => onSelectStrategy('baseline')}
              className={`min-h-[36px] px-2.5 py-1.5 transition-colors uppercase font-medium ${
                selectedStrategy === 'baseline'
                  ? 'bg-theme-text text-theme-bg font-bold'
                  : 'text-theme-muted hover:text-theme-text'
              }`}
            >
              Baseline
            </button>
            <button
              onClick={() => onSelectStrategy('nearestNeighbor')}
              className={`min-h-[36px] px-2.5 py-1.5 transition-colors uppercase font-medium ${
                selectedStrategy === 'nearestNeighbor'
                  ? 'bg-theme-text text-theme-bg font-bold'
                  : 'text-theme-muted hover:text-theme-text'
              }`}
            >
              Nearest Neighbor
            </button>
            <button
              onClick={() => onSelectStrategy('clarkeWright')}
              className={`min-h-[36px] px-2.5 py-1.5 transition-colors uppercase font-medium ${
                selectedStrategy === 'clarkeWright'
                  ? 'bg-theme-text text-theme-bg font-bold'
                  : 'text-theme-muted hover:text-theme-text'
              }`}
            >
              Clarke-Wright
            </button>
            <button
              onClick={() => onSelectStrategy('optimal')}
              className={`min-h-[36px] px-2.5 py-1.5 transition-colors uppercase font-medium ${
                selectedStrategy === 'optimal'
                  ? 'bg-theme-accent text-theme-surface font-bold'
                  : 'text-theme-muted hover:text-theme-text'
              }`}
            >
              Optimal
            </button>

            <div className="min-h-[36px] flex items-center px-2.5 py-1 font-bold text-theme-text border-l border-theme-border tabular-nums">
              {totalDistance}u
            </div>
          </div>
        </div>
      </div>

      {/* Feature 3: Route Playback & Simulation Controls Bar */}
      <div className="mb-3 px-3 py-2 bg-theme-secondary border border-theme-border flex flex-wrap items-center justify-between gap-2.5 text-xs font-mono">
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Play / Pause */}
          <button
            onClick={handleTogglePlay}
            className={`min-h-[40px] px-3 py-1.5 border font-bold flex items-center gap-1 transition-colors ${
              isPlaying
                ? 'bg-theme-accent text-theme-surface border-theme-accent'
                : 'bg-theme-surface border-theme-border text-theme-text hover:bg-theme-elevated'
            }`}
            title={isPlaying ? 'Pause animation' : 'Play route simulation'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          {/* Reset button */}
          <button
            onClick={handleResetAnimation}
            className="min-h-[40px] p-2 border border-theme-border bg-theme-surface text-theme-muted hover:text-theme-text hover:bg-theme-elevated transition-colors"
            title="Reset to departure time"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Speed Buttons */}
          <div className="flex items-center border border-theme-border bg-theme-surface">
            {[1, 2, 4].map(spd => (
              <button
                key={spd}
                onClick={() => setPlaybackSpeed(spd)}
                className={`min-h-[40px] px-2.5 py-1 font-bold transition-colors ${
                  playbackSpeed === spd
                    ? 'bg-theme-text text-theme-bg'
                    : 'text-theme-muted hover:text-theme-text'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        {/* Time Clock Display & Scrub Slider */}
        <div className="w-full sm:flex-1 sm:w-auto min-w-[200px] flex items-center gap-2">
          <div className="min-h-[36px] flex items-center gap-1 font-bold text-theme-text bg-theme-surface border border-theme-border px-2 py-1 tabular-nums shrink-0">
            <Clock className="w-3.5 h-3.5 text-theme-accent" />
            <span>{minutesToTime(simTime)}</span>
          </div>

          <input
            type="range"
            min={minDepartureMinutes}
            max={maxReturnMinutes}
            step={0.5}
            value={simTime}
            onChange={(e) => {
              setIsPlaying(false);
              setSimTime(parseFloat(e.target.value));
            }}
            className="flex-1 accent-theme-accent cursor-pointer h-2 bg-theme-border"
            title="Drag to scrub timeline"
          />

          <span className="text-[11px] text-theme-muted tabular-nums shrink-0 hidden sm:inline">
            {minutesToTime(maxReturnMinutes)}
          </span>
        </div>

        {/* Live Rider Itinerary Status */}
        <div className="hidden md:flex items-center gap-2 text-xs">
          {routes.map((_, idx) => {
            const rs = riderStates[idx];
            const color = RIDER_PALETTE[idx % RIDER_PALETTE.length];
            return (
              <div key={idx} className="flex items-center gap-1.5 bg-theme-surface border border-theme-border px-2.5 py-1 text-[11px] shadow-2xs">
                <span className={`w-2.5 h-2.5 rounded-full ${color.bg} shrink-0`} />
                <span className="font-bold text-theme-text shrink-0">R{idx + 1}:</span>
                <span className="text-theme-muted whitespace-nowrap">{rs?.statusText || 'Idle'}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Map Canvas */}
      <div
        className={`relative ${mapTheme.canvasBg} border ${mapTheme.canvasBorder} overflow-hidden flex justify-center items-center flex-1 min-h-[320px] sm:min-h-[440px] transition-colors ${
          isAddStopMode ? 'cursor-crosshair' : 'cursor-default'
        }`}
        onClick={handleMapClick}
      >
        {/* Banner when Add Stop Mode is ON */}
        {isAddStopMode && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 bg-theme-accent text-theme-surface text-xs font-mono font-bold px-3 py-1 shadow-md uppercase tracking-wider flex items-center gap-1 pointer-events-none">
            <Plus className="w-3.5 h-3.5" />
            <span>Click map grid to place a new delivery stop</span>
          </div>
        )}

        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto max-h-[500px] select-none"
        >
          <defs>
            {RIDER_PALETTE.map((color, idx) => (
              <marker
                key={idx}
                id={`swiss-arrow-${idx}`}
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill={color.stroke} />
              </marker>
            ))}
          </defs>

          {/* Grid lines */}
          {xTicks.map((x) => (
            <line
              key={`gx-${x}`}
              x1={toSvgX(x)}
              y1={pad / 2}
              x2={toSvgX(x)}
              y2={height - pad / 2}
              stroke={mapTheme.gridLine}
              strokeDasharray="2,2"
              strokeWidth="1"
            />
          ))}
          {yTicks.map((y) => (
            <line
              key={`gy-${y}`}
              x1={pad / 2}
              y1={toSvgY(y)}
              x2={width - pad / 2}
              y2={toSvgY(y)}
              stroke={mapTheme.gridLine}
              strokeDasharray="2,2"
              strokeWidth="1"
            />
          ))}

          {/* Axes */}
          <line
            x1={toSvgX(0)}
            y1={pad / 2}
            x2={toSvgX(0)}
            y2={height - pad / 2}
            stroke={mapTheme.axisLine}
            strokeWidth="1.5"
          />
          <line
            x1={pad / 2}
            y1={toSvgY(0)}
            x2={width - pad / 2}
            y2={toSvgY(0)}
            stroke={mapTheme.axisLine}
            strokeWidth="1.5"
          />

          {/* Axis Labels */}
          {xTicks.map((x) => (
            <text
              key={`tx-${x}`}
              x={toSvgX(x)}
              y={height - pad / 3}
              fill={mapTheme.tickText}
              fontSize="10"
              fontFamily="monospace"
              textAnchor="middle"
            >
              {x}
            </text>
          ))}
          {yTicks.map((y) => (
            <text
              key={`ty-${y}`}
              x={pad / 3}
              y={toSvgY(y) + 3}
              fill={mapTheme.tickText}
              fontSize="10"
              fontFamily="monospace"
              textAnchor="middle"
            >
              {y}
            </text>
          ))}

          {/* Route Vectors */}
          {routes.map((route, rIdx) => {
            const color = RIDER_PALETTE[rIdx % RIDER_PALETTE.length];
            const legs = route.legs || [];
            if (legs.length === 0) return null;

            let pathString = `M ${toSvgX(depot.x)} ${toSvgY(depot.y)} `;
            legs.forEach((leg) => {
              pathString += `L ${toSvgX(leg.to.x)} ${toSvgY(leg.to.y)} `;
            });
            pathString += `L ${toSvgX(depot.x)} ${toSvgY(depot.y)}`;

            return (
              <g key={`route-${rIdx}`} data-no-add="true">
                <path
                  d={pathString}
                  fill="none"
                  stroke={color.stroke}
                  strokeWidth="4"
                  strokeOpacity="0.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={pathString}
                  fill="none"
                  stroke={color.stroke}
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  markerEnd={`url(#swiss-arrow-${rIdx % RIDER_PALETTE.length})`}
                />
              </g>
            );
          })}

          {/* Depot Node at (0,0) */}
          <g
            transform={`translate(${toSvgX(depot.x)}, ${toSvgY(depot.y)})`}
            data-no-add="true"
          >
            <rect x="-7" y="-7" width="14" height="14" fill={mapTheme.depotBoxFill} stroke={mapTheme.depotBoxStroke} strokeWidth="2" />
            <rect x="-3" y="-3" width="6" height="6" fill={isDark ? '#E27A55' : '#C65332'} />
            <text
              x="0"
              y="-12"
              fill={mapTheme.depotText}
              fontSize="10"
              fontWeight="bold"
              fontFamily="monospace"
              textAnchor="middle"
            >
              DEPOT (0,0)
            </text>
          </g>

          {/* Delivery Stop Nodes */}
          {stops.map((stop) => {
            const isUnassigned = unassignedIds.has(stop.stop_id);
            const isBeingServed = activeServingStopIds.has(stop.stop_id);
            let isLate = false;
            let assignedRiderIdx = -1;

            routes.forEach((r, idx) => {
              const leg = r.legs.find(l => l.stop_id === stop.stop_id);
              if (leg) {
                assignedRiderIdx = idx;
                if (leg.status === 'LATE') isLate = true;
              }
            });

            const isDragging = draggingStopId === stop.stop_id;
            const curDataX = isDragging && dragPos ? dragPos.x : Number(stop.x);
            const curDataY = isDragging && dragPos ? dragPos.y : Number(stop.y);
            const sx = toSvgX(curDataX);
            const sy = toSvgY(curDataY);
            const riderColor = assignedRiderIdx >= 0 ? RIDER_PALETTE[assignedRiderIdx % RIDER_PALETTE.length] : null;

            return (
              <g
                key={stop.stop_id}
                transform={`translate(${sx}, ${sy})`}
                data-no-add="true"
                onPointerDown={(e) => handlePointerDownStop(e, stop)}
                className={isAddStopMode ? '' : isDragging ? 'cursor-grabbing' : 'cursor-grab'}
                style={{ touchAction: 'none' }}
              >
                {/* Large invisible hit area to make dragging effortless */}
                <circle
                  r="20"
                  fill="transparent"
                  style={{ cursor: isAddStopMode ? 'crosshair' : isDragging ? 'grabbing' : 'grab' }}
                />

                {/* Dragging Live Coordinate Badge & Pulsing Halo */}
                {isDragging && (
                  <g pointerEvents="none">
                    <circle
                      r="22"
                      fill="#FFB020"
                      fillOpacity="0.25"
                      stroke="#FFB020"
                      strokeWidth="2"
                      strokeDasharray="4 2"
                    />
                    <rect x="-30" y="-38" width="60" height="18" fill={mapTheme.badgeBg} stroke={mapTheme.badgeBorder} strokeWidth="1.2" rx="3" />
                    <text x="0" y="-25" fill={mapTheme.badgeText} fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                      ({curDataX}, {curDataY})
                    </text>
                  </g>
                )}

                {/* Active Serving Stop Highlight Ring */}
                {isBeingServed && !isDragging && (
                  <g>
                    <circle
                      r="16"
                      fill="none"
                      stroke="#FFB020"
                      strokeWidth="2.5"
                      strokeDasharray="4 2"
                      className="animate-spin"
                    />
                    <circle
                      r="13"
                      fill="#FFB020"
                      fillOpacity="0.3"
                    />
                  </g>
                )}

                <circle
                  r={isDragging ? 10 : 7.5}
                  fill={isUnassigned ? '#55544E' : isLate ? (isDark ? '#F08078' : '#B83C32') : (riderColor?.stroke || '#77766F')}
                  stroke={isDragging ? '#FFB020' : isBeingServed ? '#FFB020' : mapTheme.stopStroke}
                  strokeWidth={isDragging ? '2.5' : isBeingServed ? '2.5' : '1.5'}
                />
                <text
                  x="0"
                  y="-11"
                  fill={isDragging ? '#FFB020' : isBeingServed ? '#FFB020' : isLate ? (isDark ? '#FF8A80' : '#B83C32') : mapTheme.stopText}
                  fontSize="11"
                  fontWeight="bold"
                  fontFamily="sans-serif"
                  textAnchor="middle"
                >
                  {stop.stop_id}
                </text>
                <text
                  x="0"
                  y="17"
                  fill={mapTheme.stopSubtext}
                  fontSize="8.5"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  {stop.packages}p | {stop.window_end}
                </text>
              </g>
            );
          })}

          {/* Animated Rider Markers along legs */}
          {routes.length > 0 && riderStates.map((rs, idx) => {
            const color = RIDER_PALETTE[idx % RIDER_PALETTE.length];
            const sx = toSvgX(rs.x);
            const sy = toSvgY(rs.y);

            return (
              <g
                key={`rider-live-${idx}`}
                transform={`translate(${sx}, ${sy})`}
                style={{ pointerEvents: 'none' }}
              >
                {/* Ping ring for live rider */}
                {isPlaying && (
                  <circle
                    r="14"
                    fill={color.stroke}
                    fillOpacity="0.25"
                    className="animate-ping"
                  />
                )}
                <circle
                  r="10"
                  fill={color.stroke}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  filter="drop-shadow(0 2px 4px rgba(0,0,0,0.5))"
                />
                <text
                  x="0"
                  y="3.5"
                  fill="#FFFFFF"
                  fontSize="9"
                  fontWeight="bold"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  R{idx + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Map Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-theme-border text-xs font-mono">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 border border-theme-text bg-theme-surface inline-flex items-center justify-center">
              <span className="w-1.5 h-1.5 bg-theme-accent" />
            </span>
            <span className="text-theme-text">Depot (0,0)</span>
          </div>

          {routes.map((r, idx) => {
            const color = RIDER_PALETTE[idx % RIDER_PALETTE.length];
            return (
              <div key={idx} className="flex items-center gap-1.5">
                <span className={`w-3 h-3 ${color.bg}`} />
                <span className="text-theme-text">
                  Rider {idx + 1} ({r.totalPackages} pkgs, {r.totalDistance}u)
                </span>
              </div>
            );
          })}

          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-theme-error" />
            <span className="text-theme-error">Late Stop</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFB020]" />
            <span className="text-[#FFB020]">Serving Stop</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#55544E]" />
            <span className="text-theme-muted">Unassigned</span>
          </div>
        </div>

        <div className="text-[11px] text-theme-muted">
          Closed-Loop Return Leg Vector Counts
        </div>
      </div>
    </div>
  );
}