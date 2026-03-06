import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { theme } from '../../utils/theme';

export default function CallbackScreen() {
  const router = useRouter();
  const { session_id } = useLocalSearchParams();
  const { login } = useAuth();
  const { t } = useLanguage();
  const hasProcessed = useRef(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Wait for component to mount
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || hasProcessed.current) return;
    hasProcessed.current = true;

    const processSession = async () => {
      // Small delay to ensure root layout is ready
      await new Promise(resolve => setTimeout(resolve, 100));
      
      if (session_id && typeof session_id === 'string') {
        try {
          await login(session_id);
          // Navigate based on role with delay
          setTimeout(() => {
            router.replace('/(tabs)/dashboard');
          }, 100);
        } catch (error) {
          console.error('Login error:', error);
          setTimeout(() => {
            router.replace('/(auth)/login');
          }, 100);
        }
      } else {
        setTimeout(() => {
          router.replace('/(auth)/login');
        }, 100);
      }
    };

    processSession();
  }, [session_id, mounted]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
      <Text style={styles.text}>{t('signingIn')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    marginTop: theme.spacing.md,
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
  },
});