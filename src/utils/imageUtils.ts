import { CharacterState, PicrewMakerPreset, PartSelection, AssetItem, PartCategory, ColorOption, AnimationKeyframe, PreviewQuality, AnimationMode, TweenEasing } from '../types';
import { DEFAULT_COLORS } from '../data/defaultPreset';
import { sampleKeyframeSequence } from './tweenUtils';
import { GifWriter } from 'omggif';
import JSZip from 'jszip';
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';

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
 * Extracts data URL or base64 data URL from formatted string (e.g. "filename.jpg|/9j/..." or "<image href='...'>")
 */
export function extractDataUrlFromContent(rawContent?: string): string | null {
  if (!rawContent || !rawContent.trim()) return null;
  let trimmed = rawContent.trim();

  // If starts with comment <!-- ... -->
  if (trimmed.startsWith('<!--')) {
    const commentEnd = trimmed.indexOf('-->');
    if (commentEnd !== -1) {
      trimmed = trimmed.slice(commentEnd + 3).trim();
    }
  }

  // If formatted as "filename.ext|payload"
  let fileName = '';
  if (trimmed.includes('|')) {
    const pipeIndex = trimmed.indexOf('|');
    fileName = trimmed.slice(0, pipeIndex).trim();
    trimmed = trimmed.slice(pipeIndex + 1).trim();
  }

  // If starts with <image href="...">
  if (trimmed.includes('<image')) {
    const hrefMatch = trimmed.match(/href=["']([^"']+)["']/i);
    if (hrefMatch) return hrefMatch[1];
  }

  // If direct data URL
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }

  // If raw base64 string, infer mime type from magic bytes or filename
  let mime = 'image/png';
  if (trimmed.startsWith('/9j/')) {
    mime = 'image/jpeg';
  } else if (trimmed.startsWith('iVBORw0KGgo')) {
    mime = 'image/png';
  } else if (trimmed.startsWith('R0lGOD')) {
    mime = 'image/gif';
  } else if (trimmed.startsWith('UklGR')) {
    mime = 'image/webp';
  } else if (trimmed.startsWith('PHN2Zw')) {
    mime = 'image/svg+xml';
  } else if (fileName) {
    const ext = fileName.toLowerCase().split('.').pop();
    if (ext === 'jpg' || ext === 'jpeg') mime = 'image/jpeg';
    else if (ext === 'png') mime = 'image/png';
    else if (ext === 'gif') mime = 'image/gif';
    else if (ext === 'webp') mime = 'image/webp';
    else if (ext === 'svg') mime = 'image/svg+xml';
  }

  // Check if it's base64 data
  if (/^[A-Za-z0-9+/=\s]{20,}$/.test(trimmed)) {
    return `data:${mime};base64,${trimmed.replace(/\s+/g, '')}`;
  }

  return null;
}

/**
 * Normalizes SVG, raster/base64, or filename|base64 content so it renders reliably.
 * Supports:
 * - filename.jpg|/9j/4AAQ... (Exact Picrew Studio custom format)
 * - Standard SVG markup (<svg>, <g>, <path>, <image>, etc.)
 * - Comments at start: <!-- filename.jpg -->
 * - Raw data URLs and raw base64 strings
 */
export function normalizeSvgContent(
  rawContent: string,
  defaultBBox: { x: number; y: number; width: number; height: number } = { x: 50, y: 50, width: 300, height: 400 }
): string {
  if (!rawContent || !rawContent.trim()) return '';

  let trimmed = rawContent.trim();

  // Extract filename if format is "filename|payload" or "filename\npayload"
  let payload = trimmed;

  if (payload.includes('|')) {
    const pipeIndex = payload.indexOf('|');
    payload = payload.slice(pipeIndex + 1).trim();
  } else if (payload.includes('\n') && !payload.startsWith('<') && !payload.startsWith('<!--')) {
    const lines = payload.split('\n');
    const firstLine = lines[0].trim();
    if (/\.(jpg|jpeg|png|gif|webp|svg)$/i.test(firstLine) || firstLine.startsWith('Screenshot_') || firstLine.startsWith('upload-')) {
      payload = lines.slice(1).join('\n').trim();
    }
  }

  // Remove XML comments if any
  if (payload.startsWith('<!--')) {
    const commentEnd = payload.indexOf('-->');
    if (commentEnd !== -1) {
      payload = payload.slice(commentEnd + 3).trim();
    }
  }

  // If payload is already standard SVG XML markup
  if (
    payload.includes('<path') ||
    payload.includes('<g') ||
    payload.includes('<svg') ||
    payload.includes('<circle') ||
    payload.includes('<rect') ||
    payload.includes('<polygon') ||
    payload.includes('<ellipse') ||
    payload.includes('<image')
  ) {
    return payload;
  }

  // If payload is data URL or raw base64 (e.g. from filename.jpg|/9j/...)
  const dataUrl = extractDataUrlFromContent(rawContent);
  if (dataUrl) {
    return `<image href="${dataUrl}" x="${defaultBBox.x}" y="${defaultBBox.y}" width="${defaultBBox.width}" height="${defaultBBox.height}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  return payload;
}

/**
 * Replaces VAR_COLOR inside SVG string with target hex color.
 */
export function injectColorIntoSvg(svgContent: string, hexColor: string): string {
  if (!svgContent) return '';
  const color = hexColor || '#FFFFFF';
  const normalized = normalizeSvgContent(svgContent);
  return normalized.replace(/VAR_COLOR/g, color);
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
    symmetricRotation = 0,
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
  let finalRotation = rotation;

  let px = 200 + pivotX;
  let py = 250 + pivotY;

  if (partType === 'paired') {
    if (subType === 'left') {
      finalX = x - spacing;
      finalRotation = rotation - (symmetricRotation || 0);
      px = 200 - pivotX; // Symmetrical mirrored Left Pivot
      py = 250 + pivotY;
    } else if (subType === 'right') {
      finalX = x + spacing;
      finalRotation = rotation + (symmetricRotation || 0);
      px = 200 + pivotX; // Symmetrical mirrored Right Pivot
      py = 250 + pivotY;
    }
  }

  const flipDirX = flipX ? -1 : 1;
  const flipDirY = flipY ? -1 : 1;
  const totalScaleX = scale * scaleX * flipDirX;
  const totalScaleY = scale * scaleY * flipDirY;

  return `translate(${finalX}, ${finalY}) translate(${px}, ${py}) rotate(${finalRotation}) scale(${totalScaleX}, ${totalScaleY}) skewX(${skewX}) skewY(${skewY}) translate(${-px}, ${-py})`;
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
    const normalized = normalizeSvgContent(targetSvg);
    const imgTagMatch = normalized.match(/<(?:image|rect)\s+[^>]*>/i);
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
  quality?: PreviewQuality;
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

export function generateDualPivotMarkers(
  pxLeft: number,
  pyLeft: number,
  pxRight: number,
  pyRight: number,
  pivotX: number = 0,
  pivotY: number = 0
): string {
  const roundedX = Math.round(pivotX);
  const roundedY = Math.round(pivotY);
  const dist = Math.round(Math.abs(pxRight - pxLeft));
  const midX = (pxLeft + pxRight) / 2;
  const midY = (pyLeft + pyRight) / 2;

  return `
    <g class="dual-pivot-point-markers" pointer-events="none">
      <!-- Symmetrical Connection Line -->
      <line x1="${pxLeft}" y1="${pyLeft}" x2="${pxRight}" y2="${pyRight}" stroke="#F43F5E" stroke-width="1.8" stroke-dasharray="3 3" opacity="0.8"/>
      
      <!-- Center Symmetry Axis Tick & Span Badge -->
      <line x1="${midX}" y1="${midY - 8}" x2="${midX}" y2="${midY + 8}" stroke="#FDA4AF" stroke-width="2" stroke-linecap="round" opacity="0.9"/>
      <rect x="${midX - 26}" y="${midY - 21}" width="52" height="14" rx="4" fill="#0F172A" stroke="#F43F5E" stroke-width="1" opacity="0.95"/>
      <text x="${midX}" y="${midY - 11}" text-anchor="middle" fill="#FDA4AF" font-size="7.5" font-weight="800" font-family="monospace">↔ ${dist}px</text>

      <!-- LEFT PIVOT (L) -->
      <g class="pivot-l">
        <circle cx="${pxLeft}" cy="${pyLeft}" r="15" fill="rgba(236, 72, 153, 0.22)" stroke="#F43F5E" stroke-width="2" stroke-dasharray="3 3">
          <animate attributeName="stroke-dashoffset" from="0" to="12" dur="1.2s" repeatCount="indefinite" />
        </circle>
        <circle cx="${pxLeft}" cy="${pyLeft}" r="7" fill="#F43F5E" stroke="#FFFFFF" stroke-width="1.8"/>
        <text x="${pxLeft}" y="${pyLeft + 3}" text-anchor="middle" fill="#FFFFFF" font-size="8" font-weight="900" font-family="sans-serif">L</text>
        <line x1="${pxLeft - 18}" y1="${pyLeft}" x2="${pxLeft - 8}" y2="${pyLeft}" stroke="#F43F5E" stroke-width="2" stroke-linecap="round"/>
        <line x1="${pxLeft + 8}" y1="${pyLeft}" x2="${pxLeft + 18}" y2="${pyLeft}" stroke="#F43F5E" stroke-width="2" stroke-linecap="round"/>
        <line x1="${pxLeft}" y1="${pyLeft - 18}" x2="${pxLeft}" y2="${pyLeft - 8}" stroke="#F43F5E" stroke-width="2" stroke-linecap="round"/>
        <line x1="${pxLeft}" y1="${pyLeft + 8}" x2="${pxLeft}" y2="${pyLeft + 18}" stroke="#F43F5E" stroke-width="2" stroke-linecap="round"/>
        <rect x="${pxLeft - 88}" y="${pyLeft - 22}" width="80" height="17" rx="4" fill="#0F172A" stroke="#F43F5E" stroke-width="1.2" opacity="0.95"/>
        <text x="${pxLeft - 48}" y="${pyLeft - 10}" text-anchor="middle" fill="#FDA4AF" font-size="8" font-weight="800" font-family="monospace">L PIVOT (${-roundedX},${roundedY})</text>
      </g>

      <!-- RIGHT PIVOT (R) -->
      <g class="pivot-r">
        <circle cx="${pxRight}" cy="${pyRight}" r="15" fill="rgba(236, 72, 153, 0.22)" stroke="#F43F5E" stroke-width="2" stroke-dasharray="3 3">
          <animate attributeName="stroke-dashoffset" from="0" to="12" dur="1.2s" repeatCount="indefinite" />
        </circle>
        <circle cx="${pxRight}" cy="${pyRight}" r="7" fill="#F43F5E" stroke="#FFFFFF" stroke-width="1.8"/>
        <text x="${pxRight}" y="${pyRight + 3}" text-anchor="middle" fill="#FFFFFF" font-size="8" font-weight="900" font-family="sans-serif">R</text>
        <line x1="${pxRight - 18}" y1="${pyRight}" x2="${pxRight - 8}" y2="${pyRight}" stroke="#F43F5E" stroke-width="2" stroke-linecap="round"/>
        <line x1="${pxRight + 8}" y1="${pyRight}" x2="${pxRight + 18}" y2="${pyRight}" stroke="#F43F5E" stroke-width="2" stroke-linecap="round"/>
        <line x1="${pxRight}" y1="${pyRight - 18}" x2="${pxRight}" y2="${pyRight - 8}" stroke="#F43F5E" stroke-width="2" stroke-linecap="round"/>
        <line x1="${pxRight}" y1="${pyRight + 8}" x2="${pxRight}" y2="${pyRight + 18}" stroke="#F43F5E" stroke-width="2" stroke-linecap="round"/>
        <rect x="${pxRight + 10}" y="${pyRight - 22}" width="80" height="17" rx="4" fill="#0F172A" stroke="#F43F5E" stroke-width="1.2" opacity="0.95"/>
        <text x="${pxRight + 50}" y="${pyRight - 10}" text-anchor="middle" fill="#FDA4AF" font-size="8" font-weight="800" font-family="monospace">R PIVOT (+${roundedX},${roundedY})</text>
      </g>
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
    quality = 'high',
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

  // Base white alpha-mask filter for clipping masks
  const maskFilterDef = `
    <filter id="alpha-to-white-mask" x="-50%" y="-50%" width="200%" height="200%">
      <feColorMatrix type="matrix" values="
        0 0 0 0 1
        0 0 0 0 1
        0 0 0 0 1
        0 0 0 1 0" />
    </filter>
  `;
  defsList.push(maskFilterDef);

  // Generate SVG masks for all categories used as clipping targets
  const usedClipTargets = new Set<string>();
  categories.forEach((c, cIdx) => {
    if (c.clipToCategoryId) {
      const tIdx = categories.findIndex(target => target.id === c.clipToCategoryId);
      if (tIdx !== -1 && tIdx < cIdx) {
        usedClipTargets.add(c.clipToCategoryId);
      }
    }
  });

  // If any categories are used as clip masks, generate their mask definitions
  usedClipTargets.forEach(targetId => {
    const targetIdx = categories.findIndex(c => c.id === targetId);
    if (targetIdx === -1) return;
    const targetCat = categories[targetIdx];

    let maskContent = '';
    if (targetCat.id === 'background') {
      const bgSel = selections['background'];
      const bgIt = items.find(i => i.id === bgSel?.itemId);
      if (bgIt?.imageSvg) {
        const itemSvg = injectColorIntoSvg(bgIt.imageSvg, '#FFFFFF');
        const transform = bgSel?.transform || { x: 0, y: 0, scale: 1, rotation: 0, spacing: 0, flipX: false };
        const tf = calculateLayerTransform(transform, 'standard', 'single');
        maskContent = `<g transform="${tf}" filter="url(#alpha-to-white-mask)">${itemSvg}</g>`;
      } else {
        maskContent = `<rect x="-1000" y="-1000" width="3000" height="3000" fill="#FFFFFF"/>`;
      }
    } else {
      const targetSel = selections[targetCat.id];
      const targetIt = items.find(i => i.id === targetSel?.itemId);
      if (targetSel && targetIt) {
        const transform = targetSel.transform || { x: 0, y: 0, scale: 1, rotation: 0, spacing: 0, flipX: false };
        if (targetCat.partType === 'paired') {
          const leftSvg = targetIt.leftImageSvg ? injectColorIntoSvg(targetIt.leftImageSvg, '#FFFFFF') : '';
          const rightSvg = targetIt.rightImageSvg ? injectColorIntoSvg(targetIt.rightImageSvg, '#FFFFFF') : '';
          const singleSvg = targetIt.imageSvg ? injectColorIntoSvg(targetIt.imageSvg, '#FFFFFF') : '';
          const tfLeft = calculateLayerTransform(transform, 'paired', 'left');
          const tfRight = calculateLayerTransform(transform, 'paired', 'right');
          const tfSingle = calculateLayerTransform(transform, 'standard', 'single');

          let inner = '';
          if (leftSvg || rightSvg) {
            inner = `
              ${leftSvg ? `<g transform="${tfLeft}">${leftSvg}</g>` : ''}
              ${rightSvg ? `<g transform="${tfRight}">${rightSvg}</g>` : ''}
            `;
          } else if (singleSvg) {
            inner = `<g transform="${tfSingle}">${singleSvg}</g>`;
          }
          if (inner) {
            maskContent = `<g filter="url(#alpha-to-white-mask)">${inner}</g>`;
          }
        } else if (targetIt.imageSvg) {
          const itemSvg = injectColorIntoSvg(targetIt.imageSvg, '#FFFFFF');
          const tf = calculateLayerTransform(transform, 'standard', 'single');
          maskContent = `<g transform="${tf}" filter="url(#alpha-to-white-mask)">${itemSvg}</g>`;
        }
      }
    }

    // Support chained clipping for masks (if target mask is itself clipped to an ancestor)
    let parentMaskAttr = '';
    if (targetCat.clipToCategoryId) {
      const ancestorIdx = categories.findIndex(c => c.id === targetCat.clipToCategoryId);
      if (ancestorIdx !== -1 && ancestorIdx < targetIdx) {
        parentMaskAttr = `mask="url(#clip-mask-${targetCat.clipToCategoryId})"`;
      }
    }

    defsList.push(
      `<mask id="clip-mask-${targetCat.id}" maskUnits="userSpaceOnUse" x="-1000" y="-1000" width="3000" height="3000" ${parentMaskAttr}>${maskContent}</mask>`
    );
  });

  let bgSvg = '';
  if (!transparentBg) {
    const bgSelection = selections['background'];
    const bgItem = items.find(i => i.id === bgSelection?.itemId);
    const bgPalette = getCategoryPalette(preset, 'background');
    const bgColorObj = bgPalette.find(c => c.id === bgSelection?.colorId) || bgPalette[0];
    const bgHex = bgColorObj?.hex || backgroundColor || '#F7D6B3';

    if (bgHex !== 'transparent') {
      // 1. Solid full-canvas base background rect
      bgSvg = `<rect x="0" y="0" width="${canvasWidth}" height="${canvasHeight}" fill="${bgHex}"/>`;

      // 2. Background pattern or image overlay
      if (bgItem?.imageSvg) {
        let itemSvg = injectColorIntoSvg(bgItem.imageSvg, bgHex);
        // Expand standard 600x400 rects to cover full canvas coordinates seamlessly
        const bgCoverX = -offsetX - 500;
        const bgCoverY = -offsetY - 500;
        const bgCoverW = canvasWidth + 1000;
        const bgCoverH = canvasHeight + 1000;
        itemSvg = itemSvg.replace(/x="-?100"\s+y="0"\s+width="600"\s+height="400"/g, `x="${bgCoverX}" y="${bgCoverY}" width="${bgCoverW}" height="${bgCoverH}"`);

        const transform = bgSelection?.transform || {
          x: 0,
          y: 0,
          scale: 1,
          rotation: 0,
          spacing: 0,
          flipX: false,
        };
        const tf = calculateLayerTransform(transform, 'standard', 'single');
        bgSvg += `<g transform="translate(${offsetX}, ${offsetY}) ${tf}">${itemSvg}</g>`;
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

    let maskAttr = '';
    if (cat.clipToCategoryId) {
      const targetIdx = categories.findIndex(c => c.id === cat.clipToCategoryId);
      if (targetIdx !== -1 && targetIdx < index) {
        maskAttr = `mask="url(#clip-mask-${cat.clipToCategoryId})"`;
      }
    }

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
          `<g class="layer-${cat.id}" ${maskAttr} opacity="${groupOpacity}">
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
          `<g class="layer-${cat.id}" ${maskAttr} opacity="${groupOpacity}">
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
    const activeCat = categories.find(c => c.id === activeCategoryId);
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
      const spacing = activeTransform.spacing || 0;

      if (activeCat && activeCat.partType === 'paired') {
        const pxLeft = 200 + posX - spacing - pX;
        const pyLeft = 250 + posY + pY;
        const pxRight = 200 + posX + spacing + pX;
        const pyRight = 250 + posY + pY;
        pivotOverlaySvg = generateDualPivotMarkers(pxLeft, pyLeft, pxRight, pyRight, pX, pY);
      } else {
        const px = 200 + posX + pX;
        const py = 250 + posY + pY;
        pivotOverlaySvg = generatePivotPointMarker(px, py, pX, pY);
      }
    }
  }

  // Determine SVG rendering hints based on quality
  let shapeRenderingAttr = 'shape-rendering="geometricPrecision"';
  let imageRenderingStyle = '';
  if (quality === 'lowest') {
    shapeRenderingAttr = 'shape-rendering="crispEdges"';
    imageRenderingStyle = 'image-rendering: pixelated;';
  } else if (quality === 'low') {
    shapeRenderingAttr = 'shape-rendering="optimizeSpeed"';
    imageRenderingStyle = 'image-rendering: auto;';
  } else if (quality === 'medium') {
    shapeRenderingAttr = 'shape-rendering="auto"';
    imageRenderingStyle = 'image-rendering: auto;';
  } else if (quality === 'ultra_low') {
    shapeRenderingAttr = 'shape-rendering="crispEdges"';
    imageRenderingStyle = 'image-rendering: pixelated;';
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvasWidth} ${canvasHeight}" width="100%" height="100%" ${shapeRenderingAttr} style="overflow: visible; ${imageRenderingStyle}">
    ${defsContent}
    ${bgSvg}
    <g transform="translate(${offsetX}, ${offsetY})">
      ${layerSvgs.join('\n')}
      ${pivotOverlaySvg}
    </g>
  </svg>`;
}

export type ExportFormat = 'webp' | 'mp4' | 'gif' | 'png' | 'jpg' | 'svg';

export interface ExportImageOptions {
  format?: ExportFormat;
  transparentBg?: boolean;
  exportWidth?: number;
  exportHeight?: number;
  exportScale?: number;
  quality?: number;
}

export interface ExportResult {
  url: string;
  blob: Blob;
  mimeType: string;
  extension: string;
  width: number;
  height: number;
}

/**
 * Exports a static canvas to an MP4 video clip (defaults to 3 seconds at 30 fps).
 */
export async function exportCanvasToMp4(
  canvas: HTMLCanvasElement,
  options: {
    durationSec?: number;
    fps?: number;
    bitrate?: number;
  } = {}
): Promise<{ url: string; blob: Blob; width: number; height: number; size: number }> {
  // H.264 requires even dimensions
  let width = canvas.width;
  let height = canvas.height;
  if (width % 2 !== 0) width -= 1;
  if (height % 2 !== 0) height -= 1;

  let sourceCanvas = canvas;
  if (width !== canvas.width || height !== canvas.height) {
    const adj = document.createElement('canvas');
    adj.width = width;
    adj.height = height;
    const adjCtx = adj.getContext('2d');
    if (adjCtx) {
      adjCtx.drawImage(canvas, 0, 0, width, height);
      sourceCanvas = adj;
    }
  }

  const durationSec = options.durationSec || 3;
  const fps = options.fps || 30;
  const totalFrames = Math.max(1, Math.round(durationSec * fps));

  // Method 1: WebCodecs VideoEncoder + mp4-muxer
  if (typeof VideoEncoder !== 'undefined') {
    try {
      const muxer = new Muxer({
        target: new ArrayBufferTarget(),
        video: {
          codec: 'avc',
          width,
          height,
          frameRate: fps,
        },
        fastStart: 'in-memory',
      });

      let encodeError: any = null;
      const videoEncoder = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (e) => {
          encodeError = e;
        },
      });

      videoEncoder.configure({
        codec: 'avc1.42001f', // H.264 Baseline Profile Level 3.1
        width,
        height,
        bitrate: options.bitrate || 2_500_000,
        framerate: fps,
      });

      const frameDurationMicros = Math.round(1_000_000 / fps);
      for (let i = 0; i < totalFrames; i++) {
        const timestamp = i * frameDurationMicros;
        const videoFrame = new VideoFrame(sourceCanvas, {
          timestamp,
          duration: frameDurationMicros,
        });
        videoEncoder.encode(videoFrame, { keyFrame: i === 0 || i % (fps * 2) === 0 });
        videoFrame.close();
      }

      await videoEncoder.flush();
      videoEncoder.close();

      if (encodeError) throw encodeError;

      muxer.finalize();
      const buffer = muxer.target.buffer;
      const blob = new Blob([buffer], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      return { url, blob, width, height, size: blob.size };
    } catch (e) {
      console.warn('WebCodecs VideoEncoder failed, falling back to MediaRecorder:', e);
    }
  }

  // Method 2: MediaRecorder fallback
  return new Promise((resolve, reject) => {
    try {
      const stream = sourceCanvas.captureStream(fps);
      const mimeTypes = [
        'video/mp4;codecs=avc1',
        'video/mp4',
        'video/webm;codecs=h264',
        'video/webm;codecs=vp9',
        'video/webm',
      ];
      const selectedMime = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || '';

      const recorder = new MediaRecorder(stream, selectedMime ? { mimeType: selectedMime } : undefined);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/mp4' });
        const url = URL.createObjectURL(blob);
        resolve({ url, blob, width, height, size: blob.size });
      };

      recorder.onerror = (err) => reject(err);

      recorder.start(50);

      // Force canvas updates to pump frames into stream
      const sCtx = sourceCanvas.getContext('2d');
      const startT = performance.now();
      const timer = setInterval(() => {
        if (sCtx) {
          const px = sCtx.getImageData(0, 0, 1, 1);
          sCtx.putImageData(px, 0, 0);
        }
        if (performance.now() - startT >= durationSec * 1000) {
          clearInterval(timer);
          recorder.stop();
        }
      }, 1000 / fps);
    } catch (fallbackErr) {
      reject(fallbackErr);
    }
  });
}

/**
 * Exports an animation keyframe sequence to an MP4 video file.
 */
export async function exportAnimationToMp4(
  preset: PicrewMakerPreset,
  keyframes: AnimationKeyframe[],
  options: {
    width?: number;
    height?: number;
    fps?: number;
    loopCount?: number;
    transparentBg?: boolean;
    bitrate?: number;
    animationMode?: AnimationMode;
    tweenEasing?: TweenEasing;
  } = {}
): Promise<{ url: string; blob: Blob; size: number; width: number; height: number }> {
  if (!keyframes || keyframes.length === 0) {
    throw new Error('No keyframes provided for MP4 export.');
  }

  let width = options.width || 600;
  let height = options.height || 600;
  if (width % 2 !== 0) width -= 1;
  if (height % 2 !== 0) height -= 1;

  const transparentBg = !!options.transparentBg;
  const loopCount = Math.max(1, options.loopCount || 3);
  const targetFps = Math.max(24, Math.min(60, options.fps || 30));
  const easing = options.tweenEasing || 'ease_in_out';

  // Calculate exact total sequence duration
  const totalDurationMs = keyframes.reduce(
    (sum, kf) => sum + Math.max(20, kf.durationMs || 150),
    0
  );

  // Exact number of video frames per loop cycle
  const framesPerLoop = Math.max(1, Math.round((totalDurationMs / 1000) * targetFps));
  const totalVideoFrames = framesPerLoop * loopCount;
  const frameDurationMicros = Math.round(1_000_000 / targetFps);

  // Pre-render exactly 1 loop cycle of high-fidelity frames at precise timestamps
  const loopCanvases: HTMLCanvasElement[] = [];

  for (let i = 0; i < framesPerLoop; i++) {
    const elapsedMs = (i / framesPerLoop) * totalDurationMs;
    let sampledState: CharacterState;

    if (keyframes.length === 1) {
      sampledState = keyframes[0].state;
    } else if (options.animationMode === 'by_frame') {
      let acc = 0;
      let matchedState = keyframes[0].state;
      for (const kf of keyframes) {
        const kfDur = Math.max(20, kf.durationMs || 150);
        if (elapsedMs >= acc && elapsedMs < acc + kfDur) {
          matchedState = kf.state;
          break;
        }
        acc += kfDur;
      }
      sampledState = matchedState;
    } else {
      const sample = sampleKeyframeSequence(keyframes, elapsedMs, easing, true);
      sampledState = sample.state;
    }

    const cvs = await renderFrameToCanvas(preset, sampledState, width, height, transparentBg);
    loopCanvases.push(cvs);
  }

  // Method 1: WebCodecs VideoEncoder + mp4-muxer
  if (typeof VideoEncoder !== 'undefined') {
    try {
      const muxer = new Muxer({
        target: new ArrayBufferTarget(),
        video: {
          codec: 'avc',
          width,
          height,
          frameRate: targetFps,
        },
        fastStart: 'in-memory',
      });

      let encodeError: any = null;
      const videoEncoder = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (e) => {
          encodeError = e;
        },
      });

      videoEncoder.configure({
        codec: 'avc1.42001f', // Main profile level 3.1
        width,
        height,
        bitrate: options.bitrate || 4_000_000,
        framerate: targetFps,
      });

      let currentTimestampMicros = 0;

      for (let loop = 0; loop < loopCount; loop++) {
        for (let f = 0; f < framesPerLoop; f++) {
          const canvas = loopCanvases[f];
          const isKey = currentTimestampMicros === 0 || (f === 0 && loop % 2 === 0);
          const videoFrame = new VideoFrame(canvas, {
            timestamp: currentTimestampMicros,
            duration: frameDurationMicros,
          });

          videoEncoder.encode(videoFrame, { keyFrame: isKey });
          videoFrame.close();
          currentTimestampMicros += frameDurationMicros;
        }
      }

      await videoEncoder.flush();
      videoEncoder.close();

      if (encodeError) throw encodeError;

      muxer.finalize();
      const buffer = muxer.target.buffer;
      const blob = new Blob([buffer], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      return { url, blob, size: blob.size, width, height };
    } catch (e) {
      console.warn('WebCodecs VideoEncoder failed for animation, falling back to MediaRecorder:', e);
    }
  }

  // Method 2: MediaRecorder fallback
  return new Promise((resolve, reject) => {
    try {
      const playbackCanvas = document.createElement('canvas');
      playbackCanvas.width = width;
      playbackCanvas.height = height;
      const pCtx = playbackCanvas.getContext('2d');
      if (!pCtx) {
        throw new Error('Canvas 2D context null');
      }

      const stream = playbackCanvas.captureStream(targetFps);
      const mimeTypes = [
        'video/mp4;codecs=avc1',
        'video/mp4',
        'video/webm;codecs=h264',
        'video/webm;codecs=vp9',
        'video/webm',
      ];
      const selectedMime = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || '';

      const recorder = new MediaRecorder(stream, selectedMime ? { mimeType: selectedMime } : undefined);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const isWebm = selectedMime.includes('webm');
        const blob = new Blob(chunks, { type: isWebm ? 'video/webm' : 'video/mp4' });
        const url = URL.createObjectURL(blob);
        resolve({ url, blob, size: blob.size, width, height });
      };

      recorder.onerror = (err) => reject(err);
      recorder.start(100);

      let globalFrame = 0;
      const intervalMs = 1000 / targetFps;

      const timer = setInterval(() => {
        if (globalFrame >= totalVideoFrames) {
          clearInterval(timer);
          setTimeout(() => recorder.stop(), 150);
          return;
        }

        const loopFrame = globalFrame % framesPerLoop;
        const curr = loopCanvases[loopFrame];
        pCtx.clearRect(0, 0, width, height);
        pCtx.drawImage(curr, 0, 0);
        globalFrame++;
      }, intervalMs);
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Converts an RGBA pixel buffer to indexed color palette (max 256 colors) for GIF creation.
 */
function rgbaToIndexed(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  transparentBg: boolean
): { palette: number[]; indexedPixels: Uint8Array; transparentIndex?: number } {
  const pixelCount = width * height;
  const indexedPixels = new Uint8Array(pixelCount);
  const colorMap = new Map<number, number>();
  const palette: number[] = [];
  let transparentIndex: number | undefined = undefined;

  if (transparentBg) {
    transparentIndex = 0;
    palette.push(0x000000); // 0 slot is transparent
  }

  for (let i = 0; i < pixelCount; i++) {
    const idx = i * 4;
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];
    const a = rgba[idx + 3];

    // Transparent pixel
    if (transparentBg && a < 128) {
      indexedPixels[i] = transparentIndex!;
      continue;
    }

    // Quantize 24-bit RGB
    const rgb = ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff);
    let colorIdx = colorMap.get(rgb);

    if (colorIdx === undefined) {
      if (palette.length < 256) {
        colorIdx = palette.length;
        palette.push(rgb);
        colorMap.set(rgb, colorIdx);
      } else {
        // Palette full: Find closest matching color in existing palette
        let minDist = Infinity;
        let bestIdx = transparentBg ? 1 : 0;
        for (let p = bestIdx; p < palette.length; p++) {
          const pr = (palette[p] >> 16) & 0xff;
          const pg = (palette[p] >> 8) & 0xff;
          const pb = palette[p] & 0xff;
          const dist = (r - pr) * (r - pr) + (g - pg) * (g - pg) + (b - pb) * (b - pb);
          if (dist < minDist) {
            minDist = dist;
            bestIdx = p;
          }
        }
        colorIdx = bestIdx;
        colorMap.set(rgb, colorIdx);
      }
    }

    indexedPixels[i] = colorIdx;
  }

  // Ensure palette size is a power of 2 between 2 and 256
  let pSize = 2;
  while (pSize < palette.length && pSize < 256) {
    pSize <<= 1;
  }
  while (palette.length < pSize) {
    palette.push(0x000000);
  }

  return { palette, indexedPixels, transparentIndex };
}

/**
 * Universal image export function supporting PNG, JPG, WEBP, and GIF formats.
 */
export async function exportToFormat(
  preset: PicrewMakerPreset,
  state: CharacterState,
  options: ExportImageOptions = {}
): Promise<ExportResult> {
  const {
    format = 'png',
    transparentBg = false,
    exportWidth = 600,
    exportHeight = 600,
    exportScale = 1,
    quality = 0.95,
  } = options;

  const finalWidth = Math.max(1, Math.round(exportWidth * exportScale));
  const finalHeight = Math.max(1, Math.round(exportHeight * exportScale));

  // Clone state to modify background if transparent requested
  const exportState: CharacterState = JSON.parse(JSON.stringify(state));

  // JPG format cannot be transparent, so disable transparentBg
  const effectiveTransparent = format === 'jpg' ? false : transparentBg;

  let svgContent = renderAvatarSvg(preset, exportState, {
    transparentBg: effectiveTransparent,
    canvasWidth: exportWidth,
    canvasHeight: exportHeight,
  });

  // --- Standalone SVG Vector Export ---
  if (format === 'svg') {
    let finalSvg = svgContent;

    // 1. Resolve any external or temporary blob: URLs to inline Base64 data URLs
    const blobMatches = finalSvg.match(/blob:https?:\/\/[^\s"'>]+/g);
    if (blobMatches && blobMatches.length > 0) {
      const uniqueBlobs = Array.from(new Set(blobMatches));
      for (const blobUrl of uniqueBlobs) {
        try {
          const res = await fetch(blobUrl);
          const blob = await res.blob();
          const dataUrl = await new Promise<string>((resReader) => {
            const reader = new FileReader();
            reader.onloadend = () => resReader(reader.result as string);
            reader.readAsDataURL(blob);
          });
          finalSvg = finalSvg.replaceAll(blobUrl, dataUrl);
        } catch (e) {
          console.warn('Could not convert blob URL to data URL in SVG export:', e);
        }
      }
    }

    // 2. Ensure all non-svg raster layers (<image ...>) have both href and xlink:href attributes for universal software support
    finalSvg = finalSvg.replace(/<image([^>]*)\shref=["']([^"']+)["']([^>]*)>/gi, (match, before, hrefVal, after) => {
      if (!match.includes('xlink:href')) {
        return `<image${before} href="${hrefVal}" xlink:href="${hrefVal}"${after}>`;
      }
      return match;
    });

    // 3. Add XML declaration if not present
    if (!finalSvg.startsWith('<?xml')) {
      finalSvg = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n${finalSvg}`;
    }

    // 4. Ensure root <svg> has exact width, height, viewBox, and xmlns namespaces
    finalSvg = finalSvg.replace(/<svg([^>]*)>/i, (match, attrs) => {
      let cleanAttrs = attrs;
      if (!cleanAttrs.includes('xmlns=')) {
        cleanAttrs += ' xmlns="http://www.w3.org/2000/svg"';
      }
      if (!cleanAttrs.includes('xmlns:xlink=')) {
        cleanAttrs += ' xmlns:xlink="http://www.w3.org/1999/xlink"';
      }
      if (!cleanAttrs.includes('version=')) {
        cleanAttrs += ' version="1.1"';
      }
      // Update width and height with final scaled dimensions
      cleanAttrs = cleanAttrs.replace(/\bwidth=["'][^"']*["']/i, `width="${finalWidth}"`);
      cleanAttrs = cleanAttrs.replace(/\bheight=["'][^"']*["']/i, `height="${finalHeight}"`);
      return `<svg${cleanAttrs}>`;
    });

    const svgBlob = new Blob([finalSvg], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);

    return {
      url: svgUrl,
      blob: svgBlob,
      mimeType: 'image/svg+xml',
      extension: 'svg',
      width: finalWidth,
      height: finalHeight,
    };
  }

  const svgBlob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = async () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = finalWidth;
        canvas.height = finalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          URL.revokeObjectURL(svgUrl);
          return reject(new Error('Canvas context null'));
        }

        if (format === 'jpg') {
          // Fill background with background color or white for JPG
          ctx.fillStyle = exportState.backgroundColor || '#FFFFFF';
          ctx.fillRect(0, 0, finalWidth, finalHeight);
        } else {
          ctx.clearRect(0, 0, finalWidth, finalHeight);
        }

        ctx.drawImage(img, 0, 0, finalWidth, finalHeight);
        URL.revokeObjectURL(svgUrl);

        // --- GIF Export ---
        if (format === 'gif') {
          const imgData = ctx.getImageData(0, 0, finalWidth, finalHeight);
          const { palette, indexedPixels, transparentIndex } = rgbaToIndexed(
            imgData.data,
            finalWidth,
            finalHeight,
            effectiveTransparent
          );

          // Buffer size estimation (width * height * 3 + 2048)
          const bufferSize = finalWidth * finalHeight * 3 + 2048;
          const buffer = new Uint8Array(bufferSize);
          const gifWriter = new GifWriter(buffer, finalWidth, finalHeight, {
            palette,
            loop: 0,
          });

          gifWriter.addFrame(0, 0, finalWidth, finalHeight, indexedPixels as unknown as number[], {
            palette,
            transparent: transparentIndex !== undefined ? transparentIndex : undefined,
            delay: 0,
          });

          const endPos = gifWriter.end();
          const gifBytes = buffer.subarray(0, endPos);
          const gifBlob = new Blob([gifBytes], { type: 'image/gif' });
          const gifUrl = URL.createObjectURL(gifBlob);

          resolve({
            url: gifUrl,
            blob: gifBlob,
            mimeType: 'image/gif',
            extension: 'gif',
            width: finalWidth,
            height: finalHeight,
          });
          return;
        }

        // --- MP4 Video Export ---
        if (format === 'mp4') {
          try {
            const mp4Result = await exportCanvasToMp4(canvas, {
              durationSec: 3,
              fps: 30,
            });
            resolve({
              url: mp4Result.url,
              blob: mp4Result.blob,
              mimeType: 'video/mp4',
              extension: 'mp4',
              width: mp4Result.width,
              height: mp4Result.height,
            });
          } catch (mp4Err) {
            reject(mp4Err);
          }
          return;
        }

        // --- PNG, JPG, WEBP Export ---
        let mimeType = 'image/png';
        let extension = 'png';
        if (format === 'jpg') {
          mimeType = 'image/jpeg';
          extension = 'jpg';
        } else if (format === 'webp') {
          mimeType = 'image/webp';
          extension = 'webp';
        }

        canvas.toBlob(
          blob => {
            if (!blob) {
              const dataUrl = canvas.toDataURL(mimeType, quality);
              resolve({
                url: dataUrl,
                blob: new Blob([], { type: mimeType }),
                mimeType,
                extension,
                width: finalWidth,
                height: finalHeight,
              });
              return;
            }
            const blobUrl = URL.createObjectURL(blob);
            resolve({
              url: blobUrl,
              blob,
              mimeType,
              extension,
              width: finalWidth,
              height: finalHeight,
            });
          },
          mimeType,
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(svgUrl);
        reject(err);
      }
    };

    img.onerror = err => {
      URL.revokeObjectURL(svgUrl);
      reject(err);
    };

    img.src = svgUrl;
  });
}

/**
 * Converts Avatar layers and non-SVG elements into a clean, standalone SVG Data URL.
 */
export async function exportToSvg(
  preset: PicrewMakerPreset,
  state: CharacterState,
  options: {
    transparentBg?: boolean;
    exportWidth?: number;
    exportHeight?: number;
    exportScale?: number;
  } = {}
): Promise<string> {
  const result = await exportToFormat(preset, state, {
    format: 'svg',
    ...options,
  });
  return result.url;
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
  const result = await exportToFormat(preset, state, {
    format: 'png',
    ...options,
  });
  return result.url;
}

/**
 * Helper to render a CharacterState frame to an HTMLCanvasElement
 */
async function renderFrameToCanvas(
  preset: PicrewMakerPreset,
  state: CharacterState,
  width: number,
  height: number,
  transparentBg: boolean
): Promise<HTMLCanvasElement> {
  const exportState: CharacterState = JSON.parse(JSON.stringify(state));
  const svgContent = renderAvatarSvg(preset, exportState, {
    transparentBg,
    canvasWidth: width,
    canvasHeight: height,
  });

  const svgBlob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          URL.revokeObjectURL(svgUrl);
          return reject(new Error('Canvas context is null'));
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(svgUrl);
        resolve(canvas);
      } catch (err) {
        URL.revokeObjectURL(svgUrl);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(svgUrl);
      reject(err);
    };
    img.src = svgUrl;
  });
}

function writeUint16LE(arr: Uint8Array, offset: number, val: number) {
  arr[offset] = val & 0xff;
  arr[offset + 1] = (val >> 8) & 0xff;
}

function writeUint24LE(arr: Uint8Array, offset: number, val: number) {
  arr[offset] = val & 0xff;
  arr[offset + 1] = (val >> 8) & 0xff;
  arr[offset + 2] = (val >> 16) & 0xff;
}

function writeUint32LE(arr: Uint8Array, offset: number, val: number) {
  arr[offset] = val & 0xff;
  arr[offset + 1] = (val >> 8) & 0xff;
  arr[offset + 2] = (val >> 16) & 0xff;
  arr[offset + 3] = (val >>> 24) & 0xff;
}

function writeFourCC(arr: Uint8Array, offset: number, fourCC: string) {
  for (let i = 0; i < 4; i++) {
    arr[offset + i] = fourCC.charCodeAt(i);
  }
}

function createWebPChunk(fourCC: string, payload: Uint8Array): Uint8Array {
  const isOdd = payload.length % 2 !== 0;
  const totalLength = 8 + payload.length + (isOdd ? 1 : 0);
  const chunk = new Uint8Array(totalLength);
  writeFourCC(chunk, 0, fourCC);
  writeUint32LE(chunk, 4, payload.length);
  chunk.set(payload, 8);
  if (isOdd) {
    chunk[totalLength - 1] = 0;
  }
  return chunk;
}

function extractWebPFrameSubchunks(frameWebpBytes: Uint8Array): Uint8Array[] {
  if (frameWebpBytes.length < 12) return [];
  const header = String.fromCharCode(...frameWebpBytes.subarray(0, 4));
  const format = String.fromCharCode(...frameWebpBytes.subarray(8, 12));
  if (header !== 'RIFF' || format !== 'WEBP') {
    return [];
  }

  const subchunks: Uint8Array[] = [];
  let offset = 12;
  while (offset + 8 <= frameWebpBytes.length) {
    const chunkFourCC = String.fromCharCode(...frameWebpBytes.subarray(offset, offset + 4));
    const chunkSize =
      frameWebpBytes[offset + 4] |
      (frameWebpBytes[offset + 5] << 8) |
      (frameWebpBytes[offset + 6] << 16) |
      ((frameWebpBytes[offset + 7] << 24) >>> 0);

    const chunkTotalSize = 8 + chunkSize + (chunkSize % 2 !== 0 ? 1 : 0);
    if (offset + chunkTotalSize > frameWebpBytes.length) {
      if (chunkFourCC === 'VP8 ' || chunkFourCC === 'VP8L' || chunkFourCC === 'ALPH') {
        subchunks.push(frameWebpBytes.subarray(offset));
      }
      break;
    }

    if (chunkFourCC === 'VP8 ' || chunkFourCC === 'VP8L' || chunkFourCC === 'ALPH') {
      subchunks.push(frameWebpBytes.subarray(offset, offset + chunkTotalSize));
    }

    offset += chunkTotalSize;
  }

  return subchunks;
}

/**
 * Exports an animation sequence to an Animated WebP file (.webp) with full 32-bit color and alpha transparency.
 */
export async function exportAnimationToWebp(
  preset: PicrewMakerPreset,
  keyframes: AnimationKeyframe[],
  options: {
    width?: number;
    height?: number;
    quality?: number;
    transparentBg?: boolean;
    loop?: boolean;
  } = {}
): Promise<{ url: string; blob: Blob; size: number }> {
  if (!keyframes || keyframes.length === 0) {
    throw new Error('No keyframes provided for WebP export.');
  }

  const width = options.width || 400;
  const height = options.height || 400;
  const quality = options.quality ?? 0.95;
  const transparentBg = !!options.transparentBg;

  const frameDataList: { subchunks: Uint8Array[]; durationMs: number }[] = [];
  let hasAlpha = transparentBg;

  for (const kf of keyframes) {
    const cvs = await renderFrameToCanvas(preset, kf.state, width, height, transparentBg);
    const webpBlob = await new Promise<Blob>((resolve, reject) => {
      cvs.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to encode frame into WebP format.'));
        },
        'image/webp',
        quality
      );
    });

    const webpBuffer = new Uint8Array(await webpBlob.arrayBuffer());
    const subchunks = extractWebPFrameSubchunks(webpBuffer);
    if (subchunks.length === 0) {
      throw new Error('Unable to extract WebP frame payload from canvas.');
    }

    for (const sc of subchunks) {
      const fourcc = String.fromCharCode(...sc.subarray(0, 4));
      if (fourcc === 'ALPH' || fourcc === 'VP8L') {
        hasAlpha = true;
      }
    }

    frameDataList.push({
      subchunks,
      durationMs: Math.max(10, Math.round(kf.durationMs || 100)),
    });
  }

  // VP8X Chunk (10 bytes payload)
  const vp8xPayload = new Uint8Array(10);
  vp8xPayload[0] = (hasAlpha || transparentBg ? 0x10 : 0x00) | 0x02; // bit 1: ANIM, bit 4: Alpha
  const wMinus1 = width - 1;
  const hMinus1 = height - 1;
  writeUint24LE(vp8xPayload, 4, wMinus1);
  writeUint24LE(vp8xPayload, 7, hMinus1);
  const vp8xChunk = createWebPChunk('VP8X', vp8xPayload);

  // ANIM Chunk (6 bytes payload)
  const animPayload = new Uint8Array(6);
  // BGRA = 0, 0, 0, 0 (transparent)
  // Loop count: uint16 LE -> 0 for infinite loop
  const animChunk = createWebPChunk('ANIM', animPayload);

  // ANMF Chunks for each frame
  const anmfChunks: Uint8Array[] = [];
  for (const frame of frameDataList) {
    let subchunksLength = 0;
    for (const sc of frame.subchunks) {
      subchunksLength += sc.length;
    }

    const anmfPayload = new Uint8Array(16 + subchunksLength);
    // Frame X = 0 (uint24 LE)
    writeUint24LE(anmfPayload, 0, 0);
    // Frame Y = 0 (uint24 LE)
    writeUint24LE(anmfPayload, 3, 0);
    // Frame Width - 1 (uint24 LE)
    writeUint24LE(anmfPayload, 6, wMinus1);
    // Frame Height - 1 (uint24 LE)
    writeUint24LE(anmfPayload, 9, hMinus1);
    // Frame Duration (uint24 LE)
    writeUint24LE(anmfPayload, 12, frame.durationMs);
    // Frame Flags: bit 0 = 1 (dispose to background), bit 1 = 1 (do not blend)
    anmfPayload[15] = (transparentBg ? 0x01 : 0x00) | 0x02;

    let offset = 16;
    for (const sc of frame.subchunks) {
      anmfPayload.set(sc, offset);
      offset += sc.length;
    }

    anmfChunks.push(createWebPChunk('ANMF', anmfPayload));
  }

  // Assemble RIFF file
  let totalChunksSize = vp8xChunk.length + animChunk.length;
  for (const chunk of anmfChunks) {
    totalChunksSize += chunk.length;
  }

  const riffHeader = new Uint8Array(12);
  writeFourCC(riffHeader, 0, 'RIFF');
  writeUint32LE(riffHeader, 4, 4 + totalChunksSize);
  writeFourCC(riffHeader, 8, 'WEBP');

  const fullFile = new Uint8Array(12 + totalChunksSize);
  fullFile.set(riffHeader, 0);
  let pos = 12;
  fullFile.set(vp8xChunk, pos);
  pos += vp8xChunk.length;
  fullFile.set(animChunk, pos);
  pos += animChunk.length;
  for (const chunk of anmfChunks) {
    fullFile.set(chunk, pos);
    pos += chunk.length;
  }

  const webpBlob = new Blob([fullFile], { type: 'image/webp' });
  const webpUrl = URL.createObjectURL(webpBlob);

  return { url: webpUrl, blob: webpBlob, size: webpBlob.size };
}

/**
 * Exports an animation sequence to an animated GIF using GifWriter.
 */
export async function exportAnimationToGif(
  preset: PicrewMakerPreset,
  keyframes: AnimationKeyframe[],
  options: {
    width?: number;
    height?: number;
    transparentBg?: boolean;
    loop?: boolean;
  } = {}
): Promise<{ url: string; blob: Blob; size: number }> {
  if (!keyframes || keyframes.length === 0) {
    throw new Error('No keyframes provided for GIF export.');
  }

  const width = options.width || 400;
  const height = options.height || 400;
  const transparentBg = !!options.transparentBg;
  const loop = options.loop !== false ? 0 : 1; // 0 = infinite loop in GIF

  // Render all frames sequentially
  const renderedCanvases: HTMLCanvasElement[] = [];
  for (const kf of keyframes) {
    const cvs = await renderFrameToCanvas(preset, kf.state, width, height, transparentBg);
    renderedCanvases.push(cvs);
  }

  // Buffer sizing
  const bufferSize = width * height * 4 * renderedCanvases.length + 65536;
  const buffer = new Uint8Array(bufferSize);

  const gifWriter = new GifWriter(buffer, width, height, {
    loop,
  });

  for (let i = 0; i < renderedCanvases.length; i++) {
    const cvs = renderedCanvases[i];
    const kf = keyframes[i];
    const ctx = cvs.getContext('2d', { willReadFrequently: true })!;
    const imgData = ctx.getImageData(0, 0, width, height);
    const { palette, indexedPixels, transparentIndex } = rgbaToIndexed(imgData.data, width, height, transparentBg);

    // GIF delay in 100ths of a second (10ms = 1 delay unit, min 2 = 20ms)
    const delayInCentiseconds = Math.max(2, Math.round((kf.durationMs || 100) / 10));

    gifWriter.addFrame(0, 0, width, height, indexedPixels as unknown as number[], {
      palette,
      delay: delayInCentiseconds,
      transparent: transparentIndex !== undefined ? transparentIndex : undefined,
    });
  }

  const endPos = gifWriter.end();
  const gifBytes = buffer.subarray(0, endPos);
  const gifBlob = new Blob([gifBytes], { type: 'image/gif' });
  const gifUrl = URL.createObjectURL(gifBlob);

  return { url: gifUrl, blob: gifBlob, size: gifBlob.size };
}

/**
 * Exports an animation sequence as a Sprite Sheet (PNG) with layout metadata.
 */
export async function exportAnimationToSpriteSheet(
  preset: PicrewMakerPreset,
  keyframes: AnimationKeyframe[],
  options: {
    frameWidth?: number;
    frameHeight?: number;
    columns?: number; // 0 or undefined for single horizontal strip
    transparentBg?: boolean;
  } = {}
): Promise<{ url: string; blob: Blob; metadata: object }> {
  if (!keyframes || keyframes.length === 0) {
    throw new Error('No keyframes provided for sprite sheet.');
  }

  const frameW = options.frameWidth || 256;
  const frameH = options.frameHeight || 256;
  const transparentBg = !!options.transparentBg;
  const totalFrames = keyframes.length;

  const cols = options.columns && options.columns > 0 ? Math.min(options.columns, totalFrames) : totalFrames;
  const rows = Math.ceil(totalFrames / cols);

  const sheetWidth = cols * frameW;
  const sheetHeight = rows * frameH;

  const sheetCanvas = document.createElement('canvas');
  sheetCanvas.width = sheetWidth;
  sheetCanvas.height = sheetHeight;
  const ctx = sheetCanvas.getContext('2d')!;

  if (!transparentBg) {
    ctx.fillStyle = keyframes[0]?.state?.backgroundColor || '#FFFFFF';
    ctx.fillRect(0, 0, sheetWidth, sheetHeight);
  } else {
    ctx.clearRect(0, 0, sheetWidth, sheetHeight);
  }

  const frameFramesData: any[] = [];

  for (let i = 0; i < totalFrames; i++) {
    const kf = keyframes[i];
    const frameCanvas = await renderFrameToCanvas(preset, kf.state, frameW, frameH, transparentBg);
    const col = i % cols;
    const row = Math.floor(i / cols);
    const posX = col * frameW;
    const posY = row * frameH;

    ctx.drawImage(frameCanvas, posX, posY, frameW, frameH);

    frameFramesData.push({
      frameIndex: i,
      name: kf.name || `frame_${i + 1}`,
      x: posX,
      y: posY,
      width: frameW,
      height: frameH,
      durationMs: kf.durationMs,
    });
  }

  return new Promise((resolve, reject) => {
    sheetCanvas.toBlob((blob) => {
      if (!blob) {
        return reject(new Error('Failed to generate sprite sheet blob'));
      }
      const url = URL.createObjectURL(blob);
      resolve({
        url,
        blob,
        metadata: {
          totalFrames,
          sheetWidth,
          sheetHeight,
          frameWidth: frameW,
          frameHeight: frameH,
          columns: cols,
          rows,
          frames: frameFramesData,
        },
      });
    }, 'image/png');
  });
}

/**
 * Packages all animation frames as PNGs in a ZIP file.
 */
export async function exportAnimationFramesZip(
  preset: PicrewMakerPreset,
  keyframes: AnimationKeyframe[],
  projectTitle: string = 'avatar_animation',
  options: {
    frameWidth?: number;
    frameHeight?: number;
    transparentBg?: boolean;
  } = {}
): Promise<void> {
  const width = options.frameWidth || 600;
  const height = options.frameHeight || 600;
  const transparentBg = !!options.transparentBg;

  const zip = new JSZip();
  const folder = zip.folder(projectTitle) || zip;

  for (let i = 0; i < keyframes.length; i++) {
    const kf = keyframes[i];
    const frameCanvas = await renderFrameToCanvas(preset, kf.state, width, height, transparentBg);
    const dataUrl = frameCanvas.toDataURL('image/png');
    const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
    const numPad = String(i + 1).padStart(3, '0');
    folder.file(`frame_${numPad}.png`, base64Data, { base64: true });
  }

  // Add manifest / timeline json
  folder.file(
    'animation_manifest.json',
    JSON.stringify(
      {
        title: projectTitle,
        totalFrames: keyframes.length,
        exportedAt: new Date().toISOString(),
        keyframes: keyframes.map((k, i) => ({
          frame: i + 1,
          name: k.name,
          durationMs: k.durationMs,
        })),
      },
      null,
      2
    )
  );

  const content = await zip.generateAsync({ type: 'blob' });
  const downloadUrl = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = `${projectTitle}_frames.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(downloadUrl);
}
