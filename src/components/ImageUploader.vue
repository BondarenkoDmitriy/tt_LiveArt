<template>
  <v-container class="fill-height d-flex align-center justify-center">
    <v-card
      class="upload-card pa-8 text-center d-flex flex-column align-center justify-center"
      :class="{ 'drag-over': isDragOver }"
      elevation="4"
      max-width="600"
      width="100%"
      @dragover.prevent="onDragOver"
      @dragleave.prevent="onDragLeave"
      @drop.prevent="onDrop"
    >
      <div class="upload-icon-wrapper mb-6">
        <v-icon
          size="80"
          :color="isDragOver ? 'primary' : 'grey-lighten-1'"
          class="upload-icon"
        >
          mdi-cloud-upload-outline
        </v-icon>
      </div>

      <h2 class="text-h5 font-weight-bold mb-2 text-primary">
        Upload Your Image
      </h2>
      <p class="text-body-1 text-medium-emphasis mb-6">
        Drag & drop your image here, or click to browse.
      </p>

      <v-file-input
        ref="fileInput"
        accept="image/*"
        class="d-none"
        @change="onFileSelected"
      />

      <v-btn
        color="primary"
        size="large"
        prepend-icon="mdi-image-search"
        class="px-8 py-3 mb-6"
        elevation="2"
        @click="triggerFileInput"
      >
        Choose Image
      </v-btn>

      <v-divider class="w-100 my-4">OR</v-divider>

      <!-- JSON operations drop / upload -->
      <div class="json-import-section w-100 mt-2">
        <p class="text-body-2 text-medium-emphasis mb-3">
          Have an operations JSON file? Upload the original image and JSON together, or import it after uploading.
        </p>
        <v-btn
          variant="outlined"
          color="secondary"
          size="small"
          prepend-icon="mdi-code-json"
          @click="triggerJsonInput"
        >
          Import Operations JSON
        </v-btn>
        <v-file-input
          ref="jsonInput"
          accept="application/json"
          class="d-none"
          @change="onJsonSelected"
        />
      </div>

      <div class="supported-formats text-caption text-medium-emphasis mt-6">
        Supports JPEG, PNG, WebP. Operations JSON can be imported alongside.
      </div>
    </v-card>

    <!-- Error Alert Snackbar -->
    <v-snackbar
      v-model="showError"
      color="error"
      timeout="4000"
      location="top"
    >
      {{ errorMessage }}
      <template #actions>
        <v-btn
          variant="text"
          @click="showError = false"
        >
          Close
        </v-btn>
      </template>
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useEditorStore } from '../stores/editor'

const store = useEditorStore()

const fileInput = ref<any>(null)
const jsonInput = ref<any>(null)
const isDragOver = ref(false)
const showError = ref(false)
const errorMessage = ref('')

const triggerFileInput = () => {
  if (fileInput.value) {
    fileInput.value.click()
  }
}

const triggerJsonInput = () => {
  if (jsonInput.value) {
    jsonInput.value.click()
  }
}

const triggerError = (msg: string) => {
  errorMessage.value = msg
  showError.value = true
}

const processImageFile = (file: File) => {
  if (!file.type.startsWith('image/')) {
    triggerError('Please select a valid image file (JPEG, PNG, WebP, etc.).')
    return
  }
  store.setImage(file)
}

const processJsonFile = async (file: File) => {
  try {
    const text = await file.text()
    // Test parsing
    JSON.parse(text)
    
    if (!store.hasImage) {
      triggerError('Please upload an image first, then load the operations JSON.')
      return
    }
    
    store.loadOperationsFromJson(text)
  } catch (e) {
    triggerError('Invalid JSON file format. Make sure it is a valid operations model.')
  }
}

const onFileSelected = (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target.files && target.files.length > 0) {
    processImageFile(target.files[0])
  }
}

const onJsonSelected = (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target.files && target.files.length > 0) {
    processJsonFile(target.files[0])
  }
}

const onDragOver = () => {
  isDragOver.value = true
}

const onDragLeave = () => {
  isDragOver.value = false
}

const onDrop = async (event: DragEvent) => {
  isDragOver.value = false
  const files = event.dataTransfer?.files
  if (!files || files.length === 0) return

  let imageFile: File | null = null
  let jsonFile: File | null = null

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    if (file.type.startsWith('image/')) {
      imageFile = file
    } else if (file.type === 'application/json' || file.name.endsWith('.json')) {
      jsonFile = file
    }
  }

  // If both dropped, load image first then JSON
  if (imageFile && jsonFile) {
    processImageFile(imageFile)
    // Wait for state update and URL creation, then load JSON
    setTimeout(async () => {
      if (jsonFile) {
        await processJsonFile(jsonFile)
      }
    }, 100)
  } else if (imageFile) {
    processImageFile(imageFile)
  } else if (jsonFile) {
    await processJsonFile(jsonFile)
  } else {
    triggerError('No supported files detected.')
  }
}
</script>

<style scoped>
.upload-card {
  border: 2px dashed rgba(var(--v-theme-primary), 0.3);
  border-radius: 16px;
  background: rgba(var(--v-theme-surface), 0.7);
  backdrop-filter: blur(10px);
  transition: all 0.3s ease-in-out;
  cursor: pointer;
}

.upload-card.drag-over {
  border-color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.05);
  transform: scale(1.02);
}

.upload-icon-wrapper {
  transition: transform 0.3s ease;
}

.upload-card:hover .upload-icon-wrapper {
  transform: translateY(-8px);
}

.upload-icon {
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-5px);
  }
  100% {
    transform: translateY(0px);
  }
}
</style>
