import React, { useRef } from 'react';
import { AssetItem, PartCategory } from '../types';
import { X, Upload, Check } from 'lucide-react';

interface ItemGridProps {
  category: PartCategory;
  items: AssetItem[];
  selectedItemId: string | null;
  selectedColorHex: string;
  onSelectItem: (itemId: string | null) => void;
  onUploadCustomImage: (file: File) => void;
}

export const ItemGrid: React.FC<ItemGridProps> = ({
  category,
  items,
  selectedItemId,
  selectedColorHex,
  onSelectItem,
  onUploadCustomImage,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUploadCustomImage(e.target.files[0]);
    }
  };

  if (!category) return null;
  const itemList = (items || []).filter(i => i.isPublic !== false);

  return (
    <div className="w-full bg-slate-900/90  p-3.5 rounded-2xl border border-slate-800 shadow-md">
      <div className="flex items-center justify-between mb-3 px-1">
        <span className="text-xs font-semibold text-slate-300">
          Choose {category.name}
        </span>

        {/* Upload Custom Image Button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95"
        >
          <Upload className="w-3.5 h-3.5" />
          Import Image
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.gif,.webp,.svg,.png,.jpg,.jpeg"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2.5 max-h-[220px] overflow-y-auto pr-1">
        {/* Remove / None Item Option */}
        {category.canRemove && (
          <button
            onClick={() => onSelectItem(null)}
            className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center p-2 transition-all ${
              selectedItemId === null
                ? 'border-pink-500 bg-pink-500/10 text-pink-500 dark:text-pink-400 scale-105 shadow-md shadow-pink-500/20'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
            title="None / Remove Part"
          >
            <X className="w-6 h-6 stroke-[2.5]" />
            <span className="text-[10px] font-semibold mt-1">None</span>
          </button>
        )}

        {/* Asset Items */}
        {itemList.map(item => {
          const isSelected = item.id === selectedItemId;

          return (
            <button
              key={item.id}
              onClick={() => onSelectItem(item.id)}
              className={`relative aspect-square rounded-xl border-2 overflow-hidden flex items-center justify-center p-1.5 transition-all ${
                isSelected
                  ? 'border-pink-500 bg-pink-500/10 scale-105 shadow-md shadow-pink-500/25'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-100 dark:bg-slate-800/60'
              }`}
              title={item.name}
            >
              {isSelected && (
                <div className="absolute top-1 right-1 z-10 w-4 h-4 rounded-full bg-pink-500 text-white flex items-center justify-center shadow-md">
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
              )}

              {/* Render item thumbnail SVG or image */}
              {item.thumbnailSvg ? (
                <div
                  className="w-full h-full flex items-center justify-center [&_svg]:max-w-full [&_svg]:max-h-full"
                  dangerouslySetInnerHTML={{ __html: item.thumbnailSvg }}
                />
              ) : item.imageSvg ? (
                <div
                  className="w-full h-full flex items-center justify-center [&_svg]:max-w-full [&_svg]:max-h-full"
                  dangerouslySetInnerHTML={{ __html: item.imageSvg.replace(/VAR_COLOR/g, selectedColorHex || '#2D3436') }}
                />
              ) : (
                <span className="text-[10px] text-slate-300 font-medium text-center line-clamp-2">
                  {item.name}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
