import {
  CurrencyCode,
  EmploymentStatus,
  ExpenseCategory,
  IncomeSource,
  NotificationPrefs,
  PayFrequency,
  StatementTransactionDraft,
  WorkspaceData,
} from './types';
import { COLORS } from './theme';

export const CURRENCIES: Record<CurrencyCode, { symbol: string; label: string; locale: string }> = {
  USD: { symbol: '$', label: 'US Dollar ($)', locale: 'en-US' },
  INR: { symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN' },
  EUR: { symbol: '€', label: 'Euro (€)', locale: 'de-DE' },
  GBP: { symbol: '£', label: 'British Pound (£)', locale: 'en-GB' },
};

export interface CategoryMeta {
  id: ExpenseCategory;
  label: string;
  icon: string; // Ionicons name
  color: string;
  softBg: string;
  bucket: 'essentials' | 'spending';
}

export const EXPENSE_CATEGORIES: CategoryMeta[] = [
  { id: 'housing', label: 'Rent & Housing', icon: 'home-outline', color: '#00B8A9', softBg: '#DFF8F4', bucket: 'essentials' },
  { id: 'groceries', label: 'Groceries', icon: 'basket-outline', color: '#18B778', softBg: '#E3F8EF', bucket: 'essentials' },
  { id: 'utilities', label: 'Utilities & Bills', icon: 'flash-outline', color: '#4DA6FF', softBg: '#EBF4FF', bucket: 'essentials' },
  { id: 'transport', label: 'Transport', icon: 'car-outline', color: '#5E81F4', softBg: '#EDF1FF', bucket: 'essentials' },
  { id: 'healthcare', label: 'Healthcare', icon: 'medkit-outline', color: '#FF7A96', softBg: '#FFF0F3', bucket: 'essentials' },
  { id: 'dining', label: 'Dining Out', icon: 'restaurant-outline', color: '#FF9F43', softBg: '#FFF3E6', bucket: 'spending' },
  { id: 'shopping', label: 'Shopping', icon: 'bag-handle-outline', color: '#9B82FF', softBg: '#F1ECFF', bucket: 'spending' },
  { id: 'entertainment', label: 'Entertainment', icon: 'game-controller-outline', color: '#F06595', softBg: '#FFF0F6', bucket: 'spending' },
  { id: 'subscriptions', label: 'Subscriptions', icon: 'repeat-outline', color: '#F59F00', softBg: '#FFF7DF', bucket: 'spending' },
  { id: 'other', label: 'Other', icon: 'ellipsis-horizontal-circle-outline', color: '#788890', softBg: '#F2F4F5', bucket: 'spending' },
];

export const CATEGORY_MAP: Record<ExpenseCategory, CategoryMeta> = EXPENSE_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ExpenseCategory, CategoryMeta>
);

export const INCOME_SOURCES: { id: IncomeSource; icon: string; color: string }[] = [
  { id: 'Salary', icon: 'briefcase-outline', color: '#00C4B3' },
  { id: 'Freelance', icon: 'laptop-outline', color: '#9B82FF' },
  { id: 'Business', icon: 'storefront-outline', color: '#FFC947' },
  { id: 'Side hustle', icon: 'rocket-outline', color: '#FF7A96' },
  { id: 'Investments', icon: 'trending-up-outline', color: '#18B778' },
  { id: 'Allowance', icon: 'wallet-outline', color: '#4DA6FF' },
  { id: 'Other', icon: 'cash-outline', color: '#788890' },
];

export const PAY_FREQUENCIES: PayFrequency[] = ['Weekly', 'Bi-weekly', 'Twice a month', 'Monthly'];

export const EMPLOYMENT_STATUSES: EmploymentStatus[] = [
  'Employed',
  'Self-employed',
  'Freelancer',
  'Student',
  'Between roles',
];

export const AGE_RANGES = ['18–24', '25–34', '35–44', '45–54', '55+'];

export const FINANCIAL_GOALS = [
  { id: 'Build savings', icon: 'sparkles-outline', color: COLORS.teal },
  { id: 'Reduce unnecessary spending', icon: 'cut-outline', color: COLORS.coral },
  { id: 'Manage monthly expenses', icon: 'calendar-outline', color: COLORS.sky },
  { id: 'Reduce debt', icon: 'shield-checkmark-outline', color: COLORS.lavender },
  { id: 'Save for a major purchase', icon: 'gift-outline', color: COLORS.amberDark },
  { id: 'Improve overall wellness', icon: 'heart-outline', color: COLORS.emerald },
];

export const FINANCIAL_CHALLENGES = [
  'Difficulty saving money',
  'Spending more than planned',
  'Not knowing how to allocate a paycheck',
  'Difficulty managing expenses',
  'Not having a clear financial plan',
];

export const QUICK_PROMPTS = [
  'How much money do I have left this month?',
  'Where am I spending most of my money?',
  'How much should I save from my paycheck?',
  'How much am I spending on subscriptions?',
  'Can I afford to spend more this month?',
  'How can I reduce my monthly expenses?',
  'What are my biggest financial commitments?',
  'Am I spending more than I earn?',
];

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  enabled: true,
  monthlyBudgetReminders: true,
  savingsGoalReminders: true,
  spendingLimitAlerts: true,
  monthlySummary: true,
  reminderDay: 1,
};

function currentMonthDate(day: number): string {
  const now = new Date();
  const safeDay = Math.min(day, Math.max(1, now.getDate()));
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(safeDay).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

export function createEmptyWorkspace(name = 'Friend', currency: CurrencyCode = 'USD'): WorkspaceData {
  return {
    profile: {
      name,
      ageRange: '25–34',
      employmentStatus: 'Employed',
      occupation: '',
      currency,
      primaryIncomeSource: 'Salary',
      payFrequency: 'Monthly',
      currentSavings: 0,
      existingDebt: 0,
      monthlyDebtPayment: 0,
      otherCommitments: 0,
      goals: [],
      challenges: [],
      hasUploadedStatement: false,
      onboardingCompleted: false,
      monthlyBudgetTarget: 2500,
      paycheckSplit: { essentials: 50, savings: 20, spending: 30 },
    },
    incomes: [],
    expenses: [],
    categoryBudgets: [
      { category: 'housing', limit: 1200 },
      { category: 'groceries', limit: 400 },
      { category: 'dining', limit: 250 },
      { category: 'shopping', limit: 200 },
      { category: 'transport', limit: 180 },
      { category: 'utilities', limit: 150 },
      { category: 'subscriptions', limit: 60 },
      { category: 'entertainment', limit: 120 },
    ],
    savingsGoals: [],
    conversations: [],
    activeConversationId: null,
    notifications: { ...DEFAULT_NOTIFICATION_PREFS },
  };
}

export function createDemoWorkspace(): WorkspaceData {
  const nowIso = new Date().toISOString();
  const thisMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const threadId = 'demo-thread-1';

  return {
    profile: {
      name: 'Maya Patel',
      ageRange: '25–34',
      employmentStatus: 'Employed',
      occupation: 'Product Designer',
      currency: 'USD',
      primaryIncomeSource: 'Salary',
      payFrequency: 'Monthly',
      currentSavings: 8450,
      existingDebt: 3200,
      monthlyDebtPayment: 220,
      otherCommitments: 150,
      goals: ['Build savings', 'Reduce unnecessary spending', 'Save for a major purchase'],
      challenges: ['Spending more than planned', 'Not knowing how to allocate a paycheck'],
      hasUploadedStatement: true,
      onboardingCompleted: true,
      monthlyBudgetTarget: 3650,
      paycheckSplit: { essentials: 52, savings: 23, spending: 25 },
    },
    incomes: [
      {
        id: 'inc-1',
        amount: 4600,
        source: 'Salary',
        label: 'Monthly Take-Home Pay',
        frequency: 'Monthly',
        date: currentMonthDate(1),
        isEstimate: false,
        sourceType: 'statement',
      },
      {
        id: 'inc-2',
        amount: 650,
        source: 'Freelance',
        label: 'UI Audit Side Project',
        frequency: 'Monthly',
        date: currentMonthDate(12),
        isEstimate: false,
        sourceType: 'manual',
      },
    ],
    expenses: [
      { id: 'exp-1', amount: 1450, category: 'housing', description: 'Oakwood Apartments Rent', date: currentMonthDate(1), isEstimate: false, isRecurring: true, sourceType: 'statement' },
      { id: 'exp-2', amount: 248, category: 'groceries', description: 'Trader Joe’s Weekly Run', date: currentMonthDate(4), isEstimate: false, sourceType: 'statement' },
      { id: 'exp-3', amount: 132, category: 'utilities', description: 'Electric & Fiber Internet', date: currentMonthDate(5), isEstimate: false, isRecurring: true, sourceType: 'statement' },
      { id: 'exp-4', amount: 88, category: 'transport', description: 'Metro Pass & Rideshare', date: currentMonthDate(6), isEstimate: false, sourceType: 'statement' },
      { id: 'exp-5', amount: 184, category: 'dining', description: 'Brunch & Takeout Orders', date: currentMonthDate(8), isEstimate: false, sourceType: 'statement' },
      { id: 'exp-6', amount: 295, category: 'shopping', description: 'Winter Jacket & Desk Lamp', date: currentMonthDate(9), isEstimate: false, sourceType: 'statement' },
      { id: 'exp-7', amount: 15.99, category: 'subscriptions', description: 'Netflix Standard', date: currentMonthDate(3), isEstimate: false, isRecurring: true, sourceType: 'statement' },
      { id: 'exp-8', amount: 11.99, category: 'subscriptions', description: 'Spotify Premium', date: currentMonthDate(7), isEstimate: false, isRecurring: true, sourceType: 'statement' },
      { id: 'exp-9', amount: 29.0, category: 'subscriptions', description: 'Cloud & Design Tools', date: currentMonthDate(10), isEstimate: false, isRecurring: true, sourceType: 'statement' },
      { id: 'exp-10', amount: 19.99, category: 'subscriptions', description: 'Streaming Bundle Add-on', date: currentMonthDate(11), isEstimate: false, isRecurring: true, sourceType: 'statement' },
      { id: 'exp-11', amount: 162, category: 'groceries', description: 'Whole Foods Restock', date: currentMonthDate(13), isEstimate: false, sourceType: 'manual' },
      { id: 'exp-12', amount: 74, category: 'entertainment', description: 'Cinema & Concert Ticket', date: currentMonthDate(14), isEstimate: false, sourceType: 'manual' },
      { id: 'exp-13', amount: 65, category: 'healthcare', description: 'Pharmacy & Dental Co-pay', date: currentMonthDate(15), isEstimate: false, sourceType: 'statement' },
      { id: 'exp-14', amount: 110, category: 'dining', description: 'Dinner with Friends', date: currentMonthDate(16), isEstimate: false, sourceType: 'manual' },
      { id: 'exp-15', amount: 95, category: 'transport', description: 'Gas Station Refill', date: currentMonthDate(17), isEstimate: true, sourceType: 'onboarding' },
    ],
    categoryBudgets: [
      { category: 'housing', limit: 1500 },
      { category: 'groceries', limit: 480 },
      { category: 'utilities', limit: 160 },
      { category: 'transport', limit: 220 },
      { category: 'dining', limit: 260 },
      { category: 'shopping', limit: 240 },
      { category: 'subscriptions', limit: 70 },
      { category: 'entertainment', limit: 150 },
      { category: 'healthcare', limit: 120 },
    ],
    savingsGoals: [
      {
        id: 'goal-1',
        title: 'Emergency Cushion',
        targetAmount: 10000,
        currentAmount: 8450,
        targetDate: `${new Date().getFullYear() + 1}-03`,
        emoji: '🛡️',
        color: COLORS.teal,
      },
      {
        id: 'goal-2',
        title: 'Japan Spring Trip',
        targetAmount: 3500,
        currentAmount: 1620,
        targetDate: `${new Date().getFullYear() + 1}-05`,
        emoji: '✈️',
        color: COLORS.lavender,
      },
      {
        id: 'goal-3',
        title: 'Pay Off Credit Card',
        targetAmount: 3200,
        currentAmount: 1180,
        targetDate: `${new Date().getFullYear() + 1}-08`,
        emoji: '🎯',
        color: COLORS.coral,
      },
    ],
    conversations: [
      {
        id: threadId,
        title: 'Monthly check-in',
        createdAt: nowIso,
        updatedAt: nowIso,
        messages: [
          {
            id: 'msg-1',
            role: 'nemo',
            mood: 'happy',
            timestamp: nowIso,
            text: "Hey Maya! I synced your latest statement with your profile. You've brought in $5,250 this month and spent $2,980 — leaving you with $1,900 after your $370 in debt & fixed commitments. Want to check your shopping budget or plan how to split the rest?",
            suggestedPrompts: [
              'How much money do I have left this month?',
              'Where am I spending most of my money?',
              'How much am I spending on subscriptions?',
            ],
            actionCard: {
              title: 'Quick Heads-Up',
              subtitle: 'Shopping & Dining are slightly above your monthly caps.',
              metric: '+$89 over',
              route: 'plan',
              ctaLabel: 'Review Budgets',
            },
          },
        ],
      },
    ],
    activeConversationId: threadId,
    notifications: { ...DEFAULT_NOTIFICATION_PREFS },
    lastStatementName: `Chase_Statement_${thisMonth}.pdf`,
    lastStatementDate: nowIso,
  };
}

export function generateSampleStatementDrafts(): StatementTransactionDraft[] {
  const m = currentMonthDate;
  return [
    { id: 'st-1', date: m(1), description: 'DIRECT DEPOSIT – ACME DESIGN PAYROLL', amount: 4600, type: 'income', category: 'Salary', selected: true },
    { id: 'st-2', date: m(2), description: 'OAKWOOD PROPERTIES RENT', amount: 1450, type: 'expense', category: 'housing', selected: true },
    { id: 'st-3', date: m(4), description: 'WHOLE FOODS MARKET #104', amount: 164.35, type: 'expense', category: 'groceries', selected: true },
    { id: 'st-4', date: m(5), description: 'CONEDISON ELECTRIC BILL', amount: 94.2, type: 'expense', category: 'utilities', selected: true },
    { id: 'st-5', date: m(6), description: 'SPOTIFY USA *PREMIUM', amount: 11.99, type: 'expense', category: 'subscriptions', selected: true },
    { id: 'st-6', date: m(7), description: 'UBER TRIP *DOWNTOWN', amount: 28.4, type: 'expense', category: 'transport', selected: true },
    { id: 'st-7', date: m(9), description: 'NETFLIX.COM SUBSCRIPTION', amount: 15.99, type: 'expense', category: 'subscriptions', selected: true },
    { id: 'st-8', date: m(11), description: 'TARGET STORE #2190', amount: 127.8, type: 'expense', category: 'shopping', selected: true },
    { id: 'st-9', date: m(12), description: 'SWEETGREEN LUNCH BOWL', amount: 19.65, type: 'expense', category: 'dining', selected: true },
    { id: 'st-10', date: m(14), description: 'STRIPE TRANSFER – FREELANCE', amount: 420, type: 'income', category: 'Freelance', selected: true },
  ];
}
