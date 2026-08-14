import React, { useState, useEffect, useMemo } from 'react';
import { PicrewMakerPreset, CharacterState, SavedCreation, PartTransform, AssetItem, ColorOption } from './types';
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
import { RandomizeModal } from './components/RandomizeModal';
import { FinishModal } from './components/FinishModal';
import { HelpModal } from './components/HelpModal';
import { CreatorStudio } from './components/CreatorStudio/CreatorStudio';
import { PersonalGallery } from './components/PersonalGallery';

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

  // Navigation tab: 'play' | 'creator' | 'gallery'
  const [activeTab, setActiveTab] = useState<'play' | 'creator' | 'gallery'>('play');

  // Sub-tab view in Dress Up mode: 'items' | 'transform' | 'pivot' | 'both'
  const [editSubTab, setEditSubTab] = useState<'items' | 'transform' | 'pivot' | 'both'>('both');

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
      rotation: 0,
      spacing: 0,
      flipX: false,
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

        let imageSvg = `<image href="${finalUrl}" x="100" y="150" width="200" height="200" preserveAspectRatio="xMidYMid meet"/>`;
        let leftImageSvg: string | undefined = undefined;
        let rightImageSvg: string | undefined = undefined;

        if (activeCategoryId === 'background') {
          imageSvg = `<image href="${finalUrl}" x="-100" y="0" width="600" height="400" preserveAspectRatio="xMidYMid slice"/>`;
        } else if (['mouth', 'nose'].includes(activeCategoryId)) {
          imageSvg = `<image href="${finalUrl}" x="175" y="225" width="50" height="50" preserveAspectRatio="xMidYMid meet"/>`;
        } else if (['hair_front', 'hair_back', 'horns'].includes(activeCategoryId)) {
          imageSvg = `<image href="${finalUrl}" x="100" y="100" width="200" height="180" preserveAspectRatio="xMidYMid meet"/>`;
        } else if (['body', 'skin', 'skintone'].includes(activeCategoryId)) {
          imageSvg = `<image href="${finalUrl}" x="50" y="50" width="300" height="400" preserveAspectRatio="xMidYMid meet"/>`;
        } else if (['ears', 'eyes', 'iris', 'eyebrows'].includes(activeCategoryId)) {
          imageSvg = `<image href="${finalUrl}" x="120" y="160" width="160" height="120" preserveAspectRatio="xMidYMid meet"/>`;
        }

        if (isPaired) {
          leftImageSvg = `<image href="${finalUrl}" x="140" y="180" width="50" height="50" preserveAspectRatio="xMidYMid meet"/>`;
          rightImageSvg = `<image href="${finalUrl}" x="210" y="180" width="50" height="50" preserveAspectRatio="xMidYMid meet"/>`;
        }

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
        onOpenFinishModal={() => setShowFinishModal(true)}
        onOpenRandomizeModal={() => setShowRandomizeModal(true)}
        savedCount={savedCreations.length}
        isLightMode={isLightMode}
        onToggleTheme={() => setIsLightMode(prev => !prev)}
        onReset={handleResetCharacter}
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
                  onOpenFinishModal={() => setShowFinishModal(true)}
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

              {/* Sub-tab view mode toggles for Items vs Position/Alignment */}
              <div className="flex items-center justify-between bg-slate-900/90 p-1.5 px-3 rounded-2xl border border-slate-800 shadow-sm text-xs font-semibold">
                <span className="text-slate-400 text-[11px] font-medium hidden xs:inline">
                  Control View:
                </span>
                <div className="flex items-center gap-1 w-full xs:w-auto justify-end">
                  <button
                    onClick={() => setEditSubTab('items')}
                    title="View Item Picker Grid Only"
                    className={`px-3 py-1 rounded-xl transition-all text-[11px] font-bold flex items-center gap-1 ${
                      editSubTab === 'items'
                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/20'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-slate-700/50'
                    }`}
                  >
                    <span>🧩 Items</span>
                  </button>
                  <button
                    onClick={() => setEditSubTab('transform')}
                    title="View Position, Scale & Spacing Controls Only"
                    className={`px-2.5 py-1 rounded-xl transition-all text-[11px] font-bold flex items-center gap-1 ${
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
                    className={`px-2.5 py-1 rounded-xl transition-all text-[11px] font-bold flex items-center gap-1 ${
                      editSubTab === 'pivot'
                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/20'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-slate-700/50'
                    }`}
                  >
                    <span>📍 Pivot</span>
                  </button>
                  <button
                    onClick={() => setEditSubTab('both')}
                    title="View Items and Move & Scale Controls Together"
                    className={`px-2.5 py-1 rounded-xl transition-all text-[11px] font-bold flex items-center gap-1 ${
                      editSubTab === 'both'
                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/20'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-slate-700/50'
                    }`}
                  >
                    <span>👁️ Both</span>
                  </button>
                </div>
              </div>

              {/* Item Assets Grid */}
              {(editSubTab === 'items' || editSubTab === 'both') && (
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
              {(editSubTab === 'transform' || editSubTab === 'both') && (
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
            </div>
          </div>
        </div>
      )}

        {/* TAB 2: DEVELOPER STUDIO */}
        {activeTab === 'creator' && (
          <div className="h-full min-h-0 overflow-y-auto custom-scrollbar overscroll-contain touch-pan-y">
            <CreatorStudio
              preset={preset}
              onUpdatePreset={setPreset}
              onResetPresetToDefault={() => setPreset(DEFAULT_MAKER_PRESET)}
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
        onClose={() => setShowFinishModal(false)}
        preset={preset}
        state={characterState}
        onSaveToGallery={handleSaveToGallery}
      />

      <HelpModal isOpen={showHelpModal} onClose={() => setShowHelpModal(false)} />
    </div>
  );
}

export default App;
