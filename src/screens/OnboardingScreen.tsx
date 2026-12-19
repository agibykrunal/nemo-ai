import React, { useEffect, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import { NemoMascot } from '../components/NemoMascot';
import { Badge, Card, Chip, InputField, PillButton, ProgressBar } from '../components/UI';
import {
  AGE_RANGES,
  CURRENCIES,
  EMPLOYMENT_STATUSES,
  EXPENSE_CATEGORIES,
  FINANCIAL_CHALLENGES,
  FINANCIAL_GOALS,
  INCOME_SOURCES,
  PAY_FREQUENCIES,
} from '../constants';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, RADIUS } from '../theme';
import { CurrencyCode, EmploymentStatus, ExpenseCategory, IncomeSource, PayFrequency } from '../types';
import { formatMoney, makeId, normalizeToMonthly, todayISO } from '../utils/format';
import { StatementUploadModal } from './StatementUploadModal';

const TOTAL_STEPS = 7;

const STEP_PROMPTS = [
  'First, tell me a little about yourself — your name, currency, and work setup.',
  'How much do you typically earn, and how often do you get paid?',
  'Roughly what do you spend each month? Estimates are totally fine!',
  'What do your savings and monthly debt commitments look like?',
  'What financial goals matter most to you right now?',
  'Want to upload your latest bank statement? You can also skip this anytime.',
  'Here is your personalized picture! Double-check anything before launching your dashboard.',
];

export const OnboardingScreen: React.FC = () => {
  const { workspace, completeOnboarding, importStatementDrafts } = useApp();
  const [step, setStep] = useState(0);
  const [voiceMode, setVoiceMode] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [statementUploaded, setStatementUploaded] = useState(workspace.profile.hasUploadedStatement);
  const pulse = useRef(new Animated.Value(1)).current;

  // Form state (pre-populated from existing profile so edits work seamlessly)
  const [name, setName] = useState(workspace.profile.name || '');
  const [currency, setCurrency] = useState<CurrencyCode>(workspace.profile.currency || 'USD');
  const [ageRange, setAgeRange] = useState(workspace.profile.ageRange || '25–34');
  const [employment, setEmployment] = useState<EmploymentStatus>(workspace.profile.employmentStatus || 'Employed');
  const [occupation, setOccupation] = useState(workspace.profile.occupation || '');

  const [incomeAmt, setIncomeAmt] = useState('4200');
  const [incomeSource, setIncomeSource] = useState<IncomeSource>(workspace.profile.primaryIncomeSource || 'Salary');
  const [extraIncome, setExtraIncome] = useState('0');
  const [payFreq, setPayFreq] = useState<PayFrequency>(workspace.profile.payFrequency || 'Monthly');

  const [expDrafts, setExpDrafts] = useState<Record<ExpenseCategory, string>>({
    housing: '1300',
    groceries: '380',
    transport: '140',
    utilities: '130',
    dining: '210',
    shopping: '180',
    entertainment: '90',
    subscriptions: '55',
    healthcare: '60',
    other: '0',
  });

  const [currentSavings, setCurrentSavings] = useState(String(workspace.profile.currentSavings || 2500));
  const [existingDebt, setExistingDebt] = useState(String(workspace.profile.existingDebt || 0));
  const [monthlyDebt, setMonthlyDebt] = useState(String(workspace.profile.monthlyDebtPayment || 0));
  const [otherCommitments, setOtherCommitments] = useState(String(workspace.profile.otherCommitments || 0));

  const [goals, setGoals] = useState<string[]>(workspace.profile.goals || ['Build savings']);
  const [challenges, setChallenges] = useState<string[]>(workspace.profile.challenges || []);

  // Voice read-aloud when toggling voice mode or moving steps
  useEffect(() => {
    if (!voiceMode) {
      Speech.stop();
      return;
    }
    try {
      Speech.stop();
      Speech.speak(STEP_PROMPTS[step], { rate: 1.0, pitch: 1.05 });
    } catch {
      // safe fallback
    }
    return () => {
      try { Speech.stop(); } catch {}
    };
  }, [voiceMode, step]);

  // Animated mic pulse ring
  useEffect(() => {
    if (!listening) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.18, duration: 500, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [listening, pulse]);

  const simulateVoiceCapture = () => {
    if (listening) {
      setListening(false);
      return;
    }
    setListening(true);
    setVoiceTranscript('Listening… speak naturally to Nemo');
    setTimeout(() => {
      setListening(false);
      if (step === 0) {
        setVoiceTranscript('Heard: "I’m Maya, employed as a designer, age 25 to 34."');
        if (!name.trim()) setName('Maya');
        if (!occupation.trim()) setOccupation('Product Designer');
        setEmployment('Employed');
      } else if (step === 1) {
        setVoiceTranscript('Heard: "I earn 4,500 a month from my salary and about 400 freelance."');
        setIncomeAmt('4500');
        setExtraIncome('400');
        setPayFreq('Monthly');
      } else if (step === 2) {
        setVoiceTranscript('Heard: "Rent is 1,350, groceries around 400, subscriptions about 60."');
        setExpDrafts((p) => ({ ...p, housing: '1350', groceries: '400', subscriptions: '60' }));
      } else if (step === 3) {
        setVoiceTranscript('Heard: "I have 5,000 saved and pay 180 a month toward debt."');
        setCurrentSavings('5000');
        setMonthlyDebt('180');
      } else if (step === 4) {
        setVoiceTranscript('Heard: "I want to build savings and reduce unnecessary spending."');
        setGoals(['Build savings', 'Reduce unnecessary spending']);
      } else {
        setVoiceTranscript('Heard: "Everything looks good — take me to my dashboard!"');
      }
    }, 1500);
  };

  const num = (v: string) => {
    const n = parseFloat(v.replace(/[^0-9.]/g, ''));
    return isNaN(n) ? 0 : n;
  };

  const monthlyIncomeEst =
    normalizeToMonthly(num(incomeAmt), payFreq) + num(extraIncome);
  const monthlyExpensesEst = Object.values(expDrafts).reduce((s, v) => s + num(v), 0);
  const monthlyCommitments = num(monthlyDebt) + num(otherCommitments);
  const leftover = monthlyIncomeEst - monthlyExpensesEst - monthlyCommitments;
  const sym = CURRENCIES[currency].symbol;

  const toggleArr = (arr: string[], setArr: (v: string[]) => void, item: string) => {
    setArr(arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item]);
  };

  const handleFinish = () => {
    const today = todayISO();
    const newIncomes = [
      ...(num(incomeAmt) > 0
        ? [
            {
              id: makeId('onb-inc'),
              amount: num(incomeAmt),
              source: incomeSource,
              label: `Primary ${incomeSource}`,
              frequency: payFreq,
              date: today,
              isEstimate: !statementUploaded,
              sourceType: 'onboarding' as const,
            },
          ]
        : []),
      ...(num(extraIncome) > 0
        ? [
            {
              id: makeId('onb-inc2'),
              amount: num(extraIncome),
              source: 'Side hustle' as IncomeSource,
              label: 'Additional Income',
              frequency: 'Monthly' as PayFrequency,
              date: today,
              isEstimate: true,
              sourceType: 'onboarding' as const,
            },
          ]
        : []),
    ];

    const newExpenses = Object.entries(expDrafts)
      .filter(([, val]) => num(val) > 0)
      .map(([cat, val]) => ({
        id: makeId('onb-exp'),
        amount: num(val),
        category: cat as ExpenseCategory,
        description: `Monthly ${cat.charAt(0).toUpperCase() + cat.slice(1)} (est.)`,
        date: today,
        isEstimate: true,
        isRecurring: ['housing', 'utilities', 'subscriptions'].includes(cat),
        sourceType: 'onboarding' as const,
      }));

    const newBudgets = Object.entries(expDrafts)
      .filter(([, val]) => num(val) > 0)
      .map(([cat, val]) => ({
        category: cat as ExpenseCategory,
        limit: Math.round(num(val) * 1.05),
      }));

    completeOnboarding({
      profilePatch: {
        name: name.trim() || workspace.profile.name || 'Friend',
        currency,
        ageRange,
        employmentStatus: employment,
        occupation: occupation.trim(),
        primaryIncomeSource: incomeSource,
        payFrequency: payFreq,
        currentSavings: num(currentSavings),
        existingDebt: num(existingDebt),
        monthlyDebtPayment: num(monthlyDebt),
        otherCommitments: num(otherCommitments),
        goals,
        challenges,
        hasUploadedStatement: statementUploaded,
        monthlyBudgetTarget: Math.round(Math.max(monthlyExpensesEst * 1.05, 500)),
      },
      incomes: statementUploaded && workspace.incomes.length > 0 ? undefined : newIncomes,
      expenses: statementUploaded && workspace.expenses.length > 0 ? undefined : newExpenses,
      categoryBudgets: newBudgets.length > 0 ? newBudgets : undefined,
    });
  };

  return (
    <SafeAreaView style={styles.root}>
      {/* Top progress header */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          style={[styles.iconBtn, step === 0 && { opacity: 0.35 }]}
        >
          <Ionicons name="arrow-back" size={20} color={COLORS.ink} />
        </Pressable>

        <View style={{ flex: 1, marginHorizontal: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text style={styles.stepLbl}>Step {step + 1} of {TOTAL_STEPS}</Text>
            <Text style={styles.stepPct}>{Math.round(((step + 1) / TOTAL_STEPS) * 100)}%</Text>
          </View>
          <ProgressBar progress={(step + 1) / TOTAL_STEPS} height={7} />
        </View>

        <Pressable
          onPress={() => setVoiceMode((v) => !v)}
          style={[styles.voiceToggle, voiceMode && styles.voiceToggleActive]}
        >
          <Ionicons name={voiceMode ? 'volume-high' : 'mic-outline'} size={17} color={voiceMode ? COLORS.white : COLORS.tealDeep} />
          <Text style={[styles.voiceText, voiceMode && { color: COLORS.white }]}>Voice</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* Nemo conversational guide card */}
          <Card style={styles.nemoPromptCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <NemoMascot
                mood={listening ? 'curious' : step === 6 ? 'celebrating' : step === 5 ? 'thinking' : 'happy'}
                size={64}
                showShadow={false}
                showSparkles={step === 6}
              />
              <View style={{ flex: 1 }}>
                <Badge label={voiceMode ? 'VOICE MODE ON' : 'NEMO GUIDE'} bg={voiceMode ? COLORS.lavenderSoft : COLORS.tealSoft} color={voiceMode ? '#6348C9' : COLORS.tealDeep} />
                <Text style={styles.promptText}>{STEP_PROMPTS[step]}</Text>
              </View>
            </View>

            {voiceMode && (
              <View style={styles.voicePanel}>
                <Animated.View style={{ transform: [{ scale: pulse }] }}>
                  <Pressable onPress={simulateVoiceCapture} style={[styles.micBtn, listening && { backgroundColor: COLORS.coral }]}>
                    <Ionicons name={listening ? 'stop' : 'mic'} size={22} color={COLORS.white} />
                  </Pressable>
                </Animated.View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.voiceStatus}>
                    {listening ? 'Listening… tap to stop' : 'Tap mic to answer by voice'}
                  </Text>
                  <Text style={styles.voiceHint} numberOfLines={2}>
                    {voiceTranscript || 'Nemo reads each question aloud and fills your answers automatically.'}
                  </Text>
                </View>
              </View>
            )}
          </Card>

          {/* STEP 0: Personal info */}
          {step === 0 && (
            <Card>
              <Text style={styles.cardTitle}>About you</Text>
              <InputField label="First & Last Name" placeholder="Maya Patel" value={name} onChangeText={setName} />
              <Text style={styles.label}>Preferred Currency</Text>
              <View style={styles.chipWrap}>
                {(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => (
                  <Chip key={c} label={`${CURRENCIES[c].symbol} ${c}`} active={currency === c} onPress={() => setCurrency(c)} />
                ))}
              </View>
              <Text style={[styles.label, { marginTop: 14 }]}>Age Range</Text>
              <View style={styles.chipWrap}>
                {AGE_RANGES.map((a) => (
                  <Chip key={a} label={a} active={ageRange === a} onPress={() => setAgeRange(a)} />
                ))}
              </View>
              <Text style={[styles.label, { marginTop: 14 }]}>Employment Status</Text>
              <View style={styles.chipWrap}>
                {EMPLOYMENT_STATUSES.map((e) => (
                  <Chip key={e} label={e} active={employment === e} onPress={() => setEmployment(e)} />
                ))}
              </View>
              <View style={{ marginTop: 14 }}>
                <InputField label="Occupation (optional)" placeholder="e.g. Software Engineer, Designer" value={occupation} onChangeText={setOccupation} />
              </View>
            </Card>
          )}

          {/* STEP 1: Income */}
          {step === 1 && (
            <Card>
              <Text style={styles.cardTitle}>Your income</Text>
              <InputField label="Take-home amount per paycheck" prefix={sym} keyboardType="numeric" value={incomeAmt} onChangeText={setIncomeAmt} placeholder="4200" />
              <Text style={styles.label}>Pay Frequency</Text>
              <View style={styles.chipWrap}>
                {PAY_FREQUENCIES.map((f) => (
                  <Chip key={f} label={f} active={payFreq === f} onPress={() => setPayFreq(f)} />
                ))}
              </View>
              <Text style={[styles.label, { marginTop: 14 }]}>Primary Income Source</Text>
              <View style={styles.chipWrap}>
                {INCOME_SOURCES.map((s) => (
                  <Chip key={s.id} label={s.id} icon={s.icon} active={incomeSource === s.id} onPress={() => setIncomeSource(s.id)} />
                ))}
              </View>
              <View style={{ marginTop: 14 }}>
                <InputField label="Extra monthly income (optional)" prefix={sym} keyboardType="numeric" value={extraIncome} onChangeText={setExtraIncome} placeholder="0" />
              </View>
              <View style={styles.calcBanner}>
                <Text style={styles.calcLbl}>Estimated monthly income</Text>
                <Text style={styles.calcVal}>{formatMoney(monthlyIncomeEst, currency)}</Text>
              </View>
            </Card>
          )}

          {/* STEP 2: Expenses */}
          {step === 2 && (
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <Text style={styles.cardTitle}>Monthly expenses</Text>
                <Badge label="ESTIMATES" bg={COLORS.amberSoft} color={COLORS.amberDark} />
              </View>
              {EXPENSE_CATEGORIES.map((cat) => (
                <View key={cat.id} style={styles.expRow}>
                  <View style={[styles.expIcon, { backgroundColor: cat.softBg }]}>
                    <Ionicons name={cat.icon as any} size={18} color={cat.color} />
                  </View>
                  <Text style={styles.expLabel}>{cat.label}</Text>
                  <View style={styles.expInputBox}>
                    <Text style={styles.expSym}>{sym}</Text>
                    <TextInput
                      keyboardType="numeric"
                      value={expDrafts[cat.id]}
                      onChangeText={(t) => setExpDrafts((p) => ({ ...p, [cat.id]: t }))}
                      style={styles.expInput}
                      placeholder="0"
                      placeholderTextColor={COLORS.inkLight}
                    />
                  </View>
                </View>
              ))}
              <View style={styles.calcBanner}>
                <Text style={styles.calcLbl}>Total estimated monthly spending</Text>
                <Text style={styles.calcVal}>{formatMoney(monthlyExpensesEst, currency)}</Text>
              </View>
            </Card>
          )}

          {/* STEP 3: Savings & Debt */}
          {step === 3 && (
            <Card>
              <Text style={styles.cardTitle}>Savings & commitments</Text>
              <InputField label="Current total savings" prefix={sym} keyboardType="numeric" value={currentSavings} onChangeText={setCurrentSavings} placeholder="0" />
              <InputField label="Existing debt balance (optional)" prefix={sym} keyboardType="numeric" value={existingDebt} onChangeText={setExistingDebt} placeholder="0" />
              <InputField label="Monthly debt repayments" prefix={sym} keyboardType="numeric" value={monthlyDebt} onChangeText={setMonthlyDebt} placeholder="0" />
              <InputField label="Other fixed commitments (family, tuition)" prefix={sym} keyboardType="numeric" value={otherCommitments} onChangeText={setOtherCommitments} placeholder="0" />
            </Card>
          )}

          {/* STEP 4: Goals & Challenges */}
          {step === 4 && (
            <View style={{ gap: 12 }}>
              <Card>
                <Text style={styles.cardTitle}>Your financial goals</Text>
                <Text style={styles.subHint}>Select one or more priorities</Text>
                <View style={styles.goalGrid}>
                  {FINANCIAL_GOALS.map((g) => {
                    const active = goals.includes(g.id);
                    return (
                      <Pressable
                        key={g.id}
                        onPress={() => toggleArr(goals, setGoals, g.id)}
                        style={[styles.goalTile, active && { borderColor: COLORS.teal, backgroundColor: COLORS.tealSoft }]}
                      >
                        <Ionicons name={g.icon as any} size={20} color={active ? COLORS.tealDeep : g.color} />
                        <Text style={[styles.goalTileText, active && { color: COLORS.tealDeep }]}>{g.id}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Card>

              <Card>
                <Text style={styles.cardTitle}>Biggest challenges</Text>
                <View style={{ gap: 8, marginTop: 6 }}>
                  {FINANCIAL_CHALLENGES.map((ch) => {
                    const active = challenges.includes(ch);
                    return (
                      <Pressable
                        key={ch}
                        onPress={() => toggleArr(challenges, setChallenges, ch)}
                        style={[styles.checkRow, active && { borderColor: COLORS.teal, backgroundColor: COLORS.tealSoft }]}
                      >
                        <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={active ? COLORS.teal : COLORS.inkLight} />
                        <Text style={[styles.checkText, active && { color: COLORS.tealDeep, fontFamily: FONTS.bold }]}>{ch}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Card>
            </View>
          )}

          {/* STEP 5: Bank Statement Upload */}
          {step === 5 && (
            <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
              <View style={styles.stmtHeroIcon}>
                <Ionicons name={statementUploaded ? 'checkmark-circle' : 'document-text-outline'} size={36} color={statementUploaded ? COLORS.emerald : COLORS.tealDark} />
              </View>
              <Text style={[styles.cardTitle, { textAlign: 'center', marginTop: 12 }]}>
                {statementUploaded ? 'Bank statement linked!' : 'Upload a bank statement'}
              </Text>
              <Text style={[styles.subHint, { textAlign: 'center', marginTop: 4, paddingHorizontal: 10 }]}>
                {statementUploaded
                  ? `Extracted transactions from ${workspace.lastStatementName || 'your statement'} are ready on your dashboard.`
                  : 'Boost Nemo’s accuracy with real transaction dates, merchants, and categories. You can also skip this and continue manually.'}
              </Text>
              <PillButton
                label={statementUploaded ? 'Upload Another Statement' : 'Upload PDF / CSV Statement'}
                icon="cloud-upload-outline"
                onPress={() => setUploadOpen(true)}
                style={{ marginTop: 18, width: '100%' }}
              />
            </Card>
          )}

          {/* STEP 6: Summary & Edit */}
          {step === 6 && (
            <View style={{ gap: 12 }}>
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={styles.cardTitle}>Your financial snapshot</Text>
                  <Badge label={statementUploaded ? 'MIXED ACTUAL + EST.' : 'ESTIMATED'} bg={statementUploaded ? COLORS.tealSoft : COLORS.amberSoft} color={statementUploaded ? COLORS.tealDeep : COLORS.amberDark} />
                </View>
                <View style={styles.sumGrid}>
                  <View style={styles.sumBox}>
                    <Text style={styles.sumLbl}>Monthly Income</Text>
                    <Text style={[styles.sumVal, { color: COLORS.emerald }]}>{formatMoney(monthlyIncomeEst, currency)}</Text>
                  </View>
                  <View style={styles.sumBox}>
                    <Text style={styles.sumLbl}>Monthly Expenses</Text>
                    <Text style={[styles.sumVal, { color: COLORS.coralDark }]}>{formatMoney(monthlyExpensesEst, currency)}</Text>
                  </View>
                  <View style={styles.sumBox}>
                    <Text style={styles.sumLbl}>Left After Bills</Text>
                    <Text style={[styles.sumVal, { color: leftover >= 0 ? COLORS.tealDeep : COLORS.danger }]}>{formatMoney(leftover, currency)}</Text>
                  </View>
                  <View style={styles.sumBox}>
                    <Text style={styles.sumLbl}>Current Savings</Text>
                    <Text style={styles.sumVal}>{formatMoney(num(currentSavings), currency)}</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                  <Pressable onPress={() => setStep(0)}><Badge label="Edit Profile" bg={COLORS.cardMuted} color={COLORS.inkSoft} icon="pencil" /></Pressable>
                  <Pressable onPress={() => setStep(1)}><Badge label="Edit Income" bg={COLORS.cardMuted} color={COLORS.inkSoft} icon="pencil" /></Pressable>
                  <Pressable onPress={() => setStep(2)}><Badge label="Edit Expenses" bg={COLORS.cardMuted} color={COLORS.inkSoft} icon="pencil" /></Pressable>
                  <Pressable onPress={() => setStep(4)}><Badge label="Edit Goals" bg={COLORS.cardMuted} color={COLORS.inkSoft} icon="pencil" /></Pressable>
                </View>
              </Card>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom CTA */}
      <View style={styles.footer}>
        {step === 5 && !statementUploaded ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <PillButton label="Skip for now" variant="outline" onPress={() => setStep(6)} style={{ flex: 1 }} />
            <PillButton label="Continue" icon="arrow-forward" onPress={() => setStep(6)} style={{ flex: 1 }} />
          </View>
        ) : step < TOTAL_STEPS - 1 ? (
          <PillButton label="Continue" icon="arrow-forward" onPress={() => setStep((s) => s + 1)} />
        ) : (
          <PillButton label="Launch My Dashboard" icon="sparkles" onPress={handleFinish} />
        )}
      </View>

      <StatementUploadModal
        visible={uploadOpen}
        currency={currency}
        onClose={() => setUploadOpen(false)}
        onImport={(drafts, fName) => {
          importStatementDrafts(drafts, fName);
          setStatementUploaded(true);
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 99,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLbl: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.inkSoft },
  stepPct: { fontFamily: FONTS.extraBold, fontSize: 12, color: COLORS.tealDeep },
  voiceToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.tealSoft,
    borderWidth: 1,
    borderColor: COLORS.tealSoftBorder,
  },
  voiceToggleActive: {
    backgroundColor: '#7D63EC',
    borderColor: '#7D63EC',
  },
  voiceText: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.tealDeep },
  scroll: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  nemoPromptCard: { backgroundColor: COLORS.white, padding: 14 },
  promptText: { fontFamily: FONTS.bold, fontSize: 14, color: COLORS.ink, marginTop: 5, lineHeight: 19 },
  voicePanel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  micBtn: {
    width: 48,
    height: 48,
    borderRadius: 99,
    backgroundColor: '#7D63EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceStatus: { fontFamily: FONTS.extraBold, fontSize: 13.5, color: COLORS.ink },
  voiceHint: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.inkMuted, marginTop: 1 },
  cardTitle: { fontFamily: FONTS.extraBold, fontSize: 18, color: COLORS.ink, marginBottom: 10, letterSpacing: -0.3 },
  subHint: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.inkMuted, marginBottom: 8 },
  label: { fontFamily: FONTS.bold, fontSize: 12.5, color: COLORS.inkSoft, marginBottom: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  calcBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.tealSoft,
    borderRadius: RADIUS.md,
    padding: 13,
    marginTop: 12,
  },
  calcLbl: { fontFamily: FONTS.bold, fontSize: 12.5, color: COLORS.tealDeep },
  calcVal: { fontFamily: FONTS.extraBold, fontSize: 18, color: COLORS.tealDeep },
  expRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardMuted,
  },
  expIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  expLabel: { flex: 1, fontFamily: FONTS.bold, fontSize: 13.5, color: COLORS.ink },
  expInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    width: 104,
  },
  expSym: { fontFamily: FONTS.bold, fontSize: 14, color: COLORS.inkMuted, marginRight: 3 },
  expInput: { flex: 1, fontFamily: FONTS.extraBold, fontSize: 14.5, color: COLORS.ink, paddingVertical: 7, textAlign: 'right' },
  goalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  goalTile: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 8,
  },
  goalTileText: { fontFamily: FONTS.bold, fontSize: 13, color: COLORS.ink },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    backgroundColor: COLORS.surface,
  },
  checkText: { flex: 1, fontFamily: FONTS.semiBold, fontSize: 13.5, color: COLORS.inkSoft },
  stmtHeroIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sumGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  sumBox: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sumLbl: { fontFamily: FONTS.semiBold, fontSize: 11.5, color: COLORS.inkMuted },
  sumVal: { fontFamily: FONTS.extraBold, fontSize: 17, color: COLORS.ink, marginTop: 3 },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
    backgroundColor: COLORS.bg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
