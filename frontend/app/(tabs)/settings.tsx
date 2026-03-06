import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../utils/theme';
import { GlassCard } from '../../components/GlassCard';
import { SatisIcon } from '../../components/SatisIcon';
import { GlowText } from '../../components/GlowText';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';

export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const handleLanguageChange = async (lang: 'pt-BR' | 'en-US') => {
    await setLanguage(lang);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <GlowText style={styles.headerTitle}>{t('settings')}</GlowText>
      </View>

      {/* User Info */}
      <GlassCard style={styles.section}>
        <View style={styles.userInfo}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={32} color={theme.colors.primary} />
          </View>
          <View style={styles.userDetails}>
            <Text style={styles.userName}>{user?.name}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
            {user?.company_name && (
              <Text style={styles.userCompany}>{user.company_name}</Text>
            )}
          </View>
        </View>
      </GlassCard>

      {/* Language Selection */}
      <GlassCard style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="language" size={24} color={theme.colors.primary} />
          <GlowText style={styles.sectionTitle}>{t('language')}</GlowText>
        </View>

        <TouchableOpacity
          style={[
            styles.languageOption,
            language === 'pt-BR' && styles.languageOptionActive,
          ]}
          onPress={() => handleLanguageChange('pt-BR')}
        >
          <View style={styles.languageInfo}>
            <Text style={styles.languageText}>{t('portuguese')}</Text>
            <Text style={styles.languageCode}>Português (Brasil)</Text>
          </View>
          {language === 'pt-BR' && (
            <Ionicons name="checkmark-circle" size={24} color={theme.colors.primary} />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.languageOption,
            language === 'en-US' && styles.languageOptionActive,
          ]}
          onPress={() => handleLanguageChange('en-US')}
        >
          <View style={styles.languageInfo}>
            <Text style={styles.languageText}>{t('english')}</Text>
            <Text style={styles.languageCode}>English (United States)</Text>
          </View>
          {language === 'en-US' && (
            <Ionicons name="checkmark-circle" size={24} color={theme.colors.primary} />
          )}
        </TouchableOpacity>
      </GlassCard>

      {/* Company Info */}
      <GlassCard style={styles.section}>
        <View style={styles.companyInfo}>
          <SatisIcon size={80} />
          <GlowText style={styles.companyName}>{t('satisName')}</GlowText>
          <Text style={styles.companyTagline}>{t('satisTagline')}</Text>
          <Text style={styles.companyDescription}>{t('satisDescription')}</Text>
        </View>
      </GlassCard>

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Ionicons name="log-out-outline" size={24} color={theme.colors.error} />
        <Text style={styles.logoutText}>{t('logout')}</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerText}>SATIS v1.0.0</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    padding: theme.spacing.lg,
  },
  headerTitle: {
    fontSize: theme.fontSize.xxl,
    fontWeight: 'bold',
  },
  section: {
    margin: theme.spacing.md,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(247, 202, 201, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  userEmail: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  userCompany: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.primary,
    marginTop: theme.spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    marginLeft: theme.spacing.sm,
  },
  languageOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  languageOptionActive: {
    borderColor: theme.colors.primary,
    backgroundColor: 'rgba(247, 202, 201, 0.1)',
  },
  languageInfo: {
    flex: 1,
  },
  languageText: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.text,
  },
  languageCode: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  companyInfo: {
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  companyName: {
    fontSize: theme.fontSize.xxl,
    fontWeight: 'bold',
    marginTop: theme.spacing.md,
    letterSpacing: 2,
  },
  companyTagline: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.sm,
    textAlign: 'center',
  },
  companyDescription: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
    textAlign: 'center',
    lineHeight: 20,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.md,
    margin: theme.spacing.md,
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.error,
  },
  logoutText: {
    marginLeft: theme.spacing.sm,
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.error,
  },
  footer: {
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  footerText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
});