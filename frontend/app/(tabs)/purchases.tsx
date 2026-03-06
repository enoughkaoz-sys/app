import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../utils/theme';
import { GlassCard } from '../../components/GlassCard';
import { Button } from '../../components/Button';
import Constants from 'expo-constants';

export default function PurchasesScreen() {
  const [recommendations, setRecommendations] = useState<any>({ urgent: [], recommended: [], optional: [] });
  const [loading, setLoading] = useState(false);
  const backendUrl = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${backendUrl}/api/purchases/recommendations`, {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setRecommendations(data);
      }
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const renderItem = (item: any) => (
    <GlassCard key={item.product_id} style={styles.itemCard}>
      <View style={styles.itemHeader}>
        <Text style={styles.itemName}>{item.product_name}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{item.suggested_order} units</Text>
        </View>
      </View>

      <View style={styles.itemDetails}>
        <Text style={styles.detailText}>Current: {item.current_stock}</Text>
        {item.min_stock && (
          <Text style={styles.detailText}>Min: {item.min_stock}</Text>
        )}
      </View>

      <Text style={styles.reason}>{item.reason}</Text>
    </GlassCard>
  );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={fetchRecommendations}
          tintColor={theme.colors.primary}
        />
      }
    >
      <View style={styles.header}>
        <Ionicons name="cart" size={32} color={theme.colors.primary} />
        <Text style={styles.headerTitle}>Purchase Recommendations</Text>
      </View>

      {/* Urgent */}
      {recommendations.urgent.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="alert-circle" size={24} color={theme.colors.error} />
            <Text style={[styles.sectionTitle, { color: theme.colors.error }]}>Urgent</Text>
          </View>
          {recommendations.urgent.map(renderItem)}
        </View>
      )}

      {/* Recommended */}
      {recommendations.recommended.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="checkmark-circle" size={24} color={theme.colors.warning} />
            <Text style={[styles.sectionTitle, { color: theme.colors.warning }]}>Recommended</Text>
          </View>
          {recommendations.recommended.map(renderItem)}
        </View>
      )}

      {recommendations.urgent.length === 0 && recommendations.recommended.length === 0 && !loading && (
        <View style={styles.emptyState}>
          <Ionicons name="checkmark-circle-outline" size={64} color={theme.colors.success} />
          <Text style={styles.emptyText}>All stocked up!</Text>
          <Text style={styles.emptySubtext}>No urgent purchases needed</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  headerTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  section: {
    padding: theme.spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
  },
  itemCard: {
    marginBottom: theme.spacing.md,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  itemName: {
    fontSize: theme.fontSize.md,
    fontWeight: 'bold',
    color: theme.colors.text,
    flex: 1,
  },
  badge: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.sm,
  },
  badgeText: {
    fontSize: theme.fontSize.sm,
    fontWeight: 'bold',
    color: '#0A0A0F',
  },
  itemDetails: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  detailText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  reason: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    fontStyle: 'italic',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xxl,
    marginTop: theme.spacing.xxl * 2,
  },
  emptyText: {
    fontSize: theme.fontSize.lg,
    color: theme.colors.text,
    marginTop: theme.spacing.md,
  },
  emptySubtext: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
});