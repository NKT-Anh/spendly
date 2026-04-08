// ============================================================
// SPENDLY - CategoryPicker v2 (Optimized for Light Theme)
// ============================================================
import * as Haptics from 'expo-haptics';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../constants/categories';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { CategoryId, TransactionType } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface CategoryPickerProps {
  type: TransactionType;
  selected: CategoryId;
  onSelect: (id: CategoryId) => void;
}

export const CategoryPicker: React.FC<CategoryPickerProps> = ({
  type,
  selected,
  onSelect,
}) => {
  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const handlePress = (id: CategoryId) => {
    Haptics.selectionAsync(); // Rung nhẹ khi chuyển đổi category
    onSelect(id);
  };

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        decelerationRate="fast"
      >
        {categories.map((cat) => {
          const isSelected = selected === cat.id;
          
          return (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.item,
                isSelected && {
                  backgroundColor: `${cat.color}15`, // Nền pastel cực nhẹ
                  borderColor: cat.color,
                  borderWidth: 1.5,
                },
              ]}
              onPress={() => handlePress(cat.id)}
              activeOpacity={0.6}
            >
              <View style={[
                styles.iconCircle, 
                isSelected && { backgroundColor: '#FFFFFF' } // Làm nổi bật icon khi chọn
              ]}>
                <CategoryIcon
                  name={cat.icon}
                  size={20}
                  color={isSelected ? cat.color : Colors.text.secondary}
                />
              </View>
              
              <Text 
                numberOfLines={1} 
                style={[
                  styles.label, 
                  isSelected && { color: cat.color, fontWeight: '700' }
                ]}
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: Spacing.sm,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  item: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.xl, // Bo góc cực tròn (Pill style)
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1.5,
    borderColor: 'transparent',
    minWidth: 85,
    height: 80,
    gap: 6,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...Typography.xs,
    fontSize: 11,
    color: Colors.text.secondary,
    textAlign: 'center',
    fontWeight: '500',
  },
});