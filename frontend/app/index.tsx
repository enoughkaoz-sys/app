import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { theme } from '../utils/theme';

export default function Index() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    console.log('[Index] Auth state:', { user: user?.email, loading, redirecting });
    
    if (!loading && !redirecting) {
      setRedirecting(true);
      
      // Small delay to ensure everything is ready
      setTimeout(() => {
        if (user) {
          console.log('[Index] User logged in, redirecting to dashboard');
          if (user.role === 'admin') {
            router.replace('/admin');
          } else {
            router.replace('/(tabs)/dashboard');
          }
        } else {
          console.log('[Index] No user, redirecting to login');
          router.replace('/(auth)/login');
        }
      }, 200);
    }
  }, [user, loading, redirecting]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
      <Text style={styles.text}>Carregando...</Text>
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
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
});