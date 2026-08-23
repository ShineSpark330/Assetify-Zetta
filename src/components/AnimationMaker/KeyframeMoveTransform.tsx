import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Move,
  RotateCw,
  Maximize2,
  Minimize2,
  FlipHorizontal,
  FlipVertical,
  Crosshair,
  Sliders,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Plus,
  Minus,
  Sparkles,
} from 'lucide-react';
import { PartCategory, PartTransform } from '../../types';
import { RotaryDial } from './RotaryDial';

type TransformSubTool = 'rotate' | 'move' | 'scale' | 'skew' | 'pivot';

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
  ...props
}) => {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const startAction = useCallback(() => {
    onAction();
    timeoutRef.current = setTimeout(() => {
      intervalRef.current = setInterval(() => {
        onAction();
      }, interval);
    }, delay);
  }, [onAction, delay, interval]);

  const stopAction = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    return stopAction;
  }, [stopAction]);

  return (
    <button
      {...props}
      onPointerDown={(e) => {
        // Prevent default to avoid selection/magnifier on mobile during long press
        e.preventDefault();
        startAction();
      }}
      onPointerUp={stopAction}
      onPointerLeave={stopAction}
      onPointerCancel={stopAction}
      onContextMenu={(e) => {
        e.preventDefault();
      }}
    >
      {children}
    </button>
  );
};

interface KeyframeMoveTransformProps {
  category: PartCategory;
  transform: PartTransform;
  onChangeTransform: (newTransform: PartTransform) => void;
  onResetTransform: () => void;
  isKeyframeMode?: boolean;
}

export const KeyframeMoveTransform: React.FC<KeyframeMoveTransformProps> = ({
  category,
  transform,
  onChangeTransform,
  onResetTransform,
  isKeyframeMode = true,
}) => {
  const [activeSubTool, setActiveSubTool] = useState<TransformSubTool>('rotate');

  const currentTf: PartTransform = {
    x: transform?.x || 0,
    y: transform?.y || 0,
    scale: transform?.scale ?? 1,
    scaleX: transform?.scaleX ?? 1,
    scaleY: transform?.scaleY ?? 1,
    rotation: transform?.rotation || 0,
    symmetricRotation: transform?.symmetricRotation || 0,
    spacing: transform?.spacing || 0,
    flipX: transform?.flipX || false,
    flipY: transform?.flipY || false,
    skewX: transform?.skewX || 0,
    skewY: transform?.skewY || 0,
    pivotX: transform?.pivotX || 0,
    pivotY: transform?.pivotY || 0,
  };

  const updateProp = <K extends keyof PartTransform>(key: K, value: PartTransform[K]) => {
    onChangeTransform({
      ...currentTf,
      [key]: value,
    });
  };

  return (
    <div className="w-full bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-800 p-2.5 sm:p-3 shadow-xl flex flex-col gap-2">
      {/* Top Header: Move & Transform Title + Reset */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 px-0.5">
        <div className="flex items-center gap-1.5">
          <div className="w-5 h-5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <Sparkles className="w-3 h-3" />
          </div>
          <div>
            <h4 className="text-[11px] sm:text-xs font-extrabold text-white leading-tight">Move & Transform</h4>
            <span className="text-[9px] text-slate-400">
              Layer: <strong className="text-cyan-300">{category.name}</strong>
            </span>
          </div>
        </div>

        <button
          onClick={onResetTransform}
          className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[10px] font-semibold border border-slate-700 transition-all flex items-center gap-1 active:scale-95"
          title="Reset this layer's transform to default"
        >
          <RefreshCw className="w-2.5 h-2.5 text-slate-400" />
          <span>Reset</span>
        </button>
      </div>

      {/* Main Tool Area: Sub-tool Switcher & Controls */}
      <div className="flex flex-col sm:flex-row items-stretch gap-2">
        {/* Tool Mode Bar (Rotate, Move, Scale, Skew, Pivot) */}
        <div className="flex sm:flex-col items-center justify-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 shrink-0 overflow-x-auto">
          <button
            onClick={() => setActiveSubTool('rotate')}
            className={`px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-lg font-bold text-[10px] sm:text-xs flex items-center gap-1.5 transition-all w-full justify-center sm:justify-start ${
              activeSubTool === 'rotate'
                ? 'bg-emerald-500 text-slate-950 shadow-sm font-extrabold'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
            title="Rotate Tool (Circular Dial)"
          >
            <RotateCw className="w-3.5 h-3.5 shrink-0" />
            <span>Rotate</span>
          </button>

          <button
            onClick={() => setActiveSubTool('move')}
            className={`px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-lg font-bold text-[10px] sm:text-xs flex items-center gap-1.5 transition-all w-full justify-center sm:justify-start ${
              activeSubTool === 'move'
                ? 'bg-cyan-500 text-slate-950 shadow-sm font-extrabold'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
            title="Position / Move (D-Pad & XY)"
          >
            <Move className="w-3.5 h-3.5 shrink-0" />
            <span>Move</span>
          </button>

          <button
            onClick={() => setActiveSubTool('scale')}
            className={`px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-lg font-bold text-[10px] sm:text-xs flex items-center gap-1.5 transition-all w-full justify-center sm:justify-start ${
              activeSubTool === 'scale'
                ? 'bg-amber-500 text-slate-950 shadow-sm font-extrabold'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
            title="Scale & Size"
          >
            <Maximize2 className="w-3.5 h-3.5 shrink-0" />
            <span>Scale</span>
          </button>

          <button
            onClick={() => setActiveSubTool('skew')}
            className={`px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-lg font-bold text-[10px] sm:text-xs flex items-center gap-1.5 transition-all w-full justify-center sm:justify-start ${
              activeSubTool === 'skew'
                ? 'bg-purple-500 text-slate-950 shadow-sm font-extrabold'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
            title="Skew & Shear"
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span>Skew</span>
          </button>

          <button
            onClick={() => setActiveSubTool('pivot')}
            className={`px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-lg font-bold text-[10px] sm:text-xs flex items-center gap-1.5 transition-all w-full justify-center sm:justify-start ${
              activeSubTool === 'pivot'
                ? 'bg-pink-500 text-slate-950 shadow-sm font-extrabold'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
            title="Pivot Point & Flip"
          >
            <Crosshair className="w-3.5 h-3.5 shrink-0" />
            <span>Pivot</span>
          </button>
        </div>

        {/* Center Active Tool Pane */}
        <div className="flex-1 bg-slate-950 p-2 sm:p-3 rounded-xl border border-slate-800 flex flex-col items-center justify-center min-h-[160px]">
          {/* TOOL 1: ROTATE */}
          {activeSubTool === 'rotate' && (
            <div className="flex flex-col items-center w-full">
              <RotaryDial
                value={currentTf.rotation}
                onChange={(deg) => updateProp('rotation', deg)}
                size={130}
                min={-180}
                max={180}
                label="Angle"
                accentColor="#10b981"
              />

              {/* Symmetric rotation option if category supports it */}
              {category.allowSymmetricRotation && (
                <div className="mt-1.5 flex items-center gap-1.5 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-300 font-semibold">
                    Opposite / Wing Angle:
                  </span>
                  <input
                    type="range"
                    min={-90}
                    max={90}
                    value={currentTf.symmetricRotation || 0}
                    onChange={(e) => updateProp('symmetricRotation', parseInt(e.target.value))}
                    className="w-20 h-1 bg-slate-800 rounded appearance-none accent-emerald-400"
                  />
                  <span className="text-[10px] font-mono text-emerald-400 font-bold w-7 text-right">
                    {currentTf.symmetricRotation || 0}°
                  </span>
                </div>
              )}
            </div>
          )}

          {/* TOOL 2: MOVE / POSITION (Compact D-Pad & XY Stepper) */}
          {activeSubTool === 'move' && (
            <div className="flex flex-col items-center gap-2 w-full py-1">
              {/* Compact D-Pad Controller */}
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 bg-slate-900 rounded-full border border-slate-800 flex items-center justify-center shadow-inner">
                {/* Center Reset */}
                <button
                  onClick={() => {
                    updateProp('x', 0);
                    updateProp('y', 0);
                  }}
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white font-mono font-bold text-[9px] sm:text-[10px] flex flex-col items-center justify-center active:scale-95 shadow leading-[1.1]"
                  title="Center (X:0, Y:0)"
                >
                  <span className="text-pink-400">{Math.round(currentTf.x || 0)}</span>
                  <span className="text-pink-400/50 text-[7px] leading-[0.5] sm:leading-[0.5] -my-[1px]">,</span>
                  <span className="text-pink-400">{Math.round(currentTf.y || 0)}</span>
                </button>

                {/* Up */}
                <HoldButton
                  onAction={() => updateProp('y', (currentTf.y || 0) - 2)}
                  className="absolute top-0.5 left-1/2 -translate-x-1/2 p-1 text-cyan-400 hover:text-white active:scale-90"
                  title="Move Up"
                >
                  <ArrowUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </HoldButton>

                {/* Down */}
                <HoldButton
                  onAction={() => updateProp('y', (currentTf.y || 0) + 2)}
                  className="absolute bottom-0.5 left-1/2 -translate-x-1/2 p-1 text-cyan-400 hover:text-white active:scale-90"
                  title="Move Down"
                >
                  <ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </HoldButton>

                {/* Left */}
                <HoldButton
                  onAction={() => updateProp('x', (currentTf.x || 0) - 2)}
                  className="absolute left-0.5 top-1/2 -translate-y-1/2 p-1 text-cyan-400 hover:text-white active:scale-90"
                  title="Move Left"
                >
                  <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </HoldButton>

                {/* Right */}
                <HoldButton
                  onAction={() => updateProp('x', (currentTf.x || 0) + 2)}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 p-1 text-cyan-400 hover:text-white active:scale-90"
                  title="Move Right"
                >
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </HoldButton>
              </div>

              {/* Exact Coordinate Readouts */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-400">X:</span>
                  <input
                    type="number"
                    value={Math.round(currentTf.x || 0)}
                    onChange={(e) => updateProp('x', parseFloat(e.target.value) || 0)}
                    className="w-12 bg-slate-950 text-cyan-300 font-mono font-bold text-[11px] rounded px-1 py-0.5 border border-slate-700 text-center"
                  />
                  <span className="text-[9px] text-slate-500 font-mono">px</span>
                </div>

                <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-400">Y:</span>
                  <input
                    type="number"
                    value={Math.round(currentTf.y || 0)}
                    onChange={(e) => updateProp('y', parseFloat(e.target.value) || 0)}
                    className="w-12 bg-slate-950 text-cyan-300 font-mono font-bold text-[11px] rounded px-1 py-0.5 border border-slate-700 text-center"
                  />
                  <span className="text-[9px] text-slate-500 font-mono">px</span>
                </div>
              </div>
            </div>
          )}

          {/* TOOL 3: SCALE / SIZE */}
          {activeSubTool === 'scale' && (
            <div className="flex flex-col items-center gap-2 w-full max-w-xs py-1">
              <div className="w-full flex flex-col gap-1">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-300 font-semibold">Uniform Scale</span>
                  <span className="text-amber-400 font-mono font-bold">
                    {Math.round((currentTf.scale ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="2.5"
                  step="0.02"
                  value={currentTf.scale ?? 1}
                  onChange={(e) => updateProp('scale', parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-900 rounded appearance-none cursor-pointer accent-amber-400"
                />
              </div>

              {/* Independent Scale X and Y */}
              <div className="w-full grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-800">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] text-slate-400">Scale X</span>
                  <input
                    type="range"
                    min="0.2"
                    max="2.5"
                    step="0.05"
                    value={currentTf.scaleX ?? 1}
                    onChange={(e) => updateProp('scaleX', parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-900 rounded appearance-none accent-amber-400"
                  />
                  <span className="text-[9px] font-mono text-amber-300 text-center">
                    {Math.round((currentTf.scaleX ?? 1) * 100)}%
                  </span>
                </div>

                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] text-slate-400">Scale Y</span>
                  <input
                    type="range"
                    min="0.2"
                    max="2.5"
                    step="0.05"
                    value={currentTf.scaleY ?? 1}
                    onChange={(e) => updateProp('scaleY', parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-900 rounded appearance-none accent-amber-400"
                  />
                  <span className="text-[9px] font-mono text-amber-300 text-center">
                    {Math.round((currentTf.scaleY ?? 1) * 100)}%
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  updateProp('scale', 1);
                  updateProp('scaleX', 1);
                  updateProp('scaleY', 1);
                }}
                className="px-2.5 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-[10px] font-bold border border-slate-800 mt-0.5"
              >
                Reset Scale (100%)
              </button>
            </div>
          )}

          {/* TOOL 4: SKEW & SHEAR */}
          {activeSubTool === 'skew' && (
            <div className="flex flex-col items-center gap-2 w-full max-w-xs py-1">
              <div className="w-full flex flex-col gap-1">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-300 font-semibold">Skew Horizontal</span>
                  <span className="text-purple-400 font-mono font-bold">
                    {Math.round(currentTf.skewX || 0)}°
                  </span>
                </div>
                <input
                  type="range"
                  min="-45"
                  max="45"
                  value={currentTf.skewX || 0}
                  onChange={(e) => updateProp('skewX', parseInt(e.target.value))}
                  className="w-full h-1 bg-slate-900 rounded appearance-none accent-purple-400"
                />
              </div>

              <div className="w-full flex flex-col gap-1">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-300 font-semibold">Skew Vertical</span>
                  <span className="text-purple-400 font-mono font-bold">
                    {Math.round(currentTf.skewY || 0)}°
                  </span>
                </div>
                <input
                  type="range"
                  min="-45"
                  max="45"
                  value={currentTf.skewY || 0}
                  onChange={(e) => updateProp('skewY', parseInt(e.target.value))}
                  className="w-full h-1 bg-slate-900 rounded appearance-none accent-purple-400"
                />
              </div>

              <button
                onClick={() => {
                  updateProp('skewX', 0);
                  updateProp('skewY', 0);
                }}
                className="px-2.5 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-[10px] font-bold border border-slate-800 mt-0.5"
              >
                Reset Skew (0°)
              </button>
            </div>
          )}

          {/* TOOL 5: PIVOT POINT & FLIP */}
          {activeSubTool === 'pivot' && (
            <div className="flex flex-col items-center gap-2 w-full max-w-xs py-1">
              {/* Flip Buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => updateProp('flipX', !currentTf.flipX)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-1 transition-all ${
                    currentTf.flipX
                      ? 'bg-pink-500/20 text-pink-300 border-pink-500/40'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  <FlipHorizontal className="w-3 h-3" />
                  <span>Flip X</span>
                </button>

                <button
                  onClick={() => updateProp('flipY', !currentTf.flipY)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-1 transition-all ${
                    currentTf.flipY
                      ? 'bg-pink-500/20 text-pink-300 border-pink-500/40'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  <FlipVertical className="w-3 h-3" />
                  <span>Flip Y</span>
                </button>
              </div>

              {/* Pivot Point X/Y */}
              <div className="w-full flex flex-col gap-1.5 pt-1.5 border-t border-slate-800">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-300 font-semibold">Pivot Offset X</span>
                  <span className="text-pink-400 font-mono font-bold">
                    {Math.round(currentTf.pivotX || 0)}px
                  </span>
                </div>
                <input
                  type="range"
                  min="-50"
                  max="50"
                  value={currentTf.pivotX || 0}
                  onChange={(e) => updateProp('pivotX', parseInt(e.target.value))}
                  className="w-full h-1 bg-slate-900 rounded appearance-none accent-pink-400"
                />

                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-300 font-semibold">Pivot Offset Y</span>
                  <span className="text-pink-400 font-mono font-bold">
                    {Math.round(currentTf.pivotY || 0)}px
                  </span>
                </div>
                <input
                  type="range"
                  min="-50"
                  max="50"
                  value={currentTf.pivotY || 0}
                  onChange={(e) => updateProp('pivotY', parseInt(e.target.value))}
                  className="w-full h-1 bg-slate-900 rounded appearance-none accent-pink-400"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
