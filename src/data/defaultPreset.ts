import { PicrewMakerPreset, ColorOption, PartCategory, AssetItem } from '../types';

export const DEFAULT_COLORS: Record<string, ColorOption[]> = {
  skin: [
    { id: 'skin-1', hex: '#FFE0BD', name: 'Fair' },
    { id: 'skin-2', hex: '#F1C27D', name: 'Peach' },
    { id: 'skin-3', hex: '#FFDBAC', name: 'Warm Beige' },
    { id: 'skin-4', hex: '#E0AC69', name: 'Honey Tan' },
    { id: 'skin-5', hex: '#C68642', name: 'Caramel' },
    { id: 'skin-6', hex: '#8D5B4C', name: 'Deep Bronze' },
    { id: 'skin-7', hex: '#523326', name: 'Espresso' },
    { id: 'skin-8', hex: '#D4F1F9', name: 'Ice Fair' },
    { id: 'skin-9', hex: '#E1D5E7', name: 'Pastel Lilac' },
    { id: 'skin-10', hex: '#D5E8D4', name: 'Fantasy Mint' },
  ],
  iris: [
    { id: 'iris-1', hex: '#4A3B32', name: 'Dark Brown' },
    { id: 'iris-2', hex: '#2B5B84', name: 'Sapphire Blue' },
    { id: 'iris-3', hex: '#3E8E41', name: 'Emerald Green' },
    { id: 'iris-4', hex: '#8E44AD', name: 'Violet Amethyst' },
    { id: 'iris-5', hex: '#E67E22', name: 'Warm Amber' },
    { id: 'iris-6', hex: '#E74C3C', name: 'Crimson Red' },
    { id: 'iris-7', hex: '#F1C40F', name: 'Golden Yellow' },
    { id: 'iris-8', hex: '#1ABC9C', name: 'Cyan Teal' },
    { id: 'iris-9', hex: '#E84393', name: 'Hot Pink' },
    { id: 'iris-10', hex: '#2D3436', name: 'Obsidian Gray' },
  ],
  hair: [
    { id: 'hair-1', hex: '#1E1E24', name: 'Obsidian Black' },
    { id: 'hair-2', hex: '#4A2E1B', name: 'Espresso Brown' },
    { id: 'hair-3', hex: '#8C5229', name: 'Chestnut' },
    { id: 'hair-4', hex: '#F5C26B', name: 'Golden Blonde' },
    { id: 'hair-5', hex: '#C0392B', name: 'Auburn Red' },
    { id: 'hair-6', hex: '#FF9FF3', name: 'Bubblegum Pink' },
    { id: 'hair-7', hex: '#A29BFE', name: 'Lavender' },
    { id: 'hair-8', hex: '#74B9FF', name: 'Sky Blue' },
    { id: 'hair-9', hex: '#55E6C1', name: 'Mint Green' },
    { id: 'hair-10', hex: '#DFE6E9', name: 'Silver White' },
  ],
  clothes: [
    { id: 'c-1', hex: '#FFFFFF', name: 'Pure White' },
    { id: 'c-2', hex: '#2D3436', name: 'Dark Gray' },
    { id: 'c-3', hex: '#FF7675', name: 'Coral Pink' },
    { id: 'c-4', hex: '#74B9FF', name: 'Soft Blue' },
    { id: 'c-5', hex: '#55E6C1', name: 'Mint' },
    { id: 'c-6', hex: '#FDCB6E', name: 'Mustard' },
    { id: 'c-7', hex: '#6C5CE7', name: 'Royal Purple' },
    { id: 'c-8', hex: '#D63031', name: 'Ruby Red' },
    { id: 'c-9', hex: '#20BF6B', name: 'Forest Green' },
  ],
  wings: [
    { id: 'w-1', hex: '#FFFFFF', name: 'White Feather' },
    { id: 'w-2', hex: '#F5D0A9', name: 'Peach Cream' },
    { id: 'w-3', hex: '#2D3436', name: 'Shadow Black' },
    { id: 'w-4', hex: '#FFD700', name: 'Gold' },
    { id: 'w-5', hex: '#A29BFE', name: 'Mystic Purple' },
  ],
  horns: [
    { id: 'h-1', hex: '#FFD700', name: 'Gold' },
    { id: 'h-2', hex: '#FFFFFF', name: 'Pearl White' },
    { id: 'h-3', hex: '#2D3436', name: 'Demon Black' },
    { id: 'h-4', hex: '#FF7675', name: 'Coral Red' },
  ],
  background: [
    { id: 'bg-1', hex: '#F7D6B3', name: 'Warm Gingham Orange' },
    { id: 'bg-2', hex: '#F8BBD0', name: 'Pastel Pink' },
    { id: 'bg-3', hex: '#BBDEFB', name: 'Sky Blue' },
    { id: 'bg-4', hex: '#C8E6C9', name: 'Mint Green' },
    { id: 'bg-5', hex: '#E1BEE7', name: 'Soft Purple' },
    { id: 'bg-6', hex: '#FFF9C4', name: 'Sunshine Yellow' },
    { id: 'bg-7', hex: '#37474F', name: 'Dark Slate' },
    { id: 'bg-8', hex: 'transparent', name: 'Transparent' },
  ],
  eyes: [
    { id: 'eye-1', hex: '#2D3436', name: 'Dark Obsidian' },
    { id: 'eye-2', hex: '#4A2E1B', name: 'Espresso' },
    { id: 'eye-3', hex: '#1E1E24', name: 'Deep Black' },
    { id: 'eye-4', hex: '#8E44AD', name: 'Violet Line' },
    { id: 'eye-5', hex: '#E74C3C', name: 'Crimson Line' },
    { id: 'eye-6', hex: '#2B5B84', name: 'Navy Line' },
    { id: 'eye-7', hex: '#3E8E41', name: 'Forest Line' },
    { id: 'eye-8', hex: '#FFFFFF', name: 'Pure White' },
  ],
  nose: [
    { id: 'nose-1', hex: '#2D3436', name: 'Dark Outline' },
    { id: 'nose-2', hex: '#4A2E1B', name: 'Brown Outline' },
    { id: 'nose-3', hex: '#FFE0BD', name: 'Skin Fair' },
    { id: 'nose-4', hex: '#FF7675', name: 'Soft Blush' },
    { id: 'nose-5', hex: '#FFFFFF', name: 'White' },
  ],
  mouth: [
    { id: 'mouth-1', hex: '#FF7675', name: 'Coral Lip' },
    { id: 'mouth-2', hex: '#D63031', name: 'Ruby Lip' },
    { id: 'mouth-3', hex: '#E84393', name: 'Pink Lip' },
    { id: 'mouth-4', hex: '#2D3436', name: 'Dark Line' },
    { id: 'mouth-5', hex: '#FFFFFF', name: 'White' },
  ],
  accessories: [
    { id: 'acc-1', hex: '#FF7675', name: 'Blush Pink' },
    { id: 'acc-2', hex: '#FF9FF3', name: 'Pastel Pink' },
    { id: 'acc-3', hex: '#2D3436', name: 'Obsidian' },
    { id: 'acc-4', hex: '#74B9FF', name: 'Soft Blue' },
    { id: 'acc-5', hex: '#FDCB6E', name: 'Mustard' },
    { id: 'acc-6', hex: '#FFFFFF', name: 'Pure White' },
  ],
};

export const DEFAULT_CATEGORIES: PartCategory[] = [
  {
    id: 'background',
    name: 'Background',
    iconName: 'Image',
    partType: 'standard',
    allowColoring: true,
    allowTransform: false,
    defaultColorId: 'bg-1',
    displayOnMenu: true,
    canRemove: false,
    moveStep: 4,
    moveLimitX: 100,
    moveLimitY: 100,
    spacingStep: 2,
    spacingLimit: 40,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'wings_back',
    name: 'Wings / Back',
    iconName: 'Feather',
    partType: 'paired',
    allowColoring: true,
    allowTransform: true,
    allowSpacing: true,
    defaultColorId: 'w-1',
    displayOnMenu: true,
    canRemove: true,
    moveStep: 4,
    moveLimitX: 120,
    moveLimitY: 120,
    spacingStep: 4,
    spacingLimit: 80,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'hair_back',
    name: 'Hair (Back)',
    iconName: 'Scissors',
    partType: 'standard',
    allowColoring: true,
    allowTransform: true,
    defaultColorId: 'hair-2',
    displayOnMenu: true,
    canRemove: true,
    moveStep: 4,
    moveLimitX: 80,
    moveLimitY: 80,
    spacingStep: 2,
    spacingLimit: 30,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'body',
    name: 'Skin Tone / Base',
    iconName: 'User',
    partType: 'standard',
    allowColoring: true,
    allowTransform: false,
    defaultColorId: 'skin-1',
    displayOnMenu: true,
    canRemove: false,
    moveStep: 4,
    moveLimitX: 60,
    moveLimitY: 60,
    spacingStep: 2,
    spacingLimit: 30,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'ears',
    name: 'Ears',
    iconName: 'Ear',
    partType: 'paired',
    allowColoring: true,
    allowTransform: true,
    allowSpacing: true,
    defaultColorId: 'skin-1',
    displayOnMenu: true,
    canRemove: true,
    moveStep: 4,
    moveLimitX: 60,
    moveLimitY: 60,
    spacingStep: 2,
    spacingLimit: 40,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'underwear',
    name: 'Outfit / Underwear',
    iconName: 'Shirt',
    partType: 'standard',
    allowColoring: true,
    allowTransform: true,
    defaultColorId: 'c-1',
    displayOnMenu: true,
    canRemove: true,
    moveStep: 4,
    moveLimitX: 80,
    moveLimitY: 80,
    spacingStep: 2,
    spacingLimit: 30,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'eyes',
    name: 'Eyes Outlines',
    iconName: 'Eye',
    partType: 'paired',
    allowColoring: true,
    allowTransform: true,
    allowSpacing: true,
    defaultColorId: 'eye-1',
    displayOnMenu: true,
    canRemove: false,
    moveStep: 4,
    moveLimitX: 80,
    moveLimitY: 80,
    spacingStep: 2,
    spacingLimit: 50,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'iris',
    name: 'Iris / Pupil',
    iconName: 'Sparkles',
    partType: 'paired',
    allowColoring: true,
    allowTransform: true,
    allowSpacing: true,
    defaultColorId: 'iris-1',
    displayOnMenu: true,
    canRemove: false,
    moveStep: 4,
    moveLimitX: 80,
    moveLimitY: 80,
    spacingStep: 2,
    spacingLimit: 50,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'eyebrows',
    name: 'Eyebrows',
    iconName: 'Minus',
    partType: 'paired',
    allowColoring: true,
    allowTransform: true,
    allowSpacing: true,
    defaultColorId: 'hair-2',
    displayOnMenu: true,
    canRemove: true,
    moveStep: 4,
    moveLimitX: 80,
    moveLimitY: 80,
    spacingStep: 2,
    spacingLimit: 50,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'nose',
    name: 'Nose',
    iconName: 'Smile',
    partType: 'standard',
    allowColoring: true,
    allowTransform: true,
    defaultColorId: 'nose-1',
    displayOnMenu: true,
    canRemove: true,
    moveStep: 4,
    moveLimitX: 60,
    moveLimitY: 60,
    spacingStep: 2,
    spacingLimit: 30,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'mouth',
    name: 'Mouth',
    iconName: 'MessageSquare',
    partType: 'standard',
    allowColoring: true,
    allowTransform: true,
    defaultColorId: 'c-3',
    displayOnMenu: true,
    canRemove: false,
    moveStep: 4,
    moveLimitX: 60,
    moveLimitY: 60,
    spacingStep: 2,
    spacingLimit: 30,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'hair_front',
    name: 'Hair (Front)',
    iconName: 'Scissors',
    partType: 'standard',
    allowColoring: true,
    allowTransform: true,
    defaultColorId: 'hair-2',
    displayOnMenu: true,
    canRemove: true,
    moveStep: 4,
    moveLimitX: 80,
    moveLimitY: 80,
    spacingStep: 2,
    spacingLimit: 30,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'horns',
    name: 'Horns & Halo',
    iconName: 'Crown',
    partType: 'standard',
    allowColoring: true,
    allowTransform: true,
    defaultColorId: 'h-1',
    displayOnMenu: true,
    canRemove: true,
    moveStep: 4,
    moveLimitX: 100,
    moveLimitY: 100,
    spacingStep: 2,
    spacingLimit: 40,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'accessories',
    name: 'Accessories / Blush',
    iconName: 'Glasses',
    partType: 'standard',
    allowColoring: true,
    allowTransform: true,
    defaultColorId: 'c-3',
    displayOnMenu: true,
    canRemove: true,
    moveStep: 4,
    moveLimitX: 100,
    moveLimitY: 100,
    spacingStep: 2,
    spacingLimit: 40,
    rotateStep: 5,
    scaleStep: 0.05,
  },
  {
    id: 'custom_imports',
    name: 'Custom Imports',
    iconName: 'Upload',
    partType: 'standard',
    allowColoring: true,
    allowTransform: true,
    displayOnMenu: true,
    canRemove: true,
    moveStep: 5,
    moveLimitX: 200,
    moveLimitY: 200,
    spacingStep: 4,
    spacingLimit: 100,
    rotateStep: 5,
    scaleStep: 0.05,
  }
];

// SVG vector art builders for clean, crisp avatar rendering
export const DEFAULT_ITEMS: AssetItem[] = [
  // 1. BACKGROUNDS
  {
    id: 'bg-gingham',
    categoryId: 'background',
    name: 'Gingham Grid',
    thumbnailSvg: `<svg viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="#F7D6B3"/><path d="M0,0 H100 V20 H0 Z M0,40 H100 V60 H0 Z M0,80 H100 V100 H0 Z" fill="#E8A87C" opacity="0.5"/><path d="M0,0 V100 H20 V0 Z M40,0 V100 H60 V0 Z M80,0 V100 H100 V0 Z" fill="#E8A87C" opacity="0.5"/></svg>`,
    imageSvg: `<g class="bg-layer">
      <rect x="-2000" y="-2000" width="4000" height="4000" fill="VAR_COLOR" />
      <pattern id="gingham" width="40" height="40" patternUnits="userSpaceOnUse">
        <rect width="40" height="20" fill="#000" opacity="0.08"/>
        <rect width="20" height="40" fill="#000" opacity="0.08"/>
      </pattern>
      <rect x="-2000" y="-2000" width="4000" height="4000" fill="url(#gingham)"/>
    </g>`
  },
  {
    id: 'bg-checkered',
    categoryId: 'background',
    name: 'Picrew Checker',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#FFF"/><rect width="50" height="50" fill="#E0E0E0"/><rect x="50" y="50" width="50" height="50" fill="#E0E0E0"/></svg>`,
    imageSvg: `<g class="bg-layer">
      <rect x="-2000" y="-2000" width="4000" height="4000" fill="VAR_COLOR" />
      <pattern id="checker" width="40" height="40" patternUnits="userSpaceOnUse">
        <rect width="20" height="20" fill="#FFFFFF" opacity="0.2"/>
        <rect x="20" y="20" width="20" height="20" fill="#FFFFFF" opacity="0.2"/>
      </pattern>
      <rect x="-2000" y="-2000" width="4000" height="4000" fill="url(#checker)"/>
    </g>`
  },
  {
    id: 'bg-gradient',
    categoryId: 'background',
    name: 'Soft Glow',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><radialGradient id="g" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FFF"/><stop offset="100%" stop-color="#F8BBD0"/></radialGradient><rect width="100" height="100" fill="url(#g)"/></svg>`,
    imageSvg: `<g class="bg-layer">
      <defs>
        <radialGradient id="softGlow" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.8"/>
          <stop offset="100%" stop-color="VAR_COLOR"/>
        </radialGradient>
      </defs>
      <rect x="-2000" y="-2000" width="4000" height="4000" fill="VAR_COLOR"/>
      <rect x="-2000" y="-2000" width="4000" height="4000" fill="url(#softGlow)"/>
    </g>`
  },
  {
    id: 'bg-stars',
    categoryId: 'background',
    name: 'Pastel Stars',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#BBDEFB"/><path d="M20 20 L22 25 L27 25 L23 28 L24 33 L20 30 L16 33 L17 28 L13 25 L18 25 Z" fill="#FFF"/></svg>`,
    imageSvg: `<g class="bg-layer">
      <rect x="-2000" y="-2000" width="4000" height="4000" fill="VAR_COLOR" />
      <pattern id="pastelStars" width="120" height="120" patternUnits="userSpaceOnUse">
        <path d="M20 20 L22 25 L27 25 L23 28 L24 33 L20 30 L16 33 L17 28 L13 25 L18 25 Z M80 70 L82 75 L87 75 L83 78 L84 83 L80 80 L76 83 L77 78 L71 75 L78 75 Z" fill="#FFFFFF" opacity="0.6"/>
        <circle cx="35" cy="85" r="2" fill="#FFFFFF" opacity="0.4"/>
        <circle cx="95" cy="30" r="2.5" fill="#FFFFFF" opacity="0.5"/>
      </pattern>
      <rect x="-2000" y="-2000" width="4000" height="4000" fill="url(#pastelStars)"/>
    </g>`
  },

  // 2. WINGS / BACK
  {
    id: 'wings-angel',
    categoryId: 'wings_back',
    name: 'Angel Feather Wings',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M20 50 C10 20 40 10 50 40 C60 10 90 20 80 50 C70 80 50 80 50 80 C50 80 30 80 20 50 Z" fill="#E2E8F0" stroke="#334155" stroke-width="2"/></svg>`,
    leftImageSvg: `<g class="wing-left">
      <!-- Left Angel Wing -->
      <path d="M 170 230 C 110 120, 20 130, 40 220 C 50 270, 90 310, 160 310 C 130 280, 110 240, 170 230 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 120 180 C 70 210, 70 260, 125 275" fill="none" stroke="#2D3436" stroke-width="2.5" opacity="0.6"/>
      <path d="M 90 200 C 50 230, 60 270, 100 285" fill="none" stroke="#2D3436" stroke-width="2.5" opacity="0.6"/>
    </g>`,
    rightImageSvg: `<g class="wing-right">
      <!-- Right Angel Wing -->
      <path d="M 230 230 C 290 120, 380 130, 360 220 C 350 270, 310 310, 240 310 C 270 280, 290 240, 230 230 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 280 180 C 330 210, 330 260, 275 275" fill="none" stroke="#2D3436" stroke-width="2.5" opacity="0.6"/>
      <path d="M 310 200 C 350 230, 340 270, 300 285" fill="none" stroke="#2D3436" stroke-width="2.5" opacity="0.6"/>
    </g>`
  },
  {
    id: 'wings-demon',
    categoryId: 'wings_back',
    name: 'Demon Bat Wings',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M20 40 L40 20 L50 35 L60 20 L80 40 L65 60 L50 45 L35 60 Z" fill="#2D3436"/></svg>`,
    leftImageSvg: `<g class="wing-left">
      <path d="M 170 240 L 60 140 L 80 200 L 30 220 L 70 260 L 20 290 L 120 310 L 165 260 Z" fill="VAR_COLOR" stroke="#1E272C" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 60 140 L 165 260 M 80 200 L 130 280 M 70 260 L 140 295" stroke="#1E272C" stroke-width="2"/>
    </g>`,
    rightImageSvg: `<g class="wing-right">
      <path d="M 230 240 L 340 140 L 320 200 L 370 220 L 330 260 L 380 290 L 280 310 L 235 260 Z" fill="VAR_COLOR" stroke="#1E272C" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 340 140 L 235 260 M 320 200 L 270 280 M 330 260 L 260 295" stroke="#1E272C" stroke-width="2"/>
    </g>`
  },

  // 3. HAIR BACK
  {
    id: 'hb-long',
    categoryId: 'hair_back',
    name: 'Long Flowing Hair',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M25 30 C20 60 20 90 35 100 L65 100 C80 90 80 60 75 30 Z" fill="#4A2E1B"/></svg>`,
    imageSvg: `<g class="hair-back">
      <path d="M 120 180 C 100 240, 90 350, 130 460 L 270 460 C 310 350, 300 240, 280 180 C 260 120, 140 120, 120 180 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 140 220 C 120 300, 120 380, 150 450" fill="none" stroke="#000" opacity="0.15" stroke-width="3"/>
      <path d="M 260 220 C 280 300, 280 380, 250 450" fill="none" stroke="#000" opacity="0.15" stroke-width="3"/>
    </g>`
  },
  {
    id: 'hb-twintails',
    categoryId: 'hair_back',
    name: 'Twin Tails',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M15 30 C 5 60, 10 90, 25 95 C 30 80, 25 50, 30 35 Z M85 30 C 95 60, 90 90, 75 95 C 70 80, 75 50, 70 35 Z" fill="#4A2E1B"/></svg>`,
    imageSvg: `<g class="hair-back">
      <!-- Left Twin Tail -->
      <path d="M 130 180 C 60 220, 40 320, 80 430 C 110 440, 120 360, 145 230 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <!-- Right Twin Tail -->
      <path d="M 270 180 C 340 220, 360 320, 320 430 C 290 440, 280 360, 255 230 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
    </g>`
  },
  {
    id: 'hb-bob',
    categoryId: 'hair_back',
    name: 'Cute Bob Back',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M25 40 C 20 70, 30 85, 50 85 C 70 85, 80 70, 75 40 Z" fill="#4A2E1B"/></svg>`,
    imageSvg: `<g class="hair-back">
      <path d="M 125 180 C 110 240, 115 330, 200 330 C 285 330, 290 240, 275 180 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
    </g>`
  },

  // 4. BODY / SKIN TONE (Anime Base Body with Head, Arms, Neck)
  {
    id: 'body-standard',
    categoryId: 'body',
    name: 'Slim Anime Base',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="35" rx="20" ry="22" fill="#FFE0BD" stroke="#333" stroke-width="2"/><path d="M43 55 L43 65 L30 100 L70 100 L57 65 L57 55 Z" fill="#FFE0BD" stroke="#333" stroke-width="2"/></svg>`,
    imageSvg: `<g class="body-base">
      <!-- Neck & Shoulders -->
      <path d="M 180 270 L 180 310 C 150 320, 120 350, 110 480 L 290 480 C 280 350, 250 320, 220 310 L 220 270 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <!-- Torso Lines / Collarbone -->
      <path d="M 175 325 C 190 335, 210 335, 225 325" fill="none" stroke="#000" opacity="0.15" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Chest Contour -->
      <path d="M 155 380 C 180 400, 220 400, 245 380" fill="none" stroke="#000" opacity="0.1" stroke-width="2"/>
      
      <!-- Head Base Structure -->
      <path d="M 130 180 C 130 100, 270 100, 270 180 C 270 230, 235 275, 200 278 C 165 275, 130 230, 130 180 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      
      <!-- Soft Chin / Cheek Shader -->
      <path d="M 145 220 C 170 260, 230 260, 255 220" fill="none" stroke="#FF0000" opacity="0.06" stroke-width="8" stroke-linecap="round"/>
    </g>`
  },

  // 5. EARS (Paired L-R)
  {
    id: 'ears-human',
    categoryId: 'ears',
    name: 'Human Ears',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M 25 40 C 15 40, 15 60, 25 60 M 75 40 C 85 40, 85 60, 75 60" fill="none" stroke="#333" stroke-width="3"/></svg>`,
    leftImageSvg: `<g class="ear-left">
      <path d="M 132 180 C 110 180, 105 215, 132 230 C 122 210, 122 195, 132 180 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 124 195 C 118 205, 120 215, 128 220" fill="none" stroke="#2D3436" stroke-width="2"/>
    </g>`,
    rightImageSvg: `<g class="ear-right">
      <path d="M 268 180 C 290 180, 295 215, 268 230 C 278 210, 278 195, 268 180 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 276 195 C 282 205, 280 215, 272 220" fill="none" stroke="#2D3436" stroke-width="2"/>
    </g>`
  },
  {
    id: 'ears-elf',
    categoryId: 'ears',
    name: 'Pointy Elf Ears',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M 30 45 C 10 30, 5 40, 28 60 M 70 45 C 90 30, 95 40, 72 60" fill="none" stroke="#333" stroke-width="3"/></svg>`,
    leftImageSvg: `<g class="ear-left">
      <path d="M 132 190 C 80 150, 75 175, 132 225 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 120 185 C 95 170, 95 185, 125 210" fill="none" stroke="#2D3436" stroke-width="2"/>
    </g>`,
    rightImageSvg: `<g class="ear-right">
      <path d="M 268 190 C 320 150, 325 175, 268 225 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 280 185 C 305 170, 305 185, 275 210" fill="none" stroke="#2D3436" stroke-width="2"/>
    </g>`
  },
  {
    id: 'ears-cat',
    categoryId: 'ears',
    name: 'Fluffy Cat Ears',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M20 40 L35 15 L45 40 Z M80 40 L65 15 L55 40 Z" fill="#FFE0BD" stroke="#333" stroke-width="2"/></svg>`,
    leftImageSvg: `<g class="ear-left">
      <path d="M 125 150 L 100 70 L 165 120 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 120 135 L 110 85 L 150 120 Z" fill="#FFB6C1" opacity="0.7"/>
    </g>`,
    rightImageSvg: `<g class="ear-right">
      <path d="M 275 150 L 300 70 L 235 120 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 280 135 L 290 85 L 250 120 Z" fill="#FFB6C1" opacity="0.7"/>
    </g>`
  },

  // 6. OUTSIDE CLOTHES / UNDERWEAR
  {
    id: 'c-bikini',
    categoryId: 'underwear',
    name: 'White Underwear Set (Picrew Classic)',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M30 55 L70 55 L60 70 L40 70 Z M35 80 L65 80 L50 98 Z" fill="#FFF" stroke="#333" stroke-width="2"/></svg>`,
    imageSvg: `<g class="underwear">
      <!-- Top Bra / Swimsuit -->
      <path d="M 140 350 C 145 330, 175 330, 185 365 C 190 365, 210 330, 255 350 C 260 375, 230 385, 200 385 C 170 385, 135 375, 140 350 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 155 330 L 160 350 M 245 330 L 240 350" stroke="#2D3436" stroke-width="2"/>
      
      <!-- Bottom Swimsuit -->
      <path d="M 130 450 C 170 450, 175 480, 200 480 C 225 480, 230 450, 270 450 L 270 460 C 235 460, 220 500, 200 500 C 180 500, 165 460, 130 460 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
    </g>`
  },
  {
    id: 'c-school-uniform',
    categoryId: 'underwear',
    name: 'School Sailor Uniform',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M20 50 L80 50 L75 85 L25 85 Z" fill="#74B9FF" stroke="#333" stroke-width="2"/><path d="M40 50 L50 70 L60 50 Z" fill="#E74C3C"/></svg>`,
    imageSvg: `<g class="uniform">
      <path d="M 120 315 L 280 315 L 290 440 L 110 440 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3"/>
      <!-- Sailor Collar -->
      <path d="M 150 315 L 200 380 L 250 315 L 280 315 L 200 340 L 120 315 Z" fill="#2D3436"/>
      <!-- Ribbon -->
      <path d="M 190 375 L 200 410 L 210 375 M 185 370 L 215 370" stroke="#E74C3C" stroke-width="6" fill="none" stroke-linecap="round"/>
    </g>`
  },
  {
    id: 'c-hoodie',
    categoryId: 'underwear',
    name: 'Cozy Oversized Hoodie',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M15 45 L85 45 L80 90 L20 90 Z" fill="#A29BFE" stroke="#333" stroke-width="2"/></svg>`,
    imageSvg: `<g class="hoodie">
      <path d="M 100 310 C 130 290, 270 290, 300 310 L 310 480 L 90 480 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <!-- Hood Drawstrings & Pocket -->
      <path d="M 170 315 C 190 350, 210 350, 230 315" fill="none" stroke="#2D3436" stroke-width="3"/>
      <path d="M 180 340 L 180 390 M 220 340 L 220 390" stroke="#2D3436" stroke-width="3" stroke-linecap="round"/>
      <path d="M 130 420 L 270 420 L 260 470 L 140 470 Z" fill="none" stroke="#2D3436" stroke-width="2.5"/>
    </g>`
  },

  // 7. EYES OUTLINES (L-R Paired)
  {
    id: 'eyes-anime-almond',
    categoryId: 'eyes',
    name: 'Sparkly Anime Eyes',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><ellipse cx="30" cy="50" rx="15" ry="12" fill="#FFF" stroke="#333" stroke-width="3"/><ellipse cx="70" cy="50" rx="15" ry="12" fill="#FFF" stroke="#333" stroke-width="3"/></svg>`,
    leftImageSvg: `<g class="eye-left">
      <!-- Sclera / White -->
      <ellipse cx="165" cy="205" rx="22" ry="18" fill="#FFFFFF" stroke="#2D3436" stroke-width="3"/>
      <!-- Upper Eyelash -->
      <path d="M 138 200 C 150 180, 180 180, 192 198" fill="none" stroke="#2D3436" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M 188 192 L 196 188" stroke="#2D3436" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Lower Lid -->
      <path d="M 150 218 C 165 224, 180 220, 185 215" fill="none" stroke="#2D3436" stroke-width="2" stroke-linecap="round"/>
    </g>`,
    rightImageSvg: `<g class="eye-right">
      <!-- Sclera / White -->
      <ellipse cx="235" cy="205" rx="22" ry="18" fill="#FFFFFF" stroke="#2D3436" stroke-width="3"/>
      <!-- Upper Eyelash -->
      <path d="M 208 198 C 220 180, 250 180, 262 200" fill="none" stroke="#2D3436" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M 212 192 L 204 188" stroke="#2D3436" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Lower Lid -->
      <path d="M 215 215 C 220 220, 235 224, 250 218" fill="none" stroke="#2D3436" stroke-width="2" stroke-linecap="round"/>
    </g>`
  },
  {
    id: 'eyes-cat-sharp',
    categoryId: 'eyes',
    name: 'Sharp Cat Eyes',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M15 55 Q 30 35, 45 50 M55 50 Q 70 35, 85 55" fill="none" stroke="#333" stroke-width="3"/></svg>`,
    leftImageSvg: `<g class="eye-left">
      <ellipse cx="165" cy="205" rx="20" ry="14" fill="#FFFFFF" stroke="#2D3436" stroke-width="3"/>
      <path d="M 140 210 C 150 182, 185 180, 192 195" fill="none" stroke="#2D3436" stroke-width="5" stroke-linecap="round"/>
    </g>`,
    rightImageSvg: `<g class="eye-right">
      <ellipse cx="235" cy="205" rx="20" ry="14" fill="#FFFFFF" stroke="#2D3436" stroke-width="3"/>
      <path d="M 208 195 C 215 180, 250 182, 260 210" fill="none" stroke="#2D3436" stroke-width="5" stroke-linecap="round"/>
    </g>`
  },
  {
    id: 'eyes-happy-closed',
    categoryId: 'eyes',
    name: 'Happy Closed Curved Eyes',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M20 50 Q 35 30, 45 50 M55 50 Q 65 30, 80 50" fill="none" stroke="#333" stroke-width="3"/></svg>`,
    leftImageSvg: `<g class="eye-left">
      <path d="M 142 210 C 155 188, 175 188, 188 210" fill="none" stroke="#2D3436" stroke-width="4.5" stroke-linecap="round"/>
    </g>`,
    rightImageSvg: `<g class="eye-right">
      <path d="M 212 210 C 225 188, 245 188, 258 210" fill="none" stroke="#2D3436" stroke-width="4.5" stroke-linecap="round"/>
    </g>`
  },

  // 8. IRIS / PUPILS (L-R Paired)
  {
    id: 'iris-sparkle',
    categoryId: 'iris',
    name: 'Gradient Sparkle Iris',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="25" fill="#3E8E41"/><circle cx="42" cy="42" r="8" fill="#FFF"/></svg>`,
    leftImageSvg: `<g class="iris-left">
      <ellipse cx="165" cy="205" rx="12" ry="15" fill="VAR_COLOR"/>
      <!-- Dark Pupil -->
      <ellipse cx="165" cy="205" rx="6" ry="8" fill="#1A1A1A"/>
      <!-- Highlights -->
      <circle cx="160" cy="198" r="4" fill="#FFFFFF"/>
      <circle cx="170" cy="212" r="2" fill="#FFFFFF"/>
    </g>`,
    rightImageSvg: `<g class="iris-right">
      <ellipse cx="235" cy="205" rx="12" ry="15" fill="VAR_COLOR"/>
      <!-- Dark Pupil -->
      <ellipse cx="235" cy="205" rx="6" ry="8" fill="#1A1A1A"/>
      <!-- Highlights -->
      <circle cx="230" cy="198" r="4" fill="#FFFFFF"/>
      <circle cx="240" cy="212" r="2" fill="#FFFFFF"/>
    </g>`
  },
  {
    id: 'iris-cat-slit',
    categoryId: 'iris',
    name: 'Vertical Cat Pupil',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="50" rx="20" ry="20" fill="#E67E22"/><ellipse cx="50" cy="50" rx="3" ry="15" fill="#000"/></svg>`,
    leftImageSvg: `<g class="iris-left">
      <ellipse cx="165" cy="205" rx="12" ry="14" fill="VAR_COLOR"/>
      <ellipse cx="165" cy="205" rx="2.5" ry="11" fill="#000000"/>
      <circle cx="160" cy="198" r="3" fill="#FFFFFF"/>
    </g>`,
    rightImageSvg: `<g class="iris-right">
      <ellipse cx="235" cy="205" rx="12" ry="14" fill="VAR_COLOR"/>
      <ellipse cx="235" cy="205" rx="2.5" ry="11" fill="#000000"/>
      <circle cx="230" cy="198" r="3" fill="#FFFFFF"/>
    </g>`
  },
  {
    id: 'iris-heart',
    categoryId: 'iris',
    name: 'Heart Pupil Eyes',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="22" fill="#E84393"/><path d="M50 45 C45 35, 35 40, 50 58 C65 40, 55 35, 50 45 Z" fill="#FFF"/></svg>`,
    leftImageSvg: `<g class="iris-left">
      <ellipse cx="165" cy="205" rx="12" ry="14" fill="VAR_COLOR"/>
      <path d="M 165 200 C 160 192, 153 197, 165 211 C 177 197, 170 192, 165 200 Z" fill="#FFFFFF"/>
    </g>`,
    rightImageSvg: `<g class="iris-right">
      <ellipse cx="235" cy="205" rx="12" ry="14" fill="VAR_COLOR"/>
      <path d="M 235 200 C 230 192, 223 197, 235 211 C 247 197, 240 192, 235 200 Z" fill="#FFFFFF"/>
    </g>`
  },

  // 9. EYEBROWS (L-R Paired)
  {
    id: 'eb-soft-arch',
    categoryId: 'eyebrows',
    name: 'Soft Arched Brows',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M20 50 Q 32 40, 45 48 M55 48 Q 68 40, 80 50" stroke="#333" stroke-width="4" fill="none"/></svg>`,
    leftImageSvg: `<g class="eb-left">
      <path d="M 140 178 C 152 168, 172 168, 185 174" fill="none" stroke="VAR_COLOR" stroke-width="4" stroke-linecap="round"/>
    </g>`,
    rightImageSvg: `<g class="eb-right">
      <path d="M 215 174 C 228 168, 248 168, 260 178" fill="none" stroke="VAR_COLOR" stroke-width="4" stroke-linecap="round"/>
    </g>`
  },
  {
    id: 'eb-determined',
    categoryId: 'eyebrows',
    name: 'Sharp Determined Brows',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M20 42 L45 52 M55 52 L80 42" stroke="#333" stroke-width="5" fill="none"/></svg>`,
    leftImageSvg: `<g class="eb-left">
      <path d="M 138 170 L 185 180" fill="none" stroke="VAR_COLOR" stroke-width="5" stroke-linecap="round"/>
    </g>`,
    rightImageSvg: `<g class="eb-right">
      <path d="M 215 180 L 262 170" fill="none" stroke="VAR_COLOR" stroke-width="5" stroke-linecap="round"/>
    </g>`
  },

  // 10. NOSE
  {
    id: 'nose-cute-dot',
    categoryId: 'nose',
    name: 'Cute Anime Dot Nose',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="4" fill="#333"/></svg>`,
    imageSvg: `<g class="nose">
      <ellipse cx="200" cy="232" rx="2" ry="2.5" fill="#2D3436"/>
    </g>`
  },
  {
    id: 'nose-button',
    categoryId: 'nose',
    name: 'Soft Button Nose',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M45 50 Q 50 55, 55 50" fill="none" stroke="#333" stroke-width="3"/></svg>`,
    imageSvg: `<g class="nose">
      <path d="M 194 232 C 197 236, 203 236, 206 232" fill="none" stroke="#2D3436" stroke-width="2.5" stroke-linecap="round"/>
    </g>`
  },

  // 11. MOUTH
  {
    id: 'mouth-smile',
    categoryId: 'mouth',
    name: 'Gentle Smile',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M30 50 Q 50 70, 70 50" fill="none" stroke="#333" stroke-width="4"/></svg>`,
    imageSvg: `<g class="mouth">
      <path d="M 180 252 C 190 262, 210 262, 220 252" fill="none" stroke="#2D3436" stroke-width="3" stroke-linecap="round"/>
    </g>`
  },
  {
    id: 'mouth-cat',
    categoryId: 'mouth',
    name: 'Cute Cat `:3` Mouth',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M30 50 Q 40 65, 50 52 Q 60 65, 70 50" fill="none" stroke="#333" stroke-width="4"/></svg>`,
    imageSvg: `<g class="mouth">
      <path d="M 182 250 C 190 262, 200 254, 200 254 C 200 254, 210 262, 218 250" fill="none" stroke="#2D3436" stroke-width="3" stroke-linecap="round"/>
    </g>`
  },
  {
    id: 'mouth-open-happy',
    categoryId: 'mouth',
    name: 'Open Laughing Mouth',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M30 50 Q 50 80, 70 50 Z" fill="#E74C3C" stroke="#333" stroke-width="3"/></svg>`,
    imageSvg: `<g class="mouth">
      <path d="M 180 250 C 180 270, 220 270, 220 250 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <!-- Tongue -->
      <path d="M 188 262 C 195 258, 205 258, 212 262 C 208 268, 192 268, 188 262 Z" fill="#FF8A80"/>
    </g>`
  },

  // 12. HAIR FRONT
  {
    id: 'hf-straight-bangs',
    categoryId: 'hair_front',
    name: 'Straight Anime Bangs',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M20 20 L80 20 L80 50 L20 50 Z" fill="#4A2E1B"/></svg>`,
    imageSvg: `<g class="hair-front">
      <!-- Main Bangs Cap -->
      <path d="M 125 180 C 120 110, 280 110, 275 180 C 275 185, 260 215, 255 190 C 240 215, 230 215, 220 185 C 205 210, 195 210, 185 185 C 170 215, 160 215, 145 190 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <!-- Hair Strand Lines -->
      <path d="M 160 125 C 165 150, 160 180, 155 200 M 200 120 C 200 150, 200 180, 200 190 M 240 125 C 235 150, 240 180, 245 200" stroke="#000" opacity="0.15" stroke-width="2.5" fill="none"/>
    </g>`
  },
  {
    id: 'hf-side-swept',
    categoryId: 'hair_front',
    name: 'Elegant Side Swept Bangs',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M20 20 C 50 20, 80 40, 85 70 C 60 40, 30 30, 20 20 Z" fill="#4A2E1B"/></svg>`,
    imageSvg: `<g class="hair-front">
      <path d="M 125 180 C 120 110, 280 110, 275 180 C 285 240, 220 230, 140 180 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
    </g>`
  },

  // 13. HORNS & HEAD ACCESSORIES
  {
    id: 'horns-unicorn',
    categoryId: 'horns',
    name: 'Unicorn Spiral Horn with Golden Rings',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M45 60 L50 15 L55 60 Z" fill="#FFD700" stroke="#333" stroke-width="2"/><circle cx="50" cy="50" r="10" fill="none" stroke="#FFD700" stroke-width="3"/></svg>`,
    imageSvg: `<g class="horns">
      <!-- Unicorn Spiral Horn -->
      <path d="M 190 120 L 200 30 L 210 120 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 193 100 L 207 90 M 195 75 L 205 68 M 197 52 L 203 48" stroke="#2D3436" stroke-width="2"/>
      
      <!-- Golden Ring Ornaments (from screenshot reference!) -->
      <ellipse cx="165" cy="275" rx="18" ry="6" fill="none" stroke="#FFD700" stroke-width="4"/>
      <ellipse cx="235" cy="275" rx="18" ry="6" fill="none" stroke="#FFD700" stroke-width="4"/>
    </g>`
  },
  {
    id: 'horns-devil',
    categoryId: 'horns',
    name: 'Red Devil Horns',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><path d="M25 40 Q 15 15, 35 25 M75 40 Q 85 15, 65 25" fill="#E74C3C" stroke="#333" stroke-width="2"/></svg>`,
    imageSvg: `<g class="horns">
      <path d="M 140 135 C 120 80, 100 90, 125 125 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3"/>
      <path d="M 260 135 C 280 80, 300 90, 275 125 Z" fill="VAR_COLOR" stroke="#2D3436" stroke-width="3"/>
    </g>`
  },

  // 14. ACCESSORIES / BLUSH
  {
    id: 'acc-blush-glasses',
    categoryId: 'accessories',
    name: 'Round Glasses & Cute Blush',
    thumbnailSvg: `<svg viewBox="0 0 100 100"><circle cx="35" cy="50" r="15" fill="none" stroke="#333" stroke-width="3"/><circle cx="65" cy="50" r="15" fill="none" stroke="#333" stroke-width="3"/><line x1="50" y1="50" x2="50" y2="50" stroke="#333"/></svg>`,
    imageSvg: `<g class="accessories">
      <!-- Anime Cheek Blush -->
      <ellipse cx="150" cy="225" rx="14" ry="7" fill="VAR_COLOR" opacity="0.6"/>
      <ellipse cx="250" cy="225" rx="14" ry="7" fill="VAR_COLOR" opacity="0.6"/>
      
      <!-- Glasses -->
      <circle cx="165" cy="205" r="22" fill="none" stroke="#2D3436" stroke-width="3.5"/>
      <circle cx="235" cy="205" r="22" fill="none" stroke="#2D3436" stroke-width="3.5"/>
      <line x1="187" y1="205" x2="213" y2="205" stroke="#2D3436" stroke-width="3.5"/>
    </g>`
  }
];

export const DEFAULT_MAKER_PRESET: PicrewMakerPreset = {
  id: 'picrew-default-preset',
  title: 'Complex Character Creator (Picrew Edition)',
  author: 'Picrew Studio',
  description: 'Full-featured avatar maker with paired layers, inward/outward adjustments, color tinting, and developer customization.',
  categories: DEFAULT_CATEGORIES,
  items: DEFAULT_ITEMS,
  palettes: DEFAULT_COLORS,
};
