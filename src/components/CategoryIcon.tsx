// ============================================================
// SPENDLY - CategoryIcon (Optimized for Light Theme)
// ============================================================
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Colors } from '../constants/colors';

type MaterialIconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface CategoryIconProps {
  name: MaterialIconName;
  size?: number;
  color?: string;
  containerStyle?: ViewStyle;
  withBackground?: boolean; // Tùy chọn có nền tròn nhạt phía sau không
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name,
  size = 22,
  color = Colors.text.secondary,
  containerStyle,
  withBackground = false,
}) => {
  if (withBackground) {
    return (
      <View 
        style={[
          styles.container, 
          { backgroundColor: `${color}15`, width: size * 1.8, height: size * 1.8, borderRadius: (size * 1.8) / 2 },
          containerStyle
        ]}
      >
        <MaterialCommunityIcons name={name} size={size} color={color} />
      </View>
    );
  }

  return (
    <View style={containerStyle}>
      <MaterialCommunityIcons 
        name={name} 
        size={size} 
        color={color} 
        // Thêm một chút shadow nhẹ cho icon nếu là màu brand để tăng độ nổi bật
        style={color === Colors.brand.purple ? styles.brandShadow : null}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandShadow: {
    textShadowColor: 'rgba(139, 92, 246, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  }
});