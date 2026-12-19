import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NemoMascot } from '../components/NemoMascot';
import { Badge, PillButton } from '../components/UI';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, RADIUS, SHADOW } from '../theme';
import { NemoMood } from '../types';

const SLIDES: Array<{
  badge: string;
  title: string;
  subtitle: string;
  mood: NemoMood;
  jar: boolean;
  pill: string;
  accent: string;
}> = [
  {
    badge: 'MEET NEMO',
    title: 'Your calm, clever\nmoney companion.',
    subtitle: 'See where every paycheck goes, know what is safe to spend today, and grow savings without spreadsheets.',
    mood: 'waving',
    jar: true,
    pill: 'Hi! I’m Nemo',
    accent: COLORS.tealSoft,
  },
  {
    badge: 'EFFORTLESS CLARITY',
    title: 'Snap a statement.\nInstant insights.',
    subtitle: 'Upload a PDF or CSV bank statement — or speak your onboarding answers in voice mode. No bank login needed.',
    mood: 'thinking',
    jar: false,
    pill: 'Smart extraction',
    accent: COLORS.lavenderSoft,
  },
  {
    badge: 'ALWAYS PERSONAL',
    title: 'Real answers from\nyour real numbers.',
    subtitle: 'Ask Nemo what you can afford, spot sneaky subscriptions, and celebrate savings goals together.',
    mood: 'celebrating',
    jar: true,
    pill: 'Zero guesswork',
    accent: COLORS.amberSoft,
  },
];

export const SplashScreen: React.FC = () => {
  const { setStage, launchDemoMode } = useApp();
  const [slideIdx, setSlideIdx] = useState(0);
  const fade = useRef(new Animated.Value(0)).current;
  const slide = SLIDES[slideIdx];

  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, {
      toValue: 1,
      duration: 380,
      useNativeDriver: true,
    }).start();
  }, [slideIdx, fade]);

  return (
    <SafeAreaView style={styles.root}>
      {/* Soft pastel ambient orbs */}
      <View style={[styles.orb, { top: -60, left: -70, backgroundColor: COLORS.tealSoft }]} />
      <View style={[styles.orb, { top: 80, right: -90, backgroundColor: COLORS.lavenderSoft, width: 220, height: 220 }]} />
      <View style={[styles.orb, { bottom: -80, left: -40, backgroundColor: COLORS.amberSoft, width: 240, height: 240 }]} />

      {/* Top brand bar */}
      <View style={styles.topBar}>
        <View style={styles.brand}>
          <View style={styles.brandIcon}>
            <Ionicons name="sparkles" size={16} color={COLORS.white} />
          </View>
          <Text style={styles.brandText}>Nemo</Text>
        </View>
        {slideIdx < SLIDES.length - 1 ? (
          <Pressable onPress={() => setStage('auth')} hitSlop={10}>
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        ) : (
          <Badge label="AI COMPANION" bg={COLORS.tealSoft} color={COLORS.tealDeep} />
        )}
      </View>

      {/* Main animated hero */}
      <Animated.View style={[styles.hero, { opacity: fade }]}>
        <View style={[styles.speechPill, SHADOW.soft]}>
          <Text style={styles.speechText}>{slide.pill}</Text>
        </View>

        <View style={[styles.mascotHalo, { backgroundColor: slide.accent }]}>
          <NemoMascot mood={slide.mood} size={186} showJar={slide.jar} />
        </View>

        <Badge label={slide.badge} bg={COLORS.white} color={COLORS.tealDeep} icon="sparkles" style={{ alignSelf: 'center' }} />
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.subtitle}>{slide.subtitle}</Text>

        {/* Feature highlights */}
        <View style={styles.pillRow}>
          <View style={[styles.miniPill, { backgroundColor: COLORS.tealSoft }]}>
            <Ionicons name="mic-outline" size={13} color={COLORS.tealDeep} />
            <Text style={[styles.miniPillText, { color: COLORS.tealDeep }]}>Voice Setup</Text>
          </View>
          <View style={[styles.miniPill, { backgroundColor: COLORS.lavenderSoft }]}>
            <Ionicons name="document-text-outline" size={13} color="#6348C9" />
            <Text style={[styles.miniPillText, { color: '#6348C9' }]}>PDF Scan</Text>
          </View>
          <View style={[styles.miniPill, { backgroundColor: COLORS.coralSoft }]}>
            <Ionicons name="chatbubble-ellipses-outline" size={13} color={COLORS.coralDark} />
            <Text style={[styles.miniPillText, { color: COLORS.coralDark }]}>AI Coach</Text>
          </View>
        </View>
      </Animated.View>

      {/* Pagination & CTAs */}
      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <Pressable key={i} onPress={() => setSlideIdx(i)} hitSlop={8}>
              <View style={[styles.dot, i === slideIdx && styles.dotActive]} />
            </Pressable>
          ))}
        </View>

        {slideIdx < SLIDES.length - 1 ? (
          <PillButton
            label="Next"
            icon="arrow-forward"
            onPress={() => setSlideIdx((s) => Math.min(SLIDES.length - 1, s + 1))}
            style={{ width: '100%' }}
          />
        ) : (
          <PillButton
            label="Get Started Free"
            icon="rocket-outline"
            onPress={() => setStage('auth')}
            style={{ width: '100%' }}
          />
        )}

        <Pressable onPress={launchDemoMode} style={styles.demoLink}>
          <Ionicons name="flash-outline" size={15} color={COLORS.tealDark} />
          <Text style={styles.demoLinkText}>Jump straight into Live Demo</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 22,
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 999,
    opacity: 0.72,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: COLORS.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontFamily: FONTS.extraBold,
    fontSize: 22,
    color: COLORS.ink,
    letterSpacing: -0.6,
  },
  skip: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    color: COLORS.inkSoft,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 12,
  },
  speechPill: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: -12,
    zIndex: 2,
  },
  speechText: {
    fontFamily: FONTS.extraBold,
    fontSize: 13.5,
    color: COLORS.tealDeep,
  },
  mascotHalo: {
    width: 220,
    height: 220,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  title: {
    fontFamily: FONTS.extraBold,
    fontSize: 31,
    lineHeight: 36,
    color: COLORS.ink,
    textAlign: 'center',
    letterSpacing: -0.8,
    marginTop: 12,
  },
  subtitle: {
    fontFamily: FONTS.medium,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.inkSoft,
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 6,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 18,
  },
  miniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  miniPillText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  footer: {
    paddingBottom: 18,
    alignItems: 'center',
    gap: 12,
  },
  dots: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 99,
    backgroundColor: COLORS.borderStrong,
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.teal,
  },
  demoLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
  },
  demoLinkText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    color: COLORS.tealDark,
  },
});
