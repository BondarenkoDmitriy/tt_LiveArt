import { defineStore } from 'pinia'

export interface CropData {
  x: number
  y: number
  width: number
  height: number
  rotate: number
  scaleX: number
  scaleY: number
}

export interface Adjustments {
  brightness: number
  contrast: number
  saturation: number
}

export type FilterPreset = 'none' | 'grayscale' | 'sepia' | 'invert' | 'blur' | 'warm' | 'cool' | 'vintage'

export interface EditorState {
  originalFile: File | null
  originalImageUrl: string | null
  fileName: string
  fileType: string
  fileSize: number
  cropData: CropData
  adjustments: Adjustments
  filterPreset: FilterPreset
  isLoadedFromJson: boolean // Track if the editor state was recently loaded from JSON
}

const defaultCropData = (): CropData => ({
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  rotate: 0,
  scaleX: 1,
  scaleY: 1,
})

const defaultAdjustments = (): Adjustments => ({
  brightness: 100,
  contrast: 100,
  saturation: 100,
})

export const useEditorStore = defineStore('editor', {
  state: (): EditorState => ({
    originalFile: null,
    originalImageUrl: null,
    fileName: '',
    fileType: '',
    fileSize: 0,
    cropData: defaultCropData(),
    adjustments: defaultAdjustments(),
    filterPreset: 'none',
    isLoadedFromJson: false,
  }),

  getters: {
    hasImage(state): boolean {
      return !!state.originalImageUrl
    },
    operationsJson(state): string {
      const ops = [
        {
          type: 'crop',
          params: { ...state.cropData },
        },
        {
          type: 'adjust',
          params: { ...state.adjustments },
        },
        {
          type: 'filter',
          params: { preset: state.filterPreset },
        },
      ]
      const output = {
        editor: 'LiveArt Image Editor',
        version: '1.0',
        filename: state.fileName,
        fileSize: state.fileSize,
        timestamp: new Date().toISOString(),
        operations: ops,
      }
      return JSON.stringify(output, null, 2)
    },
  },

  actions: {
    setImage(file: File) {
      // Clear previous URL if it exists to avoid memory leak
      if (this.originalImageUrl) {
        URL.revokeObjectURL(this.originalImageUrl)
      }

      this.originalFile = file
      this.originalImageUrl = URL.createObjectURL(file)
      this.fileName = file.name
      this.fileType = file.type
      this.fileSize = file.size

      // Reset settings
      this.cropData = defaultCropData()
      this.adjustments = defaultAdjustments()
      this.filterPreset = 'none'
      this.isLoadedFromJson = false
    },

    setCropData(data: Partial<CropData>) {
      this.cropData = { ...this.cropData, ...data }
    },

    setAdjustments(adjustments: Partial<Adjustments>) {
      this.adjustments = { ...this.adjustments, ...adjustments }
    },

    setFilterPreset(preset: FilterPreset) {
      this.filterPreset = preset
    },

    resetToOriginal() {
      this.adjustments = defaultAdjustments()
      this.filterPreset = 'none'
      this.isLoadedFromJson = false
      // Keep original file and image URL, but reset edit parameters
      this.cropData = defaultCropData()
    },

    closeFile() {
      // Revoke the blob URL to free memory
      if (this.originalImageUrl) {
        URL.revokeObjectURL(this.originalImageUrl)
      }
      // Reset all state back to initial values
      this.originalFile = null
      this.originalImageUrl = null
      this.fileName = ''
      this.fileType = ''
      this.fileSize = 0
      this.cropData = defaultCropData()
      this.adjustments = defaultAdjustments()
      this.filterPreset = 'none'
      this.isLoadedFromJson = false
    },

    loadOperationsFromJson(jsonString: string) {
      try {
        const data = JSON.parse(jsonString)
        if (!data || !Array.isArray(data.operations)) {
          throw new Error('Invalid JSON operations format')
        }

        const cropOp = data.operations.find((op: any) => op.type === 'crop')
        const adjustOp = data.operations.find((op: any) => op.type === 'adjust')
        const filterOp = data.operations.find((op: any) => op.type === 'filter')

        if (cropOp && cropOp.params) {
          this.cropData = {
            x: Number(cropOp.params.x) || 0,
            y: Number(cropOp.params.y) || 0,
            width: Number(cropOp.params.width) || 0,
            height: Number(cropOp.params.height) || 0,
            rotate: Number(cropOp.params.rotate) || 0,
            scaleX: Number(cropOp.params.scaleX) ?? 1,
            scaleY: Number(cropOp.params.scaleY) ?? 1,
          }
        }

        if (adjustOp && adjustOp.params) {
          this.adjustments = {
            brightness: Number(adjustOp.params.brightness) ?? 100,
            contrast: Number(adjustOp.params.contrast) ?? 100,
            saturation: Number(adjustOp.params.saturation) ?? 100,
          }
        }

        if (filterOp && filterOp.params) {
          this.filterPreset = filterOp.params.preset as FilterPreset
        }

        this.isLoadedFromJson = true
      } catch (e) {
        console.error('Failed to load JSON operations:', e)
        throw e
      }
    },
  },
})
