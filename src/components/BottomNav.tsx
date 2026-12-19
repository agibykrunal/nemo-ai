import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADIUS, SHADOW } from '../theme';
import { TabRoute } from '../types';

interface BottomNavProps {
  active: TabRoute;
  onSelect: (tab: TabRoute) => void;
}

const ITEMS: Array<{ id: TabRoute; label: string; icon: string; activeIcon: string }> = [
  { id: 'dashboard', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { id: 'money', label: 'Money', icon: 'wallet-outline', activeIcon: 'wallet' },
  { id: 'chat', label: 'Nemo', icon: 'sparkles-outline', activeIcon: 'sparkles' },
  { id: 'plan', label: 'Plan', icon: 'pie-chart-outline', activeIcon: 'pie-chart' },
  { id: 'settings', label: 'More', icon: 'person-outline', activeIcon: 'person' },
];

export const BottomNav: React.FC<BottomNavProps> = ({ active, onSelect }) => {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(10, insets.bottom);

  return (
    <View pointerEvents="box-none" style={[styles.outer, { paddingBottom: bottomPad }]}>
      <View style={styles.bar}>
        {ITEMS.map((item) => {
          const isCenter = item.id === 'chat';
          const isActive = active === item.id;

          if (isCenter) {
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                  onSelect(item.id);
                }}
                style={({ pressed }) => [
                  styles.centerBtn,
                  isActive && styles.centerBtnActive,
                  pressed && { transform: [{ scale: 0.92 }] },
                ]}
              >
                <Ionicons
                  name={(isActive ? 'sparkles' : 'sparkles-outline') as any}
                  size={23}
                  color={COLORS.white}
                />
                <Text style={styles.centerLabel}>Nemo</Text>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={item.id}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onSelect(item.id);
              }}
              style={styles.tab}
              hitSlop={6}
            >
              <Ionicons
                name={(isActive ? item.activeIcon : item.icon) as any}
                size={21}
                color={isActive ? COLORS.tealDark : COLORS.inkMuted}
              />
              <Text
                style={[
                  styles.label,
                  isActive && { color: COLORS.tealDark, fontFamily: FONTS.extraBold },
                ]}
              >
                {item.label}
              </Text>
              {isActive && <View style={styles.dot} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.floating,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    position: 'relative',
  },
  label: {
    fontFamily: FONTS.semiBold,
    fontSize: 10.5,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 99,
    backgroundColor: COLORS.teal,
    marginTop: 2,
  },
  centerBtn: {
    width: 60,
    height: 54,
    borderRadius: 20,
    backgroundColor: COLORS.teal,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    borderWidth: 3.5,
    borderColor: COLORS.surface,
    ...SHADOW.floating,
  },
  centerBtnActive: {
    backgroundColor: COLORS.tealDark,
  },
  centerLabel: {
    fontFamily: FONTS.extraBold,
    fontSize: 9.5,
    color: COLORS.white,
    marginTop: 1,
  },
});
