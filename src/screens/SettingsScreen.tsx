// ============================================================
// SPENDLY - SettingsScreen
// Cài đặt: theme, currency, notifications, manage categories
// ============================================================
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Slider from '@react-native-community/slider';
import React, { useState } from 'react';
import {
    ScrollView,
    Share,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomAlertModal, CustomAlertOption } from '../components/CustomAlertModal';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { useTransactionStore } from '../store/transactionStore';
import { useWallets } from '../hooks/useWallets';

type MaterialIconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
type Theme = 'light' | 'dark' | 'auto';
const THEMES: Theme[] = ['light', 'dark', 'auto'];

export const SettingsScreen: React.FC = () => {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const {
    theme,
    currency,
    notificationsEnabled,
    pushAlertsEnabled,
    budgetAlertThreshold,
    language,
    setTheme,
    setCurrency,
    setNotificationsEnabled,
    setPushAlertsEnabled,
    setBudgetAlertThreshold,
    setLanguage,
  } = useSettingsStore();

  const { logout } = useAuthStore();
  const { transactions, clearTransactions } = useTransactionStore();

  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [showThresholdPicker, setShowThresholdPicker] = useState(false);
  const [showClearCacheConfirm, setShowClearCacheConfirm] = useState(false);

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const handleExportData = async () => {
    try {
      const dataStr = JSON.stringify(transactions, null, 2);
      await Share.share({
        message: dataStr,
        title: 'Spendly_ExportedData_JSON',
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleClearCache = () => {
    setShowClearCacheConfirm(false);
    // Dummy clear cache action
    // Could eventually clear images from local file system or resetting non-essential stores.
  };

  const languageOptions: CustomAlertOption[] = [
    { text: 'Tiếng Việt', onPress: () => { setLanguage('vi'); setShowLanguagePicker(false); } },
    { text: 'English', onPress: () => { setLanguage('en'); setShowLanguagePicker(false); } },
    { text: 'Hủy', style: 'cancel', onPress: () => setShowLanguagePicker(false) },
  ];

  const SettingSection = ({
    title,
    icon,
    items,
  }: {
    title: string;
    icon: MaterialIconName;
    items: React.ReactNode;
  }) => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <MaterialCommunityIcons name={icon} size={20} color={Colors.brand.purple} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <View style={styles.sectionContent}>{items}</View>
    </View>
  );

  const SettingRow = ({
    label,
    value,
    icon,
    onPress,
  }: {
    label: string;
    value?: string;
    icon?: MaterialIconName;
    onPress?: () => void;
  }) => (
    <TouchableOpacity style={styles.settingRow} onPress={onPress}>
      <Text style={styles.settingLabel}>{label}</Text>
      {value && <Text style={styles.settingValue}>{value}</Text>}
      {icon && <MaterialCommunityIcons name={icon} size={20} color={Colors.text.secondary} />}
    </TouchableOpacity>
  );

  const ToggleRow = ({
    label,
    value,
    onToggle,
  }: {
    label: string;
    value: boolean;
    onToggle: (value: boolean) => void;
  }) => (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: Colors.border.default, true: Colors.brand.purple }}
        thumbColor={value ? Colors.brand.purple : Colors.text.disabled}
      />
    </View>
  );

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Theme & Display */}
        <SettingSection
          title="Hiển thị"
          icon="palette"
          items={
            <View style={styles.themeOptions}>
              {THEMES.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.themeButton,
                    theme === t && styles.themeButtonActive,
                  ]}
                  onPress={() => setTheme(t)}
                >
                  {theme === t && (
                    <MaterialCommunityIcons name="check" size={16} color="#fff" />
                  )}
                  <Text style={[styles.themeLabel, theme === t && styles.themeLabelActive]}>
                    {t === 'light' ? '☀️ Sáng' : t === 'dark' ? '🌙 Tối' : '🔄 Tự động'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          }
        />

        {/* Currency & Money */}
        <SettingSection
          title="Tiền tệ & Ngôn ngữ"
          icon="cash-multiple"
          items={
            <View>
              <SettingRow
                label="Tiền tệ"
                value="VND (Mặc định)"
                icon="check-circle"
              />
              <View style={styles.divider} />
              <SettingRow
                label="Ngôn ngữ"
                value={language === 'vi' ? 'Tiếng Việt' : 'English'}
                icon="chevron-right"
                onPress={() => setShowLanguagePicker(true)}
              />
            </View>
          }
        />

        {/* Notifications */}
        <SettingSection
          title="Thông báo"
          icon="bell"
          items={
            <View>
              <ToggleRow
                label="Thông báo chung"
                value={notificationsEnabled}
                onToggle={setNotificationsEnabled}
              />
              <View style={styles.divider} />
              <ToggleRow
                label="Cảnh báo vượt ngân sách"
                value={pushAlertsEnabled}
                onToggle={setPushAlertsEnabled}
              />
              {pushAlertsEnabled && (
                <>
                  <View style={styles.divider} />
                  <View style={styles.sliderContainer}>
                    <View style={styles.sliderHeader}>
                      <Text style={styles.settingLabel}>Ngưỡng cảnh báo</Text>
                      <Text style={styles.settingValue}>{Math.round(budgetAlertThreshold * 100)}%</Text>
                    </View>
                    <Slider
                      style={styles.slider}
                      minimumValue={0.1}
                      maximumValue={1}
                      step={0.05}
                      value={budgetAlertThreshold}
                      onValueChange={setBudgetAlertThreshold}
                      minimumTrackTintColor={Colors.brand.purple}
                      maximumTrackTintColor={Colors.border.default}
                      thumbTintColor={Colors.brand.purple}
                    />
                  </View>
                </>
              )}
            </View>
          }
        />

        {/* Data Management */}
        <SettingSection
          title="Dữ liệu & Bảo mật"
          icon="shield"
          items={
            <View>
              <TouchableOpacity style={[styles.settingRow, styles.settingRowAction]} onPress={handleExportData}>
                <MaterialCommunityIcons name="download" size={20} color={Colors.brand.blue} />
                <Text style={[styles.settingLabel, { color: Colors.brand.blue }]}>
                  Xuất dữ liệu hệ thống
                </Text>
              </TouchableOpacity>
              <View style={styles.divider} />
              <TouchableOpacity
                style={[styles.settingRow, styles.settingRowAction]}
                onPress={() => setShowClearCacheConfirm(true)}
              >
                <MaterialCommunityIcons name="broom" size={20} color={Colors.text.secondary} />
                <Text style={styles.settingLabel}>Xóa bộ nhớ đệm</Text>
              </TouchableOpacity>
            </View>
          }
        />

        {/* About */}
        <SettingSection
          title="Về ứng dụng"
          icon="information"
          items={
            <View>
              <SettingRow label="Phiên bản" value="1.0.0" />
              <View style={styles.divider} />
              <SettingRow label="Điều khoản dịch vụ" icon="chevron-right" />
              <View style={styles.divider} />
              <SettingRow label="Chính sách riêng tư" icon="chevron-right" />
            </View>
          }
        />

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <MaterialCommunityIcons name="logout" size={20} color={Colors.expense} />
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </TouchableOpacity>
      </ScrollView>

      <CustomAlertModal
        visible={showLogoutConfirm}
        mode="confirm"
        title="Đăng xuất"
        message="Bạn có chắc muốn đăng xuất?"
        tone="warning"
        confirmText="Đăng xuất"
        cancelText="Hủy"
        onConfirm={() => {
          setShowLogoutConfirm(false);
          logout();
        }}
        onCancel={() => setShowLogoutConfirm(false)}
      />

      <CustomAlertModal
        visible={showLanguagePicker}
        mode="options"
        title="Chọn ngôn ngữ"
        message="Vui lòng chọn ngôn ngữ hiển thị gốc"
        options={languageOptions}
        onCancel={() => setShowLanguagePicker(false)}
      />

      <CustomAlertModal
        visible={showClearCacheConfirm}
        mode="confirm"
        tone="info"
        title="Xóa bộ nhớ đệm"
        message="Dọn dẹp các tệp tạm thời. Việc này không làm mất dữ liệu giao dịch hay tài khoản của bạn."
        confirmText="Xóa bộ nhớ"
        cancelText="Hủy"
        onConfirm={handleClearCache}
        onCancel={() => setShowClearCacheConfirm(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: 120,
    gap: Spacing.md,
  },
  header: {
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.h2,
    color: Colors.text.primary,
  },
  subtitle: {
    ...Typography.small,
    color: Colors.text.secondary,
    marginTop: 4,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.smallBold,
    color: Colors.text.secondary,
  },
  sectionContent: {
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    overflow: 'hidden',
  },
  themeOptions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  themeButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
    gap: Spacing.xs,
  },
  themeButtonActive: {
    backgroundColor: Colors.brand.purple,
    borderColor: Colors.brand.purple,
  },
  themeLabel: {
    ...Typography.small,
    color: Colors.text.primary,
  },
  themeLabelActive: {
    color: '#fff',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  settingRowAction: {
    gap: Spacing.md,
  },
  settingLabel: {
    ...Typography.body,
    color: Colors.text.primary,
    flex: 1,
  },
  settingValue: {
    ...Typography.smallBold,
    color: Colors.text.secondary,
    marginRight: Spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border.default,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.errorLight,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    marginTop: Spacing.lg,
  },
  logoutText: {
    ...Typography.bodyBold,
    color: Colors.expense,
  },
  sliderContainer: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  sliderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  slider: {
    width: '100%',
    height: 40,
  },
});
