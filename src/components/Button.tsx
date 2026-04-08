// ============================================================
// SPENDLY - Button Component (Optimized for Light Theme)
// ============================================================
import React from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { BorderRadius, Colors, Typography } from '../constants/colors';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  isLoading?: boolean;
  disabled?: boolean;
  style?: ViewStyle | ViewStyle[];
  textStyle?: TextStyle;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  isLoading = false,
  disabled = false,
  style,
  textStyle,
  fullWidth = true,
  size = 'md',
}) => {
  const isDarkText = variant === 'secondary' || variant === 'outline';

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      disabled={disabled || isLoading}
      style={[
        styles.base,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        (disabled || isLoading) && styles.disabled,
        style as ViewStyle,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator
          size="small"
          color={isDarkText ? Colors.brand.purple : '#FFFFFF'}
        />
      ) : (
        <Text
          style={[
            styles.label,
            styles[`${variant}Text`],
            styles[`${size}Text`],
            textStyle,
          ]}
        >
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: BorderRadius.lg, // Bo góc tròn hơn cho hiện đại
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  // Sizes
  sm: { height: 38 },
  md: { height: 52 },
  lg: { height: 60 },
  
  fullWidth: { width: '100%' },

  // Variants
  primary: {
    backgroundColor: Colors.brand.purple,
    // Đổ bóng cho nút chính để tạo độ nổi
    ...Platform.select({
      ios: {
        shadowColor: Colors.brand.purple,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: { elevation: 6 },
    }),
  },
  secondary: {
    backgroundColor: Colors.bg.tertiary,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.brand.purple,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  danger: {
    backgroundColor: Colors.expense,
  },
  disabled: {
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },

  // Text Styles
  label: {
    ...Typography.bodyBold,
    textAlign: 'center',
  },
  smText: { fontSize: 13 },
  mdText: { fontSize: 15 },
  lgText: { fontSize: 17 },

  primaryText: { color: '#FFFFFF' },
  secondaryText: { color: Colors.text.primary },
  outlineText: { color: Colors.brand.purple },
  ghostText: { color: Colors.brand.purple },
  dangerText: { color: '#FFFFFF' },
});