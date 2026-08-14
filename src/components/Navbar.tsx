import React, { useState } from 'react';
import { Sparkles, Palette, Image as GalleryIcon, Sliders, RefreshCw, Sun, Moon, ChevronDown, Camera, Eye, EyeOff, Target, Grid, HelpCircle, Move, Undo2, Redo2 } from 'lucide-react';

interface NavbarProps {
  activeTab: 'play' | 'creator' | 'gallery';
  setActiveTab: (tab: 'play' | 'creator' | 'gallery') => void;
  onOpenFinishModal: () => void;
  onOpenRandomizeModal: () => void;
  savedCount: number;
  isLightMode: boolean;
  onToggleTheme: () => void;
  onReset: () => void;
  xrayMode: boolean;
  setXrayMode: (val: boolean) => void;
  highlightActiveLayer: boolean;
  setHighlightActiveLayer: (val: boolean) => void;
  showCheckeredBg: boolean;
  setShowCheckeredBg: (val: boolean) => void;
  hideControls: boolean;
  setHideControls: (val: boolean) => void;
  onOpenHelpModal: () => void;
  isPanMode: boolean;
  setIsPanMode: (val: boolean) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenFinishModal,
  savedCount,
  isLightMode,
  onToggleTheme,
  onReset,
  xrayMode,
  setXrayMode,
  highlightActiveLayer,
  setHighlightActiveLayer,
  showCheckeredBg,
  setShowCheckeredBg,
  hideControls,
  setHideControls,
  onOpenHelpModal,
  isPanMode,
  setIsPanMode,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
}) => {
  const [showNav, setShowNav] = useState(true);

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-2">
        {/* Brand Logo & Title Button (Toggles Nav Panel) */}
        <button
          onClick={() => setShowNav(!showNav)}
          className="flex items-center gap-2.5 p-1 rounded-2xl hover:bg-slate-800/80 transition-all text-left focus:outline-none focus:ring-2 focus:ring-pink-500/50 group"
          title={showNav ? "Hide Navigation Menu" : "Show Navigation Menu"}
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-pink-500 via-rose-400 to-amber-300 flex items-center justify-center shadow-md shadow-pink-500/20 group-hover:scale-105 transition-transform shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-bold text-base leading-tight tracking-tight bg-gradient-to-r from-pink-300 via-rose-200 to-amber-200 bg-clip-text text-transparent">
                Assetify Zetta
              </h1>
              <ChevronDown className={`w-3.5 h-3.5 text-pink-400 transition-transform duration-200 ${showNav ? 'rotate-180' : 'rotate-0'}`} />
            </div>
            <p className="text-[10px] text-slate-400 font-medium">Avatar Maker & Developer Studio</p>
          </div>
        </button>

        {/* Quick FAQ Button (Top Right Header Bluebox) */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenHelpModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:from-pink-600 hover:to-amber-600 text-white font-extrabold text-xs shadow-md shadow-pink-500/25 border border-pink-400/40 transition-all hover:scale-105 active:scale-95 shrink-0"
            title="Frequently Asked Questions & Guide"
          >
            <HelpCircle className="w-4 h-4" />
            <span>FAQ</span>
          </button>
        </div>
      </div>

      {/* Collapsible Navigation Panel */}
      {showNav && (
        <div className="max-w-7xl mx-auto px-4 pb-2.5">
          <div className="w-full flex flex-wrap items-center justify-between gap-2 bg-slate-800/90 p-1.5 rounded-2xl border border-slate-700/60 shadow-inner animate-fadeIn">
            {/* Navigation Mode Tabs */}
            <nav className="flex items-center gap-1">
              <button
                onClick={() => setActiveTab('play')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'play'
                    ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Dress Up Maker</span>
              </button>

              <button
                onClick={() => setActiveTab('creator')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'creator'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Developer Studio</span>
              </button>

              <button
                onClick={() => setActiveTab('gallery')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all relative ${
                  activeTab === 'gallery'
                    ? 'bg-gradient-to-r from-rose-500 to-purple-600 text-white shadow-md shadow-rose-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <GalleryIcon className="w-3.5 h-3.5" />
                <span>My Gallery</span>
                {savedCount > 0 && (
                  <span className="ml-1 bg-pink-500/30 text-pink-300 border border-pink-400/40 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                    {savedCount}
                  </span>
                )}
              </button>
            </nav>

            {/* Utility Toggles in Navbar */}
            <div className="flex items-center gap-1 pl-2 border-l border-slate-700/60">
              <button
                onClick={onToggleTheme}
                className="p-1.5 rounded-lg hover:bg-slate-700 text-amber-300 transition-all"
                title={isLightMode ? "Dark Mode" : "Light Mode"}
              >
                {isLightMode ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-400" />}
              </button>

              <button
                onClick={onReset}
                className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 transition-all"
                title="Reset Character"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={onUndo}
                disabled={!canUndo}
                className={`p-1.5 rounded-lg transition-all ${
                  canUndo
                    ? 'text-slate-300 hover:bg-slate-700 hover:text-white'
                    : 'text-slate-600 opacity-40 cursor-not-allowed'
                }`}
                title="Undo (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={onRedo}
                disabled={!canRedo}
                className={`p-1.5 rounded-lg transition-all ${
                  canRedo
                    ? 'text-slate-300 hover:bg-slate-700 hover:text-white'
                    : 'text-slate-600 opacity-40 cursor-not-allowed'
                }`}
                title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>

              <div className="w-[1px] h-4 bg-slate-700 mx-0.5" />

              <button
                onClick={() => setXrayMode(!xrayMode)}
                className={`p-1.5 rounded-lg transition-all ${xrayMode ? 'bg-amber-500/20 text-amber-300' : 'text-slate-300 hover:bg-slate-700'}`}
                title="X-Ray Mode"
              >
                {xrayMode ? <Eye className="w-4 h-4 text-amber-400" /> : <EyeOff className="w-4 h-4" />}
              </button>

              <button
                onClick={() => setIsPanMode(!isPanMode)}
                className={`p-1.5 rounded-lg transition-all ${isPanMode ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-300 hover:bg-slate-700'}`}
                title="Pan/Move Mode"
              >
                <Move className={`w-4 h-4 ${isPanMode ? 'text-indigo-400' : ''}`} />
              </button>

              <button
                onClick={() => setHighlightActiveLayer(!highlightActiveLayer)}
                className={`p-1.5 rounded-lg transition-all ${highlightActiveLayer ? 'bg-pink-500/20 text-pink-300' : 'text-slate-300 hover:bg-slate-700'}`}
                title="Toggle Highlight"
              >
                <Target className="w-4 h-4" />
              </button>

              <button
                onClick={() => setShowCheckeredBg(!showCheckeredBg)}
                className={`p-1.5 rounded-lg transition-all ${showCheckeredBg ? 'bg-indigo-600/20 text-indigo-300' : 'text-slate-300 hover:bg-slate-700'}`}
                title="Toggle Grid"
              >
                <Grid className="w-4 h-4" />
              </button>

              <button
                onClick={() => setHideControls(!hideControls)}
                className={`p-1.5 min-w-[32px] h-8 rounded-lg transition-all flex items-center justify-center ${hideControls ? 'bg-amber-500/20 text-amber-300' : 'text-slate-300 hover:bg-slate-700'}`}
                title={hideControls ? 'Show UI' : 'Hide UI'}
              >
                <span className="font-extrabold text-[11px]">UI</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
