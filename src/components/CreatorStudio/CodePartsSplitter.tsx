import React, { useState, useMemo, useEffect } from 'react';
import {
  splitIntoParts,
  calculateByteSize,
  formatByteSize,
  DEFAULT_CHUNK_SIZE_BYTES,
  downloadTextAsFile,
  downloadAllPartsAsZip,
  recombineParts
} from '../../utils/chunkUtils';
import {
  Scissors,
  Copy,
  Check,
  Download,
  FileArchive,
  Layers,
  FileCode,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Plus,
  Trash2,
  Upload,
  RefreshCw,
  Info
} from 'lucide-react';

interface CodePartsSplitterProps {
  value: string;
  onChange: (newValue: string) => void;
  title?: string;
  filename?: string;
  placeholder?: string;
}

export const CodePartsSplitter: React.FC<CodePartsSplitterProps> = ({
  value,
  onChange,
  title = 'SVG / Image Code',
  filename = 'layer_asset',
  placeholder = '<svg ...> or filename.jpg|/9j/...',
}) => {
  const [chunkLimitKb, setChunkLimitKb] = useState<number>(700);
  const [activePartIndex, setActivePartIndex] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'single' | 'parts' | 'merge'>('single');
  const [copiedPartIdx, setCopiedPartIdx] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [isZipping, setIsZipping] = useState<boolean>(false);

  // For multi-part merge scratchpad
  const [mergeSlots, setMergeSlots] = useState<string[]>(['', '']);

  const maxBytes = useMemo(() => chunkLimitKb * 1024, [chunkLimitKb]);

  const splitResult = useMemo(() => {
    return splitIntoParts(value || '', maxBytes);
  }, [value, maxBytes]);

  const { parts, totalBytes, partCount, partSizes } = splitResult;

  // Auto-switch view if user value is large or if parts count changes
  useEffect(() => {
    if (activePartIndex >= partCount) {
      setActivePartIndex(Math.max(0, partCount - 1));
    }
  }, [partCount, activePartIndex]);

  // Handle single part text edit
  const handlePartChange = (newPartText: string) => {
    const newParts = [...parts];
    newParts[activePartIndex] = newPartText;
    const combined = recombineParts(newParts);
    onChange(combined);
  };

  // Copy single part to clipboard
  const handleCopyPart = async (index: number) => {
    const textToCopy = parts[index] || '';
    if (!textToCopy) return;

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedPartIdx(index);
      setTimeout(() => setCopiedPartIdx(null), 2000);
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = textToCopy;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedPartIdx(index);
      setTimeout(() => setCopiedPartIdx(null), 2000);
    }
  };

  // Copy all parts with clear separator markers
  const handleCopyAllMarked = async () => {
    if (!value) return;
    const cleanName = filename.replace(/\.[^/.]+$/, '');
    const markedText = parts
      .map((p, i) => `=== PART ${i + 1} OF ${partCount} (${cleanName} • ${formatByteSize(partSizes[i])}) ===\n${p}`)
      .join('\n\n');

    try {
      await navigator.clipboard.writeText(markedText);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = markedText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    }
  };

  // Download single part text file
  const handleDownloadPart = (index: number) => {
    const partContent = parts[index] || '';
    if (!partContent) return;
    const cleanName = filename.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
    const pNum = String(index + 1).padStart(2, '0');
    const totNum = String(partCount).padStart(2, '0');
    downloadTextAsFile(partContent, `${cleanName}_part_${pNum}_of_${totNum}.txt`);
  };

  // Download all parts as a zip package
  const handleDownloadZip = async () => {
    if (!value || isZipping) return;
    setIsZipping(true);
    try {
      await downloadAllPartsAsZip(parts, filename, {
        chunkLimitKb,
        originalByteSize: totalBytes,
      });
    } catch (err) {
      console.error('Failed to create parts zip:', err);
    } finally {
      setIsZipping(false);
    }
  };

  // Merge slots into value
  const applyMergeSlots = () => {
    const validChunks = mergeSlots.filter(s => s.trim().length > 0);
    if (validChunks.length === 0) return;
    const merged = recombineParts(validChunks);
    onChange(merged);
    setViewMode(merged.length > maxBytes ? 'parts' : 'single');
  };

  // Handle uploading files into merge slots
  const handleMergeFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList: File[] = Array.from(files);
    // Sort files naturally (e.g. part_1, part_2 or 01, 02)
    fileList.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

    const readPromises = fileList.map((file: File) => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          resolve((event.target?.result as string) || '');
        };
        reader.readAsText(file);
      });
    });

    Promise.all(readPromises).then(texts => {
      const merged = recombineParts(texts);
      onChange(merged);
      setViewMode(merged.length > maxBytes ? 'parts' : 'single');
    });
  };

  const isOverLimit = totalBytes > maxBytes;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 sm:p-4 space-y-3 shadow-inner">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-amber-500/10 text-amber-400 rounded-lg border border-amber-500/20">
            <Scissors className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white tracking-wide">
                {title}
              </span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border ${
                  isOverLimit
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                }`}
              >
                {formatByteSize(totalBytes)}
                {partCount > 1 ? ` • ${partCount} Parts` : ''}
              </span>
            </div>
          </div>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setViewMode('single')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              viewMode === 'single'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Full Code
          </button>
          <button
            type="button"
            onClick={() => setViewMode('parts')}
            className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all ${
              viewMode === 'parts'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Scissors className="w-3 h-3" />
            <span>Parts ({partCount})</span>
            {isOverLimit && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('merge')}
            className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all ${
              viewMode === 'merge'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
            title="Paste or import multi-part chunks to assemble"
          >
            <Layers className="w-3 h-3" />
            <span>Merge</span>
          </button>
        </div>
      </div>

      {/* Part Size Preset Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 bg-slate-950/60 px-3 py-2 rounded-xl border border-slate-800/80">
        <div className="flex items-center gap-1.5">
          <span className="text-slate-400 font-medium">Split Limit:</span>
          <div className="flex items-center gap-1">
            {[350, 500, 700, 1000].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setChunkLimitKb(size)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold transition-all ${
                  chunkLimitKb === size
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/60'
                }`}
              >
                {size} KB {size === 700 ? '⭐' : ''}
              </button>
            ))}
          </div>
        </div>

        {/* Global Export Options for Parts */}
        {partCount > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyAllMarked}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold border border-slate-700 transition-all"
              title="Copy all parts marked with separators"
            >
              {copiedAll ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-amber-400" />}
              <span>{copiedAll ? 'All Copied!' : 'Copy All Parts'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={isZipping}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-bold border border-amber-500/40 transition-all disabled:opacity-50"
              title="Download all split parts in a ZIP archive"
            >
              <FileArchive className="w-3 h-3" />
              <span>{isZipping ? 'Zipping...' : `Download .ZIP (${partCount} Parts)`}</span>
            </button>
          </div>
        )}
      </div>

      {/* MODE 1: SINGLE FULL CODE VIEW */}
      {viewMode === 'single' && (
        <div className="space-y-2">
          {isOverLimit && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-amber-950/40 border border-amber-600/30 text-amber-300 text-xs">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  This code is <strong>{formatByteSize(totalBytes)}</strong> (exceeds {chunkLimitKb} KB max limit).
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('parts')}
                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold rounded-lg shadow-sm shrink-0 flex items-center gap-1"
              >
                <Scissors className="w-3 h-3" />
                <span>View {partCount} Split Parts</span>
              </button>
            </div>
          )}

          <textarea
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={5}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[11px] text-amber-200 focus:outline-none focus:border-amber-500 leading-relaxed shadow-inner"
          />

          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
            <span>
              Format: <strong className="text-slate-400">Screenshot.jpg|/9j/...</strong> or <strong className="text-slate-400">&lt;path /&gt;</strong>
            </span>
            <span>Total size: {formatByteSize(totalBytes)}</span>
          </div>
        </div>
      )}

      {/* MODE 2: PARTS SPLIT VIEW */}
      {viewMode === 'parts' && (
        <div className="space-y-3">
          {/* Parts Navigation Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
            {parts.map((_, idx) => {
              const pSize = partSizes[idx] || 0;
              const isActive = activePartIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePartIndex(idx)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold whitespace-nowrap transition-all border ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                      : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800'
                  }`}
                >
                  <span>Part {idx + 1}/{partCount}</span>
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${
                      isActive
                        ? 'bg-slate-950/30 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {formatByteSize(pSize)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Part Header & Quick Copy Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 px-3 py-2 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-amber-400 font-mono">
                Part {activePartIndex + 1} of {partCount}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                ({formatByteSize(partSizes[activePartIndex] || 0)} / {chunkLimitKb} KB max)
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleCopyPart(activePartIndex)}
                className="flex items-center gap-1 px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg shadow-sm transition-all"
              >
                {copiedPartIdx === activePartIndex ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedPartIdx === activePartIndex
                    ? `Copied Part ${activePartIndex + 1}!`
                    : `Copy Part ${activePartIndex + 1}`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadPart(activePartIndex)}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition-all"
                title={`Download Part ${activePartIndex + 1} as .txt`}
              >
                <Download className="w-3.5 h-3.5" />
              </button>

              {/* Prev / Next Part Buttons */}
              <div className="flex items-center gap-1 ml-1 border-l border-slate-800 pl-2">
                <button
                  type="button"
                  disabled={activePartIndex === 0}
                  onClick={() => setActivePartIndex(p => Math.max(0, p - 1))}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:pointer-events-none"
                  title="Previous Part"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={activePartIndex >= partCount - 1}
                  onClick={() => setActivePartIndex(p => Math.min(partCount - 1, p + 1))}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:pointer-events-none"
                  title="Next Part"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Active Part Textarea */}
          <textarea
            value={parts[activePartIndex] || ''}
            onChange={(e) => handlePartChange(e.target.value)}
            rows={5}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[11px] text-amber-200 focus:outline-none focus:border-amber-500 leading-relaxed shadow-inner"
          />

          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
            <span>
              Editing Part {activePartIndex + 1} will automatically update the full item layer in real-time.
            </span>
            <button
              type="button"
              onClick={handleCopyAllMarked}
              className="text-amber-400 hover:underline font-semibold"
            >
              {copiedAll ? '✓ All Copied' : 'Copy All Parts'}
            </button>
          </div>
        </div>
      )}

      {/* MODE 3: MERGE MULTI-PART SCRATCHPAD */}
      {viewMode === 'merge' && (
        <div className="space-y-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-white">Assemble Multiple Parts</span>
            </div>
            <label className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-bold rounded-lg border border-slate-700 cursor-pointer">
              <Upload className="w-3 h-3" />
              <span>Import .txt Parts</span>
              <input
                type="file"
                multiple
                accept=".txt,.json"
                onChange={handleMergeFilesUpload}
                className="hidden"
              />
            </label>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Paste individual chunks into each slot below or import multiple <code className="text-amber-300">.txt</code> files to stitch them together into the layer.
          </p>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {mergeSlots.map((slot, sIdx) => (
              <div key={sIdx} className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>Part Slot #{sIdx + 1} ({formatByteSize(calculateByteSize(slot))})</span>
                  {mergeSlots.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setMergeSlots(slots => slots.filter((_, i) => i !== sIdx))}
                      className="text-rose-400 hover:text-rose-300 text-[10px]"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <textarea
                  value={slot}
                  onChange={(e) => {
                    const newSlots = [...mergeSlots];
                    newSlots[sIdx] = e.target.value;
                    setMergeSlots(newSlots);
                  }}
                  placeholder={`Paste Part #${sIdx + 1} data here...`}
                  rows={2}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 font-mono text-[10px] text-amber-200 focus:outline-none focus:border-amber-500"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setMergeSlots(slots => [...slots, ''])}
              className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Part Slot</span>
            </button>

            <button
              type="button"
              onClick={applyMergeSlots}
              className="flex items-center gap-1 px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg shadow-md shadow-amber-500/20"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Stitch & Apply Parts</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
