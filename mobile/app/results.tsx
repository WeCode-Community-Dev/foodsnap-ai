import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import MacroBar from '../src/components/MacroBar';
import { correctFoodItem, getFoodLogDetail, AnalysisResult, FoodItem } from '../src/api/food';

export default function ResultsScreen() {
  const params = useLocalSearchParams();
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [savingCorrection, setSavingCorrection] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (params.data) {
      try {
        const parsed = JSON.parse(params.data as string) as AnalysisResult;
        setAnalysis(parsed);
      } catch (err) {
        console.error('Failed to parse analysis data:', err);
        Alert.alert('Error', 'Failed to load analysis results.');
      }
    } else if (params.log_id) {
      fetchLogDetail(params.log_id as string);
    }
  }, [params.data, params.log_id]);

  async function fetchLogDetail(id: string) {
    setLoading(true);
    try {
      const data = await getFoodLogDetail(id);
      // Map FoodLogDetail to AnalysisResult
      const mapped: AnalysisResult = {
        log_id: data.id,
        image_url: data.image_url,
        meal_type: data.meal_type,
        analyzed_at: data.analyzed_at,
        items: data.items || [],
        totals: {
          calories: Math.round(data.total_calories) || 0,
          protein_g: data.total_protein_g || 0,
          fat_g: data.total_fat_g || 0,
          carbs_g: data.total_carbs_g || 0,
        },
        unmatched_items: [],
        warnings: [],
      };
      setAnalysis(mapped);
    } catch (err: any) {
      console.error('Failed to fetch log details:', err);
      Alert.alert('Error', err.message || 'Failed to load meal details from history.');
    } finally {
      setLoading(false);
    }
  }

  if (loading || !analysis) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.loadingText}>Loading results...</Text>
      </View>
    );
  }

  const { items, totals, meal_type, image_url, log_id, warnings } = analysis;

  const handleOpenEdit = (item: FoodItem) => {
    setSelectedItem(item);
    setEditName(item.name);
    setEditWeight(item.weight_grams.toString());
    setIsModalOpen(true);
  };

  const handleSaveCorrection = async () => {
    if (!selectedItem || !selectedItem.id) {
      Alert.alert('Error', 'Cannot correct an item without a valid ID.');
      return;
    }

    const weightNum = parseFloat(editWeight);
    if (!editName.trim() || isNaN(weightNum) || weightNum <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid name and portion weight.');
      return;
    }

    setSavingCorrection(true);
    try {
      // Call the API function
      await correctFoodItem(log_id, selectedItem.id, {
        name: editName,
        weight_grams: weightNum,
      });

      // Recalculate local stats locally without refetching from backend
      const oldWeight = selectedItem.weight_grams;
      const ratio = oldWeight > 0 ? weightNum / oldWeight : 1;

      const updatedItems = items.map((item) => {
        if (item.id === selectedItem.id) {
          return {
            ...item,
            name: editName,
            weight_grams: weightNum,
            calories: Math.round(item.calories * ratio),
            protein_g: Number((item.protein_g * ratio).toFixed(1)),
            fat_g: Number((item.fat_g * ratio).toFixed(1)),
            carbs_g: Number((item.carbs_g * ratio).toFixed(1)),
            is_user_corrected: true,
          };
        }
        return item;
      });

      // Recalculate Totals
      const newTotals = updatedItems.reduce(
        (acc, curr) => {
          acc.calories += curr.calories;
          acc.protein_g += curr.protein_g;
          acc.fat_g += curr.fat_g;
          acc.carbs_g += curr.carbs_g;
          return acc;
        },
        { calories: 0, protein_g: 0, fat_g: 0, carbs_g: 0 }
      );

      // Round protein/fat/carbs values to 1 decimal place
      newTotals.protein_g = Number(newTotals.protein_g.toFixed(1));
      newTotals.fat_g = Number(newTotals.fat_g.toFixed(1));
      newTotals.carbs_g = Number(newTotals.carbs_g.toFixed(1));

      setAnalysis({
        ...analysis,
        items: updatedItems,
        totals: newTotals,
      });

      setIsModalOpen(false);
      setSelectedItem(null);
    } catch (error: any) {
      Alert.alert('Correction Failed', error.message || 'Failed to save correction.');
    } finally {
      setSavingCorrection(false);
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence > 0.7) return '#4CAF50'; // Green
    if (confidence >= 0.3) return '#FFC107'; // Yellow/Orange
    return '#F44336'; // Red
  };

  const allItemsUnmatched = items.length > 0 && items.every((i) => !i.matched);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Meal Analysis</Text>
        <View style={styles.mealBadge}>
          <Text style={styles.mealBadgeText}>
            {meal_type.charAt(0).toUpperCase() + meal_type.slice(1)}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Food Image */}
        {image_url ? (
          <Image source={{ uri: image_url }} style={styles.foodImage} />
        ) : (
          <View style={[styles.foodImage, styles.placeholderImage]}>
            <Text style={{ fontSize: 32 }}>🥗</Text>
          </View>
        )}

        {/* Calorie summary card */}
        <View style={styles.summaryCard}>
          <Text style={styles.calorieNumber}>{totals.calories}</Text>
          <Text style={styles.calorieLabel}>calories</Text>
          
          <MacroBar
            protein={totals.protein_g}
            fat={totals.fat_g}
            carbs={totals.carbs_g}
          />
        </View>

        {/* Warnings Section */}
        {warnings && warnings.length > 0 && (
          <View style={styles.warningCard}>
            <Text style={styles.warningIcon}>⚠️</Text>
            <View style={styles.warningTextContainer}>
              {warnings.map((warning, idx) => (
                <Text key={idx} style={styles.warningText}>
                  {warning}
                </Text>
              ))}
            </View>
          </View>
        )}

        {/* All items unmatched edge case */}
        {allItemsUnmatched && (
          <View style={styles.infoCard}>
            <Text style={styles.infoIcon}>💡</Text>
            <Text style={styles.infoText}>
              Food items were identified but nutrition data couldn't be found automatically. You can manually correct the names to trigger lookups.
            </Text>
          </View>
        )}

        {/* Detected Items List */}
        <View style={styles.sectionHeaderContainer}>
          <Text style={styles.sectionTitle}>Detected Items ({items.length})</Text>
        </View>

        {items.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyText}>
              No food items detected. Try taking a clearer photo with better lighting.
            </Text>
          </View>
        ) : (
          items.map((item, index) => (
            <TouchableOpacity
              key={item.id || index}
              style={styles.itemCard}
              onPress={() => handleOpenEdit(item)}
              activeOpacity={0.7}
            >
              <View style={styles.itemLeft}>
                <View style={styles.itemNameRow}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  {!item.matched && (
                    <Text style={styles.unmatchedBadge}>
                      ⚠️
                    </Text>
                  )}
                </View>
                <Text style={styles.itemWeight}>{item.weight_grams}g portion</Text>
                
                {/* Confidence indicator */}
                <View style={styles.confidenceRow}>
                  <View
                    style={[
                      styles.confidenceDot,
                      { backgroundColor: getConfidenceColor(item.confidence) },
                    ]}
                  />
                  <Text style={styles.confidenceText}>
                    {(item.confidence * 100).toFixed(0)}% match confidence
                  </Text>
                  {item.is_user_corrected && (
                    <Text style={styles.correctedBadge}>• Corrected</Text>
                  )}
                </View>
              </View>

              <View style={styles.itemRight}>
                <Text style={styles.itemCalories}>{item.calories}</Text>
                <Text style={styles.itemCalLabel}>kcal</Text>
              </View>
            </TouchableOpacity>
          ))
        )}

        {/* Bottom Done Button */}
        <TouchableOpacity
          style={styles.doneButton}
          onPress={() => {
            if (params.log_id) {
              router.back();
            } else {
              // Success navigation back to history log
              Alert.alert('Saved!', 'Meal successfully logged into your health dashboard.', [
                {
                  text: 'OK',
                  onPress: () => router.replace('/(tabs)/history'),
                },
              ]);
            }
          }}
        >
          <Text style={styles.doneButtonText}>
            {params.log_id ? 'Back to History' : 'Done — Go to History'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Edit modal */}
      <Modal
        visible={isModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Food Portion</Text>
            
            <Text style={styles.inputLabel}>Food Item Name</Text>
            <TextInput
              style={styles.textInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="e.g. Grilled Chicken Breast"
            />

            <Text style={styles.inputLabel}>Portion Weight (grams)</Text>
            <TextInput
              style={styles.textInput}
              value={editWeight}
              onChangeText={setEditWeight}
              keyboardType="numeric"
              placeholder="e.g. 150"
            />

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setIsModalOpen(false)}
                disabled={savingCorrection}
              >
                <Text style={styles.modalCancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalSaveButton}
                onPress={handleSaveCorrection}
                disabled={savingCorrection}
              >
                {savingCorrection ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalSaveButtonText}>Save Correction</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
  header: {
    height: 60,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    padding: 8,
  },
  backArrow: {
    fontSize: 24,
    color: '#333',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  mealBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  mealBadgeText: {
    color: '#2E7D32',
    fontSize: 12,
    fontWeight: 'bold',
  },
  scrollContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  foodImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
  },
  placeholderImage: {
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 16,
  },
  calorieNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  calorieLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: -4,
    marginBottom: 8,
  },
  warningCard: {
    backgroundColor: '#FFFDE7',
    borderWidth: 1,
    borderColor: '#FFF59D',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  warningIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  warningTextContainer: {
    flex: 1,
  },
  warningText: {
    color: '#F57F17',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  infoCard: {
    backgroundColor: '#E3F2FD',
    borderWidth: 1,
    borderColor: '#90CAF9',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  infoText: {
    color: '#0D47A1',
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
  sectionHeaderContainer: {
    marginBottom: 10,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  emptyContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  emptyText: {
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  itemLeft: {
    flex: 1,
  },
  itemNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 6,
  },
  unmatchedBadge: {
    fontSize: 14,
  },
  itemWeight: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  confidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  confidenceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  confidenceText: {
    fontSize: 11,
    color: '#888',
  },
  correctedBadge: {
    fontSize: 11,
    color: '#2E7D32',
    fontWeight: 'bold',
    marginLeft: 6,
  },
  itemRight: {
    alignItems: 'flex-end',
    marginLeft: 10,
  },
  itemCalories: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  itemCalLabel: {
    fontSize: 10,
    color: '#666',
    marginTop: -2,
  },
  doneButton: {
    backgroundColor: '#2E7D32',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  doneButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
    fontWeight: '500',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    marginBottom: 16,
  },
  modalButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    alignItems: 'center',
    marginRight: 8,
  },
  modalCancelButtonText: {
    color: '#666',
    fontSize: 15,
    fontWeight: 'bold',
  },
  modalSaveButton: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#2E7D32',
    alignItems: 'center',
    marginLeft: 8,
  },
  modalSaveButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
