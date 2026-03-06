import React from 'react';
import { Text, TextStyle, StyleSheet } from 'react-native';
import { roseQuartzText } from '../utils/theme';

interface GlowTextProps {
  children: React.ReactNode;
  style?: TextStyle;
}

export const GlowText: React.FC<GlowTextProps> = ({ children, style }) => {
  return <Text style={[styles.glowText, style]}>{children}</Text>;
};

const styles = StyleSheet.create({
  glowText: {
    ...roseQuartzText,
  },
});