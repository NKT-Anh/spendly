// ============================================================
// SPENDLY - TermsScreen
// Màn hình Điều khoản sử dụng hiện lên trong lần mở app đầu tiên
// ============================================================
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { RootStackParamList } from '../navigation/RootNavigator';

import { NativeStackScreenProps } from '@react-navigation/native-stack';

type Props = NativeStackScreenProps<RootStackParamList, 'Terms'>;

export const TermsScreen: React.FC<Props> = ({ navigation, route }) => {
  const isSettings = route.params?.isSettings;
  const [isChecked, setIsChecked] = useState(false);

  const handleContinue = async () => {
    if (!isChecked) return;
    try {
      await AsyncStorage.setItem('hasAgreedToTerms', 'true');
      navigation.replace('Login');
    } catch (e) {
      console.error('Lỗi khi lưu trạng thái đồng ý điều khoản:', e);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <LinearGradient colors={Colors.brand.gradient} style={styles.header}>
        {isSettings && (
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </TouchableOpacity>
        )}
        <Ionicons name="document-text" size={32} color="#fff" style={!isSettings ? { marginTop: Spacing.md } : undefined} />
        <Text style={styles.title}>Điều khoản & Chính sách</Text>
        <Text style={styles.subtitle}>Spendly - Quản lý tài chính cá nhân</Text>
      </LinearGradient>

      <ScrollView style={styles.contentScroll} contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>1. Giới thiệu</Text>
        <Text style={styles.text}>
          Chào mừng bạn đến với Spendly! Ứng dụng cung cấp các công cụ quản lý chi tiêu cá nhân và gia đình. 
          Bằng việc nhấn "Đồng ý", bạn xác nhận đã đọc, hiểu và cam kết tuân thủ các quy định dưới đây.
        </Text>

        <Text style={styles.sectionTitle}>2. Quyền riêng tư & Dữ liệu</Text>
        <Text style={styles.text}>
          Bảo mật dữ liệu của bạn là ưu tiên hàng đầu của chúng tôi. Thông tin tài chính, các giao dịch và thông tin cá nhân của bạn sẽ được mã hóa và bảo mật nghiêm ngặt. Chúng tôi không mua bán hay chia sẻ dữ liệu của bạn cho bất kỳ bên thứ ba nào vì mục đích quảng cáo mà không có sự đồng ý của bạn.
        </Text>

        <Text style={styles.sectionTitle}>3. Nghĩa vụ người dùng</Text>
        <Text style={styles.text}>
          Bạn đồng ý cung cấp thông tin chính xác khi đăng ký tài khoản. Bạn hoàn toàn chịu trách nhiệm bảo mật mật khẩu và thiết bị của mình. Không sử dụng ứng dụng vào mục đích vi phạm pháp luật hoặc tạo dữ liệu giả mạo ảnh hưởng đến tính minh bạch.
        </Text>

        <Text style={styles.sectionTitle}>4. Tính sẵn sàng & Hỗ trợ</Text>
        <Text style={styles.text}>
          Spendly nỗ lực duy trì hệ thống hoạt động 24/7, tuy nhiên chúng tôi không cam kết hệ thống luôn không bị gián đoạn do các lý do bảo trì hoặc bất khả kháng.
        </Text>
        
        <Text style={styles.sectionTitle}>5. Thay đổi điều khoản</Text>
        <Text style={styles.text}>
          Chúng tôi có quyền cập nhật các điều khoản tùy theo thời điểm. Bạn sẽ được nhận thông báo nếu có sự điều chỉnh quan trọng.
        </Text>
      </ScrollView>

      {!isSettings && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.checkboxRow}
            activeOpacity={0.7}
            onPress={() => setIsChecked(!isChecked)}
          >
            <Ionicons
              name={isChecked ? 'checkbox' : 'square-outline'}
              size={24}
              color={isChecked ? Colors.brand.purple : Colors.text.hint}
            />
            <Text style={styles.checkboxLabel}>
              Tôi đã đọc và đồng ý với các Điều khoản & Chính sách trên.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btn, !isChecked && styles.btnDisabled]}
            disabled={!isChecked}
            onPress={handleContinue}
          >
            <Text style={[styles.btnText, !isChecked && styles.btnTextDisabled]}>
              Đồng ý và Tiếp tục
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  header: {
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    top: Spacing.xl,
    left: Spacing.lg,
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  title: {
    ...Typography.h2,
    color: '#fff',
    marginTop: Spacing.sm,
  },
  subtitle: {
    ...Typography.body,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  contentScroll: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.text.primary,
    marginTop: Spacing.md,
    marginBottom: 8,
  },
  text: {
    ...Typography.body,
    color: Colors.text.secondary,
    lineHeight: 22,
  },
  footer: {
    padding: Spacing.lg,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderColor: Colors.border.default,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    gap: 12,
  },
  checkboxLabel: {
    flex: 1,
    ...Typography.smallBold,
    color: Colors.text.primary,
  },
  btn: {
    backgroundColor: Colors.brand.purple,
    paddingVertical: 14,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
  },
  btnDisabled: {
    backgroundColor: Colors.bg.secondary,
  },
  btnText: {
    ...Typography.bodyBold,
    color: '#fff',
  },
  btnTextDisabled: {
    color: Colors.text.hint,
  },
});
