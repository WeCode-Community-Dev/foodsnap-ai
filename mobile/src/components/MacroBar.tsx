import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface MacroBarProps {
  protein: number;
  fat: number;
  carbs: number;
}

export default function MacroBar({ protein, fat, carbs }: MacroBarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.macroItem}>
        <View style={[styles.dot, { backgroundColor: '#2196F3' }]} />
        <View style={styles.textContainer}>
          <Text style={styles.label}>Protein</Text>
          <Text style={styles.value}>{Math.round(protein)}g</Text>
        </View>
      </View>

      <View style={styles.macroItem}>
        <View style={[styles.dot, { backgroundColor: '#FF9800' }]} />
        <View style={styles.textContainer}>
          <Text style={styles.label}>Fat</Text>
          <Text style={styles.value}>{Math.round(fat)}g</Text>
        </View>
      </View>

      <View style={styles.macroItem}>
        <View style={[styles.dot, { backgroundColor: '#FFEB3B' }]} />
        <View style={styles.textContainer}>
          <Text style={styles.label}>Carbs</Text>
          <Text style={styles.value}>{Math.round(carbs)}g</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    marginTop: 12,
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  textContainer: {
    flexDirection: 'column',
  },
  label: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  value: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 2,
  },
});
