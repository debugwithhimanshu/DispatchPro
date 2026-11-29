import React from 'react';
import { PlayCircle, Printer, Bookmark } from 'lucide-react';
import ThemeToggle from './ThemeToggle.jsx';

export default function Header({
  activeTab,
  setActiveTab,
  onRunAcceptanceTests,
  onOpenSavedPlans
}) {
  return (
    <header className="no-print bg-theme-surface border-b border-theme-border sticky top-0 z-40 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Left: Brand Icon + Wordmark + H04 Badge */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-md bg-[#181916] flex items-center justify-center border border-theme-border shadow-2xs overflow-hidden shrink-0">
                <svg viewBox="0 0 64 64" className="w-5 h-5" fill="none">
                  <path d="M 20 44 L 46 18 L 46 44 Z" stroke="#C65332" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
                  <circle cx="46" cy="18" r="4.5" fill="#48A89A" stroke="#F4F0E8" strokeWidth="2" />
                  <circle cx="46" cy="44" r="4.5" fill="#E27A55" stroke="#F4F0E8" strokeWidth="2" />
                  <rect x="14" y="38" width="12" height="12" fill="#F4F0E8" stroke="#181916" strokeWidth="2" />
                  <rect x="18" y="42" width="4" height="4" fill="#C65332" />
                </svg>
              </div>
              <span className="font-bold text-base tracking-tight text-theme-text font-sans">
                DISPATCH<span className="font-light text-theme-accent">PRO</span>
              </span>
            </div>

            <span className="hidden sm:inline-block text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 border border-theme-border text-theme-muted bg-theme-secondary">
              H04 / Route Optimizer
            </span>

            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-mono text-theme-success pl-2 border-l border-theme-border">
              <span className="w-1.5 h-1.5 bg-theme-success inline-block" />
              Offline Ready
            </span>
          </div>

          {/* Center/Right: Navigation Tabs + Theme Toggle + Verify Button */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            <nav className="flex items-center space-x-1 sm:space-x-2 text-xs font-mono">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-2.5 sm:px-3 py-1.5 transition-colors uppercase tracking-wider text-[11px] font-semibold border-b-2 ${
                  activeTab === 'dashboard'
                    ? 'border-theme-accent text-theme-accent'
                    : 'border-transparent text-theme-muted hover:text-theme-text'
                }`}
              >
                Control Center
              </button>
              <button
                onClick={() => setActiveTab('simulator')}
                className={`px-2.5 sm:px-3 py-1.5 transition-colors uppercase tracking-wider text-[11px] font-semibold border-b-2 ${
                  activeTab === 'simulator'
                    ? 'border-theme-accent text-theme-accent'
                    : 'border-transparent text-theme-muted hover:text-theme-text'
                }`}
              >
                Manual Simulator
              </button>
              <button
                onClick={() => setActiveTab('tests')}
                className={`px-2.5 sm:px-3 py-1.5 transition-colors uppercase tracking-wider text-[11px] font-semibold border-b-2 ${
                  activeTab === 'tests'
                    ? 'border-theme-accent text-theme-accent'
                    : 'border-transparent text-theme-muted hover:text-theme-text'
                }`}
              >
                Run Tests
              </button>
              <button
                onClick={() => setActiveTab('print')}
                className={`hidden md:inline-flex items-center space-x-1 px-3 py-1.5 transition-colors uppercase tracking-wider text-[11px] font-semibold border-b-2 ${
                  activeTab === 'print'
                    ? 'border-theme-accent text-theme-accent'
                    : 'border-transparent text-theme-muted hover:text-theme-text'
                }`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Sheet</span>
              </button>
            </nav>

            {/* Saved Plans Button */}
            {onOpenSavedPlans && (
              <button
                onClick={onOpenSavedPlans}
                className="hidden sm:inline-flex items-center space-x-1.5 px-2.5 py-1.5 transition-colors uppercase tracking-wider text-[11px] font-semibold border border-theme-border bg-theme-surface hover:bg-theme-secondary text-theme-text"
                title="Saved Plans Archive & Compare"
              >
                <Bookmark className="w-3.5 h-3.5 text-theme-accent" />
                <span>Plans</span>
              </button>
            )}

            {/* Appearance Mode Selector */}
            <ThemeToggle />

            {/* Verify Engine Button */}
            <button
              onClick={onRunAcceptanceTests}
              className="inline-flex items-center space-x-1.5 bg-theme-accent hover:bg-theme-accentHover text-theme-surface text-[11px] font-mono uppercase tracking-wider font-semibold px-2.5 sm:px-3 py-1.5 transition-colors shadow-2xs"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Verify Engine</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
