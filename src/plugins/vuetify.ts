// Composables
import { createVuetify } from 'vuetify'
// Styles
import 'vuetify/styles'

// Custom theme definitions
const darkTheme = {
  dark: true,
  colors: {
    background: '#0d0e12',
    surface: '#15171e',
    'surface-lighten-1': '#1e212b',
    primary: '#8b5cf6', // Violet
    secondary: '#06b6d4', // Cyan
    success: '#10b981', // Emerald green
    warning: '#f59e0b', // Amber
    error: '#ef4444', // Red
    info: '#3b82f6', // Blue
  },
}

const lightTheme = {
  dark: false,
  colors: {
    background: '#f3f4f6',
    surface: '#ffffff',
    'surface-lighten-1': '#f9fafb',
    primary: '#6d28d9', // Deep purple
    secondary: '#0891b2', // Deep cyan
    success: '#059669', // Emerald green
    warning: '#d97706', // Dark amber
    error: '#dc2626', // Red
    info: '#2563eb', // Blue
  },
}

export default createVuetify({
  theme: {
    defaultTheme: 'dark',
    themes: {
      dark: darkTheme,
      light: lightTheme,
    },
  },
})
