<template>
  <v-app :theme="currentTheme">
    <!-- Top App Bar -->
    <v-app-bar flat border class="px-4 app-bar">
      <template #prepend>
        <v-icon color="primary" size="large" class="logo-icon">mdi-palette-advanced</v-icon>
      </template>

      <v-app-bar-title class="font-weight-black app-title">
        Live<span class="text-primary">Art</span>
        <v-chip size="x-small" color="primary" variant="flat" class="ml-2 font-weight-bold">
          v1.0 - Print Prep
        </v-chip>
      </v-app-bar-title>

      <v-spacer></v-spacer>

      <!-- Theme Toggle -->
      <v-btn
        icon
        variant="text"
        :color="currentTheme === 'dark' ? 'warning' : 'primary'"
        class="mr-2"
        @click="toggleTheme"
      >
        <v-icon>{{ currentTheme === 'dark' ? 'mdi-weather-sunny' : 'mdi-brightness-2' }}</v-icon>
      </v-btn>

      <!-- GitHub Link or Help Icon -->
      <v-btn
        icon="mdi-help-circle-outline"
        variant="text"
        color="medium-emphasis"
        class="mr-2"
        @click="showHelpDialog = true"
      ></v-btn>
    </v-app-bar>

    <!-- Main Workspace -->
    <v-main class="app-background">
      <transition name="fade" mode="out-in">
        <!-- Uploader Screen -->
        <div v-if="!store.hasImage" key="uploader" class="fill-height">
          <ImageUploader />
        </div>

        <!-- Editor Screen -->
        <div v-else key="editor" class="fill-height pa-4 pa-md-6">
          <v-row class="fill-height align-stretch g-4">
            <!-- Left Pane: Interactive Image Workspace -->
            <v-col cols="12" md="8" class="d-flex flex-column">
              <ImageEditor
                ref="editorRef"
                @rotate="onRotate"
                @flip="onFlip"
                @aspectRatio="onAspectRatio"
              />
            </v-col>

            <!-- Right Pane: Control Panel Sidebar -->
            <v-col cols="12" md="4" class="d-flex flex-column">
              <ControlPanel
                @rotate="onRotate"
                @flip="onFlip"
                @aspectRatio="onAspectRatio"
                @export="onExport"
              />
            </v-col>
          </v-row>
        </div>
      </transition>
    </v-main>

    <!-- Exporting Loading Overlay -->
    <v-overlay
      v-model="isExporting"
      class="align-center justify-center"
      persistent
      scrim="#000000"
      opacity="0.7"
    >
      <div class="text-center text-white pa-6 rounded-lg glass-card">
        <v-progress-circular
          color="primary"
          indeterminate
          size="64"
          width="6"
          class="mb-4"
        ></v-progress-circular>
        <div class="text-h6 font-weight-bold mb-1">Processing Print Output</div>
        <div class="text-caption text-medium-emphasis">
          Replaying non-destructive operations on original high-res source...
        </div>
      </div>
    </v-overlay>

    <!-- Help / Technical Info Dialog -->
    <v-dialog v-model="showHelpDialog" max-width="500">
      <v-card class="pa-4" rounded="lg">
        <v-card-title class="text-h5 font-weight-bold text-primary">
          About LiveArt Editor
        </v-card-title>
        <v-card-text class="pt-2 text-body-1">
          <p class="mb-4">
            LiveArt is a professional, non-destructive browser-based image editor built specifically for prepping images in the printing industry.
          </p>
          <div class="font-weight-bold mb-2">Key Decisions & Mechanics:</div>
          <ul class="pl-4 mb-4">
            <li class="mb-1">
              <strong>Non-Destructive Design</strong>: All sliders and crop dimensions represent coordinates and filters in a processing pipeline. The source image is never modified.
            </li>
            <li class="mb-1">
              <strong>Full Resolution Export</strong>: To avoid the quality loss typical of screenshot-based preview exports, operations are programmatically re-rendered at the original image's resolution on download.
            </li>
            <li class="mb-1">
              <strong>JSON Operations Replay</strong>: Exporting yields the final image file and a metadata JSON containing the operation list. Dropping the original image and JSON back into the editor fully recreates the state.
            </li>
          </ul>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn
            color="primary"
            variant="flat"
            class="px-6"
            @click="showHelpDialog = false"
          >
            Got it
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Export Error Snackbar -->
    <v-snackbar
      v-model="showExportError"
      color="error"
      timeout="6000"
      location="top"
    >
      <v-icon start>mdi-alert-circle</v-icon>
      {{ exportError }}
      <template #actions>
        <v-btn variant="text" @click="showExportError = false">Close</v-btn>
      </template>
    </v-snackbar>
  </v-app>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useTheme } from 'vuetify'
import { useEditorStore } from './stores/editor'
import ImageUploader from './components/ImageUploader.vue'
import ImageEditor from './components/ImageEditor.vue'
import ControlPanel from './components/ControlPanel.vue'
import { applyFiltersToCanvas, canvasToBlob, downloadBlob } from './utils/imageProcessor'
import JSZip from 'jszip'

const store = useEditorStore()
const theme = useTheme()
const editorRef = ref<any>(null)
const isExporting = ref(false)
const showHelpDialog = ref(false)
const exportError = ref('')
const showExportError = ref(false)

const currentTheme = ref('dark')

const toggleTheme = () => {
  currentTheme.value = currentTheme.value === 'dark' ? 'light' : 'dark'
  theme.global.name.value = currentTheme.value
}

// Coordinate events from ControlPanel to ImageEditor
const onRotate = (degree: number) => {
  if (editorRef.value) {
    editorRef.value.rotate(degree)
  }
}

const onFlip = (direction: 'h' | 'v') => {
  if (editorRef.value) {
    editorRef.value.flip(direction)
  }
}

const onAspectRatio = (ratio: number) => {
  if (editorRef.value) {
    editorRef.value.setAspectRatio(ratio)
  }
}

// Execute High-Res Export Pipeline — packages image + operations JSON into a single ZIP
const onExport = async () => {
  if (!editorRef.value || !store.originalImageUrl) return

  isExporting.value = true

  try {
    // Step 1: Get cropped canvas from Cropper.js at full source resolution
    const croppedCanvas = editorRef.value.getCroppedCanvas() as HTMLCanvasElement | null
    if (!croppedCanvas) throw new Error('Could not get cropped canvas. Please make sure an image is loaded.')

    // Step 2: Apply CSS adjustments + filter preset via Canvas2D ctx.filter
    const finalCanvas = applyFiltersToCanvas(croppedCanvas, store.adjustments, store.filterPreset)

    // Step 3: Convert canvas to Blob — preserve original format (JPEG/PNG/WebP)
    // Canvas cannot produce JPEG with transparency, fallback to PNG for safety
    const mimeType = store.fileType === 'image/jpeg' ? 'image/jpeg' : 'image/png'
    const imageBlob = await canvasToBlob(finalCanvas, mimeType, 0.95)

    // Step 4: Build file names based on original file name
    const lastDot = store.fileName.lastIndexOf('.')
    const baseName = lastDot > 0 ? store.fileName.substring(0, lastDot) : store.fileName
    const ext = mimeType === 'image/jpeg' ? 'jpg' : 'png'
    const exportImageName = `edited-${baseName}.${ext}`
    const exportJsonName = `operations-${baseName}.json`
    const exportZipName = `liveart-export-${baseName}.zip`

    // Step 5: Bundle both files into a single ZIP archive
    // This avoids browser popup-blocker issues with multiple programmatic downloads
    const zip = new JSZip()
    zip.file(exportImageName, imageBlob)
    zip.file(exportJsonName, store.operationsJson)

    const zipBlob = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    })

    // Step 6: Single download trigger — no popup blocking risk
    downloadBlob(zipBlob, exportZipName)

  } catch (e: any) {
    console.error('Export failed:', e)
    exportError.value = e?.message ?? 'Export failed. Please try again.'
    showExportError.value = true
  } finally {
    isExporting.value = false
  }
}
</script>

<style>
/* Global App Background Styling */
.app-background {
  transition: background-color 0.3s ease;
}

.v-theme--dark .app-background {
  background-color: #0d0e12 !important;
  background-image: radial-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 0);
  background-size: 24px 24px;
}

.v-theme--light .app-background {
  background-color: #f3f4f6 !important;
  background-image: radial-gradient(rgba(0, 0, 0, 0.03) 1px, transparent 0);
  background-size: 24px 24px;
}

/* Glassmorphism card for export overlay */
.glass-card {
  background: rgba(21, 23, 30, 0.8) !important;
  backdrop-filter: blur(15px);
  border: 1px solid rgba(255, 255, 255, 0.05);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
}

/* Page transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Custom scrollbars for a premium feel */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(139, 92, 246, 0.3);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(139, 92, 246, 0.5);
}

.app-bar {
  background: rgba(var(--v-theme-surface), 0.7) !important;
  backdrop-filter: blur(12px);
}

.logo-icon {
  animation: logo-spin 6s linear infinite;
}

@keyframes logo-spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.gap-2 {
  gap: 8px;
}

.gap-4 {
  gap: 16px;
}
</style>
