# LiveArt — Browser-Based Image Editor

[![Vercel](https://img.shields.io/badge/🌐%20Live%20Demo-Vercel-000?style=for-the-badge&logo=vercel&logoColor=white)](https://tt-live-art.vercel.app/)

> A professional, non-destructive browser-based image editor built for the printing industry. Adjust, crop, filter and export images at full resolution — without ever touching the original source.

![LiveArt Editor](https://img.shields.io/badge/Vue-3.x-42b883?logo=vue.js) ![Vuetify](https://img.shields.io/badge/Vuetify-4.x-1867c0?logo=vuetify) ![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6?logo=typescript) ![Pinia](https://img.shields.io/badge/Pinia-3.x-ffd859?logo=pinia) ![License: MIT](https://img.shields.io/badge/License-MIT-green)

---

## 🚀 Quick Start

```bash
npm i && npm run dev
```

Then open [http://localhost:5173](http://localhost:3000) in your browser.

---

## ✨ Features

| Feature | Description |
|---|---|
| 📁 **Image Upload** | Drag & drop or click-to-browse. Supports JPEG, PNG, WebP |
| ✂️ **Non-Destructive Crop** | Powered by [Cropper.js](https://github.com/fengyuanchen/cropperjs) — crop coordinates stored in state, never applied to source |
| 🎚️ **Live Adjustments** | Real-time brightness, contrast, and saturation sliders with instant CSS-filter preview |
| 🎨 **Filter Presets** | 7 one-click presets: Grayscale, Sepia, Invert, Blur, Warm Light, Cool Breeze, Vintage Film |
| 🔄 **Flip & Rotate** | Horizontal/vertical flip and ±90° rotation |
| 📐 **Aspect Ratio Presets** | Free, 1:1, 16:9, 4:3, 3:2, 2:3 |
| 👁️ **Compare with Original** | Hold the "View Original" button to instantly compare the unedited source |
| 💾 **Full-Resolution Export** | Exports the final image at the original source resolution by replaying the operation pipeline on a hidden canvas |
| 📄 **Operations JSON Export** | Alongside the image, exports a machine-readable JSON file describing all applied operations |
| 🔁 **JSON Replay / Import** | Drop the original image + operations JSON together to fully restore the edit state |
| 🌙 **Dark / Light Theme** | Fully themed with a premium dark default |

---

## 🏗️ Tech Stack

- **Vue 3** — Composition API with `<script setup lang="ts">`
- **Vuetify 4** — Material Design component framework
- **Pinia** — Centralized state management (options-API store)
- **TypeScript** — Full static typing across the project
- **Vite 8** — Next-generation frontend tooling
- **Cropper.js v1** — Battle-tested crop library

---

## 🔑 Key Design Decisions & Trade-offs

### 1. Non-Destructive Operations Model

All edits are stored as **data, not pixels**. The `EditorStore` holds:

- `cropData` — x, y, width, height, rotate, scaleX, scaleY
- `adjustments` — brightness, contrast, saturation (as CSS % values)
- `filterPreset` — named preset string

The live preview uses **CSS filters** applied directly to the Cropper.js canvas images for zero-cost, frame-accurate previewing.

On **export**, the full pipeline is replayed on a hidden `<canvas>` element at the **original image's native resolution**:

1. `cropper.getCroppedCanvas()` — applies the crop at source resolution
2. `applyFiltersToCanvas()` — applies `ctx.filter` with all adjustments + preset
3. `canvas.toBlob()` → downloaded as the final output image

This guarantees print-quality output with no double-compression or viewport scaling artifacts.

### 2. Operations JSON Schema

The exported `operations-<filename>.json` follows this format:

```json
{
  "editor": "LiveArt Image Editor",
  "version": "1.0",
  "filename": "photo.jpg",
  "fileSize": 2048000,
  "timestamp": "2026-07-04T10:00:00.000Z",
  "operations": [
    {
      "type": "crop",
      "params": {
        "x": 120, "y": 80,
        "width": 800, "height": 600,
        "rotate": 0, "scaleX": 1, "scaleY": 1
      }
    },
    {
      "type": "adjust",
      "params": { "brightness": 110, "contrast": 95, "saturation": 120 }
    },
    {
      "type": "filter",
      "params": { "preset": "sepia" }
    }
  ]
}
```

**Replay is exact**: any operation type is resolved independently, so adding new ops in future versions is backward-compatible.

### 3. Trade-offs

| Decision | Trade-off |
|---|---|
| CSS filters for preview | Fast and zero-latency, but rendering may differ slightly across browsers; export uses Canvas2D for consistency |
| Cropper.js v1 (not v2) | v1 is stable and battle-tested; v2 is still in alpha with an incompatible API |
| `ctx.filter` for export | The Canvas2D `filter` property isn't supported in very old browsers, but is widely supported in all modern environments used for printing workflows |
| Operations stored in Pinia | Simple, reactive, and easy to serialize — no need for a complex event-sourcing pattern at this scale |

---

## 📁 Project Structure

```
src/
├── App.vue                   # Root layout, theme control, export pipeline
├── main.ts                   # App bootstrap
├── stores/
│   └── editor.ts             # Pinia store — all editing state & operations
├── components/
│   ├── ImageUploader.vue     # Drag-and-drop upload screen
│   ├── ImageEditor.vue       # Cropper.js workspace + compare toggle
│   └── ControlPanel.vue      # Sliders, filters, crop controls, export
├── utils/
│   └── imageProcessor.ts     # Filter CSS builder, canvas pipeline, blob download
└── plugins/
    └── vuetify.ts            # Custom dark/light themes
```

---

## ⭐ Bonus Features Implemented

- ✅ **Filter presets** — 7 presets including Grayscale, Sepia, Vintage Film, Warm Light, Cool Breeze, and Invert
- ✅ **Operations JSON export** — Machine-readable, replay-capable operations manifest exported alongside the image
- ✅ **JSON Import / Replay** — Drag original image + JSON into the editor to restore the exact edit state
- ✅ **Full-resolution export** — Operations replayed on original-resolution canvas for print-quality output

---

## 🛠️ Development

```bash
# Install dependencies
npm install

# Run dev server with HMR
npm run dev

# Type-check
npm run type-check

# Production build
npm run build

# Preview production build
npm run preview
```

---

## 📜 License

MIT
