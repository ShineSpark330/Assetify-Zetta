import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Palette, Image as GalleryIcon, Sliders, RefreshCw, Sun, Moon, ChevronDown, Camera, Eye, EyeOff, Target, Grid, HelpCircle, Move, Globe, Atom, Youtube, ExternalLink, X, Film } from 'lucide-react';

interface NavbarProps {
  activeTab: 'play' | 'animation' | 'creator' | 'gallery';
  setActiveTab: (tab: 'play' | 'animation' | 'creator' | 'gallery') => void;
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
  const [showSocials, setShowSocials] = useState(false);
  const socialsRef = useRef<HTMLDivElement>(null);

  // Close socials popover on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (socialsRef.current && !socialsRef.current.contains(e.target as Node)) {
        setShowSocials(false);
      }
    };
    if (showSocials) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [showSocials]);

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

        {/* Top Right Header: FAQ Button (shifted left) & Social Links Icon */}
        <div className="flex items-center gap-2 relative" ref={socialsRef}>
          <button
            onClick={onOpenHelpModal}
            id="navbar-faq-button"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:from-pink-600 hover:to-amber-600 text-white font-extrabold text-xs shadow-md shadow-pink-500/25 border border-pink-400/40 transition-all hover:scale-105 active:scale-95 shrink-0"
            title="Frequently Asked Questions & Guide"
          >
            <HelpCircle className="w-4 h-4" />
            <span>FAQ</span>
          </button>

          {/* Social / Developer Links Icon Button (Globe & Atom merged) */}
          <button
            onClick={() => setShowSocials(prev => !prev)}
            id="navbar-developer-social-button"
            className={`flex items-center justify-center w-8 h-8 rounded-xl transition-all border shrink-0 relative overflow-hidden ${
              showSocials
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/80 shadow-md shadow-cyan-500/25 scale-105'
                : 'bg-slate-800 hover:bg-slate-700/90 text-cyan-400 hover:text-cyan-300 border-slate-700 hover:border-cyan-500/50'
            }`}
            title="Developer Social Universe & Links (ShineSpark)"
            aria-label="Developer Socials and Links"
          >
            <div className="relative w-5 h-5 flex items-center justify-center">
              {/* Atom orbital rings */}
              <Atom className="w-5 h-5 text-cyan-400 absolute stroke-[1.8]" />
              {/* Globe center nucleus */}
              <Globe className="w-2.5 h-2.5 text-emerald-400 fill-emerald-500/30 stroke-[2.2]" />
            </div>
          </button>

          {/* Developer Socials Dropdown Popover */}
          {showSocials && (
            <div
              id="developer-socials-dropdown"
              className={`absolute top-full right-0 mt-2 w-72 sm:w-80 backdrop-blur-md border-2 border-cyan-500/70 rounded-2xl p-3.5 shadow-2xl z-50 animate-fadeIn ${
                isLightMode
                  ? 'bg-white/95 text-slate-900 shadow-slate-300/60'
                  : 'bg-slate-900/98 text-white shadow-slate-950'
              }`}
            >
              {/* Header */}
              <div className={`flex items-center justify-between pb-2.5 mb-2.5 border-b ${isLightMode ? 'border-slate-200' : 'border-slate-800'}`}>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-600 via-blue-600 to-emerald-500 flex items-center justify-center text-white shadow-sm relative overflow-hidden">
                    <div className="relative w-4 h-4 flex items-center justify-center">
                      <Atom className="w-4 h-4 text-cyan-200 absolute stroke-[2]" />
                      <Globe className="w-2 h-2 text-emerald-200 stroke-[2.5]" />
                    </div>
                  </div>
                  <div>
                    <h3 className={`text-xs font-extrabold ${isLightMode ? 'text-slate-900' : 'text-white'}`}>Social Universe</h3>
                    <p className={`text-[10px] ${isLightMode ? 'text-slate-500' : 'text-slate-400'}`}>Developer & Studio Links</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowSocials(false)}
                  id="close-developer-socials-button"
                  className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                    isLightMode
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white'
                  }`}
                  aria-label="Close socials"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Developer Profile Card */}
              <div className={`rounded-xl p-2.5 border mb-2.5 ${isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/80 border-slate-800'}`}>
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-pink-500 via-rose-500 to-amber-400 flex items-center justify-center text-white font-black text-xs shadow-md shrink-0">
                    SS
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span className={`font-bold text-xs truncate ${isLightMode ? 'text-slate-900' : 'text-white'}`}>ShineSpark</span>
                      <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                    </div>
                    <p className={`text-[10px] truncate ${isLightMode ? 'text-slate-500' : 'text-slate-400'}`}>Assetify Zetta Developer & Artist</p>
                  </div>
                </div>
              </div>

              {/* YouTube Channel Link */}
              <a
                href="https://m.youtube.com/c/ShineSpark330"
                target="_blank"
                rel="noopener noreferrer"
                id="developer-youtube-link"
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all group ${
                  isLightMode
                    ? 'bg-red-50 hover:bg-red-100/80 border-red-200 hover:border-red-400 shadow-sm'
                    : 'bg-gradient-to-r from-red-950/40 to-slate-950 border-red-900/50 hover:border-red-500/80 hover:bg-red-950/60'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform shadow-sm">
                    <Youtube className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className={`text-xs font-bold transition-colors flex items-center gap-1 ${
                      isLightMode ? 'text-slate-900 group-hover:text-red-600' : 'text-white group-hover:text-red-300'
                    }`}>
                      <span>YouTube Channel</span>
                      <ExternalLink className={`w-3 h-3 ${isLightMode ? 'opacity-60 group-hover:opacity-100 text-red-600' : 'opacity-70 group-hover:opacity-100'}`} />
                    </div>
                    <p className={`text-[10px] truncate ${isLightMode ? 'text-slate-500' : 'text-slate-400'}`}>@ShineSpark330</p>
                  </div>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 transition-colors ${
                  isLightMode
                    ? 'text-red-700 bg-red-100 border-red-300 group-hover:bg-red-200 group-hover:border-red-400'
                    : 'text-red-400 bg-red-500/10 border-red-500/20 group-hover:bg-red-500/20'
                }`}>
                  Visit
                </span>
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Navigation Panel */}
      {showNav && (
        <div className="max-w-7xl mx-auto px-2 sm:px-4 pb-2.5">
          <div className="w-full flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2 bg-slate-800/90 p-1.5 sm:p-2 rounded-2xl border border-slate-700/60 shadow-inner animate-fadeIn">
            {/* Navigation Mode Tabs (Horizontally scrollable with smooth pill styling) */}
            <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth whitespace-nowrap py-0.5 min-w-0">
              <button
                id="nav-tab-dressup"
                onClick={() => setActiveTab('play')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 whitespace-nowrap transition-all ${
                  activeTab === 'play'
                    ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/25 font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <Palette className="w-3.5 h-3.5 shrink-0" />
                <span>Dress Up <span className="hidden sm:inline">Maker</span></span>
              </button>

              <button
                id="nav-tab-animation"
                onClick={() => setActiveTab('animation')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 whitespace-nowrap transition-all ${
                  activeTab === 'animation'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 shadow-md shadow-cyan-500/25 font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <Film className="w-3.5 h-3.5 shrink-0" />
                <span>Animation <span className="hidden sm:inline">Maker</span></span>
              </button>

              <button
                id="nav-tab-creator"
                onClick={() => setActiveTab('creator')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 whitespace-nowrap transition-all ${
                  activeTab === 'creator'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25 font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <Sliders className="w-3.5 h-3.5 shrink-0" />
                <span>Developer <span className="hidden sm:inline">Studio</span></span>
              </button>

              <button
                id="nav-tab-gallery"
                onClick={() => setActiveTab('gallery')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 whitespace-nowrap transition-all relative ${
                  activeTab === 'gallery'
                    ? 'bg-gradient-to-r from-rose-500 to-purple-600 text-white shadow-md shadow-rose-500/25 font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <GalleryIcon className="w-3.5 h-3.5 shrink-0" />
                <span>My Gallery</span>
                {savedCount > 0 && (
                  <span className="ml-1 bg-pink-500/30 text-pink-300 border border-pink-400/40 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                    {savedCount}
                  </span>
                )}
              </button>
            </nav>

            {/* Utility Toggles in Navbar */}
            <div className="flex items-center justify-center md:justify-end gap-1 pt-1.5 md:pt-0 border-t md:border-t-0 md:border-l border-slate-700/60 shrink-0 overflow-x-auto no-scrollbar">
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
