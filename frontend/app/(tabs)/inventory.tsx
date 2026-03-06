import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, Camera } from 'expo-camera';
import { theme } from '../../utils/theme';
import { GlassCard } from '../../components/GlassCard';
import { Button } from '../../components/Button';
import Constants from 'expo-constants';

export default function InventoryScreen() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [scannerVisible, setScannerVisible] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const backendUrl = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

  const [formData, setFormData] = useState({
    name: '',
    barcode: '',
    category: '',
    quantity: '',
    unit: '',
    purchase_price: '',
    sale_price: '',
    expiration_date: '',
    min_stock_level: '',
    supplier: '',
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${backendUrl}/api/products`, {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setProducts(data);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const requestCameraPermission = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasPermission(status === 'granted');
    if (status === 'granted') {
      setScannerVisible(true);
    } else {
      Alert.alert('Permission Denied', 'Camera permission is required to scan barcodes');
    }
  };

  const handleBarCodeScanned = async ({ type, data }: any) => {
    setScannerVisible(false);
    setFormData({ ...formData, barcode: data });
    
    // Try to find existing product with this barcode
    try {
      const response = await fetch(`${backendUrl}/api/products/barcode/${data}`, {
        credentials: 'include',
      });
      if (response.ok) {
        const product = await response.json();
        setEditingProduct(product);
        setFormData({
          name: product.name,
          barcode: product.barcode || '',
          category: product.category,
          quantity: product.quantity.toString(),
          unit: product.unit,
          purchase_price: product.purchase_price.toString(),
          sale_price: product.sale_price?.toString() || '',
          expiration_date: product.expiration_date || '',
          min_stock_level: product.min_stock_level?.toString() || '0',
          supplier: product.supplier || '',
        });
        setModalVisible(true);
      } else {
        // New product
        setModalVisible(true);
      }
    } catch (error) {
      setModalVisible(true);
    }
  };

  const handleSave = async () => {
    try {
      const productData = {
        ...formData,
        quantity: parseFloat(formData.quantity) || 0,
        purchase_price: parseFloat(formData.purchase_price) || 0,
        sale_price: formData.sale_price ? parseFloat(formData.sale_price) : null,
        min_stock_level: parseFloat(formData.min_stock_level) || 0,
      };

      let response;
      if (editingProduct) {
        response = await fetch(`${backendUrl}/api/products/${editingProduct.product_id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(productData),
        });
      } else {
        response = await fetch(`${backendUrl}/api/products`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(productData),
        });
      }

      if (response.ok) {
        setModalVisible(false);
        resetForm();
        fetchProducts();
      } else {
        Alert.alert('Error', 'Failed to save product');
      }
    } catch (error) {
      console.error('Error saving product:', error);
      Alert.alert('Error', 'Failed to save product');
    }
  };

  const handleDelete = async (productId: string) => {
    Alert.alert(
      'Delete Product',
      'Are you sure you want to delete this product?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${backendUrl}/api/products/${productId}`, {
                method: 'DELETE',
                credentials: 'include',
              });
              if (response.ok) {
                fetchProducts();
              }
            } catch (error) {
              console.error('Error deleting product:', error);
            }
          },
        },
      ]
    );
  };

  const resetForm = () => {
    setFormData({
      name: '',
      barcode: '',
      category: '',
      quantity: '',
      unit: '',
      purchase_price: '',
      sale_price: '',
      expiration_date: '',
      min_stock_level: '',
      supplier: '',
    });
    setEditingProduct(null);
  };

  const openAddModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderProduct = ({ item }: any) => {
    const isLowStock = item.quantity <= item.min_stock_level;
    const isExpiring = item.expiration_date && 
      new Date(item.expiration_date) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    return (
      <GlassCard style={styles.productCard}>
        <View style={styles.productHeader}>
          <View style={styles.productInfo}>
            <Text style={styles.productName}>{item.name}</Text>
            <Text style={styles.productCategory}>{item.category}</Text>
          </View>
          <View style={styles.productActions}>
            <TouchableOpacity
              onPress={() => {
                setEditingProduct(item);
                setFormData({
                  name: item.name,
                  barcode: item.barcode || '',
                  category: item.category,
                  quantity: item.quantity.toString(),
                  unit: item.unit,
                  purchase_price: item.purchase_price.toString(),
                  sale_price: item.sale_price?.toString() || '',
                  expiration_date: item.expiration_date || '',
                  min_stock_level: item.min_stock_level?.toString() || '0',
                  supplier: item.supplier || '',
                });
                setModalVisible(true);
              }}
            >
              <Ionicons name="create-outline" size={24} color={theme.colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item.product_id)}>
              <Ionicons name="trash-outline" size={24} color={theme.colors.error} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.productDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Quantity:</Text>
            <Text style={[styles.detailValue, isLowStock && styles.lowStock]}>
              {item.quantity} {item.unit}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Price:</Text>
            <Text style={styles.detailValue}>${item.purchase_price}</Text>
          </View>
          {item.expiration_date && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Expires:</Text>
              <Text style={[styles.detailValue, isExpiring && styles.expiring]}>
                {new Date(item.expiration_date).toLocaleDateString()}
              </Text>
            </View>
          )}
        </View>

        {(isLowStock || isExpiring) && (
          <View style={styles.alerts}>
            {isLowStock && (
              <View style={styles.alertBadge}>
                <Ionicons name="warning" size={14} color={theme.colors.warning} />
                <Text style={styles.alertText}>Low Stock</Text>
              </View>
            )}
            {isExpiring && (
              <View style={[styles.alertBadge, { backgroundColor: 'rgba(244, 67, 54, 0.1)' }]}>
                <Ionicons name="time" size={14} color={theme.colors.error} />
                <Text style={styles.alertText}>Expiring Soon</Text>
              </View>
            )}
          </View>
        )}
      </GlassCard>
    );
  };

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={theme.colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search products..."
          placeholderTextColor={theme.colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionButton} onPress={openAddModal}>
          <Ionicons name="add-circle" size={24} color={theme.colors.primary} />
          <Text style={styles.actionText}>Add Product</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={requestCameraPermission}>
          <Ionicons name="barcode" size={24} color={theme.colors.secondary} />
          <Text style={styles.actionText}>Scan Barcode</Text>
        </TouchableOpacity>
      </View>

      {/* Products List */}
      <FlatList
        data={filteredProducts}
        renderItem={renderProduct}
        keyExtractor={(item) => item.product_id}
        contentContainerStyle={styles.list}
        refreshing={loading}
        onRefresh={fetchProducts}
      />

      {/* Add/Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingProduct ? 'Edit Product' : 'Add Product'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setModalVisible(false);
                  resetForm();
                }}
              >
                <Ionicons name="close" size={28} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <Text style={styles.inputLabel}>Name *</Text>
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholder="Product name"
                placeholderTextColor={theme.colors.textSecondary}
              />

              <Text style={styles.inputLabel}>Barcode</Text>
              <TextInput
                style={styles.input}
                value={formData.barcode}
                onChangeText={(text) => setFormData({ ...formData, barcode: text })}
                placeholder="Barcode (optional)"
                placeholderTextColor={theme.colors.textSecondary}
              />

              <Text style={styles.inputLabel}>Category *</Text>
              <TextInput
                style={styles.input}
                value={formData.category}
                onChangeText={(text) => setFormData({ ...formData, category: text })}
                placeholder="e.g., Beverages, Food, etc."
                placeholderTextColor={theme.colors.textSecondary}
              />

              <View style={styles.row}>
                <View style={styles.halfInput}>
                  <Text style={styles.inputLabel}>Quantity *</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.quantity}
                    onChangeText={(text) => setFormData({ ...formData, quantity: text })}
                    placeholder="0"
                    keyboardType="numeric"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>
                <View style={styles.halfInput}>
                  <Text style={styles.inputLabel}>Unit *</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.unit}
                    onChangeText={(text) => setFormData({ ...formData, unit: text })}
                    placeholder="kg, L, units"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>
              </View>

              <View style={styles.row}>
                <View style={styles.halfInput}>
                  <Text style={styles.inputLabel}>Purchase Price *</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.purchase_price}
                    onChangeText={(text) => setFormData({ ...formData, purchase_price: text })}
                    placeholder="0.00"
                    keyboardType="numeric"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>
                <View style={styles.halfInput}>
                  <Text style={styles.inputLabel}>Sale Price</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.sale_price}
                    onChangeText={(text) => setFormData({ ...formData, sale_price: text })}
                    placeholder="0.00"
                    keyboardType="numeric"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Expiration Date</Text>
              <TextInput
                style={styles.input}
                value={formData.expiration_date}
                onChangeText={(text) => setFormData({ ...formData, expiration_date: text })}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={theme.colors.textSecondary}
              />

              <Text style={styles.inputLabel}>Min Stock Level</Text>
              <TextInput
                style={styles.input}
                value={formData.min_stock_level}
                onChangeText={(text) => setFormData({ ...formData, min_stock_level: text })}
                placeholder="0"
                keyboardType="numeric"
                placeholderTextColor={theme.colors.textSecondary}
              />

              <Text style={styles.inputLabel}>Supplier</Text>
              <TextInput
                style={styles.input}
                value={formData.supplier}
                onChangeText={(text) => setFormData({ ...formData, supplier: text })}
                placeholder="Supplier name"
                placeholderTextColor={theme.colors.textSecondary}
              />

              <Button title="Save Product" onPress={handleSave} style={styles.saveButton} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Barcode Scanner Modal */}
      <Modal visible={scannerVisible} animationType="slide">
        <View style={styles.scannerContainer}>
          {hasPermission === null && (
            <Text style={styles.scannerText}>Requesting camera permission...</Text>
          )}
          {hasPermission === false && (
            <Text style={styles.scannerText}>No access to camera</Text>
          )}
          {hasPermission && (
            <CameraView
              onBarcodeScanned={handleBarCodeScanned}
              barcodeScannerSettings={{
                barcodeTypes: ["qr", "ean13", "ean8", "upc_a", "upc_e", "code128", "code39"],
              }}
              style={StyleSheet.absoluteFillObject}
            />
          )}
          <View style={styles.scannerOverlay}>
            <Text style={styles.scannerText}>Scan a barcode</Text>
            <Button
              title="Cancel"
              onPress={() => setScannerVisible(false)}
              variant="outline"
              style={styles.cancelButton}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    margin: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
  },
  searchInput: {
    flex: 1,
    marginLeft: theme.spacing.sm,
    color: theme.colors.text,
    fontSize: theme.fontSize.md,
  },
  actions: {
    flexDirection: 'row',
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.glass,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
  },
  actionText: {
    marginLeft: theme.spacing.sm,
    color: theme.colors.text,
    fontSize: theme.fontSize.sm,
  },
  list: {
    padding: theme.spacing.md,
  },
  productCard: {
    marginBottom: theme.spacing.md,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  productCategory: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  productActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  productDetails: {
    marginTop: theme.spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  detailLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  detailValue: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    fontWeight: '500',
  },
  lowStock: {
    color: theme.colors.warning,
  },
  expiring: {
    color: theme.colors.error,
  },
  alerts: {
    flexDirection: 'row',
    marginTop: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  alertBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    backgroundColor: 'rgba(255, 152, 0, 0.1)',
    borderRadius: theme.borderRadius.sm,
  },
  alertText: {
    marginLeft: 4,
    fontSize: 12,
    color: theme.colors.text,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    maxHeight: '90%',
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.glassBorder,
  },
  modalTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  modalScroll: {
    padding: theme.spacing.lg,
  },
  inputLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
    marginTop: theme.spacing.sm,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.text,
    fontSize: theme.fontSize.md,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  halfInput: {
    flex: 1,
  },
  saveButton: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  scannerContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scannerOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: theme.spacing.xl,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    alignItems: 'center',
  },
  scannerText: {
    fontSize: theme.fontSize.lg,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  cancelButton: {
    width: '100%',
  },
});