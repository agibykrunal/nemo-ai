export type CurrencyCode = 'USD' | 'INR' | 'EUR' | 'GBP';

export type PayFrequency = 'Weekly' | 'Bi-weekly' | 'Twice a month' | 'Monthly';

export type EmploymentStatus =
  | 'Employed'
  | 'Self-employed'
  | 'Student'
  | 'Freelancer'
  | 'Between roles';

export type ExpenseCategory =
  | 'housing'
  | 'groceries'
  | 'transport'
  | 'utilities'
  | 'shopping'
  | 'entertainment'
  | 'subscriptions'
  | 'healthcare'
  | 'dining'
  | 'other';

export type IncomeSource =
  | 'Salary'
  | 'Freelance'
  | 'Business'
  | 'Side hustle'
  | 'Investments'
  | 'Allowance'
  | 'Other';

export type NemoMood =
  | 'happy'
  | 'excited'
  | 'thinking'
  | 'talking'
  | 'waving'
  | 'worried'
  | 'celebrating'
  | 'curious'
  | 'calm';

export type TabRoute = 'dashboard' | 'money' | 'chat' | 'plan' | 'settings';

export type AppStage = 'splash' | 'auth' | 'onboarding' | 'main';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string; // simple local obfuscation for prototype
  createdAt: string;
  avatarColor: string;
}

export interface FinancialProfile {
  name: string;
  ageRange: string;
  employmentStatus: EmploymentStatus;
  occupation: string;
  currency: CurrencyCode;
  primaryIncomeSource: IncomeSource;
  payFrequency: PayFrequency;
  currentSavings: number;
  existingDebt: number;
  monthlyDebtPayment: number;
  otherCommitments: number;
  goals: string[];
  challenges: string[];
  hasUploadedStatement: boolean;
  onboardingCompleted: boolean;
  monthlyBudgetTarget: number;
  paycheckSplit: {
    essentials: number; // %
    savings: number; // %
    spending: number; // %
  };
}

export interface IncomeEntry {
  id: string;
  amount: number;
  source: IncomeSource;
  label: string;
  frequency: PayFrequency;
  date: string; // YYYY-MM-DD
  isEstimate: boolean;
  sourceType: 'manual' | 'statement' | 'onboarding';
}

export interface ExpenseEntry {
  id: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  date: string; // YYYY-MM-DD
  isEstimate: boolean;
  isRecurring?: boolean;
  sourceType: 'manual' | 'statement' | 'onboarding';
}

export interface CategoryBudget {
  category: ExpenseCategory;
  limit: number;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM
  emoji: string;
  color: string;
}

export interface StatementTransactionDraft {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  category: ExpenseCategory | IncomeSource;
  selected: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'nemo';
  text: string;
  timestamp: string;
  mood?: NemoMood;
  suggestedPrompts?: string[];
  actionCard?: {
    title: string;
    subtitle: string;
    metric?: string;
    route?: TabRoute;
    ctaLabel: string;
  };
}

export interface ConversationThread {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface NotificationPrefs {
  enabled: boolean;
  monthlyBudgetReminders: boolean;
  savingsGoalReminders: boolean;
  spendingLimitAlerts: boolean;
  monthlySummary: boolean;
  reminderDay: number;
}

export interface InsightItem {
  id: string;
  title: string;
  body: string;
  tone: 'positive' | 'warning' | 'info';
  mood: NemoMood;
  metric?: string;
  route?: TabRoute;
  cta?: string;
}

export interface WorkspaceData {
  profile: FinancialProfile;
  incomes: IncomeEntry[];
  expenses: ExpenseEntry[];
  categoryBudgets: CategoryBudget[];
  savingsGoals: SavingsGoal[];
  conversations: ConversationThread[];
  activeConversationId: string | null;
  notifications: NotificationPrefs;
  geminiApiKey?: string;
  lastStatementName?: string;
  lastStatementDate?: string;
}
