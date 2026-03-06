// SATIS Glass Theme - Rose Quartz accent colors
export const theme = {
  colors: {
    primary: '#F7CAC9',
    primaryDark: '#D6A5A4',
    primaryLight: '#FFE4E3',
    secondary: '#92A8D1',
    background: '#0A0A0F',
    surface: 'rgba(255, 255, 255, 0.05)',
    surfaceLight: 'rgba(255, 255, 255, 0.1)',
    glass: 'rgba(247, 202, 201, 0.08)',
    glassBorder: 'rgba(247, 202, 201, 0.15)',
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
};

export const glassStyle = {
  backgroundColor: theme.colors.glass,
  borderWidth: 1,
  borderColor: theme.colors.glassBorder,
  borderRadius: theme.borderRadius.lg,
  overflow: 'hidden' as const,
};