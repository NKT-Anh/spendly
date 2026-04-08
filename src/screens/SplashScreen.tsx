import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

interface SplashScreenProps {
  onFinish?: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const insets = useSafeAreaInsets();

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(30)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  const sloganText = 'THU CHI TỐI ƯU • TỰ DO TÀI CHÍNH';
  const [displayedText, setDisplayedText] = useState('');

  // Tạo hiệu ứng hạt bay giống StudyTracker
  const particles = useRef(
    Array.from({ length: 15 }, () => ({
      x: new Animated.Value(Math.random() * width),
      y: new Animated.Value(Math.random() * height),
      opacity: new Animated.Value(Math.random()),
    }))
  ).current;

  useEffect(() => {
    // 1. Fade In & Slide Up
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideUp, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // 2. Thanh Loading chạy (XP Bar style)
    Animated.timing(progress, {
      toValue: 1,
      duration: 2500,
      useNativeDriver: false,
    }).start(() => {
      // Tự động chuyển sang Login sau khi load xong (Hoặc giữ Touchable để bấm)
      // navigation.replace('Login'); 
    });

    // 3. Hiệu ứng trôi lửng lơ
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -10, duration: 1500, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ])
    ).start();

    // 4. Hạt bay lơ lửng
    particles.forEach(p => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(p.y, {
            toValue: -20,
            duration: 5000 + Math.random() * 3000,
            useNativeDriver: true,
          }),
          Animated.timing(p.y, { toValue: height, duration: 0, useNativeDriver: true }),
        ])
      ).start();
    });

    // 5. Typewriter effect cho Slogan
    let i = 0;
    const interval = setInterval(() => {
      setDisplayedText(sloganText.slice(0, i + 1));
      i++;
      if (i === sloganText.length) clearInterval(interval);
    }, 60);

    return () => clearInterval(interval);
  }, []);

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={() => onFinish?.()}
      style={{ flex: 1 }}
    >
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

      {/* Nền Gradient dựa trên màu tím bạn chọn */}
      <LinearGradient
        colors={['#A5A6F6', '#7B7CEB']}
        style={styles.container}
      >
        {/* Particles Layer */}
        <View style={StyleSheet.absoluteFill}>
          {particles.map((p, i) => (
            <Animated.View
              key={i}
              style={[styles.particle, {
                transform: [{ translateX: p.x }, { translateY: p.y }],
                opacity: p.opacity,
              }]}
            />
          ))}
        </View>

        <Animated.View style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ translateY: slideUp }] }
        ]}>

          <Animated.View style={{ transform: [{ translateY: floatAnim }] }}>

            <Image source={require('../../assets/images/icon.png')} style={styles.lottie} />
          </Animated.View>

          <Text style={styles.title}>SPENDLY</Text>
          <View style={styles.separator} />
          <Text style={styles.slogan}>{displayedText}</Text>

          {/* Loading Bar */}
          <View style={styles.progressBar}>
            <Animated.View
              style={[styles.progressFill, {
                width: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              }]}
            />
          </View>
        </Animated.View>

        <View style={[styles.footer, { bottom: insets.bottom + 20 }]}>
          <Text style={styles.footerText}>Smart Finance Management</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { alignItems: 'center' },
  lottie: { width: 180, height: 180 },
  title: {
    fontSize: 42,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 5,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  separator: {
    width: 50,
    height: 3,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
    marginVertical: 15,
    opacity: 0.8,
  },
  slogan: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
    letterSpacing: 2,
    marginBottom: 30,
    height: 20, // Giữ vị trí không bị nhảy khi chữ hiện ra
  },
  progressBar: {
    width: 180,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF', // Thanh load màu trắng trên nền tím rất sang
  },
  particle: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  footer: { position: 'absolute' },
  footerText: { color: 'rgba(255, 255, 255, 0.6)', fontSize: 10, letterSpacing: 2 },
});

export default SplashScreen;