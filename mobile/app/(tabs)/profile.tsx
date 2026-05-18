import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { router } from 'expo-router';
import { getUserProfile, updateUserProfile } from '../../src/api/food';
import { logout } from '../../src/api/auth';
import { useToast } from '../../src/components/Toast';

export default function ProfileScreen() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingGoal, setSavingGoal] = useState(false);

  // Form Fields
  const [email, setEmail] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [age, setAge] = useState('');
  const [activityLevel, setActivityLevel] = useState('sedentary');
  const [goal, setGoal] = useState('maintain');
  const [dietaryRestrictions, setDietaryRestrictions] = useState<string[]>([]);
  const [dailyCalorieGoal, setDailyCalorieGoal] = useState<number>(2000);
  const [customGoal, setCustomGoal] = useState('');

  // Selector Modal States
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);

  const activityOptions = [
    { value: 'sedentary', label: 'Sedentary', desc: 'Little to no exercise, desk job' },
    { value: 'light', label: 'Lightly Active', desc: 'Light exercise/sports 1-3 days/week' },
    { value: 'moderate', label: 'Moderately Active', desc: 'Moderate exercise 3-5 days/week' },
    { value: 'active', label: 'Very Active', desc: 'Hard exercise/sports 6-7 days/week' },
    { value: 'very_active', label: 'Extra Active', desc: 'Physical job or elite athletic training' },
  ];

  const goalOptions = [
    { value: 'lose_weight', label: 'Lose Weight' },
    { value: 'maintain', label: 'Maintain' },
    { value: 'gain_muscle', label: 'Gain Muscle' },
  ];

  const dietaryOptions = [
    'Vegetarian',
    'Vegan',
    'Gluten-Free',
    'Dairy-Free',
    'Nut-Free',
    'Halal',
    'Kosher',
  ];

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await getUserProfile();
      setEmail(data.email || '');
      setHeight(data.height_cm ? String(data.height_cm) : '');
      setWeight(data.weight_kg ? String(data.weight_kg) : '');
      setAge(data.age ? String(data.age) : '');
      setActivityLevel(data.activity_level || 'sedentary');
      setGoal(data.goal || 'maintain');
      setDietaryRestrictions(data.dietary_restrictions || []);
      setDailyCalorieGoal(data.daily_calorie_goal || 2000);
      setCustomGoal(String(data.daily_calorie_goal || 2000));
    } catch (err: any) {
      console.error('Failed to fetch profile:', err);
      showToast(err.message || 'Failed to load user profile.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    // Validate
    const hNum = parseFloat(height);
    const wNum = parseFloat(weight);
    const aNum = parseInt(age);

    if (height && (isNaN(hNum) || hNum <= 0)) {
      Alert.alert('Invalid Input', 'Please enter a valid height.');
      return;
    }
    if (weight && (isNaN(wNum) || wNum <= 0)) {
      Alert.alert('Invalid Input', 'Please enter a valid weight.');
      return;
    }
    if (age && (isNaN(aNum) || aNum <= 0)) {
      Alert.alert('Invalid Input', 'Please enter a valid age.');
      return;
    }

    setSaving(true);
    try {
      const updatedProfile = await updateUserProfile({
        height_cm: height ? hNum : null,
        weight_kg: weight ? wNum : null,
        age: age ? aNum : null,
        activity_level: activityLevel,
        goal: goal,
        dietary_restrictions: dietaryRestrictions,
      });

      // Update local state with returned target
      setDailyCalorieGoal(updatedProfile.daily_calorie_goal);
      setCustomGoal(String(updatedProfile.daily_calorie_goal));
      
      showToast('Profile updated successfully!', 'success');
    } catch (err: any) {
      console.error('Failed to update profile:', err);
      showToast(err.message || 'Failed to save profile changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateCalorieGoal = async () => {
    const goalNum = parseInt(customGoal);
    if (isNaN(goalNum) || goalNum < 500 || goalNum > 10000) {
      Alert.alert('Invalid Input', 'Calorie goal must be a number between 500 and 10,000.');
      return;
    }

    setSavingGoal(true);
    try {
      const updatedProfile = await updateUserProfile({
        daily_calorie_goal: goalNum,
      });
      setDailyCalorieGoal(updatedProfile.daily_calorie_goal);
      setCustomGoal(String(updatedProfile.daily_calorie_goal));
      showToast('Calorie goal updated successfully!', 'success');
    } catch (err: any) {
      console.error('Failed to update calorie goal:', err);
      showToast(err.message || 'Failed to update calorie goal.', 'error');
    } finally {
      setSavingGoal(false);
    }
  };

  const toggleDietaryRestriction = (restriction: string) => {
    setDietaryRestrictions((prev) =>
      prev.includes(restriction)
        ? prev.filter((r) => r !== restriction)
        : [...prev, restriction]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of FoodSnap AI?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            showToast('Logged out successfully.', 'info');
            router.replace('/login');
          },
        },
      ]
    );
  };

  // Helper to get initials
  const getUserInitial = () => {
    if (!email) return 'U';
    return email.charAt(0).toUpperCase();
  };

  // Helper to determine if all health profile fields are filled
  const areAllHealthFieldsFilled = () => {
    return height !== '' && weight !== '' && age !== '';
  };

  const getActivityLabel = () => {
    const opt = activityOptions.find((o) => o.value === activityLevel);
    return opt ? opt.label : 'Select Activity';
  };

  if (loading) {
    return (
      <View style={styles.centeredContainer}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.loadingText}>Opening profile dashboard...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* A. PROFILE HEADER */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{getUserInitial()}</Text>
          </View>
          <Text style={styles.emailText}>{email}</Text>
          <Text style={styles.brandingSubtext}>FoodSnap AI Premium Member</Text>
        </View>

        {/* B. HEALTH PROFILE SECTION */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Health Profile</Text>

          {/* Height Input */}
          <View style={styles.inputRow}>
            <Text style={styles.rowLabel}>Height</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.rowInput}
                value={height}
                onChangeText={setHeight}
                placeholder="---"
                keyboardType="numeric"
                maxLength={5}
              />
              <Text style={styles.rowUnit}>cm</Text>
            </View>
          </View>

          {/* Weight Input */}
          <View style={styles.inputRow}>
            <Text style={styles.rowLabel}>Weight</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.rowInput}
                value={weight}
                onChangeText={setWeight}
                placeholder="---"
                keyboardType="numeric"
                maxLength={5}
              />
              <Text style={styles.rowUnit}>kg</Text>
            </View>
          </View>

          {/* Age Input */}
          <View style={styles.inputRow}>
            <Text style={styles.rowLabel}>Age</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.rowInput}
                value={age}
                onChangeText={setAge}
                placeholder="---"
                keyboardType="numeric"
                maxLength={3}
              />
              <Text style={styles.rowUnit}>years</Text>
            </View>
          </View>

          {/* Goal Selector */}
          <View style={styles.sectionDivider} />
          <Text style={styles.innerSectionTitle}>Weight Goal</Text>
          <View style={styles.goalPillsRow}>
            {goalOptions.map((opt) => {
              const isSelected = goal === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.goalPill,
                    isSelected && styles.goalPillSelected,
                  ]}
                  onPress={() => setGoal(opt.value)}
                >
                  <Text style={[styles.goalPillText, isSelected && styles.goalPillTextSelected]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Activity Selector Row */}
          <View style={styles.sectionDivider} />
          <TouchableOpacity
            style={styles.selectRow}
            onPress={() => setIsActivityModalOpen(true)}
          >
            <Text style={styles.rowLabel}>Activity Level</Text>
            <View style={styles.selectBadge}>
              <Text style={styles.selectBadgeText}>{getActivityLabel()}</Text>
              <Text style={styles.selectArrow}>▾</Text>
            </View>
          </TouchableOpacity>

          {/* Save Profile Button */}
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveProfile}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.saveButtonText}>Save Profile Settings</Text>
            )}
          </TouchableOpacity>

          {/* TDEE Auto target banner */}
          {areAllHealthFieldsFilled() && (
            <View style={styles.autoCalculatedBanner}>
              <Text style={styles.bannerIcon}>🎯</Text>
              <View style={styles.bannerTextContent}>
                <Text style={styles.bannerTitle}>Auto Target TDEE Locked</Text>
                <Text style={styles.bannerText}>
                  Your recommended daily intake has been recalculated to <Text style={{ fontWeight: 'bold' }}>{dailyCalorieGoal.toLocaleString()} cal</Text> based on the Mifflin-St Jeor formula.
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* C. DAILY CALORIE GOAL MANUAL UPDATE */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Target Override</Text>
          <Text style={styles.goalTargetBannerText}>
            Current Target: <Text style={{ fontWeight: 'bold', color: '#2E7D32' }}>{dailyCalorieGoal.toLocaleString()} cal</Text>
          </Text>
          
          <View style={styles.manualOverrideRow}>
            <TextInput
              style={styles.manualInput}
              value={customGoal}
              onChangeText={setCustomGoal}
              keyboardType="numeric"
              maxLength={5}
              placeholder="e.g. 2000"
            />
            <TouchableOpacity
              style={styles.manualBtn}
              onPress={handleUpdateCalorieGoal}
              disabled={savingGoal}
            >
              {savingGoal ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.manualBtnText}>Update</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* D. DIETARY RESTRICTIONS */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Dietary Restrictions</Text>
          <Text style={styles.chipIntroText}>Select allergens or preferences to sync with your AI models:</Text>
          <View style={styles.chipsContainer}>
            {dietaryOptions.map((opt) => {
              const isSelected = dietaryRestrictions.includes(opt);
              return (
                <TouchableOpacity
                  key={opt}
                  style={[
                    styles.chip,
                    isSelected && styles.chipSelected,
                  ]}
                  onPress={() => toggleDietaryRestriction(opt)}
                >
                  <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* E. APP INFO */}
        <View style={styles.appInfoContainer}>
          <Text style={styles.appVersion}>FoodSnap AI v0.1.0</Text>
          <Text style={styles.appCredit}>Powered by Google Gemini 1.5 Flash + USDA FoodData</Text>
          <Text style={styles.companyCredit}>A WeCode Innovation</Text>
        </View>

        {/* F. LOGOUT BUTTON */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Log Out</Text>
        </TouchableOpacity>

        {/* Spacing */}
        <View style={{ height: 40 }} />

      </ScrollView>

      {/* ACTIVITY LEVEL MODAL */}
      <Modal
        visible={isActivityModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsActivityModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Activity Level</Text>
            
            {activityOptions.map((opt) => {
              const isSelected = activityLevel === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.modalOptionCard,
                    isSelected && styles.modalOptionCardSelected,
                  ]}
                  onPress={() => {
                    setActivityLevel(opt.value);
                    setIsActivityModalOpen(false);
                  }}
                >
                  <View style={styles.modalOptionHeader}>
                    <Text style={[styles.modalOptionLabel, isSelected && styles.modalOptionSelectedText]}>
                      {opt.label}
                    </Text>
                    {isSelected && <Text style={styles.checkIcon}>✓</Text>}
                  </View>
                  <Text style={[styles.modalOptionDesc, isSelected && styles.modalOptionSelectedText]}>
                    {opt.desc}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setIsActivityModalOpen(false)}
            >
              <Text style={styles.modalCloseBtnText}>Close</Text>
            </TouchableOpacity>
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
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
    fontWeight: '500',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#eeeeee',
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2E7D32',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  avatarText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  emailText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginTop: 12,
  },
  brandingSubtext: {
    fontSize: 12,
    color: '#666666',
    marginTop: 2,
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 16,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#333333',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowInput: {
    width: 60,
    textAlign: 'right',
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1A1A1A',
    paddingVertical: 4,
  },
  rowUnit: {
    fontSize: 13,
    color: '#888888',
    marginLeft: 6,
    width: 40,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 16,
  },
  innerSectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 12,
  },
  goalPillsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  goalPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F5F5F5',
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalPillSelected: {
    backgroundColor: '#2E7D32',
  },
  goalPillText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#666666',
  },
  goalPillTextSelected: {
    color: '#ffffff',
  },
  selectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  selectBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  selectBadgeText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#333333',
    marginRight: 6,
  },
  selectArrow: {
    fontSize: 14,
    color: '#888888',
    fontWeight: 'bold',
  },
  saveButton: {
    backgroundColor: '#2E7D32',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  autoCalculatedBanner: {
    flexDirection: 'row',
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 12,
    marginTop: 20,
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  bannerIcon: {
    fontSize: 18,
    marginRight: 8,
    marginTop: 2,
  },
  bannerTextContent: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 2,
  },
  bannerText: {
    fontSize: 12,
    color: '#388E3C',
    lineHeight: 16,
  },
  goalTargetBannerText: {
    fontSize: 15,
    color: '#444',
    marginBottom: 16,
  },
  manualOverrideRow: {
    flexDirection: 'row',
  },
  manualInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    marginRight: 10,
    fontWeight: '500',
  },
  manualBtn: {
    backgroundColor: '#2E7D32',
    paddingHorizontal: 16,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 80,
  },
  manualBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  chipIntroText: {
    fontSize: 13,
    color: '#666666',
    marginBottom: 12,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  chipSelected: {
    backgroundColor: '#E8F5E9',
    borderColor: '#C8E6C9',
  },
  chipText: {
    fontSize: 13,
    color: '#666666',
    fontWeight: '500',
  },
  chipTextSelected: {
    color: '#2E7D32',
    fontWeight: 'bold',
  },
  appInfoContainer: {
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 10,
  },
  appVersion: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
  },
  appCredit: {
    fontSize: 11,
    color: '#888888',
    marginTop: 4,
    textAlign: 'center',
  },
  companyCredit: {
    fontSize: 11,
    color: '#888888',
    marginTop: 2,
    fontWeight: '500',
  },
  logoutButton: {
    marginHorizontal: 16,
    marginTop: 20,
    borderRadius: 12,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: '#D32F2F',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  logoutButtonText: {
    color: '#D32F2F',
    fontSize: 15,
    fontWeight: 'bold',
  },
  // MODAL STYLING
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalOptionCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eeeeee',
    padding: 14,
    marginBottom: 10,
    backgroundColor: '#F9F9F9',
  },
  modalOptionCardSelected: {
    borderColor: '#2E7D32',
    backgroundColor: '#E8F5E9',
  },
  modalOptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalOptionLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333333',
  },
  checkIcon: {
    fontSize: 16,
    color: '#2E7D32',
    fontWeight: 'bold',
  },
  modalOptionDesc: {
    fontSize: 12,
    color: '#666666',
    marginTop: 4,
  },
  modalOptionSelectedText: {
    color: '#2E7D32',
  },
  modalCloseBtn: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  modalCloseBtnText: {
    color: '#333333',
    fontWeight: 'bold',
    fontSize: 15,
  },
});
