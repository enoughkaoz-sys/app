import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { theme } from '../../utils/theme';
import { GlassCard } from '../../components/GlassCard';
import { useAuth } from '../../contexts/AuthContext';
import Constants from 'expo-constants';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [clients, setClients] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const backendUrl = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

  const fetchData = async () => {
    setLoading(true);
    try {
      const [clientsRes, statsRes] = await Promise.all([
        fetch(`${backendUrl}/api/admin/clients`, { credentials: 'include' }),
        fetch(`${backendUrl}/api/admin/stats`, { credentials: 'include' }),
      ]);

      if (clientsRes.ok) {
        const clientsData = await clientsRes.json();
        setClients(clientsData);
      }

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role !== 'admin') {
      router.replace('/(tabs)/dashboard');
      return;
    }
    fetchData();
  }, [user]);

  const renderClient = ({ item }: any) => (
    <GlassCard style={styles.clientCard}>
      <View style={styles.clientHeader}>
        <View style={styles.clientAvatar}>
          <Ionicons name="person" size={32} color={theme.colors.primary} />
        </View>
        <View style={styles.clientInfo}>
          <Text style={styles.clientName}>{item.name}</Text>
          <Text style={styles.clientEmail}>{item.email}</Text>
          {item.company_name && (
            <Text style={styles.clientCompany}>{item.company_name}</Text>
          )}
        </View>
      </View>
    </GlassCard>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Admin Dashboard</Text>
          <Text style={styles.name}>{user?.name}</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={24} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={fetchData}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Stats */}
        {stats && (
          <View style={styles.statsGrid}>
            <GlassCard style={styles.statCard}>
              <Ionicons name="people" size={32} color={theme.colors.primary} />
              <Text style={styles.statValue}>{stats.total_clients}</Text>
              <Text style={styles.statLabel}>Clients</Text>
            </GlassCard>

            <GlassCard style={styles.statCard}>
              <Ionicons name="cube" size={32} color={theme.colors.secondary} />
              <Text style={styles.statValue}>{stats.total_products}</Text>
              <Text style={styles.statLabel}>Products</Text>
            </GlassCard>

            <GlassCard style={styles.statCard}>
              <Ionicons name="restaurant" size={32} color={theme.colors.success} />
              <Text style={styles.statValue}>{stats.total_recipes}</Text>
              <Text style={styles.statLabel}>Recipes</Text>
            </GlassCard>

            <GlassCard style={styles.statCard}>
              <Ionicons name="swap-horizontal" size={32} color={theme.colors.info} />
              <Text style={styles.statValue}>{stats.total_transactions}</Text>
              <Text style={styles.statLabel}>Transactions</Text>
            </GlassCard>
          </View>
        )}

        {/* Clients List */}
        <View style={styles.clientsSection}>
          <Text style={styles.sectionTitle}>Clients</Text>
          {clients.map((client) => (
            <View key={client.user_id}>
              {renderClient({ item: client })}
            </View>
          ))}
        </View>

        {/* SATIS Branding */}
        <GlassCard style={styles.brandCard}>
          <Ionicons name="analytics" size={48} color={theme.colors.primary} />
          <Text style={styles.brandName}>SATIS</Text>
          <Text style={styles.brandTagline}>Smart Analytics & Total Inventory Solutions</Text>
          <Text style={styles.brandDescription}>
            Empowering restaurants and bars with intelligent inventory management,
            real-time analytics, and AI-powered insights.
          </Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.glassBorder,
  },
  greeting: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
  },
  name: {
    fontSize: theme.fontSize.xl,
    fontWeight: 'bold',
    color: theme.colors.text,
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
    width: '48%',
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
  clientsSection: {
    padding: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  clientCard: {
    marginBottom: theme.spacing.md,
  },
  clientHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clientAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(247, 202, 201, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: theme.fontSize.md,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  clientEmail: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  clientCompany: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.primary,
    marginTop: theme.spacing.xs,
  },
  brandCard: {
    margin: theme.spacing.md,
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  brandName: {
    fontSize: theme.fontSize.xxl + 8,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginTop: theme.spacing.md,
    letterSpacing: 2,
  },
  brandTagline: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.sm,
    textAlign: 'center',
  },
  brandDescription: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
    textAlign: 'center',
    lineHeight: 20,
  },
});
