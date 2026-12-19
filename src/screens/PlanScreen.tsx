import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { PaycheckSplitBar } from '../components/Charts';
import { NemoMascot } from '../components/NemoMascot';
import { Badge, Card, Chip, InputField, PillButton, ProgressBar, SectionHeader, SheetModal } from '../components/UI';
import { CATEGORY_MAP, CURRENCIES, EXPENSE_CATEGORIES } from '../constants';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, RADIUS } from '../theme';
import { ExpenseCategory, SavingsGoal } from '../types';
import { formatMoney } from '../utils/format';

const GOAL_EMOJIS = ['🛡️', '✈️', '🏠', '🚗', '🎓', '💻', '🎯', '💍'];
const GOAL_COLORS = [COLORS.teal, COLORS.lavender, COLORS.coral, COLORS.amberDark, COLORS.sky, COLORS.emerald];

export const PlanScreen: React.FC = () => {
  const {
    workspace,
    snapshot,
    updatePaycheckSplit,
    upsertCategoryBudget,
    addSavingsGoal,
    deleteSavingsGoal,
    contributeToGoal,
  } = useApp();

  const currency = workspace.profile.currency;
  const sym = CURRENCIES[currency].symbol;

  const [celebratingGoalId, setCelebratingGoalId] = useState<string | null>(null);

  // Split Modal
  const [splitOpen, setSplitOpen] = useState(false);
  const [essPct, setEssPct] = useState(String(workspace.profile.paycheckSplit.essentials));
  const [savPct, setSavPct] = useState(String(workspace.profile.paycheckSplit.savings));
  const [spdPct, setSpdPct] = useState(String(workspace.profile.paycheckSplit.spending));
  const [targetBudget, setTargetBudget] = useState(String(workspace.profile.monthlyBudgetTarget));

  // Category Cap Modal
  const [capCat, setCapCat] = useState<ExpenseCategory | null>(null);
  const [capVal, setCapVal] = useState('');

  // Add Goal Modal
  const [goalOpen, setGoalOpen] = useState(false);
  const [gTitle, setGTitle] = useState('');
  const [gTarget, setGTarget] = useState('');
  const [gCurrent, setGCurrent] = useState('0');
  const [gDate, setGDate] = useState(`${new Date().getFullYear() + 1}-06`);
  const [gEmoji, setGEmoji] = useState('🎯');
  const [gColor, setGColor] = useState<string>(COLORS.teal);

  const openSplit = () => {
    setEssPct(String(workspace.profile.paycheckSplit.essentials));
    setSavPct(String(workspace.profile.paycheckSplit.savings));
    setSpdPct(String(workspace.profile.paycheckSplit.spending));
    setTargetBudget(String(workspace.profile.monthlyBudgetTarget));
    setSplitOpen(true);
  };

  const saveSplit = () => {
    const e = Math.max(0, parseInt(essPct, 10) || 0);
    const s = Math.max(0, parseInt(savPct, 10) || 0);
    const p = Math.max(0, parseInt(spdPct, 10) || 0);
    const total = e + s + p;
    if (total === 0) return;
    const norm = {
      essentials: Math.round((e / total) * 100),
      savings: Math.round((s / total) * 100),
      spending: 100 - Math.round((e / total) * 100) - Math.round((s / total) * 100),
    };
    const bVal = parseFloat(targetBudget);
    updatePaycheckSplit(norm, isNaN(bVal) ? undefined : bVal);
    setSplitOpen(false);
  };

  const handleContribute = (goal: SavingsGoal, amount: number) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    contributeToGoal(goal.id, amount);
    setCelebratingGoalId(goal.id);
    setTimeout(() => setCelebratingGoalId(null), 2200);
  };

  const saveGoal = () => {
    const target = parseFloat(gTarget);
    const current = Math.max(0, parseFloat(gCurrent) || 0);
    if (!gTitle.trim() || isNaN(target) || target <= 0) return;
    addSavingsGoal({
      title: gTitle.trim(),
      targetAmount: target,
      currentAmount: Math.min(target, current),
      targetDate: gDate.trim() || `${new Date().getFullYear() + 1}-06`,
      emoji: gEmoji,
      color: gColor,
    });
    setGTitle('');
    setGTarget('');
    setGCurrent('0');
    setGoalOpen(false);
  };

  const { essentials, savings, spending } = workspace.profile.paycheckSplit;
  const inc = snapshot.monthlyIncome;

  const spentByCat = new Map<ExpenseCategory, number>();
  snapshot.categoryBreakdown.forEach((b) => spentByCat.set(b.category, b.spent));

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Budgets & Goals</Text>
            <Text style={styles.subtitle}>Shape every paycheck with calm clarity</Text>
          </View>
          <NemoMascot
            mood={celebratingGoalId ? 'celebrating' : snapshot.overBudgetCategories.length > 0 ? 'thinking' : 'happy'}
            size={62}
            showShadow={false}
          />
        </View>

        {/* Paycheck Split Card */}
        <Card style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <View>
              <Text style={styles.cardTitle}>Paycheck Split</Text>
              <Text style={styles.cardSub}>Monthly budget cap: {formatMoney(snapshot.monthlyBudgetTarget, currency)}</Text>
            </View>
            <Pressable onPress={openSplit} style={styles.editPill}>
              <Ionicons name="options-outline" size={14} color={COLORS.tealDeep} />
              <Text style={styles.editPillText}>Edit</Text>
            </Pressable>
          </View>

          <PaycheckSplitBar essentialsPct={essentials} savingsPct={savings} spendingPct={spending} height={18} />

          <View style={styles.splitLegend}>
            <View style={styles.splitCol}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <View style={[styles.dot, { backgroundColor: COLORS.teal }]} />
                <Text style={styles.splitName}>Essentials</Text>
              </View>
              <Text style={styles.splitPct}>{essentials}%</Text>
              <Text style={styles.splitAmt}>{formatMoney((inc * essentials) / 100, currency)}/mo</Text>
            </View>
            <View style={styles.splitCol}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <View style={[styles.dot, { backgroundColor: COLORS.lavender }]} />
                <Text style={styles.splitName}>Savings</Text>
              </View>
              <Text style={styles.splitPct}>{savings}%</Text>
              <Text style={styles.splitAmt}>{formatMoney((inc * savings) / 100, currency)}/mo</Text>
            </View>
            <View style={styles.splitCol}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <View style={[styles.dot, { backgroundColor: COLORS.amber }]} />
                <Text style={styles.splitName}>Fun & Flex</Text>
              </View>
              <Text style={styles.splitPct}>{spending}%</Text>
              <Text style={styles.splitAmt}>{formatMoney((inc * spending) / 100, currency)}/mo</Text>
            </View>
          </View>
        </Card>

        {/* Savings Goals */}
        <SectionHeader
          title="Savings Goals"
          subtitle={`${formatMoney(snapshot.totalGoalsSaved, currency)} saved toward ${formatMoney(snapshot.totalGoalsTarget, currency)}`}
          actionLabel="+ New Goal"
          onAction={() => setGoalOpen(true)}
        />
        <View style={{ gap: 10, marginBottom: 18 }}>
          {workspace.savingsGoals.length === 0 ? (
            <Card style={{ alignItems: 'center', paddingVertical: 20 }}>
              <Text style={{ fontSize: 32 }}>🪙</Text>
              <Text style={styles.emptyTitle}>Set your first savings goal</Text>
              <PillButton label="Create Goal" compact icon="add" onPress={() => setGoalOpen(true)} style={{ marginTop: 10 }} />
            </Card>
          ) : (
            workspace.savingsGoals.map((goal) => {
              const prog = goal.targetAmount > 0 ? goal.currentAmount / goal.targetAmount : 0;
              const isDone = prog >= 1;
              const isCeleb = celebratingGoalId === goal.id;
              return (
                <Card key={goal.id} style={isCeleb ? { borderColor: COLORS.teal, backgroundColor: COLORS.tealSoft } : undefined}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <Text style={{ fontSize: 24 }}>{goal.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.goalTitle}>{goal.title}</Text>
                        {isDone && <Badge label="REACHED!" bg={COLORS.emeraldSoft} color={COLORS.emerald} icon="trophy" />}
                        {isCeleb && !isDone && <Badge label="NICE BOOST!" bg={COLORS.white} color={COLORS.tealDeep} />}
                      </View>
                      <Text style={styles.goalSub}>
                        {formatMoney(goal.currentAmount, currency)} / {formatMoney(goal.targetAmount, currency)} · Target {goal.targetDate}
                      </Text>
                    </View>
                    <Pressable onPress={() => deleteSavingsGoal(goal.id)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={17} color={COLORS.inkLight} />
                    </Pressable>
                  </View>
                  <ProgressBar progress={prog} color={goal.color} height={10} />
                  {!isDone && (
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                      {[50, 150, 300].map((amt) => (
                        <Pressable
                          key={amt}
                          onPress={() => handleContribute(goal, amt)}
                          style={styles.boostBtn}
                        >
                          <Text style={styles.boostText}>+{formatMoney(amt, currency)}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </Card>
              );
            })
          )}
        </View>

        {/* Category Budgets */}
        <SectionHeader title="Category Caps" subtitle="Tap any row to adjust monthly limit" />
        <Card style={{ paddingVertical: 6 }}>
          {EXPENSE_CATEGORIES.filter((c) => c.id !== 'other').map((meta, idx, arr) => {
            const cap = workspace.categoryBudgets.find((b) => b.category === meta.id)?.limit || 0;
            const spent = spentByCat.get(meta.id) || 0;
            const ratio = cap > 0 ? spent / cap : 0;
            const over = cap > 0 && spent > cap;
            return (
              <Pressable
                key={meta.id}
                onPress={() => {
                  setCapCat(meta.id);
                  setCapVal(String(cap || ''));
                }}
                style={[styles.catRow, idx < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: COLORS.cardMuted }]}
              >
                <View style={[styles.catIcon, { backgroundColor: meta.softBg }]}>
                  <Ionicons name={meta.icon as any} size={17} color={meta.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
                    <Text style={styles.catLabel}>{meta.label}</Text>
                    <Text style={[styles.catAmt, over && { color: COLORS.danger }]}>
                      {formatMoney(spent, currency)}
                      <Text style={{ color: COLORS.inkMuted, fontFamily: FONTS.semiBold }}>
                        {' '}
                        / {cap > 0 ? formatMoney(cap, currency) : 'No cap'}
                      </Text>
                    </Text>
                  </View>
                  <ProgressBar
                    progress={ratio}
                    color={over ? COLORS.danger : ratio > 0.85 ? COLORS.amberDark : meta.color}
                    height={7}
                  />
                </View>
              </Pressable>
            );
          })}
        </Card>
      </ScrollView>

      {/* Edit Paycheck Split Modal */}
      <SheetModal
        visible={splitOpen}
        title="Edit Paycheck Plan"
        subtitle="Percentages auto-normalize to 100%"
        onClose={() => setSplitOpen(false)}
      >
        <InputField label="Total Monthly Budget Cap" prefix={sym} keyboardType="numeric" value={targetBudget} onChangeText={setTargetBudget} />
        <InputField label="Essentials (%) — Housing, Food, Bills" keyboardType="numeric" value={essPct} onChangeText={setEssPct} />
        <InputField label="Savings (%) — Goals & Safety Cushion" keyboardType="numeric" value={savPct} onChangeText={setSavPct} />
        <InputField label="Fun & Flex (%) — Dining, Shopping" keyboardType="numeric" value={spdPct} onChangeText={setSpdPct} />
        <PillButton label="Apply Plan" onPress={saveSplit} style={{ marginTop: 6 }} />
      </SheetModal>

      {/* Edit Category Limit Modal */}
      <SheetModal
        visible={capCat !== null}
        title={capCat ? CATEGORY_MAP[capCat].label : ''}
        subtitle="Set your monthly spending cap"
        onClose={() => setCapCat(null)}
      >
        <InputField label="Monthly Limit" prefix={sym} keyboardType="numeric" value={capVal} onChangeText={setCapVal} placeholder="250" />
        <PillButton
          label="Save Cap"
          onPress={() => {
            if (capCat) upsertCategoryBudget(capCat, Math.max(0, parseFloat(capVal) || 0));
            setCapCat(null);
          }}
        />
      </SheetModal>

      {/* New Savings Goal Modal */}
      <SheetModal
        visible={goalOpen}
        title="New Savings Goal"
        subtitle="Give Nemo a target to celebrate with you"
        onClose={() => setGoalOpen(false)}
      >
        <InputField label="Goal Title" value={gTitle} onChangeText={setGTitle} placeholder="e.g. Emergency Fund" />
        <InputField label="Target Amount" prefix={sym} keyboardType="numeric" value={gTarget} onChangeText={setGTarget} placeholder="5000" />
        <InputField label="Saved So Far" prefix={sym} keyboardType="numeric" value={gCurrent} onChangeText={setGCurrent} placeholder="0" />
        <InputField label="Target Month (YYYY-MM)" value={gDate} onChangeText={setGDate} placeholder="2027-06" />
        <Text style={styles.modalLabel}>Pick an Icon</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {GOAL_EMOJIS.map((em) => (
            <Pressable
              key={em}
              onPress={() => setGEmoji(em)}
              style={[styles.emojiBox, gEmoji === em && { borderColor: COLORS.teal, backgroundColor: COLORS.tealSoft }]}
            >
              <Text style={{ fontSize: 20 }}>{em}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.modalLabel}>Accent Color</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
          {GOAL_COLORS.map((col) => (
            <Pressable
              key={col}
              onPress={() => setGColor(col)}
              style={[styles.colorDot, { backgroundColor: col }, gColor === col && styles.colorDotActive]}
            />
          ))}
        </View>
        <PillButton label="Create Goal" onPress={saveGoal} />
      </SheetModal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingHorizontal: 16, paddingBottom: 112 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, paddingBottom: 10 },
  title: { fontFamily: FONTS.extraBold, fontSize: 23, color: COLORS.ink, letterSpacing: -0.5 },
  subtitle: { fontFamily: FONTS.medium, fontSize: 12.5, color: COLORS.inkMuted },
  cardTitle: { fontFamily: FONTS.extraBold, fontSize: 16.5, color: COLORS.ink },
  cardSub: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.inkMuted, marginTop: 1 },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.tealSoft,
  },
  editPillText: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.tealDeep },
  splitLegend: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  splitCol: { flex: 1 },
  dot: { width: 9, height: 9, borderRadius: 99 },
  splitName: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.inkSoft },
  splitPct: { fontFamily: FONTS.extraBold, fontSize: 19, color: COLORS.ink, marginTop: 2 },
  splitAmt: { fontFamily: FONTS.semiBold, fontSize: 11.5, color: COLORS.inkMuted },
  goalTitle: { fontFamily: FONTS.extraBold, fontSize: 15, color: COLORS.ink },
  goalSub: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.inkMuted, marginTop: 1 },
  boostBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.tealSoft,
    borderWidth: 1,
    borderColor: COLORS.tealSoftBorder,
  },
  boostText: { fontFamily: FONTS.extraBold, fontSize: 12, color: COLORS.tealDeep },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11 },
  catIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  catLabel: { fontFamily: FONTS.bold, fontSize: 13.5, color: COLORS.ink },
  catAmt: { fontFamily: FONTS.extraBold, fontSize: 12.5, color: COLORS.ink },
  emptyTitle: { fontFamily: FONTS.extraBold, fontSize: 15.5, color: COLORS.ink, marginTop: 6 },
  modalLabel: { fontFamily: FONTS.bold, fontSize: 12.5, color: COLORS.inkSoft, marginBottom: 8 },
  emojiBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.4,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  colorDot: { width: 30, height: 30, borderRadius: 99 },
  colorDotActive: { borderWidth: 3, borderColor: COLORS.ink },
});
