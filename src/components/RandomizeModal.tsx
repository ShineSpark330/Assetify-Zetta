import React from 'react';
import { X, Sparkles, Palette, Puzzle, Dices } from 'lucide-react';

interface RandomizeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRandomizeAll: () => void;
  onRandomizeColors: () => void;
  onRandomizeAssets: () => void;
}

export const RandomizeModal: React.FC<RandomizeModalProps> = ({
  isOpen,
  onClose,
  onRandomizeAll,
  onRandomizeColors,
  onRandomizeAssets,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80  animate-fadeIn">
      <div className="bg-slate-900 border-2 border-slate-700/80 rounded-3xl max-w-md w-full shadow-2xl text-white flex flex-col overflow-hidden">
        {/* Fixed Header with Close Button */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center text-xl shadow-lg shrink-0">
              🎲
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">Randomize Character</h2>
              <p className="text-xs text-slate-400 font-medium">
                Choose how you want to shuffle!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white flex items-center justify-center transition-all border border-slate-700 shrink-0 shadow-sm"
            title="Close"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {/* Option 1: Randomize ALL */}
          <button
            onClick={() => {
              onRandomizeAll();
              onClose();
            }}
            className="w-full p-4 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-pink-500 hover:from-amber-600 hover:to-pink-600 text-white font-bold text-left shadow-lg shadow-pink-500/20 transition-all hover:scale-[1.02] active:scale-98 flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                <Dices className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="text-sm font-extrabold uppercase tracking-wide">
                  Randomize All
                </div>
                <div className="text-xs text-white/80 font-medium">
                  Shuffle both assets and colors completely
                </div>
              </div>
            </div>
            <Sparkles className="w-5 h-5 text-amber-200 opacity-80 group-hover:scale-125 transition-transform" />
          </button>

          {/* Option 2: Just Colors */}
          <button
            onClick={() => {
              onRandomizeColors();
              onClose();
            }}
            className="w-full p-4 rounded-2xl bg-slate-800 hover:bg-slate-750 border border-slate-700/80 text-white font-bold text-left transition-all hover:scale-[1.02] active:scale-98 flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
                <Palette className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-purple-200">
                  Just Colors & Tints
                </div>
                <div className="text-xs text-slate-400 font-medium">
                  Keep current asset choices, shuffle palettes
                </div>
              </div>
            </div>
          </button>

          {/* Option 3: Just Assets */}
          <button
            onClick={() => {
              onRandomizeAssets();
              onClose();
            }}
            className="w-full p-4 rounded-2xl bg-slate-800 hover:bg-slate-750 border border-slate-700/80 text-white font-bold text-left transition-all hover:scale-[1.02] active:scale-98 flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                <Puzzle className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-emerald-200">
                  Just Assets & Parts
                </div>
                <div className="text-xs text-slate-400 font-medium">
                  Keep current color palette, shuffle clothes & features
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
