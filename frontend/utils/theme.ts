// SATIS Glass Theme - Rose Quartz accent colors with enhanced glassmorphism
export const theme = {
  colors: {
    primary: '#F7CAC9',
    primaryDark: '#D6A5A4',
    primaryLight: '#FFE4E3',
    secondary: '#92A8D1',
    background: '#0A0A0F',
    surface: 'rgba(255, 255, 255, 0.05)',
    surfaceLight: 'rgba(255, 255, 255, 0.1)',
    glass: 'rgba(255, 255, 255, 0.05)',
    glassBorder: 'rgba(247, 202, 201, 0.2)',
    text: '#FFFFFF',
    textSecondary: '#B0B0B0',
    success: '#4CAF50',
    warning: '#FF9800',
    error: '#F44336',
    info: '#2196F3',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
  },
  fonts: {
    regular: 'System',
    medium: 'System',
    bold: 'System',
  },
  fontSize: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 24,
    xxl: 32,
  },
  shadows: {
    glow: {
      shadowColor: '#F7CAC9',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.5,
      shadowRadius: 10,
    },
    card: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 5,
    },
  },
};

// Enhanced glassmorphism style
export const glassStyle = {
  backgroundColor: 'rgba(255, 255, 255, 0.05)',
  borderWidth: 1,
  borderColor: 'rgba(247, 202, 201, 0.2)',
  borderRadius: theme.borderRadius.md,
  overflow: 'hidden' as const,
  ...theme.shadows.card,
};

// Rose Quartz text with glow effect
export const roseQuartzText = {
  color: theme.colors.primary,
  textShadowColor: 'rgba(247, 202, 201, 0.5)',
  textShadowOffset: { width: 0, height: 0 },
  textShadowRadius: 10,
};
