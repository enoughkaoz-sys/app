import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme, roseQuartzText } from '../../utils/theme';
import { GlassCard } from '../../components/GlassCard';
import { SatisIcon } from '../../components/SatisIcon';
import { GlowText } from '../../components/GlowText';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import Constants from 'expo-constants';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const backendUrl = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${backendUrl}/api/dashboard/summary`, {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setSummary(data);
      }
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={fetchData}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Header with Logo */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <SatisIcon size={50} />
            <View style={styles.headerText}>
              <Text style={styles.greeting}>{t('welcomeBack')}</Text>
              <GlowText style={styles.name}>{user?.name}</GlowText>
            </View>
          </View>
          <TouchableOpacity onPress={logout} style={styles.logoutButton}>
            <Ionicons name="log-out-outline" size={24} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Quick Stats */}
        <View style={styles.statsGrid}>
          <GlassCard style={styles.statCard}>
            <Ionicons name="cube" size={32} color={theme.colors.primary} />
            <Text style={styles.statValue}>{summary?.products_count || 0}</Text>
            <Text style={styles.statLabel}>{t('products')}</Text>
          </GlassCard>

          <GlassCard style={styles.statCard}>
            <Ionicons name="restaurant" size={32} color={theme.colors.secondary} />
            <Text style={styles.statValue}>{summary?.recipes_count || 0}</Text>
            <Text style={styles.statLabel}>{t('recipes')}</Text>
          </GlassCard>

          <GlassCard style={styles.statCard}>
            <Ionicons name="alert-circle" size={32} color={theme.colors.warning} />
            <Text style={styles.statValue}>{summary?.low_stock_count || 0}</Text>
            <Text style={styles.statLabel}>{t('lowStock')}</Text>
          </GlassCard>

          <GlassCard style={styles.statCard}>
            <Ionicons name="time" size={32} color={theme.colors.error} />
            <Text style={styles.statValue}>{summary?.expiring_soon_count || 0}</Text>
            <Text style={styles.statLabel}>{t('expiringSoon')}</Text>
          </GlassCard>
        </View>

        {/* KPIs */}
        {summary?.latest_kpi && (
          <GlassCard style={styles.kpiCard}>
            <GlowText style={styles.cardTitle}>{t('latestKPIs')}</GlowText>
            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>{t('revenue')}</Text>
                <Text style={styles.kpiValue}>
                  ${summary.latest_kpi.revenue?.toFixed(2) || '0.00'}
                </Text>
              </View>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>{t('costs')}</Text>
                <Text style={styles.kpiValue}>
                  ${summary.latest_kpi.costs?.toFixed(2) || '0.00'}
                </Text>
              </View>
            </View>
            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>{t('avgTicket')}</Text>
                <Text style={styles.kpiValue}>
                  ${summary.latest_kpi.average_ticket?.toFixed(2) || '0.00'}
                </Text>
              </View>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>{t('profitMargin')}</Text>
                <Text style={[styles.kpiValue, { color: theme.colors.success }]}>
                  {summary.latest_kpi.profit_margin?.toFixed(1) || '0.0'}%
                </Text>
              </View>
            </View>
          </GlassCard>
        )}

        {/* Alerts */}
        {(summary?.low_stock_count > 0 || summary?.expiring_soon_count > 0) && (
          <GlassCard style={styles.alertCard}>
            <GlowText style={styles.cardTitle}>{t('alerts')}</GlowText>
            {summary?.low_stock_count > 0 && (
              <View style={styles.alert}>
                <Ionicons name="warning" size={20} color={theme.colors.warning} />
                <Text style={styles.alertText}>
                  {summary.low_stock_count} {t('productsLowStock')}
                </Text>
              </View>
            )}
            {summary?.expiring_soon_count > 0 && (
              <View style={styles.alert}>
                <Ionicons name="alert-circle" size={20} color={theme.colors.error} />
                <Text style={styles.alertText}>
                  {summary.expiring_soon_count} {t('productsExpiring')}
                </Text>
              </View>
            )}
          </GlassCard>
        )}

        {/* Company Info */}
        <GlassCard style={styles.companyCard}>
          <SatisIcon size={60} />
          <GlowText style={styles.companyName}>{t('satisName')}</GlowText>
          <Text style={styles.companyTagline}>{t('satisTagline')}</Text>
        </GlassCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerText: {
    marginLeft: theme.spacing.md,
    flex: 1,
  },
  greeting: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  name: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    marginTop: theme.spacing.xs,
  },
  logoutButton: {
    padding: theme.spacing.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: theme.spacing.sm,
    justifyContent: 'space-between',
  },
  statCard: {
    width: (width - theme.spacing.lg * 2 - theme.spacing.sm) / 2,
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  statValue: {
    fontSize: theme.fontSize.xxl,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: theme.spacing.sm,
  },
  statLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  kpiCard: {
    margin: theme.spacing.md,
  },
  cardTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    marginBottom: theme.spacing.md,
  },
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  kpiItem: {
    flex: 1,
  },
  kpiLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  kpiValue: {
    fontSize: theme.fontSize.xl,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  alertCard: {
    margin: theme.spacing.md,
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.sm,
    backgroundColor: 'rgba(255, 152, 0, 0.1)',
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.sm,
  },
  alertText: {
    marginLeft: theme.spacing.sm,
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    flex: 1,
  },
  companyCard: {
    margin: theme.spacing.md,
    alignItems: 'center',
    marginBottom: theme.spacing.xxl,
  },
  companyName: {
    fontSize: theme.fontSize.xl,
    fontWeight: 'bold',
    marginTop: theme.spacing.sm,
    letterSpacing: 2,
  },
  companyTagline: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
});