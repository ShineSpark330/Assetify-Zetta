import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { SavedCreation, CharacterState } from '../types';
import {
  Image as GalleryIcon,
  Download,
  Trash2,
  Edit,
  Copy,
  Check,
  Search,
  Sparkles,
  Heart,
  Upload,
  X,
  AlertTriangle,
} from 'lucide-react';

interface PersonalGalleryProps {
  savedCreations: SavedCreation[];
  onLoadCreationToEditor: (creation: SavedCreation) => void;
  onDeleteCreation: (id: string) => void;
  onStartNewCharacter: () => void;
  onSaveImportedCreation?: (creation: SavedCreation) => void;
}

export const PersonalGallery: React.FC<PersonalGalleryProps> = ({
  savedCreations,
  onLoadCreationToEditor,
  onDeleteCreation,
  onStartNewCharacter,
  onSaveImportedCreation,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal States
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  // Deletion Confirmation State
  const [deletingCreation, setDeletingCreation] = useState<SavedCreation | null>(null);

  const filtered = savedCreations.filter(c =>
    c.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopyJson = (creation: SavedCreation) => {
    navigator.clipboard.writeText(JSON.stringify(creation.state, null, 2));
    setCopiedId(creation.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownloadImage = (creation: SavedCreation) => {
    const a = document.createElement('a');
    a.href = creation.dataUrl;
    a.download = `${creation.title.toLowerCase().replace(/\s+/g, '_')}_picrew.png`;
    a.click();
  };

  // Import Character logic with strict format validation
  const handleImportSubmit = () => {
    setImportError(null);
    const trimmed = importText.trim();
    if (!trimmed) {
      setImportError('Not a valid format!');
      return;
    }

    try {
      const parsed = JSON.parse(trimmed);
      let characterStateToLoad: CharacterState | null = null;

      if (parsed && typeof parsed === 'object') {
        if (parsed.selections && typeof parsed.selections === 'object') {
          characterStateToLoad = parsed as CharacterState;
        } else if (parsed.state && parsed.state.selections && typeof parsed.state.selections === 'object') {
          characterStateToLoad = parsed.state as CharacterState;
        }
      }

      if (!characterStateToLoad || !characterStateToLoad.selections) {
        setImportError('Not a valid format!');
        return;
      }

      // Format is valid! Create imported creation object
      const importedCreation: SavedCreation = {
        id: 'imported-' + Date.now(),
        title: (parsed.title && typeof parsed.title === 'string') ? `Imported ${parsed.title}` : 'Imported O.C.',
        createdAt: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        dataUrl: (parsed.dataUrl && typeof parsed.dataUrl === 'string') ? parsed.dataUrl : '',
        state: characterStateToLoad,
        tags: ['Imported', 'Picrew'],
      };

      if (onSaveImportedCreation) {
        onSaveImportedCreation(importedCreation);
      }

      // Load imported creation straight into Dress Up Editor
      onLoadCreationToEditor(importedCreation);

      // Clean up modal
      setShowImportModal(false);
      setImportText('');
    } catch (err) {
      setImportError('Not a valid format!');
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-4 text-slate-900 dark:text-slate-100">
      {/* Gallery Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Heart className="w-6 h-6 text-pink-500 fill-current" />
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Personal Gallery
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Your saved O.C. creations, ready to load, share, or download as PNGs.
          </p>
        </div>

        {/* Action Header Buttons: New Character + Import Character */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setImportText('');
              setImportError(null);
              setShowImportModal(true);
            }}
            className="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl border border-slate-300 dark:border-slate-700 transition-all active:scale-95 flex items-center gap-1.5 shadow-sm"
          >
            <Upload className="w-3.5 h-3.5 text-pink-500" />
            <span>Import Character</span>
          </button>

          <button
            onClick={onStartNewCharacter}
            className="px-4 py-2 bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:from-pink-600 hover:to-amber-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-pink-500/20 transition-all active:scale-95 flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>New Character</span>
          </button>
        </div>
      </div>

      {/* Search Input */}
      {savedCreations.length > 0 && (
        <div className="relative mb-6 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search saved creations by name..."
            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-2xl pl-10 pr-4 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-pink-500 shadow-sm"
          />
        </div>
      )}

      {/* Empty State */}
      {savedCreations.length === 0 ? (
        <div className="bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 rounded-3xl p-12 text-center max-w-md mx-auto my-8 shadow-md">
          <div className="w-16 h-16 rounded-3xl bg-pink-500/10 text-pink-500 border border-pink-500/20 flex items-center justify-center mx-auto mb-4">
            <GalleryIcon className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
            No Saved Creations Yet
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-6">
            Design your avatar in the Dress Up Maker, then tap "Finish & Save" or click the Heart icon to store it in your personal gallery!
          </p>
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => {
                setImportText('');
                setImportError(null);
                setShowImportModal(true);
              }}
              className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl border border-slate-300 dark:border-slate-700 transition-all flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4 text-pink-500" />
              <span>Import Character</span>
            </button>
            <button
              onClick={onStartNewCharacter}
              className="px-5 py-2.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-pink-500/25 transition-all flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>Start Designing Now</span>
            </button>
          </div>
        </div>
      ) : (
        /* Gallery Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filtered.map(creation => (
            <div
              key={creation.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-pink-500/50 dark:hover:border-slate-700 rounded-3xl overflow-hidden shadow-lg transition-all hover:-translate-y-1 group flex flex-col"
            >
              {/* Image Box */}
              <div className="relative aspect-[3/2] bg-slate-100 dark:bg-slate-950 flex items-center justify-center overflow-hidden">
                <div
                  className="absolute inset-0 opacity-20 dark:opacity-40"
                  style={{
                    backgroundImage: `
                      linear-gradient(45deg, #94a3b8 25%, transparent 25%), 
                      linear-gradient(-45deg, #94a3b8 25%, transparent 25%), 
                      linear-gradient(45deg, transparent 75%, #94a3b8 75%), 
                      linear-gradient(-45deg, transparent 75%, #94a3b8 75%)
                    `,
                    backgroundSize: '16px 16px',
                  }}
                />
                {creation.dataUrl ? (
                  <img
                    src={creation.dataUrl}
                    alt={creation.title}
                    className="relative w-full h-full object-contain transition-transform group-hover:scale-105"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                    <GalleryIcon className="w-12 h-12 mb-2 text-pink-400 opacity-60" />
                    <span className="text-xs font-semibold text-slate-500">Imported Code Data</span>
                  </div>
                )}

                <div className="absolute top-2 right-2 bg-slate-900/80  px-2 py-0.5 rounded-full text-[10px] font-mono text-slate-200 border border-slate-700">
                  {creation.createdAt}
                </div>
              </div>

              {/* Body Details */}
              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">
                    {creation.title}
                  </h4>
                  {creation.tags && (
                    <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                      {creation.tags.map((tag, i) => (
                        <span
                          key={i}
                          className="text-[10px] bg-pink-500/10 text-pink-600 dark:text-pink-300 border border-pink-500/20 px-2 py-0.5 rounded-full font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Card Actions */}
                <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <button
                    onClick={() => onLoadCreationToEditor(creation)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-pink-500 dark:bg-slate-800 dark:hover:bg-pink-500 text-slate-700 dark:text-slate-300 hover:text-white flex items-center justify-center transition-all"
                    title="Load into Dress Up Editor"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleDownloadImage(creation)}
                    disabled={!creation.dataUrl}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-amber-500 dark:bg-slate-800 dark:hover:bg-amber-500 text-slate-700 dark:text-slate-300 hover:text-slate-950 flex items-center justify-center transition-all disabled:opacity-40"
                    title="Download PNG"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleCopyJson(creation)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-purple-500 dark:bg-slate-800 dark:hover:bg-purple-500 text-slate-700 dark:text-slate-300 hover:text-white flex items-center justify-center transition-all"
                    title="Copy Character JSON State"
                  >
                    {copiedId === creation.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    onClick={() => setDeletingCreation(creation)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-rose-500 dark:bg-slate-800 dark:hover:bg-rose-500 text-slate-700 dark:text-slate-300 hover:text-white flex items-center justify-center transition-all"
                    title="Delete Creation"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingCreation && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80  animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border-2 border-rose-500/40 rounded-3xl max-w-sm w-full p-6 shadow-2xl text-slate-900 dark:text-white space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-500 border border-rose-500/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Delete Character?</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 p-3 rounded-2xl border border-slate-200 dark:border-slate-700">
              Are you sure you want to delete <span className="font-bold text-rose-500">"{deletingCreation.title}"</span> from your personal gallery?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDeletingCreation(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDeleteCreation(deletingCreation.id);
                  setDeletingCreation(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs shadow-lg shadow-rose-500/25 transition-all flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Yes, Delete</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Import Character Modal */}
      {showImportModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80  animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 rounded-3xl max-w-md w-full p-6 shadow-2xl text-slate-900 dark:text-white space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-pink-500" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Import Character Code
                </h3>
              </div>
              <button
                onClick={() => setShowImportModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              Paste the character JSON code copied from another creation or exported avatar file:
            </p>

            <div className="space-y-1">
              <textarea
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportError(null);
                }}
                placeholder='Paste character JSON here e.g. { "selections": { ... } }'
                rows={6}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-2xl p-3 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-pink-500 resize-none shadow-inner"
              />

              {importError && (
                <div className="flex items-center gap-1.5 text-rose-500 text-xs font-bold pt-1 animate-fadeIn">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleImportSubmit}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-xs shadow-lg shadow-pink-500/25 transition-all flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Character</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
