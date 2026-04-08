// ============================================================
// SPENDLY - FloatingActionButton (Premium Light Version)
// ============================================================
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics'; // npx expo install expo-haptics
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  TouchableOpacity
} from 'react-native';

import { Colors } from '../constants/colors';

interface FloatingButtonProps {
  onPress: () => void;
}

export const FloatingButton: React.FC<FloatingButtonProps> = ({ onPress }) => {
  // Hiệu ứng nảy nhẹ khi nhấn
  const scaleValue = new Animated.Value(1);

  const handlePressIn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(scaleValue, {
      toValue: 0.9,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleValue, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View 
      style={[
        styles.container, 
        { transform: [{ scale: scaleValue }] }
      ]}
    >
      <TouchableOpacity
        activeOpacity={1}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <LinearGradient
          colors={Colors.brand.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fab}
        >
          <Ionicons name="add" size={32} color="#FFFFFF" />
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    // Đổ bóng màu tím đặc trưng cho nền sáng
    ...Platform.select({
      ios: {
        shadowColor: Colors.brand.purple,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.4,
        shadowRadius: 14,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30, // BorderRadius.full
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)', // Viền trắng mờ tạo độ bóng bẩy
  },
});