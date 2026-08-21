import React, { useState } from 'react';
import {
  X,
  Sparkles,
  MoveHorizontal,
  Upload,
  Settings,
  Palette,
  Eye,
  Target,
  Grid,
  HelpCircle,
  Sliders,
  ChevronDown,
  ChevronUp,
  Crosshair,
  BookOpen,
} from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface FAQItem {
  question: string;
  answer: string;
  category: 'Editing' | 'Imports' | 'Export' | 'Developer';
}

const FAQ_DATA: FAQItem[] = [
  {
    category: 'Editing',
    question: 'How do I move, scale, or rotate a body part or item?',
    answer:
      'Select any layer (like Hair, Eyes, or Clothes), then tap the "🎯 Move & Scale" tab above the item grid. You can adjust X/Y position, Scale X/Y, Rotation, and Spacing using sliders or directional nudging buttons.',
  },
  {
    category: 'Editing',
    question: 'How does the Pivot Point & Rotation Anchor work?',
    answer:
      'Tap the "📍 Pivot" tab above the item selector. This lets you set the rotation center anchor anywhere on the layer! You can use quick anchor presets (Top-Left, Center, Bottom, etc.) or nudge the pivot point to achieve realistic limb, wing, or accessory rotations.',
  },
  {
    category: 'Editing',
    question: 'What is X-Ray Focus Mode (eye icon)?',
    answer:
      'X-Ray mode dims upper overlapping layers (such as front hair bangs, hats, or glasses) with semi-transparency so you can clearly see and edit hidden facial features like eyes, pupils, and nose.',
  },
  {
    category: 'Editing',
    question: 'How do I adjust inward / outward eye distance for paired items?',
    answer:
      'For paired layers (Eyes, Irises, Eyebrows, Ears, Wings), go to Move & Scale or Alignment controls and use the Spacing slider or tap Inward (→←) / Outward (←→) buttons.',
  },
  {
    category: 'Imports',
    question: 'Can I upload my own custom PNG/SVG artwork or stickers?',
    answer:
      'Yes! Tap "Custom Imports" in the category bar, or click "Import Image" inside the item grid. Upload any PNG, JPG, or SVG file from your device to place, scale, rotate, and recolor custom stickers on your character!',
  },
  {
    category: 'Export',
    question: 'How do I export my avatar with a transparent background?',
    answer:
      'Click "Save & Export" or the Camera button, then enable the "Transparent PNG" toggle before saving. This removes the canvas background so your avatar can be used as a clean Discord avatar, sticker, or game sprite!',
  },
  {
    category: 'Developer',
    question: 'How do I reorder layers or change Z-Index in Developer Studio?',
    answer:
      'Switch to "Developer Studio" in the top navigation menu, then navigate to "Layers & Z-Index". Use the UP/DOWN arrows to rearrange layer order (e.g. place rear hair behind the body or glasses above hair).',
  },
  {
    category: 'Developer',
    question: 'Who created Assetify Zetta and where can I follow for updates?',
    answer:
      'Assetify Zetta is developed and illustrated by ShineSpark. You can visit the official YouTube channel at https://m.youtube.com/c/ShineSpark330 or tap the YouTube / Socials icon in the top navigation bar to access developer links and tutorials!',
  },
  {
    category: 'Export',
    question: 'Where are my saved avatars stored?',
    answer:
      'All saved characters are stored locally in "My Gallery" inside your web browser. You can load, edit, duplicate, or delete saved creations anytime without losing your progress.',
  },
];

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'faq' | 'guide'>('faq');
  const [expandedFaqIndex, setExpandedFaqIndex] = useState<number | null>(0);

  if (!isOpen) return null;

  const toggleFaq = (idx: number) => {
    setExpandedFaqIndex(expandedFaqIndex === idx ? null : idx);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 animate-fadeIn">
      <div className="bg-slate-900 border-2 border-slate-700/80 rounded-3xl max-w-lg w-full shadow-2xl text-white max-h-[85vh] flex flex-col overflow-hidden">
        {/* Fixed Header with Close Button */}
        <div className="p-4 border-b border-slate-800 bg-slate-900 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-pink-500/20 border border-pink-500/30 flex items-center justify-center text-pink-400">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold tracking-tight">Help & Frequently Asked Questions</h2>
                <p className="text-[11px] text-slate-400">Everything you need to know about Picrew Studio</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white flex items-center justify-center transition-all border border-slate-700 shrink-0 shadow-sm"
              title="Close Modal"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Sub Tab Buttons */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('faq')}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'faq'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/25'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>FAQ Questions</span>
            </button>
            <button
              onClick={() => setActiveTab('guide')}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'guide'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/25'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Features Guide</span>
            </button>
          </div>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-4 overflow-y-auto space-y-3 text-xs text-slate-300">
          {activeTab === 'faq' ? (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-400 mb-2">
                Click any question below to reveal detailed answers and tips:
              </p>
              {FAQ_DATA.map((item, index) => {
                const isOpenFaq = expandedFaqIndex === index;
                return (
                  <div
                    key={index}
                    className="bg-slate-950/80 border border-slate-800 rounded-2xl overflow-hidden transition-all hover:border-slate-700"
                  >
                    <button
                      onClick={() => toggleFaq(index)}
                      className="w-full text-left p-3.5 flex items-center justify-between gap-2.5 font-semibold text-slate-200 text-xs hover:text-pink-300 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider bg-slate-800 text-pink-400 border border-slate-700 shrink-0">
                          {item.category}
                        </span>
                        <span>{item.question}</span>
                      </div>
                      {isOpenFaq ? (
                        <ChevronUp className="w-4 h-4 text-pink-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                    </button>
                    {isOpenFaq && (
                      <div className="px-3.5 pb-3.5 pt-1 text-[11px] text-slate-300 border-t border-slate-800/80 leading-relaxed bg-slate-900/50">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Feature Guide Sections */}
              <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-2">
                <h3 className="font-bold text-pink-400 text-sm flex items-center gap-2">
                  <Eye className="w-4 h-4 text-pink-400" />
                  1. Canvas Header Action Tools
                </h3>
                <p className="leading-relaxed text-slate-300">
                  The toolbar above the avatar canvas contains quick visibility and editing tools:
                </p>
                <ul className="space-y-2 pl-1 pt-1">
                  <li className="flex items-start gap-2">
                    <div className="p-1 bg-amber-500/20 text-amber-400 rounded-md mt-0.5 flex-shrink-0 border border-amber-500/30">
                      <Eye className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <strong className="text-amber-300">X-Ray Focus Mode:</strong> Dims upper layers (like bang hair or glasses) so you can clearly see and edit hidden facial parts underneath (like eyes, pupils, or nose).
                    </div>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="p-1 bg-pink-500/20 text-pink-400 rounded-md mt-0.5 flex-shrink-0 border border-pink-500/30">
                      <Target className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <strong className="text-pink-300">Target Highlight Box:</strong> Highlights the active layer boundary on the canvas so you can locate and position it precisely.
                    </div>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="p-1 bg-indigo-500/20 text-indigo-400 rounded-md mt-0.5 flex-shrink-0 border border-indigo-500/30">
                      <Grid className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <strong className="text-indigo-300">Checkered Grid Toggle:</strong> Toggles transparent checkerboard background on or off.
                    </div>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="p-1 bg-amber-500/20 text-amber-300 rounded-md mt-0.5 flex-shrink-0 border border-amber-500/30 font-extrabold text-[10px] w-5 h-5 flex items-center justify-center">
                      UI
                    </div>
                    <div>
                      <strong className="text-amber-300">Hide / Show UI:</strong> Hides or shows floating canvas control buttons (camera, zoom, move, dice) for a clean, unobstructed view of your character.
                    </div>
                  </li>
                </ul>
              </div>

              {/* Section 2 */}
              <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1.5">
                <h3 className="font-bold text-emerald-400 text-sm flex items-center gap-2">
                  <Sliders className="w-4 h-4" />
                  2. Edit View Modes & Pivot Anchor
                </h3>
                <p className="leading-relaxed text-slate-300">
                  Switch view modes using the buttons above the asset picker:
                </p>
                <ul className="list-disc pl-4 space-y-1 text-slate-300 pt-0.5">
                  <li><strong>Items:</strong> Clean item grid view for rapid browsing.</li>
                  <li><strong>Move & Scale:</strong> Position, scale, rotation, and spacing controls for the active layer.</li>
                  <li><strong>Pivot:</strong> Set rotation anchor points (Top, Center, Bottom) with live HUD feedback.</li>
                  <li><strong>Move Multiple:</strong> Select all or multiple specific layers to move, scale, rotate, or flip them together simultaneously!</li>
                </ul>
              </div>

              {/* Section 3 */}
              <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1.5">
                <h3 className="font-bold text-amber-400 text-sm flex items-center gap-2">
                  <MoveHorizontal className="w-4 h-4" />
                  3. Paired Parts: Spacing & Symmetrical Rotation
                </h3>
                <p className="leading-relaxed text-slate-300">
                  For paired layers like <strong>Wings, Ears, Eyes, Irises, and Eyebrows</strong>:
                </p>
                <ul className="list-disc pl-4 space-y-1 text-slate-300 pt-0.5">
                  <li><strong>Inward →← / Outward ←→ Spacing:</strong> Adjust distance between paired items for custom proportions.</li>
                  <li><strong>Symmetrical Rotate (↺ ↻ / ↻ ↺):</strong> Located right next to the standard rotation controls, this rotates paired sides in mirrored opposite directions to flap wings, tilt ears, or angle eyebrows symmetrically!</li>
                </ul>
              </div>

              {/* Section 4 */}
              <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1.5">
                <h3 className="font-bold text-pink-400 text-sm flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  4. Custom Image Import & Stickers
                </h3>
                <p className="leading-relaxed text-slate-300">
                  Tap the <strong>Import Image</strong> button in the asset selector or switch to the <strong>Custom Imports</strong> category. You can upload any PNG, JPG, or SVG image from your device and position, scale, rotate, and color it directly on your avatar!
                </p>
              </div>

              {/* Section 5 */}
              <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1.5">
                <h3 className="font-bold text-indigo-400 text-sm flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  5. Developer Studio Mode
                </h3>
                <p className="leading-relaxed text-slate-300">
                  Switch to <strong>Developer Studio</strong> in the top header bar to customize the Picrew maker itself! Configure category movement limits, rearrange Z-Index layer ordering, define L-R paired sub-layers, add color palettes, or export/import complete JSON maker presets.
                </p>
              </div>

              {/* Section 6 */}
              <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1.5">
                <h3 className="font-bold text-rose-400 text-sm flex items-center gap-2">
                  <Palette className="w-4 h-4" />
                  6. Transparent PNG & Personal Gallery
                </h3>
                <p className="leading-relaxed text-slate-300">
                  When saving your character, toggle <strong>Transparent PNG</strong> to remove the background layer for clean use in Discord avatars, sticker packs, or games. Save creations to your <strong>Personal Gallery</strong> to re-edit anytime!
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="p-3 bg-slate-900 border-t border-slate-800 shrink-0">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-xs rounded-xl transition-all shadow-md shadow-pink-500/20 active:scale-98"
          >
            Got It!
          </button>
        </div>
      </div>
    </div>
  );
};


