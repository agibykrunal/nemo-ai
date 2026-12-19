import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NemoMascot } from '../components/NemoMascot';
import { Badge, Card, Chip, InputField, PillButton, SheetModal } from '../components/UI';
import { CATEGORY_MAP, CURRENCIES, EXPENSE_CATEGORIES, INCOME_SOURCES, PAY_FREQUENCIES } from '../constants';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, RADIUS } from '../theme';
import { ExpenseCategory, ExpenseEntry, IncomeEntry, IncomeSource, PayFrequency } from '../types';
import { formatMoney, formatShortDate, todayISO } from '../utils/format';
import { StatementUploadModal } from './StatementUploadModal';

export const MoneyScreen: React.FC = () => {
  const {
    workspace,
    snapshot,
    addExpense,
    updateExpense,
    deleteExpense,
    addIncome,
    updateIncome,
    deleteIncome,
    importStatementDrafts,
  } = useApp();

  const currency = workspace.profile.currency;
  const sym = CURRENCIES[currency].symbol;

  const [tab, setTab] = useState<'expenses' | 'income'>('expenses');
  const [filterCat, setFilterCat] = useState<ExpenseCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);

  // Add/Edit Expense Modal
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState<ExpenseEntry | null>(null);
  const [expAmt, setExpAmt] = useState('');
  const [expDesc, setExpDesc] = useState('');
  const [expCat, setExpCat] = useState<ExpenseCategory>('groceries');
  const [expDate, setExpDate] = useState(todayISO());
  const [expRecurring, setExpRecurring] = useState(false);

  // Add/Edit Income Modal
  const [incModalOpen, setIncModalOpen] = useState(false);
  const [editingInc, setEditingInc] = useState<IncomeEntry | null>(null);
  const [incAmt, setIncAmt] = useState('');
  const [incLabel, setIncLabel] = useState('');
  const [incSource, setIncSource] = useState<IncomeSource>('Salary');
  const [incFreq, setIncFreq] = useState<PayFrequency>('Monthly');

  const filteredExpenses = useMemo(() => {
    return workspace.expenses
      .filter((e) => (filterCat === 'all' ? true : e.category === filterCat))
      .filter((e) =>
        search.trim()
          ? e.description.toLowerCase().includes(search.toLowerCase()) ||
            CATEGORY_MAP[e.category].label.toLowerCase().includes(search.toLowerCase())
          : true
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [workspace.expenses, filterCat, search]);

  const filteredIncomes = useMemo(() => {
    return workspace.incomes
      .filter((i) =>
        search.trim()
          ? i.label.toLowerCase().includes(search.toLowerCase()) || i.source.toLowerCase().includes(search.toLowerCase())
          : true
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [workspace.incomes, search]);

  const openNewExpense = () => {
    setEditingExp(null);
    setExpAmt('');
    setExpDesc('');
    setExpCat('groceries');
    setExpDate(todayISO());
    setExpRecurring(false);
    setExpModalOpen(true);
  };

  const openEditExpense = (e: ExpenseEntry) => {
    setEditingExp(e);
    setExpAmt(String(e.amount));
    setExpDesc(e.description);
    setExpCat(e.category);
    setExpDate(e.date);
    setExpRecurring(!!e.isRecurring);
    setExpModalOpen(true);
  };

  const saveExpense = () => {
    const val = parseFloat(expAmt);
    if (isNaN(val) || val <= 0) return;
    if (editingExp) {
      updateExpense(editingExp.id, {
        amount: val,
        description: expDesc.trim() || CATEGORY_MAP[expCat].label,
        category: expCat,
        date: expDate || todayISO(),
        isRecurring: expRecurring,
        isEstimate: false,
      });
    } else {
      addExpense({
        amount: val,
        description: expDesc.trim() || CATEGORY_MAP[expCat].label,
        category: expCat,
        date: expDate || todayISO(),
        isRecurring: expRecurring,
        isEstimate: false,
        sourceType: 'manual',
      });
    }
    setExpModalOpen(false);
  };

  const openNewIncome = () => {
    setEditingInc(null);
    setIncAmt('');
    setIncLabel('');
    setIncSource('Salary');
    setIncFreq('Monthly');
    setIncModalOpen(true);
  };

  const openEditIncome = (i: IncomeEntry) => {
    setEditingInc(i);
    setIncAmt(String(i.amount));
    setIncLabel(i.label);
    setIncSource(i.source);
    setIncFreq(i.frequency);
    setIncModalOpen(true);
  };

  const saveIncome = () => {
    const val = parseFloat(incAmt);
    if (isNaN(val) || val <= 0) return;
    if (editingInc) {
      updateIncome(editingInc.id, {
        amount: val,
        label: incLabel.trim() || incSource,
        source: incSource,
        frequency: incFreq,
        isEstimate: false,
      });
    } else {
      addIncome({
        amount: val,
        label: incLabel.trim() || incSource,
        source: incSource,
        frequency: incFreq,
        date: todayISO(),
        isEstimate: false,
        sourceType: 'manual',
      });
    }
    setIncModalOpen(false);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Money Ledger</Text>
          <Text style={styles.subtitle}>Manage income, expenses & statements</Text>
        </View>
        <Pressable onPress={() => setUploadOpen(true)} style={styles.importBtn}>
          <Ionicons name="cloud-upload-outline" size={16} color={COLORS.tealDeep} />
          <Text style={styles.importBtnText}>Import PDF</Text>
        </Pressable>
      </View>

      {/* Summary strip */}
      <View style={styles.sumRow}>
        <View style={styles.sumCard}>
          <Text style={styles.sumLbl}>Monthly Income</Text>
          <Text style={[styles.sumVal, { color: COLORS.emerald }]}>{formatMoney(snapshot.monthlyIncome, currency)}</Text>
        </View>
        <View style={styles.sumCard}>
          <Text style={styles.sumLbl}>Total Expenses</Text>
          <Text style={[styles.sumVal, { color: COLORS.coralDark }]}>{formatMoney(snapshot.monthlyExpenses, currency)}</Text>
        </View>
      </View>

      {/* Toggle + Add */}
      <View style={styles.controlRow}>
        <View style={styles.toggle}>
          <Pressable onPress={() => setTab('expenses')} style={[styles.togItem, tab === 'expenses' && styles.togActive]}>
            <Text style={[styles.togText, tab === 'expenses' && styles.togTextActive]}>
              Expenses ({workspace.expenses.length})
            </Text>
          </Pressable>
          <Pressable onPress={() => setTab('income')} style={[styles.togItem, tab === 'income' && styles.togActive]}>
            <Text style={[styles.togText, tab === 'income' && styles.togTextActive]}>
              Income ({workspace.incomes.length})
            </Text>
          </Pressable>
        </View>
        <Pressable onPress={tab === 'expenses' ? openNewExpense : openNewIncome} style={styles.addBtn}>
          <Ionicons name="add" size={22} color={COLORS.white} />
        </Pressable>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={17} color={COLORS.inkMuted} />
        <TextInput
          placeholder={tab === 'expenses' ? 'Search merchant or category…' : 'Search income source…'}
          placeholderTextColor={COLORS.inkLight}
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />
        {!!search && (
          <Pressable onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={17} color={COLORS.inkLight} />
          </Pressable>
        )}
      </View>

      {/* Category filters for expenses */}
      {tab === 'expenses' && (
        <View style={{ height: 48, flexShrink: 0, justifyContent: 'center' }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8, alignItems: 'center', paddingVertical: 4 }}
          >
            <Chip label="All" active={filterCat === 'all'} onPress={() => setFilterCat('all')} />
            {EXPENSE_CATEGORIES.map((c) => (
              <Chip
                key={c.id}
                label={c.label}
                icon={c.icon}
                active={filterCat === c.id}
                onPress={() => setFilterCat(c.id)}
              />
            ))}
          </ScrollView>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {tab === 'expenses' ? (
          filteredExpenses.length === 0 ? (
            <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
              <NemoMascot mood="curious" size={82} showShadow={false} />
              <Text style={styles.emptyTitle}>No matching expenses</Text>
              <PillButton label="Add Expense" icon="add" compact onPress={openNewExpense} style={{ marginTop: 10 }} />
            </Card>
          ) : (
            filteredExpenses.map((item) => {
              const meta = CATEGORY_MAP[item.category];
              return (
                <Card key={item.id} style={styles.entryCard} onPress={() => openEditExpense(item)}>
                  <View style={[styles.entryIcon, { backgroundColor: meta.softBg }]}>
                    <Ionicons name={meta.icon as any} size={19} color={meta.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.entryTitle} numberOfLines={1}>{item.description}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3, flexWrap: 'wrap' }}>
                      <Text style={styles.entryMeta}>{formatShortDate(item.date)} · {meta.label}</Text>
                      {item.isRecurring && <Badge label="RECURRING" bg={COLORS.amberSoft} color={COLORS.amberDark} />}
                      {item.sourceType === 'statement' && <Badge label="PDF" bg={COLORS.tealSoft} color={COLORS.tealDeep} />}
                      {item.isEstimate && <Badge label="EST" bg={COLORS.lavenderSoft} color="#6348C9" />}
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.entryAmt}>-{formatMoney(item.amount, currency)}</Text>
                    <Text style={styles.editHint}>Edit</Text>
                  </View>
                </Card>
              );
            })
          )
        ) : filteredIncomes.length === 0 ? (
          <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
            <NemoMascot mood="curious" size={82} showShadow={false} />
            <Text style={styles.emptyTitle}>No income entries yet</Text>
            <PillButton label="Add Income" icon="add" compact onPress={openNewIncome} style={{ marginTop: 10 }} />
          </Card>
        ) : (
          filteredIncomes.map((item) => (
            <Card key={item.id} style={styles.entryCard} onPress={() => openEditIncome(item)}>
              <View style={[styles.entryIcon, { backgroundColor: COLORS.emeraldSoft }]}>
                <Ionicons name="cash-outline" size={19} color={COLORS.emerald} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.entryTitle} numberOfLines={1}>{item.label}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 }}>
                  <Text style={styles.entryMeta}>{item.source} · {item.frequency}</Text>
                  {item.isEstimate && <Badge label="EST" bg={COLORS.amberSoft} color={COLORS.amberDark} />}
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.entryAmt, { color: COLORS.emerald }]}>+{formatMoney(item.amount, currency)}</Text>
                <Text style={styles.editHint}>Edit</Text>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      {/* Expense Modal */}
      <SheetModal
        visible={expModalOpen}
        title={editingExp ? 'Edit Expense' : 'Add Expense'}
        subtitle="Changes update your dashboard & Nemo instantly"
        onClose={() => setExpModalOpen(false)}
      >
        <InputField label="Amount" prefix={sym} keyboardType="numeric" value={expAmt} onChangeText={setExpAmt} placeholder="45.00" />
        <InputField label="Description" value={expDesc} onChangeText={setExpDesc} placeholder="e.g. Trader Joe’s Groceries" />
        <InputField label="Date (YYYY-MM-DD)" value={expDate} onChangeText={setExpDate} placeholder={todayISO()} />
        <Text style={styles.modalLabel}>Category</Text>
        <View style={styles.chipWrap}>
          {EXPENSE_CATEGORIES.map((c) => (
            <Chip key={c.id} label={c.label} icon={c.icon} active={expCat === c.id} onPress={() => setExpCat(c.id)} />
          ))}
        </View>
        <Pressable
          onPress={() => setExpRecurring((r) => !r)}
          style={styles.recRow}
        >
          <Ionicons name={expRecurring ? 'checkbox' : 'square-outline'} size={21} color={expRecurring ? COLORS.teal : COLORS.inkLight} />
          <Text style={styles.recText}>Recurring monthly bill or subscription</Text>
        </Pressable>
        <View style={{ gap: 10, marginTop: 14 }}>
          <PillButton label={editingExp ? 'Save Changes' : 'Add Expense'} onPress={saveExpense} />
          {editingExp && (
            <PillButton
              label="Delete Expense"
              variant="danger"
              icon="trash-outline"
              onPress={() => {
                deleteExpense(editingExp.id);
                setExpModalOpen(false);
              }}
            />
          )}
        </View>
      </SheetModal>

      {/* Income Modal */}
      <SheetModal
        visible={incModalOpen}
        title={editingInc ? 'Edit Income' : 'Add Income'}
        subtitle="Track salary, freelance, or side income"
        onClose={() => setIncModalOpen(false)}
      >
        <InputField label="Amount" prefix={sym} keyboardType="numeric" value={incAmt} onChangeText={setIncAmt} placeholder="3500" />
        <InputField label="Label" value={incLabel} onChangeText={setIncLabel} placeholder="e.g. Monthly Paycheck" />
        <Text style={styles.modalLabel}>Source</Text>
        <View style={styles.chipWrap}>
          {INCOME_SOURCES.map((s) => (
            <Chip key={s.id} label={s.id} icon={s.icon} active={incSource === s.id} onPress={() => setIncSource(s.id)} />
          ))}
        </View>
        <Text style={[styles.modalLabel, { marginTop: 12 }]}>Frequency</Text>
        <View style={styles.chipWrap}>
          {PAY_FREQUENCIES.map((f) => (
            <Chip key={f} label={f} active={incFreq === f} onPress={() => setIncFreq(f)} />
          ))}
        </View>
        <View style={{ gap: 10, marginTop: 16 }}>
          <PillButton label={editingInc ? 'Save Changes' : 'Add Income'} onPress={saveIncome} />
          {editingInc && (
            <PillButton
              label="Delete Income"
              variant="danger"
              icon="trash-outline"
              onPress={() => {
                deleteIncome(editingInc.id);
                setIncModalOpen(false);
              }}
            />
          )}
        </View>
      </SheetModal>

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: { fontFamily: FONTS.extraBold, fontSize: 23, color: COLORS.ink, letterSpacing: -0.5 },
  subtitle: { fontFamily: FONTS.medium, fontSize: 12.5, color: COLORS.inkMuted },
  importBtn: {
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
  importBtnText: { fontFamily: FONTS.extraBold, fontSize: 12, color: COLORS.tealDeep },
  sumRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 12 },
  sumCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  sumLbl: { fontFamily: FONTS.semiBold, fontSize: 11.5, color: COLORS.inkMuted },
  sumVal: { fontFamily: FONTS.extraBold, fontSize: 18, color: COLORS.ink, marginTop: 2 },
  controlRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, marginBottom: 10 },
  toggle: { flex: 1, flexDirection: 'row', backgroundColor: COLORS.cardMuted, borderRadius: RADIUS.pill, padding: 4 },
  togItem: { flex: 1, paddingVertical: 8, borderRadius: RADIUS.pill, alignItems: 'center' },
  togActive: { backgroundColor: COLORS.white },
  togText: { fontFamily: FONTS.bold, fontSize: 12.5, color: COLORS.inkMuted },
  togTextActive: { color: COLORS.ink },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 99,
    backgroundColor: COLORS.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 9, fontFamily: FONTS.semiBold, fontSize: 13.5, color: COLORS.ink },
  list: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 112, gap: 9 },
  entryCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 },
  entryIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  entryTitle: { fontFamily: FONTS.bold, fontSize: 14.5, color: COLORS.ink },
  entryMeta: { fontFamily: FONTS.medium, fontSize: 11.5, color: COLORS.inkMuted },
  entryAmt: { fontFamily: FONTS.extraBold, fontSize: 15, color: COLORS.ink },
  editHint: { fontFamily: FONTS.semiBold, fontSize: 11, color: COLORS.tealDark, marginTop: 2 },
  emptyTitle: { fontFamily: FONTS.extraBold, fontSize: 16, color: COLORS.ink, marginTop: 6 },
  modalLabel: { fontFamily: FONTS.bold, fontSize: 12.5, color: COLORS.inkSoft, marginBottom: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  recRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  recText: { fontFamily: FONTS.semiBold, fontSize: 13.5, color: COLORS.ink },
});
