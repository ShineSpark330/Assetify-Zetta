import React, { useState, useRef, useCallback, useEffect } from 'react';
import { PartTransform, PartCategory } from '../types';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Sliders,
  RotateCcw as ResetIcon,
  Crosshair,
  Compass,
} from 'lucide-react';

interface PivotControlsProps {
  category: PartCategory;
  transform: PartTransform;
  onChangeTransform: (newTransform: PartTransform) => void;
  onResetPivot: () => void;
}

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
    } catch {}
    startHolding();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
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

interface EditableHudInputProps {
  label: string;
  value: number;
  suffix?: string;
  colorClass?: string;
  onChangeValue: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

const EditableHudInput: React.FC<EditableHudInputProps> = ({
  label,
  value,
  suffix = '',
  colorClass = 'text-pink-400',
  onChangeValue,
  min,
  max,
  step = 1,
}) => {
  const [localStr, setLocalStr] = useState<string>(value.toString());
  const [isFocused, setIsFocused] = useState<boolean>(false);

  useEffect(() => {
    if (!isFocused) {
      setLocalStr(value.toString());
    }
  }, [value, isFocused]);

  const commitValue = (raw: string) => {
    let num = parseFloat(raw);
    if (isNaN(num)) {
      setLocalStr(value.toString());
      return;
    }
    if (min !== undefined && num < min) num = min;
    if (max !== undefined && num > max) num = max;
    onChangeValue(num);
    setLocalStr(num.toString());
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setLocalStr(raw);

    const parsed = parseFloat(raw);
    if (!isNaN(parsed)) {
      let constrained = parsed;
      if (min !== undefined && constrained < min) constrained = min;
      if (max !== undefined && constrained > max) constrained = max;
      onChangeValue(constrained);
    }
  };

  return (
    <div className="flex items-center justify-between px-2 py-1 bg-slate-900/90 rounded-lg border border-slate-800 hover:border-slate-700 focus-within:border-pink-500 focus-within:ring-1 focus-within:ring-pink-500/50 transition-all">
      <span className="text-slate-500 font-sans font-bold text-[11px] select-none">{label}</span>
      <div className="flex items-center gap-0.5">
        <input
          type="number"
          step={step}
          min={min}
          max={max}
          value={localStr}
          onFocus={() => setIsFocused(true)}
          onChange={handleChange}
          onBlur={() => {
            setIsFocused(false);
            commitValue(localStr);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
            }
          }}
          className={`w-14 bg-transparent text-right font-mono font-bold text-[11px] outline-none ${colorClass} [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
        />
        {suffix && <span className="text-[10px] text-slate-400 font-mono select-none">{suffix}</span>}
      </div>
    </div>
  );
};

export const PivotControls: React.FC<PivotControlsProps> = ({
  category,
  transform,
  onChangeTransform,
  onResetPivot,
}) => {
  const [activeStep, setActiveStep] = useState<number>(4);

  const pivotX = transform.pivotX ?? 0;
  const pivotY = transform.pivotY ?? 0;
  const isPaired = category?.partType === 'paired';

  const handleMovePivot = (dpx: number, dpy: number) => {
    onChangeTransform({
      ...transform,
      pivotX: Math.round(pivotX + dpx),
      pivotY: Math.round(pivotY + dpy),
    });
  };

  const handleSetPivotPreset = (px: number, py: number) => {
    onChangeTransform({
      ...transform,
      pivotX: px,
      pivotY: py,
    });
  };

  const standardPresetGrid = [
    { label: '↖ Top-Left', px: -100, py: -100 },
    { label: '↑ Top', px: 0, py: -100 },
    { label: '↗ Top-Right', px: 100, py: -100 },
    { label: '← Left', px: -100, py: 0 },
    { label: '⊙ Center', px: 0, py: 0 },
    { label: '→ Right', px: 100, py: 0 },
    { label: '↙ Bottom-Left', px: -100, py: 100 },
    { label: '↓ Bottom', px: 0, py: 100 },
    { label: '↘ Bottom-Right', px: 100, py: 100 },
  ];

  const pairedPresetGrid = [
    { label: '⊙ Center', px: 0, py: 0 },
    { label: '👁 Eye Centers', px: 35, py: -45 },
    { label: '✨ Iris Centers', px: 35, py: -45 },
    { label: '〰 Eyebrows', px: 35, py: -65 },
    { label: '👂 Ear Hinges', px: 75, py: -40 },
    { label: '🦅 Wing Bases', px: 40, py: -20 },
    { label: '💎 Piercings', px: 75, py: -20 },
    { label: '↔ Spread (±50)', px: 50, py: 0 },
    { label: '↔ Wide (±80)', px: 80, py: 0 },
  ];

  const activePresetGrid = isPaired ? pairedPresetGrid : standardPresetGrid;

  return (
    <div className="w-full bg-slate-900/90 p-3.5 rounded-2xl border border-slate-800 shadow-md">
      {/* Header */}
      <div className="flex items-center justify-between mb-2.5 px-1">
        <div className="flex items-center gap-2">
          <Crosshair className="w-4 h-4 text-pink-400" />
          <span className="text-xs font-semibold text-slate-300">
            {isPaired ? 'Dual Pivot Anchors' : 'Pivot Point Anchor'} ({category?.name || 'Layer'})
          </span>
          {isPaired && (
            <span className="text-[10px] bg-pink-500/20 text-pink-300 border border-pink-500/30 px-2 py-0.5 rounded-full font-bold">
              2 Mirrored Pivots
            </span>
          )}
        </div>

        <button
          onClick={onResetPivot}
          className="flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:text-rose-300 bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-lg border border-slate-700/80 transition-all active:scale-95"
          title="Reset Pivot Point to Center (0, 0)"
        >
          <ResetIcon className="w-3 h-3" />
          Reset Pivot
        </button>
      </div>

      {/* Live Numeric Readout HUD */}
      <div className="bg-slate-950 p-2 rounded-xl border border-slate-800/80 mb-3 flex flex-col gap-1.5 text-[11px] font-mono text-slate-300">
        <div className="grid grid-cols-2 gap-2">
          <EditableHudInput
            label={isPaired ? "Spread ±X:" : "Pivot X:"}
            value={pivotX}
            suffix="px"
            colorClass="text-pink-400"
            onChangeValue={(newPx) => onChangeTransform({ ...transform, pivotX: newPx })}
          />

          <EditableHudInput
            label="Pivot Y:"
            value={pivotY}
            suffix="px"
            colorClass="text-pink-400"
            onChangeValue={(newPy) => onChangeTransform({ ...transform, pivotY: newPy })}
          />
        </div>

        {/* Dual Pivot Info Bar for Paired Parts */}
        {isPaired && (
          <div className="flex items-center justify-between px-2 py-1 bg-slate-900/60 rounded-lg border border-slate-800/60 text-[10px] text-slate-400">
            <span className="flex items-center gap-1 text-pink-400 font-bold">
              <span className="w-3.5 h-3.5 rounded-full bg-pink-500/20 border border-pink-500/40 text-[9px] flex items-center justify-center text-pink-300">L</span>
              (-{pivotX}, {pivotY})
            </span>
            <span className="text-slate-500 font-semibold">
              ↔ Span: {Math.abs(pivotX * 2)}px
            </span>
            <span className="flex items-center gap-1 text-pink-400 font-bold">
              <span className="w-3.5 h-3.5 rounded-full bg-pink-500/20 border border-pink-500/40 text-[9px] flex items-center justify-center text-pink-300">R</span>
              (+{pivotX}, {pivotY})
            </span>
          </div>
        )}
      </div>

      {/* Granularity Selector */}
      <div className="flex items-center justify-between bg-slate-950/80 px-2.5 py-1.5 rounded-xl border border-slate-800/80 mb-3 text-xs">
        <span className="text-slate-400 text-[11px] font-semibold flex items-center gap-1">
          <Sliders className="w-3.5 h-3.5 text-pink-400" />
          Pivot Step:
        </span>
        <div className="flex items-center gap-1">
          {[1, 2, 4, 8, 16, 25].map((stepVal) => (
            <button
              key={stepVal}
              onClick={() => setActiveStep(stepVal)}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                activeStep === stepVal
                  ? 'bg-pink-500 text-white shadow-sm shadow-pink-500/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {stepVal}px
            </button>
          ))}
        </div>
      </div>

      {/* Main Pivot Editing Grid: D-Pad + Preset Anchors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
        {/* Left Side: Directional D-Pad for Pivot Point */}
        <div className="flex flex-col items-center justify-center bg-slate-950/80 p-3 rounded-xl border border-slate-800">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
            <Compass className="w-3 h-3 text-pink-400" />
            {isPaired ? 'Spread / Nudge 2 Pivots' : 'Nudge Pivot Point'}
          </span>
          <div className="grid grid-cols-3 gap-1.5 w-36">
            <div />
            <HoldButton
              onAction={() => handleMovePivot(0, -activeStep)}
              className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-pink-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 transition-all active:scale-90"
              title={isPaired ? `Move Both Pivots Up (-${activeStep}px)` : `Move Pivot Up (-${activeStep}px)`}
            >
              <ArrowUp className="w-4 h-4" />
            </HoldButton>
            <div />

            <HoldButton
              onAction={() => handleMovePivot(-activeStep, 0)}
              className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-pink-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 transition-all active:scale-90"
              title={isPaired ? `Pinch Pivots Inward (-${activeStep}px)` : `Move Pivot Left (-${activeStep}px)`}
            >
              <ArrowLeft className="w-4 h-4" />
            </HoldButton>
            <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-center text-[9px] leading-[1.1] font-mono text-pink-400 font-bold">
              {isPaired ? (
                <>
                  <span>±{pivotX}</span>
                  <span className="text-[8px] text-slate-400">Y:{pivotY}</span>
                </>
              ) : (
                <>
                  <span>PX:{pivotX}</span>
                  <span>PY:{pivotY}</span>
                </>
              )}
            </div>
            <HoldButton
              onAction={() => handleMovePivot(activeStep, 0)}
              className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-pink-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 transition-all active:scale-90"
              title={isPaired ? `Spread Pivots Outward (+${activeStep}px)` : `Move Pivot Right (+${activeStep}px)`}
            >
              <ArrowRight className="w-4 h-4" />
            </HoldButton>

            <div />
            <HoldButton
              onAction={() => handleMovePivot(0, activeStep)}
              className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-pink-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 transition-all active:scale-90"
              title={isPaired ? `Move Both Pivots Down (+${activeStep}px)` : `Move Pivot Down (+${activeStep}px)`}
            >
              <ArrowDown className="w-4 h-4" />
            </HoldButton>
            <div />
          </div>
        </div>

        {/* Right Side: Quick Pivot Preset Anchors */}
        <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 flex flex-col justify-center">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2 text-center sm:text-left">
            {isPaired ? 'Paired Anchor Presets' : 'Quick Anchor Presets'}
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {activePresetGrid.map((p) => {
              const isActive = pivotX === p.px && pivotY === p.py;
              return (
                <button
                  key={p.label}
                  onClick={() => handleSetPivotPreset(p.px, p.py)}
                  className={`py-2 px-1 rounded-lg text-[10px] font-bold transition-all border ${
                    isActive
                      ? 'bg-pink-500 text-white border-pink-400 shadow-sm shadow-pink-500/30'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700/60 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
