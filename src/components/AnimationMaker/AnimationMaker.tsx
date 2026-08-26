import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Plus,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Download,
  Film,
  Sparkles,
  Layers,
  Clock,
  Sliders,
  Upload,
  Grid,
  FileArchive,
  Eye,
  Camera,
  RefreshCw,
  Zap,
  ZoomIn,
  Move,
  SlidersHorizontal,
} from 'lucide-react';
import { PicrewMakerPreset, CharacterState, AnimationKeyframe, PartSelection, PartTransform, AnimationMode, TweenEasing, PreviewQuality } from '../../types';
import {
  renderAvatarSvg,
  exportAnimationToWebp,
  exportAnimationToGif,
  exportAnimationToMp4,
  exportAnimationToSpriteSheet,
  exportAnimationFramesZip,
  getCategoryPalette,
} from '../../utils/imageUtils';
import {
  sampleKeyframeSequence,
  generateTweenedKeyframes,
  getKeyframeMarkers,
  formatTimecode,
  findKeyframeIndexNearTime,
  insertOrUpdateKeyframeAtTime,
  removeKeyframeAtIndex,
  moveKeyframeToTime,
} from '../../utils/tweenUtils';
import { MOTION_PRESETS, MotionPresetDefinition } from './motionPresets';
import { ColorSwatches } from '../ColorSwatches';
import { TransformControls } from '../TransformControls';
import { MultiTransformControls, MultiTransformDelta } from '../MultiTransformControls';
import { ItemGrid } from '../ItemGrid';
import { CategoryNav } from '../CategoryNav';
import { VerticalSlider } from '../CanvasPreview';
import { KeyframeTimelineRuler } from './KeyframeTimelineRuler';
import { KeyframeMoveTransform } from './KeyframeMoveTransform';
import { RotaryDial } from './RotaryDial';

export const QUALITY_CONFIG: Record<
  PreviewQuality,
  { label: string; shortLabel: string; desc: string; icon: string; badgeClass: string }
> = {
  ultra_low: {
    label: '5%',
    shortLabel: '5%',
    desc: '5% Resolution',
    icon: '🥔',
    badgeClass: 'bg-red-500/20 text-red-300 border-red-500/30',
  },
  lowest: {
    label: '10%',
    shortLabel: '10%',
    desc: '10% Resolution',
    icon: '⚡',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  },
  low: {
    label: '25%',
    shortLabel: '25%',
    desc: '25% Resolution',
    icon: '🔋',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  },
  medium: {
    label: '50%',
    shortLabel: '50%',
    desc: '50% Resolution',
    icon: '⚖️',
    badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  },
  high: {
    label: '100%',
    shortLabel: '100%',
    desc: '100% Resolution',
    icon: '✨',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  },
};

interface AnimationMakerProps {
  preset: PicrewMakerPreset;
  currentAvatarState: CharacterState;
  onApplyAvatarStateToPlay?: (state: CharacterState) => void;
  onOpenFinishModal?: (params?: {
    state?: CharacterState;
    keyframes?: AnimationKeyframe[];
    animationMode?: AnimationMode;
    fps?: number;
    loop?: boolean;
    tweenEasing?: TweenEasing;
    tweenInBetweens?: number;
  }) => void;
  showCheckeredBg?: boolean;
  hideControls?: boolean;
  isPanMode?: boolean;
  setIsPanMode?: (val: boolean) => void;
  previewRotation?: number;
  setPreviewRotation?: (val: number) => void;
  zoomLevel?: number;
  setZoomLevel?: (val: number) => void;
  panOffset?: { x: number; y: number };
  setPanOffset?: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  xrayMode?: boolean;
  highlightActiveLayer?: boolean;
  previewQuality?: PreviewQuality;
  setPreviewQuality?: (q: PreviewQuality) => void;
}

export const AnimationMaker: React.FC<AnimationMakerProps> = ({
  preset,
  currentAvatarState,
  onApplyAvatarStateToPlay,
  onOpenFinishModal,
  showCheckeredBg = true,
  hideControls = false,
  isPanMode = false,
  setIsPanMode,
  previewRotation = 0,
  setPreviewRotation,
  zoomLevel: externalZoomLevel,
  setZoomLevel: externalSetZoomLevel,
  panOffset: externalPanOffset,
  setPanOffset: externalSetPanOffset,
  xrayMode = false,
  highlightActiveLayer = false,
  previewQuality: externalPreviewQuality,
  setPreviewQuality: externalSetPreviewQuality,
}) => {
  const [internalPreviewQuality, setInternalPreviewQuality] = useState<PreviewQuality>(() => {
    return (localStorage.getItem('picrew_preview_quality') as PreviewQuality) || 'high';
  });

  const previewQuality = externalPreviewQuality ?? internalPreviewQuality;
  const setPreviewQuality = (val: PreviewQuality) => {
    if (externalSetPreviewQuality) {
      externalSetPreviewQuality(val);
    } else {
      setInternalPreviewQuality(val);
    }
    localStorage.setItem('picrew_preview_quality', val);
  };

  // Timeline of keyframes
  const [keyframes, setKeyframes] = useState<AnimationKeyframe[]>(() => {
    // Initial 3-frame subtle breathing loop
    const initialBase: CharacterState = JSON.parse(JSON.stringify(currentAvatarState));
    const kf1: AnimationKeyframe = {
      id: `kf-${Date.now()}-1`,
      name: 'Frame 1 (Rest)',
      durationMs: 250,
      state: initialBase,
    };

    const state2: CharacterState = JSON.parse(JSON.stringify(initialBase));
    Object.keys(state2.selections).forEach((k) => {
      if (k !== 'background') {
        state2.selections[k].transform.y -= 3;
        state2.selections[k].transform.scaleY = (state2.selections[k].transform.scaleY || 1) * 1.03;
      }
    });

    const kf2: AnimationKeyframe = {
      id: `kf-${Date.now()}-2`,
      name: 'Frame 2 (Inhale)',
      durationMs: 300,
      state: state2,
    };

    const state3: CharacterState = JSON.parse(JSON.stringify(initialBase));
    Object.keys(state3.selections).forEach((k) => {
      if (k !== 'background') {
        state3.selections[k].transform.y -= 1;
      }
    });

    const kf3: AnimationKeyframe = {
      id: `kf-${Date.now()}-3`,
      name: 'Frame 3 (Exhale)',
      durationMs: 250,
      state: state3,
    };

    return [kf1, kf2, kf3];
  });

  const [activeFrameIndex, setActiveFrameIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [fps, setFps] = useState<number>(8);
  const [loop, setLoop] = useState<boolean>(true);
  const [onionSkinning, setOnionSkinning] = useState<boolean>(false);
  const [isPlaybackExpanded, setIsPlaybackExpanded] = useState<boolean>(true);

  // Animation Mode & Tweening States
  const [animationMode, setAnimationMode] = useState<AnimationMode>('keyframe_tween');
  const [tweenEasing, setTweenEasing] = useState<TweenEasing>('ease_in_out');
  const [tweenInBetweens, setTweenInBetweens] = useState<number>(4);
  const [tweenElapsedMs, setTweenElapsedMs] = useState<number>(0);
  const [tweenedState, setTweenedState] = useState<CharacterState | null>(null);

  // Zoom and Pan states matching CanvasPreview
  const [localZoomLevel, setLocalZoomLevel] = useState<number>(100);
  const [localPanOffset, setLocalPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const zoomLevel = externalZoomLevel !== undefined ? externalZoomLevel : localZoomLevel;
  const setZoomLevel = externalSetZoomLevel || setLocalZoomLevel;
  const panOffset = externalPanOffset !== undefined ? externalPanOffset : localPanOffset;
  const setPanOffset = externalSetPanOffset || setLocalPanOffset;

  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Local fallback for preview rotation if not controlled externally
  const [localRotation, setLocalRotation] = useState<number>(0);
  const effectiveRotation = setPreviewRotation ? previewRotation : localRotation;
  const setEffectiveRotation = setPreviewRotation || setLocalRotation;

  // Active category & Studio section
  const [activeCategoryId, setActiveCategoryId] = useState<string>(preset.categories[0]?.id || 'eyes');
  const [activeStudioSection, setActiveStudioSection] = useState<'timeline' | 'presets' | 'pose' | 'export'>('timeline');
  const [activeEditTab, setActiveEditTab] = useState<'transform' | 'multi' | 'items' | 'colors'>('transform');

  // Export states
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgressText, setExportProgressText] = useState<string>('');
  const [exportedWebpUrl, setExportedWebpUrl] = useState<string | null>(null);
  const [exportedWebpSize, setExportedWebpSize] = useState<number | null>(null);
  const [exportedMp4Url, setExportedMp4Url] = useState<string | null>(null);
  const [exportedMp4Size, setExportedMp4Size] = useState<number | null>(null);
  const [exportedGifUrl, setExportedGifUrl] = useState<string | null>(null);
  const [exportedSpriteUrl, setExportedSpriteUrl] = useState<string | null>(null);
  const [activeExportTab, setActiveExportTab] = useState<'webp' | 'mp4' | 'gif' | 'sprite'>('webp');
  const [showExportModal, setShowExportModal] = useState<boolean>(false);

  // Copied transform pose clipboard for quick keyframing
  const [copiedPose, setCopiedPose] = useState<Record<string, PartSelection> | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [presetCategoryFilter, setPresetCategoryFilter] = useState<'all' | 'expression' | 'idle' | 'action' | 'special'>('all');

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  // Safe active frame accessor
  const currentFrame = keyframes[activeFrameIndex] || keyframes[0];
  const activeCategory = preset.categories.find((c) => c.id === activeCategoryId) || preset.categories[0];
  const currentEffectiveState = (animationMode === 'keyframe_tween' && (isPlaying || tweenedState))
    ? (tweenedState || currentFrame?.state)
    : currentFrame?.state;

  const activeSelection: PartSelection = currentEffectiveState?.selections?.[activeCategoryId] || {
    itemId: null,
    colorId: 'c1',
    transform: { x: 0, y: 0, scale: 1, rotation: 0, spacing: 0, flipX: false },
  };

  // Seek playhead time in milliseconds
  const handleSeekTime = (timeMs: number) => {
    const clampedTime = Math.max(0, Math.min(totalDurationMs, timeMs));
    setTweenElapsedMs(clampedTime);
    if (animationMode === 'keyframe_tween') {
      const sample = sampleKeyframeSequence(keyframes, clampedTime, tweenEasing, loop);
      setTweenedState(sample.state);
      setActiveFrameIndex(sample.activeFrameIndex);
    } else {
      // In by_frame mode find corresponding frame
      const markers = getKeyframeMarkers(keyframes);
      for (let i = 0; i < markers.length; i++) {
        if (clampedTime >= markers[i].timeMs && clampedTime <= markers[i].timeMs + markers[i].durationMs) {
          setActiveFrameIndex(i);
          setTweenedState(null);
          break;
        }
      }
    }
  };

  // Move keyframe to new time position along timeline (Draggable diamond marker)
  const handleMoveKeyframe = (index: number, newTimeMs: number) => {
    const res = moveKeyframeToTime(keyframes, index, newTimeMs);
    setKeyframes(res.updatedKeyframes);
    setActiveFrameIndex(res.activeIndex);
    setTweenElapsedMs(res.newTimeMs);
    const sample = sampleKeyframeSequence(res.updatedKeyframes, res.newTimeMs, tweenEasing, loop);
    setTweenedState(sample.state);
  };

  // Delete keyframe in Keyframe Tween mode with confirmation support
  const handleDeleteKeyframeKeyframeMode = (index: number) => {
    if (keyframes.length <= 1) {
      showToast('Animation must have at least 1 keyframe.');
      return;
    }
    const res = removeKeyframeAtIndex(keyframes, index);
    setKeyframes(res.updatedKeyframes);
    setActiveFrameIndex(res.activeIndex);
    setTweenedState(null);
    showToast(`Keyframe #${index + 1} removed`);
  };

  // Add or Remove Keyframe at Current Playhead Time (Diamond Action)
  const handleToggleKeyframeAtCurrentTime = () => {
    const existingIdx = findKeyframeIndexNearTime(keyframes, tweenElapsedMs, 35);
    if (existingIdx !== -1) {
      if (keyframes.length <= 1) {
        showToast('Animation must have at least 1 keyframe.');
        return;
      }
      const res = removeKeyframeAtIndex(keyframes, existingIdx);
      setKeyframes(res.updatedKeyframes);
      setActiveFrameIndex(res.activeIndex);
      setTweenedState(null);
      showToast(`Keyframe #${existingIdx + 1} deleted`);
    } else {
      const curState = tweenedState || currentFrame.state;
      const res = insertOrUpdateKeyframeAtTime(keyframes, tweenElapsedMs, curState);
      setKeyframes(res.updatedKeyframes);
      setActiveFrameIndex(res.activeIndex);
      showToast(`Keyframe added at ${formatTimecode(tweenElapsedMs, fps)}!`);
    }
  };

  // Jump to previous keyframe
  const handleJumpPrevKeyframe = () => {
    const markers = getKeyframeMarkers(keyframes);
    if (markers.length <= 1) return;
    let target = markers[markers.length - 1];
    for (let i = markers.length - 1; i >= 0; i--) {
      if (markers[i].timeMs < tweenElapsedMs - 25) {
        target = markers[i];
        break;
      }
    }
    handleSeekTime(target.timeMs);
  };

  // Jump to next keyframe
  const handleJumpNextKeyframe = () => {
    const markers = getKeyframeMarkers(keyframes);
    if (markers.length <= 1) return;
    let target = markers[0];
    for (let i = 0; i < markers.length; i++) {
      if (markers[i].timeMs > tweenElapsedMs + 25) {
        target = markers[i];
        break;
      }
    }
    handleSeekTime(target.timeMs);
  };

  const handleJumpToStart = () => {
    handleSeekTime(0);
  };

  const handleJumpToEnd = () => {
    handleSeekTime(totalDurationMs);
  };

  // Free Pan / Drag Handlers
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
    } catch {}
  };

  // Animation Playback Engine (supports both discrete By Frame and smooth Keyframe Tweening)
  const playbackTimerRef = useRef<NodeJS.Timeout | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  // Total animation duration calculation
  const totalDurationMs = useMemo(() => {
    return keyframes.reduce((acc, kf) => acc + (kf.durationMs || 150), 0);
  }, [keyframes]);

  useEffect(() => {
    if (!isPlaying || keyframes.length <= 1) {
      if (playbackTimerRef.current) clearTimeout(playbackTimerRef.current);
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      lastTimeRef.current = null;
      setTweenedState(null);
      return;
    }

    if (animationMode === 'by_frame') {
      const currentKf = keyframes[activeFrameIndex];
      const duration = currentKf?.durationMs || Math.round(1000 / fps);

      playbackTimerRef.current = setTimeout(() => {
        setActiveFrameIndex((prevIndex) => {
          if (prevIndex >= keyframes.length - 1) {
            if (loop) return 0;
            setIsPlaying(false);
            return prevIndex;
          }
          return prevIndex + 1;
        });
      }, duration);

      return () => {
        if (playbackTimerRef.current) clearTimeout(playbackTimerRef.current);
      };
    } else {
      // Keyframe Tweening Mode: Ultra-smooth 60 FPS continuous requestAnimationFrame
      lastTimeRef.current = performance.now();

      const stepTween = (currentTime: number) => {
        if (!lastTimeRef.current) lastTimeRef.current = currentTime;
        const delta = currentTime - lastTimeRef.current;
        lastTimeRef.current = currentTime;

        setTweenElapsedMs((prevElapsed) => {
          let nextElapsed = prevElapsed + delta;
          if (nextElapsed >= totalDurationMs) {
            if (loop) {
              nextElapsed = nextElapsed % (totalDurationMs || 1);
            } else {
              setIsPlaying(false);
              setTweenedState(null);
              return totalDurationMs;
            }
          }

          const sample = sampleKeyframeSequence(keyframes, nextElapsed, tweenEasing, loop);
          setTweenedState(sample.state);
          setActiveFrameIndex(sample.activeFrameIndex);
          return nextElapsed;
        });

        animFrameIdRef.current = requestAnimationFrame(stepTween);
      };

      animFrameIdRef.current = requestAnimationFrame(stepTween);

      return () => {
        if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      };
    }
  }, [isPlaying, activeFrameIndex, keyframes, fps, loop, animationMode, tweenEasing, totalDurationMs]);

  // Effective character state for display (uses tweened state when playing in keyframe mode)
  const effectiveDisplayState = useMemo(() => {
    if (animationMode === 'keyframe_tween' && (isPlaying || tweenedState)) {
      return tweenedState || currentFrame?.state;
    }
    return currentFrame?.state;
  }, [animationMode, isPlaying, tweenedState, currentFrame]);

  // SVG Renderings matching CanvasPreview options
  const currentFrameSvg = useMemo(() => {
    if (!effectiveDisplayState) return '';
    return renderAvatarSvg(preset, effectiveDisplayState, {
      activeCategoryId: activeCategory?.id,
      highlightActiveLayer,
      xrayMode,
      transparentBg: false,
      quality: previewQuality,
    });
  }, [preset, effectiveDisplayState, activeCategory, highlightActiveLayer, xrayMode, previewQuality]);

  // Onion skin SVG (previous frame)
  const onionSkinSvg = useMemo(() => {
    if (!onionSkinning || keyframes.length <= 1 || isPlaying) return null;
    const prevIndex = (activeFrameIndex - 1 + keyframes.length) % keyframes.length;
    const prevFrame = keyframes[prevIndex];
    if (!prevFrame?.state) return null;

    return renderAvatarSvg(preset, prevFrame.state, {
      transparentBg: true,
      quality: previewQuality,
    });
  }, [onionSkinning, keyframes, activeFrameIndex, isPlaying, preset, previewQuality]);

  // Frame Mutators
  const updateActiveFrameState = (updater: (prevState: CharacterState) => CharacterState) => {
    setKeyframes((prev) => {
      const copy = [...prev];
      const target = copy[activeFrameIndex];
      if (target) {
        copy[activeFrameIndex] = {
          ...target,
          state: updater(JSON.parse(JSON.stringify(target.state))),
        };
      }
      return copy;
    });
  };

  const handleUpdateDuration = (index: number, newDuration: number) => {
    setKeyframes((prev) => {
      const copy = [...prev];
      if (copy[index]) {
        copy[index] = { ...copy[index], durationMs: Math.max(20, newDuration) };
      }
      return copy;
    });
  };

  const handleUpdateFrameEasing = (index: number, newEasing: TweenEasing) => {
    setKeyframes((prev) => {
      const copy = [...prev];
      if (copy[index]) {
        copy[index] = { ...copy[index], easing: newEasing };
      }
      return copy;
    });
    setTweenEasing(newEasing);
  };

  const handleAddFrame = () => {
    const newFrame: AnimationKeyframe = {
      id: `kf-${Date.now()}`,
      name: `Frame ${keyframes.length + 1}`,
      durationMs: Math.round(1000 / fps),
      state: JSON.parse(JSON.stringify(currentFrame.state)),
    };
    setKeyframes([...keyframes, newFrame]);
    setActiveFrameIndex(keyframes.length);
    showToast(`Added Frame ${keyframes.length + 1}`);
  };

  const handleDuplicateFrame = () => {
    const duplicated: AnimationKeyframe = {
      id: `kf-${Date.now()}`,
      name: `${currentFrame.name} (Copy)`,
      durationMs: currentFrame.durationMs,
      state: JSON.parse(JSON.stringify(currentFrame.state)),
    };
    const newKeyframes = [...keyframes];
    newKeyframes.splice(activeFrameIndex + 1, 0, duplicated);
    setKeyframes(newKeyframes);
    setActiveFrameIndex(activeFrameIndex + 1);
    showToast('Frame duplicated');
  };

  const handleCaptureFromAvatar = () => {
    const captured: AnimationKeyframe = {
      id: `kf-${Date.now()}`,
      name: `Pose ${keyframes.length + 1}`,
      durationMs: Math.round(1000 / fps),
      state: JSON.parse(JSON.stringify(currentAvatarState)),
    };
    setKeyframes([...keyframes, captured]);
    setActiveFrameIndex(keyframes.length);
    showToast('Captured avatar pose into animation timeline!');
  };

  const handleDeleteFrame = (index: number) => {
    if (keyframes.length <= 1) {
      showToast('Animation must contain at least 1 keyframe.');
      return;
    }
    const newKeyframes = keyframes.filter((_, idx) => idx !== index);
    setKeyframes(newKeyframes);
    if (activeFrameIndex >= newKeyframes.length) {
      setActiveFrameIndex(newKeyframes.length - 1);
    }
    showToast('Frame removed');
  };

  const handleMoveFrame = (index: number, direction: 'left' | 'right') => {
    const targetIdx = direction === 'left' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= keyframes.length) return;
    const copy = [...keyframes];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;
    setKeyframes(copy);
    setActiveFrameIndex(targetIdx);
  };

  // Pose Clipboard
  const handleCopyPose = () => {
    setCopiedPose(JSON.parse(JSON.stringify(currentFrame.state.selections)));
    showToast('Pose copied to clipboard');
  };

  const handlePastePose = () => {
    if (!copiedPose) {
      showToast('No pose in clipboard yet.');
      return;
    }
    updateActiveFrameState((state) => {
      state.selections = JSON.parse(JSON.stringify(copiedPose));
      return state;
    });
    showToast('Pose applied to current frame!');
  };

  // Apply Motion Preset
  const handleApplyPreset = (presetDef: MotionPresetDefinition, mode: 'replace' | 'append') => {
    // When replacing, always use the clean base avatar state (currentAvatarState)
    // so presets don't inherit residual rotated/squashed transformations from previous frames!
    const baseSource = mode === 'replace'
      ? (currentAvatarState || keyframes[0]?.state || currentFrame.state)
      : (currentFrame?.state || currentAvatarState);

    const generated = presetDef.generate(baseSource, preset);
    if (mode === 'replace') {
      setKeyframes(generated);
      setActiveFrameIndex(0);
      setFps(presetDef.fps);
      setTweenElapsedMs(0);
      setIsPlaying(true);
      showToast(`Applied "${presetDef.name}" preset!`);
    } else {
      setKeyframes([...keyframes, ...generated]);
      showToast(`Appended "${presetDef.name}" (${generated.length} frames)!`);
    }
  };

  // Transform changes on active frame (with auto-keyframing in Keyframe Tween mode)
  const handleChangeTransform = (newTf: PartTransform) => {
    if (animationMode === 'keyframe_tween') {
      const curState = tweenedState || currentFrame.state;
      const updatedState = JSON.parse(JSON.stringify(curState)) as CharacterState;
      if (!updatedState.selections) updatedState.selections = {};
      if (!updatedState.selections[activeCategoryId]) {
        updatedState.selections[activeCategoryId] = {
          itemId: null,
          colorId: 'c1',
          transform: newTf,
        };
      } else {
        updatedState.selections[activeCategoryId].transform = newTf;
      }

      const { updatedKeyframes, activeIndex } = insertOrUpdateKeyframeAtTime(
        keyframes,
        tweenElapsedMs,
        updatedState
      );
      setKeyframes(updatedKeyframes);
      setActiveFrameIndex(activeIndex);
      setTweenedState(updatedState);
    } else {
      updateActiveFrameState((state) => {
        if (!state.selections[activeCategoryId]) {
          state.selections[activeCategoryId] = {
            itemId: null,
            colorId: 'c1',
            transform: newTf,
          };
        } else {
          state.selections[activeCategoryId].transform = newTf;
        }
        return state;
      });
    }
  };

  // Batch Multi-Layer Transform Handlers
  const handleBatchShiftTransform = (categoryIds: string[], delta: MultiTransformDelta) => {
    if (!categoryIds.length) return;
    updateActiveFrameState((prev) => {
      const selections = { ...(prev?.selections || {}) };
      for (const catId of categoryIds) {
        const current = selections[catId] || {
          itemId: null,
          colorId: '',
          transform: { x: 0, y: 0, scale: 1, rotation: 0, spacing: 0, flipX: false },
        };
        const curT = current.transform || { x: 0, y: 0, scale: 1, rotation: 0, spacing: 0, flipX: false };

        let nextX = curT.x;
        let nextY = curT.y;
        if (delta.resetPosition) {
          nextX = 0;
          nextY = 0;
        } else {
          if (delta.dx !== undefined) nextX += delta.dx;
          if (delta.dy !== undefined) nextY += delta.dy;
        }

        let nextScale = curT.scale;
        if (delta.resetScale) {
          nextScale = 1;
        } else if (delta.dScale !== undefined) {
          nextScale = Math.max(0.05, Math.min(5.0, Number((curT.scale + delta.dScale).toFixed(3))));
        }

        let nextScaleX = curT.scaleX ?? 1;
        if (delta.resetScale) {
          nextScaleX = 1;
        } else if (delta.dScaleX !== undefined) {
          nextScaleX = Math.max(0.05, Math.min(5.0, Number((nextScaleX + delta.dScaleX).toFixed(3))));
        }

        let nextScaleY = curT.scaleY ?? 1;
        if (delta.resetScale) {
          nextScaleY = 1;
        } else if (delta.dScaleY !== undefined) {
          nextScaleY = Math.max(0.05, Math.min(5.0, Number((nextScaleY + delta.dScaleY).toFixed(3))));
        }

        let nextRot = curT.rotation;
        if (delta.resetRotation) {
          nextRot = 0;
        } else if (delta.dRotation !== undefined) {
          nextRot = (curT.rotation + delta.dRotation) % 360;
          if (nextRot < 0) nextRot += 360;
        }

        let nextSymRot = curT.symmetricRotation ?? 0;
        if (delta.resetRotation || delta.resetSymmetricRotation) {
          nextSymRot = 0;
        } else if (delta.dSymmetricRotation !== undefined) {
          nextSymRot = (nextSymRot + delta.dSymmetricRotation) % 360;
          if (nextSymRot < -180) nextSymRot += 360;
          if (nextSymRot > 180) nextSymRot -= 360;
        }

        let nextSpacing = curT.spacing;
        if (delta.resetSpacing) {
          nextSpacing = 0;
        } else if (delta.dSpacing !== undefined) {
          nextSpacing = curT.spacing + delta.dSpacing;
        }

        let nextFlipX = curT.flipX;
        if (delta.toggleFlipX) {
          nextFlipX = !curT.flipX;
        }

        let nextFlipY = curT.flipY;
        if (delta.toggleFlipY) {
          nextFlipY = !curT.flipY;
        }

        selections[catId] = {
          ...current,
          transform: {
            ...curT,
            x: nextX,
            y: nextY,
            scale: nextScale,
            scaleX: nextScaleX,
            scaleY: nextScaleY,
            rotation: nextRot,
            symmetricRotation: nextSymRot,
            spacing: nextSpacing,
            flipX: nextFlipX,
            flipY: nextFlipY,
          },
        };
      }

      return {
        ...prev,
        selections,
      };
    });
  };

  const handleBatchResetTransform = (categoryIds: string[]) => {
    if (!categoryIds.length) return;
    updateActiveFrameState((prev) => {
      const selections = { ...(prev?.selections || {}) };
      for (const catId of categoryIds) {
        const current = selections[catId] || {
          itemId: null,
          colorId: '',
          transform: { x: 0, y: 0, scale: 1, rotation: 0, spacing: 0, flipX: false },
        };
        selections[catId] = {
          ...current,
          transform: {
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
          },
        };
      }
      return {
        ...prev,
        selections,
      };
    });
  };

  // Item & Color changes on active frame
  const handleSelectItem = (itemId: string | null) => {
    updateActiveFrameState((state) => {
      if (!state.selections[activeCategoryId]) {
        state.selections[activeCategoryId] = {
          itemId,
          colorId: 'c1',
          transform: { x: 0, y: 0, scale: 1, rotation: 0, spacing: 0, flipX: false },
        };
      } else {
        state.selections[activeCategoryId].itemId = itemId;
      }
      return state;
    });
  };

  const handleSelectColor = (colorId: string) => {
    updateActiveFrameState((state) => {
      if (state.selections[activeCategoryId]) {
        state.selections[activeCategoryId].colorId = colorId;
      }
      return state;
    });
  };

  // Exporters
  const handleExportWebp = async () => {
    setIsExporting(true);
    setExportProgressText(
      animationMode === 'keyframe_tween'
        ? `Generating smooth tweened frames (${tweenInBetweens}x in-betweens) & encoding WebP...`
        : 'Rendering frames & encoding Animated WebP...'
    );
    try {
      const framesToExport =
        animationMode === 'keyframe_tween'
          ? generateTweenedKeyframes(keyframes, {
              inBetweensPerTransition: tweenInBetweens,
              easing: tweenEasing,
              loop,
            })
          : keyframes;

      const res = await exportAnimationToWebp(preset, framesToExport, {
        width: 600,
        height: 600,
        quality: 0.95,
        transparentBg: false,
        loop: true,
      });
      setExportedWebpUrl(res.url);
      setExportedWebpSize(res.size);
      setActiveExportTab('webp');
      setShowExportModal(true);
      showToast('Animated WebP rendered successfully!');
    } catch (err: any) {
      console.error(err);
      showToast(`Failed to export WebP: ${err.message}`);
    } finally {
      setIsExporting(false);
      setExportProgressText('');
    }
  };

  const handleExportMp4 = async () => {
    setIsExporting(true);
    setExportProgressText('Rendering high-frame-rate MP4 video animation...');
    try {
      const res = await exportAnimationToMp4(preset, keyframes, {
        width: 600,
        height: 600,
        fps: 30,
        loopCount: 3,
        animationMode,
        tweenEasing,
      });
      setExportedMp4Url(res.url);
      setExportedMp4Size(res.size);
      setActiveExportTab('mp4');
      setShowExportModal(true);
      showToast('MP4 video rendered successfully!');
    } catch (err: any) {
      console.error(err);
      showToast(`Failed to export MP4: ${err.message}`);
    } finally {
      setIsExporting(false);
      setExportProgressText('');
    }
  };

  const handleExportGif = async () => {
    setIsExporting(true);
    setExportProgressText(
      animationMode === 'keyframe_tween'
        ? `Generating smooth tweened frames (${tweenInBetweens}x in-betweens) & encoding GIF...`
        : 'Rendering frames & encoding GIF...'
    );
    try {
      const framesToExport =
        animationMode === 'keyframe_tween'
          ? generateTweenedKeyframes(keyframes, {
              inBetweensPerTransition: tweenInBetweens,
              easing: tweenEasing,
              loop,
            })
          : keyframes;

      const res = await exportAnimationToGif(preset, framesToExport, {
        width: 400,
        height: 400,
        loop: true,
      });
      setExportedGifUrl(res.url);
      setActiveExportTab('gif');
      setShowExportModal(true);
      showToast('GIF rendered successfully!');
    } catch (err: any) {
      console.error(err);
      showToast(`Failed to export GIF: ${err.message}`);
    } finally {
      setIsExporting(false);
      setExportProgressText('');
    }
  };

  const handleExportSpriteSheet = async () => {
    setIsExporting(true);
    setExportProgressText(
      animationMode === 'keyframe_tween'
        ? `Generating smooth tweened frames (${tweenInBetweens}x in-betweens) & sprite sheet...`
        : 'Generating horizontal sprite sheet PNG...'
    );
    try {
      const framesToExport =
        animationMode === 'keyframe_tween'
          ? generateTweenedKeyframes(keyframes, {
              inBetweensPerTransition: tweenInBetweens,
              easing: tweenEasing,
              loop,
            })
          : keyframes;

      const res = await exportAnimationToSpriteSheet(preset, framesToExport, {
        frameWidth: 256,
        frameHeight: 256,
      });
      setExportedSpriteUrl(res.url);
      setShowExportModal(true);
      showToast('Sprite sheet generated!');
    } catch (err: any) {
      console.error(err);
      showToast(`Failed to generate sprite sheet: ${err.message}`);
    } finally {
      setIsExporting(false);
      setExportProgressText('');
    }
  };

  const handleExportZip = async () => {
    setIsExporting(true);
    setExportProgressText(
      animationMode === 'keyframe_tween'
        ? `Generating smooth tweened frames (${tweenInBetweens}x in-betweens) & zipping PNGs...`
        : 'Zipping frame sequence PNGs...'
    );
    try {
      const framesToExport =
        animationMode === 'keyframe_tween'
          ? generateTweenedKeyframes(keyframes, {
              inBetweensPerTransition: tweenInBetweens,
              easing: tweenEasing,
              loop,
            })
          : keyframes;

      await exportAnimationFramesZip(preset, framesToExport, 'avatar_anim_sequence', {
        frameWidth: 600,
        frameHeight: 600,
      });
      showToast('Downloaded frames sequence ZIP archive!');
    } catch (err: any) {
      console.error(err);
      showToast(`Failed to export ZIP: ${err.message}`);
    } finally {
      setIsExporting(false);
      setExportProgressText('');
    }
  };

  // Export & Import Project JSON
  const handleExportProjectJson = () => {
    const projectData = {
      version: 2,
      title: 'Picrew Avatar Animation',
      fps,
      loop,
      animationMode,
      tweenEasing,
      totalDurationMs,
      keyframes,
      createdAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `avatar_animation_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Saved animation project JSON');
  };

  const handleImportProjectJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (parsed.keyframes && Array.isArray(parsed.keyframes)) {
          setKeyframes(parsed.keyframes);
          if (parsed.fps) setFps(parsed.fps);
          if (parsed.loop !== undefined) setLoop(parsed.loop);
          if (parsed.animationMode) setAnimationMode(parsed.animationMode);
          if (parsed.tweenEasing) setTweenEasing(parsed.tweenEasing);
          setActiveFrameIndex(0);
          showToast(`Imported ${parsed.keyframes.length} keyframes successfully!`);
        } else {
          showToast('Invalid animation project JSON format.');
        }
      } catch {
        showToast('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const categoryColors = getCategoryPalette(preset, activeCategoryId);
  const categoryItems = preset.items.filter((i) => i.categoryId === activeCategoryId);

  return (
    <div id="animation-maker-view" className="flex flex-col lg:grid lg:grid-cols-12 gap-2 sm:gap-3 lg:gap-6 h-full min-h-0 overflow-hidden">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-20 right-4 z-50 bg-cyan-950 border border-cyan-500/40 text-cyan-200 px-4 py-2 rounded-2xl shadow-xl text-xs font-bold animate-fadeIn flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>{notification}</span>
        </div>
      )}

      {/* Top / Left Column: Fixed Animation Preview (Never scrolls away!) */}
      <div className="lg:col-span-5 flex-shrink-0 bg-slate-950/90 border-b lg:border-b-0 border-slate-800/80 p-1 sm:p-2 flex flex-col items-center justify-start lg:sticky lg:top-20 z-20 rounded-2xl lg:rounded-none gap-2">
        <div className="w-full max-w-[360px] sm:max-w-[400px] lg:max-w-[420px] flex flex-col gap-2">
          {/* Main Visual Stage Card - EXACT match with CanvasPreview */}
          <div className="w-full bg-slate-900/90 backdrop-blur-md p-2.5 sm:p-3.5 rounded-2xl border border-slate-800 shadow-md flex flex-col gap-2 sm:gap-3">
            {/* Header matching CanvasPreview format */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <Film className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400 shrink-0" />
                <span className="text-xs font-semibold text-slate-300 shrink-0">
                  Animation Canvas
                </span>
                <span className="text-[10px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full font-bold truncate">
                  Frame #{activeFrameIndex + 1}/{keyframes.length}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold truncate hidden sm:inline ${
                    isPlaying
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {isPlaying ? `Playing (${fps} FPS)` : 'Paused'}
                </span>
              </div>

              {/* Quick Step & Quality Buttons */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  id="btn-quick-toggle-quality"
                  onClick={() => {
                    const qualities: PreviewQuality[] = ['ultra_low', 'lowest', 'low', 'medium', 'high'];
                    const currIdx = qualities.indexOf(previewQuality);
                    const nextQ = qualities[(currIdx + 1) % qualities.length];
                    setPreviewQuality(nextQ);
                    showToast(`Preview Quality: ${QUALITY_CONFIG[nextQ]?.shortLabel || nextQ}`);
                  }}
                  className="px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all border bg-slate-800/90 text-slate-300 hover:text-cyan-300 hover:bg-slate-700 border-slate-700 active:scale-95 shadow-sm"
                  title={`Click to cycle preview quality (Lowest, Low, Medium, High, Very High). Current: ${QUALITY_CONFIG[previewQuality]?.label}`}
                >
                  <span>{QUALITY_CONFIG[previewQuality]?.icon}</span>
                  <span className="hidden sm:inline">{QUALITY_CONFIG[previewQuality]?.shortLabel}</span>
                </button>

                <button
                  id="btn-step-prev"
                  onClick={() =>
                    setActiveFrameIndex((prev) => (prev > 0 ? prev - 1 : keyframes.length - 1))
                  }
                  className="p-1.5 rounded-lg text-xs font-semibold flex items-center justify-center transition-all border bg-slate-800/90 text-slate-200 hover:bg-slate-700 hover:text-white border-slate-700 active:scale-95 shadow-sm"
                  title="Step Previous Frame"
                  aria-label="Step Previous Frame"
                >
                  <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <button
                  id="btn-step-next"
                  onClick={() =>
                    setActiveFrameIndex((prev) => (prev < keyframes.length - 1 ? prev + 1 : 0))
                  }
                  className="p-1.5 rounded-lg text-xs font-semibold flex items-center justify-center transition-all border bg-slate-800/90 text-slate-200 hover:bg-slate-700 hover:text-white border-slate-700 active:scale-95 shadow-sm"
                  title="Step Next Frame"
                  aria-label="Step Next Frame"
                >
                  <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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
                {/* Onion Skin Ghost Frame */}
                {onionSkinSvg && (
                  <div
                    className="absolute inset-0 pointer-events-none opacity-30 filter hue-rotate-180 contrast-125 z-0 flex items-center justify-center"
                    style={{
                      transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel / 100}) rotate(${effectiveRotation}deg)`,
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
                      dangerouslySetInnerHTML={{ __html: onionSkinSvg }}
                    />
                  </div>
                )}

                {/* Active Current Frame SVG */}
                <div
                  className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center"
                  style={{
                    transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel / 100}) rotate(${effectiveRotation}deg)`,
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
                    dangerouslySetInnerHTML={{ __html: currentFrameSvg }}
                  />
                </div>
              </div>

              {/* Indicator Badges for Active Modes */}
              {!hideControls && (
                <>
                  <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
                    {previewQuality !== 'high' && (
                      <div
                        className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold shadow-md border ${
                          QUALITY_CONFIG[previewQuality]?.badgeClass || 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
                        }`}
                      >
                        <SlidersHorizontal className="w-2.5 h-2.5" />
                        <span>{QUALITY_CONFIG[previewQuality]?.shortLabel || previewQuality}</span>
                      </div>
                    )}
                    {onionSkinning && (
                      <div className="flex items-center gap-1.5 bg-purple-500/90 text-white px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md">
                        <Layers className="w-3 h-3" />
                        <span>Ghost Onion Skin ON</span>
                      </div>
                    )}
                    {isPanMode && (
                      <div className="flex items-center gap-1.5 bg-cyan-500/90 text-slate-950 px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md animate-fadeIn">
                        <Move className="w-3 h-3" />
                        <span>Free Move Active</span>
                      </div>
                    )}
                    {xrayMode && (
                      <div className="flex items-center gap-1.5 bg-amber-500/90 text-slate-950 px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md">
                        <Eye className="w-3 h-3" />
                        <span>X-Ray Active</span>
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
                      value={effectiveRotation}
                      onChange={setEffectiveRotation}
                      accentColor="bg-indigo-500"
                      thumbColor="border-indigo-400"
                    />
                    <button
                      onClick={() => setEffectiveRotation(0)}
                      className={`text-[8px] font-bold mt-0.5 px-0.5 rounded transition-colors mb-1 ${
                        effectiveRotation !== 0 ? 'text-indigo-400' : 'text-slate-400'
                      }`}
                    >
                      {effectiveRotation}°
                    </button>
                  </div>

                  {/* Vertical Zoom Slider (Right) */}
                  <div className="absolute right-[32px] translate-x-1/2 top-[38%] -translate-y-1/2 z-20 flex flex-col items-center gap-1 bg-slate-900/90 backdrop-blur-md p-1 rounded-full border border-slate-700/80 shadow-xl group/zoom transition-all hover:bg-slate-800/90 w-6.5">
                    <div className="w-4 h-4 flex items-center justify-center rounded-full bg-slate-800 border border-slate-700 mb-0.5">
                      <ZoomIn className="w-2.5 h-2.5 text-cyan-400" />
                    </div>
                    <VerticalSlider
                      min={25}
                      max={300}
                      step={5}
                      value={zoomLevel}
                      onChange={setZoomLevel}
                      accentColor="bg-cyan-500"
                      thumbColor="border-cyan-400"
                    />
                    <button
                      onClick={() => {
                        setZoomLevel(100);
                        setPanOffset({ x: 0, y: 0 });
                      }}
                      className={`text-[8px] font-bold mt-0.5 px-0.5 rounded transition-colors mb-1 ${
                        zoomLevel !== 100 || panOffset.x !== 0 || panOffset.y !== 0
                          ? 'text-cyan-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {zoomLevel}%
                    </button>
                  </div>
                </>
              )}

              {/* Bottom Floating Control Bar on Canvas: Play/Pause + Expand Toggle (Left), Pose / Capture (Right) */}
              {!hideControls && (
                <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-auto transition-all animate-fadeIn">
                  {/* Play/Pause & Expand/Collapse Player Bar Toolbar in Green Box Area */}
                  <div className="flex items-center gap-1.5">
                    <button
                      id="btn-play-pause-toggle"
                      onClick={() => setIsPlaying(!isPlaying)}
                      className={`h-10 px-3.5 rounded-xl font-bold flex items-center gap-1.5 shadow-xl transition-all active:scale-95 border ${
                        isPlaying
                          ? 'bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white shadow-rose-500/30 border-rose-300/30'
                          : 'bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 shadow-cyan-500/30 border-cyan-300/30 font-extrabold'
                      }`}
                      title={isPlaying ? 'Pause Animation' : 'Play Animation Loop'}
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current" />
                      )}
                    </button>

                    {/* Expand / Collapse Player Toolbar Toggle Button */}
                    <button
                      id="btn-toggle-playback-expand"
                      onClick={() => setIsPlaybackExpanded(!isPlaybackExpanded)}
                      className={`h-10 px-2 rounded-xl font-bold flex items-center justify-center gap-1 shadow-lg transition-all active:scale-95 border ${
                        isPlaybackExpanded
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/30'
                          : 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:bg-slate-800 hover:text-white'
                      }`}
                      title={isPlaybackExpanded ? 'Collapse / Hide Player Toolbar' : 'Expand Player Toolbar'}
                      aria-label="Toggle Player Controls"
                    >
                      {isPlaybackExpanded ? (
                        <ChevronUp className="w-4 h-4 text-cyan-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-cyan-400" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Quick Apply Pose to Dress Up / Character Maker */}
                    {onApplyAvatarStateToPlay && (
                      <button
                        onClick={() => {
                          onApplyAvatarStateToPlay(currentFrame.state);
                          showToast('Applied current frame pose to Dress Up maker!');
                        }}
                        className="h-10 px-2.5 sm:px-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-pink-300 border border-pink-500/40 text-xs font-bold shadow-lg flex items-center gap-1.5 transition-all active:scale-95"
                        title="Apply this frame's pose to Dress Up Maker"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                        <span className="hidden xs:inline">To Dress Up</span>
                      </button>
                    )}

                    {/* Finish & Save Avatar Creation (Exact same function as Dress Up Camera button) */}
                    <button
                      onClick={() =>
                        onOpenFinishModal?.({
                          state: currentFrame?.state || currentAvatarState,
                          keyframes,
                          animationMode,
                          fps,
                          loop,
                          tweenEasing,
                          tweenInBetweens,
                        })
                      }
                      className="w-10 h-10 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:from-pink-600 hover:to-amber-600 text-white font-bold flex items-center justify-center shadow-xl shadow-pink-500/30 border border-pink-300/30 transition-transform active:scale-95 shrink-0"
                      title="Finish & Save Avatar / Frame"
                      id="btn-animation-camera-finish"
                    >
                      <Camera className="w-5 h-5 text-white" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Attached Playback Toolbar directly under Canvas (when expanded) */}
          {isPlaybackExpanded && (
            <div className="w-full bg-slate-900/90 backdrop-blur-md p-2 sm:p-2.5 rounded-2xl border border-slate-800 shadow-md flex flex-col gap-1.5 transition-all animate-fadeIn">
              {/* Timeline Scrub Slider with Time display */}
              <div className="flex items-center gap-2 w-full px-1">
                <input
                  id="timeline-scrub-slider"
                  type="range"
                  min="0"
                  max={animationMode === 'keyframe_tween' ? Math.max(1, totalDurationMs) : Math.max(0, keyframes.length - 1)}
                  step={animationMode === 'keyframe_tween' ? '10' : '1'}
                  value={animationMode === 'keyframe_tween' ? Math.round(tweenElapsedMs) : activeFrameIndex}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (animationMode === 'keyframe_tween') {
                      setTweenElapsedMs(val);
                      const sample = sampleKeyframeSequence(keyframes, val, tweenEasing, loop);
                      setTweenedState(sample.state);
                      setActiveFrameIndex(sample.activeFrameIndex);
                    } else {
                      setActiveFrameIndex(Math.round(val));
                      setTweenedState(null);
                    }
                  }}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <span className="text-[10px] font-mono text-cyan-300 font-bold shrink-0">
                  {animationMode === 'keyframe_tween'
                    ? `${(tweenElapsedMs / 1000).toFixed(2)}s / ${(totalDurationMs / 1000).toFixed(2)}s`
                    : `${(currentFrame?.durationMs ? currentFrame.durationMs / 1000 : 0.25).toFixed(2)}s / ${(totalDurationMs / 1000).toFixed(2)}s`}
                </span>
              </div>

              {/* Player Action Buttons */}
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      if (animationMode === 'keyframe_tween') {
                        const prevIdx = activeFrameIndex > 0 ? activeFrameIndex - 1 : keyframes.length - 1;
                        setActiveFrameIndex(prevIdx);
                        let acc = 0;
                        for (let i = 0; i < prevIdx; i++) acc += keyframes[i].durationMs || 150;
                        setTweenElapsedMs(acc);
                        setTweenedState(null);
                      } else {
                        setActiveFrameIndex((prev) => (prev > 0 ? prev - 1 : keyframes.length - 1));
                      }
                    }}
                    className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all border border-slate-700 active:scale-95"
                    title="Step Previous Keyframe"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>

                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] shadow transition-all active:scale-95 flex items-center gap-1 ${
                      isPlaying
                        ? 'bg-rose-500 text-white'
                        : 'bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 font-extrabold'
                    }`}
                  >
                    {isPlaying ? (
                      <Pause className="w-3 h-3 fill-current" />
                    ) : (
                      <Play className="w-3 h-3 fill-current" />
                    )}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>

                  <button
                    onClick={() => {
                      if (animationMode === 'keyframe_tween') {
                        const nextIdx = activeFrameIndex < keyframes.length - 1 ? activeFrameIndex + 1 : 0;
                        setActiveFrameIndex(nextIdx);
                        let acc = 0;
                        for (let i = 0; i < nextIdx; i++) acc += keyframes[i].durationMs || 150;
                        setTweenElapsedMs(acc);
                        setTweenedState(null);
                      } else {
                        setActiveFrameIndex((prev) => (prev < keyframes.length - 1 ? prev + 1 : 0));
                      }
                    }}
                    className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all border border-slate-700 active:scale-95"
                    title="Step Next Keyframe"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  {/* Mode Selector in Player Toolbar */}
                  <button
                    id="btn-quick-toggle-anim-mode"
                    onClick={() => {
                      const nextMode = animationMode === 'keyframe_tween' ? 'by_frame' : 'keyframe_tween';
                      setAnimationMode(nextMode);
                      setTweenedState(null);
                      showToast(nextMode === 'keyframe_tween' ? 'Keyframe Tweening mode activated!' : 'By Frame (Step) mode activated!');
                    }}
                    className={`px-1.5 py-0.5 rounded-lg text-[9px] font-bold border transition-all flex items-center gap-1 ${
                      animationMode === 'keyframe_tween'
                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30'
                        : 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/30'
                    }`}
                    title="Toggle between By Frame and Keyframe Tweening"
                  >
                    {animationMode === 'keyframe_tween' ? (
                      <>
                        <Sparkles className="w-2.5 h-2.5 text-amber-400" />
                        <span>Tween</span>
                      </>
                    ) : (
                      <>
                        <Film className="w-2.5 h-2.5 text-cyan-400" />
                        <span>By Frame</span>
                      </>
                    )}
                  </button>

                  <button
                    id="btn-toggle-onion-skin"
                    onClick={() => setOnionSkinning(!onionSkinning)}
                    className={`px-1.5 py-0.5 rounded-lg text-[9px] font-bold border transition-all flex items-center gap-1 ${
                      onionSkinning
                        ? 'bg-purple-950/90 border-purple-500 text-purple-300'
                        : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                    title="Toggle Onion Skinning Ghost"
                  >
                    <Layers className="w-2.5 h-2.5" />
                    <span>Ghost</span>
                  </button>

                  <button
                    id="btn-toggle-loop"
                    onClick={() => setLoop(!loop)}
                    className={`px-1.5 py-0.5 rounded-lg text-[9px] font-bold border transition-all flex items-center gap-1 ${
                      loop
                        ? 'bg-cyan-950/90 border-cyan-500 text-cyan-300'
                        : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                    title="Toggle Loop"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>{loop ? 'Loop' : 'Once'}</span>
                  </button>

                  {animationMode === 'by_frame' ? (
                    <select
                      id="fps-selector"
                      value={fps}
                      onChange={(e) => setFps(parseInt(e.target.value))}
                      className="bg-slate-800 text-white font-mono font-bold text-[9px] px-1 py-0.5 rounded-lg border border-slate-700 focus:outline-none focus:border-cyan-500 cursor-pointer"
                    >
                      <option value="2">2 FPS</option>
                      <option value="4">4 FPS</option>
                      <option value="8">8 FPS</option>
                      <option value="12">12 FPS</option>
                      <option value="16">16 FPS</option>
                      <option value="24">24 FPS</option>
                    </select>
                  ) : (
                    <select
                      id="player-easing-selector"
                      value={tweenEasing}
                      onChange={(e) => setTweenEasing(e.target.value as TweenEasing)}
                      className="bg-slate-800 text-amber-300 font-mono font-bold text-[9px] px-1 py-0.5 rounded-lg border border-slate-700 focus:outline-none focus:border-amber-500 cursor-pointer"
                      title="Tween Easing Function"
                    >
                      <option value="ease_in_out">Ease In-Out</option>
                      <option value="smooth">Smooth</option>
                      <option value="linear">Linear</option>
                      <option value="elastic">Elastic</option>
                      <option value="bounce">Bounce</option>
                    </select>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom / Right Column: Animation Studio Controls */}
      <div className="lg:col-span-7 flex flex-col flex-1 min-h-0 overflow-hidden">
        {/* Top Pinned Studio Navigation Tabs (Never scrolls away!) */}
        <div className="flex-shrink-0 z-20 bg-slate-950 pb-1 border-b border-slate-800/80">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth whitespace-nowrap py-0.5">
            <button
              onClick={() => setActiveStudioSection('timeline')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 whitespace-nowrap transition-all flex items-center gap-1 ${
                activeStudioSection === 'timeline'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 shadow-sm shadow-cyan-500/25 font-extrabold'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Clock className="w-3 h-3 shrink-0" />
              <span>Timeline ({keyframes.length})</span>
            </button>

            <button
              onClick={() => setActiveStudioSection('presets')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 whitespace-nowrap transition-all flex items-center gap-1 ${
                activeStudioSection === 'presets'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-sm shadow-amber-500/25 font-extrabold'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Zap className="w-3 h-3 shrink-0" />
              <span>Presets</span>
            </button>

            <button
              onClick={() => setActiveStudioSection('pose')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 whitespace-nowrap transition-all flex items-center gap-1 ${
                activeStudioSection === 'pose'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-sm shadow-pink-500/25 font-extrabold'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Sliders className="w-3 h-3 shrink-0" />
              <span>Pose & Items</span>
            </button>

            <button
              onClick={() => setActiveStudioSection('export')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 whitespace-nowrap transition-all flex items-center gap-1 ${
                activeStudioSection === 'export'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-sm shadow-emerald-500/25 font-extrabold'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Download className="w-3 h-3 shrink-0" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Category Navigation Bar - Pinned when in 'pose' section */}
        {activeStudioSection === 'pose' && (
          <div className="flex-shrink-0 z-20 bg-slate-950 py-1.5 border-b border-slate-800/80">
            <CategoryNav
              categories={preset.categories}
              activeCategoryId={activeCategoryId}
              onSelectCategory={setActiveCategoryId}
            />
          </div>
        )}

        {/* Independently Scrollable Workspace Area */}
        <div className="flex-1 min-h-0 overflow-y-auto pt-2.5 p-1 sm:p-2 flex flex-col gap-3 custom-scrollbar overscroll-contain touch-pan-y">
          {/* Common Action Toolbar */}
          <div className="w-full bg-slate-900/90 backdrop-blur-md p-2 sm:p-2.5 rounded-xl border border-slate-800 flex items-center justify-between shadow-xs overflow-x-auto no-scrollbar touch-pan-x overscroll-contain scroll-smooth whitespace-nowrap">
            <div className="flex items-center gap-1.5 px-0.5 shrink-0">
              <button
                id="btn-capture-avatar-pose"
                onClick={handleCaptureFromAvatar}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:from-pink-600 hover:via-rose-600 hover:to-amber-600 text-white font-semibold text-[10px] sm:text-[11px] shadow-xs active:scale-95 transition-all"
                title="Capture currently selected Dress Up avatar items and positions"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Capture Pose</span>
              </button>

              <button
                id="btn-copy-pose"
                onClick={handleCopyPose}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700/80 border border-slate-700/60 font-semibold text-[10px] sm:text-[11px] active:scale-95 transition-all"
                title="Copy current frame's position and scale values"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>

              <button
                id="btn-paste-pose"
                onClick={handlePastePose}
                disabled={!copiedPose}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700/80 border border-slate-700/60 font-semibold text-[10px] sm:text-[11px] disabled:opacity-40 active:scale-95 transition-all"
                title="Paste copied pose to this keyframe"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Paste</span>
              </button>

              <div className="flex items-center gap-1 px-2 py-1 bg-slate-800/80 rounded-lg border border-slate-700/60 shadow-inner ml-0.5">
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-300">FPS:</span>
                <select
                  id="toolbar-fps-selector"
                  value={fps}
                  onChange={(e) => setFps(parseInt(e.target.value))}
                  className="bg-slate-900 text-cyan-300 text-[10px] sm:text-[11px] font-bold px-1 py-0.5 rounded border border-slate-700/60 focus:outline-none focus:border-cyan-400 cursor-pointer font-sans"
                  title="Global Animation Framerate"
                >
                  <option value="2">2 FPS</option>
                  <option value="4">4 FPS</option>
                  <option value="6">6 FPS</option>
                  <option value="8">8 FPS</option>
                  <option value="12">12 FPS</option>
                  <option value="16">16 FPS</option>
                  <option value="24">24 FPS</option>
                  <option value="30">30 FPS</option>
                </select>
              </div>

              {/* Preview Quality Selector (Action Toolbar) */}
              <div
                id="container-preview-quality"
                className="flex items-center gap-1 px-2 py-1 bg-slate-800/80 hover:bg-slate-700/80 rounded-lg border border-slate-700/60 transition-all text-[10px] sm:text-[11px] shadow-inner ml-0.5"
                title={`Preview Quality: ${QUALITY_CONFIG[previewQuality]?.desc || previewQuality}`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <select
                  id="select-preview-quality"
                  value={previewQuality}
                  onChange={(e) => {
                    const nextQ = e.target.value as PreviewQuality;
                    setPreviewQuality(nextQ);
                    showToast(`Preview Quality: ${QUALITY_CONFIG[nextQ]?.shortLabel || nextQ}`);
                  }}
                  className="bg-slate-900 text-cyan-300 text-[10px] sm:text-[11px] font-bold px-1 py-0.5 rounded border border-slate-700/60 focus:outline-none focus:border-cyan-400 cursor-pointer font-sans"
                >
                  <option value="ultra_low">🥔 Ultra Low</option>
                  <option value="lowest">⚡ Lowest</option>
                  <option value="low">🔋 Low</option>
                  <option value="medium">⚖️ Medium</option>
                  <option value="high">✨ High</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5 min-w-max px-0.5 shrink-0 ml-auto">
              <button
                id="btn-export-sprite-sheet"
                onClick={handleExportSpriteSheet}
                disabled={isExporting}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/80 text-cyan-300 hover:text-cyan-200 hover:bg-slate-700/80 font-semibold text-[10px] sm:text-[11px] border border-cyan-500/30 active:scale-95 transition-all disabled:opacity-50"
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Sprite</span>
              </button>

              <button
                id="btn-export-zip"
                onClick={handleExportZip}
                disabled={isExporting}
                className="flex items-center justify-center p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white border border-slate-700/60 active:scale-95 transition-all"
                title="Download all frames in a ZIP package"
              >
                <FileArchive className="w-3.5 h-3.5" />
              </button>

              <button
                id="btn-save-project-json"
                onClick={handleExportProjectJson}
                className="flex items-center justify-center p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white border border-slate-700/60 active:scale-95 transition-all"
                title="Save Animation Project JSON"
              >
                <Download className="w-3.5 h-3.5" />
              </button>

              <label
                id="btn-load-project-json"
                className="flex items-center justify-center p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white border border-slate-700/60 active:scale-95 transition-all cursor-pointer"
                title="Load Animation Project JSON"
              >
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportProjectJson}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* SECTION 1: KEYFRAME TIMELINE */}
          {activeStudioSection === 'timeline' && (
            <div className="w-full bg-slate-900/90 backdrop-blur-md p-2.5 sm:p-3.5 rounded-xl border border-slate-800 shadow-md flex flex-col gap-2 sm:gap-2.5">
              {/* Header: Title, Animation Mode Selector, and Add/Duplicate Actions */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 pb-1.5 border-b border-slate-800/80">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  <h3 className="text-[11px] sm:text-xs font-extrabold text-white">
                    Timeline ({keyframes.length} Frames)
                  </h3>
                </div>

                {/* Animation Mode Selector: By Frame vs Keyframe (Tweening) */}
                <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 self-stretch sm:self-auto justify-center">
                  <button
                    id="btn-mode-by-frame"
                    onClick={() => {
                      setAnimationMode('by_frame');
                      setTweenedState(null);
                      showToast('Switched to By Frame (Flipbook) mode');
                    }}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold transition-all ${
                      animationMode === 'by_frame'
                        ? 'bg-cyan-500 text-slate-950 shadow-xs font-extrabold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                    title="Play frame-by-frame with discrete steps (classic flipbook)"
                  >
                    <Film className="w-3 h-3" />
                    <span>By Frame</span>
                  </button>

                  <button
                    id="btn-mode-keyframe-tween"
                    onClick={() => {
                      setAnimationMode('keyframe_tween');
                      setTweenedState(null);
                      showToast('Switched to Keyframe Mode (Tweening)');
                    }}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold transition-all ${
                      animationMode === 'keyframe_tween'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-xs font-extrabold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                    title="Interpolate smoothly between keyframes (tweening)"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Tween</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 self-end sm:self-auto">
                  <button
                    id="btn-add-frame"
                    onClick={handleAddFrame}
                    className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-[10px] sm:text-[11px] font-bold transition-all active:scale-95"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add</span>
                  </button>
                  <button
                    id="btn-duplicate-active-frame"
                    onClick={handleDuplicateFrame}
                    className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] sm:text-[11px] font-bold border border-slate-700 transition-all active:scale-95"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Duplicate</span>
                  </button>
                </div>
              </div>

              {/* Keyframe Tweening Configuration & Interactive Motion Graphics Workspace */}
              {animationMode === 'keyframe_tween' ? (
                <div className="flex flex-col gap-2.5 sm:gap-3">
                  {/* The Interactive Keyframe Timeline Ruler Track */}
                  <KeyframeTimelineRuler
                    keyframes={keyframes}
                    currentElapsedMs={tweenElapsedMs}
                    totalDurationMs={totalDurationMs}
                    activeFrameIndex={activeFrameIndex}
                    isPlaying={isPlaying}
                    loop={loop}
                    fps={fps}
                    tweenEasing={tweenEasing}
                    categories={preset.categories}
                    activeCategoryId={activeCategoryId}
                    onSelectCategory={(catId) => setActiveCategoryId(catId)}
                    onSeekTime={handleSeekTime}
                    onTogglePlay={() => setIsPlaying(!isPlaying)}
                    onToggleLoop={() => setLoop(!loop)}
                    onToggleKeyframeAtCurrentTime={handleToggleKeyframeAtCurrentTime}
                    onDeleteKeyframe={handleDeleteKeyframeKeyframeMode}
                    onMoveKeyframe={handleMoveKeyframe}
                    onJumpPrevKeyframe={handleJumpPrevKeyframe}
                    onJumpNextKeyframe={handleJumpNextKeyframe}
                    onJumpToStart={handleJumpToStart}
                    onJumpToEnd={handleJumpToEnd}
                    onChangeEasing={(e) => setTweenEasing(e)}
                  />

                  {/* Scrollable Keyframe Strip with Tween Connectors (Positioned below KeyframeTimelineRuler) */}
                  <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 pt-1 custom-scrollbar w-full">
                    {keyframes.map((kf, index) => {
                      const isActive = index === activeFrameIndex;
                      return (
                        <React.Fragment key={kf.id || index}>
                          <div
                            id={`timeline-keyframe-card-${index}`}
                            onClick={() => {
                              setActiveFrameIndex(index);
                              let acc = 0;
                              for (let i = 0; i < index; i++) acc += keyframes[i].durationMs || 150;
                              setTweenElapsedMs(acc);
                              setTweenedState(null);
                            }}
                            className={`shrink-0 w-24 sm:w-28 min-w-[94px] sm:min-w-[110px] rounded-xl p-1.5 sm:p-2 flex flex-col justify-between border cursor-pointer transition-all relative select-none shadow-xs ${
                              isActive
                                ? 'bg-cyan-50/95 dark:bg-cyan-950/70 border-cyan-500 dark:border-cyan-400 ring-1.5 ring-cyan-400/50 shadow-md text-slate-900 dark:text-white'
                                : 'bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800/80 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {/* Header: Index & Controls */}
                            <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-800/80 text-[9px]">
                              <span
                                className={`font-black px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] shrink-0 ${
                                  isActive
                                    ? 'bg-cyan-500 text-white shadow-xs'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                }`}
                              >
                                #{index + 1}
                              </span>

                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveFrame(index, 'left');
                                  }}
                                  disabled={index === 0}
                                  className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-20 transition-colors"
                                  title="Move Left"
                                >
                                  <ChevronLeft className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveFrame(index, 'right');
                                  }}
                                  disabled={index === keyframes.length - 1}
                                  className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-20 transition-colors"
                                  title="Move Right"
                                >
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteFrame(index);
                                  }}
                                  className="p-0.5 rounded hover:bg-rose-100 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                                  title="Delete Frame"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            {/* Thumbnail Preview - Compressed Height */}
                            <div className="my-1 h-14 sm:h-16 w-full rounded-lg bg-slate-100/90 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 overflow-hidden flex items-center justify-center p-0.5 shadow-inner">
                              <div
                                className="w-full h-full scale-100 pointer-events-none flex items-center justify-center [&>svg]:max-h-full [&>svg]:max-w-full [&>svg]:object-contain"
                                dangerouslySetInnerHTML={{
                                  __html: renderAvatarSvg(preset, kf.state, {
                                    transparentBg: true,
                                    canvasWidth: 200,
                                    canvasHeight: 200,
                                  }),
                                }}
                              />
                            </div>

                            {/* Frame Duration input - Compact */}
                            <div
                              className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-800/80 gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="text-[8px] sm:text-[9px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                Dur:
                              </span>
                              <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                                <input
                                  type="number"
                                  step="10"
                                  min="20"
                                  max="3000"
                                  value={kf.durationMs}
                                  onChange={(e) =>
                                    handleUpdateDuration(index, parseInt(e.target.value) || 100)
                                  }
                                  className="w-8 sm:w-9 bg-transparent text-right text-[9px] sm:text-[10px] font-mono font-bold text-cyan-700 dark:text-cyan-300 focus:outline-none"
                                />
                                <span className="text-[8px] text-slate-400 dark:text-slate-500 font-mono">ms</span>
                              </div>
                            </div>
                          </div>

                          {/* Visual Connector: Easing Option Selector (Moved from top ruler to between keyframe cards) */}
                          {index < keyframes.length - 1 && (
                            <div
                              className="flex items-center justify-center shrink-0 px-0.5 select-none"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="relative flex items-center bg-amber-500/10 dark:bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 hover:border-amber-400 rounded-lg py-1 px-1.5 transition-all shadow-xs group">
                                <select
                                  id={`select-easing-transition-${index}`}
                                  value={kf.easing || tweenEasing}
                                  onChange={(e) => {
                                    const newEasing = e.target.value as TweenEasing;
                                    handleUpdateFrameEasing(index, newEasing);
                                  }}
                                  className="bg-transparent text-amber-700 dark:text-amber-300 font-bold text-[9px] sm:text-[10px] focus:outline-none cursor-pointer pr-3.5 appearance-none text-center font-sans tracking-tight"
                                  title={`Transition #${index + 1} ➔ #${index + 2} Easing Curve`}
                                >
                                  <option value="ease_in_out" className="bg-slate-900 text-amber-300">Ease In-Out</option>
                                  <option value="smooth" className="bg-slate-900 text-amber-300">Smooth</option>
                                  <option value="linear" className="bg-slate-900 text-amber-300">Linear</option>
                                  <option value="elastic" className="bg-slate-900 text-amber-300">Elastic</option>
                                  <option value="bounce" className="bg-slate-900 text-amber-300">Bounce</option>
                                </select>
                                <ChevronRight className="w-2.5 h-2.5 text-amber-500 absolute right-1 pointer-events-none group-hover:translate-x-0.5 transition-transform" />
                              </div>
                            </div>
                          )}

                          {/* Loop connector with easing option for last frame if loop is on */}
                          {index === keyframes.length - 1 && loop && keyframes.length > 1 && (
                            <div
                              className="flex items-center justify-center shrink-0 px-0.5 select-none"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="relative flex items-center bg-cyan-500/10 dark:bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 hover:border-cyan-400 rounded-lg py-1 px-1.5 transition-all shadow-xs group">
                                <select
                                  id={`select-easing-loop-${index}`}
                                  value={kf.easing || tweenEasing}
                                  onChange={(e) => {
                                    const newEasing = e.target.value as TweenEasing;
                                    handleUpdateFrameEasing(index, newEasing);
                                  }}
                                  className="bg-transparent text-cyan-700 dark:text-cyan-300 font-bold text-[9px] sm:text-[10px] focus:outline-none cursor-pointer pr-3.5 appearance-none text-center font-sans tracking-tight"
                                  title={`Loop Transition #${keyframes.length} ➔ #1 Easing Curve`}
                                >
                                  <option value="ease_in_out" className="bg-slate-900 text-cyan-300">↻ Ease In-Out</option>
                                  <option value="smooth" className="bg-slate-900 text-cyan-300">↻ Smooth</option>
                                  <option value="linear" className="bg-slate-900 text-cyan-300">↻ Linear</option>
                                  <option value="elastic" className="bg-slate-900 text-cyan-300">↻ Elastic</option>
                                  <option value="bounce" className="bg-slate-900 text-cyan-300">↻ Bounce</option>
                                </select>
                                <RotateCcw className="w-2.5 h-2.5 text-cyan-500 absolute right-1 pointer-events-none group-hover:-rotate-45 transition-transform" />
                              </div>
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  {/* Move & Transform Panel featuring the Rotary Wheel & D-Pad */}
                  <div className="flex flex-col gap-3">
                    <MultiTransformControls
                      preset={preset}
                      characterState={currentFrame.state}
                      onBatchShiftTransform={handleBatchShiftTransform}
                      onBatchResetTransform={handleBatchResetTransform}
                      onSelectCategory={(catId) => setActiveCategoryId(catId)}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0">
                        <Film className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-extrabold text-cyan-300">By Frame Mode (Flipbook)</div>
                        <div className="text-[10px] text-slate-400">
                          Plays discrete keyframe snapshots sequentially step-by-step.
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setAnimationMode('keyframe_tween');
                        showToast('Switched to Keyframe Mode (Tweening)');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 text-[10px] font-bold transition-all"
                    >
                      Switch to Tweening ✨
                    </button>
                  </div>

                  {/* Scrollable Keyframe Strip for By Frame Mode */}
                  <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 pt-1 custom-scrollbar w-full">
                    {keyframes.map((kf, index) => {
                      const isActive = index === activeFrameIndex;
                      return (
                        <React.Fragment key={kf.id || index}>
                          <div
                            id={`timeline-keyframe-card-${index}`}
                            onClick={() => {
                              setActiveFrameIndex(index);
                              let acc = 0;
                              for (let i = 0; i < index; i++) acc += keyframes[i].durationMs || 150;
                              setTweenElapsedMs(acc);
                              setTweenedState(null);
                            }}
                            className={`shrink-0 w-24 sm:w-28 min-w-[94px] sm:min-w-[110px] rounded-xl p-1.5 sm:p-2 flex flex-col justify-between border cursor-pointer transition-all relative select-none shadow-xs ${
                              isActive
                                ? 'bg-cyan-50/95 dark:bg-cyan-950/70 border-cyan-500 dark:border-cyan-400 ring-1.5 ring-cyan-400/50 shadow-md text-slate-900 dark:text-white'
                                : 'bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800/80 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {/* Header: Index & Controls */}
                            <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-800/80 text-[9px]">
                              <span
                                className={`font-black px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] shrink-0 ${
                                  isActive
                                    ? 'bg-cyan-500 text-white shadow-xs'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                }`}
                              >
                                #{index + 1}
                              </span>

                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveFrame(index, 'left');
                                  }}
                                  disabled={index === 0}
                                  className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-20 transition-colors"
                                  title="Move Left"
                                >
                                  <ChevronLeft className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveFrame(index, 'right');
                                  }}
                                  disabled={index === keyframes.length - 1}
                                  className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-20 transition-colors"
                                  title="Move Right"
                                >
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteFrame(index);
                                  }}
                                  className="p-0.5 rounded hover:bg-rose-100 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                                  title="Delete Frame"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            {/* Thumbnail Preview - Compressed Height */}
                            <div className="my-1 h-14 sm:h-16 w-full rounded-lg bg-slate-100/90 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 overflow-hidden flex items-center justify-center p-0.5 shadow-inner">
                              <div
                                className="w-full h-full scale-100 pointer-events-none flex items-center justify-center [&>svg]:max-h-full [&>svg]:max-w-full [&>svg]:object-contain"
                                dangerouslySetInnerHTML={{
                                  __html: renderAvatarSvg(preset, kf.state, {
                                    transparentBg: true,
                                    canvasWidth: 200,
                                    canvasHeight: 200,
                                  }),
                                }}
                              />
                            </div>

                            {/* Frame Duration input - Compact */}
                            <div
                              className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-800/80 gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="text-[8px] sm:text-[9px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                Dur:
                              </span>
                              <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                                <input
                                  type="number"
                                  step="10"
                                  min="20"
                                  max="3000"
                                  value={kf.durationMs}
                                  onChange={(e) =>
                                    handleUpdateDuration(index, parseInt(e.target.value) || 100)
                                  }
                                  className="w-8 sm:w-9 bg-transparent text-right text-[9px] sm:text-[10px] font-mono font-bold text-cyan-700 dark:text-cyan-300 focus:outline-none"
                                />
                                <span className="text-[8px] text-slate-400 dark:text-slate-500 font-mono">ms</span>
                              </div>
                            </div>
                          </div>

                          {/* Visual Connector */}
                          {index < keyframes.length - 1 && (
                            <div className="flex items-center text-slate-400 dark:text-slate-700 px-0.5">
                              <ChevronRight className="w-3 h-3" />
                            </div>
                          )}

                          {/* Loop connector badge for last frame if loop is on */}
                          {index === keyframes.length - 1 && loop && keyframes.length > 1 && (
                            <div className="flex items-center text-slate-400 dark:text-slate-700 px-0.5">
                              <span className="text-[8px] text-slate-500 dark:text-slate-600 font-mono">↻ Loop</span>
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 2: 1-CLICK MOTION PRESETS */}
          {activeStudioSection === 'presets' && (
            <div className="w-full bg-slate-900/90 backdrop-blur-md p-3 sm:p-4 rounded-2xl border border-slate-800 shadow-md flex flex-col gap-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-xs font-extrabold text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" />
                    <span>1-Click Motion & Physics Presets</span>
                  </h3>
                  <p className="text-[10px] text-slate-400">Instant animated loops tailored to your customized avatar</p>
                </div>

                {/* Category filter pills */}
                <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 flex-wrap">
                  {(
                    [
                      { id: 'all', label: 'All Loops' },
                      { id: 'expression', label: 'Expressions' },
                      { id: 'idle', label: 'Idle / Bob' },
                      { id: 'action', label: 'Action & Physics' },
                      { id: 'special', label: 'Special / 360°' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      id={`btn-preset-filter-${cat.id}`}
                      onClick={() => setPresetCategoryFilter(cat.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                        presetCategoryFilter === cat.id
                          ? 'bg-amber-500 text-slate-950 shadow-sm'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {MOTION_PRESETS.filter(
                  (p) => presetCategoryFilter === 'all' || p.category === presetCategoryFilter
                ).map((presetDef) => (
                  <div
                    key={presetDef.id}
                    className="p-3 rounded-2xl bg-slate-950 border border-slate-800 hover:border-amber-500/40 transition-all flex flex-col justify-between gap-2 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{presetDef.icon}</span>
                        <div>
                          <div className="text-xs font-bold text-white">{presetDef.name}</div>
                          <div className="text-[10px] text-slate-400 line-clamp-1">{presetDef.description}</div>
                        </div>
                      </div>
                      <span className="text-[9px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded shrink-0">
                        {presetDef.fps} FPS
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800/80">
                      <button
                        id={`btn-apply-replace-${presetDef.id}`}
                        onClick={() => handleApplyPreset(presetDef, 'replace')}
                        className="flex-1 py-1.5 px-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-[10px] shadow transition-all active:scale-95 text-center flex items-center justify-center gap-1"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Apply Loop</span>
                      </button>
                      <button
                        id={`btn-apply-append-${presetDef.id}`}
                        onClick={() => handleApplyPreset(presetDef, 'append')}
                        className="py-1.5 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-semibold border border-slate-700 transition-all active:scale-95"
                      >
                        + Append
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 3: DETAILED FRAME POSING & ASSET PICKER */}
          {activeStudioSection === 'pose' && (
            <div className="w-full bg-slate-900/90 backdrop-blur-md p-3 sm:p-4 rounded-2xl border border-slate-800 shadow-md flex flex-col gap-3">
              {/* Sub-tab view mode toggles */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 shrink-0 flex-wrap gap-2">
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    id="tab-anim-transform"
                    onClick={() => setActiveEditTab('transform')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                      activeEditTab === 'transform'
                        ? 'bg-pink-500/20 text-pink-300 border border-pink-500/40'
                        : 'text-slate-400 hover:text-white bg-slate-800/80'
                    }`}
                  >
                    🎯 Move & Scale
                  </button>
                  <button
                    id="tab-anim-multi"
                    onClick={() => setActiveEditTab('multi')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                      activeEditTab === 'multi'
                        ? 'bg-pink-500/20 text-pink-300 border border-pink-500/40'
                        : 'text-slate-400 hover:text-white bg-slate-800/80'
                    }`}
                  >
                    📦 Move Multiple
                  </button>
                  <button
                    id="tab-anim-items"
                    onClick={() => setActiveEditTab('items')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                      activeEditTab === 'items'
                        ? 'bg-pink-500/20 text-pink-300 border border-pink-500/40'
                        : 'text-slate-400 hover:text-white bg-slate-800/80'
                    }`}
                  >
                    🧩 Items
                  </button>
                  <button
                    id="tab-anim-colors"
                    onClick={() => setActiveEditTab('colors')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                      activeEditTab === 'colors'
                        ? 'bg-pink-500/20 text-pink-300 border border-pink-500/40'
                        : 'text-slate-400 hover:text-white bg-slate-800/80'
                    }`}
                  >
                    🎨 Colors
                  </button>
                </div>

                <span className="text-[11px] text-slate-400 font-mono">
                  Editing: <strong className="text-white">{activeCategory.name}</strong> (Frame #{activeFrameIndex + 1})
                </span>
              </div>

              {/* Sub-Tab Content */}
              <div>
                {activeEditTab === 'transform' && (
                  <div className="flex flex-col gap-3">
                    {animationMode === 'keyframe_tween' ? (
                      <KeyframeMoveTransform
                        category={activeCategory}
                        transform={activeSelection.transform}
                        onChangeTransform={handleChangeTransform}
                        onResetTransform={() =>
                          handleChangeTransform({
                            x: 0,
                            y: 0,
                            scale: 1,
                            scaleX: 1,
                            scaleY: 1,
                            rotation: 0,
                            spacing: 0,
                            flipX: false,
                            skewX: 0,
                            skewY: 0,
                            pivotX: 0,
                            pivotY: 0,
                          })
                        }
                        isKeyframeMode={true}
                      />
                    ) : (
                      <TransformControls
                        category={activeCategory}
                        transform={activeSelection.transform}
                        onChangeTransform={handleChangeTransform}
                        onResetTransform={() =>
                          handleChangeTransform({
                            x: 0,
                            y: 0,
                            scale: 1,
                            scaleX: 1,
                            scaleY: 1,
                            rotation: 0,
                            spacing: 0,
                            flipX: false,
                          })
                        }
                      />
                    )}
                  </div>
                )}

                {activeEditTab === 'multi' && (
                  <MultiTransformControls
                    preset={preset}
                    characterState={currentFrame.state}
                    onBatchShiftTransform={handleBatchShiftTransform}
                    onBatchResetTransform={handleBatchResetTransform}
                    onSelectCategory={(catId) => setActiveCategoryId(catId)}
                  />
                )}

                {activeEditTab === 'items' && (
                  <ItemGrid
                    category={activeCategory}
                    items={categoryItems}
                    selectedItemId={activeSelection.itemId}
                    selectedColorHex="#FFFFFF"
                    onSelectItem={handleSelectItem}
                  />
                )}

                {activeEditTab === 'colors' && (
                  <ColorSwatches
                    category={activeCategory}
                    colors={categoryColors}
                    selectedColorId={activeSelection.colorId}
                    onSelectColor={handleSelectColor}
                  />
                )}
              </div>
            </div>
          )}

          {/* SECTION 4: EXPORT SUITE */}
          {activeStudioSection === 'export' && (
            <div className="w-full bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-slate-800 shadow-md flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-white flex items-center gap-2">
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Export & Packaging Suite</span>
                </h3>
                <span className="text-[10px] text-cyan-400 font-mono font-bold bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                  Recommended: WebP Animation
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Primary Card 1: MP4 Video */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-b from-slate-950 to-rose-950/20 border-2 border-rose-500/40 flex flex-col justify-between gap-3 shadow-lg shadow-rose-950/30">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Film className="w-4 h-4 text-rose-400" />
                        <span>MP4 Video (.mp4)</span>
                      </div>
                      <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-rose-500 text-white">
                        H.264 Universal
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-300 mt-1.5 leading-relaxed">
                      Exports high-definition MP4 video clip with crisp frame rendering, compatible with TikTok, Instagram, Discord, and video players.
                    </p>
                  </div>
                  <button
                    id="btn-render-mp4"
                    onClick={handleExportMp4}
                    disabled={isExporting}
                    className="w-full py-2.5 bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-white font-black text-xs rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Film className="w-4 h-4" />
                    <span>Render & Download MP4</span>
                  </button>
                </div>

                {/* Card 2: Animated WebP */}
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Film className="w-4 h-4 text-cyan-400" />
                        <span>Animated WebP (.webp)</span>
                      </div>
                      <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950">
                        Web Format
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-300 mt-1.5 leading-relaxed">
                      Exports 32-bit true color animated WebP with smooth frame interpolation and compact file size.
                    </p>
                  </div>
                  <button
                    id="btn-render-webp"
                    onClick={handleExportWebp}
                    disabled={isExporting}
                    className="w-full py-2.5 bg-gradient-to-r from-cyan-500 via-teal-400 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Film className="w-4 h-4" />
                    <span>Render & Download WEBP</span>
                  </button>
                </div>

                {/* Card 3: Animated GIF */}
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Film className="w-4 h-4 text-amber-400" />
                      <span>Animated GIF Image (.gif)</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Legacy 256-color animated GIF with per-frame color palette for older forums and platforms.
                    </p>
                  </div>
                  <button
                    onClick={handleExportGif}
                    disabled={isExporting}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs rounded-xl border border-slate-700 transition-all active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <Film className="w-3.5 h-3.5 text-amber-400" />
                    <span>Render GIF Image</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Grid className="w-4 h-4 text-cyan-400" />
                      <span>Sprite Sheet PNG</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Horizontal strip PNG compatible with game engines (Unity, Godot, Phaser, CSS).
                    </p>
                  </div>
                  <button
                    onClick={handleExportSpriteSheet}
                    disabled={isExporting}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs rounded-xl border border-slate-700 transition-all active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <Grid className="w-3.5 h-3.5" />
                    <span>Generate Sprite Sheet</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <FileArchive className="w-4 h-4 text-purple-400" />
                      <span>ZIP Archive (Frame PNGs)</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Individual full-resolution transparent PNG frames numbered for video editing.
                    </p>
                  </div>
                  <button
                    onClick={handleExportZip}
                    disabled={isExporting}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 transition-all active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <FileArchive className="w-3.5 h-3.5 text-purple-400" />
                    <span>Download ZIP of Frames</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3 sm:col-span-2">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Download className="w-4 h-4 text-emerald-400" />
                      <span>Project File JSON</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Save or load full animation project with all keyframes and durations intact.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleExportProjectJson}
                      className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 transition-all active:scale-95 flex items-center justify-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Save JSON</span>
                    </button>
                    <label className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 transition-all active:scale-95 flex items-center justify-center gap-1 cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Load JSON</span>
                      <input
                        type="file"
                        accept=".json,application/json"
                        onChange={handleImportProjectJson}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* EXPORT PREVIEW MODAL */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border-2 border-cyan-500/50 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-white flex flex-col max-h-[90vh] overflow-y-auto font-sans">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Film className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Animation Render Ready!</h3>
              </div>
              <button
                onClick={() => setShowExportModal(false)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-all"
              >
                ✕
              </button>
            </div>

            {/* Format switcher tabs if multiple exported */}
            {(exportedMp4Url || exportedWebpUrl || exportedGifUrl || exportedSpriteUrl) && (
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
                {exportedMp4Url && (
                  <button
                    onClick={() => setActiveExportTab('mp4')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                      activeExportTab === 'mp4'
                        ? 'bg-rose-500 text-white shadow-md'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>MP4 Video</span>
                    <span className="text-[9px] px-1 py-0.2 rounded bg-rose-900 text-rose-200 uppercase font-mono">
                      H.264
                    </span>
                  </button>
                )}
                {exportedWebpUrl && (
                  <button
                    onClick={() => setActiveExportTab('webp')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                      activeExportTab === 'webp'
                        ? 'bg-cyan-500 text-slate-950 shadow-md'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>Animated WEBP</span>
                  </button>
                )}
                {exportedGifUrl && (
                  <button
                    onClick={() => setActiveExportTab('gif')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                      activeExportTab === 'gif'
                        ? 'bg-amber-500 text-slate-950 shadow-md'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <span>GIF</span>
                  </button>
                )}
                {exportedSpriteUrl && (
                  <button
                    onClick={() => setActiveExportTab('sprite')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                      activeExportTab === 'sprite'
                        ? 'bg-purple-500 text-slate-950 shadow-md'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Grid className="w-3.5 h-3.5" />
                    <span>Sprite Sheet</span>
                  </button>
                )}
              </div>
            )}

            {/* MP4 View */}
            {activeExportTab === 'mp4' && exportedMp4Url && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                    <span>MP4 Video (H.264):</span>
                  </h4>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-rose-300 font-bold border border-slate-700">
                      H.264 MP4
                    </span>
                    {exportedMp4Size && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300 font-bold border border-slate-700">
                        {(exportedMp4Size / 1024).toFixed(1)} KB
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-center min-h-64">
                  <video
                    src={exportedMp4Url}
                    controls
                    autoPlay
                    loop
                    playsInline
                    className="max-h-64 rounded-xl shadow-lg object-contain"
                  />
                </div>
                <a
                  href={exportedMp4Url}
                  download="avatar_animation.mp4"
                  className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-white font-black text-xs rounded-xl shadow-lg transition-all active:scale-95"
                >
                  <Download className="w-4 h-4" />
                  <span>Download .MP4 Video</span>
                </a>
              </div>
            )}

            {/* WEBP View */}
            {activeExportTab === 'webp' && exportedWebpUrl && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <span>Animated WEBP:</span>
                  </h4>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold border border-slate-700">
                      32-Bit True Color
                    </span>
                    {exportedWebpSize && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300 font-bold border border-slate-700">
                        {(exportedWebpSize / 1024).toFixed(1)} KB
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-center min-h-64">
                  <img
                    src={exportedWebpUrl}
                    alt="Animated Avatar WebP"
                    className="max-h-64 rounded-xl shadow-lg object-contain"
                  />
                </div>
                <a
                  href={exportedWebpUrl}
                  download="avatar_animation.webp"
                  className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-cyan-500 via-teal-400 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-black text-xs rounded-xl shadow-lg transition-all active:scale-95"
                >
                  <Download className="w-4 h-4" />
                  <span>Download .WEBP</span>
                </a>
              </div>
            )}

            {/* GIF View */}
            {activeExportTab === 'gif' && exportedGifUrl && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-amber-300">Animated GIF:</h4>
                  <span className="text-[10px] text-slate-400 font-mono px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700">
                    256 Colors
                  </span>
                </div>
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-center min-h-64">
                  <img
                    src={exportedGifUrl}
                    alt="Animated Avatar GIF"
                    className="max-h-64 rounded-xl shadow-lg object-contain"
                  />
                </div>
                <a
                  href={exportedGifUrl}
                  download="avatar_animation.gif"
                  className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all active:scale-95"
                >
                  <Download className="w-4 h-4" />
                  <span>Download .GIF</span>
                </a>
              </div>
            )}

            {/* Sprite Sheet View */}
            {activeExportTab === 'sprite' && exportedSpriteUrl && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-purple-300">Sprite Sheet (PNG Strip):</h4>
                <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 overflow-x-auto flex items-center">
                  <img
                    src={exportedSpriteUrl}
                    alt="Sprite Sheet"
                    className="max-h-32 rounded shadow"
                  />
                </div>
                <a
                  href={exportedSpriteUrl}
                  download="avatar_spritesheet.png"
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white font-extrabold text-xs rounded-xl shadow-lg transition-all active:scale-95"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Sprite Sheet PNG</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Loading overlay for export */}
      {isExporting && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn text-white space-y-3">
          <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
          <p className="text-sm font-bold text-cyan-200">{exportProgressText}</p>
        </div>
      )}
    </div>
  );
};
