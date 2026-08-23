import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AssetItem, PartCategory } from '../../types';
import { getItemBoundingBox, normalizeSvgContent, extractDataUrlFromContent } from '../../utils/imageUtils';
import { formatByteSize, calculateByteSize } from '../../utils/chunkUtils';
import { Trash2, Upload, Code, Check, Eye, EyeOff, Image as ImageIcon, AlertTriangle, Copy, RotateCcw } from 'lucide-react';

interface ItemInventoryCardProps {
  item: AssetItem;
  index: number;
  category: PartCategory;
  defaultColorHex: string;
  onUpdateItem: (updatedItem: AssetItem) => void;
  onDeleteItem: (itemId: string) => void;
}

export const ItemInventoryCard: React.FC<ItemInventoryCardProps> = ({
  item,
  index,
  category,
  defaultColorHex,
  onUpdateItem,
  onDeleteItem,
}) => {
  const [editingLayer, setEditingLayer] = useState<'right' | 'left' | 'single' | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const rightFileRef = useRef<HTMLInputElement>(null);
  const leftFileRef = useRef<HTMLInputElement>(null);
  const singleFileRef = useRef<HTMLInputElement>(null);

  const isPaired = category.partType === 'paired';
  const previewColor = defaultColorHex || '#ff7675';

  // Helper to replace VAR_COLOR placeholder
  const prepareSvg = (svgStr?: string) => {
    if (!svgStr || !svgStr.trim()) return '';
    const normalized = normalizeSvgContent(svgStr);
    return normalized.replace(/VAR_COLOR/g, previewColor);
  };

  // Helper to construct merged thumbnail SVG for paired items
  const renderMergedThumbnail = () => {
    if (item.thumbnailSvg && item.thumbnailSvg.trim()) {
      return (
        <div
          className="w-full h-full flex items-center justify-center [&_svg]:max-w-full [&_svg]:max-h-full"
          dangerouslySetInnerHTML={{ __html: prepareSvg(item.thumbnailSvg) }}
        />
      );
    }

    if (isPaired) {
      const rightSvg = item.rightImageSvg?.trim();
      const leftSvg = item.leftImageSvg?.trim();

      if (!rightSvg && !leftSvg) {
        return (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 font-bold select-none p-2 text-center">
            <span className="text-sm font-extrabold text-slate-500 tracking-wider">No Image</span>
          </div>
        );
      }

      const cleanRight = rightSvg ? rightSvg.replace(/<svg[^>]*>/i, '').replace(/<\/svg>/i, '') : '';
      const cleanLeft = leftSvg ? leftSvg.replace(/<svg[^>]*>/i, '').replace(/<\/svg>/i, '') : '';
      const combinedSvg = `<svg viewBox="0 0 400 400" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <g id="right-layer-merged">${prepareSvg(cleanRight)}</g>
        <g id="left-layer-merged">${prepareSvg(cleanLeft)}</g>
      </svg>`;

      return (
        <div
          className="w-full h-full flex items-center justify-center [&_svg]:max-w-full [&_svg]:max-h-full p-1"
          dangerouslySetInnerHTML={{ __html: combinedSvg }}
        />
      );
    } else {
      const mainSvg = item.imageSvg?.trim();

      if (!mainSvg) {
        return (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 font-bold select-none p-2 text-center">
            <span className="text-sm font-extrabold text-slate-500 tracking-wider">No Image</span>
          </div>
        );
      }

      const cleanMain = mainSvg.startsWith('<svg')
        ? mainSvg
        : `<svg viewBox="0 0 400 400" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">${prepareSvg(mainSvg)}</svg>`;

      return (
        <div
          className="w-full h-full flex items-center justify-center [&_svg]:max-w-full [&_svg]:max-h-full p-1"
          dangerouslySetInnerHTML={{ __html: cleanMain }}
        />
      );
    }
  };

  // Helper to render layer mini preview box
  const renderMiniLayerPreview = (svgContent?: string) => {
    if (!svgContent || !svgContent.trim()) {
      return (
        <div className="w-12 h-12 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center text-[9px] text-slate-500 font-bold text-center">
          No Image
        </div>
      );
    }

    const dataUrl = extractDataUrlFromContent(svgContent);
    if (dataUrl) {
      return (
        <div className="w-12 h-12 rounded-lg bg-slate-950 border border-slate-700 p-1 flex items-center justify-center overflow-hidden">
          <img src={dataUrl} alt="Preview" className="max-w-full max-h-full object-contain" />
        </div>
      );
    }

    const normalized = normalizeSvgContent(svgContent);
    return (
      <div
        className="w-12 h-12 rounded-lg bg-slate-950 border border-slate-700 p-1 flex items-center justify-center [&_svg]:max-w-full [&_svg]:max-h-full overflow-hidden"
        dangerouslySetInnerHTML={{ __html: prepareSvg(normalized) }}
      />
    );
  };

  // File upload handler supporting SVG, GIF, WebP, PNG, JPG
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, targetLayer: 'right' | 'left' | 'single') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isSvgFile = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

    if (isSvgFile) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (!result) return;
        const formatted = `${file.name}|${result.trim()}`;
        applyLayerContent(formatted, targetLayer, file.name);
      };
      reader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        const srcDataUrl = event.target?.result as string;
        if (!srcDataUrl) return;

        // Extract raw base64 data to produce exact "filename.jpg|/9j/..." format
        const base64Data = srcDataUrl.includes(';base64,')
          ? srcDataUrl.split(';base64,')[1]
          : srcDataUrl;

        const formatted = `${file.name}|${base64Data}`;
        applyLayerContent(formatted, targetLayer, file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  const applyLayerContent = (content: string, targetLayer: 'right' | 'left' | 'single', fileName?: string) => {
    const cleanFileName = fileName ? fileName.replace(/\.[^/.]+$/, '') : undefined;
    const shouldUpdateName = cleanFileName && (!item.name || item.name === 'New Item' || /^Item\s+\d+$/i.test(item.name) || item.name.startsWith('New '));
    const newName = shouldUpdateName ? cleanFileName : item.name;

    if (targetLayer === 'right') {
      onUpdateItem({ ...item, name: newName, rightImageSvg: content });
    } else if (targetLayer === 'left') {
      onUpdateItem({ ...item, name: newName, leftImageSvg: content });
    } else {
      onUpdateItem({ ...item, name: newName, imageSvg: content });
    }
  };

  const isPublic = item.isPublic !== false;

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-lg flex flex-col">
      {/* Top Header matching Picrew Item Inventory design */}
      <div className="bg-slate-800/80 p-2.5 sm:p-3 border-b border-slate-800 flex flex-col gap-2">
        {/* Row 1: No. Badge on left, Controls (Public / Delete) on right */}
        <div className="flex items-center justify-between gap-2 w-full">
          {/* No. X Badge (Theme Adaptive Light / Dark) */}
          <span className="bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg shrink-0 border border-slate-300 dark:border-slate-600 shadow-sm">
            No. {index + 1}
          </span>

          {/* Right Section: Public Switch & Delete Button (Never Overlaps) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Public Toggle Switch */}
            <button
              onClick={() => onUpdateItem({ ...item, isPublic: !isPublic })}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all border shrink-0 ${
                isPublic
                  ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-500/40 shadow-sm'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 border-slate-300 dark:border-slate-700'
              }`}
              title={isPublic ? 'Publicly visible in maker' : 'Hidden from maker'}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${isPublic ? 'bg-emerald-500 dark:bg-emerald-400 animate-pulse' : 'bg-slate-400'}`} />
              <span>{isPublic ? 'Public' : 'Hidden'}</span>
            </button>

            {/* Delete Button */}
            <button
              onClick={() => setIsDeleting(true)}
              className="flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-2.5 py-1 rounded-lg transition-all shadow-sm shrink-0"
              title="Delete Item"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="text-xs">Delete</span>
            </button>
          </div>
        </div>

        {/* Row 2: Item Name Input taking full width without overlap */}
        <div className="w-full">
          <input
            type="text"
            value={item.name}
            onChange={(e) => onUpdateItem({ ...item, name: e.target.value })}
            placeholder="Item Name"
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-semibold focus:outline-none focus:border-pink-500 shadow-inner"
          />
        </div>
      </div>

      {/* Main Item Content: Left Merged Preview | Right Layer Controls */}
      <div className="p-4 grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-4 items-center">
        {/* LEFT COLUMN: Combined / Merged Thumbnail Preview Box */}
        <div className="flex flex-col items-center justify-center">
          <div className="w-32 h-32 bg-slate-950 border-2 border-slate-800 rounded-xl flex items-center justify-center relative overflow-hidden shadow-inner group">
            {renderMergedThumbnail()}
          </div>
          <span className="text-[10px] text-slate-400 font-mono mt-1.5 truncate max-w-full">
            ID: {item.id}
          </span>
        </div>

        {/* RIGHT COLUMN: Layer Inputs (Right & Left Layer for Pair, Single Layer for Standard) */}
        <div className="flex flex-col gap-3 justify-center">
          {isPaired ? (
            <>
              {/* Right Layer Row */}
              <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {renderMiniLayerPreview(item.rightImageSvg)}
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">Right Layer</span>
                    <span className="text-[10px] text-slate-400 block font-mono">
                      {item.rightImageSvg ? 'Layer Image Loaded' : 'No Image'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Upload Image button */}
                  <button
                    onClick={() => rightFileRef.current?.click()}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-pink-500 hover:text-white text-slate-300 text-xs font-semibold transition-all border border-slate-700 flex items-center gap-1"
                    title="Upload Image (SVG, GIF, WebP, PNG, JPG)"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span className="text-[10px] hidden xs:inline">Upload</span>
                  </button>
                  <input
                    ref={rightFileRef}
                    type="file"
                    accept=".svg,image/svg+xml,.gif,.webp,.png,.jpg,.jpeg,image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, 'right')}
                  />

                  {/* Toggle SVG Code Editor */}
                  <button
                    onClick={() => setEditingLayer(editingLayer === 'right' ? null : 'right')}
                    className={`p-1.5 rounded-lg border text-xs font-semibold transition-all ${
                      editingLayer === 'right'
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                    }`}
                    title="Edit SVG Code"
                  >
                    <Code className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Left Layer Row */}
              <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {renderMiniLayerPreview(item.leftImageSvg)}
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">Left Layer</span>
                    <span className="text-[10px] text-slate-400 block font-mono">
                      {item.leftImageSvg ? 'Layer Image Loaded' : 'No Image'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Upload Image button */}
                  <button
                    onClick={() => leftFileRef.current?.click()}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-pink-500 hover:text-white text-slate-300 text-xs font-semibold transition-all border border-slate-700 flex items-center gap-1"
                    title="Upload Image (SVG, GIF, WebP, PNG, JPG)"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span className="text-[10px] hidden xs:inline">Upload</span>
                  </button>
                  <input
                    ref={leftFileRef}
                    type="file"
                    accept=".svg,image/svg+xml,.gif,.webp,.png,.jpg,.jpeg,image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, 'left')}
                  />

                  {/* Toggle SVG Code Editor */}
                  <button
                    onClick={() => setEditingLayer(editingLayer === 'left' ? null : 'left')}
                    className={`p-1.5 rounded-lg border text-xs font-semibold transition-all ${
                      editingLayer === 'left'
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                    }`}
                    title="Edit SVG Code"
                  >
                    <Code className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Standard 1-Layer Row */
            <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {renderMiniLayerPreview(item.imageSvg)}
                <div>
                  <span className="text-xs font-bold text-slate-200 block">Layer Image</span>
                  <span className="text-[10px] text-slate-400 block font-mono">
                    {item.imageSvg ? 'Layer Image Loaded' : 'No Image'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => singleFileRef.current?.click()}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-pink-500 hover:text-white text-slate-300 text-xs font-semibold transition-all border border-slate-700 flex items-center gap-1"
                  title="Upload Image (SVG, GIF, WebP, PNG, JPG)"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span className="text-[10px] hidden xs:inline">Upload</span>
                </button>
                <input
                  ref={singleFileRef}
                  type="file"
                  accept=".svg,image/svg+xml,.gif,.webp,.png,.jpg,.jpeg,image/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, 'single')}
                />

                <button
                  onClick={() => setEditingLayer(editingLayer === 'single' ? null : 'single')}
                  className={`p-1.5 rounded-lg border text-xs font-semibold transition-all ${
                    editingLayer === 'single'
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                  }`}
                  title="Edit SVG Code"
                >
                  <Code className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Expandable SVG / Image Raw Code Editor */}
      {editingLayer && (() => {
        const currentCode =
          editingLayer === 'right'
            ? item.rightImageSvg || ''
            : editingLayer === 'left'
            ? item.leftImageSvg || ''
            : item.imageSvg || '';

        const layerTitle =
          editingLayer === 'right'
            ? 'Right Layer Code'
            : editingLayer === 'left'
            ? 'Left Layer Code'
            : 'Main Layer Code';

        const codeByteSize = calculateByteSize(currentCode);

        const handleCopyCurrent = async () => {
          if (!currentCode) return;
          try {
            await navigator.clipboard.writeText(currentCode);
            setCopiedCode(true);
            setTimeout(() => setCopiedCode(false), 2000);
          } catch {
            const ta = document.createElement('textarea');
            ta.value = currentCode;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            setCopiedCode(true);
            setTimeout(() => setCopiedCode(false), 2000);
          }
        };

        const handleClearCurrent = () => {
          if (editingLayer === 'right') {
            onUpdateItem({ ...item, rightImageSvg: '' });
          } else if (editingLayer === 'left') {
            onUpdateItem({ ...item, leftImageSvg: '' });
          } else {
            onUpdateItem({ ...item, imageSvg: '' });
          }
        };

        const handleUpdateCurrent = (val: string) => {
          if (editingLayer === 'right') {
            onUpdateItem({ ...item, rightImageSvg: val });
          } else if (editingLayer === 'left') {
            onUpdateItem({ ...item, leftImageSvg: val });
          } else {
            onUpdateItem({ ...item, imageSvg: val });
          }
        };

        return (
          <div className="bg-slate-950 p-3 sm:p-4 border-t border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Code className="w-3.5 h-3.5" />
                {layerTitle}
                <span className="text-[10px] text-slate-500 font-mono">({formatByteSize(codeByteSize)})</span>
              </span>
              
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCurrent}
                  className="flex items-center gap-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-amber-300 px-2 py-1 rounded-lg font-bold transition-all border border-slate-700 active:scale-95"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                {currentCode && (
                  <button
                    type="button"
                    onClick={handleClearCurrent}
                    className="flex items-center gap-1 text-[10px] bg-slate-800 hover:bg-rose-950 hover:text-rose-300 text-slate-400 px-2 py-1 rounded-lg font-semibold transition-all border border-slate-700"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditingLayer(null)}
                  className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg font-bold transition-all border border-slate-700"
                >
                  Close
                </button>
              </div>
            </div>

            <textarea
              value={currentCode}
              onChange={(e) => handleUpdateCurrent(e.target.value)}
              rows={5}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs font-mono text-slate-300 focus:outline-none focus:border-amber-500 leading-relaxed resize-y"
              placeholder="<svg viewBox='0 0 400 400'>...</svg> or filename.jpg|/9j/..."
              spellCheck={false}
            />

            <p className="text-[10px] text-slate-500 font-mono">
              Tip: Supports SVG markup (<code className="text-amber-400 font-bold">&lt;path&gt;</code>, <code className="text-amber-400 font-bold">&lt;g&gt;</code>) and image base64 (<code className="text-amber-400 font-bold">filename.jpg|/9j/...</code>). Use <code className="text-amber-400 font-bold">VAR_COLOR</code> for palette colors.
            </p>
          </div>
        );
      })()}

      {/* Confirmation Modal for Deleting Item */}
      {isDeleting && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-5 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center gap-3 text-rose-500 dark:text-rose-400 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="p-2 bg-rose-500/10 rounded-xl border border-rose-500/20">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Delete Item?</h3>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              Are you sure you want to delete the item <strong className="text-pink-600 dark:text-pink-400">{item.name || 'Unnamed Item'}</strong> from the <strong className="text-slate-900 dark:text-slate-200">{category.name}</strong> category?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsDeleting(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsDeleting(false);
                  onDeleteItem(item.id);
                }}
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
