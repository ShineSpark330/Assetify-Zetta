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
} from 'lucide-react';
import { PicrewMakerPreset, CharacterState, AnimationKeyframe, PartSelection, PartTransform } from '../../types';
import {
  renderAvatarSvg,
  exportAnimationToGif,
  exportAnimationToSpriteSheet,
  exportAnimationFramesZip,
  getCategoryPalette,
} from '../../utils/imageUtils';
import { MOTION_PRESETS, MotionPresetDefinition } from './motionPresets';
import { ColorSwatches } from '../ColorSwatches';
import { TransformControls } from '../TransformControls';
import { MultiTransformControls, MultiTransformDelta } from '../MultiTransformControls';
import { ItemGrid } from '../ItemGrid';
import { CategoryNav } from '../CategoryNav';
import { VerticalSlider } from '../CanvasPreview';

interface AnimationMakerProps {
  preset: PicrewMakerPreset;
  currentAvatarState: CharacterState;
  onApplyAvatarStateToPlay?: (state: CharacterState) => void;
  showCheckeredBg?: boolean;
  hideControls?: boolean;
  isPanMode?: boolean;
  setIsPanMode?: (val: boolean) => void;
  previewRotation?: number;
  setPreviewRotation?: (val: number) => void;
  xrayMode?: boolean;
  highlightActiveLayer?: boolean;
}

export const AnimationMaker: React.FC<AnimationMakerProps> = ({
  preset,
  currentAvatarState,
  onApplyAvatarStateToPlay,
  showCheckeredBg = true,
  hideControls = false,
  isPanMode = false,
  setIsPanMode,
  previewRotation = 0,
  setPreviewRotation,
  xrayMode = false,
  highlightActiveLayer = false,
}) => {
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

  // Zoom and Pan states matching CanvasPreview
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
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
  const [exportedGifUrl, setExportedGifUrl] = useState<string | null>(null);
  const [exportedSpriteUrl, setExportedSpriteUrl] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);

  // Copied transform pose clipboard for quick keyframing
  const [copiedPose, setCopiedPose] = useState<Record<string, PartSelection> | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  // Safe active frame accessor
  const currentFrame = keyframes[activeFrameIndex] || keyframes[0];
  const activeCategory = preset.categories.find((c) => c.id === activeCategoryId) || preset.categories[0];
  const activeSelection: PartSelection = currentFrame?.state?.selections?.[activeCategoryId] || {
    itemId: null,
    colorId: 'c1',
    transform: { x: 0, y: 0, scale: 1, rotation: 0, spacing: 0, flipX: false },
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

  // Animation Playback Engine
  const playbackTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isPlaying || keyframes.length <= 1) {
      if (playbackTimerRef.current) clearTimeout(playbackTimerRef.current);
      return;
    }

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
  }, [isPlaying, activeFrameIndex, keyframes, fps, loop]);

  // Total animation duration calculation
  const totalDurationMs = useMemo(() => {
    return keyframes.reduce((acc, kf) => acc + (kf.durationMs || 150), 0);
  }, [keyframes]);

  // SVG Renderings matching CanvasPreview options
  const currentFrameSvg = useMemo(() => {
    if (!currentFrame?.state) return '';
    return renderAvatarSvg(preset, currentFrame.state, {
      activeCategoryId: activeCategory?.id,
      highlightActiveLayer,
      xrayMode,
      transparentBg: false,
    });
  }, [preset, currentFrame, activeCategory, highlightActiveLayer, xrayMode]);

  // Onion skin SVG (previous frame)
  const onionSkinSvg = useMemo(() => {
    if (!onionSkinning || keyframes.length <= 1 || isPlaying) return null;
    const prevIndex = (activeFrameIndex - 1 + keyframes.length) % keyframes.length;
    const prevFrame = keyframes[prevIndex];
    if (!prevFrame?.state) return null;

    return renderAvatarSvg(preset, prevFrame.state, {
      transparentBg: true,
    });
  }, [onionSkinning, keyframes, activeFrameIndex, isPlaying, preset]);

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
    const generated = presetDef.generate(currentFrame.state, preset);
    if (mode === 'replace') {
      setKeyframes(generated);
      setActiveFrameIndex(0);
      setFps(presetDef.fps);
      showToast(`Applied "${presetDef.name}" preset!`);
    } else {
      setKeyframes([...keyframes, ...generated]);
      showToast(`Appended "${presetDef.name}" (${generated.length} frames)!`);
    }
  };

  // Transform changes on active frame
  const handleChangeTransform = (newTf: PartTransform) => {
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
  const handleExportGif = async () => {
    setIsExporting(true);
    setExportProgressText('Rendering frames & encoding GIF...');
    try {
      const res = await exportAnimationToGif(preset, keyframes, {
        width: 400,
        height: 400,
        loop: true,
      });
      setExportedGifUrl(res.url);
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
    setExportProgressText('Generating horizontal sprite sheet PNG...');
    try {
      const res = await exportAnimationToSpriteSheet(preset, keyframes, {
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
    setExportProgressText('Zipping frame sequence PNGs...');
    try {
      await exportAnimationFramesZip(preset, keyframes, 'avatar_anim_sequence', {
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
      version: 1,
      title: 'Picrew Avatar Animation',
      fps,
      loop,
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

              {/* Quick Step Buttons */}
              <div className="flex items-center gap-1 shrink-0">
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
                    className="absolute inset-0 pointer-events-none opacity-30 filter hue-rotate-180 contrast-125 z-0 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:max-w-full [&>svg]:max-h-full [&>svg]:object-contain"
                    style={{
                      transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel / 100}) rotate(${effectiveRotation}deg)`,
                      transformOrigin: 'center center',
                    }}
                    dangerouslySetInnerHTML={{ __html: onionSkinSvg }}
                  />
                )}

                {/* Active Current Frame SVG */}
                <div
                  className="w-full h-full flex items-center justify-center pointer-events-none [&>svg]:w-full [&>svg]:h-full [&>svg]:max-w-full [&>svg]:max-h-full [&>svg]:object-contain z-10"
                  style={{
                    transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel / 100}) rotate(${effectiveRotation}deg)`,
                    transformOrigin: 'center center',
                  }}
                  dangerouslySetInnerHTML={{ __html: currentFrameSvg }}
                />
              </div>

              {/* Indicator Badges for Active Modes */}
              {!hideControls && (
                <>
                  <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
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

              {/* Bottom Floating Control Bar on Canvas: Play/Pause (Left), Loop / Capture (Right) */}
              {!hideControls && (
                <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-auto transition-all animate-fadeIn">
                  {/* Play/Pause Main Action Button */}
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
                    <span className="text-xs">{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>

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

                    {/* Quick Snapshot / Capture Avatar Pose */}
                    <button
                      onClick={handleCaptureFromAvatar}
                      className="w-10 h-10 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold flex items-center justify-center shadow-lg shadow-amber-500/30 border-2 border-amber-300 transition-all hover:scale-105 active:scale-95 shrink-0"
                      title="Capture Avatar Pose as New Frame"
                    >
                      <Camera className="w-5 h-5 text-slate-950" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Attached Playback Toolbar directly under Canvas */}
          <div className="w-full bg-slate-900/90 backdrop-blur-md p-2 sm:p-2.5 rounded-2xl border border-slate-800 shadow-md flex flex-col gap-2">
            {/* Timeline Scrub Slider with Time display */}
            <div className="flex items-center gap-2 w-full px-1">
              <input
                id="timeline-scrub-slider"
                type="range"
                min="0"
                max={Math.max(0, keyframes.length - 1)}
                value={activeFrameIndex}
                onChange={(e) => setActiveFrameIndex(parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <span className="text-[10px] font-mono text-cyan-300 font-bold shrink-0">
                {(currentFrame?.durationMs ? currentFrame.durationMs / 1000 : 0.25).toFixed(2)}s /{' '}
                {(totalDurationMs / 1000).toFixed(2)}s
              </span>
            </div>

            {/* Player Action Buttons */}
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <div className="flex items-center gap-1">
                <button
                  onClick={() =>
                    setActiveFrameIndex((prev) => (prev > 0 ? prev - 1 : keyframes.length - 1))
                  }
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all border border-slate-700 active:scale-95"
                  title="Step Previous Frame"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className={`px-3 py-1.5 rounded-lg font-bold text-xs shadow transition-all active:scale-95 flex items-center gap-1 ${
                    isPlaying
                      ? 'bg-rose-500 text-white'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 font-extrabold'
                  }`}
                >
                  {isPlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>

                <button
                  onClick={() =>
                    setActiveFrameIndex((prev) => (prev < keyframes.length - 1 ? prev + 1 : 0))
                  }
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all border border-slate-700 active:scale-95"
                  title="Step Next Frame"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  id="btn-toggle-onion-skin"
                  onClick={() => setOnionSkinning(!onionSkinning)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1 ${
                    onionSkinning
                      ? 'bg-purple-950/90 border-purple-500 text-purple-300'
                      : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                  title="Toggle Onion Skinning Ghost"
                >
                  <Layers className="w-3 h-3" />
                  <span>Ghost</span>
                </button>

                <button
                  id="btn-toggle-loop"
                  onClick={() => setLoop(!loop)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1 ${
                    loop
                      ? 'bg-cyan-950/90 border-cyan-500 text-cyan-300'
                      : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                  title="Toggle Loop"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{loop ? 'Loop' : 'Once'}</span>
                </button>

                <select
                  id="fps-selector"
                  value={fps}
                  onChange={(e) => setFps(parseInt(e.target.value))}
                  className="bg-slate-800 text-white font-mono font-bold text-[10px] px-1.5 py-1 rounded-lg border border-slate-700 focus:outline-none focus:border-cyan-500 cursor-pointer"
                >
                  <option value="2">2 FPS</option>
                  <option value="4">4 FPS</option>
                  <option value="8">8 FPS</option>
                  <option value="12">12 FPS</option>
                  <option value="16">16 FPS</option>
                  <option value="24">24 FPS</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom / Right Column: Animation Studio Controls */}
      <div className="lg:col-span-7 flex flex-col flex-1 min-h-0 overflow-hidden">
        {/* Top Pinned Studio Navigation Tabs (Never scrolls away!) */}
        <div className="flex-shrink-0 z-20 bg-slate-950 pb-1.5 border-b border-slate-800/80">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth whitespace-nowrap py-0.5">
            <button
              onClick={() => setActiveStudioSection('timeline')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeStudioSection === 'timeline'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 shadow-md shadow-cyan-500/25 font-bold'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>Timeline ({keyframes.length} Frames)</span>
            </button>

            <button
              onClick={() => setActiveStudioSection('presets')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeStudioSection === 'presets'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-md shadow-amber-500/25 font-bold'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>1-Click Presets</span>
            </button>

            <button
              onClick={() => setActiveStudioSection('pose')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeStudioSection === 'pose'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/25 font-bold'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              <span>Pose & Items</span>
            </button>

            <button
              onClick={() => setActiveStudioSection('export')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeStudioSection === 'export'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md shadow-emerald-500/25 font-bold'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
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
          <div className="w-full bg-slate-900/90 backdrop-blur-md p-2 sm:p-3 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-2 shadow-md">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                id="btn-capture-avatar-pose"
                onClick={handleCaptureFromAvatar}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-xs shadow-md shadow-pink-500/20 active:scale-95 transition-all"
                title="Capture currently selected Dress Up avatar items and positions"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Capture Pose</span>
              </button>

              <button
                id="btn-copy-pose"
                onClick={handleCopyPose}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-semibold text-xs border border-slate-700 active:scale-95 transition-all"
                title="Copy current frame's position and scale values"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Pose</span>
              </button>

              <button
                id="btn-paste-pose"
                onClick={handlePastePose}
                disabled={!copiedPose}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-semibold text-xs border border-slate-700 disabled:opacity-40 active:scale-95 transition-all"
                title="Paste copied pose to this keyframe"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Paste Pose</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                id="btn-export-gif"
                onClick={handleExportGif}
                disabled={isExporting}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 active:scale-95 transition-all disabled:opacity-50"
              >
                <Film className="w-3.5 h-3.5" />
                <span>GIF</span>
              </button>

              <button
                id="btn-export-sprite-sheet"
                onClick={handleExportSpriteSheet}
                disabled={isExporting}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs border border-cyan-500/30 active:scale-95 transition-all disabled:opacity-50"
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Sprite</span>
              </button>

              <button
                id="btn-export-zip"
                onClick={handleExportZip}
                disabled={isExporting}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700"
                title="Download all frames in a ZIP package"
              >
                <FileArchive className="w-3.5 h-3.5" />
              </button>

              <button
                id="btn-save-project-json"
                onClick={handleExportProjectJson}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700"
                title="Save Animation Project JSON"
              >
                <Download className="w-3.5 h-3.5" />
              </button>

              <label
                id="btn-load-project-json"
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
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
            <div className="w-full bg-slate-900/90 backdrop-blur-md p-3 sm:p-4 rounded-2xl border border-slate-800 shadow-md flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-xs font-extrabold text-white">
                    Keyframe Sequencer ({keyframes.length} Frames)
                  </h3>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    id="btn-add-frame"
                    onClick={handleAddFrame}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-xs font-bold transition-all active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Frame</span>
                  </button>
                  <button
                    id="btn-duplicate-active-frame"
                    onClick={handleDuplicateFrame}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 transition-all active:scale-95"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicate</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Keyframe Strip */}
              <div className="flex items-stretch gap-3 overflow-x-auto pb-2 pt-1 custom-scrollbar w-full">
                {keyframes.map((kf, index) => {
                  const isActive = index === activeFrameIndex;
                  return (
                    <div
                      key={kf.id || index}
                      id={`timeline-keyframe-card-${index}`}
                      onClick={() => setActiveFrameIndex(index)}
                      className={`shrink-0 w-28 sm:w-32 rounded-2xl p-2.5 flex flex-col justify-between border cursor-pointer transition-all relative select-none ${
                        isActive
                          ? 'bg-cyan-950/60 border-cyan-400 ring-2 ring-cyan-400/30 shadow-lg shadow-cyan-950'
                          : 'bg-slate-950 hover:bg-slate-900 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {/* Header: Index & Controls */}
                      <div className="flex items-center justify-between pb-1 border-b border-slate-800 text-[10px]">
                        <span
                          className={`font-black px-1.5 py-0.5 rounded ${
                            isActive
                              ? 'bg-cyan-500 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          #{index + 1}
                        </span>

                        <div className="flex items-center gap-0.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveFrame(index, 'left');
                            }}
                            disabled={index === 0}
                            className="p-1 hover:text-white text-slate-500 disabled:opacity-20"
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
                            className="p-1 hover:text-white text-slate-500 disabled:opacity-20"
                            title="Move Right"
                          >
                            <ChevronRight className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteFrame(index);
                            }}
                            className="p-1 hover:text-rose-400 text-slate-500"
                            title="Delete Frame"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Thumbnail Preview */}
                      <div className="my-1.5 aspect-square rounded-xl bg-slate-900 border border-slate-800/80 overflow-hidden flex items-center justify-center p-0.5">
                        <div
                          className="w-full h-full scale-100 pointer-events-none"
                          dangerouslySetInnerHTML={{
                            __html: renderAvatarSvg(preset, kf.state, {
                              transparentBg: true,
                              canvasWidth: 300,
                              canvasHeight: 300,
                            }),
                          }}
                        />
                      </div>

                      {/* Frame Duration input */}
                      <div
                        className="flex items-center justify-between pt-1 border-t border-slate-800"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-[9px] text-slate-400">Duration:</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step="10"
                            min="20"
                            max="3000"
                            value={kf.durationMs}
                            onChange={(e) =>
                              handleUpdateDuration(index, parseInt(e.target.value) || 100)
                            }
                            className="w-12 bg-slate-800 text-right text-[10px] font-mono font-bold text-cyan-300 rounded px-1 py-0.5 border border-slate-700 focus:outline-none focus:border-cyan-400"
                          />
                          <span className="text-[9px] text-slate-500 font-mono">ms</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 2: 1-CLICK MOTION PRESETS */}
          {activeStudioSection === 'presets' && (
            <div className="w-full bg-slate-900/90 backdrop-blur-md p-3 sm:p-4 rounded-2xl border border-slate-800 shadow-md flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-white flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>1-Click Motion & Physics Presets</span>
                </h3>
                <span className="text-[10px] text-slate-400">Instant Loops</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {MOTION_PRESETS.map((presetDef) => (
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
                        className="flex-1 py-1 px-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-[10px] shadow transition-all active:scale-95 text-center"
                      >
                        Apply Loop
                      </button>
                      <button
                        id={`btn-apply-append-${presetDef.id}`}
                        onClick={() => handleApplyPreset(presetDef, 'append')}
                        className="py-1 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-semibold border border-slate-700 transition-all active:scale-95"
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
              <h3 className="text-xs font-extrabold text-white flex items-center gap-2">
                <Download className="w-4 h-4 text-emerald-400" />
                <span>Export & Packaging Suite</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Film className="w-4 h-4 text-amber-400" />
                      <span>Animated GIF Image</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Exports high-quality animated GIF looping smoothly with accurate frame timings.
                    </p>
                  </div>
                  <button
                    onClick={handleExportGif}
                    disabled={isExporting}
                    className="w-full py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs rounded-xl shadow transition-all active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>Render & Download GIF</span>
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
                    className="w-full py-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-bold text-xs rounded-xl shadow transition-all active:scale-95 flex items-center justify-center gap-1.5"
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

                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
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
          <div className="bg-slate-900 border-2 border-cyan-500/50 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-white flex flex-col max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Film className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold">Animation Render Ready!</h3>
              </div>
              <button
                onClick={() => setShowExportModal(false)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-all"
              >
                ✕
              </button>
            </div>

            {exportedGifUrl && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-cyan-300">Animated GIF:</h4>
                <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-center">
                  <img
                    src={exportedGifUrl}
                    alt="Animated Avatar GIF"
                    className="max-h-64 rounded-xl shadow-lg"
                  />
                </div>
                <a
                  href={exportedGifUrl}
                  download="avatar_animation.gif"
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download .GIF</span>
                </a>
              </div>
            )}

            {exportedSpriteUrl && (
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <h4 className="text-xs font-bold text-cyan-300">Sprite Sheet (PNG Strip):</h4>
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
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all"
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
