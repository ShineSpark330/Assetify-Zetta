import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { PicrewMakerPreset, CharacterState, PartCategory } from '../types';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Plus,
  Minus,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  RotateCcw as ResetIcon,
  Sliders,
  CheckSquare,
  Square,
  Layers,
  Sparkles,
  MoveHorizontal,
  Check,
  X,
  RefreshCw,
  Target,
} from 'lucide-react';

interface HoldButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  onAction: () => void;
  delay?: number;
  interval?: number;
  children: React.ReactNode;
}

const HoldButton: React.FC<HoldButtonProps> = ({
  onAction,
  delay = 180,
  interval = 40,
  children,
  className = '',
  ...props
}) => {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isHoldingRef = useRef<boolean>(false);
  const actionRef = useRef(onAction);

  actionRef.current = onAction;

  const clearTimers = useCallback(() => {
    isHoldingRef.current = false;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startHolding = useCallback(() => {
    clearTimers();
    isHoldingRef.current = true;
    actionRef.current();

    timeoutRef.current = setTimeout(() => {
      if (!isHoldingRef.current) return;
      intervalRef.current = setInterval(() => {
        if (isHoldingRef.current) {
          actionRef.current();
        } else {
          clearTimers();
        }
      }, interval);
    }, delay);
  }, [delay, interval, clearTimers]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== undefined && e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Fallback
    }
    startHolding();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Fallback
    }
    clearTimers();
  };

  return (
    <button
      {...props}
      className={`select-none touch-none ${className}`}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
};

export interface MultiTransformDelta {
  dx?: number;
  dy?: number;
  dScale?: number;
  dScaleX?: number;
  dScaleY?: number;
  dRotation?: number;
  dSymmetricRotation?: number;
  dSpacing?: number;
  toggleFlipX?: boolean;
  toggleFlipY?: boolean;
  resetPosition?: boolean;
  resetScale?: boolean;
  resetRotation?: boolean;
  resetSymmetricRotation?: boolean;
  resetSpacing?: boolean;
}

export interface MultiTransformControlsProps {
  preset: PicrewMakerPreset;
  characterState: CharacterState;
  onBatchShiftTransform: (categoryIds: string[], delta: MultiTransformDelta) => void;
  onBatchResetTransform: (categoryIds: string[]) => void;
  onSelectCategory?: (categoryId: string) => void;
}

export const MultiTransformControls: React.FC<MultiTransformControlsProps> = ({
  preset,
  characterState,
  onBatchShiftTransform,
  onBatchResetTransform,
  onSelectCategory,
}) => {
  const allCategories = useMemo(() => preset.categories || [], [preset.categories]);

  // Track which categories have items currently equipped
  const equippedCategoryIds = useMemo(() => {
    const equipped = new Set<string>();
    for (const cat of allCategories) {
      const sel = characterState?.selections?.[cat.id];
      if (sel && sel.itemId !== null && sel.itemId !== undefined && sel.itemId !== '') {
        equipped.add(cat.id);
      }
    }
    return equipped;
  }, [allCategories, characterState]);

  // Selected category IDs for batch moving (default to all equipped or all categories)
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(() => {
    const equipped = allCategories
      .filter((cat) => {
        const sel = characterState?.selections?.[cat.id];
        return sel && sel.itemId !== null && sel.itemId !== undefined && sel.itemId !== '';
      })
      .map((c) => c.id);
    return equipped.length > 0 ? equipped : allCategories.map((c) => c.id);
  });

  // Reset confirmation state
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  // Auto-dismiss confirmation after 5 seconds
  useEffect(() => {
    if (!confirmReset) return;
    const timer = setTimeout(() => {
      setConfirmReset(false);
    }, 5000);
    return () => clearTimeout(timer);
  }, [confirmReset]);

  // Step settings
  const [moveStep, setMoveStep] = useState<number>(4);
  const [scaleStep, setScaleStep] = useState<number>(0.05);
  const [rotateStep, setRotateStep] = useState<number>(5);
  const [spacingStep, setSpacingStep] = useState<number>(2);

  // Check if any selected category is paired
  const hasPairedInSelection = useMemo(() => {
    return allCategories.some(
      (cat) => selectedCategoryIds.includes(cat.id) && cat.partType === 'paired'
    );
  }, [allCategories, selectedCategoryIds]);

  // Live calculation of cumulative / total values for selected layers
  const transformStats = useMemo(() => {
    if (selectedCategoryIds.length === 0) {
      return {
        count: 0,
        xDisplay: '0px',
        yDisplay: '0px',
        posDisplay: 'X: 0px, Y: 0px',
        scaleDisplay: '100%',
        rotationDisplay: '0°',
        symRotDisplay: '0°',
        spacingDisplay: '0px',
        hasAnyModifications: false,
      };
    }

    const transforms = selectedCategoryIds.map((id) => {
      const t = characterState.selections?.[id]?.transform;
      return {
        x: t?.x ?? 0,
        y: t?.y ?? 0,
        scale: t?.scale ?? 1,
        rotation: t?.rotation ?? 0,
        symmetricRotation: t?.symmetricRotation ?? 0,
        spacing: t?.spacing ?? 0,
      };
    });

    const count = transforms.length;
    const sumX = transforms.reduce((acc, t) => acc + t.x, 0);
    const sumY = transforms.reduce((acc, t) => acc + t.y, 0);
    const sumScale = transforms.reduce((acc, t) => acc + t.scale, 0);
    const sumRot = transforms.reduce((acc, t) => acc + t.rotation, 0);
    const sumSymRot = transforms.reduce((acc, t) => acc + t.symmetricRotation, 0);
    const sumSpacing = transforms.reduce((acc, t) => acc + t.spacing, 0);

    const avgX = Math.round(sumX / count);
    const avgY = Math.round(sumY / count);
    const avgScale = Math.round((sumScale / count) * 100);
    const avgRot = Math.round(sumRot / count);
    const avgSymRot = Math.round(sumSymRot / count);
    const avgSpacing = Math.round(sumSpacing / count);

    const allSameX = transforms.every((t) => t.x === transforms[0].x);
    const allSameY = transforms.every((t) => t.y === transforms[0].y);
    const allSameScale = transforms.every(
      (t) => Math.round(t.scale * 100) === Math.round(transforms[0].scale * 100)
    );
    const allSameRot = transforms.every((t) => t.rotation === transforms[0].rotation);
    const allSameSymRot = transforms.every(
      (t) => t.symmetricRotation === transforms[0].symmetricRotation
    );
    const allSameSpacing = transforms.every((t) => t.spacing === transforms[0].spacing);

    const formatSign = (val: number, unit: string = '') => {
      if (val === 0) return `0${unit}`;
      return val > 0 ? `+${val}${unit}` : `${val}${unit}`;
    };

    const xDisplay = allSameX ? formatSign(transforms[0].x, 'px') : `Avg ${formatSign(avgX, 'px')}`;
    const yDisplay = allSameY ? formatSign(transforms[0].y, 'px') : `Avg ${formatSign(avgY, 'px')}`;
    const posDisplay = `X: ${xDisplay}, Y: ${yDisplay}`;

    const scaleDisplay = allSameScale
      ? `${Math.round(transforms[0].scale * 100)}%`
      : `Avg ${avgScale}%`;

    const rotationDisplay = allSameRot
      ? `${transforms[0].rotation}°`
      : `Avg ${formatSign(avgRot, '°')}`;

    const symRotDisplay = allSameSymRot
      ? formatSign(transforms[0].symmetricRotation, '°')
      : `Avg ${formatSign(avgSymRot, '°')}`;

    const spacingDisplay = allSameSpacing
      ? formatSign(transforms[0].spacing, 'px')
      : `Avg ${formatSign(avgSpacing, 'px')}`;

    const hasAnyModifications = transforms.some(
      (t) =>
        t.x !== 0 ||
        t.y !== 0 ||
        t.scale !== 1 ||
        t.rotation !== 0 ||
        t.symmetricRotation !== 0 ||
        t.spacing !== 0
    );

    return {
      count,
      xDisplay,
      yDisplay,
      posDisplay,
      scaleDisplay,
      rotationDisplay,
      symRotDisplay,
      spacingDisplay,
      hasAnyModifications,
    };
  }, [selectedCategoryIds, characterState]);

  // Selection handlers
  const handleSelectAll = () => {
    setSelectedCategoryIds(allCategories.map((c) => c.id));
  };

  const handleSelectEquipped = () => {
    const equipped = allCategories
      .filter((c) => equippedCategoryIds.has(c.id))
      .map((c) => c.id);
    setSelectedCategoryIds(equipped.length > 0 ? equipped : allCategories.map((c) => c.id));
  };

  const handleDeselectAll = () => {
    setSelectedCategoryIds([]);
  };

  const handleInvertSelection = () => {
    setSelectedCategoryIds(
      allCategories.filter((c) => !selectedCategoryIds.includes(c.id)).map((c) => c.id)
    );
  };

  const handleToggleCategory = (catId: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  // Transformation actions
  const applyDelta = (delta: MultiTransformDelta) => {
    if (selectedCategoryIds.length === 0) return;
    onBatchShiftTransform(selectedCategoryIds, delta);
  };

  const handleResetSelected = () => {
    if (selectedCategoryIds.length === 0) return;
    onBatchResetTransform(selectedCategoryIds);
  };

  return (
    <div className="w-full bg-slate-900/95 p-3.5 sm:p-4 rounded-2xl border border-slate-800 shadow-md space-y-4">
      {/* Header with Title and Global Reset */}
      <div className="flex items-center justify-between px-1 flex-wrap gap-2 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-sm">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">Move & Scale Multiple Layers</span>
              <span className="text-[10px] bg-pink-500/20 text-pink-300 border border-pink-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
                {selectedCategoryIds.length} / {allCategories.length} Selected
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              Select layers to shift position, resize, or rotate simultaneously.
            </p>
          </div>
        </div>

        {confirmReset ? (
          <div className="flex items-center gap-1.5 bg-rose-950/90 border border-rose-500/60 px-2.5 py-1 rounded-xl animate-in fade-in zoom-in-95 duration-150 shadow-lg">
            <span className="text-[11px] text-rose-200 font-bold flex items-center gap-1">
              Reset {selectedCategoryIds.length} layer{selectedCategoryIds.length === 1 ? '' : 's'}?
            </span>
            <button
              onClick={() => {
                handleResetSelected();
                setConfirmReset(false);
              }}
              className="flex items-center gap-1 px-2.5 py-0.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[10px] font-bold transition-all active:scale-95 shadow-sm"
              title="Confirm and reset all transformations for selected layers"
            >
              <Check className="w-3 h-3" />
              Yes, Reset
            </button>
            <button
              onClick={() => setConfirmReset(false)}
              className="flex items-center gap-0.5 px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-semibold transition-colors"
              title="Cancel reset"
            >
              <X className="w-3 h-3" />
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmReset(true)}
            disabled={selectedCategoryIds.length === 0}
            className="flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:text-rose-300 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed px-2.5 py-1 rounded-lg border border-slate-700/80 transition-all active:scale-95 shadow-sm"
            title="Reset transforms for all selected layers"
          >
            <ResetIcon className="w-3 h-3" />
            Reset Selected
          </button>
        )}
      </div>

      {/* Layer Multi-Selection Box */}
      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/90 space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
            <CheckSquare className="w-3.5 h-3.5 text-pink-400" />
            Target Layers:
          </span>

          <div className="flex items-center gap-1 flex-wrap">
            <button
              onClick={handleSelectAll}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            >
              Select All
            </button>
            <button
              onClick={handleSelectEquipped}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-pink-500/20 hover:bg-pink-500/30 text-pink-300 border border-pink-500/30 transition-colors"
              title="Select only layers that have an item equipped"
            >
              Equipped Only
            </button>
            <button
              onClick={handleInvertSelection}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            >
              Invert
            </button>
            <button
              onClick={handleDeselectAll}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-800 hover:bg-rose-500/20 text-rose-300 border border-slate-700 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Categories Chips Grid */}
        <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-1.5 max-h-40 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-700">
          {allCategories.map((cat) => {
            const isSelected = selectedCategoryIds.includes(cat.id);
            const isEquipped = equippedCategoryIds.has(cat.id);
            const selT = characterState?.selections?.[cat.id]?.transform;
            const isModified =
              selT &&
              (selT.x !== 0 ||
                selT.y !== 0 ||
                selT.scale !== 1 ||
                selT.rotation !== 0 ||
                (selT.symmetricRotation !== undefined && selT.symmetricRotation !== 0) ||
                selT.spacing !== 0);

            return (
              <button
                key={cat.id}
                onClick={() => handleToggleCategory(cat.id)}
                className={`px-2 py-1.5 rounded-lg text-left text-xs font-semibold flex items-center justify-between gap-1 border transition-all ${
                  isSelected
                    ? 'bg-gradient-to-r from-pink-500/20 to-rose-500/20 text-white border-pink-500/50 shadow-sm'
                    : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <div
                    className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-all ${
                      isSelected
                        ? 'bg-pink-500 border-pink-400 text-white'
                        : 'border-slate-700 bg-slate-950'
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </div>
                  <span className="truncate text-[11px] font-medium">{cat.name}</span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {isModified && (
                    <span
                      className="text-[8px] font-mono font-bold text-pink-400 bg-pink-500/10 px-1 py-0.2 rounded border border-pink-500/20"
                      title={`Active transform: X:${selT.x}, Y:${selT.y}, Size:${Math.round((selT.scale || 1) * 100)}%, Rot:${selT.rotation}°`}
                    >
                      {selT.scale !== 1
                        ? `${Math.round(selT.scale * 100)}%`
                        : selT.x !== 0 || selT.y !== 0
                        ? `(${selT.x},${selT.y})`
                        : '✦'}
                    </span>
                  )}
                  {isEquipped ? (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                      title="Equipped item"
                    />
                  ) : (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-slate-700"
                      title="Empty / None"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedCategoryIds.length === 0 ? (
        <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 text-center space-y-2">
          <p className="text-xs text-slate-400">
            No layers selected. Pick one or more layers above to move or transform them together.
          </p>
          <div className="flex justify-center gap-2">
            <button
              onClick={handleSelectAll}
              className="px-3 py-1.5 bg-pink-500 hover:bg-pink-400 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95"
            >
              Select All Layers
            </button>
            <button
              onClick={handleSelectEquipped}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 transition-all active:scale-95"
            >
              Select Equipped Layers
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Movement Step Granularity Selector */}
          <div className="flex items-center justify-between flex-wrap gap-2 bg-slate-950/80 px-2.5 py-1.5 rounded-xl border border-slate-800/80 text-xs">
            <span className="text-slate-400 text-[11px] font-semibold flex items-center gap-1 shrink-0">
              <Sliders className="w-3.5 h-3.5 text-pink-400" />
              Step Size:
            </span>
            <div className="flex items-center gap-1 flex-wrap">
              {[1, 2, 4, 8, 16, 32].map((stepVal) => (
                <button
                  key={stepVal}
                  onClick={() => {
                    setMoveStep(stepVal);
                    setSpacingStep(stepVal);
                  }}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                    moveStep === stepVal
                      ? 'bg-pink-500 text-white shadow-sm shadow-pink-500/30'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {stepVal}px
                </button>
              ))}
            </div>
          </div>

          {/* Primary Controls Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
            {/* Left Side: 4-Way Directional D-Pad for Multiple Layers */}
            <div className="flex flex-col items-center justify-between bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between w-full px-0.5">
                <span className="text-[11px] font-bold text-slate-300">
                  Move Selected Layers (D-Pad)
                </span>
                <span
                  className="text-[10px] font-mono font-bold text-pink-400 bg-pink-500/10 px-2 py-0.5 rounded-lg border border-pink-500/20 shadow-sm"
                  title="Total position moved for selected layers"
                >
                  {transformStats.posDisplay}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 w-36 my-1">
                <div />
                <HoldButton
                  onAction={() => applyDelta({ dy: -moveStep })}
                  className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-pink-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 transition-all active:scale-90 shadow-sm"
                  title={`Move Up (-${moveStep}px, tap and hold)`}
                >
                  <ArrowUp className="w-5 h-5" />
                </HoldButton>
                <div />

                <HoldButton
                  onAction={() => applyDelta({ dx: -moveStep })}
                  className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-pink-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 transition-all active:scale-90 shadow-sm"
                  title={`Move Left (-${moveStep}px, tap and hold)`}
                >
                  <ArrowLeft className="w-5 h-5" />
                </HoldButton>

                {/* Center Quick Re-center Position with Live Total Moved Readout */}
                <button
                  onClick={() => applyDelta({ resetPosition: true })}
                  className="w-10 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-pink-400 flex flex-col items-center justify-center border border-slate-700/60 transition-all active:scale-90 text-[9px] font-mono font-bold leading-tight select-none shadow-sm"
                  title="Click to reset position of selected layers to Center (0,0)"
                >
                  <span className="truncate max-w-full px-0.5">
                    X:{transformStats.xDisplay.replace('px', '').replace('Avg ', '~')}
                  </span>
                  <span className="truncate max-w-full px-0.5">
                    Y:{transformStats.yDisplay.replace('px', '').replace('Avg ', '~')}
                  </span>
                </button>

                <HoldButton
                  onAction={() => applyDelta({ dx: moveStep })}
                  className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-pink-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 transition-all active:scale-90 shadow-sm"
                  title={`Move Right (+${moveStep}px, tap and hold)`}
                >
                  <ArrowRight className="w-5 h-5" />
                </HoldButton>

                <div />
                <HoldButton
                  onAction={() => applyDelta({ dy: moveStep })}
                  className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-pink-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 transition-all active:scale-90 shadow-sm"
                  title={`Move Down (+${moveStep}px, tap and hold)`}
                >
                  <ArrowDown className="w-5 h-5" />
                </HoldButton>
                <div />
              </div>
            </div>

            {/* Right Side: Scale, Rotation & Flipping */}
            <div className="flex flex-col justify-between bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-3">
              {/* Batch Scale */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <span>Batch Scale / Size</span>
                    <span
                      className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20 shadow-sm"
                      title="Total size / scale of selected layers"
                    >
                      {transformStats.scaleDisplay}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {[0.01, 0.05, 0.1].map((s) => (
                      <button
                        key={s}
                        onClick={() => setScaleStep(s)}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          scaleStep === s
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {Math.round(s * 100)}%
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <HoldButton
                    onAction={() => applyDelta({ dScale: -scaleStep })}
                    className="py-2 bg-slate-800 hover:bg-emerald-600 text-slate-200 hover:text-white rounded-xl border border-slate-700 font-bold text-xs flex items-center justify-center gap-1 active:scale-95 transition-all shadow-sm"
                  >
                    <Minus className="w-3.5 h-3.5" />
                    <span>Shrink (-{Math.round(scaleStep * 100)}%)</span>
                  </HoldButton>

                  <HoldButton
                    onAction={() => applyDelta({ dScale: scaleStep })}
                    className="py-2 bg-slate-800 hover:bg-emerald-600 text-slate-200 hover:text-white rounded-xl border border-slate-700 font-bold text-xs flex items-center justify-center gap-1 active:scale-95 transition-all shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Grow (+{Math.round(scaleStep * 100)}%)</span>
                  </HoldButton>
                </div>
              </div>

              {/* Batch Rotation */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <span>Batch Rotation</span>
                    <span
                      className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-lg border border-indigo-500/20 shadow-sm"
                      title="Total rotation angle of selected layers"
                    >
                      {transformStats.rotationDisplay}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 5, 15, 45, 90].map((deg) => (
                      <button
                        key={deg}
                        onClick={() => setRotateStep(deg)}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          rotateStep === deg
                            ? 'bg-indigo-500 text-white'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <HoldButton
                    onAction={() => applyDelta({ dRotation: -rotateStep })}
                    className="py-2 bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white rounded-xl border border-slate-700 font-bold text-xs flex items-center justify-center gap-1 active:scale-95 transition-all shadow-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Rotate CCW (-{rotateStep}°)</span>
                  </HoldButton>

                  <HoldButton
                    onAction={() => applyDelta({ dRotation: rotateStep })}
                    className="py-2 bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white rounded-xl border border-slate-700 font-bold text-xs flex items-center justify-center gap-1 active:scale-95 transition-all shadow-sm"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Rotate CW (+{rotateStep}°)</span>
                  </HoldButton>
                </div>

                {hasPairedInSelection && (
                  <div className="pt-1">
                    <div className="flex items-center justify-between text-[10px] font-semibold text-purple-300 mb-1">
                      <div className="flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 text-purple-400" />
                        <span>Paired Symmetrical Rotate</span>
                      </div>
                      <span
                        className="text-[9px] font-mono font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-md border border-purple-500/20 shadow-sm"
                        title="Total symmetrical rotation offset"
                      >
                        {transformStats.symRotDisplay}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <HoldButton
                        onAction={() => applyDelta({ dSymmetricRotation: -rotateStep })}
                        className="py-1.5 bg-slate-800 hover:bg-purple-600 text-purple-200 hover:text-white rounded-xl border border-purple-900/50 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm"
                        title="Rotate Inward / Flap Down"
                      >
                        <span className="font-mono text-[10px]">↺ ↻</span>
                        <span>Sym. Down (-{rotateStep}°)</span>
                      </HoldButton>

                      <HoldButton
                        onAction={() => applyDelta({ dSymmetricRotation: rotateStep })}
                        className="py-1.5 bg-slate-800 hover:bg-purple-600 text-purple-200 hover:text-white rounded-xl border border-purple-900/50 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm"
                        title="Rotate Outward / Flap Up"
                      >
                        <span className="font-mono text-[10px]">↻ ↺</span>
                        <span>Sym. Up (+{rotateStep}°)</span>
                      </HoldButton>
                    </div>
                  </div>
                )}
              </div>

              {/* Flip & Paired Spacing */}
              <div className="space-y-1.5 pt-1">
                {hasPairedInSelection && (
                  <div className="flex items-center justify-between w-full pb-0.5">
                    <span className="text-[10px] font-semibold text-amber-300 flex items-center gap-1">
                      <MoveHorizontal className="w-3 h-3 text-amber-400" />
                      <span>Paired Spacing:</span>
                    </span>
                    <span
                      className="text-[9px] font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20 shadow-sm"
                      title="Total spacing between paired items"
                    >
                      {transformStats.spacingDisplay}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => applyDelta({ toggleFlipX: true })}
                    className="flex-1 py-1.5 bg-slate-900 hover:bg-pink-500/20 text-slate-200 hover:text-pink-300 border border-slate-800 hover:border-pink-500/30 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95"
                  >
                    <FlipHorizontal className="w-3.5 h-3.5" />
                    <span>Flip Horizontal</span>
                  </button>

                  {hasPairedInSelection && (
                    <div className="flex items-center gap-1">
                      <HoldButton
                        onAction={() => applyDelta({ dSpacing: -spacingStep })}
                        className="px-2.5 py-1.5 bg-slate-900 hover:bg-amber-500/20 text-amber-300 border border-slate-800 hover:border-amber-500/30 rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition-all active:scale-95"
                        title="Move paired items closer together"
                      >
                        <MoveHorizontal className="w-3.5 h-3.5" />
                        <span>Inward (→←)</span>
                      </HoldButton>
                      <HoldButton
                        onAction={() => applyDelta({ dSpacing: spacingStep })}
                        className="px-2.5 py-1.5 bg-slate-900 hover:bg-amber-500/20 text-amber-300 border border-slate-800 hover:border-amber-500/30 rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition-all active:scale-95"
                        title="Move paired items further apart"
                      >
                        <MoveHorizontal className="w-3.5 h-3.5" />
                        <span>Outward (←→)</span>
                      </HoldButton>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
