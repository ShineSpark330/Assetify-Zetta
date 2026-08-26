export type PartType = 'standard' | 'paired'; // 'paired' means L-R paired parts like eyes, irises, arms, ears

export interface LayerConfig {
  id: string;
  name: string;
  zIndex: number; // Higher zIndex renders on top
  subType?: 'single' | 'left' | 'right'; // For paired parts with distinct left/right layers
}

export interface PartCategory {
  id: string;
  name: string;
  iconName: string; // Lucide icon name or SVG path
  partType: PartType;
  allowColoring: boolean;
  allowTransform: boolean;
  allowSpacing?: boolean; // Inward / Outward spacing (ONLY applicable when partType === 'paired')
  defaultColorId?: string;
  displayOnMenu: boolean;
  canRemove: boolean;
  // Positioning constraints for Creator Studio
  moveStep: number; // e.g. 4px per click
  moveLimitX: number; // max pixels left/right
  moveLimitY: number; // max pixels up/down
  spacingStep: number; // inward / outward spacing step
  spacingLimit: number; // max inward/outward offset
  rotateStep: number; // e.g. 5 degrees
  scaleStep: number; // e.g. 0.05
  clipToCategoryId?: string; // Optional ID of an underlying category to clip this category to
}

export interface AssetItem {
  id: string;
  categoryId: string;
  name: string;
  thumbnailSvg?: string; // Inline SVG preview or thumbnail URL
  imageSvg?: string; // Main SVG vector content or URL
  // For paired items (e.g., left and right eye in one item):
  leftImageSvg?: string;
  rightImageSvg?: string;
  // Sub-layer support (e.g. Hair back layer vs Hair front layer)
  backLayerSvg?: string;
  frontLayerSvg?: string;
  isCustomUpload?: boolean;
  isPublic?: boolean;
}

export interface ColorOption {
  id: string;
  hex: string;
  name: string;
  hue?: number; // Hue rotation in degrees (0..360, default 0)
  brightness?: number; // Brightness percentage (0..200, default 100)
  opacity?: number; // Image / Layer Opacity percentage (0..100, default 100)
  colorOpacity?: number; // Color / Tint Opacity percentage (0..100, default 100)
  isCustom?: boolean; // True if created by user
}

export interface PartTransform {
  x: number; // horizontal move offset
  y: number; // vertical move offset
  scale: number; // uniform scale (legacy/default)
  scaleX?: number; // horizontal scale
  scaleY?: number; // vertical scale
  rotation: number; // in degrees
  symmetricRotation?: number; // in degrees, symmetrical/mirrored rotation for paired parts
  spacing: number; // Inward / Outward spacing (for paired parts)
  flipX: boolean; // flip horizontally
  flipY?: boolean; // flip vertically
  skewX?: number; // horizontal skew
  skewY?: number; // vertical skew
  pivotX?: number; // horizontal pivot offset relative to center
  pivotY?: number; // vertical pivot offset relative to center
}

export interface PartSelection {
  itemId: string | null; // null if removed/none
  colorId: string; // selected color id
  transform: PartTransform;
}

export interface CharacterState {
  selections: Record<string, PartSelection>; // categoryId -> selection
  backgroundColor: string; // hex or 'transparent'
  backgroundPattern: string; // 'none' | 'checkered' | 'stripes' | 'dots' | 'gradient'
}

export interface SavedCreation {
  id: string;
  title: string;
  createdAt: string;
  dataUrl: string; // Compressed PNG base64 data URL preview
  state: CharacterState;
  tags?: string[];
}

export interface PicrewMakerPreset {
  id: string;
  title: string;
  author: string;
  description: string;
  categories: PartCategory[];
  items: AssetItem[];
  palettes: Record<string, ColorOption[]>; // categoryId -> ColorOption[]
  // Optional character state, selections, move/scale/pivot transforms, and move multiple configuration
  characterState?: CharacterState;
  defaultCharacterState?: CharacterState;
  selectedItems?: Record<string, string | null>;
  selectedColors?: Record<string, string>;
  transforms?: Record<string, PartTransform>;
  moveMultiple?: {
    selectedCategoryIds?: string[];
    categoryTransforms?: Record<string, PartTransform>;
  };
}

export type AnimationMode = 'by_frame' | 'keyframe_tween';
export type TweenEasing = 'linear' | 'ease_in_out' | 'smooth' | 'elastic' | 'bounce';
export type PreviewQuality = 'ultra_low' | 'lowest' | 'low' | 'medium' | 'high';

export interface AnimationKeyframe {
  id: string;
  name: string;
  durationMs: number; // Frame duration in milliseconds (e.g. 150ms)
  state: CharacterState;
  easing?: TweenEasing;
}

export interface AnimationProject {
  id: string;
  title: string;
  fps: number;
  loop: boolean;
  animationMode?: AnimationMode;
  tweenEasing?: TweenEasing;
  keyframes: AnimationKeyframe[];
}

export interface AnimationExportContext {
  keyframes: AnimationKeyframe[];
  animationMode?: AnimationMode;
  fps?: number;
  loop?: boolean;
  tweenEasing?: TweenEasing;
  tweenInBetweens?: number;
}
