<template>
  <v-card class="editor-workspace pa-4 d-flex flex-column align-center justify-center fill-height" elevation="2">
    <!-- Toolbar for Workspace -->
    <div class="workspace-toolbar w-100 d-flex justify-space-between align-center mb-4">
      <div class="text-subtitle-1 font-weight-medium text-truncate" style="max-width: 60%;">
        <v-icon start color="primary">mdi-image</v-icon>
        {{ store.fileName }}
        <span class="text-caption text-medium-emphasis ml-2">
          ({{ formatBytes(store.fileSize) }})
        </span>
      </div>

      <!-- Compare original trigger -->
      <v-btn
        color="secondary"
        variant="tonal"
        size="small"
        prepend-icon="mdi-eye-outline"
        class="compare-btn"
        @mousedown="startCompare"
        @mouseup="stopCompare"
        @mouseleave="stopCompare"
        @touchstart.prevent="startCompare"
        @touchend="stopCompare"
      >
        Hold to View Original
      </v-btn>
    </div>

    <!-- Image Editor Workspace Container -->
    <div class="image-container-wrapper w-100 d-flex align-center justify-center flex-grow-1">
      <!-- Original Image View (Compare Mode) -->
      <div v-show="isComparing" class="original-preview-wrapper">
        <img
          :src="store.originalImageUrl || ''"
          alt="Original"
          class="original-preview-image"
        />
        <div class="compare-badge text-caption px-3 py-1">
          ORIGINAL (Unedited)
        </div>
      </div>

      <!-- Cropper Image View (Edit Mode) -->
      <div v-show="!isComparing" class="cropper-wrapper">
        <img
          ref="imageElement"
          :src="store.originalImageUrl || ''"
          alt="Image to edit"
          class="cropper-source-image"
        />
      </div>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed, nextTick } from 'vue'
import Cropper from 'cropperjs'
import 'cropperjs/dist/cropper.css'
import { useEditorStore } from '../stores/editor'
import { buildFilterString } from '../utils/imageProcessor'

const store = useEditorStore()

const imageElement = ref<HTMLImageElement | null>(null)
let cropper: Cropper | null = null
const isComparing = ref(false)
let isSyncing = false // Guard against feedback loops

// Format bytes to readable size
const formatBytes = (bytes: number, decimals = 2): string => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
}

const startCompare = () => { isComparing.value = true }
const stopCompare = () => { isComparing.value = false }

// Compute full CSS filter string
const filterStyle = computed(() =>
  buildFilterString(store.adjustments, store.filterPreset)
)

// Apply CSS filter to all images inside the cropper container
const applyFiltersToCropper = () => {
  nextTick(() => {
    const container = document.querySelector('.cropper-container')
    if (container) {
      const images = container.querySelectorAll('img')
      images.forEach((img) => {
        ;(img as HTMLElement).style.filter = filterStyle.value
      })
    }
  })
}

// Watch adjustments/filter changes and update preview in real-time
watch(filterStyle, () => {
  applyFiltersToCropper()
})

// Sync crop data from Cropper → Pinia (avoid feedback loops with isSyncing flag)
const syncCropData = () => {
  if (!cropper || isSyncing) return
  const data = cropper.getData(true) // rounded integers
  isSyncing = true
  store.setCropData({
    x: data.x,
    y: data.y,
    width: data.width,
    height: data.height,
    rotate: data.rotate,
    scaleX: data.scaleX,
    scaleY: data.scaleY,
  })
  isSyncing = false
}

// Restore Cropper state from Pinia (JSON import)
const restoreStateFromStore = () => {
  if (!cropper) return
  const d = store.cropData
  isSyncing = true
  cropper.rotateTo(d.rotate)
  cropper.scale(d.scaleX, d.scaleY)
  if (d.width > 0 && d.height > 0) {
    cropper.setData({ x: d.x, y: d.y, width: d.width, height: d.height })
  }
  isSyncing = false
  applyFiltersToCropper()
}

// Initialize CropperJS after image has loaded in DOM
const initCropper = () => {
  if (cropper) {
    cropper.destroy()
    cropper = null
  }
  if (!imageElement.value) return

  // Ensure the image has actually loaded before attaching Cropper
  const img = imageElement.value
  const attach = () => {
    cropper = new Cropper(img, {
      viewMode: 1,
      dragMode: 'move',
      autoCropArea: 1.0,
      restore: false,
      responsive: true,
      zoomable: true,
      cropBoxMovable: true,
      cropBoxResizable: true,
      toggleDragModeOnDblclick: false,
      ready() {
        applyFiltersToCropper()
        if (store.isLoadedFromJson) {
          restoreStateFromStore()
          store.isLoadedFromJson = false
        } else {
          syncCropData()
        }
      },
      cropend() { syncCropData() },
    })
  }

  if (img.complete && img.naturalWidth > 0) {
    attach()
  } else {
    img.addEventListener('load', attach, { once: true })
  }
}

// Watch for JSON import flag
watch(() => store.isLoadedFromJson, (newVal) => {
  if (newVal && cropper) {
    restoreStateFromStore()
    store.isLoadedFromJson = false
  }
})

// Watch for cropData changes driven from outside (e.g. Reset All sets width=0,height=0)
watch(
  () => store.cropData,
  (newData) => {
    if (!cropper || isSyncing) return
    if (newData.width === 0 && newData.height === 0) {
      // Full reset
      isSyncing = true
      cropper.reset()
      isSyncing = false
      syncCropData()
      applyFiltersToCropper()
    }
  },
  { deep: true }
)

// Watch image URL changes (new file uploaded)
watch(
  () => store.originalImageUrl,
  (newUrl) => {
    if (newUrl) {
      nextTick(() => { initCropper() })
    } else {
      if (cropper) { cropper.destroy(); cropper = null }
    }
  }
)

// Expose methods for parent (App.vue)
defineExpose({
  getCroppedCanvas(): HTMLCanvasElement | null {
    if (!cropper) return null
    return cropper.getCroppedCanvas({
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'high',
    })
  },
  rotate(degree: number) {
    if (!cropper) return
    cropper.rotate(degree)
    syncCropData()
  },
  flip(direction: 'h' | 'v') {
    if (!cropper) return
    const data = cropper.getData()
    if (direction === 'h') {
      const newScaleX = data.scaleX === -1 ? 1 : -1
      cropper.scaleX(newScaleX)
    } else {
      const newScaleY = data.scaleY === -1 ? 1 : -1
      cropper.scaleY(newScaleY)
    }
    syncCropData()
  },
  setAspectRatio(ratio: number) {
    if (!cropper) return
    cropper.setAspectRatio(ratio)
    syncCropData()
  },
})

onMounted(() => {
  if (store.originalImageUrl) {
    nextTick(() => { initCropper() })
  }
})

onUnmounted(() => {
  if (cropper) {
    cropper.destroy()
    cropper = null
  }
})
</script>

<style scoped>
.editor-workspace {
  border-radius: 12px;
  background: rgba(var(--v-theme-surface), 0.5);
  backdrop-filter: blur(10px);
  min-height: 450px;
  overflow: hidden;
  position: relative;
}

.image-container-wrapper {
  position: relative;
  max-width: 100%;
  max-height: 70vh;
  min-height: 350px;
  border-radius: 8px;
  background: #121212;
  background-image:
    radial-gradient(rgba(255, 255, 255, 0.12) 1px, transparent 0),
    radial-gradient(rgba(255, 255, 255, 0.12) 1px, transparent 0);
  background-size: 20px 20px;
  background-position: 0 0, 10px 10px;
  overflow: hidden;
}

.cropper-wrapper {
  width: 100%;
  height: 100%;
  max-height: 70vh;
}

.cropper-source-image {
  display: block;
  max-width: 100%;
  max-height: 100%;
  /* Hidden by Cropper.js automatically */
}

.original-preview-wrapper {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: 16px;
}

.original-preview-image {
  max-width: 100%;
  max-height: 60vh;
  object-fit: contain;
  border-radius: 4px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.6);
}

.compare-badge {
  position: absolute;
  bottom: 24px;
  background: rgba(6, 182, 212, 0.9);
  color: white;
  border-radius: 20px;
  font-weight: 600;
  letter-spacing: 1px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.4);
}

.compare-btn {
  user-select: none;
}
</style>
