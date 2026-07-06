import type { Adjustments, FilterPreset } from '../stores/editor'

/**
 * Maps a filter preset name to its CSS filter equivalent
 */
export function getPresetFilterCss(preset: FilterPreset): string {
  switch (preset) {
    case 'grayscale':
      return 'grayscale(100%)'
    case 'sepia':
      return 'sepia(100%)'
    case 'invert':
      return 'invert(100%)'
    case 'blur':
      return 'blur(5px)'
    case 'warm':
      return 'sepia(30%) saturate(140%) hue-rotate(-10deg)'
    case 'cool':
      return 'saturate(120%) hue-rotate(10deg) brightness(102%)'
    case 'vintage':
      return 'sepia(50%) contrast(85%) brightness(105%) saturate(120%)'
    case 'none':
    default:
      return ''
  }
}

/**
 * Builds the complete CSS filter string from adjustments and preset
 */
export function buildFilterString(adjustments: Adjustments, preset: FilterPreset): string {
  const parts = [
    `brightness(${adjustments.brightness}%)`,
    `contrast(${adjustments.contrast}%)`,
    `saturate(${adjustments.saturation}%)`,
  ]
  const presetCss = getPresetFilterCss(preset)
  if (presetCss) {
    parts.push(presetCss)
  }
  return parts.join(' ')
}

/**
 * Applies adjustments and filter presets to a source canvas and returns a new canvas.
 */
export function applyFiltersToCanvas(
  sourceCanvas: HTMLCanvasElement,
  adjustments: Adjustments,
  preset: FilterPreset
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = sourceCanvas.width
  canvas.height = sourceCanvas.height

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Could not get 2D context for canvas')
  }

  // Set filter before drawing
  ctx.filter = buildFilterString(adjustments, preset)

  // Draw the image
  ctx.drawImage(sourceCanvas, 0, 0)

  return canvas
}

/**
 * Triggers a browser download of a blob.
 * URL revocation is delayed to guarantee the browser starts the download first.
 */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  // Delay revocation so browser has time to register the download
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/**
 * Triggers a browser download of a text string (e.g. JSON)
 */
export function downloadText(text: string, fileName: string) {
  const blob = new Blob([text], { type: 'application/json' })
  downloadBlob(blob, fileName)
}

/**
 * Promise-based wrapper around HTMLCanvasElement.toBlob
 */
export function canvasToBlob(canvas: HTMLCanvasElement, mimeType = 'image/png', quality = 0.95): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('canvas.toBlob returned null — canvas may be empty or tainted'))
      },
      mimeType,
      quality,
    )
  })
}
