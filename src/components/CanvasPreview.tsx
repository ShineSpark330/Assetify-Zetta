import React, { useState, useRef } from 'react';
import { PicrewMakerPreset, CharacterState, PartCategory, SavedCreation, PartTransform, PreviewQuality } from '../types';
import { renderAvatarSvg } from '../utils/imageUtils';
import { Camera, HelpCircle, Grid, Eye, EyeOff, Sparkles, Target, ZoomIn, Move, Sun, Moon, RefreshCw, RotateCcw, Crosshair, Undo2, Redo2, SlidersHorizontal } from 'lucide-react';

interface CanvasPreviewProps {
  preset: PicrewMakerPreset;
  state: CharacterState;
  activeCategory: PartCategory;
  onOpenFinishModal: () => void;
  onOpenRandomizeModal: () => void;
  onOpenHelpModal: () => void;
  onSaveToGallery?: (creation: SavedCreation) => void;
  xrayMode: boolean;
  highlightActiveLayer: boolean;
  showCheckeredBg: boolean;
  hideControls: boolean;
  isPanMode: boolean;
  setIsPanMode: (val: boolean) => void;
  previewRotation: number;
  setPreviewRotation: (val: number) => void;
  zoomLevel?: number;
  setZoomLevel?: (val: number) => void;
  panOffset?: { x: number; y: number };
  setPanOffset?: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  previewQuality?: PreviewQuality;
  setPreviewQuality?: (q: PreviewQuality) => void;
  editSubTab?: 'items' | 'transform' | 'pivot' | 'multi' | 'both';
  onChangeTransform?: (newTransform: PartTransform) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

// Custom Touch & Mouse Friendly Vertical Slider Component
interface VerticalSliderProps {
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (val: number) => void;
  accentColor?: string;
  thumbColor?: string;
}

export const VerticalSlider: React.FC<VerticalSliderProps> = ({
  min,
  max,
  step = 1,
  value,
  onChange,
  accentColor = 'bg-pink-500',
  thumbColor = 'border-pink-500',
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const updateValueFromPointer = (clientY: number) => {
    if (!trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const offsetY = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const percentage = 1 - offsetY / rect.height; // 1 at top, 0 at bottom
    let newValue = min + percentage * (max - min);
    if (step > 0) {
      newValue = Math.round((newValue - min) / step) * step + min;
    }
    newValue = Math.max(min, Math.min(max, newValue));
    onChange(newValue);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateValueFromPointer(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDragging) {
      e.preventDefault();
      e.stopPropagation();
      updateValueFromPointer(e.clientY);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isDragging) {
      e.preventDefault();
      e.stopPropagation();
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
      setIsDragging(false);
    }
  };

  const percent = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <div
      ref={trackRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="h-20 w-4 relative flex items-center justify-center cursor-pointer touch-none select-none"
    >
      {/* Track Background */}
      <div className="w-1.5 h-full bg-slate-700/80 rounded-full overflow-hidden relative">
        {/* Track Fill */}
        <div
          className={`absolute bottom-0 w-full ${accentColor}`}
          style={{ height: `${percent}%` }}
        />
      </div>
      {/* Thumb Handle */}
      <div
        className={`absolute w-3.5 h-3.5 rounded-full bg-slate-100 shadow-md border-2 ${thumbColor} pointer-events-none transition-transform ${
          isDragging ? 'scale-125' : ''
        }`}
        style={{ top: `calc(${100 - percent}% - 7px)` }}
      />
    </div>
  );
};

export const CanvasPreview: React.FC<CanvasPreviewProps> = ({
  preset,
  state,
  activeCategory,
  onOpenFinishModal,
  onOpenRandomizeModal,
  xrayMode,
  highlightActiveLayer,
  showCheckeredBg,
  hideControls,
  isPanMode,
  setIsPanMode,
  previewRotation,
  setPreviewRotation,
  zoomLevel: externalZoomLevel,
  setZoomLevel: externalSetZoomLevel,
  panOffset: externalPanOffset,
  setPanOffset: externalSetPanOffset,
  previewQuality = 'high' as PreviewQuality,
  setPreviewQuality,
  editSubTab = 'both',
  onChangeTransform,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
}) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [localZoomLevel, setLocalZoomLevel] = useState(100);
  const [localPanOffset, setLocalPanOffset] = useState({ x: 0, y: 0 });

  const zoomLevel = externalZoomLevel !== undefined ? externalZoomLevel : localZoomLevel;
  const setZoomLevel = externalSetZoomLevel || setLocalZoomLevel;
  const panOffset = externalPanOffset !== undefined ? externalPanOffset : localPanOffset;
  const setPanOffset = externalSetPanOffset || setLocalPanOffset;

  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const panStartRef = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isPanMode) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    panStartRef.current = { ...panOffset };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    e.preventDefault();
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPanOffset({
      x: panStartRef.current.x + dx,
      y: panStartRef.current.y + dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore release capture errors
    }
  };

  // Render main SVG string with active layer highlights & X-Ray dimming support
  const avatarSvgContent = renderAvatarSvg(preset, state, {
    activeCategoryId: activeCategory.id,
    highlightActiveLayer,
    xrayMode,
    showPivotPoint: editSubTab === 'pivot',
    quality: previewQuality,
  });

  return (
    <div className="w-full bg-slate-900/90 backdrop-blur-md p-2.5 sm:p-3.5 rounded-2xl border border-slate-800 shadow-md flex flex-col gap-2 sm:gap-3">
      {/* Container Header matching CategoryNav, ItemGrid, and TransformControls format */}
      <div className="flex items-center justify-between px-1 gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-pink-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-300 shrink-0">
            Preview
          </span>
          <span
            className="text-[10px] sm:text-[11px] bg-pink-500/20 text-pink-300 border border-pink-500/30 px-2 py-0.5 rounded-full font-bold truncate max-w-[190px] sm:max-w-xs"
            title={`Editing: ${activeCategory.name}`}
          >
            Editing: {activeCategory.name}
          </span>
        </div>

        {/* Undo & Redo History Action Buttons & Quality Toggle */}
        <div className="flex items-center gap-1 shrink-0">
          {setPreviewQuality && (
            <button
              id="btn-preview-quality-toggle"
              onClick={() => {
                const qualities: PreviewQuality[] = ['ultra_low', 'lowest', 'low', 'medium', 'high'];
                const currIdx = qualities.indexOf(previewQuality);
                const nextQ = qualities[(currIdx + 1) % qualities.length];
                setPreviewQuality(nextQ);
              }}
              className="px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all border bg-slate-800/90 text-slate-300 hover:text-pink-300 hover:bg-slate-700 border-slate-700 active:scale-95 shadow-sm"
              title={`Click to cycle preview quality. Current: ${previewQuality}`}
            >
              <SlidersHorizontal className="w-3 h-3 text-pink-400" />
              <span className="hidden sm:inline">
                {previewQuality === 'ultra_low' ? '5%' :
                 previewQuality === 'lowest' ? '10%' :
                 previewQuality === 'low' ? '25%' :
                 previewQuality === 'medium' ? '50%' : '100%'}
              </span>
            </button>
          )}

          <button
            onClick={onUndo}
            disabled={!canUndo}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center justify-center transition-all border ${
              canUndo
                ? 'bg-slate-800/90 text-slate-200 hover:bg-slate-700 hover:text-white border-slate-700 active:scale-95 shadow-sm'
                : 'bg-slate-900/40 text-slate-600 border-slate-800/40 cursor-not-allowed opacity-40'
            }`}
            title="Undo last change (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center justify-center transition-all border ${
              canRedo
                ? 'bg-slate-800/90 text-slate-200 hover:bg-slate-700 hover:text-white border-slate-700 active:scale-95 shadow-sm'
                : 'bg-slate-900/40 text-slate-600 border-slate-800/40 cursor-not-allowed opacity-40'
            }`}
            title="Redo next change (Ctrl+Y / Ctrl+Shift+Z)"
            aria-label="Redo"
          >
            <Redo2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>

      {/* Outer Framed Box matching Picrew UI preview standard */}
      <div className="relative w-full aspect-[3/2] max-w-[500px] rounded-xl overflow-hidden shadow-2xl border-2 border-slate-800 bg-slate-950 flex items-center justify-center group mx-auto">
        {/* Transparent Checkerboard Pattern underlay */}
        <div
            className={`absolute inset-0 transition-opacity duration-300 ${
            showCheckeredBg ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            backgroundImage: `
              linear-gradient(45deg, #1e293b 25%, transparent 25%), 
              linear-gradient(-45deg, #1e293b 25%, transparent 25%), 
              linear-gradient(45deg, transparent 75%, #1e293b 75%), 
              linear-gradient(-45deg, transparent 75%, #1e293b 75%)
            `,
            backgroundSize: '24px 24px',
            backgroundPosition: '0 0, 0 12px, 12px -12px, -12px 0px',
            backgroundColor: '#0f172a',
          }}
        />

        {/* Avatar Render Output with Zoom Scale & Free Move Pan Support */}
        <div
          className={`relative w-full h-full flex items-center justify-center select-none touch-none overflow-hidden ${
            isPanMode ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
          }`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <div
            className="absolute inset-0 pointer-events-none flex items-center justify-center"
            style={{
              transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel / 100}) rotate(${previewRotation}deg)`,
              transformOrigin: 'center center',
            }}
          >
            <div
              className="relative flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:max-w-full [&>svg]:max-h-full [&>svg]:object-contain"
              style={{
                width: previewQuality === 'ultra_low' ? '5%' : previewQuality === 'lowest' ? '10%' : previewQuality === 'low' ? '25%' : previewQuality === 'medium' ? '50%' : '100%',
                height: previewQuality === 'ultra_low' ? '5%' : previewQuality === 'lowest' ? '10%' : previewQuality === 'low' ? '25%' : previewQuality === 'medium' ? '50%' : '100%',
                transform: `scale(${previewQuality === 'ultra_low' ? 20 : previewQuality === 'lowest' ? 10 : previewQuality === 'low' ? 4 : previewQuality === 'medium' ? 2 : 1})`,
                willChange: previewQuality !== 'high' ? 'transform' : 'auto',
                imageRendering: previewQuality !== 'high' && previewQuality !== 'medium' ? 'pixelated' : 'auto',
              }}
              dangerouslySetInnerHTML={{ __html: avatarSvgContent }}
            />
          </div>
        </div>

        {/* Indicator Badges for Active Modes (Hidden when UI controls are hidden) */}
        {!hideControls && (
          <>
            <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
              {xrayMode && (
                <div className="flex items-center gap-1.5 bg-amber-500/90 text-slate-950 px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md">
                  <Eye className="w-3 h-3" />
                  <span>X-Ray Editing Mode Active</span>
                </div>
              )}
              {isPanMode && (
                <div className="flex items-center gap-1.5 bg-pink-500/90 text-white px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md animate-fadeIn">
                  <Move className="w-3 h-3" />
                  <span>Free Move Active (Drag Canvas)</span>
                </div>
              )}
              {editSubTab === 'pivot' && (
                <div className="flex items-center gap-1.5 bg-rose-500/90 text-white px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md animate-fadeIn">
                  <Crosshair className="w-3 h-3" />
                  <span>
                    {activeCategory?.partType === 'paired'
                      ? `Dual-Pivot Mode Active (2 Anchors: ${activeCategory?.name || 'Layer'})`
                      : `Pivot Mode Active (${activeCategory?.name || 'Layer'})`}
                  </span>
                </div>
              )}
              {editSubTab === 'multi' && (
                <div className="flex items-center gap-1.5 bg-pink-500/90 text-white px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md animate-fadeIn">
                  <Sparkles className="w-3 h-3" />
                  <span>Move Multiple Mode Active</span>
                </div>
              )}
            </div>

            {/* Vertical Rotation Slider (Left) */}
            <div className="absolute left-[32px] -translate-x-1/2 top-[38%] -translate-y-1/2 z-20 flex flex-col items-center gap-1 bg-slate-900/90 backdrop-blur-md p-1 rounded-full border border-slate-700/80 shadow-xl group/rotate transition-all hover:bg-slate-800/90 w-6.5">
              <div className="w-4 h-4 flex items-center justify-center rounded-full bg-slate-800 border border-slate-700 mb-0.5">
                <RotateCcw className="w-2.5 h-2.5 text-indigo-400" />
              </div>
              <VerticalSlider
                min={-180}
                max={180}
                step={1}
                value={previewRotation}
                onChange={setPreviewRotation}
                accentColor="bg-indigo-500"
                thumbColor="border-indigo-400"
              />
              <button
                onClick={() => setPreviewRotation(0)}
                className={`text-[8px] font-bold mt-0.5 px-0.5 rounded transition-colors mb-1 ${
                  previewRotation !== 0 ? 'text-indigo-400' : 'text-slate-400'
                }`}
              >
                {previewRotation}°
              </button>
            </div>

            {/* Vertical Zoom Slider (Right) */}
            <div className="absolute right-[32px] translate-x-1/2 top-[38%] -translate-y-1/2 z-20 flex flex-col items-center gap-1 bg-slate-900/90 backdrop-blur-md p-1 rounded-full border border-slate-700/80 shadow-xl group/zoom transition-all hover:bg-slate-800/90 w-6.5">
              <div className="w-4 h-4 flex items-center justify-center rounded-full bg-slate-800 border border-slate-700 mb-0.5">
                <ZoomIn className="w-2.5 h-2.5 text-pink-400" />
              </div>
              <VerticalSlider
                min={25}
                max={300}
                step={5}
                value={zoomLevel}
                onChange={setZoomLevel}
                accentColor="bg-pink-500"
                thumbColor="border-pink-400"
              />
              <button
                onClick={() => {
                  setZoomLevel(100);
                  setPanOffset({ x: 0, y: 0 });
                }}
                className={`text-[8px] font-bold mt-0.5 px-0.5 rounded transition-colors mb-1 ${
                  zoomLevel !== 100 || panOffset.x !== 0 || panOffset.y !== 0
                    ? 'text-pink-400'
                    : 'text-slate-400'
                }`}
              >
                {zoomLevel}%
              </button>
            </div>
          </>
        )}

        {/* Bottom Floating Control Bar: Strictly Icon Camera (Left), Strictly Icon Dice (Right) */}
        {!hideControls && (
          <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-auto transition-all animate-fadeIn">
            {/* Bottom Left Strictly Icon Finish/Camera Button */}
            <button
              onClick={onOpenFinishModal}
              className="w-10 h-10 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:from-pink-600 hover:to-amber-600 text-white font-bold flex items-center justify-center shadow-xl shadow-pink-500/30 border border-pink-300/30 transition-transform active:scale-95 shrink-0"
              title="Finish & Save Avatar"
            >
              <Camera className="w-5 h-5 text-white" />
            </button>

            {/* Bottom Right Strictly Icon Dice Randomize Button */}
            <button
              onClick={onOpenRandomizeModal}
              className="w-10 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold flex items-center justify-center shadow-lg shadow-amber-500/30 border-2 border-amber-300 transition-all hover:scale-105 active:scale-95 shrink-0"
              title="Randomize Menu"
            >
              <span className="text-lg">🎲</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
