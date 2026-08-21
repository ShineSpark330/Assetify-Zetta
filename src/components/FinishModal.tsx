import React, { useState, useEffect, useRef } from 'react';
import { PicrewMakerPreset, CharacterState, SavedCreation } from '../types';
import { exportToPng, exportToFormat, ExportFormat } from '../utils/imageUtils';
import { X, Share2, Heart, Check, Sparkles, Grid, Download, ChevronUp, Image as ImageIcon, Loader2 } from 'lucide-react';
import confetti from 'canvas-confetti';

interface FinishModalProps {
  isOpen: boolean;
  onClose: () => void;
  preset: PicrewMakerPreset;
  state: CharacterState;
  onSaveToGallery: (creation: SavedCreation) => void;
}

export const FinishModal: React.FC<FinishModalProps> = ({
  isOpen,
  onClose,
  preset,
  state,
  onSaveToGallery,
}) => {
  const [title, setTitle] = useState('My Picrew O.C.');
  const [transparentBg, setTransparentBg] = useState(false);
  const [exportWidth, setExportWidth] = useState<number>(600);
  const [exportHeight, setExportHeight] = useState<number>(600);
  const [exportScale, setExportScale] = useState(1);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isRendering, setIsRendering] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showSaveMenu, setShowSaveMenu] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);

  const CANVAS_PRESETS = [
    { label: '1:1 (600×600)', width: 600, height: 600 },
    { label: '16:9 (1280×720)', width: 1280, height: 720 },
    { label: '3:2 (600×400)', width: 600, height: 400 },
    { label: '4:3 (800×600)', width: 800, height: 600 },
    { label: '9:16 (720×1280)', width: 720, height: 1280 },
    { label: '3:4 (600×800)', width: 600, height: 800 },
  ];

  const FORMAT_OPTIONS: {
    format: ExportFormat;
    label: string;
    extension: string;
    description: string;
    badgeColor: string;
  }[] = [
    {
      format: 'png',
      label: 'PNG Image',
      extension: '.png',
      description: 'Lossless quality • Supports transparent background',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    },
    {
      format: 'svg',
      label: 'SVG Vector',
      extension: '.svg',
      description: 'Scalable vector • Embedded raster & vector layers',
      badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    },
    {
      format: 'jpg',
      label: 'JPEG / JPG',
      extension: '.jpg',
      description: 'High compatibility • Standard solid background',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    },
    {
      format: 'webp',
      label: 'WebP Image',
      extension: '.webp',
      description: 'Modern compact web format • Supports transparency',
      badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    },
    {
      format: 'gif',
      label: 'GIF Image',
      extension: '.gif',
      description: 'Indexed 256-color palette • Sticker & avatar format',
      badgeColor: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
    },
  ];

  useEffect(() => {
    if (isOpen) {
      generatePreview();
      setIsSaved(false);
      setShowSaveMenu(false);
      setExportingFormat(null);
    }
  }, [isOpen, transparentBg, exportWidth, exportHeight, exportScale, state]);

  // Click outside to close Save as menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowSaveMenu(false);
      }
    };
    if (showSaveMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [showSaveMenu]);

  const generatePreview = async () => {
    setIsRendering(true);
    try {
      const url = await exportToPng(preset, state, {
        transparentBg,
        exportWidth: exportWidth || 600,
        exportHeight: exportHeight || 600,
        exportScale,
      });
      setPreviewUrl(url);
    } catch (err) {
      console.error('Failed to generate PNG preview:', err);
    } finally {
      setIsRendering(false);
    }
  };

  if (!isOpen) return null;

  const handleSaveAsFormat = async (format: ExportFormat) => {
    if (exportingFormat) return;
    setExportingFormat(format);

    try {
      const result = await exportToFormat(preset, state, {
        format,
        transparentBg,
        exportWidth: exportWidth || 600,
        exportHeight: exportHeight || 600,
        exportScale,
      });

      const fileName = `${(title || 'picrew_oc').toLowerCase().replace(/\s+/g, '_')}_${result.width}x${result.height}.${result.extension}`;

      // Trigger download
      const a = document.createElement('a');
      a.href = result.url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setShowSaveMenu(false);

      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
      });
    } catch (err) {
      console.error(`Failed to export as ${format}:`, err);
    } finally {
      setExportingFormat(null);
    }
  };

  const handleShareNative = async () => {
    if (!previewUrl) return;

    const scaledW = (exportWidth || 600) * exportScale;
    const scaledH = (exportHeight || 600) * exportScale;
    const fileName = `${(title || 'picrew_oc').toLowerCase().replace(/\s+/g, '_')}_${scaledW}x${scaledH}.png`;

    if (navigator.share && typeof navigator.canShare === 'function') {
      try {
        const response = await fetch(previewUrl);
        const blob = await response.blob();
        const file = new File([blob], fileName, { type: 'image/png' });

        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: title || 'My Avatar Creation',
            text: 'Check out my O.C. avatar creation created with Assetify Zetta!',
            files: [file],
          });

          setShowSaveMenu(false);
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
          });
          return;
        }
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        console.log('Native share failed, downloading PNG instead:', err);
      }
    }

    // Fallback
    handleSaveAsFormat('png');
  };

  const handleSaveToGallery = () => {
    if (!previewUrl) return;
    const newCreation: SavedCreation = {
      id: 'creation-' + Date.now(),
      title: title || 'Untitled O.C.',
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      dataUrl: previewUrl,
      state,
      tags: ['Picrew', `${exportWidth}×${exportHeight}`, transparentBg ? 'Transparent' : 'Full BG'],
    };

    onSaveToGallery(newCreation);
    setIsSaved(true);

    confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: 0.6 },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 animate-fadeIn">
      <div className="bg-slate-900 border-2 border-slate-700/80 rounded-3xl max-w-lg w-full shadow-2xl text-white max-h-[92vh] flex flex-col overflow-hidden">
        {/* Fixed Header with Close Button */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-900 shrink-0">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-pink-400" />
            <h2 className="text-lg sm:text-xl font-bold tracking-tight">Export & Save Creation</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white flex items-center justify-center transition-all border border-slate-700 shrink-0 shadow-sm"
            title="Close"
            aria-label="Close"
            id="close-finish-modal-button"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">

          {/* Character Title Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Character Name / Title:
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white font-semibold focus:outline-none focus:border-pink-500"
              placeholder="e.g. Luna the Celestial Witch"
              id="character-title-input"
            />
          </div>

          {/* Image Preview Box with Dynamic Aspect Ratio */}
          <div 
            className="relative w-full max-w-[240px] sm:max-w-[280px] max-h-48 sm:max-h-56 mx-auto rounded-2xl overflow-hidden border-2 border-amber-500/80 bg-slate-950 flex items-center justify-center shadow-xl shadow-amber-500/10 transition-all duration-300"
            style={{ aspectRatio: `${exportWidth || 600} / ${exportHeight || 600}` }}
          >
            {transparentBg && (
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `
                    linear-gradient(45deg, #1e293b 25%, transparent 25%), 
                    linear-gradient(-45deg, #1e293b 25%, transparent 25%), 
                    linear-gradient(45deg, transparent 75%, #1e293b 75%), 
                    linear-gradient(-45deg, transparent 75%, #1e293b 75%)
                  `,
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                  backgroundColor: '#0f172a',
                }}
              />
            )}

            {isRendering ? (
              <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center text-xs text-pink-400 font-semibold gap-2 z-10">
                <Sparkles className="w-4 h-4 animate-spin" />
                Rendering Canvas...
              </div>
            ) : null}

            {previewUrl && (
              <img
                src={previewUrl}
                alt={title}
                className="relative w-full h-full object-contain"
              />
            )}
          </div>

          {/* Toggles & Options */}
          <div className="space-y-3 bg-slate-950/80 p-3.5 sm:p-4 rounded-2xl border border-slate-800">
            {/* Transparent PNG Toggle */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Grid className="w-4 h-4 text-indigo-400 shrink-0" />
                <span className="text-xs font-semibold text-slate-200">
                  Transparent PNG (Hide Background)
                </span>
              </div>
              <button
                onClick={() => setTransparentBg(!transparentBg)}
                id="toggle-transparent-bg"
                className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-0.5 shrink-0 ${
                  transparentBg ? 'bg-pink-500' : 'bg-slate-800'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                    transparentBg ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Custom Pixel Dimensions Input */}
            <div className="pt-2.5 border-t border-slate-800 space-y-2.5">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">
                    Canvas Preset:
                  </span>
                  <span className="text-[10px] text-pink-400 font-mono font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                    {exportWidth} × {exportHeight} px
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {CANVAS_PRESETS.map((p) => {
                    const isSelected = exportWidth === p.width && exportHeight === p.height;
                    return (
                      <button
                        key={p.label}
                        id={`canvas-preset-${p.label.replace(/[^a-zA-Z0-9]/g, '-')}`}
                        onClick={() => {
                          setExportWidth(p.width);
                          setExportHeight(p.height);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                          isSelected
                            ? 'bg-pink-500 text-white shadow-sm ring-1 ring-pink-400'
                            : 'bg-slate-800/90 text-slate-300 hover:text-white hover:bg-slate-700'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">Width (px)</label>
                  <input
                    type="number"
                    min="100"
                    max="4096"
                    value={exportWidth}
                    id="input-export-width"
                    onChange={(e) => setExportWidth(Math.max(50, parseInt(e.target.value) || 600))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-pink-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">Height (px)</label>
                  <input
                    type="number"
                    min="100"
                    max="4096"
                    value={exportHeight}
                    id="input-export-height"
                    onChange={(e) => setExportHeight(Math.max(50, parseInt(e.target.value) || 600))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-pink-500"
                  />
                </div>
              </div>
            </div>

            {/* Scale Multiplier */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2.5 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-300">
                  Export Scale:
                </span>
                <span className="text-[10px] text-pink-400 font-mono font-bold bg-pink-500/10 px-2 py-0.5 rounded border border-pink-500/20">
                  {(exportWidth || 600) * exportScale} × {(exportHeight || 600) * exportScale} px
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {[1, 2, 3, 4, 5].map(s => (
                  <button
                    key={s}
                    id={`export-scale-${s}x`}
                    onClick={() => setExportScale(s)}
                    className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-extrabold transition-all ${
                      exportScale === s
                        ? 'bg-pink-500 text-white shadow-md shadow-pink-500/25 ring-1 ring-pink-400'
                        : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              onClick={handleSaveToGallery}
              disabled={isSaved}
              id="save-to-gallery-button"
              className={`py-3 px-4 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                isSaved
                  ? 'bg-emerald-600 text-white cursor-default'
                  : 'bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white shadow-lg shadow-pink-500/25 active:scale-95'
              }`}
            >
              {isSaved ? (
                <>
                  <Check className="w-4 h-4" />
                  Saved to Gallery!
                </>
              ) : (
                <>
                  <Heart className="w-4 h-4" />
                  Save to Gallery
                </>
              )}
            </button>

            {/* Save as... Button with Format Menu */}
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setShowSaveMenu(prev => !prev)}
                id="save-as-menu-button"
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-95 transition-all"
              >
                <Download className="w-4 h-4 stroke-[2.5]" />
                <span>Save as...</span>
                <ChevronUp className={`w-3.5 h-3.5 transition-transform duration-200 ${showSaveMenu ? 'rotate-180' : ''}`} />
              </button>

              {/* Save as Formats Dropdown / Popover Menu */}
              {showSaveMenu && (
                <div 
                  id="save-as-dropdown-menu"
                  className="absolute bottom-full mb-2.5 left-0 right-0 sm:right-0 sm:left-auto sm:w-[350px] max-h-[70vh] overflow-y-auto bg-slate-900/98 backdrop-blur-md border-2 border-amber-500/80 rounded-2xl p-2.5 sm:p-3 shadow-2xl shadow-slate-950 z-30 space-y-1.5 animate-fadeIn"
                >
                  <div className="px-2 py-1.5 border-b border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5">
                      <Download className="w-3.5 h-3.5" />
                      Select Image Format
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono font-medium">
                      {(exportWidth || 600) * exportScale} × {(exportHeight || 600) * exportScale} px
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    {FORMAT_OPTIONS.map(opt => {
                      const isThisExporting = exportingFormat === opt.format;
                      return (
                        <button
                          key={opt.format}
                          id={`save-as-format-${opt.format}`}
                          onClick={() => handleSaveAsFormat(opt.format)}
                          disabled={exportingFormat !== null}
                          className="w-full text-left p-2.5 rounded-xl hover:bg-slate-800/90 active:bg-slate-700/80 transition-all flex items-center justify-between gap-3 group border border-slate-800/80 hover:border-amber-500/40 bg-slate-950/40"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <span className={`px-2 py-1 rounded-md text-[10px] font-mono font-black border uppercase shrink-0 ${opt.badgeColor}`}>
                              {opt.format}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-bold text-slate-100 group-hover:text-amber-300 transition-colors">
                                {opt.label}
                              </div>
                              <div className="text-[11px] text-slate-300 leading-snug mt-0.5">
                                {opt.description}
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0 pl-1">
                            {isThisExporting ? (
                              <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />
                            ) : (
                              <Download className="w-4 h-4 text-slate-400 group-hover:text-amber-400 transition-colors" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Optional Quick Share Row for Mobile Web Share */}
                  {typeof navigator !== 'undefined' && 'share' in navigator && (
                    <div className="pt-1.5 border-t border-slate-800/80">
                      <button
                        onClick={handleShareNative}
                        id="save-as-quick-share-button"
                        className="w-full py-2 px-2.5 rounded-xl text-[11px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center gap-1.5 transition-colors border border-transparent hover:border-slate-700"
                      >
                        <Share2 className="w-3.5 h-3.5 text-amber-400" />
                        <span>Share to Apps (WhatsApp, IG, Discord...)</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


