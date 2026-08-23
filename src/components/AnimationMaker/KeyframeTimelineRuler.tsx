import React, { useRef, useState, useCallback } from 'react';
import {
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Layers,
  Trash2,
  AlertTriangle,
  MoveHorizontal,
  X,
} from 'lucide-react';
import { AnimationKeyframe, TweenEasing, PartCategory } from '../../types';
import {
  getKeyframeMarkers,
  formatTimecode,
  findKeyframeIndexNearTime,
} from '../../utils/tweenUtils';

interface KeyframeTimelineRulerProps {
  keyframes: AnimationKeyframe[];
  currentElapsedMs: number;
  totalDurationMs: number;
  activeFrameIndex: number;
  isPlaying: boolean;
  loop: boolean;
  fps: number;
  tweenEasing: TweenEasing;
  categories: PartCategory[];
  activeCategoryId: string;
  onSelectCategory: (catId: string) => void;
  onSeekTime: (timeMs: number) => void;
  onTogglePlay: () => void;
  onToggleLoop: () => void;
  onToggleKeyframeAtCurrentTime: () => void;
  onDeleteKeyframe?: (index: number) => void;
  onMoveKeyframe?: (index: number, newTimeMs: number) => void;
  onJumpPrevKeyframe: () => void;
  onJumpNextKeyframe: () => void;
  onJumpToStart: () => void;
  onJumpToEnd: () => void;
  onChangeEasing: (easing: TweenEasing) => void;
}

export const KeyframeTimelineRuler: React.FC<KeyframeTimelineRulerProps> = ({
  keyframes,
  currentElapsedMs,
  totalDurationMs,
  activeFrameIndex,
  isPlaying,
  loop,
  fps,
  tweenEasing,
  categories,
  activeCategoryId,
  onSelectCategory,
  onSeekTime,
  onTogglePlay,
  onToggleLoop,
  onToggleKeyframeAtCurrentTime,
  onDeleteKeyframe,
  onMoveKeyframe,
  onJumpPrevKeyframe,
  onJumpNextKeyframe,
  onJumpToStart,
  onJumpToEnd,
  onChangeEasing,
  isMultiLayerMode,
  onToggleMultiLayerMode,
}) => {
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [draggingMarkerIndex, setDraggingMarkerIndex] = useState<number | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const markers = getKeyframeMarkers(keyframes);
  const safeTotalDuration = Math.max(1, totalDurationMs);
  const playheadPercent = Math.min(100, Math.max(0, (currentElapsedMs / safeTotalDuration) * 100));

  // Is playhead currently at a keyframe?
  const existingKeyframeIndex = findKeyframeIndexNearTime(keyframes, currentElapsedMs, 35);
  const isAtKeyframe = existingKeyframeIndex !== -1;
  const targetDeleteIndex = existingKeyframeIndex !== -1 ? existingKeyframeIndex : activeFrameIndex;
  const targetKeyframe = keyframes[targetDeleteIndex] || keyframes[0];
  const targetMarker = markers[targetDeleteIndex] || markers[0];

  // Active Category helper
  const activeCategory = categories.find((c) => c.id === activeCategoryId) || categories[0];
  const activeCatIndex = categories.findIndex((c) => c.id === activeCategoryId);

  // Timeline track scrubber
  const handlePointerDown = (e: React.PointerEvent) => {
    // If we're clicking a diamond directly, don't trigger normal ruler scrub
    if ((e.target as HTMLElement).closest('[data-marker-diamond]')) {
      return;
    }
    e.preventDefault();
    setIsScrubbing(true);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    seekFromPointer(e.clientX);
  };

  const seekFromPointer = useCallback(
    (clientX: number) => {
      if (!rulerRef.current) return;
      const rect = rulerRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
      const fraction = rect.width > 0 ? x / rect.width : 0;
      const targetTime = fraction * safeTotalDuration;
      onSeekTime(targetTime);
    },
    [safeTotalDuration, onSeekTime]
  );

  const handlePointerMove = (e: React.PointerEvent) => {
    if (draggingMarkerIndex !== null) {
      // Dragging a keyframe marker along timeline!
      e.preventDefault();
      if (!rulerRef.current) return;
      const rect = rulerRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      const fraction = rect.width > 0 ? x / rect.width : 0;
      const targetTime = fraction * safeTotalDuration;
      if (onMoveKeyframe) {
        onMoveKeyframe(draggingMarkerIndex, targetTime);
      }
      onSeekTime(targetTime);
      return;
    }

    if (!isScrubbing) return;
    e.preventDefault();
    seekFromPointer(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (draggingMarkerIndex !== null) {
      setDraggingMarkerIndex(null);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
      return;
    }
    if (!isScrubbing) return;
    setIsScrubbing(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  // Marker Diamond Drag Handlers (Tap & Hold to drag keyframe anywhere)
  const handleMarkerPointerDown = (index: number, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setDraggingMarkerIndex(index);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    if (markers[index]) {
      onSeekTime(markers[index].timeMs);
    }
  };

  const handleMarkerPointerMove = (index: number, e: React.PointerEvent) => {
    if (draggingMarkerIndex !== index) return;
    e.stopPropagation();
    e.preventDefault();
    if (!rulerRef.current) return;
    const rect = rulerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const fraction = rect.width > 0 ? x / rect.width : 0;
    const targetTime = fraction * safeTotalDuration;
    if (onMoveKeyframe) {
      onMoveKeyframe(index, targetTime);
    }
    onSeekTime(targetTime);
  };

  const handleMarkerPointerUp = (e: React.PointerEvent) => {
    e.stopPropagation();
    setDraggingMarkerIndex(null);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleConfirmDelete = () => {
    if (onDeleteKeyframe) {
      onDeleteKeyframe(targetDeleteIndex);
    } else {
      onToggleKeyframeAtCurrentTime();
    }
    setShowDeleteConfirm(false);
  };

  return (
    <div className="w-full bg-slate-950/95 backdrop-blur-md rounded-2xl border border-slate-800 p-2.5 sm:p-3 shadow-xl flex flex-col gap-2.5 select-none relative">
      {/* Top Header: Timecode Readout + Keyframe Jump & Diamond Action Bar + Delete Button */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        {/* Left: Timecode Display */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 bg-slate-900 px-2.5 py-1 rounded-xl border border-slate-800 font-mono text-cyan-300 font-bold text-xs sm:text-sm">
            <span className="text-slate-500 text-[10px]">TIME</span>
            <span>{formatTimecode(currentElapsedMs, fps)}</span>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">
            / {formatTimecode(totalDurationMs, fps)}
          </span>
        </div>

        {/* Center: The Alight Motion / AE Transport & Keyframe Diamond Action & Delete Option */}
        <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 flex-wrap">
          {/* Jump to start */}
          <button
            onClick={onJumpToStart}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors active:scale-95"
            title="Jump to Start (|<)"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          {/* Jump to previous keyframe */}
          <button
            onClick={onJumpPrevKeyframe}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors active:scale-95"
            title="Previous Keyframe (<)"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* CENTRAL KEYFRAME DIAMOND ACTION BUTTON */}
          <button
            id="btn-keyframe-diamond-toggle"
            onClick={onToggleKeyframeAtCurrentTime}
            className={`px-3 py-1.5 rounded-xl font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 border ${
              isAtKeyframe
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400 ring-2 ring-emerald-500/30 shadow-emerald-950'
                : 'bg-slate-800/90 hover:bg-slate-700 text-amber-300 border-amber-500/40 hover:border-amber-400'
            }`}
            title={
              isAtKeyframe
                ? `Keyframe #${existingKeyframeIndex + 1} active (Tap Delete button to remove)`
                : 'Add Keyframe at current playhead time'
            }
          >
            {isAtKeyframe ? (
              <>
                {/* Filled Diamond ◆ */}
                <span className="text-emerald-400 text-base leading-none">◆</span>
                <span className="hidden xs:inline">Keyframe #{existingKeyframeIndex + 1}</span>
              </>
            ) : (
              <>
                {/* Outline Diamond ◇ */}
                <span className="text-amber-400 text-base leading-none">◇</span>
                <span className="hidden xs:inline">+ Add Keyframe</span>
              </>
            )}
          </button>

          {/* Jump to next keyframe */}
          <button
            onClick={onJumpNextKeyframe}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors active:scale-95"
            title="Next Keyframe (>)"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Jump to end */}
          <button
            onClick={onJumpToEnd}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors active:scale-95"
            title="Jump to End (>|)"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          {/* DEDICATED DELETE KEYFRAME BUTTON (Highlighted in 2nd Image) */}
          <button
            id="btn-delete-keyframe"
            onClick={() => setShowDeleteConfirm(true)}
            disabled={keyframes.length <= 1}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 active:scale-95 border ml-1 ${
              keyframes.length <= 1
                ? 'opacity-40 cursor-not-allowed bg-slate-900 text-slate-500 border-slate-800'
                : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 hover:text-rose-100 border-rose-500/30 hover:border-rose-400 shadow-sm'
            }`}
            title={
              keyframes.length <= 1
                ? 'Cannot delete only keyframe'
                : `Delete Keyframe #${targetDeleteIndex + 1}`
            }
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span className="hidden xs:inline">Delete</span>
          </button>
        </div>

        {/* Right: Easing & Loop */}
        <div className="flex items-center gap-1.5">
          <select
            value={tweenEasing}
            onChange={(e) => onChangeEasing(e.target.value as TweenEasing)}
            className="bg-slate-900 text-amber-300 font-bold text-[11px] px-2 py-1 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-400 cursor-pointer"
            title="Tween Interpolation Easing"
          >
            <option value="ease_in_out">Ease In-Out</option>
            <option value="smooth">Smooth Cosine</option>
            <option value="linear">Linear</option>
            <option value="elastic">Elastic</option>
            <option value="bounce">Bounce</option>
          </select>

          <button
            onClick={onToggleLoop}
            className={`px-2 py-1 rounded-xl text-[10px] font-bold border transition-all ${
              loop
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}
          >
            {loop ? 'Loop ON' : 'Play Once'}
          </button>
        </div>
      </div>

      {/* Layer Selector Pill */}
      <div className="flex items-center justify-between bg-slate-900/60 px-3 py-1.5 rounded-xl border border-slate-800/80">
        <button
          onClick={() => {
            const prevIdx = activeCatIndex > 0 ? activeCatIndex - 1 : categories.length - 1;
            onSelectCategory(categories[prevIdx].id);
          }}
          className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          title="Previous Layer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2">
          <Layers className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-bold text-white tracking-wide">
            Layer: <strong className="text-cyan-300 font-extrabold">{activeCategory.name}</strong>
          </span>
          <span className="text-[10px] text-slate-500 font-mono">
            ({activeCatIndex + 1}/{categories.length})
          </span>
        </div>

        <button
          onClick={() => {
            const nextIdx = activeCatIndex < categories.length - 1 ? activeCatIndex + 1 : 0;
            onSelectCategory(categories[nextIdx].id);
          }}
          className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          title="Next Layer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* CONTINUOUS TIMELINE RULER TRACK WITH DRAGGABLE DIAMONDS */}
      <div className="flex flex-col gap-1 w-full pt-1">
        {/* Ruler Track Container */}
        <div
          ref={rulerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative h-12 w-full bg-slate-900/90 rounded-xl border border-slate-800 cursor-pointer overflow-visible select-none touch-none"
        >
          {/* Ruler Sub-division Tick Marks */}
          <div className="absolute inset-0 flex justify-between items-start px-2 pt-1 pointer-events-none opacity-40">
            {Array.from({ length: 25 }).map((_, i) => (
              <div
                key={i}
                className={`w-[1px] ${
                  i % 5 === 0 ? 'h-3.5 bg-slate-400' : 'h-2 bg-slate-600'
                }`}
              />
            ))}
          </div>

          {/* Progress fill bar */}
          <div
            className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-cyan-500/10 via-cyan-500/20 to-cyan-500/30 rounded-l-xl pointer-events-none"
            style={{ width: `${playheadPercent}%` }}
          />

          {/* KEYFRAME DIAMOND MARKERS (Draggable along the timeline when held!) */}
          {markers.map((marker) => {
            const markerPercent = (marker.timeMs / safeTotalDuration) * 100;
            const isMarkerActive =
              findKeyframeIndexNearTime(keyframes, currentElapsedMs, 35) === marker.index;
            const isBeingDragged = draggingMarkerIndex === marker.index;

            return (
              <div
                key={marker.keyframe.id || marker.index}
                data-marker-diamond="true"
                onPointerDown={(e) => handleMarkerPointerDown(marker.index, e)}
                onPointerMove={(e) => handleMarkerPointerMove(marker.index, e)}
                onPointerUp={handleMarkerPointerUp}
                onPointerCancel={handleMarkerPointerUp}
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 flex flex-col items-center select-none touch-none transition-transform ${
                  isBeingDragged ? 'cursor-grabbing scale-125 z-40' : 'cursor-grab hover:scale-110'
                }`}
                style={{ left: `${markerPercent}%` }}
                title={`Hold & drag to move Keyframe #${marker.index + 1} (${formatTimecode(
                  marker.timeMs,
                  fps
                )})`}
              >
                {/* Floating drag tooltip */}
                {isBeingDragged && (
                  <div className="absolute -top-9 bg-amber-950 border border-amber-400 text-amber-200 text-[9px] font-mono font-bold px-2 py-0.5 rounded-md shadow-xl whitespace-nowrap flex items-center gap-1 animate-bounce">
                    <MoveHorizontal className="w-3 h-3 text-amber-400" />
                    <span>#{marker.index + 1} @ {formatTimecode(marker.timeMs, fps)}</span>
                  </div>
                )}

                {/* Diamond Shape */}
                <div
                  className={`w-3.5 h-3.5 transform rotate-45 transition-all shadow-md flex items-center justify-center ${
                    isBeingDragged
                      ? 'bg-amber-300 border-2 border-white scale-135 ring-4 ring-amber-400/80 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                      : isMarkerActive
                      ? 'bg-emerald-400 border-2 border-white scale-125 ring-2 ring-emerald-400/50 shadow-emerald-500'
                      : 'bg-amber-400 border border-slate-900 hover:bg-amber-300'
                  }`}
                >
                  <div className="w-1 h-1 rounded-full bg-slate-950" />
                </div>

                {/* Keyframe Number Tag */}
                <span
                  className={`text-[8px] font-mono font-bold mt-1 transition-colors ${
                    isBeingDragged
                      ? 'text-amber-300 font-black'
                      : isMarkerActive
                      ? 'text-emerald-300 font-extrabold'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  #{marker.index + 1}
                </span>
              </div>
            );
          })}

          {/* PLAYHEAD NEEDLE */}
          <div
            className="absolute top-0 bottom-0 z-30 pointer-events-none flex flex-col items-center -translate-x-1/2"
            style={{ left: `${playheadPercent}%` }}
          >
            {/* Top Playhead Needle Head */}
            <div className="w-3 h-3 bg-cyan-400 transform rotate-45 -mt-1 shadow-[0_0_8px_rgba(6,182,212,0.8)] border border-white" />
            {/* Vertical Line */}
            <div className="w-0.5 flex-1 bg-cyan-400 shadow-[0_0_6px_rgba(6,182,212,0.6)]" />
          </div>
        </div>

        {/* Bottom time labels & drag hint */}
        <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 px-1">
          <span>0.00s</span>
          <span className="text-slate-400 flex items-center gap-1 font-sans">
            <MoveHorizontal className="w-2.5 h-2.5 text-amber-400 inline" />
            <span>Hold & drag diamond to reposition keyframe</span>
          </span>
          <span>{(totalDurationMs / 1000).toFixed(2)}s</span>
        </div>
      </div>

      {/* DELETE KEYFRAME CONFIRMATION MODAL */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-4 sm:p-5 max-w-sm w-full flex flex-col gap-4 animate-scaleUp">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Delete Keyframe?</h3>
                  <p className="text-xs text-slate-400">
                    Keyframe #{targetDeleteIndex + 1} ({formatTimecode(targetMarker?.timeMs || 0, fps)})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs text-slate-300 flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Are you sure you want to delete this keyframe pose? Remaining keyframes will smoothly interpolate.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-all active:scale-95"
              >
                Cancel
              </button>
              <button
                type="button"
                id="btn-confirm-delete-keyframe"
                onClick={handleConfirmDelete}
                className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-950 transition-all active:scale-95 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Keyframe</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

