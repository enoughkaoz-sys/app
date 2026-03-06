import React from 'react';
import { View, Text, StyleSheet, Linking } from 'react-native';
import { theme } from '../../utils/theme';
import { Button } from '../../components/Button';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../contexts/LanguageContext';

export default function LoginScreen() {
  const { t } = useLanguage();
  
  const handleLogin = async () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
    const redirectUrl = `${backendUrl}/(auth)/callback`;
    const authUrl = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
    
    await Linking.openURL(authUrl);
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logoCircle}>
            <Ionicons name="analytics" size={64} color={theme.colors.primary} />
          </View>
          <Text style={styles.logoText}>{t('satisName')}</Text>
          <Text style={styles.tagline}>{t('satisTagline')}</Text>
        </View>

        {/* Features */}
        <View style={styles.features}>
          <View style={styles.feature}>
            <Ionicons name="cube-outline" size={24} color={theme.colors.primary} />
            <Text style={styles.featureText}>{t('features.inventory')}</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="bar-chart-outline" size={24} color={theme.colors.primary} />
            <Text style={styles.featureText}>{t('features.kpi')}</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="restaurant-outline" size={24} color={theme.colors.primary} />
            <Text style={styles.featureText}>{t('features.recipes')}</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="chatbubbles-outline" size={24} color={theme.colors.primary} />
            <Text style={styles.featureText}>{t('features.chat')}</Text>
          </View>
        </View>

        {/* Login Button */}
        <Button
          title={t('signInWithGoogle')}
          onPress={handleLogin}
          variant="primary"
          style={styles.button}
        />

        <Text style={styles.footer}>{t('poweredBy')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: theme.spacing.xxl,
  },
  logoCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(247, 202, 201, 0.1)',
    borderWidth: 2,
    borderColor: theme.colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  logoText: {
    fontSize: theme.fontSize.xxl + 8,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: theme.spacing.sm,
    letterSpacing: 2,
  },
  tagline: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  features: {
    width: '100%',
    marginBottom: theme.spacing.xxl,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.glass,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
  },
  featureText: {
    marginLeft: theme.spacing.md,
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
  },
  button: {
    width: '100%',
    marginTop: theme.spacing.lg,
  },
  footer: {
    marginTop: theme.spacing.xl,
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
});