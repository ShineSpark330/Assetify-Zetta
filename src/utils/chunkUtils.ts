import JSZip from 'jszip';

/**
 * Default maximum chunk size in bytes (700 KB = 716,800 bytes)
 */
export const DEFAULT_CHUNK_SIZE_BYTES = 700 * 1024; // 716,800 bytes

/**
 * Calculates accurate UTF-8 byte size of a string.
 */
export function calculateByteSize(str: string): number {
  if (!str) return 0;
  return new Blob([str]).size;
}

/**
 * Formats a byte number to human-readable string (e.g. "698.4 KB", "1.2 MB").
 */
export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface ChunkSplitResult {
  parts: string[];
  totalBytes: number;
  partCount: number;
  maxBytes: number;
  partSizes: number[];
}

/**
 * Splits any string into parts with a strict maximum byte limit (e.g. 700 KB).
 */
export function splitIntoParts(
  content: string,
  maxBytes: number = DEFAULT_CHUNK_SIZE_BYTES
): ChunkSplitResult {
  if (!content) {
    return {
      parts: [''],
      totalBytes: 0,
      partCount: 1,
      maxBytes,
      partSizes: [0],
    };
  }

  const totalBytes = calculateByteSize(content);

  // If content is already under max limit, return single part
  if (totalBytes <= maxBytes) {
    return {
      parts: [content],
      totalBytes,
      partCount: 1,
      maxBytes,
      partSizes: [totalBytes],
    };
  }

  const parts: string[] = [];
  const partSizes: number[] = [];

  // Split string into chunks respecting maxBytes
  let currentStart = 0;
  const totalLength = content.length;

  while (currentStart < totalLength) {
    // Binary search or slice estimation for exact byte boundary
    let guessLength = Math.min(
      maxBytes,
      totalLength - currentStart
    );

    // Refine to ensure it does not exceed maxBytes
    let chunk = content.slice(currentStart, currentStart + guessLength);
    let chunkSize = calculateByteSize(chunk);

    while (chunkSize > maxBytes && guessLength > 1) {
      // Scale down proportionally
      const ratio = maxBytes / chunkSize;
      guessLength = Math.max(1, Math.floor(guessLength * ratio) - 5);
      chunk = content.slice(currentStart, currentStart + guessLength);
      chunkSize = calculateByteSize(chunk);
    }

    // Expand if safe to fit more without exceeding maxBytes
    while (
      currentStart + guessLength < totalLength &&
      chunkSize < maxBytes
    ) {
      const nextCharLength = 100;
      const testChunk = content.slice(
        currentStart,
        Math.min(totalLength, currentStart + guessLength + nextCharLength)
      );
      const testSize = calculateByteSize(testChunk);
      if (testSize <= maxBytes) {
        guessLength += nextCharLength;
        chunk = testChunk;
        chunkSize = testSize;
      } else {
        break;
      }
    }

    parts.push(chunk);
    partSizes.push(chunkSize);
    currentStart += chunk.length;
  }

  return {
    parts,
    totalBytes,
    partCount: parts.length,
    maxBytes,
    partSizes,
  };
}

/**
 * Recombines an array of part strings into a single joined string.
 * Automatically strips accidental wrapper headers if present.
 */
export function recombineParts(parts: string[]): string {
  if (!parts || parts.length === 0) return '';
  return parts.map(p => cleanPartHeader(p)).join('');
}

/**
 * Strips headers like "/* [PART 1/3] ... * /" if present
 */
export function cleanPartHeader(partStr: string): string {
  if (!partStr) return '';
  return partStr
    .replace(/^\/\*\s*\[PART\s+\d+\/\d+\][\s\S]*?\*\/\s*/i, '')
    .replace(/^<!--\s*\[PART\s+\d+\/\d+\][\s\S]*?-->\s*/i, '');
}

/**
 * Triggers a browser text file download.
 */
export function downloadTextAsFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Packages all parts into a .zip file and triggers download.
 */
export async function downloadAllPartsAsZip(
  parts: string[],
  baseFilename: string,
  extraMetadata?: Record<string, any>
): Promise<void> {
  const zip = new JSZip();
  const cleanBase = (baseFilename || 'asset_code').replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const folder = zip.folder(cleanBase) || zip;

  parts.forEach((part, index) => {
    const partNum = String(index + 1).padStart(2, '0');
    const totalNum = String(parts.length).padStart(2, '0');
    folder.file(`${cleanBase}_part_${partNum}_of_${totalNum}.txt`, part);
  });

  // Add a manifest and reassembly instruction file
  const manifest = {
    baseFilename,
    totalParts: parts.length,
    maxPartSizeBytes: DEFAULT_CHUNK_SIZE_BYTES,
    totalBytes: parts.reduce((acc, p) => acc + calculateByteSize(p), 0),
    createdAt: new Date().toISOString(),
    instructions: 'Combine the text files in numerical order (part 01 + part 02 + ...) to restore full code.',
    ...extraMetadata,
  };

  folder.file('manifest.json', JSON.stringify(manifest, null, 2));

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${cleanBase}_split_parts_${parts.length}_parts.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
