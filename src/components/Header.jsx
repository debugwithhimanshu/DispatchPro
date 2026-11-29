import React, { useState } from 'react';
import { PlayCircle, Printer, Bookmark, Menu, X, LayoutDashboard, SlidersHorizontal, CheckSquare } from 'lucide-react';
import ThemeToggle from './ThemeToggle.jsx';

export default function Header({
  activeTab,
  setActiveTab,
  onRunAcceptanceTests,
  onOpenSavedPlans
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  return (
    <header className="no-print bg-theme-surface border-b border-theme-border sticky top-0 z-40 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Left: Brand Icon + Wordmark + H04 Badge */}
          <div className="flex items-center space-x-3">
            <div
              className="flex items-center space-x-2 cursor-pointer"
              onClick={() => handleSelectTab('dashboard')}
            >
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

            <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-mono text-theme-success pl-2 border-l border-theme-border">
              <span className="w-1.5 h-1.5 bg-theme-success inline-block" />
              Offline Ready
            </span>
          </div>

          {/* Desktop Navigation Tabs + Theme Toggle + Verify Button */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            <nav className="hidden md:flex items-center space-x-1 lg:space-x-2 text-xs font-mono">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-2.5 lg:px-3 py-1.5 transition-colors uppercase tracking-wider text-[11px] font-semibold border-b-2 ${
                  activeTab === 'dashboard'
                    ? 'border-theme-accent text-theme-accent'
                    : 'border-transparent text-theme-muted hover:text-theme-text'
                }`}
              >
                Control Center
              </button>
              <button
                onClick={() => setActiveTab('simulator')}
                className={`px-2.5 lg:px-3 py-1.5 transition-colors uppercase tracking-wider text-[11px] font-semibold border-b-2 ${
                  activeTab === 'simulator'
                    ? 'border-theme-accent text-theme-accent'
                    : 'border-transparent text-theme-muted hover:text-theme-text'
                }`}
              >
                Manual Simulator
              </button>
              <button
                onClick={() => setActiveTab('tests')}
                className={`px-2.5 lg:px-3 py-1.5 transition-colors uppercase tracking-wider text-[11px] font-semibold border-b-2 ${
                  activeTab === 'tests'
                    ? 'border-theme-accent text-theme-accent'
                    : 'border-transparent text-theme-muted hover:text-theme-text'
                }`}
              >
                Run Tests
              </button>
              <button
                onClick={() => setActiveTab('print')}
                className={`inline-flex items-center space-x-1 px-2.5 lg:px-3 py-1.5 transition-colors uppercase tracking-wider text-[11px] font-semibold border-b-2 ${
                  activeTab === 'print'
                    ? 'border-theme-accent text-theme-accent'
                    : 'border-transparent text-theme-muted hover:text-theme-text'
                }`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Sheet</span>
              </button>
            </nav>

            {/* Saved Plans Button (Desktop) */}
            {onOpenSavedPlans && (
              <button
                onClick={onOpenSavedPlans}
                className="hidden md:inline-flex items-center space-x-1.5 px-2.5 py-1.5 transition-colors uppercase tracking-wider text-[11px] font-semibold border border-theme-border bg-theme-surface hover:bg-theme-secondary text-theme-text"
                title="Saved Plans Archive & Compare"
              >
                <Bookmark className="w-3.5 h-3.5 text-theme-accent" />
                <span>Plans</span>
              </button>
            )}

            {/* Appearance Mode Selector */}
            <ThemeToggle />

            {/* Verify Engine Button (Desktop) */}
            <button
              onClick={onRunAcceptanceTests}
              className="hidden md:inline-flex items-center space-x-1.5 bg-theme-accent hover:bg-theme-accentHover text-theme-surface text-[11px] font-mono uppercase tracking-wider font-semibold px-3 py-1.5 transition-colors shadow-2xs"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Verify Engine</span>
            </button>

            {/* Mobile Hamburger Toggle Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden flex items-center justify-center min-w-[44px] min-h-[44px] p-2 border border-theme-border bg-theme-surface text-theme-text hover:bg-theme-secondary transition-colors"
              aria-label="Toggle Navigation Menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5 text-theme-accent" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Collapsible Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-theme-border bg-theme-surface px-4 py-3 space-y-2 font-mono text-xs shadow-lg animate-fadeIn">
          <button
            onClick={() => handleSelectTab('dashboard')}
            className={`w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 border transition-colors uppercase tracking-wider font-semibold ${
              activeTab === 'dashboard'
                ? 'bg-theme-accent text-theme-surface border-theme-accent'
                : 'border-theme-border bg-theme-secondary text-theme-text'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Control Center</span>
          </button>

          <button
            onClick={() => handleSelectTab('simulator')}
            className={`w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 border transition-colors uppercase tracking-wider font-semibold ${
              activeTab === 'simulator'
                ? 'bg-theme-accent text-theme-surface border-theme-accent'
                : 'border-theme-border bg-theme-secondary text-theme-text'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Manual Simulator</span>
          </button>

          <button
            onClick={() => handleSelectTab('tests')}
            className={`w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 border transition-colors uppercase tracking-wider font-semibold ${
              activeTab === 'tests'
                ? 'bg-theme-accent text-theme-surface border-theme-accent'
                : 'border-theme-border bg-theme-secondary text-theme-text'
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            <span>Run Acceptance Tests</span>
          </button>

          <button
            onClick={() => handleSelectTab('print')}
            className={`w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 border transition-colors uppercase tracking-wider font-semibold ${
              activeTab === 'print'
                ? 'bg-theme-accent text-theme-surface border-theme-accent'
                : 'border-theme-border bg-theme-secondary text-theme-text'
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>Print Manifest Sheet</span>
          </button>

          <div className="pt-2 border-t border-theme-border flex gap-2">
            {onOpenSavedPlans && (
              <button
                onClick={() => {
                  onOpenSavedPlans();
                  setIsMobileMenuOpen(false);
                }}
                className="flex-1 min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 border border-theme-border bg-theme-secondary text-theme-text font-bold uppercase tracking-wider"
              >
                <Bookmark className="w-4 h-4 text-theme-accent" />
                <span>Saved Plans</span>
              </button>
            )}

            <button
              onClick={() => {
                onRunAcceptanceTests();
                setIsMobileMenuOpen(false);
              }}
              className="flex-1 min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 bg-theme-accent text-theme-surface font-bold uppercase tracking-wider shadow-2xs"
            >
              <PlayCircle className="w-4 h-4" />
              <span>Verify Engine</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
