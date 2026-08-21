import React from 'react';
import { AlertTriangle, RefreshCw, X, Download, RotateCcw } from 'lucide-react';

export type ResetType = 'studio' | 'character';

interface ResetConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  resetType: ResetType;
  onExportBackup?: () => void;
}

export const ResetConfirmModal: React.FC<ResetConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  resetType,
  onExportBackup,
}) => {
  if (!isOpen) return null;

  const isStudio = resetType === 'studio';

  return (
    <div
      id="reset-confirm-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        id="reset-confirm-modal"
        className="bg-slate-900 border-2 border-slate-700/80 rounded-3xl max-w-md w-full shadow-2xl text-white flex flex-col overflow-hidden animate-scaleUp"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center border shadow-lg shrink-0 ${
                isStudio
                  ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                  : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
              }`}
            >
              {isStudio ? (
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              ) : (
                <RotateCcw className="w-5 h-5 text-amber-400" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-white">
                {isStudio ? 'Reset Developer Studio?' : 'Reset Character?'}
              </h2>
              <p className="text-xs text-slate-400 font-medium">
                {isStudio
                  ? 'Reverts all studio settings to factory default'
                  : 'Restores avatar to default starting state'}
              </p>
            </div>
          </div>

          <button
            id="btn-close-reset-modal"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-all border border-slate-700 shrink-0"
            title="Cancel"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4">
          <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 text-xs text-slate-300 leading-relaxed space-y-2">
            <p className="font-semibold text-slate-200">
              {isStudio
                ? 'Are you sure you want to reset all studio configurations?'
                : 'Are you sure you want to reset your current avatar?'}
            </p>

            {isStudio ? (
              <ul className="space-y-1.5 text-[11px] text-slate-400 pl-1">
                <li className="flex items-start gap-1.5">
                  <span className="text-rose-400 font-bold">•</span>
                  <span>All custom items, layer SVGs & base64 uploads will be cleared.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-rose-400 font-bold">•</span>
                  <span>Part categories, L-R paired settings & Z-Index layers will revert.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-rose-400 font-bold">•</span>
                  <span>Color palette swatches will return to factory defaults.</span>
                </li>
              </ul>
            ) : (
              <p className="text-[11px] text-slate-400">
                All selected items, custom colors, position transforms, and rotation pivots will be reset to their default starting pose.
              </p>
            )}
          </div>

          {/* Quick backup tip for studio */}
          {isStudio && onExportBackup && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
              <span className="text-[11px] font-medium">Want to save your current work first?</span>
              <button
                id="btn-export-backup-before-reset"
                type="button"
                onClick={() => {
                  onExportBackup();
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 font-bold text-[10px] transition-all"
              >
                <Download className="w-3 h-3" />
                <span>Save JSON Backup</span>
              </button>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              id="btn-cancel-reset"
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold border border-slate-700 transition-all"
            >
              Cancel
            </button>

            <button
              id="btn-confirm-reset"
              type="button"
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold shadow-lg transition-all ${
                isStudio
                  ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-rose-600/20'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 shadow-amber-500/20'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isStudio ? 'Yes, Reset Studio' : 'Yes, Reset Character'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
