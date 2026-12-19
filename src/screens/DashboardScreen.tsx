import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { DonutBreakdownChart } from '../components/Charts';
import { NemoMascot } from '../components/NemoMascot';
import { Badge, Card, PillButton, ProgressBar, SectionHeader } from '../components/UI';
import { CATEGORY_MAP } from '../constants';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, RADIUS, SHADOW } from '../theme';
import { formatMoney, formatShortDate } from '../utils/format';
import { StatementUploadModal } from './StatementUploadModal';

export const DashboardScreen: React.FC = () => {
  const { workspace, snapshot, setActiveTab, importStatementDrafts } = useApp();
  const [uploadOpen, setUploadOpen] = useState(false);

  const currency = workspace.profile.currency;
  const firstName = workspace.profile.name.split(' ')[0] || 'friend';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const heroMood = snapshot.isOverspending
    ? 'worried'
    : snapshot.savingsRate >= 25
    ? 'celebrating'
    : snapshot.overBudgetCategories.length > 0
    ? 'thinking'
    : 'happy';

  const recentExpenses = [...workspace.expenses]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>{greeting}, {firstName} 👋</Text>
            <Text style={styles.dateText}>
              {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} · {snapshot.daysRemainingInMonth}d left
            </Text>
          </View>
          <Pressable onPress={() => setActiveTab('chat')} style={styles.nemoPill}>
            <Ionicons name="sparkles" size={14} color={COLORS.tealDeep} />
            <Text style={styles.nemoPillText}>Ask Nemo</Text>
          </Pressable>
        </View>

        {/* Hero Safe-to-Spend & Live Nemo Card */}
        <LinearGradient
          colors={snapshot.isOverspending ? ['#FFE9EE', '#FFF6F8'] : ['#DCF8F3', '#F0ECFF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroCard, SHADOW.card]}
        >
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Badge
                label={snapshot.hasEstimatedData && !snapshot.hasActualData ? 'ESTIMATED' : snapshot.hasEstimatedData ? 'ACTUAL + EST.' : 'ACTUAL'}
                bg={COLORS.white}
                color={snapshot.isOverspending ? COLORS.coralDark : COLORS.tealDeep}
              />
              {workspace.profile.hasUploadedStatement && (
                <Badge label="PDF SYNCED" bg="rgba(255,255,255,0.75)" color={COLORS.inkSoft} icon="checkmark-circle" />
              )}
            </View>

            <Text style={styles.heroLabel}>
              {snapshot.isOverspending ? 'Over monthly income by' : 'Available after commitments'}
            </Text>
            <Text style={[styles.heroValue, snapshot.isOverspending && { color: COLORS.danger }]}>
              {formatMoney(Math.abs(snapshot.afterDebtBalance), currency)}
            </Text>
            <Text style={styles.heroSub}>
              {snapshot.isOverspending
                ? 'Let’s trim flexible spending to get back into green.'
                : `${formatMoney(snapshot.dailySafeSpend, currency)}/day safe to spend`}
            </Text>
          </View>

          <Pressable onPress={() => setActiveTab('chat')}>
            <NemoMascot
              mood={heroMood}
              size={104}
              showJar={!snapshot.isOverspending}
            />
          </Pressable>
        </LinearGradient>

        {/* KPI Strip: Income / Expenses / Savings */}
        <View style={styles.kpiRow}>
          <Pressable style={styles.kpiCard} onPress={() => setActiveTab('money')}>
            <View style={[styles.kpiDot, { backgroundColor: COLORS.emeraldSoft }]}>
              <Ionicons name="arrow-down" size={14} color={COLORS.emerald} />
            </View>
            <Text style={styles.kpiLabel}>Income</Text>
            <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatMoney(snapshot.monthlyIncome, currency, { compact: snapshot.monthlyIncome >= 10000 })}
            </Text>
          </Pressable>
          <Pressable style={styles.kpiCard} onPress={() => setActiveTab('money')}>
            <View style={[styles.kpiDot, { backgroundColor: COLORS.coralSoft }]}>
              <Ionicons name="arrow-up" size={14} color={COLORS.coralDark} />
            </View>
            <Text style={styles.kpiLabel}>Expenses</Text>
            <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatMoney(snapshot.monthlyExpenses, currency, { compact: snapshot.monthlyExpenses >= 10000 })}
            </Text>
          </Pressable>
          <Pressable style={styles.kpiCard} onPress={() => setActiveTab('plan')}>
            <View style={[styles.kpiDot, { backgroundColor: COLORS.lavenderSoft }]}>
              <Ionicons name="sparkles" size={14} color={COLORS.lavender} />
            </View>
            <Text style={styles.kpiLabel}>Savings</Text>
            <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatMoney(workspace.profile.currentSavings, currency, { compact: workspace.profile.currentSavings >= 10000 })}
            </Text>
          </Pressable>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickRow}>
          <Pressable style={styles.quickBtn} onPress={() => setActiveTab('money')}>
            <Ionicons name="add-circle-outline" size={20} color={COLORS.tealDark} />
            <Text style={styles.quickText}>Add Entry</Text>
          </Pressable>
          <Pressable style={styles.quickBtn} onPress={() => setUploadOpen(true)}>
            <Ionicons name="document-text-outline" size={20} color="#6348C9" />
            <Text style={styles.quickText}>Scan PDF</Text>
          </Pressable>
          <Pressable style={styles.quickBtn} onPress={() => setActiveTab('plan')}>
            <Ionicons name="pie-chart-outline" size={20} color={COLORS.amberDark} />
            <Text style={styles.quickText}>Budgets</Text>
          </Pressable>
          <Pressable style={styles.quickBtn} onPress={() => setActiveTab('chat')}>
            <Ionicons name="chatbubbles-outline" size={20} color={COLORS.coralDark} />
            <Text style={styles.quickText}>Talk</Text>
          </Pressable>
        </View>

        {/* Nemo Insights Carousel */}
        <SectionHeader title="Nemo Insights" subtitle="Personalized from your real data" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 16 }}>
          {snapshot.insights.map((ins) => {
            const bg = ins.tone === 'warning' ? COLORS.coralSoft : ins.tone === 'positive' ? COLORS.emeraldSoft : COLORS.lavenderSoft;
            const fg = ins.tone === 'warning' ? COLORS.coralDark : ins.tone === 'positive' ? COLORS.emerald : '#6348C9';
            return (
              <Card
                key={ins.id}
                style={styles.insightCard}
                onPress={() => ins.route && setActiveTab(ins.route)}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Badge label={ins.metric || ins.tone.toUpperCase()} bg={bg} color={fg} />
                  <NemoMascot mood={ins.mood} size={42} showShadow={false} showSparkles={false} />
                </View>
                <Text style={styles.insightTitle}>{ins.title}</Text>
                <Text style={styles.insightBody} numberOfLines={3}>{ins.body}</Text>
                {ins.cta && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 }}>
                    <Text style={[styles.insightCta, { color: fg }]}>{ins.cta}</Text>
                    <Ionicons name="arrow-forward" size={13} color={fg} />
                  </View>
                )}
              </Card>
            );
          })}
        </ScrollView>

        {/* Expense Breakdown Donut */}
        <View style={{ marginTop: 18 }}>
          <SectionHeader title="Where the month goes" actionLabel="Full ledger" onAction={() => setActiveTab('money')} />
          <Card>
            {snapshot.categoryBreakdown.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 14 }}>
                <NemoMascot mood="curious" size={72} showShadow={false} />
                <Text style={styles.emptyText}>Log expenses or scan a bank statement to see your breakdown.</Text>
                <PillButton label="Add Expense" compact onPress={() => setActiveTab('money')} style={{ marginTop: 10 }} />
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                <DonutBreakdownChart
                  items={snapshot.categoryBreakdown}
                  total={snapshot.monthlyExpenses}
                  currency={currency}
                  size={136}
                  strokeWidth={17}
                />
                <View style={{ flex: 1, gap: 9 }}>
                  {snapshot.categoryBreakdown.slice(0, 4).map((cat) => (
                    <View key={cat.category} style={styles.legendRow}>
                      <View style={[styles.legendDot, { backgroundColor: cat.color }]} />
                      <Text style={styles.legendLabel} numberOfLines={1}>{cat.label}</Text>
                      <Text style={styles.legendVal}>{cat.share}%</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </Card>
        </View>

        {/* Monthly Budget Bar */}
        <View style={{ marginTop: 18 }}>
          <SectionHeader title="Monthly Budget" actionLabel="Manage" onAction={() => setActiveTab('plan')} />
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={styles.budgetMain}>
                {formatMoney(snapshot.monthlyExpenses, currency)}{' '}
                <Text style={styles.budgetMuted}>of {formatMoney(snapshot.monthlyBudgetTarget, currency)}</Text>
              </Text>
              <Badge
                label={snapshot.budgetRemaining >= 0 ? `${formatMoney(snapshot.budgetRemaining, currency)} left` : `${formatMoney(Math.abs(snapshot.budgetRemaining), currency)} over`}
                bg={snapshot.budgetRemaining >= 0 ? COLORS.tealSoft : COLORS.dangerSoft}
                color={snapshot.budgetRemaining >= 0 ? COLORS.tealDeep : COLORS.danger}
              />
            </View>
            <ProgressBar
              progress={snapshot.monthlyBudgetTarget > 0 ? snapshot.monthlyExpenses / snapshot.monthlyBudgetTarget : 0}
              color={snapshot.budgetUsedPct > 100 ? COLORS.danger : snapshot.budgetUsedPct > 80 ? COLORS.amberDark : COLORS.teal}
              height={12}
            />
            <Text style={styles.budgetFoot}>
              {snapshot.budgetUsedPct}% used · {snapshot.savingsRate}% estimated savings rate
            </Text>
          </Card>
        </View>

        {/* Savings Goals Preview */}
        {workspace.savingsGoals.length > 0 && (
          <View style={{ marginTop: 18 }}>
            <SectionHeader title="Savings Goals" actionLabel="See all" onAction={() => setActiveTab('plan')} />
            <View style={{ gap: 10 }}>
              {workspace.savingsGoals.slice(0, 2).map((goal) => {
                const prog = goal.targetAmount > 0 ? goal.currentAmount / goal.targetAmount : 0;
                return (
                  <Card key={goal.id} onPress={() => setActiveTab('plan')}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <Text style={{ fontSize: 22 }}>{goal.emoji}</Text>
                        <View>
                          <Text style={styles.goalTitle}>{goal.title}</Text>
                          <Text style={styles.goalSub}>
                            {formatMoney(goal.currentAmount, currency)} of {formatMoney(goal.targetAmount, currency)}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.goalPct, { color: goal.color }]}>{Math.round(prog * 100)}%</Text>
                    </View>
                    <ProgressBar progress={prog} color={goal.color} height={9} />
                  </Card>
                );
              })}
            </View>
          </View>
        )}

        {/* Recent Transactions */}
        <View style={{ marginTop: 18 }}>
          <SectionHeader title="Recent Transactions" actionLabel="View all" onAction={() => setActiveTab('money')} />
          <Card style={{ paddingVertical: 6 }}>
            {recentExpenses.length === 0 ? (
              <Text style={[styles.emptyText, { paddingVertical: 14 }]}>No expenses recorded yet.</Text>
            ) : (
              recentExpenses.map((exp, idx) => {
                const meta = CATEGORY_MAP[exp.category];
                return (
                  <View
                    key={exp.id}
                    style={[
                      styles.txRow,
                      idx < recentExpenses.length - 1 && { borderBottomWidth: 1, borderBottomColor: COLORS.cardMuted },
                    ]}
                  >
                    <View style={[styles.txIcon, { backgroundColor: meta.softBg }]}>
                      <Ionicons name={meta.icon as any} size={18} color={meta.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.txTitle} numberOfLines={1}>{exp.description}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <Text style={styles.txSub}>{formatShortDate(exp.date)} · {meta.label}</Text>
                        {exp.isEstimate && <Badge label="EST" bg={COLORS.amberSoft} color={COLORS.amberDark} />}
                      </View>
                    </View>
                    <Text style={styles.txAmt}>-{formatMoney(exp.amount, currency)}</Text>
                  </View>
                );
              })
            )}
          </Card>
        </View>
      </ScrollView>

      <StatementUploadModal
        visible={uploadOpen}
        currency={currency}
        onClose={() => setUploadOpen(false)}
        onImport={(drafts, fName) => importStatementDrafts(drafts, fName)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingHorizontal: 16, paddingBottom: 112 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 14,
  },
  greeting: { fontFamily: FONTS.extraBold, fontSize: 23, color: COLORS.ink, letterSpacing: -0.5 },
  dateText: { fontFamily: FONTS.semiBold, fontSize: 12.5, color: COLORS.inkMuted, marginTop: 1 },
  nemoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.tealSoft,
    borderWidth: 1,
    borderColor: COLORS.tealSoftBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  nemoPillText: { fontFamily: FONTS.extraBold, fontSize: 12.5, color: COLORS.tealDeep },
  heroCard: {
    borderRadius: RADIUS.xl,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  heroLabel: { fontFamily: FONTS.bold, fontSize: 12.5, color: COLORS.inkSoft, marginTop: 10 },
  heroValue: { fontFamily: FONTS.extraBold, fontSize: 34, color: COLORS.ink, letterSpacing: -1, marginTop: 1 },
  heroSub: { fontFamily: FONTS.semiBold, fontSize: 12.5, color: COLORS.tealDeep, marginTop: 4 },
  kpiRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    ...SHADOW.soft,
  },
  kpiDot: { width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  kpiLabel: { fontFamily: FONTS.semiBold, fontSize: 11.5, color: COLORS.inkMuted },
  kpiValue: { fontFamily: FONTS.extraBold, fontSize: 16.5, color: COLORS.ink, marginTop: 2 },
  quickRow: { flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 16 },
  quickBtn: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 11,
    alignItems: 'center',
    gap: 4,
  },
  quickText: { fontFamily: FONTS.bold, fontSize: 11.5, color: COLORS.inkSoft },
  insightCard: { width: 238, padding: 14 },
  insightTitle: { fontFamily: FONTS.extraBold, fontSize: 14.5, color: COLORS.ink },
  insightBody: { fontFamily: FONTS.medium, fontSize: 12.5, color: COLORS.inkSoft, marginTop: 3, lineHeight: 17.5 },
  insightCta: { fontFamily: FONTS.extraBold, fontSize: 12 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 99 },
  legendLabel: { flex: 1, fontFamily: FONTS.bold, fontSize: 13, color: COLORS.ink },
  legendVal: { fontFamily: FONTS.extraBold, fontSize: 13, color: COLORS.inkSoft },
  budgetMain: { fontFamily: FONTS.extraBold, fontSize: 16.5, color: COLORS.ink },
  budgetMuted: { fontFamily: FONTS.semiBold, fontSize: 13.5, color: COLORS.inkMuted },
  budgetFoot: { fontFamily: FONTS.semiBold, fontSize: 12, color: COLORS.inkMuted, marginTop: 8 },
  goalTitle: { fontFamily: FONTS.extraBold, fontSize: 14.5, color: COLORS.ink },
  goalSub: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.inkMuted },
  goalPct: { fontFamily: FONTS.extraBold, fontSize: 15 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11 },
  txIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  txTitle: { fontFamily: FONTS.bold, fontSize: 14, color: COLORS.ink },
  txSub: { fontFamily: FONTS.medium, fontSize: 11.5, color: COLORS.inkMuted },
  txAmt: { fontFamily: FONTS.extraBold, fontSize: 14.5, color: COLORS.ink },
  emptyText: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.inkMuted, textAlign: 'center', marginTop: 6 },
});
