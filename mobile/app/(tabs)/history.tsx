import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { getFoodLogs, deleteFoodLog, FoodLog } from '../../src/api/food';
import { useToast } from '../../src/components/Toast';

export default function HistoryScreen() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Generate last 7 days + today
  const getLast7Days = () => {
    const days = [];
    const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayName = weekdayNames[d.getDay()];
      const dateNum = d.getDate();
      
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const fullDate = `${year}-${month}-${day}`;
      days.push({ dayName, dateNum, fullDate });
    }
    return days;
  };

  const daysList = getLast7Days();

  const fetchLogs = async (
    pageNum: number,
    dateFilter: string | null = selectedDate,
    isRefresh = false
  ) => {
    if (pageNum === 1) {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
    } else {
      setLoadingMore(true);
    }

    try {
      const res = await getFoodLogs(pageNum, dateFilter || undefined);
      const fetchedLogs = res.logs || [];
      
      if (pageNum === 1) {
        setLogs(fetchedLogs);
      } else {
        setLogs((prev) => [...prev, ...fetchedLogs]);
      }
      
      // Determine if there is another page based on current fetched count vs API page limit of 20
      setHasMore(fetchedLogs.length === 20);
      setPage(pageNum);
    } catch (err: any) {
      console.error('History failed to fetch:', err);
      showToast(err.message || 'Failed to fetch log history.', 'error');
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  };

  // Re-fetch when tab is focused
  useFocusEffect(
    useCallback(() => {
      fetchLogs(1, selectedDate);
    }, [selectedDate])
  );

  const handleSelectDate = (date: string | null) => {
    setSelectedDate(date);
  };

  const handleRefresh = () => {
    fetchLogs(1, selectedDate, true);
  };

  const handleLoadMore = () => {
    if (!loading && !loadingMore && hasMore) {
      fetchLogs(page + 1);
    }
  };

  const handleDeleteLog = (logId: string) => {
    Alert.alert(
      'Delete Food Log',
      'Are you sure you want to delete this food log? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteFoodLog(logId);
              showToast('Food log deleted successfully.', 'success');
              setLogs((prev) => prev.filter((l) => l.id !== logId));
            } catch (err: any) {
              showToast(err.message || 'Failed to delete food log.', 'error');
            }
          },
        },
      ]
    );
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

  // FlatList Render Item
  const renderLogItem = ({ item }: { item: FoodLog }) => (
    <TouchableOpacity
      style={styles.logCard}
      onPress={() => router.push({ pathname: '/results', params: { log_id: item.id } })}
      onLongPress={() => handleDeleteLog(item.id)}
      activeOpacity={0.7}
    >
      <View style={styles.cardLeft}>
        {item.image_url ? (
          <Image source={{ uri: item.image_url }} style={styles.thumbnail} />
        ) : (
          <View style={styles.placeholderThumbnail}>
            <Text style={{ fontSize: 20 }}>🥗</Text>
          </View>
        )}
        
        <View style={styles.cardDetails}>
          <View style={styles.badgeRow}>
            <View style={styles.mealBadge}>
              <Text style={styles.mealBadgeText}>
                {item.meal_type.charAt(0).toUpperCase() + item.meal_type.slice(1)}
              </Text>
            </View>
            <Text style={styles.timeText}>{formatMealTime(item.analyzed_at)}</Text>
          </View>
          <Text style={styles.itemCountText}>
            {item.item_count} {item.item_count === 1 ? 'item' : 'items'}
          </Text>
        </View>
      </View>

      <View style={styles.cardRight}>
        <Text style={styles.calorieText}>{Math.round(item.total_calories)}</Text>
        <Text style={styles.calLabel}>cal</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Food Log</Text>
      </View>

      {/* DATE SELECTOR ROW */}
      <View style={styles.dateFilterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[{ dayName: 'All', dateNum: '', fullDate: 'All' }, ...daysList]}
          keyExtractor={(item) => item.fullDate}
          renderItem={({ item }) => {
            const isAll = item.fullDate === 'All';
            const isSelected = isAll ? selectedDate === null : selectedDate === item.fullDate;
            
            return (
              <TouchableOpacity
                style={[
                  styles.dateButton,
                  isSelected && styles.dateButtonSelected,
                ]}
                onPress={() => handleSelectDate(isAll ? null : item.fullDate)}
              >
                {isAll ? (
                  <Text style={[styles.allButtonText, isSelected && styles.dateTextSelected]}>
                    All
                  </Text>
                ) : (
                  <>
                    <Text style={[styles.dateDayText, isSelected && styles.dateTextSelected]}>
                      {item.dayName}
                    </Text>
                    <Text style={[styles.dateNumberText, isSelected && styles.dateTextSelected]}>
                      {item.dateNum}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={styles.dateFilterScroll}
        />
      </View>

      {/* FOOD LOG STREAM */}
      {loading ? (
        <View style={styles.centeredContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Opening history archive...</Text>
        </View>
      ) : logs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🍽️</Text>
          <Text style={styles.emptyTitle}>No meals logged</Text>
          <Text style={styles.emptySubtitle}>
            {selectedDate 
              ? "Time to eat! Log some foods to start tracking today."
              : "Start by snapping your meals using the camera tab!"}
          </Text>
        </View>
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id}
          renderItem={renderLogItem}
          contentContainerStyle={styles.listContent}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.2}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color="#2E7D32" />
              </View>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    height: 60,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eeeeee',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  dateFilterContainer: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eeeeee',
  },
  dateFilterScroll: {
    paddingHorizontal: 16,
  },
  dateButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 50,
  },
  dateButtonSelected: {
    backgroundColor: '#2E7D32',
  },
  allButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666666',
  },
  dateDayText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#888888',
    textTransform: 'uppercase',
  },
  dateNumberText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginTop: 2,
  },
  dateTextSelected: {
    color: '#ffffff',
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingBottom: 60,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 20,
  },
  listContent: {
    padding: 16,
    paddingBottom: 30,
  },
  logCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: 10,
    marginRight: 14,
  },
  placeholderThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 10,
    backgroundColor: '#EEEEEE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  cardDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  mealBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginRight: 8,
  },
  mealBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  timeText: {
    fontSize: 12,
    color: '#888888',
  },
  itemCountText: {
    fontSize: 13,
    color: '#666666',
    fontWeight: '500',
  },
  cardRight: {
    alignItems: 'flex-end',
    marginLeft: 10,
  },
  calorieText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  calLabel: {
    fontSize: 11,
    color: '#888888',
    marginTop: -2,
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
});
