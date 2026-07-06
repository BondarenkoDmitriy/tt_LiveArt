<template>
  <v-card class="control-panel fill-height d-flex flex-column" elevation="2">
    <!-- Panel Header -->
    <v-tabs v-model="activeTab" bg-color="transparent" color="primary" grow>
      <v-tab value="adjust">
        <v-icon start>mdi-tune</v-icon> Adjust
      </v-tab>
      <v-tab value="crop">
        <v-icon start>mdi-crop</v-icon> Crop
      </v-tab>
      <v-tab value="json">
        <v-icon start>mdi-code-json</v-icon> JSON Ops
      </v-tab>
    </v-tabs>

    <v-divider></v-divider>

    <!-- Tab Contents -->
    <v-card-text class="flex-grow-1 overflow-y-auto pa-4">
      <v-window v-model="activeTab" class="fill-height">
        
        <!-- Tab 1: Adjust & Filters -->
        <v-window-item value="adjust" class="fill-height">
          <!-- Live Sliders -->
          <div class="mb-6">
            <h3 class="text-subtitle-1 font-weight-bold mb-4 text-primary d-flex align-center">
              Image Adjustments
              <v-spacer></v-spacer>
              <v-btn
                variant="text"
                color="secondary"
                size="x-small"
                icon="mdi-restore"
                @click="resetSliders"
              ></v-btn>
            </h3>

            <!-- Brightness -->
            <div class="slider-wrapper mb-4">
              <div class="d-flex justify-space-between text-caption text-medium-emphasis mb-1">
                <span>Brightness</span>
                <span class="font-weight-medium">{{ store.adjustments.brightness }}%</span>
              </div>
              <v-slider
                v-model="brightness"
                min="50"
                max="150"
                step="1"
                hide-details
                color="primary"
                track-color="grey-darken-3"
              >
                <template #prepend>
                  <v-icon size="small" color="grey-lighten-1">mdi-brightness-5</v-icon>
                </template>
              </v-slider>
            </div>

            <!-- Contrast -->
            <div class="slider-wrapper mb-4">
              <div class="d-flex justify-space-between text-caption text-medium-emphasis mb-1">
                <span>Contrast</span>
                <span class="font-weight-medium">{{ store.adjustments.contrast }}%</span>
              </div>
              <v-slider
                v-model="contrast"
                min="50"
                max="150"
                step="1"
                hide-details
                color="primary"
                track-color="grey-darken-3"
              >
                <template #prepend>
                  <v-icon size="small" color="grey-lighten-1">mdi-contrast-box</v-icon>
                </template>
              </v-slider>
            </div>

            <!-- Saturation -->
            <div class="slider-wrapper mb-4">
              <div class="d-flex justify-space-between text-caption text-medium-emphasis mb-1">
                <span>Saturation</span>
                <span class="font-weight-medium">{{ store.adjustments.saturation }}%</span>
              </div>
              <v-slider
                v-model="saturation"
                min="0"
                max="200"
                step="1"
                hide-details
                color="primary"
                track-color="grey-darken-3"
              >
                <template #prepend>
                  <v-icon size="small" color="grey-lighten-1">mdi-palette</v-icon>
                </template>
              </v-slider>
            </div>
          </div>

          <v-divider class="my-4"></v-divider>

          <!-- Filters Preset -->
          <div>
            <h3 class="text-subtitle-1 font-weight-bold mb-3 text-primary">
              Filters & Effects
            </h3>
            <v-row class="g-2">
              <v-col
                v-for="filter in filterPresets"
                :key="filter.value"
                cols="4"
                class="pa-1"
              >
                <v-card
                  :color="store.filterPreset === filter.value ? 'primary' : 'surface-lighten-1'"
                  class="filter-card py-2 text-center"
                  variant="flat"
                  ripple
                  @click="store.setFilterPreset(filter.value)"
                >
                  <v-icon size="large" :color="store.filterPreset === filter.value ? 'white' : 'grey-lighten-1'">
                    {{ filter.icon }}
                  </v-icon>
                  <div class="text-caption font-weight-medium mt-1 truncate">
                    {{ filter.label }}
                  </div>
                </v-card>
              </v-col>
            </v-row>
          </div>
        </v-window-item>

        <!-- Tab 2: Crop Settings -->
        <v-window-item value="crop" class="fill-height">
          <!-- Rotation and Flips -->
          <div class="mb-6">
            <h3 class="text-subtitle-1 font-weight-bold mb-3 text-primary">
              Transformations
            </h3>
            <div class="d-flex flex-wrap gap-2 justify-space-between mb-4">
              <v-btn
                variant="outlined"
                color="primary"
                size="small"
                prepend-icon="mdi-rotate-left"
                class="flex-grow-1"
                @click="emit('rotate', -90)"
              >
                Rotate -90°
              </v-btn>
              <v-btn
                variant="outlined"
                color="primary"
                size="small"
                prepend-icon="mdi-rotate-right"
                class="flex-grow-1"
                @click="emit('rotate', 90)"
              >
                Rotate +90°
              </v-btn>
            </div>
            <div class="d-flex flex-wrap gap-2 justify-space-between">
              <v-btn
                variant="outlined"
                color="primary"
                size="small"
                prepend-icon="mdi-flip-horizontal"
                class="flex-grow-1"
                @click="emit('flip', 'h')"
              >
                Flip Horiz
              </v-btn>
              <v-btn
                variant="outlined"
                color="primary"
                size="small"
                prepend-icon="mdi-flip-vertical"
                class="flex-grow-1"
                @click="emit('flip', 'v')"
              >
                Flip Vert
              </v-btn>
            </div>
          </div>

          <v-divider class="my-4"></v-divider>

          <!-- Aspect Ratios -->
          <div>
            <h3 class="text-subtitle-1 font-weight-bold mb-3 text-primary">
              Aspect Ratio
            </h3>
            <v-list class="bg-transparent pa-0">
              <v-list-item
                v-for="ratio in aspectRatios"
                :key="ratio.label"
                :active="activeRatio === ratio.value"
                color="primary"
                class="rounded-lg mb-1"
                @click="selectRatio(ratio.value)"
              >
                <template #prepend>
                  <v-icon size="small">
                    {{ ratio.value === 0 ? 'mdi-crop-free' : 'mdi-crop-landscape' }}
                  </v-icon>
                </template>
                <v-list-item-title class="font-weight-medium">
                  {{ ratio.label }}
                </v-list-item-title>
              </v-list-item>
            </v-list>
          </div>
        </v-window-item>

        <!-- Tab 3: JSON Operations -->
        <v-window-item value="json" class="fill-height d-flex flex-column">
          <div class="d-flex justify-space-between align-center mb-3">
            <h3 class="text-subtitle-1 font-weight-bold text-primary">
              Operations Stack
            </h3>
            <div>
              <v-btn
                variant="text"
                color="primary"
                size="small"
                prepend-icon="mdi-content-copy"
                @click="copyJsonToClipboard"
              >
                Copy
              </v-btn>
            </div>
          </div>

          <!-- JSON Preformatted code block -->
          <div class="json-code-block flex-grow-1 pa-3 rounded mb-3 overflow-auto">
            <pre>{{ store.operationsJson }}</pre>
          </div>

          <!-- Import Operations button inside Tab -->
          <v-btn
            block
            variant="outlined"
            color="secondary"
            prepend-icon="mdi-import"
            class="mb-2"
            @click="triggerJsonInput"
          >
            Import JSON Operations
          </v-btn>
          <v-file-input
            ref="jsonInput"
            accept="application/json"
            class="d-none"
            @change="onJsonSelected"
          />
        </v-window-item>
      </v-window>
    </v-card-text>

    <v-divider></v-divider>

    <!-- Bottom Actions Section -->
    <v-card-actions class="pa-4 bg-surface-darken-1 d-flex flex-column gap-2">
      <div class="d-flex w-100 gap-2 mb-2">
        <v-btn
          color="error"
          variant="outlined"
          prepend-icon="mdi-restore"
          class="flex-grow-1"
          @click="resetAll"
        >
          Reset All
        </v-btn>
        
        <v-btn
          color="warning"
          variant="outlined"
          prepend-icon="mdi-arrow-u-left-top"
          class="flex-grow-1"
          @click="store.closeFile()"
        >
          Close File
        </v-btn>
      </div>

      <v-btn
        color="success"
        variant="elevated"
        size="large"
        block
        prepend-icon="mdi-download"
        class="export-btn font-weight-bold"
        @click="emit('export')"
      >
        Export Image & JSON
      </v-btn>
    </v-card-actions>

    <!-- Success Copy Feedback -->
    <v-snackbar
      v-model="showSnackbar"
      color="success"
      timeout="2000"
      location="top"
    >
      {{ snackbarText }}
    </v-snackbar>
  </v-card>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useEditorStore } from '../stores/editor'
import type { FilterPreset } from '../stores/editor'

const store = useEditorStore()
const activeTab = ref('adjust')
const activeRatio = ref<number>(0)
const showSnackbar = ref(false)
const snackbarText = ref('')
const jsonInput = ref<any>(null)

// Define Emits
const emit = defineEmits<{
  (e: 'rotate', degree: number): void
  (e: 'flip', direction: 'h' | 'v'): void
  (e: 'aspectRatio', ratio: number): void
  (e: 'export'): void
}>()

// Sliders mapping
const brightness = computed({
  get: () => store.adjustments.brightness,
  set: (val) => store.setAdjustments({ brightness: val })
})

const contrast = computed({
  get: () => store.adjustments.contrast,
  set: (val) => store.setAdjustments({ contrast: val })
})

const saturation = computed({
  get: () => store.adjustments.saturation,
  set: (val) => store.setAdjustments({ saturation: val })
})

// Filter list
const filterPresets = [
  { label: 'Original', value: 'none' as FilterPreset, icon: 'mdi-image-filter-none' },
  { label: 'Grayscale', value: 'grayscale' as FilterPreset, icon: 'mdi-image-filter-black-white' },
  { label: 'Sepia', value: 'sepia' as FilterPreset, icon: 'mdi-image-filter-vintage' },
  { label: 'Invert', value: 'invert' as FilterPreset, icon: 'mdi-image-filter-hdr' },
  { label: 'Blur', value: 'blur' as FilterPreset, icon: 'mdi-blur' },
  { label: 'Warm Light', value: 'warm' as FilterPreset, icon: 'mdi-weather-sunny' },
  { label: 'Cool Breeze', value: 'cool' as FilterPreset, icon: 'mdi-weather-windy' },
  { label: 'Vintage Film', value: 'vintage' as FilterPreset, icon: 'mdi-movie-roll' }
]

// Aspect Ratios list
const aspectRatios = [
  { label: 'Free Aspect', value: 0 },
  { label: 'Square (1:1)', value: 1 },
  { label: 'Widescreen (16:9)', value: 16 / 9 },
  { label: 'Standard (4:3)', value: 4 / 3 },
  { label: 'Classic (3:2)', value: 3 / 2 },
  { label: 'Portrait (2:3)', value: 2 / 3 }
]

const selectRatio = (ratio: number) => {
  activeRatio.value = ratio
  emit('aspectRatio', ratio)
}

const resetSliders = () => {
  store.setAdjustments({ brightness: 100, contrast: 100, saturation: 100 })
}

const resetAll = () => {
  store.resetToOriginal()
  activeRatio.value = 0
  emit('aspectRatio', 0)
}

const copyJsonToClipboard = () => {
  navigator.clipboard.writeText(store.operationsJson)
    .then(() => {
      snackbarText.value = 'Operations JSON copied to clipboard!'
      showSnackbar.value = true
    })
    .catch(() => {
      snackbarText.value = 'Failed to copy to clipboard'
      showSnackbar.value = true
    })
}

// Watch store preset changes (such as loaded from JSON) to sync Ratio or tabs
watch(() => store.cropData, () => {
  // If crop coordinates are reset, ensure ratio selector matches
  if (store.cropData.width === 0 && store.cropData.height === 0) {
    activeRatio.value = 0
  }
}, { deep: true })

const triggerJsonInput = () => {
  if (jsonInput.value) {
    jsonInput.value.click()
  }
}

const onJsonSelected = async (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target.files && target.files.length > 0) {
    try {
      const file = target.files[0]
      const text = await file.text()
      // Test parse
      JSON.parse(text)
      store.loadOperationsFromJson(text)
      
      snackbarText.value = 'Operations JSON loaded successfully!'
      showSnackbar.value = true
    } catch (e) {
      snackbarText.value = 'Error loading operations JSON'
      showSnackbar.value = true
    }
  }
}
</script>

<style scoped>
.control-panel {
  border-radius: 12px;
  background: rgba(var(--v-theme-surface), 0.5);
  backdrop-filter: blur(10px);
  border-left: 1px solid rgba(255, 255, 255, 0.05);
}

.slider-wrapper {
  background: rgba(255, 255, 255, 0.02);
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.03);
}

.filter-card {
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
}

.filter-card:hover {
  transform: translateY(-2px);
  background: rgba(var(--v-theme-primary), 0.1) !important;
}

.json-code-block {
  background: #1e1e1e;
  border: 1px solid rgba(255, 255, 255, 0.08);
  font-family: 'Courier New', Courier, monospace;
  font-size: 0.75rem;
  max-height: 250px;
  color: #a9b7c6;
}

.json-code-block pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
}

.export-btn {
  letter-spacing: 0.5px;
  animation: pulse-glow 3s infinite;
}

@keyframes pulse-glow {
  0% {
    box-shadow: 0 0 0 0 rgba(var(--v-theme-success), 0.4);
  }
  70% {
    box-shadow: 0 0 0 8px rgba(var(--v-theme-success), 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(var(--v-theme-success), 0);
  }
}

.gap-2 {
  gap: 8px;
}

.truncate {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
