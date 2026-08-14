import { CharacterState, PicrewMakerPreset, PartSelection, AssetItem, PartCategory, ColorOption } from '../types';
import { DEFAULT_COLORS } from '../data/defaultPreset';

/**
 * Converts a hex color string to RGB object.
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  if (!hex || hex === 'transparent') return null;
  const cleanHex = hex.replace('#', '').trim();
  if (cleanHex.length === 3) {
    return {
      r: parseInt(cleanHex[0] + cleanHex[0], 16),
      g: parseInt(cleanHex[1] + cleanHex[1], 16),
      b: parseInt(cleanHex[2] + cleanHex[2], 16),
    };
  }
  if (cleanHex.length === 6) {
    return {
      r: parseInt(cleanHex.substring(0, 2), 16),
      g: parseInt(cleanHex.substring(2, 4), 16),
      b: parseInt(cleanHex.substring(4, 6), 16),
    };
  }
  return null;
}

/**
 * Gets palette for a category with fallbacks for shared categories.
 */
export function getCategoryPalette(preset: PicrewMakerPreset, categoryId: string): ColorOption[] {
  if (!preset || !preset.palettes) return DEFAULT_COLORS['clothes'] || [];
  if (preset.palettes[categoryId] && preset.palettes[categoryId].length > 0) {
    return preset.palettes[categoryId];
  }
  if (categoryId === 'eyes') {
    return preset.palettes['eyes'] || DEFAULT_COLORS['eyes'] || [];
  }
  if (categoryId === 'nose') {
    return preset.palettes['nose'] || DEFAULT_COLORS['nose'] || [];
  }
  if (categoryId === 'mouth') {
    return preset.palettes['mouth'] || DEFAULT_COLORS['mouth'] || [];
  }
  if (categoryId === 'hair_front' || categoryId === 'hair_back' || categoryId === 'eyebrows') {
    return preset.palettes['hair'] || DEFAULT_COLORS['hair'] || [];
  }
  if (categoryId === 'wings_back') {
    return preset.palettes['wings'] || DEFAULT_COLORS['wings'] || [];
  }
  if (categoryId === 'ears' || categoryId === 'body' || categoryId === 'skin' || categoryId === 'skintone') {
    return preset.palettes['skin'] || DEFAULT_COLORS['skin'] || [];
  }
  if (categoryId === 'underwear' || categoryId === 'accessories') {
    return preset.palettes['clothes'] || DEFAULT_COLORS['clothes'] || [];
  }
  return preset.palettes['clothes'] || DEFAULT_COLORS['clothes'] || [];
}

/**
 * Replaces VAR_COLOR inside SVG string with target hex color.
 */
export function injectColorIntoSvg(svgContent: string, hexColor: string): string {
  if (!svgContent) return '';
  const color = hexColor || '#FFFFFF';
  return svgContent.replace(/VAR_COLOR/g, color);
}

/**
 * Generates transform CSS style or SVG transform string for standard and paired items.
 */
export function calculateLayerTransform(
  transform: PartSelection['transform'],
  partType: 'standard' | 'paired',
  subType: 'single' | 'left' | 'right' = 'single'
): string {
  const {
    x,
    y,
    scale = 1,
    scaleX = 1,
    scaleY = 1,
    rotation = 0,
    spacing = 0,
    flipX = false,
    flipY = false,
    skewX = 0,
    skewY = 0,
    pivotX = 0,
    pivotY = 0,
  } = transform;

  let finalX = x;
  let finalY = y;

  if (partType === 'paired') {
    if (subType === 'left') {
      finalX = x - spacing;
    } else if (subType === 'right') {
      finalX = x + spacing;
    }
  }

  const flipDirX = flipX ? -1 : 1;
  const flipDirY = flipY ? -1 : 1;
  const totalScaleX = scale * scaleX * flipDirX;
  const totalScaleY = scale * scaleY * flipDirY;

  // Pivot point offset relative to center (200, 250)
  const px = 200 + pivotX;
  const py = 250 + pivotY;

  return `translate(${finalX}, ${finalY}) translate(${px}, ${py}) rotate(${rotation}) scale(${totalScaleX}, ${totalScaleY}) skewX(${skewX}) skewY(${skewY}) translate(${-px}, ${-py})`;
}

export interface RenderOptions {
  activeCategoryId?: string;
  highlightActiveLayer?: boolean;
  xrayMode?: boolean;
  transparentBg?: boolean;
}

/**
 * Computes bounding box (x, y, width, height) for an item in a category.
 */
export function getItemBoundingBox(
  item: AssetItem,
  categoryId: string,
  subType: 'single' | 'left' | 'right' = 'single'
): { x: number; y: number; width: number; height: number } {
  const targetSvg =
    subType === 'left'
      ? item.leftImageSvg || item.imageSvg || ''
      : subType === 'right'
      ? item.rightImageSvg || item.imageSvg || ''
      : item.imageSvg || '';

  if (targetSvg) {
    const imgTagMatch = targetSvg.match(/<(?:image|rect)\s+[^>]*>/i);
    if (imgTagMatch) {
      const tagStr = imgTagMatch[0];
      const xMatch = tagStr.match(/\bx=["']?(-?\d+(?:\.\d+)?)["']?/i);
      const yMatch = tagStr.match(/\by=["']?(-?\d+(?:\.\d+)?)["']?/i);
      const wMatch = tagStr.match(/\bwidth=["']?(-?\d+(?:\.\d+)?)["']?/i);
      const hMatch = tagStr.match(/\bheight=["']?(-?\d+(?:\.\d+)?)["']?/i);

      if (xMatch && yMatch && wMatch && hMatch) {
        const x = parseFloat(xMatch[1]);
        const y = parseFloat(yMatch[1]);
        const width = parseFloat(wMatch[1]);
        const height = parseFloat(hMatch[1]);
        if (!isNaN(x) && !isNaN(y) && !isNaN(width) && !isNaN(height) && width > 0 && height > 0) {
          return { x, y, width, height };
        }
      }
    }
  }

  switch (categoryId) {
    case 'hair_back':
      return { x: 60, y: 100, width: 280, height: 380 };
    case 'hair_front':
      return { x: 110, y: 100, width: 180, height: 140 };
    case 'eyes':
    case 'iris':
      return subType === 'left'
        ? { x: 135, y: 175, width: 60, height: 60 }
        : subType === 'right'
        ? { x: 205, y: 175, width: 60, height: 60 }
        : { x: 120, y: 165, width: 160, height: 75 };
    case 'eyebrows':
      return { x: 130, y: 150, width: 140, height: 45 };
    case 'nose':
      return { x: 180, y: 215, width: 40, height: 30 };
    case 'mouth':
      return { x: 165, y: 235, width: 70, height: 40 };
    case 'ears':
      return { x: 85, y: 165, width: 230, height: 80 };
    case 'horns':
      return { x: 105, y: 25, width: 190, height: 160 };
    case 'accessories':
      return { x: 125, y: 165, width: 150, height: 110 };
    case 'clothes':
    case 'underwear':
      return { x: 90, y: 250, width: 220, height: 240 };
    case 'wings_back':
      return { x: 15, y: 110, width: 370, height: 290 };
    case 'body':
    case 'skin':
    case 'skintone':
      return { x: 80, y: 130, width: 240, height: 360 };
    default:
      return { x: 50, y: 50, width: 300, height: 400 };
  }
}

/**
 * Generates target highlight box SVG markup around specified bounding box.
 */
export function generateTargetHighlightBox(bbox: { x: number; y: number; width: number; height: number }): string {
  const p = 6;
  const bx = bbox.x - p;
  const by = bbox.y - p;
  const bw = bbox.width + p * 2;
  const bh = bbox.height + p * 2;
  const cl = Math.min(14, Math.max(6, Math.min(bw, bh) / 3));

  return `
    <g class="target-highlight-box" pointer-events="none">
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" 
        fill="rgba(244, 63, 94, 0.08)" 
        stroke="#F43F5E" 
        stroke-width="2.5" 
        stroke-dasharray="8 6" 
        rx="8"
      >
        <animate attributeName="stroke-dashoffset" from="0" to="28" dur="1.2s" repeatCount="indefinite" />
      </rect>
      <path d="M ${bx} ${by + cl} L ${bx} ${by} L ${bx + cl} ${by}" fill="none" stroke="#F43F5E" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M ${bx + bw - cl} ${by} L ${bx + bw} ${by} L ${bx + bw} ${by + cl}" fill="none" stroke="#F43F5E" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M ${bx} ${by + bh - cl} L ${bx} ${by + bh} L ${bx + cl} ${by + bh}" fill="none" stroke="#F43F5E" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M ${bx + bw - cl} ${by + bh} L ${bx + bw} ${by + bh} L ${bx + bw} ${by + bh - cl}" fill="none" stroke="#F43F5E" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="${bx}" cy="${by}" r="4" fill="#FFFFFF" stroke="#F43F5E" stroke-width="2"/>
      <circle cx="${bx + bw}" cy="${by}" r="4" fill="#FFFFFF" stroke="#F43F5E" stroke-width="2"/>
      <circle cx="${bx}" cy="${by + bh}" r="4" fill="#FFFFFF" stroke="#F43F5E" stroke-width="2"/>
      <circle cx="${bx + bw}" cy="${by + bh}" r="4" fill="#FFFFFF" stroke="#F43F5E" stroke-width="2"/>
    </g>
  `;
}

export interface RenderOptions {
  activeCategoryId?: string;
  highlightActiveLayer?: boolean;
  xrayMode?: boolean;
  transparentBg?: boolean;
  canvasWidth?: number;
  canvasHeight?: number;
  showPivotPoint?: boolean;
}

export function generatePivotPointMarker(
  px: number,
  py: number,
  pivotX: number = 0,
  pivotY: number = 0
): string {
  const roundedX = Math.round(pivotX);
  const roundedY = Math.round(pivotY);
  return `
    <g class="pivot-point-marker" pointer-events="none">
      <circle cx="${px}" cy="${py}" r="16" fill="rgba(236, 72, 153, 0.25)" stroke="#F43F5E" stroke-width="2.5" stroke-dasharray="4 4">
        <animate attributeName="stroke-dashoffset" from="0" to="16" dur="1.2s" repeatCount="indefinite" />
      </circle>
      <circle cx="${px}" cy="${py}" r="7" fill="#F43F5E" stroke="#FFFFFF" stroke-width="2"/>
      <circle cx="${px}" cy="${py}" r="2.5" fill="#FFFFFF"/>
      <line x1="${px - 22}" y1="${py}" x2="${px - 9}" y2="${py}" stroke="#F43F5E" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="${px + 9}" y1="${py}" x2="${px + 22}" y2="${py}" stroke="#F43F5E" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="${px}" y1="${py - 22}" x2="${px}" y2="${py - 9}" stroke="#F43F5E" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="${px}" y1="${py + 9}" x2="${px}" y2="${py + 22}" stroke="#F43F5E" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="${px + 12}" y="${py - 22}" width="82" height="18" rx="5" fill="#0F172A" stroke="#F43F5E" stroke-width="1.5" opacity="0.9"/>
      <text x="${px + 53}" y="${py - 10}" text-anchor="middle" fill="#F43F5E" font-size="9" font-weight="800" font-family="monospace">PIVOT (${roundedX},${roundedY})</text>
    </g>
  `;
}

/**
 * Renders the avatar into an SVG string for crisp vector rendering in browser or canvas.
 */
export function renderAvatarSvg(
  preset: PicrewMakerPreset,
  state: CharacterState,
  options: RenderOptions = {}
): string {
  const {
    activeCategoryId,
    highlightActiveLayer = false,
    xrayMode = false,
    transparentBg = false,
    canvasWidth = 600,
    canvasHeight = 400,
    showPivotPoint = false,
  } = options;

  if (!preset || !state) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvasWidth} ${canvasHeight}" width="100%" height="100%" style="overflow: visible;">
    <rect width="100%" height="100%" fill="#1e293b"/>
  </svg>`;
  }

  const selections = state.selections || {};
  const backgroundColor = state.backgroundColor;
  const categories = preset.categories || [];
  const items = preset.items || [];

  const activeCatIndex = activeCategoryId
    ? categories.findIndex(c => c.id === activeCategoryId)
    : -1;

  const offsetX = (canvasWidth / 2) - 200;
  const offsetY = (canvasHeight / 2) - 200;

  const defsList: string[] = [];

  let bgSvg = '';
  if (!transparentBg) {
    const bgSelection = selections['background'];
    const bgItem = items.find(i => i.id === bgSelection?.itemId);
    const bgPalette = getCategoryPalette(preset, 'background');
    const bgColorObj = bgPalette.find(c => c.id === bgSelection?.colorId) || bgPalette[0];
    const bgHex = bgColorObj?.hex || backgroundColor || '#F7D6B3';

    if (bgHex !== 'transparent') {
      if (bgItem?.imageSvg) {
        const itemSvg = injectColorIntoSvg(bgItem.imageSvg, bgHex);
        const transform = bgSelection?.transform || {
          x: 0,
          y: 0,
          scale: 1,
          rotation: 0,
          spacing: 0,
          flipX: false,
        };
        const tf = calculateLayerTransform(transform, 'standard', 'single');
        bgSvg = `<g transform="translate(${offsetX}, ${offsetY}) ${tf}">${itemSvg}</g>`;
      } else {
        bgSvg = `<rect x="0" y="0" width="${canvasWidth}" height="${canvasHeight}" fill="${bgHex}"/>`;
      }
    }

    if (activeCategoryId === 'background' && highlightActiveLayer) {
      bgSvg += `<g transform="translate(${offsetX}, ${offsetY})">` + generateTargetHighlightBox({ x: -100, y: 0, width: 600, height: 400 }) + `</g>`;
    }
  }

  const layerSvgs: string[] = [];

  categories.forEach((cat, index) => {
    if (cat.id === 'background') return;

    const sel = selections[cat.id];
    if (!sel || !sel.itemId) return;

    const item = items.find(i => i.id === sel.itemId);
    if (!item) return;

    const palette = getCategoryPalette(preset, cat.id);
    const colorObj = palette.find(c => c.id === sel.colorId) || palette[0];
    const colorHex = colorObj?.hex || '#2D3436';
    const hue = colorObj?.hue ?? 0;
    const brightness = colorObj?.brightness ?? 100;
    const opacityVal = (colorObj?.opacity ?? 100) / 100;
    const colorOpacityVal = (colorObj?.colorOpacity ?? 100) / 100;

    const transform = sel.transform || {
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      spacing: 0,
      flipX: false,
    };

    const isActive = cat.id === activeCategoryId;
    const isAboveActive = activeCatIndex >= 0 && index > activeCatIndex;

    let groupOpacity = 1;
    if (xrayMode && isAboveActive) {
      groupOpacity = 0.25;
    }

    const containsVarColor = (str?: string) => !!(str && str.includes('VAR_COLOR'));
    const hasVarColor = containsVarColor(item.imageSvg) || containsVarColor(item.leftImageSvg) || containsVarColor(item.rightImageSvg);

    const rgb = hexToRgb(colorHex);
    const effectiveColorHex = (colorOpacityVal < 1 && rgb)
      ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${colorOpacityVal.toFixed(3)})`
      : colorHex;

    let tintFilterId = '';
    if ((!hasVarColor || item.isCustomUpload) && colorHex && colorHex !== 'transparent') {
      if (rgb) {
        tintFilterId = `tint-filter-${cat.id}-${(sel.colorId || 'default').replace(/[^a-zA-Z0-9]/g, '-')}-${Math.round(colorOpacityVal * 100)}`;
        let filterDef = '';
        if (colorOpacityVal >= 0.99) {
          filterDef = `
            <filter id="${tintFilterId}" x="-20%" y="-20%" width="140%" height="140%">
              <feColorMatrix type="matrix" values="
                0.2126 0.7152 0.0722 0 0
                0.2126 0.7152 0.0722 0 0
                0.2126 0.7152 0.0722 0 0
                0      0      0      1 0" result="gray" />
              <feComponentTransfer in="gray">
                <feFuncR type="linear" slope="${(rgb.r / 255).toFixed(3)}" />
                <feFuncG type="linear" slope="${(rgb.g / 255).toFixed(3)}" />
                <feFuncB type="linear" slope="${(rgb.b / 255).toFixed(3)}" />
              </feComponentTransfer>
            </filter>
          `;
        } else {
          filterDef = `
            <filter id="${tintFilterId}" x="-20%" y="-20%" width="140%" height="140%">
              <feColorMatrix type="matrix" values="
                0.2126 0.7152 0.0722 0 0
                0.2126 0.7152 0.0722 0 0
                0.2126 0.7152 0.0722 0 0
                0      0      0      1 0" result="gray" />
              <feComponentTransfer in="gray" result="tinted">
                <feFuncR type="linear" slope="${(rgb.r / 255).toFixed(3)}" />
                <feFuncG type="linear" slope="${(rgb.g / 255).toFixed(3)}" />
                <feFuncB type="linear" slope="${(rgb.b / 255).toFixed(3)}" />
              </feComponentTransfer>
              <feColorMatrix in="tinted" type="matrix" result="tintedAlpha" values="
                1 0 0 0 0
                0 1 0 0 0
                0 0 1 0 0
                0 0 0 ${colorOpacityVal.toFixed(3)} 0" />
              <feBlend mode="normal" in="tintedAlpha" in2="SourceGraphic" />
            </filter>
          `;
        }
        if (!defsList.includes(filterDef)) {
          defsList.push(filterDef);
        }
      }
    }

    const cssFilters: string[] = [];
    if (tintFilterId) {
      cssFilters.push(`url(#${tintFilterId})`);
    }
    if (hue !== 0) {
      cssFilters.push(`hue-rotate(${hue}deg)`);
    }
    if (brightness !== 100) {
      cssFilters.push(`brightness(${brightness}%)`);
    }

    const filterStyle = cssFilters.length > 0 ? `filter: ${cssFilters.join(' ')};` : '';
    const layerStyleAttr = `style="${filterStyle} opacity: ${opacityVal};"`;

    if (cat.partType === 'paired') {
      const leftSvg = item.leftImageSvg ? injectColorIntoSvg(item.leftImageSvg, effectiveColorHex) : '';
      const rightSvg = item.rightImageSvg ? injectColorIntoSvg(item.rightImageSvg, effectiveColorHex) : '';
      const singleSvg = item.imageSvg ? injectColorIntoSvg(item.imageSvg, effectiveColorHex) : '';

      const tfLeft = calculateLayerTransform(transform, 'paired', 'left');
      const tfRight = calculateLayerTransform(transform, 'paired', 'right');
      const tfSingle = calculateLayerTransform(transform, 'standard', 'single');

      let highlightLeft = '';
      let highlightRight = '';
      let highlightSingle = '';

      if (isActive && highlightActiveLayer) {
        if (leftSvg) {
          highlightLeft = generateTargetHighlightBox(getItemBoundingBox(item, cat.id, 'left'));
        }
        if (rightSvg) {
          highlightRight = generateTargetHighlightBox(getItemBoundingBox(item, cat.id, 'right'));
        }
        if (singleSvg) {
          highlightSingle = generateTargetHighlightBox(getItemBoundingBox(item, cat.id, 'single'));
        }
      }

      let innerContent = '';
      if (leftSvg || rightSvg) {
        innerContent = `
          ${leftSvg ? `<g transform="${tfLeft}">${leftSvg}${highlightLeft}</g>` : ''}
          ${rightSvg ? `<g transform="${tfRight}">${rightSvg}${highlightRight}</g>` : ''}
        `;
      } else if (singleSvg) {
        innerContent = `<g transform="${tfSingle}">${singleSvg}${highlightSingle}</g>`;
      }

      if (innerContent) {
        layerSvgs.push(
          `<g class="layer-${cat.id}" opacity="${groupOpacity}">
            <g ${layerStyleAttr}>
              ${innerContent}
            </g>
          </g>`
        );
      }
    } else {
      if (item.imageSvg) {
        const itemSvg = injectColorIntoSvg(item.imageSvg, effectiveColorHex);
        const tf = calculateLayerTransform(transform, 'standard', 'single');

        let highlightOverlay = '';
        if (isActive && highlightActiveLayer) {
          highlightOverlay = generateTargetHighlightBox(getItemBoundingBox(item, cat.id, 'single'));
        }

        layerSvgs.push(
          `<g class="layer-${cat.id}" opacity="${groupOpacity}">
            <g transform="${tf}" ${layerStyleAttr}>
              ${itemSvg}
              ${highlightOverlay}
            </g>
          </g>`
        );
      }
    }
  });

  const defsContent = defsList.length > 0 ? `<defs>${defsList.join('\n')}</defs>` : '';

  let pivotOverlaySvg = '';
  if (showPivotPoint && activeCategoryId) {
    const activeSel = selections[activeCategoryId];
    if (activeSel) {
      const activeTransform = activeSel.transform || {
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        spacing: 0,
        flipX: false,
      };
      const pX = activeTransform.pivotX || 0;
      const pY = activeTransform.pivotY || 0;
      const posX = activeTransform.x || 0;
      const posY = activeTransform.y || 0;
      const px = 200 + pX + posX;
      const py = 250 + pY + posY;
      pivotOverlaySvg = generatePivotPointMarker(px, py, pX, pY);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvasWidth} ${canvasHeight}" width="100%" height="100%" style="overflow: visible;">
    ${defsContent}
    ${bgSvg}
    <g transform="translate(${offsetX}, ${offsetY})">
      ${layerSvgs.join('\n')}
      ${pivotOverlaySvg}
    </g>
  </svg>`;
}

/**
 * Converts SVG to high resolution PNG Data URL with option for transparent background.
 */
export async function exportToPng(
  preset: PicrewMakerPreset,
  state: CharacterState,
  options: {
    transparentBg?: boolean;
    exportWidth?: number;
    exportHeight?: number;
    exportScale?: number;
  } = {}
): Promise<string> {
  const {
    transparentBg = false,
    exportWidth = 600,
    exportHeight = 400,
    exportScale = 1,
  } = options;

  const finalWidth = exportWidth * exportScale;
  const finalHeight = exportHeight * exportScale;

  // Clone state to modify background if transparent requested
  const exportState: CharacterState = JSON.parse(JSON.stringify(state));

  const svgContent = renderAvatarSvg(preset, exportState, {
    transparentBg,
    canvasWidth: exportWidth,
    canvasHeight: exportHeight,
  });
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = finalWidth;
      canvas.height = finalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        return reject('Canvas context null');
      }

      ctx.clearRect(0, 0, finalWidth, finalHeight);
      ctx.drawImage(img, 0, 0, finalWidth, finalHeight);
      URL.revokeObjectURL(url);

      const pngUrl = canvas.toDataURL('image/png');
      resolve(pngUrl);
    };
    img.onerror = err => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}
