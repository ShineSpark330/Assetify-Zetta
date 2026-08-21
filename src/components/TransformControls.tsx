import React, { useState, useRef, useCallback, useEffect } from 'react';
import { PartTransform, PartCategory } from '../types';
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
  MoveHorizontal,
  RotateCcw as ResetIcon,
  Sliders,
  RefreshCw,
} from 'lucide-react';

interface TransformControlsProps {
  category: PartCategory;
  transform: PartTransform;
  onChangeTransform: (newTransform: PartTransform) => void;
  onResetTransform: () => void;
}

interface HoldButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  onAction: () => void;
  delay?: number;
  interval?: number;
  children: React.ReactNode;
}

/**
 * Reusable press-and-hold button component.
 * Triggers onAction immediately, and repeats while held down.
 */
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

  // Always keep actionRef up to date with the latest onAction callback on every render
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

    // Trigger action immediately
    actionRef.current();

    // Schedule repeat after delay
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
      // Fallback if setPointerCapture is unsupported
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

interface EditableHudInputProps {
  label: string;
  value: number;
  suffix?: string;
  colorClass?: string;
  onChangeValue: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  isPercentage?: boolean;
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
  isPercentage = false,
}) => {
  const displayVal = isPercentage ? Math.round(value * 100) : value;
  const [localStr, setLocalStr] = useState<string>(displayVal.toString());
  const [isFocused, setIsFocused] = useState<boolean>(false);

  useEffect(() => {
    if (!isFocused) {
      setLocalStr(displayVal.toString());
    }
  }, [displayVal, isFocused]);

  const commitValue = (raw: string) => {
    let num = parseFloat(raw);
    if (isNaN(num)) {
      setLocalStr(displayVal.toString());
      return;
    }
    if (min !== undefined && num < min) num = min;
    if (max !== undefined && num > max) num = max;

    const finalVal = isPercentage ? Number((num / 100).toFixed(2)) : num;
    onChangeValue(finalVal);
    setLocalStr(isPercentage ? Math.round(finalVal * 100).toString() : finalVal.toString());
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setLocalStr(raw);

    const parsed = parseFloat(raw);
    if (!isNaN(parsed)) {
      let constrained = parsed;
      if (min !== undefined && constrained < min) constrained = min;
      if (max !== undefined && constrained > max) constrained = max;

      const finalVal = isPercentage ? Number((constrained / 100).toFixed(2)) : constrained;
      onChangeValue(finalVal);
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

export const TransformControls: React.FC<TransformControlsProps> = ({
  category,
  transform,
  onChangeTransform,
  onResetTransform,
}) => {
  if (!category) {
    return null;
  }

  const hasPositionControls = category.allowTransform !== false;
  const hasSpacingControls = category.partType === 'paired' && category.allowSpacing !== false;

  if (!hasPositionControls && !hasSpacingControls) {
    return null;
  }

  const defaultMoveStep = category.moveStep || 4;
  const [selectedMoveStep, setSelectedMoveStep] = useState<number | null>(null);
  const activeMoveStep = selectedMoveStep !== null ? selectedMoveStep : defaultMoveStep;

  const defaultSpacingStep = category.spacingStep || 2;
  const [selectedSpacingStep, setSelectedSpacingStep] = useState<number | null>(null);
  const activeSpacingStep = selectedSpacingStep !== null ? selectedSpacingStep : defaultSpacingStep;

  const [selectedTransformStep, setSelectedTransformStep] = useState<number>(1);
  const scaleStep = (category.scaleStep || 0.05) * selectedTransformStep;
  const rotateStep = (category.rotateStep || 5) * selectedTransformStep;
  const skewStep = 1 * selectedTransformStep;

  const handleMove = (dx: number, dy: number) => {
    onChangeTransform({
      ...transform,
      x: transform.x + dx,
      y: transform.y + dy,
    });
  };

  const handleSpacing = (dSpacing: number) => {
    onChangeTransform({
      ...transform,
      // Bypasses total lower limit at 0: allows negative spacing for inward movement without limit!
      spacing: transform.spacing + dSpacing,
    });
  };

  const handleScale = (dScale: number) => {
    onChangeTransform({
      ...transform,
      scale: Math.max(0.05, Math.min(5.0, Number((transform.scale + dScale).toFixed(2)))),
    });
  };

  const handleScaleX = (dScale: number) => {
    const current = transform.scaleX ?? 1;
    onChangeTransform({
      ...transform,
      scaleX: Math.max(0.05, Math.min(5.0, Number((current + dScale).toFixed(2)))),
    });
  };

  const handleScaleY = (dScale: number) => {
    const current = transform.scaleY ?? 1;
    onChangeTransform({
      ...transform,
      scaleY: Math.max(0.05, Math.min(5.0, Number((current + dScale).toFixed(2)))),
    });
  };

  const handleSkewX = (dSkew: number) => {
    const current = transform.skewX ?? 0;
    onChangeTransform({
      ...transform,
      skewX: Number((current + dSkew).toFixed(1)),
    });
  };

  const handleSkewY = (dSkew: number) => {
    const current = transform.skewY ?? 0;
    onChangeTransform({
      ...transform,
      skewY: Number((current + dSkew).toFixed(1)),
    });
  };

  const handleRotate = (dAngle: number) => {
    let nextAngle = (transform.rotation + dAngle) % 360;
    if (nextAngle < 0) nextAngle += 360;
    onChangeTransform({
      ...transform,
      rotation: nextAngle,
    });
  };

  const handleSymmetricRotate = (dAngle: number) => {
    const current = transform.symmetricRotation ?? 0;
    let nextAngle = (current + dAngle) % 360;
    if (nextAngle < -180) nextAngle += 360;
    if (nextAngle > 180) nextAngle -= 360;
    onChangeTransform({
      ...transform,
      symmetricRotation: nextAngle,
    });
  };

  const handleFlipX = () => {
    onChangeTransform({
      ...transform,
      flipX: !transform.flipX,
    });
  };

  const handleFlipY = () => {
    onChangeTransform({
      ...transform,
      flipY: !transform.flipY,
    });
  };

  return (
    <div className="w-full bg-slate-900/90  p-3.5 rounded-2xl border border-slate-800 shadow-md">
      {/* Header */}
      <div className="flex items-center justify-between mb-2.5 px-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-300">
            {hasPositionControls && hasSpacingControls
              ? `Position & Spacing (${category.name})`
              : hasSpacingControls
              ? `Inward / Outward Spacing (${category.name})`
              : `Position & Alignment (${category.name})`}
          </span>
          {category.partType === 'paired' && (
            <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold">
              Paired L-R Active
            </span>
          )}
        </div>

        <button
          onClick={onResetTransform}
          className="flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:text-rose-300 bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-lg border border-slate-700/80 transition-all active:scale-95"
          title="Reset position, scale, and rotation"
        >
          <ResetIcon className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* Live Numeric Readout HUD (Editable) */}
      <div className="bg-slate-950 p-2 rounded-xl border border-slate-800/80 mb-3 grid grid-cols-2 xs:grid-cols-4 gap-1.5 text-[11px] font-mono text-slate-300">
        {hasPositionControls && (
          <>
            <EditableHudInput
              label="X:"
              value={transform.x}
              suffix="px"
              colorClass="text-pink-400"
              onChangeValue={(newX) => onChangeTransform({ ...transform, x: newX })}
            />

            <EditableHudInput
              label="Y:"
              value={transform.y}
              suffix="px"
              colorClass="text-pink-400"
              onChangeValue={(newY) => onChangeTransform({ ...transform, y: newY })}
            />
          </>
        )}

        {hasSpacingControls && (
          <EditableHudInput
            label="Spacing:"
            value={transform.spacing}
            suffix="px"
            colorClass="text-amber-400"
            onChangeValue={(newSpacing) => onChangeTransform({ ...transform, spacing: newSpacing })}
          />
        )}

        {hasPositionControls && (
          <>
            <EditableHudInput
              label="Size:"
              value={transform.scale}
              isPercentage={true}
              suffix="%"
              colorClass="text-emerald-400"
              min={5}
              max={500}
              step={5}
              onChangeValue={(newScale) => onChangeTransform({ ...transform, scale: newScale })}
            />

            <EditableHudInput
              label="Rotation:"
              value={transform.rotation}
              suffix="°"
              colorClass="text-indigo-400"
              step={1}
              onChangeValue={(newRot) => {
                let normalized = newRot % 360;
                if (normalized < 0) normalized += 360;
                onChangeTransform({ ...transform, rotation: normalized });
              }}
            />

            {category.partType === 'paired' && (
              <EditableHudInput
                label="Sym. Rot:"
                value={transform.symmetricRotation ?? 0}
                suffix="°"
                colorClass="text-purple-400"
                step={1}
                onChangeValue={(newSymRot) => {
                  let normalized = newSymRot % 360;
                  if (normalized < -180) normalized += 360;
                  if (normalized > 180) normalized -= 360;
                  onChangeTransform({ ...transform, symmetricRotation: normalized });
                }}
              />
            )}
          </>
        )}
      </div>

      {/* Movement Step Granularity Selector */}
      <div className="flex items-center justify-between bg-slate-950/80 px-2.5 py-1.5 rounded-xl border border-slate-800/80 mb-3 text-xs">
        <span className="text-slate-400 text-[11px] font-semibold flex items-center gap-1">
          <Sliders className="w-3.5 h-3.5 text-pink-400" />
          Step Size:
        </span>
        <div className="flex items-center gap-1">
          {[1, 2, 4, 8, 16].map((stepVal) => (
            <button
              key={stepVal}
              onClick={() => {
                setSelectedMoveStep(stepVal);
                setSelectedSpacingStep(stepVal);
              }}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                activeMoveStep === stepVal
                  ? 'bg-pink-500 text-white shadow-sm shadow-pink-500/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {stepVal}px
            </button>
          ))}
        </div>
      </div>

      <div className={`grid grid-cols-1 ${hasPositionControls ? 'sm:grid-cols-2' : ''} gap-3 items-center`}>
        {/* Left Side: Directional D-Pad for Precise Pixel Movement with Tap-and-Hold */}
        {hasPositionControls && (
          <div className="flex flex-col items-center justify-center bg-slate-950/80 p-3 rounded-xl border border-slate-800">
            <div className="grid grid-cols-3 gap-1.5 w-36">
              <div />
              <HoldButton
                onAction={() => handleMove(0, -activeMoveStep)}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-pink-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 transition-all active:scale-90"
                title={`Move Up (-${activeMoveStep}px, tap and hold)`}
              >
                <ArrowUp className="w-4 h-4" />
              </HoldButton>
              <div />

              <HoldButton
                onAction={() => handleMove(-activeMoveStep, 0)}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-pink-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 transition-all active:scale-90"
                title={`Move Left (-${activeMoveStep}px, tap and hold)`}
              >
                <ArrowLeft className="w-4 h-4" />
              </HoldButton>
              <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-center text-[9px] leading-[1.2] font-mono text-pink-400 font-bold">
                <span>X:{transform.x}</span>
                <span>Y:{transform.y}</span>
              </div>
              <HoldButton
                onAction={() => handleMove(activeMoveStep, 0)}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-pink-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 transition-all active:scale-90"
                title={`Move Right (+${activeMoveStep}px, tap and hold)`}
              >
                <ArrowRight className="w-4 h-4" />
              </HoldButton>

              <div />
              <HoldButton
                onAction={() => handleMove(0, activeMoveStep)}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-pink-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 transition-all active:scale-90"
                title={`Move Down (+${activeMoveStep}px, tap and hold)`}
              >
                <ArrowDown className="w-4 h-4" />
              </HoldButton>
              <div />
            </div>
          </div>
        )}

        {/* Right Side / Spacing & Controls */}
        <div className={hasPositionControls ? 'grid grid-cols-2 gap-2' : 'w-full'}>
          {/* Inward & Outward Spacing Controls */}
          {hasSpacingControls && (
            <div className={`${hasPositionControls ? 'col-span-2' : 'w-full'} bg-slate-950/80 p-2.5 rounded-xl border border-slate-800 flex flex-col gap-1.5`}>
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                  <MoveHorizontal className="w-3.5 h-3.5 text-amber-400" />
                  Inward / Outward Spacing:
                </span>
                <span className="text-[10px] font-mono text-amber-400 font-bold">
                  {transform.spacing > 0 ? `+${transform.spacing}` : transform.spacing}px
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <HoldButton
                  onAction={() => handleSpacing(-activeSpacingStep)}
                  className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-amber-500 text-slate-200 hover:text-slate-950 text-xs font-bold border border-slate-700 transition-all active:scale-95 flex items-center justify-center gap-1"
                  title={`Inward (-${activeSpacingStep}px, tap and hold)`}
                >
                  <span>Inward →←</span>
                  <span className="text-[10px] opacity-75 font-mono">(-{activeSpacingStep}px)</span>
                </HoldButton>

                <HoldButton
                  onAction={() => handleSpacing(activeSpacingStep)}
                  className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-amber-500 text-slate-200 hover:text-slate-950 text-xs font-bold border border-slate-700 transition-all active:scale-95 flex items-center justify-center gap-1"
                  title={`Outward (+${activeSpacingStep}px, tap and hold)`}
                >
                  <span>Outward ←→</span>
                  <span className="text-[10px] opacity-75 font-mono">(+{activeSpacingStep}px)</span>
                </HoldButton>
              </div>
            </div>
          )}

          {hasPositionControls && (
            <>
              {/* Transform Step Size */}
              <div className="col-span-2 bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400 text-[10px] font-semibold flex items-center gap-1 ml-1">
                  <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                  Transform Step:
                </span>
                <div className="flex items-center gap-1">
                  {[0.2, 1, 3, 5].map((stepVal, idx) => {
                    const labels = ['Fine', '1x', '3x', '5x'];
                    return (
                      <button
                        key={stepVal}
                        onClick={() => setSelectedTransformStep(stepVal)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                          selectedTransformStep === stepVal
                            ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/30'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {labels[idx]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Flip X / Y */}
              <button
                onClick={handleFlipX}
                className={`py-1.5 rounded-xl border flex items-center justify-center gap-1 text-[10px] font-bold transition-all ${
                  transform.flipX
                    ? 'bg-pink-500/20 text-pink-300 border-pink-500/50 shadow-sm'
                    : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                Flip X
              </button>
              <button
                onClick={handleFlipY}
                className={`py-1.5 rounded-xl border flex items-center justify-center gap-1 text-[10px] font-bold transition-all ${
                  transform.flipY
                    ? 'bg-pink-500/20 text-pink-300 border-pink-500/50 shadow-sm'
                    : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                Flip Y
              </button>

              {/* X.Scale */}
              <div className="bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 flex flex-col gap-1">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[10px] font-semibold text-slate-300">X.Scale</span>
                  <span className="text-[9px] font-mono text-emerald-400">{transform.scaleX ?? 1}x</span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <HoldButton onAction={() => handleScaleX(-scaleStep)} className="h-6 rounded-lg bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 active:scale-90"><Minus className="w-3 h-3" /></HoldButton>
                  <HoldButton onAction={() => handleScaleX(scaleStep)} className="h-6 rounded-lg bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 active:scale-90"><Plus className="w-3 h-3" /></HoldButton>
                </div>
              </div>

              {/* Y.Scale */}
              <div className="bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 flex flex-col gap-1">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[10px] font-semibold text-slate-300">Y.Scale</span>
                  <span className="text-[9px] font-mono text-emerald-400">{transform.scaleY ?? 1}x</span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <HoldButton onAction={() => handleScaleY(-scaleStep)} className="h-6 rounded-lg bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 active:scale-90"><Minus className="w-3 h-3" /></HoldButton>
                  <HoldButton onAction={() => handleScaleY(scaleStep)} className="h-6 rounded-lg bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 active:scale-90"><Plus className="w-3 h-3" /></HoldButton>
                </div>
              </div>

              {/* Skew X */}
              <div className="bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 flex flex-col gap-1">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[10px] font-semibold text-slate-300">Skew X</span>
                  <span className="text-[9px] font-mono text-amber-400">{transform.skewX ?? 0}°</span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <HoldButton onAction={() => handleSkewX(-skewStep)} className="h-6 rounded-lg bg-slate-800 hover:bg-amber-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 active:scale-90"><Minus className="w-3 h-3" /></HoldButton>
                  <HoldButton onAction={() => handleSkewX(skewStep)} className="h-6 rounded-lg bg-slate-800 hover:bg-amber-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 active:scale-90"><Plus className="w-3 h-3" /></HoldButton>
                </div>
              </div>

              {/* Skew Y */}
              <div className="bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 flex flex-col gap-1">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[10px] font-semibold text-slate-300">Skew Y</span>
                  <span className="text-[9px] font-mono text-amber-400">{transform.skewY ?? 0}°</span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <HoldButton onAction={() => handleSkewY(-skewStep)} className="h-6 rounded-lg bg-slate-800 hover:bg-amber-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 active:scale-90"><Minus className="w-3 h-3" /></HoldButton>
                  <HoldButton onAction={() => handleSkewY(skewStep)} className="h-6 rounded-lg bg-slate-800 hover:bg-amber-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 active:scale-90"><Plus className="w-3 h-3" /></HoldButton>
                </div>
              </div>

              {/* Size (Uniform Scale) */}
              <div className="bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 flex flex-col gap-1">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[10px] font-semibold text-slate-300">Size</span>
                  <span className="text-[9px] font-mono text-emerald-400 font-bold">{Math.round((transform.scale || 1) * 100)}%</span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <HoldButton onAction={() => handleScale(-scaleStep)} className="h-6 rounded-lg bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 active:scale-90" title="Decrease Size (-)"><Minus className="w-3 h-3" /></HoldButton>
                  <HoldButton onAction={() => handleScale(scaleStep)} className="h-6 rounded-lg bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 active:scale-90" title="Increase Size (+)"><Plus className="w-3 h-3" /></HoldButton>
                </div>
              </div>

              {/* Rotation */}
              <div className="bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 flex flex-col gap-1">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[10px] font-semibold text-slate-300">Rotation</span>
                  <span className="text-[9px] font-mono text-indigo-400 font-bold">{transform.rotation}°</span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <HoldButton onAction={() => handleRotate(-rotateStep)} className="h-6 rounded-lg bg-slate-800 hover:bg-indigo-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 active:scale-90" title="Rotate Counter-Clockwise"><RotateCcw className="w-3 h-3" /></HoldButton>
                  <HoldButton onAction={() => handleRotate(rotateStep)} className="h-6 rounded-lg bg-slate-800 hover:bg-indigo-500 text-slate-200 hover:text-white flex items-center justify-center border border-slate-700 active:scale-90" title="Rotate Clockwise"><RotateCw className="w-3 h-3" /></HoldButton>
                </div>
              </div>

              {/* Symmetrical Rotate (For Paired Items like Wings, Ears, Eyes, Irises, Eyebrows) */}
              {category.partType === 'paired' && (
                <div className="bg-slate-950/80 p-1.5 rounded-xl border border-purple-900/40 bg-purple-950/20 flex flex-col gap-1 col-span-2 sm:col-span-1">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-[10px] font-semibold text-purple-300 flex items-center gap-1" title="Rotate paired items symmetrically in mirrored opposite directions">
                      <RefreshCw className="w-2.5 h-2.5 text-purple-400" />
                      Sym. Rotate
                    </span>
                    <span className="text-[9px] font-mono text-purple-400 font-bold">
                      {transform.symmetricRotation ? (transform.symmetricRotation > 0 ? `+${transform.symmetricRotation}°` : `${transform.symmetricRotation}°`) : '0°'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <HoldButton
                      onAction={() => handleSymmetricRotate(-rotateStep)}
                      className="h-6 rounded-lg bg-slate-800 hover:bg-purple-600 text-purple-200 hover:text-white flex items-center justify-center gap-1 border border-slate-700 active:scale-90 text-[10px] font-bold transition-colors"
                      title={`Rotate Inward / Flap Down (-${rotateStep}°, tap and hold)`}
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <RotateCw className="w-2.5 h-2.5" />
                    </HoldButton>
                    <HoldButton
                      onAction={() => handleSymmetricRotate(rotateStep)}
                      className="h-6 rounded-lg bg-slate-800 hover:bg-purple-600 text-purple-200 hover:text-white flex items-center justify-center gap-1 border border-slate-700 active:scale-90 text-[10px] font-bold transition-colors"
                      title={`Rotate Outward / Flap Up (+${rotateStep}°, tap and hold)`}
                    >
                      <RotateCw className="w-2.5 h-2.5" />
                      <RotateCcw className="w-2.5 h-2.5" />
                    </HoldButton>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

