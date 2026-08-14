import React from 'react';
import { PartCategory } from '../types';
import {
  Image,
  Feather,
  Scissors,
  User,
  Ear,
  Shirt,
  Eye,
  Sparkles,
  Minus,
  Smile,
  MessageSquare,
  Crown,
  Glasses,
  Upload,
} from 'lucide-react';

interface CategoryNavProps {
  categories: PartCategory[];
  activeCategoryId: string;
  onSelectCategory: (catId: string) => void;
}

// Map category iconName string to Lucide React component
const iconMap: Record<string, React.ReactNode> = {
  Image: <Image className="w-4 h-4" />,
  Feather: <Feather className="w-4 h-4" />,
  Scissors: <Scissors className="w-4 h-4" />,
  User: <User className="w-4 h-4" />,
  Ear: <Ear className="w-4 h-4" />,
  Shirt: <Shirt className="w-4 h-4" />,
  Eye: <Eye className="w-4 h-4" />,
  Sparkles: <Sparkles className="w-4 h-4" />,
  Minus: <Minus className="w-4 h-4" />,
  Smile: <Smile className="w-4 h-4" />,
  MessageSquare: <MessageSquare className="w-4 h-4" />,
  Crown: <Crown className="w-4 h-4" />,
  Glasses: <Glasses className="w-4 h-4" />,
  Upload: <Upload className="w-4 h-4" />,
};

export const CategoryNav: React.FC<CategoryNavProps> = ({
  categories,
  activeCategoryId,
  onSelectCategory,
}) => {
  const visibleCategories = categories.filter(c => c.displayOnMenu);

  return (
    <div className="w-full overflow-x-auto no-scrollbar touch-pan-x overscroll-contain py-1.5 px-1 bg-slate-900/90  rounded-2xl border border-slate-800 shadow-md">
      <div className="flex items-center gap-1.5 min-w-max px-2">
        {visibleCategories.map(cat => {
          const isActive = cat.id === activeCategoryId;
          const icon = iconMap[cat.iconName] || <Sparkles className="w-4 h-4" />;

          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 text-white shadow-md shadow-pink-500/25 scale-105'
                  : 'bg-slate-800/80 text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700/80 border border-slate-700/50'
              }`}
            >
              <span className={isActive ? 'text-white' : 'text-pink-500 dark:text-pink-400'}>{icon}</span>
              <span>{cat.name}</span>
              {cat.partType === 'paired' && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold border transition-colors ${
                    isActive
                      ? 'bg-black/20 text-amber-200 border-amber-200/40'
                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-400/40'
                  }`}
                >
                  Paired
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
