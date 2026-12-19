import { CATEGORY_MAP } from '../constants';
import { ExpenseCategory, InsightItem, WorkspaceData } from '../types';
import { formatMoney, normalizeToMonthly, pct } from './format';

export interface CategorySummary {
  category: ExpenseCategory;
  label: string;
  color: string;
  softBg: string;
  icon: string;
  spent: number;
  budget: number;
  share: number; // % of total expenses
  utilization: number; // % of category budget
  isOver: boolean;
}

export interface FinancialSnapshot {
  monthlyIncome: number;
  monthlyExpenses: number;
  actualIncome: number;
  estimatedIncome: number;
  actualExpenses: number;
  estimatedExpenses: number;
  availableBalance: number;
  afterDebtBalance: number;
  savingsRate: number;
  monthlyBudgetTarget: number;
  budgetUsedPct: number;
  budgetRemaining: number;
  subscriptionsTotal: number;
  subscriptionCount: number;
  essentialsSpent: number;
  spendingSpent: number;
  debtCommitments: number;
  topCategory: CategorySummary | null;
  categoryBreakdown: CategorySummary[];
  overBudgetCategories: CategorySummary[];
  daysRemainingInMonth: number;
  dailySafeSpend: number;
  totalGoalsSaved: number;
  totalGoalsTarget: number;
  hasActualData: boolean;
  hasEstimatedData: boolean;
  isOverspending: boolean;
  insights: InsightItem[];
}

export function computeFinancialSnapshot(data: WorkspaceData): FinancialSnapshot {
  const { profile, incomes, expenses, categoryBudgets, savingsGoals } = data;
  const currency = profile.currency;

  let monthlyIncome = 0;
  let actualIncome = 0;
  let estimatedIncome = 0;
  incomes.forEach((inc) => {
    const m = normalizeToMonthly(inc.amount, inc.frequency);
    monthlyIncome += m;
    if (inc.isEstimate) estimatedIncome += m;
    else actualIncome += m;
  });

  let monthlyExpenses = 0;
  let actualExpenses = 0;
  let estimatedExpenses = 0;
  let subscriptionsTotal = 0;
  let subscriptionCount = 0;
  let essentialsSpent = 0;
  let spendingSpent = 0;

  const byCat: Record<string, number> = {};
  expenses.forEach((exp) => {
    monthlyExpenses += exp.amount;
    if (exp.isEstimate) estimatedExpenses += exp.amount;
    else actualExpenses += exp.amount;

    byCat[exp.category] = (byCat[exp.category] || 0) + exp.amount;
    const meta = CATEGORY_MAP[exp.category];
    if (meta.bucket === 'essentials') essentialsSpent += exp.amount;
    else spendingSpent += exp.amount;

    if (exp.category === 'subscriptions' || exp.isRecurring) {
      if (exp.category === 'subscriptions') {
        subscriptionsTotal += exp.amount;
        subscriptionCount += 1;
      }
    }
  });

  const budgetMap = new Map<ExpenseCategory, number>();
  categoryBudgets.forEach((b) => budgetMap.set(b.category, b.limit));

  const categoryBreakdown: CategorySummary[] = Object.keys(byCat)
    .map((key) => {
      const cat = key as ExpenseCategory;
      const meta = CATEGORY_MAP[cat];
      const spent = byCat[cat];
      const budget = budgetMap.get(cat) || 0;
      const utilization = budget > 0 ? Math.round((spent / budget) * 100) : 0;
      return {
        category: cat,
        label: meta.label,
        color: meta.color,
        softBg: meta.softBg,
        icon: meta.icon,
        spent,
        budget,
        share: pct(spent, monthlyExpenses),
        utilization,
        isOver: budget > 0 && spent > budget,
      };
    })
    .sort((a, b) => b.spent - a.spent);

  const overBudgetCategories = categoryBreakdown.filter((c) => c.isOver);
  const topCategory = categoryBreakdown[0] || null;

  const debtCommitments = (profile.monthlyDebtPayment || 0) + (profile.otherCommitments || 0);
  const availableBalance = monthlyIncome - monthlyExpenses;
  const afterDebtBalance = availableBalance - debtCommitments;
  const savingsRate = monthlyIncome > 0 ? Math.round((Math.max(0, afterDebtBalance) / monthlyIncome) * 100) : 0;

  const sumCatBudgets = categoryBudgets.reduce((s, b) => s + b.limit, 0);
  const monthlyBudgetTarget = profile.monthlyBudgetTarget > 0 ? profile.monthlyBudgetTarget : Math.max(sumCatBudgets, monthlyExpenses);
  const budgetUsedPct = monthlyBudgetTarget > 0 ? Math.round((monthlyExpenses / monthlyBudgetTarget) * 100) : 0;
  const budgetRemaining = monthlyBudgetTarget - monthlyExpenses;

  const now = new Date();
  const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemainingInMonth = Math.max(1, totalDays - now.getDate() + 1);
  const dailySafeSpend = Math.max(0, afterDebtBalance / daysRemainingInMonth);

  const totalGoalsSaved = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
  const totalGoalsTarget = savingsGoals.reduce((s, g) => s + g.targetAmount, 0);

  const hasActualData = actualIncome > 0 || actualExpenses > 0;
  const hasEstimatedData = estimatedIncome > 0 || estimatedExpenses > 0;
  const isOverspending = afterDebtBalance < 0 && monthlyIncome > 0;

  const insights = buildInsights({
    currency,
    monthlyIncome,
    monthlyExpenses,
    afterDebtBalance,
    savingsRate,
    topCategory,
    overBudgetCategories,
    subscriptionsTotal,
    subscriptionCount,
    spendingSpent,
    hasEstimatedData,
    isOverspending,
  });

  return {
    monthlyIncome,
    monthlyExpenses,
    actualIncome,
    estimatedIncome,
    actualExpenses,
    estimatedExpenses,
    availableBalance,
    afterDebtBalance,
    savingsRate,
    monthlyBudgetTarget,
    budgetUsedPct,
    budgetRemaining,
    subscriptionsTotal,
    subscriptionCount,
    essentialsSpent,
    spendingSpent,
    debtCommitments,
    topCategory,
    categoryBreakdown,
    overBudgetCategories,
    daysRemainingInMonth,
    dailySafeSpend,
    totalGoalsSaved,
    totalGoalsTarget,
    hasActualData,
    hasEstimatedData,
    isOverspending,
    insights,
  };
}

function buildInsights(ctx: {
  currency: WorkspaceData['profile']['currency'];
  monthlyIncome: number;
  monthlyExpenses: number;
  afterDebtBalance: number;
  savingsRate: number;
  topCategory: CategorySummary | null;
  overBudgetCategories: CategorySummary[];
  subscriptionsTotal: number;
  subscriptionCount: number;
  spendingSpent: number;
  hasEstimatedData: boolean;
  isOverspending: boolean;
}): InsightItem[] {
  const list: InsightItem[] = [];

  if (ctx.monthlyIncome === 0 && ctx.monthlyExpenses === 0) {
    return [
      {
        id: 'ins-empty',
        title: 'Add your first numbers',
        body: 'Log an income entry or upload a bank statement so Nemo can spot personalized saving opportunities.',
        tone: 'info',
        mood: 'curious',
        route: 'money',
        cta: 'Add entry',
      },
    ];
  }

  if (ctx.isOverspending) {
    list.push({
      id: 'ins-over',
      title: 'Spending exceeds income',
      body: `You’re currently ${formatMoney(Math.abs(ctx.afterDebtBalance), ctx.currency)} past your monthly income after commitments. Let’s trim flexible costs together.`,
      tone: 'warning',
      mood: 'worried',
      metric: formatMoney(ctx.afterDebtBalance, ctx.currency),
      route: 'chat',
      cta: 'Ask Nemo',
    });
  } else if (ctx.afterDebtBalance > 0) {
    list.push({
      id: 'ins-surplus',
      title: 'Healthy monthly buffer',
      body: `You have ${formatMoney(ctx.afterDebtBalance, ctx.currency)} remaining after expenses and commitments — a ${ctx.savingsRate}% potential savings rate.`,
      tone: 'positive',
      mood: 'celebrating',
      metric: `${ctx.savingsRate}%`,
      route: 'plan',
      cta: 'Boost goals',
    });
  }

  if (ctx.overBudgetCategories.length > 0) {
    const first = ctx.overBudgetCategories[0];
    const over = first.spent - first.budget;
    list.push({
      id: 'ins-cat-over',
      title: `Over planned ${first.label.toLowerCase()}`,
      body: `You’ve spent ${formatMoney(first.spent, ctx.currency)} vs. your ${formatMoney(first.budget, ctx.currency)} cap (+${formatMoney(over, ctx.currency)} over).`,
      tone: 'warning',
      mood: 'worried',
      metric: `+${formatMoney(over, ctx.currency)}`,
      route: 'plan',
      cta: 'Adjust cap',
    });
  }

  if (ctx.topCategory) {
    list.push({
      id: 'ins-top',
      title: `Biggest expense: ${ctx.topCategory.label}`,
      body: `${ctx.topCategory.label} accounts for ${ctx.topCategory.share}% of your recorded spending (${formatMoney(ctx.topCategory.spent, ctx.currency)}).`,
      tone: 'info',
      mood: 'curious',
      metric: `${ctx.topCategory.share}%`,
      route: 'money',
      cta: 'View ledger',
    });
  }

  if (ctx.subscriptionCount >= 2 && ctx.subscriptionsTotal > 0) {
    list.push({
      id: 'ins-subs',
      title: `${ctx.subscriptionCount} recurring subscriptions`,
      body: `Subscriptions total ${formatMoney(ctx.subscriptionsTotal, ctx.currency)}/mo (${formatMoney(ctx.subscriptionsTotal * 12, ctx.currency)}/yr). Trimming just one adds up fast.`,
      tone: 'info',
      mood: 'thinking',
      metric: formatMoney(ctx.subscriptionsTotal, ctx.currency),
      route: 'money',
      cta: 'Audit subs',
    });
  }

  if (ctx.spendingSpent > 0 && ctx.monthlyIncome > 0) {
    const discPct = pct(ctx.spendingSpent, ctx.monthlyIncome);
    if (discPct > 28) {
      list.push({
        id: 'ins-disc',
        title: 'Room to optimize wants',
        body: `Flexible spending is ${discPct}% of income (${formatMoney(ctx.spendingSpent, ctx.currency)}). Moving 5% to savings grows your cushion effortlessly.`,
        tone: 'warning',
        mood: 'thinking',
        metric: `${discPct}%`,
        route: 'chat',
        cta: 'Get a plan',
      });
    }
  }

  if (ctx.hasEstimatedData) {
    list.push({
      id: 'ins-est',
      title: 'Estimates included',
      body: 'Some entries are tagged as estimates. Upload a bank statement PDF or edit them to sharpen Nemo’s accuracy.',
      tone: 'info',
      mood: 'happy',
      route: 'money',
      cta: 'Review entries',
    });
  }

  return list;
}
