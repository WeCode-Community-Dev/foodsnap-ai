import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  Dimensions,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import MacroBar from '../../src/components/MacroBar';
import {
  getStats,
  getUserProfile,
  getFoodLogs,
  getWeeklyCheckin,
  DailyStats,
  FoodLog,
  WeeklyCheckin,
} from '../../src/api/food';
import { useToast } from '../../src/components/Toast';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState<DailyStats[]>([]);
  const [todayMeals, setTodayMeals] = useState<FoodLog[]>([]);
  const [weeklyCheckin, setWeeklyCheckin] = useState<WeeklyCheckin | null>(null);

  const getLocalDateString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const loadData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    const todayStr = getLocalDateString();
    
    try {
      const [profileData, statsData, logsData, checkinData] = await Promise.all([
        getUserProfile(),
        getStats('week'),
        getFoodLogs(1, todayStr),
        getWeeklyCheckin(),
      ]);

      setProfile(profileData);
      setStats(statsData);
      setTodayMeals(logsData.logs || []);
      setWeeklyCheckin(checkinData);
    } catch (err: any) {
      console.error('Dashboard failed to load:', err);
      showToast(err.message || 'Failed to fetch dashboard data.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Re-fetch data whenever this tab is focused (e.g. after adding a meal or saving profile)
  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData(true);
  };

  // Date & Greeting Helpers
  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const getFormattedDate = () => {
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    };
    return new Date().toLocaleDateString('en-US', options);
  };

  const formatMealTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      let hours = date.getHours();
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      return `${hours}:${minutes} ${ampm}`;
    } catch (err) {
      return '12:00 PM';
    }
  };

  // Streak calculations
  const calculateStreak = (statsData: DailyStats[]) => {
    if (!statsData || statsData.length === 0) return 0;
    const reversed = [...statsData].reverse();
    let streak = 0;
    
    for (let i = 0; i < reversed.length; i++) {
      const day = reversed[i];
      if (day.meal_count > 0) {
        streak++;
      } else {
        if (i === 0) {
          // If today has no meals, the streak is still alive if yesterday had meals
          continue;
        } else {
          break;
        }
      }
    }
    return streak;
  };

  // UI calculations
  const todayStr = getLocalDateString();
  const todayStats = stats.find((s) => s.date === todayStr);

  const calorieGoal = profile?.daily_calorie_goal || 2000;
  const consumedCalories = todayStats ? Math.round(todayStats.total_calories) : 0;
  const protein = todayStats ? todayStats.total_protein_g : 0;
  const fat = todayStats ? todayStats.total_fat_g : 0;
  const carbs = todayStats ? todayStats.total_carbs_g : 0;

  const progress = calorieGoal > 0 ? Math.min(1.2, consumedCalories / calorieGoal) : 0;

  const getProgressColor = (p: number) => {
    if (p > 1.0) return '#D32F2F'; // Red (Over goal)
    if (p >= 0.85) return '#FF9800'; // Orange (Close)
    return '#2E7D32'; // Green (Under/Good)
  };

  // Insight Background Helper
  const getWeeklyInsightColor = (status: string) => {
    switch (status) {
      case 'on_track':
        return { bg: '#E8F5E9', text: '#2E7D32', border: '#C8E6C9' };
      case 'over_goal':
        return { bg: '#FFF3E0', text: '#E65100', border: '#FFE0B2' };
      case 'under_goal':
        return { bg: '#E3F2FD', text: '#0D47A1', border: '#BBDEFB' };
      default:
        return { bg: '#F5F5F5', text: '#666666', border: '#E0E0E0' };
    }
  };

  const streak = calculateStreak(stats);
  const avgCal = stats.length > 0 
    ? Math.round(stats.reduce((sum, d) => sum + d.total_calories, 0) / stats.length)
    : 0;

  const weeklyInsightStyle = weeklyCheckin 
    ? getWeeklyInsightColor(weeklyCheckin.status)
    : { bg: '#F5F5F5', text: '#666666', border: '#E0E0E0' };

  if (loading && !refreshing) {
    return (
      <View style={styles.centeredContainer}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.loadingText}>Assembling your dashboard...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2E7D32']} />
        }
      >
        {/* A. GREETING HEADER */}
        <View style={styles.header}>
          <Text style={styles.greeting}>{getGreeting()},</Text>
          <Text style={styles.date}>{getFormattedDate()}</Text>
        </View>

        {/* B. TODAY'S CALORIE CARD */}
        <View style={styles.calorieCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Calorie Intake</Text>
            <View style={[styles.badge, { backgroundColor: getProgressColor(progress) + '15' }]}>
              <Text style={[styles.badgeText, { color: getProgressColor(progress) }]}>
                {progress > 1 ? 'Target Exceeded' : progress >= 0.85 ? 'Almost There' : 'On Track'}
              </Text>
            </View>
          </View>

          {/* Progress Indicator */}
          <View style={styles.progressContainer}>
            <View style={styles.calorieInfo}>
              <Text style={styles.consumedNumber}>{consumedCalories.toLocaleString()}</Text>
              <Text style={styles.goalText}>of {calorieGoal.toLocaleString()} cal goal</Text>
            </View>

            {/* Custom Premium Progress Bar */}
            <View style={styles.progressBarContainer}>
              <View style={styles.progressBarTrack}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      width: `${Math.min(100, progress * 100)}%`,
                      backgroundColor: getProgressColor(progress),
                    },
                  ]}
                />
              </View>
            </View>
          </View>

          {/* Macros Bar */}
          <MacroBar protein={protein} fat={fat} carbs={carbs} />
        </View>

        {/* C. TODAY'S MEALS LIST */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Meals</Text>
          <View style={styles.mealCountBadge}>
            <Text style={styles.mealCountText}>{todayMeals.length}</Text>
          </View>
        </View>

        {todayMeals.length === 0 ? (
          <View style={styles.emptyMealsCard}>
            <View style={styles.emptyIconCircle}>
              <Text style={styles.emptyIcon}>📸</Text>
            </View>
            <Text style={styles.emptyText}>No meals logged yet today.</Text>
            <Text style={styles.emptySubtext}>Tap the Camera below to snap your first meal!</Text>
            <TouchableOpacity
              style={styles.emptyActionButton}
              onPress={() => router.push('/(tabs)/camera')}
            >
              <Text style={styles.emptyActionText}>Open Camera</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.mealsContainer}>
            {todayMeals.map((meal) => (
              <TouchableOpacity
                key={meal.id}
                style={styles.mealCard}
                onPress={() => router.push({ pathname: '/results', params: { log_id: meal.id } })}
              >
                <View style={styles.mealLeft}>
                  {meal.image_url ? (
                    <Image source={{ uri: meal.image_url }} style={styles.mealThumbnail} />
                  ) : (
                    <View style={styles.mealPlaceholder}>
                      <Text style={{ fontSize: 16 }}>🥗</Text>
                    </View>
                  )}
                  <View style={styles.mealDetails}>
                    <Text style={styles.mealType}>
                      {meal.meal_type.charAt(0).toUpperCase() + meal.meal_type.slice(1)}
                    </Text>
                    <Text style={styles.mealTime}>{formatMealTime(meal.analyzed_at)}</Text>
                  </View>
                </View>
                <View style={styles.mealRight}>
                  <Text style={styles.mealCalories}>{Math.round(meal.total_calories)}</Text>
                  <Text style={styles.mealCalLabel}>cal</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* D. WEEKLY INSIGHT CARD */}
        {weeklyCheckin && (
          <View
            style={[
              styles.insightCard,
              {
                backgroundColor: weeklyInsightStyle.bg,
                borderColor: weeklyInsightStyle.border,
              },
            ]}
          >
            <View style={styles.insightHeader}>
              <Text style={[styles.insightTitle, { color: weeklyInsightStyle.text }]}>
                Weekly Checklist Summary
              </Text>
              <Text style={[styles.insightStatusBadge, { color: weeklyInsightStyle.text }]}>
                {weeklyCheckin.status.replace('_', ' ').toUpperCase()}
              </Text>
            </View>
            <Text style={styles.insightStats}>
              This week: avg <Text style={{ fontWeight: 'bold' }}>{Math.round(weeklyCheckin.average_daily_calories)} cal/day</Text> • {weeklyCheckin.days_logged} days logged
            </Text>
            <View style={styles.insightDivider} />
            <Text style={styles.insightMessage}>{weeklyCheckin.insight}</Text>
          </View>
        )}

        {/* E. QUICK STATS ROW */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Stats</Text>
        </View>

        <View style={styles.quickStatsRow}>
          <View style={styles.quickStatCard}>
            <Text style={styles.quickStatValue}>{todayMeals.length}</Text>
            <Text style={styles.quickStatLabel}>Meals Today</Text>
          </View>
          
          <View style={styles.quickStatCard}>
            <Text style={styles.quickStatValue}>🔥 {streak}</Text>
            <Text style={styles.quickStatLabel}>Day Streak</Text>
          </View>
          
          <View style={styles.quickStatCard}>
            <Text style={styles.quickStatValue}>{avgCal}</Text>
            <Text style={styles.quickStatLabel}>Avg Cal/Day</Text>
          </View>
        </View>

        {/* Bottom spacing */}
        <View style={{ height: 40 }} />
      </ScrollView>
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
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
    fontWeight: '500',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 16,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
    letterSpacing: -0.5,
  },
  date: {
    fontSize: 14,
    color: '#666666',
    marginTop: 4,
    fontWeight: '500',
  },
  calorieCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    marginHorizontal: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  progressContainer: {
    alignItems: 'center',
    marginVertical: 10,
  },
  calorieInfo: {
    alignItems: 'center',
    marginBottom: 14,
  },
  consumedNumber: {
    fontSize: 44,
    fontWeight: '800',
    color: '#1A1A1A',
    letterSpacing: -1,
  },
  goalText: {
    fontSize: 14,
    color: '#666666',
    marginTop: 2,
    fontWeight: '500',
  },
  progressBarContainer: {
    width: '100%',
    paddingHorizontal: 10,
  },
  progressBarTrack: {
    height: 10,
    width: '100%',
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  mealCountBadge: {
    backgroundColor: '#E0E0E0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  mealCountText: {
    fontSize: 12,
    color: '#555',
    fontWeight: 'bold',
  },
  emptyMealsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    marginHorizontal: 16,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 20,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyIcon: {
    fontSize: 28,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  emptyActionButton: {
    backgroundColor: '#2E7D32',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  emptyActionText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  mealsContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  mealCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  mealLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  mealThumbnail: {
    width: 48,
    height: 48,
    borderRadius: 8,
    marginRight: 12,
  },
  mealPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#eee',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  mealDetails: {
    justifyContent: 'center',
  },
  mealType: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  mealTime: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  mealRight: {
    alignItems: 'flex-end',
    marginLeft: 10,
  },
  mealCalories: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  mealCalLabel: {
    fontSize: 10,
    color: '#888',
    marginTop: -2,
  },
  insightCard: {
    borderRadius: 16,
    marginHorizontal: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  insightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  insightTitle: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  insightStatusBadge: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  insightStats: {
    fontSize: 13,
    color: '#444444',
    marginBottom: 10,
  },
  insightDivider: {
    height: 1,
    backgroundColor: '#00000010',
    marginBottom: 10,
  },
  insightMessage: {
    fontSize: 13,
    color: '#444',
    lineHeight: 18,
    fontWeight: '500',
  },
  quickStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  quickStatCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  quickStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    textAlign: 'center',
  },
  quickStatLabel: {
    fontSize: 11,
    color: '#666666',
    marginTop: 4,
    fontWeight: '500',
    textAlign: 'center',
  },
});
