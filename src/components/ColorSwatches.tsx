import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ColorOption, PartCategory } from '../types';
import { Check, Palette, RotateCcw, Sliders, X, Trash2, AlertTriangle } from 'lucide-react';

interface ColorSwatchesProps {
  category: PartCategory;
  colors: ColorOption[];
  selectedColorId: string;
  onSelectColor: (colorId: string) => void;
  onAddCustomColor?: (color: ColorOption) => void;
  onUpdateCustomColor?: (color: ColorOption) => void;
  onRemoveCustomColor?: (colorId: string) => void;
}

const PRESET_BASE_COLORS = [
  '#FFFFFF', '#1E1E24', '#FF69B4', '#3B82F6', '#FFD700',
  '#EF4444', '#10B981', '#8B5CF6', '#F97316', '#EC4899', '#4A2E1B'
];

export const ColorSwatches: React.FC<ColorSwatchesProps> = ({
  category,
  colors,
  selectedColorId,
  onSelectColor,
  onAddCustomColor,
  onUpdateCustomColor,
  onRemoveCustomColor,
}) => {
  const [showStudio, setShowStudio] = useState(false);

  // Deletion confirmation modal state
  const [colorToDelete, setColorToDelete] = useState<ColorOption | null>(null);

  // Custom Tint Studio state
  const [customHex, setCustomHex] = useState('#FF69B4');
  const [hue, setHue] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [opacity, setOpacity] = useState(100);
  const [colorOpacity, setColorOpacity] = useState(100);
  const [tintName, setTintName] = useState('');
  const [activeStudioId, setActiveStudioId] = useState<string | null>(null);

  // Find currently selected color object
  const colorList = colors || [];
  const selectedColor = colorList.find(c => c?.id === selectedColorId);

  // When selected color changes, synchronize studio controls
  useEffect(() => {
    if (selectedColor) {
      if (selectedColor.hex && selectedColor.hex !== 'transparent') {
        setCustomHex(selectedColor.hex);
      }
      setHue(selectedColor.hue ?? 0);
      setBrightness(selectedColor.brightness ?? 100);
      setOpacity(selectedColor.opacity ?? 100);
      setColorOpacity(selectedColor.colorOpacity ?? 100);
      if (selectedColor.isCustom) {
        setTintName(selectedColor.name || '');
        setActiveStudioId(selectedColor.id);
      }
    }
  }, [selectedColorId]);

  if (!category || !category.allowColoring) {
    return null;
  }

  // Live update helper that pushes tint adjustments to the main avatar preview immediately
  const updateLiveTint = (
    hexVal: string,
    hVal: number,
    bVal: number,
    oVal: number,
    coVal: number,
    nameVal?: string
  ) => {
    const updateFn = onUpdateCustomColor || onAddCustomColor;
    if (!updateFn) return;

    let targetId = activeStudioId;
    if (!targetId) {
      if (selectedColor && selectedColor.isCustom) {
        targetId = selectedColor.id;
      } else {
        targetId = `${category.id}-custom-studio`;
      }
      setActiveStudioId(targetId);
    }

    const currentName = nameVal !== undefined ? nameVal : tintName;
    const liveColor: ColorOption = {
      id: targetId,
      hex: hexVal,
      name: currentName.trim() || `Custom (${hexVal})`,
      hue: hVal,
      brightness: bVal,
      opacity: oVal,
      colorOpacity: coVal,
      isCustom: true,
    };

    updateFn(liveColor);
  };

  const handleSaveTint = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = tintName.trim() || `Custom (${customHex})`;
    updateLiveTint(customHex, hue, brightness, opacity, colorOpacity, finalName);
    setActiveStudioId(null);
    setShowStudio(false);
  };

  const handleResetSliders = () => {
    setHue(0);
    setBrightness(100);
    setOpacity(100);
    setColorOpacity(100);
    updateLiveTint(customHex, 0, 100, 100, 100);
  };

  const handleConfirmDelete = () => {
    if (colorToDelete && onRemoveCustomColor) {
      onRemoveCustomColor(colorToDelete.id);
      setColorToDelete(null);
    }
  };

  return (
    <div className="w-full bg-slate-900/90  p-3 rounded-2xl border border-slate-800 shadow-md">
      {/* Header */}
      <div className="flex items-center justify-between mb-2 px-1">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <Palette className="w-3.5 h-3.5 text-amber-400" />
          <span>Color & Tint Palette ({category.name})</span>
        </div>
        <button
          onClick={() => {
            const nextStudioState = !showStudio;
            setShowStudio(nextStudioState);
            if (nextStudioState && (!selectedColor || !selectedColor.isCustom)) {
              setActiveStudioId(`${category.id}-custom-${Date.now()}`);
            }
          }}
          className={`text-[11px] font-medium flex items-center gap-1 px-2.5 py-1 rounded-lg border transition-all ${
            showStudio
              ? 'bg-pink-500 text-white border-pink-400 shadow-sm shadow-pink-500/30'
              : 'bg-slate-800 hover:bg-slate-700 text-pink-400 border-slate-700'
          }`}
        >
          <Sliders className="w-3 h-3" />
          <span>{showStudio ? 'Close Studio' : '+ Custom Tint'}</span>
        </button>
      </div>

      {/* Expanded Custom Tint Studio */}
      {showStudio && (
        <form onSubmit={handleSaveTint} className="mb-3 p-3 bg-slate-950/90 rounded-xl border border-slate-800/90 shadow-inner flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-[11px] font-bold text-pink-400 flex items-center gap-1">
              <Sliders className="w-3.5 h-3.5" /> Custom Tint Studio
            </span>
            <button
              type="button"
              onClick={handleResetSliders}
              className="text-[10px] text-slate-400 hover:text-slate-200 flex items-center gap-1 bg-slate-900 px-2 py-0.5 rounded border border-slate-800"
              title="Reset Sliders to Default"
            >
              <RotateCcw className="w-2.5 h-2.5" /> Reset Adjustments
            </button>
          </div>

          {/* Color Picker & Base Presets - Responsive Layout (No Overflow) */}
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2">
              <div className="flex items-center gap-2 flex-shrink-0">
                <input
                  type="color"
                  value={customHex}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomHex(val);
                    updateLiveTint(val, hue, brightness, opacity, colorOpacity);
                  }}
                  className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border border-slate-700 p-0.5 flex-shrink-0"
                />
                <input
                  type="text"
                  value={customHex}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomHex(val);
                    if (/^#([0-9A-F]{3}){1,2}$/i.test(val)) {
                      updateLiveTint(val, hue, brightness, opacity, colorOpacity);
                    }
                  }}
                  className="bg-slate-900 border border-slate-700 text-xs px-2.5 py-1.5 rounded-lg text-white font-mono w-24 outline-none focus:border-pink-500"
                  placeholder="#HEX"
                />
              </div>
              <input
                type="text"
                value={tintName}
                onChange={(e) => {
                  const val = e.target.value;
                  setTintName(val);
                  updateLiveTint(customHex, hue, brightness, opacity, colorOpacity, val);
                }}
                className="bg-slate-900 border border-slate-700 text-xs px-2.5 py-1.5 rounded-lg text-slate-200 w-full xs:flex-1 min-w-0 outline-none focus:border-pink-500"
                placeholder="Tint Name (optional)"
              />
            </div>

            {/* Quick Base Presets */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
              <span className="text-[10px] text-slate-500 font-bold mr-1">Base:</span>
              {PRESET_BASE_COLORS.map(hex => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    setCustomHex(hex);
                    updateLiveTint(hex, hue, brightness, opacity, colorOpacity);
                  }}
                  className={`w-5 h-5 rounded-full border border-slate-700 flex-shrink-0 transition-transform ${
                    customHex.toLowerCase() === hex.toLowerCase() ? 'scale-125 border-pink-400 ring-1 ring-pink-400' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Sliders: Hue, Brightness, Color Opacity, Image Opacity */}
          <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-2.5 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
            {/* Hue Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="font-semibold text-indigo-300">Hue Rotate</span>
                <span className="font-mono text-indigo-400 font-bold">{hue}°</span>
              </div>
              <input
                type="range"
                min="0"
                max="360"
                step="1"
                value={hue}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setHue(val);
                  updateLiveTint(customHex, val, brightness, opacity, colorOpacity);
                }}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>

            {/* Brightness Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="font-semibold text-emerald-300">Brightness</span>
                <span className="font-mono text-emerald-400 font-bold">{brightness}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="200"
                step="1"
                value={brightness}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setBrightness(val);
                  updateLiveTint(customHex, hue, val, opacity, colorOpacity);
                }}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>

            {/* Color Opacity Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="font-semibold text-amber-300">Color Opacity</span>
                <span className="font-mono text-amber-400 font-bold">{colorOpacity}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={colorOpacity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setColorOpacity(val);
                  updateLiveTint(customHex, hue, brightness, opacity, val);
                }}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
            </div>

            {/* Image Opacity Slider (formerly Opacity) */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="font-semibold text-pink-300">Image Opacity</span>
                <span className="font-mono text-pink-400 font-bold">{opacity}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={opacity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setOpacity(val);
                  updateLiveTint(customHex, hue, brightness, val, colorOpacity);
                }}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-pink-500"
              />
            </div>
          </div>

          {/* Live Preview Badge & Save Action */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400">Preview:</span>
              <div
                className="w-6 h-6 rounded-full border border-slate-600 shadow-sm"
                style={{
                  backgroundColor: customHex,
                  filter: `hue-rotate(${hue}deg) brightness(${brightness}%)`,
                  opacity: opacity / 100,
                }}
              />
            </div>
            <button
              type="submit"
              className="px-4 py-1.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95"
            >
              Save Custom Tint
            </button>
          </div>
        </form>
      )}

      {/* Horizontal Scrollable Swatch List */}
      <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-2 px-2">
        {colorList.map(c => {
          if (!c) return null;
          const isSelected = c.id === selectedColorId;
          const hexVal = c.hex || '#ffffff';
          const isTransparent = hexVal === 'transparent';
          const swatchHue = c.hue ?? 0;
          const swatchBrightness = c.brightness ?? 100;
          const swatchOpacity = (c.opacity ?? 100) / 100;
          const lowerHex = hexVal.toLowerCase();

          return (
            <div key={c.id} className="relative group flex-shrink-0">
              <button
                onClick={() => onSelectColor(c.id)}
                className={`relative w-8 h-8 rounded-full transition-all flex items-center justify-center ${
                  isSelected
                    ? 'scale-110 ring-2 ring-pink-500 ring-offset-2 ring-offset-slate-900 border-2 border-white shadow-sm z-10'
                    : 'border-2 border-slate-700 hover:border-slate-500 hover:scale-105'
                }`}
                style={{
                  backgroundColor: isTransparent ? 'transparent' : hexVal,
                  filter: !isTransparent ? `hue-rotate(${swatchHue}deg) brightness(${swatchBrightness}%)` : 'none',
                  opacity: !isTransparent ? swatchOpacity : 1,
                  backgroundImage: isTransparent
                    ? 'linear-gradient(45deg, #334155 25%, transparent 25%), linear-gradient(-45deg, #334155 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #334155 75%), linear-gradient(-45deg, transparent 75%, #334155 75%)'
                    : 'none',
                  backgroundSize: '8px 8px',
                }}
                title={`${c.name || 'Color'}${c.isCustom ? ' (Custom)' : ''}`}
              >
                {isSelected && (
                  <Check
                    className={`w-4 h-4 stroke-[3] ${
                      isTransparent || lowerHex === '#ffffff' || lowerHex === '#ffd700'
                        ? 'text-slate-900'
                        : 'text-white'
                    }`}
                  />
                )}
              </button>

              {/* Delete / Remove Custom Tint Swatch button (only for user-created custom colors) */}
              {onRemoveCustomColor && c.isCustom && !isTransparent && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setColorToDelete(c);
                  }}
                  className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shadow-md border border-slate-900 z-20"
                  title="Delete this custom tint"
                >
                  <X className="w-2 h-2 stroke-[3]" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Confirmation Modal for Deleting Tint Swatch */}
      {colorToDelete && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-5 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center gap-3 text-rose-500 dark:text-rose-400 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="p-2 bg-rose-500/10 rounded-xl border border-rose-500/20">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Delete Tint Swatch?</h3>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              Are you sure you want to delete the tint <strong className="text-pink-600 dark:text-pink-400">{colorToDelete.name}</strong> from the <strong className="text-slate-900 dark:text-slate-200">{category.name}</strong> palette?
            </p>

            {/* Tint Swatch Preview */}
            <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div
                className="w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 flex-shrink-0 shadow-inner"
                style={{
                  backgroundColor: colorToDelete.hex,
                  filter: colorToDelete.hex !== 'transparent' ? `hue-rotate(${colorToDelete.hue ?? 0}deg) brightness(${colorToDelete.brightness ?? 100}%)` : 'none',
                  opacity: (colorToDelete.opacity ?? 100) / 100,
                }}
              />
              <div className="flex flex-col text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-200">{colorToDelete.name}</span>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">{colorToDelete.hex}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setColorToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

