import React, { useRef, useState, useCallback, useEffect } from 'react';
import { RotateCw, RotateCcw, RefreshCw } from 'lucide-react';

interface RotaryDialProps {
  value: number; // in degrees (e.g. -180 to 180 or unlimited)
  onChange: (newValue: number) => void;
  min?: number;
  max?: number;
  step?: number;
  size?: number;
  label?: string;
  accentColor?: string;
}

export const RotaryDial: React.FC<RotaryDialProps> = ({
  value,
  onChange,
  min = -180,
  max = 180,
  step = 1,
  size = 135,
  label = 'Angle',
  accentColor = '#10b981', // emerald / green glow matching video
}) => {
  const dialRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isEditingText, setIsEditingText] = useState(false);
  const [tempTextValue, setTempTextValue] = useState(value.toString());

  useEffect(() => {
    setTempTextValue(Math.round(value).toString());
  }, [value]);

  // Calculate angle on drag
  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging(true);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    updateAngleFromPointer(e.clientX, e.clientY);
  };

  const updateAngleFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      if (!dialRef.current) return;
      const rect = dialRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const dx = clientX - centerX;
      const dy = clientY - centerY;

      // Calculate angle in radians, 0 at top (-Y)
      let rad = Math.atan2(dy, dx);
      let deg = (rad * 180) / Math.PI + 90; // 0 at top
      if (deg > 180) deg -= 360;

      // Clamp or snap step
      let snapped = Math.round(deg / step) * step;
      if (min !== undefined && snapped < min) snapped = min;
      if (max !== undefined && snapped > max) snapped = max;

      onChange(snapped);
    },
    [min, max, step, onChange]
  );

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    e.preventDefault();
    updateAngleFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  // Convert current value to coordinate on circular track (radius R)
  const radius = size * 0.38;
  const rad = ((value - 90) * Math.PI) / 180;
  const knobX = size / 2 + radius * Math.cos(rad);
  const knobY = size / 2 + radius * Math.sin(rad);

  // SVG Arc calculation for visual track
  const startAngle = -90; // Top
  const endAngle = value - 90;
  const isLargeArc = Math.abs(value) > 180 ? 1 : 0;
  const sweepFlag = value >= 0 ? 1 : 0;

  const startX = size / 2 + radius * Math.cos((startAngle * Math.PI) / 180);
  const startY = size / 2 + radius * Math.sin((startAngle * Math.PI) / 180);

  const arcPath =
    value === 0
      ? ''
      : `M ${startX} ${startY} A ${radius} ${radius} 0 ${isLargeArc} ${sweepFlag} ${knobX} ${knobY}`;

  return (
    <div className="flex flex-col items-center select-none w-full max-w-[200px] mx-auto py-1">
      {/* The Rotary Wheel Canvas */}
      <div
        ref={dialRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative cursor-grab active:cursor-grabbing touch-none flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="overflow-visible pointer-events-none">
          <defs>
            <radialGradient id="dialInnerGradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
            <filter id="glowEffect" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Outer Ring Background */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#334155"
            strokeWidth={3}
            strokeDasharray="2.5 2.5"
          />

          {/* Active Colored Arc */}
          {arcPath && (
            <path
              d={arcPath}
              fill="none"
              stroke={accentColor}
              strokeWidth={4}
              strokeLinecap="round"
              filter="url(#glowEffect)"
            />
          )}

          {/* Inner Wheel Body */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={Math.max(10, radius - 10)}
            fill="url(#dialInnerGradient)"
            stroke="#1e293b"
            strokeWidth={2}
          />

          {/* Zero Degree Marker at Top */}
          <line
            x1={size / 2}
            y1={size / 2 - radius - 4}
            x2={size / 2}
            y2={size / 2 - radius + 4}
            stroke="#94a3b8"
            strokeWidth={1.5}
          />

          {/* 90 deg markers */}
          <line
            x1={size / 2 + radius - 3}
            y1={size / 2}
            x2={size / 2 + radius + 3}
            y2={size / 2}
            stroke="#64748b"
            strokeWidth={1}
          />
          <line
            x1={size / 2 - radius - 3}
            y1={size / 2}
            x2={size / 2 - radius + 3}
            y2={size / 2}
            stroke="#64748b"
            strokeWidth={1}
          />
          <line
            x1={size / 2}
            y1={size / 2 + radius - 3}
            x2={size / 2}
            y2={size / 2 + radius + 3}
            stroke="#64748b"
            strokeWidth={1}
          />
        </svg>

        {/* Center Angle Display */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          {isEditingText ? (
            <input
              type="number"
              value={tempTextValue}
              onChange={(e) => setTempTextValue(e.target.value)}
              onBlur={() => {
                const parsed = parseFloat(tempTextValue);
                if (!isNaN(parsed)) {
                  let val = parsed;
                  if (min !== undefined && val < min) val = min;
                  if (max !== undefined && val > max) val = max;
                  onChange(val);
                }
                setIsEditingText(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const parsed = parseFloat(tempTextValue);
                  if (!isNaN(parsed)) onChange(parsed);
                  setIsEditingText(false);
                }
              }}
              autoFocus
              className="w-16 bg-slate-900 text-center font-mono font-black text-lg text-emerald-400 border border-emerald-500 rounded px-1 pointer-events-auto"
            />
          ) : (
            <div
              onClick={() => setIsEditingText(true)}
              className="pointer-events-auto cursor-pointer flex flex-col items-center hover:scale-105 transition-transform"
              title="Click to type exact angle"
            >
              <div className="font-mono font-black text-xl sm:text-2xl text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)] tracking-tight">
                {Math.round(value)}°
              </div>
              <span className="text-[8px] text-slate-400 font-semibold uppercase tracking-wider">
                {label}
              </span>
            </div>
          )}
        </div>

        {/* Draggable Knob Handle on Outer Ring */}
        <div
          className="absolute w-5 h-5 rounded-full bg-white shadow-md border-2 border-emerald-400 flex items-center justify-center transform -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing hover:scale-110 transition-transform pointer-events-none"
          style={{
            left: knobX,
            top: knobY,
            boxShadow: '0 0 8px rgba(16, 185, 129, 0.6)',
          }}
        >
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        </div>
      </div>

      {/* Quick Increment Stepper Buttons */}
      <div className="flex items-center justify-center gap-1 mt-1.5 w-full">
        <button
          onClick={() => onChange(Math.max(min, Math.round(value - 45)))}
          className="px-1.5 py-0.5 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-300 text-[9px] font-mono font-bold border border-slate-800 active:scale-95"
          title="-45 Degrees"
        >
          -45°
        </button>
        <button
          onClick={() => onChange(Math.max(min, Math.round(value - 5)))}
          className="px-1.5 py-0.5 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-300 text-[9px] font-mono font-bold border border-slate-800 active:scale-95"
          title="-5 Degrees"
        >
          -5°
        </button>
        <button
          onClick={() => onChange(0)}
          className={`px-2 py-0.5 rounded-md text-[9px] font-mono font-bold border active:scale-95 transition-all flex items-center gap-0.5 ${
            value === 0
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
          }`}
          title="Reset to 0°"
        >
          <RefreshCw className="w-2 h-2" />
          <span>0°</span>
        </button>
        <button
          onClick={() => onChange(Math.min(max, Math.round(value + 5)))}
          className="px-1.5 py-0.5 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-300 text-[9px] font-mono font-bold border border-slate-800 active:scale-95"
          title="+5 Degrees"
        >
          +5°
        </button>
        <button
          onClick={() => onChange(Math.min(max, Math.round(value + 45)))}
          className="px-1.5 py-0.5 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-300 text-[9px] font-mono font-bold border border-slate-800 active:scale-95"
          title="+45 Degrees"
        >
          +45°
        </button>
      </div>
    </div>
  );
};
