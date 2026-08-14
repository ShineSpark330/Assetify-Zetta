import React, { useState } from 'react';
import { PicrewMakerPreset, PartCategory, AssetItem, ColorOption } from '../../types';
import { ItemInventoryCard } from './ItemInventoryCard';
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
} from 'lucide-react';

interface CreatorStudioProps {
  preset: PicrewMakerPreset;
  onUpdatePreset: (newPreset: PicrewMakerPreset) => void;
  onResetPresetToDefault: () => void;
}

export const CreatorStudio: React.FC<CreatorStudioProps> = ({
  preset,
  onUpdatePreset,
  onResetPresetToDefault,
}) => {
  const [activeTab, setActiveTab] = useState<'parts' | 'layers' | 'items' | 'colors' | 'export'>('parts');
  const [selectedCatId, setSelectedCatId] = useState<string>(preset.categories[0]?.id || 'eyes');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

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
    
    const newCategories = preset.categories.filter(c => c.id !== activeCategory.id);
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

    onUpdatePreset({ ...preset, categories: newCats });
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

  // Export full maker preset JSON
  const handleExportPresetJson = () => {
    const jsonStr = JSON.stringify(preset, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `picrew_maker_preset_${preset.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import maker preset JSON
  const handleImportPresetJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (imported.categories && imported.items) {
          onUpdatePreset(imported);
          // Successfully imported Picrew Maker Preset!
        }
      } catch (err) {
        console.error('Invalid Picrew Preset JSON file');
      }
    };
    reader.readAsText(file);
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
          onClick={onResetPresetToDefault}
          className="text-xs text-rose-400 hover:text-rose-300 font-semibold bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-xl border border-slate-700 transition-all"
        >
          Reset Studio to Default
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
      {activeTab === 'parts' && activeCategory && (
        <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Category Name & Basic Toggles */}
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

          </div>
        </div>
      )}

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

                return (
                  <div
                    key={cat.id}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-2xl gap-3 shadow-md hover:border-slate-700 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="w-7 h-7 rounded-xl bg-pink-500/10 text-pink-400 font-mono text-xs font-extrabold flex items-center justify-center shrink-0 border border-pink-500/20 shadow-sm">
                        {displayIdx + 1}
                      </span>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-bold text-white truncate">{cat.name}</span>
                        <span className="text-[10px] font-mono font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700 shrink-0">
                          {cat.partType === 'paired' ? 'L-R Paired' : 'Standard 1-Layer'}
                        </span>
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
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-white">Export Preset Package</h3>
            <p className="text-xs text-slate-400">
              Download your full Picrew maker configuration as a clean JSON file to share or back up.
            </p>
            <button
              onClick={handleExportPresetJson}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20"
            >
              <Download className="w-4 h-4" />
              Download Picrew Preset JSON
            </button>
          </div>

          <div className="pt-4 border-t border-slate-800 space-y-2">
            <h3 className="text-sm font-bold text-white">Import Custom Preset</h3>
            <p className="text-xs text-slate-400">
              Load an existing Picrew preset JSON file into the studio.
            </p>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-slate-700 cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload JSON Preset
              <input
                type="file"
                accept=".json"
                onChange={handleImportPresetJson}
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
    </div>
  );
};
