import React, { useState, useEffect, useMemo } from 'react';
import {
  PicrewMakerPreset,
  CharacterState,
  SavedCreation,
  PartTransform,
  AssetItem,
  ColorOption,
  PreviewQuality,
  AnimationExportContext,
  AnimationKeyframe,
  AnimationMode,
  TweenEasing,
} from './types';
import { DEFAULT_MAKER_PRESET, DEFAULT_COLORS } from './data/defaultPreset';
import { getCategoryPalette } from './utils/imageUtils';
import { useCharacterHistory } from './hooks/useCharacterHistory';
import { Navbar } from './components/Navbar';
import { CanvasPreview } from './components/CanvasPreview';
import { CategoryNav } from './components/CategoryNav';
import { ColorSwatches } from './components/ColorSwatches';
import { ItemGrid } from './components/ItemGrid';
import { TransformControls } from './components/TransformControls';
import { PivotControls } from './components/PivotControls';
import { MultiTransformControls, MultiTransformDelta } from './components/MultiTransformControls';
import { RandomizeModal } from './components/RandomizeModal';
import { FinishModal } from './components/FinishModal';
import { HelpModal } from './components/HelpModal';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { CreatorStudio } from './components/CreatorStudio/CreatorStudio';
import { PersonalGallery } from './components/PersonalGallery';
import { AnimationMaker } from './components/AnimationMaker/AnimationMaker';

// Initialize default character state from preset
const createInitialCharacterState = (preset: PicrewMakerPreset): CharacterState => {
  const selections: CharacterState['selections'] = {};

  (preset?.categories || DEFAULT_MAKER_PRESET.categories).forEach(cat => {
    const items = (preset?.items || DEFAULT_MAKER_PRESET.items).filter(i => i.categoryId === cat.id);
    const colors = getCategoryPalette(preset, cat.id);

    // Select first item or null
    const firstItem = items[0];
    const firstColor = colors[0];

    selections[cat.id] = {
      itemId: firstItem ? firstItem.id : null,
      colorId: firstColor ? firstColor.id : (cat.defaultColorId || 'skin-1'),
      transform: {
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        spacing: 0,
        flipX: false,
      },
    };
  });

  return {
    selections,
    backgroundColor: '#F7D6B3',
    backgroundPattern: 'solid',
  };
};

export function App() {
  // Load saved preset from localStorage or default
  const [preset, setPreset] = useState<PicrewMakerPreset>(() => {
    const local = localStorage.getItem('picrew_preset');
    if (local) {
      try {
        const parsed = JSON.parse(local);
        const mergedCategories = DEFAULT_MAKER_PRESET.categories.map(defCat => {
          const found = parsed.categories?.find((c: any) => c.id === defCat.id);
          return found
            ? { ...defCat, ...found, allowColoring: defCat.allowColoring }
            : defCat;
        });
        const mergedPalettes = { ...DEFAULT_COLORS, ...parsed.palettes };
        return {
          ...DEFAULT_MAKER_PRESET,
          ...parsed,
          categories: mergedCategories,
          palettes: mergedPalettes,
        };
      } catch (e) {
        // fallback
      }
    }
    return DEFAULT_MAKER_PRESET;
  });

  // Character selection state with Undo / Redo history state management
  const initialCharState = useMemo(() => createInitialCharacterState(preset), []);
  const {
    characterState,
    setCharacterState,
    resetHistory,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useCharacterHistory(initialCharState);

  // Active Category in Dress Up view
  const [activeCategoryId, setActiveCategoryId] = useState<string>('eyes');

  // Navigation tab: 'play' | 'animation' | 'creator' | 'gallery'
  const [activeTab, setActiveTab] = useState<'play' | 'animation' | 'creator' | 'gallery'>('play');

  // Sub-tab view in Dress Up mode: 'items' | 'transform' | 'pivot' | 'multi'
  const [editSubTab, setEditSubTab] = useState<'items' | 'transform' | 'pivot' | 'multi'>('items');

  // Saved creations in Personal Gallery
  const [savedCreations, setSavedCreations] = useState<SavedCreation[]>(() => {
    const local = localStorage.getItem('picrew_creations');
    if (local) {
      try {
        return JSON.parse(local);
      } catch (e) {
        // fallback
      }
    }
    return [];
  });

  // Light Mode theme state
  const [isLightMode, setIsLightMode] = useState<boolean>(() => {
    return localStorage.getItem('picrew_theme') === 'light';
  });

  // Utility states moved from CanvasPreview
  const [xrayMode, setXrayMode] = useState(false);
  const [highlightActiveLayer, setHighlightActiveLayer] = useState(false);
  const [showCheckeredBg, setShowCheckeredBg] = useState(true);
  const [hideControls, setHideControls] = useState(false);
  const [isPanMode, setIsPanMode] = useState(false);
  const [previewRotation, setPreviewRotation] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [previewQuality, setPreviewQuality] = useState<PreviewQuality>(() => {
    return (localStorage.getItem('picrew_preview_quality') as PreviewQuality) || 'high';
  });

  // Save preview quality preference
  useEffect(() => {
    localStorage.setItem('picrew_preview_quality', previewQuality);
  }, [previewQuality]);

  // Save theme preference
  useEffect(() => {
    localStorage.setItem('picrew_theme', isLightMode ? 'light' : 'dark');
    if (isLightMode) {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
  }, [isLightMode]);

  // Modals state
  const [showRandomizeModal, setShowRandomizeModal] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showResetCharacterModal, setShowResetCharacterModal] = useState(false);
  const [animationExportContext, setAnimationExportContext] = useState<AnimationExportContext | null>(null);

  const handleOpenFinishModal = (animParams?: {
    state?: CharacterState;
    keyframes?: AnimationKeyframe[];
    animationMode?: AnimationMode;
    fps?: number;
    loop?: boolean;
    tweenEasing?: TweenEasing;
    tweenInBetweens?: number;
  }) => {
    if (animParams?.state) {
      setCharacterState(animParams.state);
    }
    if (animParams?.keyframes && animParams.keyframes.length > 0) {
      setAnimationExportContext({
        keyframes: animParams.keyframes,
        animationMode: animParams.animationMode || 'keyframe_tween',
        fps: animParams.fps || 8,
        loop: animParams.loop !== false,
        tweenEasing: animParams.tweenEasing || 'ease_in_out',
        tweenInBetweens: animParams.tweenInBetweens ?? 4,
      });
    } else {
      setAnimationExportContext(null);
    }
    setShowFinishModal(true);
  };

  // Save preset to localStorage when modified
  useEffect(() => {
    try {
      localStorage.setItem('picrew_preset', JSON.stringify(preset));
    } catch (e) {
      console.warn('Failed to save preset to localStorage:', e);
    }
  }, [preset]);

  // Save creations to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('picrew_creations', JSON.stringify(savedCreations));
    } catch (e) {
      console.warn('Failed to save creations to localStorage:', e);
    }
  }, [savedCreations]);

  // Active category object
  const activeCategory =
    (preset?.categories && preset.categories.find(c => c.id === activeCategoryId)) ||
    preset?.categories?.[0] ||
    DEFAULT_MAKER_PRESET.categories[0];

  // Active category selection
  const activeSelection = characterState?.selections?.[activeCategoryId] || {
    itemId: null,
    colorId: '',
    transform: { x: 0, y: 0, scale: 1, rotation: 0, spacing: 0, flipX: false },
  };

  // Available items & colors for active category
  const categoryItems = preset.items.filter(i => i.categoryId === activeCategoryId);
  const categoryColors = getCategoryPalette(preset, activeCategoryId);
  const activeColorHex =
    categoryColors.find(c => c.id === activeSelection.colorId)?.hex || '#2D3436';

  // --- Handlers ---
  const handleSelectItem = (itemId: string | null) => {
    setCharacterState(prev => {
      const selections = prev?.selections || {};
      const current = selections[activeCategoryId] || {
        itemId: null,
        colorId: categoryColors[0]?.id || 'c-1',
        transform: { x: 0, y: 0, scale: 1, rotation: 0, spacing: 0, flipX: false },
      };
      return {
        ...(prev || {}),
        backgroundColor: prev?.backgroundColor || '#F7D6B3',
        backgroundPattern: prev?.backgroundPattern || 'solid',
        selections: {
          ...selections,
          [activeCategoryId]: {
            ...current,
            itemId,
          },
        },
      };
    });
  };

  const handleSelectColor = (colorId: string) => {
    setCharacterState(prev => {
      const selections = prev?.selections || {};
      const current = selections[activeCategoryId] || {
        itemId: null,
        colorId: '',
        transform: { x: 0, y: 0, scale: 1, rotation: 0, spacing: 0, flipX: false },
      };
      return {
        ...(prev || {}),
        backgroundColor: prev?.backgroundColor || '#F7D6B3',
        backgroundPattern: prev?.backgroundPattern || 'solid',
        selections: {
          ...selections,
          [activeCategoryId]: {
            ...current,
            colorId,
          },
        },
      };
    });
  };

  const handleAddCustomColor = (newColor: ColorOption) => {
    setPreset(prev => {
      const existing = getCategoryPalette(prev, activeCategoryId);
      return {
        ...prev,
        palettes: {
          ...prev.palettes,
          [activeCategoryId]: [...existing, newColor],
        },
      };
    });

    handleSelectColor(newColor.id);
  };

  const handleUpdateCustomColor = (updatedColor: ColorOption) => {
    setPreset(prev => {
      const currentPalette = getCategoryPalette(prev, activeCategoryId);
      const exists = currentPalette.some(c => c.id === updatedColor.id);
      const updatedPalette = exists
        ? currentPalette.map(c => (c.id === updatedColor.id ? updatedColor : c))
        : [...currentPalette, updatedColor];

      return {
        ...prev,
        palettes: {
          ...prev.palettes,
          [activeCategoryId]: updatedPalette,
        },
      };
    });

    handleSelectColor(updatedColor.id);
  };

  const handleRemoveCustomColor = (colorId: string) => {
    setPreset(prev => {
      const currentPalette = getCategoryPalette(prev, activeCategoryId);
      const updatedPalette = currentPalette.filter(c => c.id !== colorId);
      return {
        ...prev,
        palettes: {
          ...prev.palettes,
          [activeCategoryId]: updatedPalette,
        },
      };
    });

    if (activeSelection.colorId === colorId) {
      const currentPalette = getCategoryPalette(preset, activeCategoryId);
      const remaining = currentPalette.filter(c => c.id !== colorId);
      if (remaining.length > 0) {
        handleSelectColor(remaining[0].id);
      }
    }
  };

  const handleChangeTransform = (newTransform: PartTransform) => {
    setCharacterState(prev => {
      const selections = prev?.selections || {};
      const current = selections[activeCategoryId] || {
        itemId: null,
        colorId: '',
        transform: { x: 0, y: 0, scale: 1, rotation: 0, spacing: 0, flipX: false },
      };
      return {
        ...(prev || {}),
        backgroundColor: prev?.backgroundColor || '#F7D6B3',
        backgroundPattern: prev?.backgroundPattern || 'solid',
        selections: {
          ...selections,
          [activeCategoryId]: {
            ...current,
            transform: newTransform,
          },
        },
      };
    });
  };

  const handleResetTransform = () => {
    handleChangeTransform({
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
    });
  };

  // Batch Multi-Layer Transform Handlers
  const handleBatchShiftTransform = (categoryIds: string[], delta: MultiTransformDelta) => {
    if (!categoryIds.length) return;
    setCharacterState(prev => {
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
        ...(prev || {}),
        backgroundColor: prev?.backgroundColor || '#F7D6B3',
        backgroundPattern: prev?.backgroundPattern || 'solid',
        selections,
      };
    });
  };

  const handleBatchResetTransform = (categoryIds: string[]) => {
    if (!categoryIds.length) return;
    setCharacterState(prev => {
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
        ...(prev || {}),
        backgroundColor: prev?.backgroundColor || '#F7D6B3',
        backgroundPattern: prev?.backgroundPattern || 'solid',
        selections,
      };
    });
  };

  // Reset entire character
  const handleResetCharacter = () => {
    setCharacterState(createInitialCharacterState(preset), { discrete: true });
  };

  // Custom Image Upload handler supporting GIF, WebP, PNG, JPG, SVG
  const handleUploadCustomImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = event => {
      const srcDataUrl = event.target?.result as string;
      if (!srcDataUrl) return;

      // Animated (GIF/WebP) or Vector (SVG) or reasonable size: keep original dataUrl directly to preserve animation frames & quality
      const isAnimatedOrVector =
        file.type === 'image/gif' ||
        file.type === 'image/webp' ||
        file.type === 'image/svg+xml' ||
        /\.(gif|webp|svg)$/i.test(file.name) ||
        file.size <= 4 * 1024 * 1024;

      const processDataUrl = (finalUrl: string) => {
        const newItemId = `upload-${Date.now()}`;
        const isPaired = activeCategory?.partType === 'paired';

        const base64Data = finalUrl.includes(';base64,') ? finalUrl.split(';base64,')[1] : finalUrl;
        const formattedCode = `${file.name}|${base64Data}`;

        const imageSvg = formattedCode;
        const leftImageSvg = isPaired ? formattedCode : undefined;
        const rightImageSvg = isPaired ? formattedCode : undefined;

        const newItem: AssetItem = {
          id: newItemId,
          categoryId: activeCategoryId,
          name: file.name.replace(/\.[^/.]+$/, '') || 'Custom Image',
          imageSvg,
          leftImageSvg,
          rightImageSvg,
          isCustomUpload: true,
          thumbnailSvg: `<svg viewBox="0 0 100 100" width="100" height="100"><image href="${finalUrl}" x="5" y="5" width="90" height="90" preserveAspectRatio="xMidYMid meet"/></svg>`,
        };

        setPreset(prev => ({
          ...prev,
          items: [...(prev.items || []), newItem],
        }));

        handleSelectItem(newItemId);
      };

      if (isAnimatedOrVector) {
        processDataUrl(srcDataUrl);
      } else {
        const img = new Image();
        img.onload = () => {
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > MAX_WIDTH || height > MAX_HEIGHT) {
            if (width / height > MAX_WIDTH / MAX_HEIGHT) {
              height = Math.round((height * MAX_WIDTH) / width);
              width = MAX_WIDTH;
            } else {
              width = Math.round((width * MAX_HEIGHT) / height);
              height = MAX_HEIGHT;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            processDataUrl(canvas.toDataURL('image/png'));
          } else {
            processDataUrl(srcDataUrl);
          }
        };

        img.onerror = () => {
          processDataUrl(srcDataUrl);
        };

        img.src = srcDataUrl;
      }
    };
    reader.readAsDataURL(file);
  };

  // --- Randomizer Options ---
  const handleRandomizeAll = () => {
    const newSelections: CharacterState['selections'] = {};

    preset.categories.forEach(cat => {
      const items = preset.items.filter(i => i.categoryId === cat.id);
      const colors = preset.palettes[cat.id] || [];

      let randomItem: AssetItem | null = null;
      if (items.length > 0) {
        // If canRemove is true, 15% chance of none
        if (cat.canRemove && Math.random() < 0.15) {
          randomItem = null;
        } else {
          randomItem = items[Math.floor(Math.random() * items.length)];
        }
      }

      const randomColor = colors.length > 0 ? colors[Math.floor(Math.random() * colors.length)] : null;

      newSelections[cat.id] = {
        itemId: randomItem ? randomItem.id : null,
        colorId: randomColor ? randomColor.id : '',
        transform: {
          x: 0,
          y: 0,
          scale: 1,
          rotation: 0,
          spacing: 0,
          flipX: false,
        },
      };
    });

    setCharacterState(
      prev => ({
        ...(prev || {}),
        backgroundColor: prev?.backgroundColor || '#F7D6B3',
        backgroundPattern: prev?.backgroundPattern || 'solid',
        selections: newSelections,
      }),
      { discrete: true }
    );
  };

  const handleRandomizeColors = () => {
    setCharacterState(
      prev => {
        const selections = prev?.selections || {};
        const updated: CharacterState['selections'] = { ...selections };

        preset.categories.forEach(cat => {
          const colors = preset.palettes[cat.id] || [];
          if (colors.length > 0) {
            const randomColor = colors[Math.floor(Math.random() * colors.length)];
            if (updated[cat.id]) {
              updated[cat.id] = {
                ...updated[cat.id],
                colorId: randomColor.id,
              };
            }
          }
        });

        return {
          ...(prev || {}),
          backgroundColor: prev?.backgroundColor || '#F7D6B3',
          backgroundPattern: prev?.backgroundPattern || 'solid',
          selections: updated,
        };
      },
      { discrete: true }
    );
  };

  const handleRandomizeAssets = () => {
    setCharacterState(
      prev => {
        const selections = prev?.selections || {};
        const updated: CharacterState['selections'] = { ...selections };

        preset.categories.forEach(cat => {
          const items = preset.items.filter(i => i.categoryId === cat.id);
          if (items.length > 0) {
            const randomItem = items[Math.floor(Math.random() * items.length)];
            if (updated[cat.id]) {
              updated[cat.id] = {
                ...updated[cat.id],
                itemId: randomItem.id,
              };
            }
          }
        });

        return {
          ...(prev || {}),
          backgroundColor: prev?.backgroundColor || '#F7D6B3',
          backgroundPattern: prev?.backgroundPattern || 'solid',
          selections: updated,
        };
      },
      { discrete: true }
    );
  };

  // Save to gallery
  const handleSaveToGallery = (creation: SavedCreation) => {
    setSavedCreations(prev => [creation, ...prev]);
  };

  const handleDeleteCreation = (id: string) => {
    setSavedCreations(prev => prev.filter(c => c.id !== id));
  };

  const handleLoadCreationToEditor = (creation: SavedCreation) => {
    resetHistory(creation.state);
    setActiveTab('play');
  };

  return (
    <div className={`h-screen h-[100dvh] w-screen overflow-hidden overscroll-none touch-none bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-pink-500 selection:text-white transition-colors duration-200 ${isLightMode ? 'light-theme' : ''}`}>
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenFinishModal={() => {
          setAnimationExportContext(null);
          setShowFinishModal(true);
        }}
        onOpenRandomizeModal={() => setShowRandomizeModal(true)}
        savedCount={savedCreations.length}
        isLightMode={isLightMode}
        onToggleTheme={() => setIsLightMode(prev => !prev)}
        onReset={() => setShowResetCharacterModal(true)}
        xrayMode={xrayMode}
        setXrayMode={setXrayMode}
        highlightActiveLayer={highlightActiveLayer}
        setHighlightActiveLayer={setHighlightActiveLayer}
        showCheckeredBg={showCheckeredBg}
        setShowCheckeredBg={setShowCheckeredBg}
        hideControls={hideControls}
        setHideControls={setHideControls}
        onOpenHelpModal={() => setShowHelpModal(true)}
        isPanMode={isPanMode}
        setIsPanMode={setIsPanMode}
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 w-full max-w-7xl mx-auto p-1.5 sm:p-4 overflow-hidden">
        {/* TAB 1: DRESS UP MAKER */}
        {activeTab === 'play' && (
          <div className="flex flex-col lg:grid lg:grid-cols-12 gap-2 sm:gap-3 lg:gap-6 h-full min-h-0 overflow-hidden">
            {/* Top / Left Column: Fixed Avatar Preview (Never scrolls away!) */}
            <div className="lg:col-span-5 flex-shrink-0 bg-slate-950/90 border-b lg:border-b-0 border-slate-800/80 p-1 sm:p-2 flex items-center justify-center lg:sticky lg:top-20 z-20 rounded-2xl lg:rounded-none">
              <div className="w-full max-w-[360px] sm:max-w-[400px] lg:max-w-[420px]">
                <CanvasPreview
                  preset={preset}
                  state={characterState}
                  activeCategory={activeCategory}
                  onOpenFinishModal={() => {
                    setAnimationExportContext(null);
                    setShowFinishModal(true);
                  }}
                  onOpenRandomizeModal={() => setShowRandomizeModal(true)}
                  onOpenHelpModal={() => setShowHelpModal(true)}
                  onSaveToGallery={handleSaveToGallery}
                  xrayMode={xrayMode}
                  highlightActiveLayer={highlightActiveLayer}
                  showCheckeredBg={showCheckeredBg}
                  hideControls={hideControls}
                  isPanMode={isPanMode}
                  setIsPanMode={setIsPanMode}
                  previewRotation={previewRotation}
                  setPreviewRotation={setPreviewRotation}
                  zoomLevel={zoomLevel}
                  setZoomLevel={setZoomLevel}
                  panOffset={panOffset}
                  setPanOffset={setPanOffset}
                  previewQuality={previewQuality}
                  setPreviewQuality={setPreviewQuality}
                  editSubTab={editSubTab}
                  onChangeTransform={handleChangeTransform}
                  onUndo={undo}
                  onRedo={redo}
                  canUndo={canUndo}
                  canRedo={canRedo}
                />
              </div>
            </div>

            {/* Bottom / Right Column: Editing Suite */}
            <div className="lg:col-span-7 flex flex-col flex-1 min-h-0 overflow-hidden">
              {/* STILL Category Navigation Bar - Pinned at top! Never scrolls away! */}
              <div className="flex-shrink-0 z-20 bg-slate-950 pb-1.5 border-b border-slate-800/80">
                <CategoryNav
                  categories={preset.categories}
                  activeCategoryId={activeCategoryId}
                  onSelectCategory={setActiveCategoryId}
                />
              </div>

              {/* Independently Scrollable Item Grid, Color Swatches & Transform Controls */}
              <div className="flex-1 min-h-0 overflow-y-auto pt-2.5 p-1 sm:p-2 flex flex-col gap-3 custom-scrollbar overscroll-contain touch-pan-y">
                {/* Color swatches palette */}
              <ColorSwatches
                category={activeCategory}
                colors={categoryColors}
                selectedColorId={activeSelection.colorId}
                onSelectColor={handleSelectColor}
                onAddCustomColor={handleAddCustomColor}
                onUpdateCustomColor={handleUpdateCustomColor}
                onRemoveCustomColor={handleRemoveCustomColor}
              />

              {/* Sub-tab view mode toggles for Items vs Position/Alignment vs Move Multiple */}
              <div className="flex items-center justify-between bg-slate-900/90 py-1 px-2 rounded-xl border border-slate-800 shadow-sm text-xs font-semibold">
                <span className="text-slate-400 text-[11px] font-medium hidden sm:inline px-2 flex-shrink-0">
                  Control View:
                </span>
                <div className="flex items-center gap-1 w-full flex-1 overflow-x-auto no-scrollbar scroll-smooth whitespace-nowrap justify-start sm:justify-end">
                  <button
                    onClick={() => setEditSubTab('items')}
                    title="View Item Picker Grid"
                    className={`flex-shrink-0 px-2.5 py-1 rounded-lg transition-all text-[11px] font-bold flex items-center gap-1.5 ${
                      editSubTab === 'items'
                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/20'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-slate-700/50'
                    }`}
                  >
                    <span>🧩 Items</span>
                  </button>
                  <button
                    onClick={() => setEditSubTab('transform')}
                    title="View Position, Scale & Spacing Controls for current layer"
                    className={`flex-shrink-0 px-2.5 py-1 rounded-lg transition-all text-[11px] font-bold flex items-center gap-1.5 ${
                      editSubTab === 'transform'
                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/20'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-slate-700/50'
                    }`}
                  >
                    <span>🎯 Move & Scale</span>
                  </button>
                  <button
                    onClick={() => setEditSubTab('pivot')}
                    title="View Pivot Point & Rotation Anchor Controls"
                    className={`flex-shrink-0 px-2.5 py-1 rounded-lg transition-all text-[11px] font-bold flex items-center gap-1.5 ${
                      editSubTab === 'pivot'
                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/20'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-slate-700/50'
                    }`}
                  >
                    <span>📍 Pivot</span>
                  </button>
                  <button
                    onClick={() => setEditSubTab('multi')}
                    title="Select and move or transform multiple layers at once"
                    className={`flex-shrink-0 px-2.5 py-1 rounded-lg transition-all text-[11px] font-bold flex items-center gap-1.5 ${
                      editSubTab === 'multi'
                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/20'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-slate-700/50'
                    }`}
                  >
                    <span>📦 Move multiple</span>
                  </button>
                </div>
              </div>

              {/* Item Assets Grid */}
              {editSubTab === 'items' && (
                <ItemGrid
                  category={activeCategory}
                  items={categoryItems}
                  selectedItemId={activeSelection.itemId}
                  selectedColorHex={activeColorHex}
                  onSelectItem={handleSelectItem}
                  onUploadCustomImage={handleUploadCustomImage}
                />
              )}

              {/* Alignment & Transformation Controls */}
              {editSubTab === 'transform' && (
                <TransformControls
                  category={activeCategory}
                  transform={activeSelection.transform}
                  onChangeTransform={handleChangeTransform}
                  onResetTransform={handleResetTransform}
                />
              )}

              {/* Pivot Point & Rotation Anchor Controls */}
              {editSubTab === 'pivot' && (
                <PivotControls
                  category={activeCategory}
                  transform={activeSelection.transform}
                  onChangeTransform={handleChangeTransform}
                  onResetPivot={() =>
                    handleChangeTransform({
                      ...activeSelection.transform,
                      pivotX: 0,
                      pivotY: 0,
                    })
                  }
                />
              )}

              {/* Move & Scale Multiple Layers Controls */}
              {editSubTab === 'multi' && (
                <MultiTransformControls
                  preset={preset}
                  characterState={characterState}
                  onBatchShiftTransform={handleBatchShiftTransform}
                  onBatchResetTransform={handleBatchResetTransform}
                  onSelectCategory={(catId) => setActiveCategoryId(catId)}
                />
              )}
            </div>
          </div>
        </div>
      )}
 
        {/* TAB 2: ANIMATION MAKER */}
        {activeTab === 'animation' && (
          <div className="h-full min-h-0 overflow-hidden">
            <AnimationMaker
              preset={preset}
              currentAvatarState={characterState}
              onApplyAvatarStateToPlay={(state) => setCharacterState(state)}
              onOpenFinishModal={handleOpenFinishModal}
              showCheckeredBg={showCheckeredBg}
              hideControls={hideControls}
              isPanMode={isPanMode}
              setIsPanMode={setIsPanMode}
              previewRotation={previewRotation}
              setPreviewRotation={setPreviewRotation}
              zoomLevel={zoomLevel}
              setZoomLevel={setZoomLevel}
              panOffset={panOffset}
              setPanOffset={setPanOffset}
              xrayMode={xrayMode}
              highlightActiveLayer={highlightActiveLayer}
              previewQuality={previewQuality}
              setPreviewQuality={setPreviewQuality}
            />
          </div>
        )}

        {/* TAB 3: DEVELOPER STUDIO */}
        {activeTab === 'creator' && (
          <div className="h-full min-h-0 overflow-y-auto custom-scrollbar overscroll-contain touch-pan-y">
            <CreatorStudio
              preset={preset}
              onUpdatePreset={setPreset}
              onResetPresetToDefault={() => setPreset(DEFAULT_MAKER_PRESET)}
              characterState={characterState}
              onUpdateCharacterState={setCharacterState}
            />
          </div>
        )}

        {/* TAB 3: PERSONAL GALLERY */}
        {activeTab === 'gallery' && (
          <div className="h-full min-h-0 overflow-y-auto custom-scrollbar overscroll-contain touch-pan-y">
            <PersonalGallery
              savedCreations={savedCreations}
              onLoadCreationToEditor={handleLoadCreationToEditor}
              onDeleteCreation={handleDeleteCreation}
              onSaveImportedCreation={handleSaveToGallery}
              onStartNewCharacter={() => {
                handleResetCharacter();
                setActiveTab('play');
              }}
            />
          </div>
        )}
      </main>

      {/* Modals */}
      <RandomizeModal
        isOpen={showRandomizeModal}
        onClose={() => setShowRandomizeModal(false)}
        onRandomizeAll={handleRandomizeAll}
        onRandomizeColors={handleRandomizeColors}
        onRandomizeAssets={handleRandomizeAssets}
      />

      <FinishModal
        isOpen={showFinishModal}
        onClose={() => {
          setShowFinishModal(false);
          setAnimationExportContext(null);
        }}
        preset={preset}
        state={characterState}
        onSaveToGallery={handleSaveToGallery}
        animationContext={animationExportContext}
      />

      <HelpModal isOpen={showHelpModal} onClose={() => setShowHelpModal(false)} />

      <ResetConfirmModal
        isOpen={showResetCharacterModal}
        onClose={() => setShowResetCharacterModal(false)}
        onConfirm={handleResetCharacter}
        resetType="character"
      />
    </div>
  );
}

export default App;
