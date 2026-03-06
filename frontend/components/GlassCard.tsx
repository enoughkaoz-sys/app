import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { theme, glassStyle } from '../utils/theme';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export const GlassCard: React.FC<GlassCardProps> = ({ children, style }) => {
  return <View style={[styles.card, style]}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    ...glassStyle,
    padding: theme.spacing.md,
  },
});