import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS, FONTS, RADIUS, SHADOW } from '../theme';

export const Card: React.FC<{
  children: React.ReactNode;
  style?: ViewStyle | Array<ViewStyle | false | undefined>;
  onPress?: () => void;
}> = ({ children, style, onPress }) => {
  if (onPress) {
    return (
      <Pressable
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          onPress();
        }}
        style={({ pressed }) => [
          styles.card,
          style,
          pressed && { transform: [{ scale: 0.985 }], opacity: 0.96 },
        ]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
};

export const PillButton: React.FC<{
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'dark';
  icon?: string;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  compact?: boolean;
}> = ({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  style,
  compact = false,
}) => {
  const bg =
    variant === 'primary'
      ? COLORS.teal
      : variant === 'secondary'
      ? COLORS.tealSoft
      : variant === 'danger'
      ? COLORS.dangerSoft
      : variant === 'dark'
      ? COLORS.ink
      : COLORS.white;

  const fg =
    variant === 'primary' || variant === 'dark'
      ? COLORS.white
      : variant === 'secondary'
      ? COLORS.tealDeep
      : variant === 'danger'
      ? COLORS.danger
      : COLORS.ink;

  const borderColor =
    variant === 'outline'
      ? COLORS.borderStrong
      : variant === 'secondary'
      ? COLORS.tealSoftBorder
      : 'transparent';

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        styles.btn,
        compact && { paddingVertical: 10, paddingHorizontal: 16 },
        { backgroundColor: bg, borderColor, borderWidth: borderColor === 'transparent' ? 0 : 1.2 },
        (disabled || loading) && { opacity: 0.45 },
        pressed && !disabled && { transform: [{ scale: 0.97 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <View style={styles.btnInner}>
          {icon && <Ionicons name={icon as any} size={compact ? 16 : 19} color={fg} />}
          <Text style={[styles.btnText, compact && { fontSize: 13.5 }, { color: fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
};

export const Badge: React.FC<{
  label: string;
  bg?: string;
  color?: string;
  icon?: string;
  style?: ViewStyle;
}> = ({ label, bg = COLORS.tealSoft, color = COLORS.tealDeep, icon, style }) => (
  <View style={[styles.badge, { backgroundColor: bg }, style]}>
    {icon && <Ionicons name={icon as any} size={11} color={color} />}
    <Text style={[styles.badgeText, { color }]}>{label}</Text>
  </View>
);

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, subtitle, actionLabel, onAction }) => (
  <View style={styles.sectionHeader}>
    <View style={{ flex: 1 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
    </View>
    {actionLabel && onAction && (
      <Pressable onPress={onAction} hitSlop={8}>
        <Text style={styles.sectionAction}>{actionLabel}</Text>
      </Pressable>
    )}
  </View>
);

export const ProgressBar: React.FC<{
  progress: number; // 0..1 (can exceed for over-budget display)
  color?: string;
  trackColor?: string;
  height?: number;
}> = ({ progress, color = COLORS.teal, trackColor = COLORS.cardMuted, height = 10 }) => {
  const clamped = Math.min(100, Math.max(0, progress * 100));
  return (
    <View style={[styles.progressTrack, { backgroundColor: trackColor, height }]}>
      <View
        style={{
          width: `${clamped}%`,
          height: '100%',
          borderRadius: 999,
          backgroundColor: color,
        }}
      />
    </View>
  );
};

export const InputField: React.FC<
  TextInputProps & { label?: string; prefix?: string; error?: string }
> = ({ label, prefix, error, style, ...rest }) => (
  <View style={{ marginBottom: 12 }}>
    {label && <Text style={styles.inputLabel}>{label}</Text>}
    <View style={[styles.inputWrap, error && { borderColor: COLORS.danger }]}>
      {prefix && <Text style={styles.inputPrefix}>{prefix}</Text>}
      <TextInput
        placeholderTextColor={COLORS.inkLight}
        style={[styles.input, style]}
        {...rest}
      />
    </View>
    {error && <Text style={styles.inputError}>{error}</Text>}
  </View>
);

export const Chip: React.FC<{
  label: string;
  active?: boolean;
  onPress: () => void;
  icon?: string;
  color?: string;
}> = ({ label, active, onPress, icon, color = COLORS.teal }) => (
  <Pressable
    onPress={() => {
      Haptics.selectionAsync().catch(() => {});
      onPress();
    }}
    style={[
      styles.chip,
      active && { backgroundColor: COLORS.tealSoft, borderColor: color },
    ]}
  >
    {icon && (
      <Ionicons
        name={icon as any}
        size={14}
        color={active ? COLORS.tealDeep : COLORS.inkSoft}
      />
    )}
    <Text style={[styles.chipText, active && { color: COLORS.tealDeep, fontFamily: FONTS.bold }]}>
      {label}
    </Text>
  </Pressable>
);

export const SheetModal: React.FC<{
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ visible, title, subtitle, onClose, children }) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.modalBackdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={styles.modalSheet}>
        <View style={styles.modalHandle} />
        <View style={styles.modalHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.modalTitle}>{title}</Text>
            {subtitle && <Text style={styles.modalSubtitle}>{subtitle}</Text>}
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
            <Ionicons name="close" size={20} color={COLORS.inkSoft} />
          </Pressable>
        </View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 28 }}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    ...SHADOW.card,
  },
  btn: {
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btnText: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    letterSpacing: -0.1,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 4,
  },
  sectionTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 17,
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    color: COLORS.inkMuted,
    marginTop: 1,
  },
  sectionAction: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.tealDark,
  },
  progressTrack: {
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden',
  },
  inputLabel: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    color: COLORS.inkSoft,
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
  },
  inputPrefix: {
    fontFamily: FONTS.extraBold,
    fontSize: 16,
    color: COLORS.inkSoft,
    marginRight: 6,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontFamily: FONTS.semiBold,
    fontSize: 15,
    color: COLORS.ink,
  },
  inputError: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    color: COLORS.danger,
    marginTop: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.card,
    borderWidth: 1.2,
    borderColor: COLORS.border,
  },
  chipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    color: COLORS.inkSoft,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 32, 38, 0.42)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '88%',
  },
  modalHandle: {
    width: 42,
    height: 4,
    borderRadius: 99,
    backgroundColor: COLORS.borderStrong,
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
    gap: 12,
  },
  modalTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 20,
    color: COLORS.ink,
    letterSpacing: -0.4,
  },
  modalSubtitle: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 99,
    backgroundColor: COLORS.cardMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
