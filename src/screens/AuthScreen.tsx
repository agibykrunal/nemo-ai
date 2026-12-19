import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NemoMascot } from '../components/NemoMascot';
import { Card, InputField, PillButton } from '../components/UI';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, RADIUS } from '../theme';

export const AuthScreen: React.FC = () => {
  const { signUp, login, launchDemoMode, setStage } = useApp();
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'signup'
          ? await signUp(name, email, password)
          : await login(email, password);
      if (!res.ok) setError(res.error || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => setStage('splash')} style={styles.backBtn} hitSlop={8}>
            <Ionicons name="arrow-back" size={20} color={COLORS.ink} />
          </Pressable>

          <View style={styles.header}>
            <NemoMascot mood={mode === 'signup' ? 'happy' : 'waving'} size={108} showJar={mode === 'signup'} />
            <Text style={styles.title}>
              {mode === 'signup' ? 'Create your calm money space' : 'Welcome back to Nemo'}
            </Text>
            <Text style={styles.subtitle}>
              {mode === 'signup'
                ? 'Private, local-first workspace. No bank credentials required.'
                : 'Sign in to check your dashboard, budgets, and Nemo chats.'}
            </Text>
          </View>

          {/* Segmented toggle */}
          <View style={styles.toggle}>
            <Pressable
              onPress={() => {
                setMode('signup');
                setError('');
              }}
              style={[styles.toggleItem, mode === 'signup' && styles.toggleActive]}
            >
              <Text style={[styles.toggleText, mode === 'signup' && styles.toggleTextActive]}>Sign Up</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMode('login');
                setError('');
              }}
              style={[styles.toggleItem, mode === 'login' && styles.toggleActive]}
            >
              <Text style={[styles.toggleText, mode === 'login' && styles.toggleTextActive]}>Log In</Text>
            </Pressable>
          </View>

          <Card style={{ marginTop: 14 }}>
            {mode === 'signup' && (
              <InputField
                label="Full Name"
                placeholder="Maya Patel"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            )}
            <InputField
              label="Email Address"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <InputField
              label="Password"
              placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            {!!error && (
              <View style={styles.errBox}>
                <Ionicons name="alert-circle" size={16} color={COLORS.danger} />
                <Text style={styles.errText}>{error}</Text>
              </View>
            )}

            <PillButton
              label={mode === 'signup' ? 'Create My Account' : 'Log In'}
              icon={mode === 'signup' ? 'sparkles-outline' : 'log-in-outline'}
              loading={loading}
              onPress={handleSubmit}
              style={{ marginTop: 6 }}
            />
          </Card>

          {/* Demo mode shortcut */}
          <Card style={styles.demoCard} onPress={launchDemoMode}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={styles.demoIcon}>
                <Ionicons name="flash" size={20} color={COLORS.amberDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.demoTitle}>Explore Live Demo (Maya Patel)</Text>
                <Text style={styles.demoSub}>Pre-loaded statement, budgets, goals & Nemo chat</Text>
              </View>
              <Ionicons name="arrow-forward-circle" size={24} color={COLORS.teal} />
            </View>
          </Card>

          <View style={styles.trustRow}>
            <Ionicons name="lock-closed-outline" size={14} color={COLORS.inkMuted} />
            <Text style={styles.trustText}>Your data stays securely on your device.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 99,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  header: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  title: {
    fontFamily: FONTS.extraBold,
    fontSize: 25,
    color: COLORS.ink,
    textAlign: 'center',
    letterSpacing: -0.6,
    marginTop: 6,
  },
  subtitle: {
    fontFamily: FONTS.medium,
    fontSize: 13.5,
    color: COLORS.inkSoft,
    textAlign: 'center',
    marginTop: 5,
    paddingHorizontal: 14,
    lineHeight: 19,
  },
  toggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.cardMuted,
    borderRadius: RADIUS.pill,
    padding: 4,
  },
  toggleItem: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: COLORS.white,
  },
  toggleText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.inkMuted,
  },
  toggleTextActive: {
    color: COLORS.ink,
  },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.dangerSoft,
    padding: 10,
    borderRadius: RADIUS.sm,
    marginBottom: 10,
  },
  errText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    color: COLORS.danger,
  },
  demoCard: {
    marginTop: 14,
    backgroundColor: COLORS.amberSoft,
    borderColor: '#FFE29A',
    padding: 14,
  },
  demoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 14,
    color: COLORS.ink,
  },
  demoSub: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.inkSoft,
    marginTop: 1,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
  },
  trustText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
});
