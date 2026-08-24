import React, { useState, useMemo } from 'react';
import { PicrewMakerPreset, PartCategory, AssetItem, ColorOption, CharacterState } from '../../types';
import { ItemInventoryCard } from './ItemInventoryCard';
import { ResetConfirmModal } from '../ResetConfirmModal';
import {
  calculateByteSize,
  formatByteSize,
} from '../../utils/chunkUtils';
import {
  Sliders,
  Layers,
  Image as ImageIcon,
  Palette,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  Download,
  Settings,
  Check,
  Eye,
  EyeOff,
  MoveHorizontal,
  Scissors,
  Copy,
  Sparkles,
  Info,
  RotateCcw,
  Code,
} from 'lucide-react';

interface CreatorStudioProps {
  preset: PicrewMakerPreset;
  onUpdatePreset: (newPreset: PicrewMakerPreset) => void;
  onResetPresetToDefault: () => void;
  characterState?: CharacterState;
  onUpdateCharacterState?: (state: CharacterState) => void;
}

export const CreatorStudio: React.FC<CreatorStudioProps> = ({
  preset,
  onUpdatePreset,
  onResetPresetToDefault,
  characterState,
  onUpdateCharacterState,
}) => {
  const [activeTab, setActiveTab] = useState<'parts' | 'layers' | 'items' | 'colors' | 'export'>('parts');
  const [selectedCatId, setSelectedCatId] = useState<string>(preset.categories[0]?.id || 'eyes');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const activeCategory = preset.categories.find(c => c.id === selectedCatId) || preset.categories[0];

  // Handlers for category updates
  const handleCategoryChange = (updatedCat: PartCategory) => {
    const updatedCats = preset.categories.map(c => (c.id === updatedCat.id ? updatedCat : c));
    onUpdatePreset({ ...preset, categories: updatedCats });
  };

  // Create new category
  const handleCreateCategory = () => {
    const newCatId = `cat-${Date.now()}`;
    const newCategory: PartCategory = {
      id: newCatId,
      name: 'New Category',
      iconName: 'Image',
      partType: 'standard',
      allowColoring: true,
      allowTransform: true,
      allowSpacing: false,
      displayOnMenu: true,
      canRemove: true,
      moveStep: 4,
      moveLimitX: 20,
      moveLimitY: 20,
      spacingStep: 2,
      spacingLimit: 20,
      rotateStep: 5,
      scaleStep: 0.05,
    };
    onUpdatePreset({ ...preset, categories: [...preset.categories, newCategory] });
    setSelectedCatId(newCatId);
  };

  // Delete current category
  const handleDeleteCategory = () => {
    if (preset.categories.length <= 1) {
      return; // Cannot delete the last category
    }
    
    const newCategories = preset.categories
      .filter(c => c.id !== activeCategory.id)
      .map(c => (c.clipToCategoryId === activeCategory.id ? { ...c, clipToCategoryId: undefined } : c));
    const newItems = preset.items.filter(i => i.categoryId !== activeCategory.id);
    const newPalettes = { ...preset.palettes };
    delete newPalettes[activeCategory.id];

    onUpdatePreset({
      ...preset,
      categories: newCategories,
      items: newItems,
      palettes: newPalettes,
    });
    setSelectedCatId(newCategories[0].id);
    setShowDeleteConfirm(false);
  };

  // Move category display Z-index order
  const handleMoveCategoryOrder = (realIndex: number, direction: 'front' | 'back') => {
    const newCats = [...preset.categories];
    const targetIndex = direction === 'front' ? realIndex + 1 : realIndex - 1;
    if (targetIndex < 0 || targetIndex >= newCats.length) return;

    const temp = newCats[realIndex];
    newCats[realIndex] = newCats[targetIndex];
    newCats[targetIndex] = temp;

    // Auto-sanitize clipping targets: each category can ONLY clip to categories strictly beneath it in Z-index display order
    const sanitizedCats = newCats.map((cat, idx) => {
      if (!cat.clipToCategoryId) return cat;
      const targetIdx = newCats.findIndex(c => c.id === cat.clipToCategoryId);
      if (targetIdx === -1 || targetIdx >= idx) {
        // Target is invalid or now at/above this category
        return { ...cat, clipToCategoryId: undefined };
      }
      return cat;
    });

    onUpdatePreset({ ...preset, categories: sanitizedCats });
  };

  // Add new item to category
  const handleAddItem = () => {
    const newItem: AssetItem = {
      id: `${selectedCatId}-item-${Date.now()}`,
      categoryId: selectedCatId,
      name: `New ${activeCategory.name} ${preset.items.filter(i => i.categoryId === selectedCatId).length + 1}`,
      imageSvg: activeCategory.partType === 'standard' ? `<circle cx="200" cy="250" r="30" fill="VAR_COLOR"/>` : undefined,
      leftImageSvg: activeCategory.partType === 'paired' ? `<circle cx="165" cy="205" r="10" fill="VAR_COLOR"/>` : undefined,
      rightImageSvg: activeCategory.partType === 'paired' ? `<circle cx="235" cy="205" r="10" fill="VAR_COLOR"/>` : undefined,
    };

    onUpdatePreset({ ...preset, items: [...preset.items, newItem] });
  };

  // Delete item
  const handleDeleteItem = (itemId: string) => {
    onUpdatePreset({
      ...preset,
      items: preset.items.filter(i => i.id !== itemId),
    });
  };

  // Add new color swatch
  const handleAddColor = (catId: string, hex: string) => {
    const currentColors = preset.palettes[catId] || [];
    const newColor: ColorOption = {
      id: `${catId}-c-${Date.now()}`,
      hex,
      name: `Custom ${hex}`,
    };
    onUpdatePreset({
      ...preset,
      palettes: {
        ...preset.palettes,
        [catId]: [...currentColors, newColor],
      },
    });
  };

  // Export full maker preset JSON with selections, move/scale/pivot transforms, and move multiple
  const [downloadingPresetJson, setDownloadingPresetJson] = useState(false);
  const [importStatus, setImportStatus] = useState<{ success: boolean; message: string } | null>(null);

  // Construct complete export payload containing preset config, selected items, move/scale/pivot transforms, and move multiple
  const exportPayload = useMemo((): PicrewMakerPreset => {
    const selectedItems: Record<string, string | null> = {};
    const selectedColors: Record<string, string> = {};
    const transforms: Record<string, any> = {};

    (preset.categories || []).forEach(cat => {
      const sel = characterState?.selections?.[cat.id];
      selectedItems[cat.id] = sel?.itemId ?? null;
      selectedColors[cat.id] = sel?.colorId ?? (cat.defaultColorId || preset.palettes?.[cat.id]?.[0]?.id || 'skin-1');
      transforms[cat.id] = {
        x: sel?.transform?.x ?? 0,
        y: sel?.transform?.y ?? 0,
        scale: sel?.transform?.scale ?? 1,
        ...(sel?.transform?.scaleX !== undefined ? { scaleX: sel.transform.scaleX } : {}),
        ...(sel?.transform?.scaleY !== undefined ? { scaleY: sel.transform.scaleY } : {}),
        pivotX: sel?.transform?.pivotX ?? 0,
        pivotY: sel?.transform?.pivotY ?? 0,
        rotation: sel?.transform?.rotation ?? 0,
        ...(sel?.transform?.symmetricRotation !== undefined ? { symmetricRotation: sel.transform.symmetricRotation } : {}),
        spacing: sel?.transform?.spacing ?? 0,
        flipX: sel?.transform?.flipX ?? false,
        ...(sel?.transform?.flipY !== undefined ? { flipY: sel.transform.flipY } : {}),
        ...(sel?.transform?.skewX !== undefined ? { skewX: sel.transform.skewX } : {}),
        ...(sel?.transform?.skewY !== undefined ? { skewY: sel.transform.skewY } : {}),
      };
    });

    const equippedCatIds = Object.keys(selectedItems).filter(id => selectedItems[id] !== null);

    const moveMultiple = {
      selectedCategoryIds: equippedCatIds.length > 0 ? equippedCatIds : (preset.categories || []).map(c => c.id),
      categoryTransforms: transforms,
    };

    return {
      ...preset,
      selectedItems,
      selectedColors,
      transforms,
      moveMultiple,
      characterState: characterState || {
        selections: {},
        backgroundColor: '#F7D6B3',
        backgroundPattern: 'solid',
      },
      defaultCharacterState: characterState || {
        selections: {},
        backgroundColor: '#F7D6B3',
        backgroundPattern: 'solid',
      },
    };
  }, [preset, characterState]);

  const presetJsonString = useMemo(() => JSON.stringify(exportPayload, null, 2), [exportPayload]);
  const presetByteCount = useMemo(() => calculateByteSize(presetJsonString), [presetJsonString]);

  const handleExportPresetJson = () => {
    try {
      setDownloadingPresetJson(true);
      const jsonStr = JSON.stringify(exportPayload, null, 2);
      const filename = `picrew_maker_preset_${preset.id || 'custom'}.json`;

      // Try Blob download
      try {
        const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = filename;
        a.setAttribute('target', '_self');
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          if (document.body.contains(a)) {
            document.body.removeChild(a);
          }
          URL.revokeObjectURL(url);
        }, 2000);
      } catch {
        // Data URI Fallback
        const encodedData = 'data:application/json;charset=utf-8,' + encodeURIComponent(jsonStr);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = encodedData;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          if (document.body.contains(a)) {
            document.body.removeChild(a);
          }
        }, 2000);
      }

      setTimeout(() => setDownloadingPresetJson(false), 1500);
    } catch (err) {
      console.error('Download error:', err);
      setDownloadingPresetJson(false);
    }
  };

  // Import maker preset JSON file
  const handleImportPresetFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setImportStatus(null);
    const file = files[0];

    const reader = new FileReader();
    reader.onload = event => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (imported.categories && imported.items) {
          onUpdatePreset(imported);

          // Restore character state with selected items, move/scale/pivot transforms, and colors
          if (imported.characterState?.selections) {
            onUpdateCharacterState?.(imported.characterState);
          } else if (imported.defaultCharacterState?.selections) {
            onUpdateCharacterState?.(imported.defaultCharacterState);
          } else if (imported.selectedItems || imported.transforms) {
            const reconstructedSelections: Record<string, any> = {};
            (imported.categories || []).forEach((cat: PartCategory) => {
              reconstructedSelections[cat.id] = {
                itemId: imported.selectedItems?.[cat.id] ?? null,
                colorId: imported.selectedColors?.[cat.id] ?? (cat.defaultColorId || 'skin-1'),
                transform: imported.transforms?.[cat.id] || {
                  x: 0,
                  y: 0,
                  scale: 1,
                  rotation: 0,
                  spacing: 0,
                  flipX: false,
                  pivotX: 0,
                  pivotY: 0,
                },
              };
            });
            onUpdateCharacterState?.({
              selections: reconstructedSelections,
              backgroundColor: imported.backgroundColor || '#F7D6B3',
              backgroundPattern: imported.backgroundPattern || 'solid',
            });
          }

          setImportStatus({ success: true, message: `Successfully loaded preset "${imported.title || file.name}" with selected items & transforms!` });
        } else {
          setImportStatus({ success: false, message: 'Invalid preset format: missing categories or items.' });
        }
      } catch {
        setImportStatus({ success: false, message: 'Invalid JSON file syntax. Please select a valid .json file.' });
      }
    };
    reader.readAsText(file);
    // Reset file input value so same file can be re-selected if needed
    e.target.value = '';
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-4 bg-slate-900 border border-slate-800 rounded-3xl text-white shadow-2xl">
      {/* Developer Mode Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-amber-400" />
            <h2 className="text-xl font-bold tracking-tight">Picrew Developer Studio</h2>
            <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
              Creator Mode
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Configure parts, standard vs L-R paired alignment, display z-index layers, and custom color swatches.
          </p>
        </div>

        <button
          id="btn-reset-studio-default"
          onClick={() => setShowResetConfirm(true)}
          className="text-xs text-rose-400 hover:text-rose-300 font-semibold bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-xl border border-slate-700 transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Studio to Default</span>
        </button>
      </div>

      {/* Developer Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mb-6 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
        <button
          onClick={() => setActiveTab('parts')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'parts'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Sliders className="w-4 h-4" />
          Part Settings
        </button>

        <button
          onClick={() => setActiveTab('layers')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'layers'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Layers className="w-4 h-4" />
          Layer Display Order (Z-Index)
        </button>

        <button
          onClick={() => setActiveTab('items')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'items'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          Item Inventory
        </button>

        <button
          onClick={() => setActiveTab('colors')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'colors'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Palette className="w-4 h-4" />
          Color Palettes
        </button>

        <button
          onClick={() => setActiveTab('export')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'export'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Download className="w-4 h-4" />
          Preset Import / Export
        </button>
      </div>

      {/* Category selector row for Part, Item, and Color tabs */}
      {['parts', 'items', 'colors'].includes(activeTab) && (
        <div className="mb-6 flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          <span className="text-xs font-semibold text-slate-400">Category:</span>
          {preset.categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCatId(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                selectedCatId === cat.id
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {cat.name}
            </button>
          ))}
          <button
            onClick={handleCreateCategory}
            title="Create New Category"
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-300 hover:bg-emerald-500 hover:text-white flex items-center justify-center transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: PART SETTINGS */}
      {activeTab === 'parts' && activeCategory && (() => {
        const currentCatIndex = preset.categories.findIndex(c => c.id === activeCategory.id);
        const underlyingCategories = preset.categories.slice(0, currentCatIndex);
        const isLowestLayer = currentCatIndex === 0;

        const currentClipTarget = activeCategory.clipToCategoryId
          ? preset.categories.find(c => c.id === activeCategory.clipToCategoryId)
          : null;

        // Check if target category is itself clipped (for chained clipping indicator)
        const targetClipTarget = currentClipTarget?.clipToCategoryId
          ? preset.categories.find(c => c.id === currentClipTarget.clipToCategoryId)
          : null;

        return (
          <div className="bg-slate-950 p-4 sm:p-6 rounded-2xl border border-slate-800 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column: Category Name, Type & Toggles */}
              <div className="space-y-4">
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Category Name:
                    </label>
                    <input
                      type="text"
                      value={activeCategory.name}
                      onChange={(e) =>
                        handleCategoryChange({ ...activeCategory, name: e.target.value })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white font-semibold"
                    />
                  </div>
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    title="Delete Category"
                    disabled={preset.categories.length <= 1}
                    className="p-2.5 bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-500 border border-rose-500/20 rounded-xl transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Part Type: Standard vs L-R Paired */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Part Layering Type:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() =>
                        handleCategoryChange({ ...activeCategory, partType: 'standard' })
                      }
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                        activeCategory.partType === 'standard'
                          ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
                          : 'bg-slate-900 text-slate-400 border-slate-800'
                      }`}
                    >
                      Standard (1 Layer)
                    </button>

                    <button
                      onClick={() =>
                        handleCategoryChange({ ...activeCategory, partType: 'paired' })
                      }
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                        activeCategory.partType === 'paired'
                          ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
                          : 'bg-slate-900 text-slate-400 border-slate-800'
                      }`}
                    >
                      L-R Paired (e.g. 2 Eyes / Wings)
                    </button>
                  </div>
                </div>

                {/* Toggles */}
                <div className="space-y-2 pt-2">
                  <label className="flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-slate-800 cursor-pointer">
                    <span className="text-xs font-semibold text-slate-200">
                      Display in Player Navigation Menu
                    </span>
                    <input
                      type="checkbox"
                      checked={activeCategory.displayOnMenu}
                      onChange={(e) =>
                        handleCategoryChange({ ...activeCategory, displayOnMenu: e.target.checked })
                      }
                      className="w-4 h-4 accent-pink-500 rounded"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-slate-800 cursor-pointer">
                    <span className="text-xs font-semibold text-slate-200">
                      Allow "None / Remove Item" Option
                    </span>
                    <input
                      type="checkbox"
                      checked={activeCategory.canRemove}
                      onChange={(e) =>
                        handleCategoryChange({ ...activeCategory, canRemove: e.target.checked })
                      }
                      className="w-4 h-4 accent-pink-500 rounded"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-slate-800 cursor-pointer">
                    <span className="text-xs font-semibold text-slate-200">
                      Allow Position & Alignment Transformations
                    </span>
                    <input
                      type="checkbox"
                      checked={activeCategory.allowTransform}
                      onChange={(e) =>
                        handleCategoryChange({ ...activeCategory, allowTransform: e.target.checked })
                      }
                      className="w-4 h-4 accent-pink-500 rounded"
                    />
                  </label>

                  {activeCategory.partType === 'paired' && (
                    <label className="flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-amber-500/30 cursor-pointer">
                      <div className="flex flex-col">
                        <span className="text-xs font-semibold text-amber-300">
                          Allow Inward / Outward Spacing
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Enables horizontal spacing adjustment between paired L-R layers
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={activeCategory.allowSpacing !== false}
                        onChange={(e) =>
                          handleCategoryChange({ ...activeCategory, allowSpacing: e.target.checked })
                        }
                        className="w-4 h-4 accent-amber-500 rounded"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Right Column: Layer Clipping Mask Configuration */}
              <div className="space-y-4">
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4.5 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-pink-500/10 text-pink-400 border border-pink-500/20">
                        <Scissors className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          Layer Clipping Mask
                          <span className="text-[10px] bg-pink-500/20 text-pink-300 px-2 py-0.5 rounded-full font-mono font-bold">
                            Z-Layer Clipping
                          </span>
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Clip this category's graphics to the silhouette of an underlying layer.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Clipping Option Selector */}
                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-slate-300">
                          Clip onto Category / Layer:
                        </label>
                        <span className="text-[10px] font-mono text-slate-400">
                          Layer Z-Index: #{currentCatIndex + 1} of {preset.categories.length}
                        </span>
                      </div>

                      {isLowestLayer ? (
                        <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-slate-400 space-y-2">
                          <div className="flex items-center gap-2 text-slate-200 font-bold">
                            <Info className="w-4 h-4 text-amber-400 shrink-0" />
                            <span>Lowest Layer (Base Z-Index)</span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            <strong className="text-pink-300">{activeCategory.name}</strong> is the lowest layer (Layer #1) in the Z-Index display order. Layers can only clip onto layers <strong className="text-slate-200">underneath</strong> them. Since nothing is under this layer, clipping is unavailable.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <select
                            value={activeCategory.clipToCategoryId || ''}
                            onChange={(e) => {
                              const val = e.target.value || undefined;
                              handleCategoryChange({
                                ...activeCategory,
                                clipToCategoryId: val,
                              });
                            }}
                            className="w-full bg-slate-950 border border-slate-700 hover:border-pink-500/50 focus:border-pink-500 rounded-xl px-3 py-2.5 text-xs text-white font-semibold transition-colors outline-none cursor-pointer"
                          >
                            <option value="">None (Default - No Clipping Mask)</option>
                            {underlyingCategories
                              .map((cat, idx) => ({ cat, realIdx: idx }))
                              .reverse()
                              .map(({ cat, realIdx }) => (
                                <option key={cat.id} value={cat.id}>
                                  ↳ Clip onto: {cat.name} (Z-Layer #{realIdx + 1})
                                </option>
                              ))}
                          </select>

                          <p className="text-[10px] text-slate-400 leading-relaxed">
                            💡 Each category can only clip those who are <strong className="text-pink-400">under it</strong> based on Z-layer display. Supports infinite chained clipping!
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Active Clipping Status Badge */}
                    {currentClipTarget && (
                      <div className="p-3.5 bg-gradient-to-r from-pink-500/10 to-rose-500/10 border border-pink-500/30 rounded-xl space-y-2.5 shadow-sm">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse" />
                            <span className="text-xs font-bold text-pink-300">
                              Active Clipping Mask Applied
                            </span>
                          </div>

                          <button
                            onClick={() =>
                              handleCategoryChange({ ...activeCategory, clipToCategoryId: undefined })
                            }
                            className="text-[11px] text-slate-400 hover:text-rose-300 underline font-semibold transition-colors"
                          >
                            Clear Clipping
                          </button>
                        </div>

                        <div className="flex items-center gap-2 text-xs bg-slate-950/80 p-2 rounded-lg border border-slate-800/80 font-mono">
                          <span className="font-bold text-slate-200">{activeCategory.name}</span>
                          <span className="text-pink-400">✂️ ➔</span>
                          <span className="font-bold text-amber-300">{currentClipTarget.name}</span>
                        </div>

                        {targetClipTarget && (
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-300 pt-1.5 border-t border-pink-500/20">
                            <span className="text-amber-400 font-bold">⛓️ Chained Clip:</span>
                            <span>
                              {currentClipTarget.name} is also clipped to <strong>{targetClipTarget.name}</strong> (Infinite hierarchy).
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB 2: LAYER DISPLAY ORDER (Z-INDEX) */}
      {activeTab === 'layers' && (
        <div className="bg-slate-950 p-4 sm:p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" />
              Layer Display Order (Z-Index Hierarchy)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Layers at the <strong className="text-pink-400">TOP</strong> of this list render <strong className="text-pink-400">ON TOP</strong> of layers beneath them. Move layers up towards Front or down towards Back.
            </p>
          </div>

          <div className="space-y-2.5">
            {preset.categories
              .map((cat, realIdx) => ({ cat, realIdx }))
              .reverse()
              .map(({ cat, realIdx }, displayIdx) => {
                const isTopmost = realIdx === preset.categories.length - 1;
                const isBottommost = realIdx === 0;
                const clipTarget = cat.clipToCategoryId
                  ? preset.categories.find(c => c.id === cat.clipToCategoryId)
                  : null;

                return (
                  <div
                    key={cat.id}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-2xl gap-3 shadow-md hover:border-slate-700 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="w-7 h-7 rounded-xl bg-pink-500/10 text-pink-400 font-mono text-xs font-extrabold flex items-center justify-center shrink-0 border border-pink-500/20 shadow-sm">
                        {displayIdx + 1}
                      </span>
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <span className="text-sm font-bold text-white truncate">{cat.name}</span>
                        <span className="text-[10px] font-mono font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700 shrink-0">
                          {cat.partType === 'paired' ? 'L-R Paired' : 'Standard 1-Layer'}
                        </span>
                        {clipTarget && (
                          <span className="text-[10px] font-semibold bg-pink-500/20 text-pink-300 border border-pink-500/30 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                            <Scissors className="w-2.5 h-2.5" />
                            <span>↳ Clipped to: {clipTarget.name}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                      <button
                        onClick={() => handleMoveCategoryOrder(realIdx, 'front')}
                        disabled={isTopmost}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-200 text-xs font-bold transition-all disabled:opacity-30 disabled:hover:bg-slate-800 disabled:hover:text-slate-200 border border-slate-700 shadow-sm"
                        title="Move Layer Towards Front (Render On Top)"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                        <span className="text-[11px] font-bold">Bring Forward</span>
                      </button>

                      <button
                        onClick={() => handleMoveCategoryOrder(realIdx, 'back')}
                        disabled={isBottommost}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-200 text-xs font-bold transition-all disabled:opacity-30 disabled:hover:bg-slate-800 disabled:hover:text-slate-200 border border-slate-700 shadow-sm"
                        title="Move Layer Towards Back (Render Underneath)"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                        <span className="text-[11px] font-bold">Send Backward</span>
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 3: ITEM INVENTORY */}
      {activeTab === 'items' && activeCategory && (() => {
        const categoryItems = preset.items.filter(i => i.categoryId === selectedCatId);
        const palette = preset.palettes[selectedCatId] || [];
        const defaultColorObj = palette.find(c => c.id === activeCategory.defaultColorId) || palette[0];
        const defaultColorHex = defaultColorObj?.hex || '#ff7675';

        const handleUpdateItem = (updatedItem: AssetItem) => {
          const newItems = preset.items.map(i => (i.id === updatedItem.id ? updatedItem : i));
          onUpdatePreset({ ...preset, items: newItems });
        };

        return (
          <div className="bg-slate-950 p-4 sm:p-6 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-white">
                    Items for Category: <span className="text-pink-400">{activeCategory.name}</span>
                  </h3>
                  <span className="text-xs bg-slate-800 text-slate-300 font-mono px-2.5 py-0.5 rounded-full border border-slate-700 font-bold shrink-0">
                    {activeCategory.partType === 'paired' ? 'L-R Paired' : 'Standard 1-Layer'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {activeCategory.partType === 'paired'
                    ? 'Upload or edit Right and Left SVG layers individually. The thumbnail merges both layers.'
                    : 'Upload or edit single SVG layer for standard items.'}
                </p>
              </div>

              <button
                onClick={handleAddItem}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 shrink-0 self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                Add New Item
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {categoryItems.map((item, idx) => (
                <ItemInventoryCard
                  key={item.id}
                  item={item}
                  index={idx}
                  category={activeCategory}
                  defaultColorHex={defaultColorHex}
                  onUpdateItem={handleUpdateItem}
                  onDeleteItem={handleDeleteItem}
                />
              ))}

              {categoryItems.length === 0 && (
                <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
                  <p className="text-sm text-slate-400 font-medium">
                    No items created for <span className="text-pink-400 font-bold">{activeCategory.name}</span> yet.
                  </p>
                  <button
                    onClick={handleAddItem}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs rounded-xl shadow-md transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    Create First Item
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* TAB 4: COLOR PALETTES */}
      {activeTab === 'colors' && activeCategory && (
        <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white">
              Colors for <span className="text-pink-400">{activeCategory.name}</span>
            </h3>
          </div>

          <div className="flex flex-wrap gap-3">
            {(preset.palettes[selectedCatId] || []).map(color => (
              <div
                key={color.id}
                className="flex items-center gap-2 bg-slate-900 px-3 py-2 rounded-xl border border-slate-800"
              >
                <div
                  className="w-6 h-6 rounded-full border border-slate-600"
                  style={{ backgroundColor: color.hex }}
                />
                <span className="text-xs font-semibold text-slate-200">{color.name}</span>
                <span className="text-[10px] font-mono text-slate-400">{color.hex}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: IMPORT / EXPORT PRESET */}
      {activeTab === 'export' && (
        <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-6">
          {/* Export Preset Section */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Download className="w-4 h-4 text-amber-400" />
                  <span>Export Preset (JSON)</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Download or copy your complete avatar creator configuration as a standard JSON preset.
                </p>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/20">
                Total Size: {formatByteSize(presetByteCount)}
              </span>
            </div>

            {/* Export Action Button */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                id="btn-download-preset-json"
                onClick={handleExportPresetJson}
                disabled={downloadingPresetJson}
                className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all disabled:opacity-75 active:scale-95"
              >
                {downloadingPresetJson ? (
                  <>
                    <Check className="w-4 h-4 text-slate-950" />
                    <span>Downloading Preset...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Download Preset JSON</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Import Custom Preset Section */}
          <div className="pt-6 border-t border-slate-800 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-pink-400" />
                <span>Import Preset (JSON)</span>
              </h3>
              <p className="text-xs text-slate-400">
                Load an existing preset JSON file (.json) to restore or apply character creator configurations.
              </p>
            </div>

            {importStatus && (
              <div
                className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                  importStatus.success
                    ? 'bg-emerald-950/50 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-950/50 border-rose-500/30 text-rose-300'
                }`}
              >
                {importStatus.success ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Info className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{importStatus.message}</span>
              </div>
            )}

            <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-slate-700 cursor-pointer shadow-md transition-all">
              <Upload className="w-4 h-4 text-amber-400" />
              <span>Choose Preset File (.json)</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportPresetFiles}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}
      {/* Delete Category Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white mb-2">Delete Category?</h3>
              <p className="text-sm text-slate-400">
                Are you sure you want to delete the <strong className="text-white">{activeCategory.name}</strong> category? All items and color palettes inside it will also be deleted. This action cannot be undone.
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteCategory}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-md shadow-rose-500/20 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Studio Confirmation Modal */}
      <ResetConfirmModal
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={onResetPresetToDefault}
        resetType="studio"
        onExportBackup={handleExportPresetJson}
      />
    </div>
  );
};
