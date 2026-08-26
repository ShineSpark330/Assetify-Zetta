import { CharacterState, PartSelection, PartTransform, AnimationKeyframe } from '../types';

export type TweenEasing = 'linear' | 'ease_in_out' | 'smooth' | 'elastic' | 'bounce';

/**
 * Apply easing curve to progress t (0.0 to 1.0)
 */
export function applyEasing(t: number, easing: TweenEasing = 'ease_in_out'): number {
  const clamped = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'linear':
      return clamped;

    case 'ease_in_out':
      // Smooth Quadratic Ease In-Out
      return clamped < 0.5
        ? 2 * clamped * clamped
        : 1 - Math.pow(-2 * clamped + 2, 2) / 2;

    case 'smooth':
      // Cosine / Sine Ease In-Out
      return -(Math.cos(Math.PI * clamped) - 1) / 2;

    case 'elastic': {
      if (clamped === 0) return 0;
      if (clamped === 1) return 1;
      const c4 = (2 * Math.PI) / 3;
      return Math.pow(2, -10 * clamped) * Math.sin((clamped * 10 - 0.75) * c4) + 1;
    }

    case 'bounce': {
      let n1 = 7.5625;
      let d1 = 2.75;
      let x = clamped;
      if (x < 1 / d1) {
        return n1 * x * x;
      } else if (x < 2 / d1) {
        x -= 1.5 / d1;
        return n1 * x * x + 0.75;
      } else if (x < 2.5 / d1) {
        x -= 2.25 / d1;
        return n1 * x * x + 0.9375;
      } else {
        x -= 2.625 / d1;
        return n1 * x * x + 0.984375;
      }
    }

    default:
      return clamped;
  }
}

/**
 * Shortest path angular interpolation in degrees
 */
export function lerpAngle(a: number, b: number, t: number): number {
  let diff = (b - a) % 360;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return a + diff * t;
}

/**
 * Standard linear interpolation
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Interpolate a PartTransform between state A and state B
 */
export function interpolateTransform(
  tA: PartTransform | undefined,
  tB: PartTransform | undefined,
  t: number
): PartTransform {
  const defaultT: PartTransform = {
    x: 0,
    y: 0,
    scale: 1,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    symmetricRotation: 0,
    spacing: 0,
    flipX: false,
    flipY: false,
    skewX: 0,
    skewY: 0,
    pivotX: 0,
    pivotY: 0,
  };

  const a = { ...defaultT, ...tA };
  const b = { ...defaultT, ...tB };

  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    scale: lerp(a.scale, b.scale, t),
    scaleX: lerp(a.scaleX ?? 1, b.scaleX ?? 1, t),
    scaleY: lerp(a.scaleY ?? 1, b.scaleY ?? 1, t),
    rotation: lerpAngle(a.rotation, b.rotation, t),
    symmetricRotation: lerpAngle(a.symmetricRotation ?? 0, b.symmetricRotation ?? 0, t),
    spacing: lerp(a.spacing ?? 0, b.spacing ?? 0, t),
    skewX: lerp(a.skewX ?? 0, b.skewX ?? 0, t),
    skewY: lerp(a.skewY ?? 0, b.skewY ?? 0, t),
    pivotX: lerp(a.pivotX ?? 0, b.pivotX ?? 0, t),
    pivotY: lerp(a.pivotY ?? 0, b.pivotY ?? 0, t),
    flipX: t < 0.5 ? a.flipX : b.flipX,
    flipY: t < 0.5 ? a.flipY : b.flipY,
  };
}

/**
 * Interpolate two CharacterStates with easing
 */
export function interpolateCharacterState(
  stateA: CharacterState,
  stateB: CharacterState,
  progress: number,
  easing: TweenEasing = 'ease_in_out'
): CharacterState {
  const easedProgress = applyEasing(progress, easing);

  const allCategoryIds = Array.from(
    new Set([
      ...Object.keys(stateA.selections || {}),
      ...Object.keys(stateB.selections || {}),
    ])
  );

  const interpolatedSelections: Record<string, PartSelection> = {};

  for (const catId of allCategoryIds) {
    const selA = stateA.selections?.[catId];
    const selB = stateB.selections?.[catId];

    if (!selA && !selB) continue;

    const baseSel = (easedProgress < 0.5 ? selA : selB) || selA || selB!;

    const transformA = selA?.transform || {
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      spacing: 0,
      flipX: false,
    };
    const transformB = selB?.transform || {
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      spacing: 0,
      flipX: false,
    };

    interpolatedSelections[catId] = {
      itemId: (easedProgress < 0.5 ? selA?.itemId : selB?.itemId) ?? baseSel.itemId,
      colorId: (easedProgress < 0.5 ? selA?.colorId : selB?.colorId) ?? baseSel.colorId,
      transform: interpolateTransform(transformA, transformB, easedProgress),
    };
  }

  return {
    selections: interpolatedSelections,
    backgroundColor: easedProgress < 0.5 ? stateA.backgroundColor : stateB.backgroundColor,
    backgroundPattern: easedProgress < 0.5 ? stateA.backgroundPattern : stateB.backgroundPattern,
  };
}

/**
 * Sample an interpolated state at any elapsed time along keyframe sequence
 */
export function sampleKeyframeSequence(
  keyframes: AnimationKeyframe[],
  elapsedMs: number,
  easing: TweenEasing = 'ease_in_out',
  loop: boolean = true
): { state: CharacterState; activeFrameIndex: number; progress: number } {
  if (!keyframes || keyframes.length === 0) {
    throw new Error('Keyframes sequence is empty');
  }

  if (keyframes.length === 1) {
    return {
      state: keyframes[0].state,
      activeFrameIndex: 0,
      progress: 0,
    };
  }

  const totalDurationMs = keyframes.reduce((acc, kf) => acc + (kf.durationMs || 150), 0);
  if (totalDurationMs <= 0) {
    return {
      state: keyframes[0].state,
      activeFrameIndex: 0,
      progress: 0,
    };
  }

  let normalizedTime = elapsedMs;
  if (loop) {
    normalizedTime = ((elapsedMs % totalDurationMs) + totalDurationMs) % totalDurationMs;
  } else {
    normalizedTime = Math.max(0, Math.min(totalDurationMs, elapsedMs));
  }

  let accumulatedTime = 0;
  for (let i = 0; i < keyframes.length; i++) {
    const kf = keyframes[i];
    const kfDuration = kf.durationMs || 150;
    const nextAccumulatedTime = accumulatedTime + kfDuration;

    if (normalizedTime >= accumulatedTime && normalizedTime <= nextAccumulatedTime) {
      const localElapsed = normalizedTime - accumulatedTime;
      const progress = kfDuration > 0 ? localElapsed / kfDuration : 0;
      
      const nextIndex = i < keyframes.length - 1 ? i + 1 : loop ? 0 : i;
      const nextKf = keyframes[nextIndex];

      const segmentEasing = kf.easing || easing;
      const interpolated = interpolateCharacterState(
        kf.state,
        nextKf.state,
        progress,
        segmentEasing
      );

      return {
        state: interpolated,
        activeFrameIndex: i,
        progress,
      };
    }

    accumulatedTime = nextAccumulatedTime;
  }

  const lastIndex = keyframes.length - 1;
  return {
    state: keyframes[lastIndex].state,
    activeFrameIndex: lastIndex,
    progress: 1,
  };
}

/**
 * Generate in-between tweened frames for high-fps export
 */
export function generateTweenedKeyframes(
  keyframes: AnimationKeyframe[],
  options: {
    inBetweensPerTransition?: number; // e.g. 4 intermediate frames per keyframe
    fps?: number;
    easing?: TweenEasing;
    loop?: boolean;
  } = {}
): AnimationKeyframe[] {
  if (!keyframes || keyframes.length <= 1) return keyframes;

  const inBetweens = options.inBetweensPerTransition ?? 4;
  const easing = options.easing ?? 'ease_in_out';
  const loop = options.loop !== false;
  const result: AnimationKeyframe[] = [];

  const transitionsCount = loop ? keyframes.length : keyframes.length - 1;

  for (let i = 0; i < transitionsCount; i++) {
    const currentKf = keyframes[i];
    const nextKf = keyframes[(i + 1) % keyframes.length];
    const totalSteps = inBetweens + 1;
    const stepDuration = Math.max(16, Math.round((currentKf.durationMs || 150) / totalSteps));

    for (let step = 0; step < totalSteps; step++) {
      const progress = step / totalSteps;
      const segmentEasing = currentKf.easing || easing;
      const state = interpolateCharacterState(currentKf.state, nextKf.state, progress, segmentEasing);

      result.push({
        id: `tween-${i}-${step}-${Date.now()}`,
        name: `Frame ${result.length + 1}`,
        durationMs: stepDuration,
        state,
      });
    }
  }

  if (!loop && keyframes.length > 0) {
    const lastKf = keyframes[keyframes.length - 1];
    result.push({
      id: `tween-last-${Date.now()}`,
      name: `Frame ${result.length + 1}`,
      durationMs: lastKf.durationMs || 150,
      state: lastKf.state,
    });
  }

  return result;
}

export interface KeyframeTimeMarker {
  index: number;
  timeMs: number;
  durationMs: number;
  keyframe: AnimationKeyframe;
}

/**
 * Compute keyframe timestamps and positions
 */
export function getKeyframeMarkers(keyframes: AnimationKeyframe[]): KeyframeTimeMarker[] {
  let accumulated = 0;
  return keyframes.map((kf, index) => {
    const marker: KeyframeTimeMarker = {
      index,
      timeMs: accumulated,
      durationMs: kf.durationMs || 150,
      keyframe: kf,
    };
    accumulated += kf.durationMs || 150;
    return marker;
  });
}

/**
 * Format milliseconds into standard video editor timecode 00:00:FF
 */
export function formatTimecode(timeMs: number, fps: number = 30): string {
  const totalFrames = Math.floor((Math.max(0, timeMs) / 1000) * fps);
  const frames = totalFrames % fps;
  const totalSeconds = Math.floor(Math.max(0, timeMs) / 1000);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  const ff = String(frames).padStart(2, '0');

  return `${mm}:${ss}:${ff}`;
}

/**
 * Find if there is a keyframe within tolerance of timeMs
 */
export function findKeyframeIndexNearTime(
  keyframes: AnimationKeyframe[],
  timeMs: number,
  toleranceMs: number = 35
): number {
  const markers = getKeyframeMarkers(keyframes);
  for (const m of markers) {
    if (Math.abs(m.timeMs - timeMs) <= toleranceMs) {
      return m.index;
    }
  }
  return -1;
}

/**
 * Insert or update keyframe at playhead time
 */
export function insertOrUpdateKeyframeAtTime(
  keyframes: AnimationKeyframe[],
  timeMs: number,
  newState: CharacterState
): { updatedKeyframes: AnimationKeyframe[]; activeIndex: number } {
  if (!keyframes || keyframes.length === 0) {
    return {
      updatedKeyframes: [
        {
          id: `kf-${Date.now()}`,
          name: 'Keyframe 1',
          durationMs: 300,
          state: newState,
        },
      ],
      activeIndex: 0,
    };
  }

  const existingIdx = findKeyframeIndexNearTime(keyframes, timeMs, 40);
  if (existingIdx !== -1) {
    const copy = [...keyframes];
    copy[existingIdx] = {
      ...copy[existingIdx],
      state: JSON.parse(JSON.stringify(newState)),
    };
    return { updatedKeyframes: copy, activeIndex: existingIdx };
  }

  const markers = getKeyframeMarkers(keyframes);
  let insertAfterIndex = -1;

  for (let i = 0; i < markers.length; i++) {
    if (markers[i].timeMs < timeMs) {
      insertAfterIndex = i;
    } else {
      break;
    }
  }

  if (insertAfterIndex === -1) {
    const firstDuration = keyframes[0].durationMs || 150;
    const newKf: AnimationKeyframe = {
      id: `kf-${Date.now()}`,
      name: `Keyframe 1`,
      durationMs: Math.max(50, Math.round(timeMs || 150)),
      state: JSON.parse(JSON.stringify(newState)),
    };
    const remainingFirstDur = Math.max(50, firstDuration - newKf.durationMs);
    const copy = [{ ...keyframes[0], durationMs: remainingFirstDur }];
    copy.unshift(newKf);
    return { updatedKeyframes: copy, activeIndex: 0 };
  }

  const prevMarker = markers[insertAfterIndex];
  const timeOffset = timeMs - prevMarker.timeMs;
  const originalDuration = prevMarker.durationMs;

  const durationA = Math.max(30, Math.round(timeOffset));
  const durationB = Math.max(30, originalDuration - durationA);

  const copy = [...keyframes];
  copy[insertAfterIndex] = {
    ...copy[insertAfterIndex],
    durationMs: durationA,
  };

  const newKeyframe: AnimationKeyframe = {
    id: `kf-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    name: `Keyframe ${insertAfterIndex + 2}`,
    durationMs: durationB,
    state: JSON.parse(JSON.stringify(newState)),
  };

  copy.splice(insertAfterIndex + 1, 0, newKeyframe);

  return {
    updatedKeyframes: copy,
    activeIndex: insertAfterIndex + 1,
  };
}

/**
 * Move a keyframe marker to a new timestamp on the timeline, recalculating segment durations
 */
export function moveKeyframeToTime(
  keyframes: AnimationKeyframe[],
  targetMarkerIndex: number,
  newTimeMs: number
): { updatedKeyframes: AnimationKeyframe[]; activeIndex: number; newTimeMs: number } {
  if (!keyframes || keyframes.length <= 1 || targetMarkerIndex < 0 || targetMarkerIndex >= keyframes.length) {
    return {
      updatedKeyframes: keyframes,
      activeIndex: Math.max(0, Math.min(keyframes.length - 1, targetMarkerIndex)),
      newTimeMs: 0,
    };
  }

  const markers = getKeyframeMarkers(keyframes);
  const totalDurationMs = markers.reduce((acc, m) => acc + m.durationMs, 0);
  const targetId = keyframes[targetMarkerIndex].id;

  // Clamp target time within timeline boundaries with safety padding
  const clampedTime = Math.max(0, Math.min(totalDurationMs, newTimeMs));

  // Map each keyframe to its desired timestamp
  const pairs = keyframes.map((kf, idx) => ({
    kf: { ...kf },
    time: idx === targetMarkerIndex ? clampedTime : markers[idx].timeMs,
    originalIndex: idx,
    isTarget: idx === targetMarkerIndex,
  }));

  // Sort pairs by timestamp to allow dragging anywhere along the timeline
  pairs.sort((a, b) => {
    if (Math.abs(a.time - b.time) < 1) {
      return a.originalIndex - b.originalIndex;
    }
    return a.time - b.time;
  });

  // Ensure minimum duration (at least 30ms) between adjacent keyframes
  for (let i = 0; i < pairs.length - 1; i++) {
    if (pairs[i + 1].time <= pairs[i].time + 25) {
      pairs[i + 1].time = pairs[i].time + 30;
    }
  }

  // Recompute segment durations
  for (let i = 0; i < pairs.length - 1; i++) {
    const diff = Math.max(30, Math.round(pairs[i + 1].time - pairs[i].time));
    pairs[i].kf.durationMs = diff;
  }

  // Last keyframe duration takes remainder of total duration or minimum duration
  const lastIndex = pairs.length - 1;
  const usedDuration = pairs.slice(0, lastIndex).reduce((acc, p) => acc + (p.kf.durationMs || 150), 0);
  const remaining = Math.max(50, Math.round(totalDurationMs - usedDuration));
  pairs[lastIndex].kf.durationMs = remaining;

  const updatedKeyframes = pairs.map((p) => p.kf);
  const newActiveIndex = updatedKeyframes.findIndex((k) => k.id === targetId);

  return {
    updatedKeyframes,
    activeIndex: newActiveIndex !== -1 ? newActiveIndex : targetMarkerIndex,
    newTimeMs: clampedTime,
  };
}

/**
 * Remove keyframe at index and merge duration with neighbor
 */
export function removeKeyframeAtIndex(
  keyframes: AnimationKeyframe[],
  index: number
): { updatedKeyframes: AnimationKeyframe[]; activeIndex: number } {
  if (keyframes.length <= 1) {
    return { updatedKeyframes: keyframes, activeIndex: 0 };
  }

  const copy = [...keyframes];
  const removed = copy.splice(index, 1)[0];
  const targetMergeIdx = Math.min(copy.length - 1, Math.max(0, index - 1));
  copy[targetMergeIdx] = {
    ...copy[targetMergeIdx],
    durationMs: (copy[targetMergeIdx].durationMs || 150) + (removed.durationMs || 150),
  };

  return {
    updatedKeyframes: copy,
    activeIndex: Math.min(index, copy.length - 1),
  };
}

