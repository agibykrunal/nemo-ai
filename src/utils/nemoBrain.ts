import { ChatMessage, ConversationThread, NemoMood, TabRoute, WorkspaceData } from '../types';
import { computeFinancialSnapshot } from './finance';
import { formatMoney, makeId } from './format';

export interface NemoReply {
  text: string;
  mood: NemoMood;
  suggestedPrompts?: string[];
  actionCard?: {
    title: string;
    subtitle: string;
    metric?: string;
    route?: TabRoute;
    ctaLabel: string;
  };
}

function buildContextSummary(data: WorkspaceData): string {
  const s = computeFinancialSnapshot(data);
  const c = data.profile.currency;
  const topCats = s.categoryBreakdown
    .slice(0, 5)
    .map((cat) => `${cat.label}: ${formatMoney(cat.spent, c)} (${cat.share}%, budget ${cat.budget > 0 ? formatMoney(cat.budget, c) : 'not set'})`)
    .join('; ');
  const goals = data.savingsGoals
    .map((g) => `${g.title}: ${formatMoney(g.currentAmount, c)}/${formatMoney(g.targetAmount, c)}`)
    .join('; ');
  const over = s.overBudgetCategories.map((x) => `${x.label} (+${formatMoney(x.spent - x.budget, c)})`).join(', ');

  return [
    `User: ${data.profile.name} (${data.profile.employmentStatus}${data.profile.occupation ? `, ${data.profile.occupation}` : ''})`,
    `Currency: ${c}`,
    `Monthly Income: ${formatMoney(s.monthlyIncome, c)} (actual: ${formatMoney(s.actualIncome, c)}, estimated: ${formatMoney(s.estimatedIncome, c)})`,
    `Monthly Expenses: ${formatMoney(s.monthlyExpenses, c)} (actual: ${formatMoney(s.actualExpenses, c)}, estimated: ${formatMoney(s.estimatedExpenses, c)})`,
    `Debt & Other Monthly Commitments: ${formatMoney(s.debtCommitments, c)}`,
    `Remaining After Expenses & Commitments: ${formatMoney(s.afterDebtBalance, c)}`,
    `Daily Safe Spend (${s.daysRemainingInMonth} days left): ${formatMoney(s.dailySafeSpend, c)}/day`,
    `Current Savings: ${formatMoney(data.profile.currentSavings, c)}, Existing Debt: ${formatMoney(data.profile.existingDebt, c)}`,
    `Subscriptions: ${s.subscriptionCount} totaling ${formatMoney(s.subscriptionsTotal, c)}/mo`,
    `Category Breakdown: ${topCats || 'None recorded yet'}`,
    `Over Budget: ${over || 'None'}`,
    `Goals: ${goals || 'None set yet'}`,
    `User Goals: ${data.profile.goals.join(', ') || 'Not specified'}`,
    `User Challenges: ${data.profile.challenges.join(', ') || 'Not specified'}`,
    `Bank Statement Uploaded: ${data.profile.hasUploadedStatement ? 'Yes' : 'No'}`,
  ].join('\n');
}

/**
 * Generates a strictly grounded, conversational response using either:
 * 1. User's optional live Gemini API key (configured in Settings), OR
 * 2. Nemo's built-in deterministic financial reasoning engine (zero hallucinations!).
 */
export async function generateNemoReply(
  question: string,
  data: WorkspaceData,
  threadHistory: ChatMessage[]
): Promise<NemoReply> {
  if (data.geminiApiKey && data.geminiApiKey.trim().length > 12) {
    try {
      const live = await callGemini(question, data, threadHistory, data.geminiApiKey.trim());
      if (live) return live;
    } catch {
      // Fall back gracefully to the deterministic grounded engine so chat never breaks
    }
  }
  return localGroundedReply(question, data, threadHistory);
}

async function callGemini(
  question: string,
  data: WorkspaceData,
  history: ChatMessage[],
  apiKey: string
): Promise<NemoReply | null> {
  const ctx = buildContextSummary(data);
  const recent = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'User' : 'Nemo'}: ${m.text}`)
    .join('\n');

  const systemPrompt = `You are Nemo, a warm, witty, trustworthy AI personal finance companion.
CRITICAL RULES:
- ONLY cite dollar/currency numbers that appear verbatim in the user's financial profile below. NEVER invent or assume figures.
- Keep responses concise (2-5 crisp sentences, friendly & specific, no generic fluff).
- Suggest concrete next steps tied to the user's actual categories, goals, or subscriptions.
- If data is missing, warmly ask the user to add it.

FINANCIAL PROFILE:
${ctx}

RECENT CHAT:
${recent || '(start of conversation)'}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\nUser Question: ${question}` }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 280 },
    }),
  });

  if (!res.ok) return null;
  const json = await res.json();
  const text: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) return null;

  const lower = text.toLowerCase();
  const mood: NemoMood =
    lower.includes('over budget') || lower.includes('tight') || lower.includes('deficit')
      ? 'worried'
      : lower.includes('great') || lower.includes('nice') || lower.includes('ahead') || lower.includes('buffer')
      ? 'happy'
      : 'talking';

  return {
    text,
    mood,
    suggestedPrompts: [
      'How can I reduce my monthly expenses?',
      'How much should I save from my paycheck?',
      'Am I spending more than I earn?',
    ],
  };
}

function localGroundedReply(
  question: string,
  data: WorkspaceData,
  history: ChatMessage[]
): NemoReply {
  const q = question.toLowerCase().trim();
  const s = computeFinancialSnapshot(data);
  const c = data.profile.currency;
  const firstName = data.profile.name.split(' ')[0] || 'friend';
  const lastNemoMsg = [...history].reverse().find((m) => m.role === 'nemo')?.text.toLowerCase() || '';

  // Insufficient data guard
  if (s.monthlyIncome === 0 && s.monthlyExpenses === 0) {
    return {
      text: `I don't have your numbers yet, ${firstName} — so I won't guess! Add at least one income entry and a couple of expenses (or upload a bank statement), and I'll break down your exact balance, savings rate, and top spending spots.`,
      mood: 'curious',
      suggestedPrompts: ['How does bank statement upload work?', 'Help me get started'],
      actionCard: {
        title: 'Add your financial basics',
        subtitle: 'Log income or import a statement so Nemo gives exact advice.',
        route: 'money',
        ctaLabel: 'Open Money',
      },
    };
  }

  // Follow-up awareness ("why", "tell me more", "how do I cut it")
  if (
    (q.includes('cut') || q.includes('lower') || q.includes('reduce') || q === 'how?' || q.includes('tips')) &&
    lastNemoMsg.includes('subscription')
  ) {
    const subs = data.expenses.filter((e) => e.category === 'subscriptions');
    const biggestSub = [...subs].sort((a, b) => b.amount - a.amount)[0];
    if (biggestSub) {
      return {
        text: `Your largest recurring subscription is "${biggestSub.description}" at ${formatMoney(biggestSub.amount, c)}/mo (${formatMoney(biggestSub.amount * 12, c)}/yr). Pausing that alone drops your monthly subscription total from ${formatMoney(s.subscriptionsTotal, c)} to ${formatMoney(s.subscriptionsTotal - biggestSub.amount, c)}!`,
        mood: 'excited',
        suggestedPrompts: ['Where else am I overspending?', 'How much money do I have left this month?'],
      };
    }
  }

  // Left this month / afford / balance
  if (q.includes('left') || q.includes('remaining') || q.includes('balance') || q.includes('afford')) {
    if (s.monthlyIncome === 0) {
      return {
        text: `You've recorded ${formatMoney(s.monthlyExpenses, c)} in expenses so far, but no monthly income is added yet. Once you add your paycheck, I can calculate your exact remaining balance and daily safe spend.`,
        mood: 'curious',
        actionCard: { title: 'Add monthly income', subtitle: 'Takes 10 seconds to unlock live balance.', route: 'money', ctaLabel: 'Add Income' },
      };
    }
    if (s.afterDebtBalance < 0) {
      return {
        text: `Heads up, ${firstName}: with ${formatMoney(s.monthlyIncome, c)} coming in, ${formatMoney(s.monthlyExpenses, c)} in expenses, and ${formatMoney(s.debtCommitments, c)} in commitments, you're currently ${formatMoney(Math.abs(s.afterDebtBalance), c)} in the red this month. I'd pause non-essential spending for now.`,
        mood: 'worried',
        suggestedPrompts: ['Where am I spending most of my money?', 'How can I reduce my monthly expenses?'],
        actionCard: {
          title: 'Monthly Deficit',
          subtitle: 'Review your highest categories to free up cash.',
          metric: formatMoney(s.afterDebtBalance, c),
          route: 'plan',
          ctaLabel: 'Adjust Budget',
        },
      };
    }
    const estNote = s.hasEstimatedData
      ? ` (Note: ${formatMoney(s.estimatedExpenses, c)} of your expenses are still estimates.)`
      : '';
    return {
      text: `You have ${formatMoney(s.afterDebtBalance, c)} left this month after ${formatMoney(s.monthlyExpenses, c)} in expenses and ${formatMoney(s.debtCommitments, c)} in commitments — that's about ${formatMoney(s.dailySafeSpend, c)}/day across the remaining ${s.daysRemainingInMonth} days.${estNote}`,
      mood: s.dailySafeSpend > 25 ? 'happy' : 'calm',
      suggestedPrompts: ['How much should I save from my paycheck?', 'Where am I spending most of my money?'],
      actionCard: {
        title: 'Safe Daily Spend',
        subtitle: `${s.daysRemainingInMonth} days left this month`,
        metric: `${formatMoney(s.dailySafeSpend, c)}/day`,
        route: 'dashboard',
        ctaLabel: 'View Dashboard',
      },
    };
  }

  // Subscriptions
  if (q.includes('subscription') || q.includes('recurring')) {
    if (s.subscriptionCount === 0) {
      return {
        text: `I don't see any recurring subscriptions logged yet. If you have streaming, cloud, or app plans, tag them under "Subscriptions" in Money or upload a bank statement so I can track them!`,
        mood: 'curious',
        actionCard: { title: 'Track subscriptions', subtitle: 'Spot hidden monthly leaks easily.', route: 'money', ctaLabel: 'Add Expense' },
      };
    }
    const listText = data.expenses
      .filter((e) => e.category === 'subscriptions')
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 4)
      .map((e) => `${e.description} (${formatMoney(e.amount, c)})`)
      .join(', ');
    return {
      text: `You're paying ${formatMoney(s.subscriptionsTotal, c)}/month across ${s.subscriptionCount} subscription${s.subscriptionCount === 1 ? '' : 's'} — that's ${formatMoney(s.subscriptionsTotal * 12, c)} a year. Top items: ${listText}. Want to pick one to pause?`,
      mood: 'thinking',
      suggestedPrompts: ['Which subscription should I cut?', 'How can I reduce my monthly expenses?'],
    };
  }

  // Top spending / where is my money going
  if (q.includes('where') || q.includes('most') || q.includes('biggest') || q.includes('commitment')) {
    if (!s.topCategory) {
      return { text: `No expenses recorded yet — add a few in Money and I'll rank them for you!`, mood: 'curious' };
    }
    const top3 = s.categoryBreakdown
      .slice(0, 3)
      .map((x, i) => `${i + 1}. ${x.label}: ${formatMoney(x.spent, c)} (${x.share}%)`)
      .join('\n');
    const debtLine = s.debtCommitments > 0 ? `\nPlus ${formatMoney(s.debtCommitments, c)}/mo in debt & fixed commitments.` : '';
    return {
      text: `Here are your biggest money categories right now:\n${top3}${debtLine}\n\n${s.overBudgetCategories.length > 0 ? `${s.overBudgetCategories[0].label} is currently ${formatMoney(s.overBudgetCategories[0].spent - s.overBudgetCategories[0].budget, c)} over your planned cap.` : 'All your tracked categories are within their caps — nice control!'}`,
      mood: s.overBudgetCategories.length > 0 ? 'worried' : 'happy',
      suggestedPrompts: ['How can I reduce my monthly expenses?', 'Am I spending more than I earn?'],
      actionCard: {
        title: `Top: ${s.topCategory.label}`,
        subtitle: `${s.topCategory.share}% of total monthly expenses`,
        metric: formatMoney(s.topCategory.spent, c),
        route: 'money',
        ctaLabel: 'See Breakdown',
      },
    };
  }

  // Save from paycheck
  if (q.includes('save') || q.includes('paycheck') || q.includes('goal') || q.includes('split')) {
    if (s.monthlyIncome === 0) {
      return { text: `Add your paycheck amount first so I can calculate a realistic savings target for you.`, mood: 'curious' };
    }
    const splitAmt = Math.round((s.monthlyIncome * data.profile.paycheckSplit.savings) / 100);
    const maxSafeSave = Math.max(0, Math.round(s.afterDebtBalance));
    const realistic = Math.min(splitAmt, maxSafeSave);
    const goalNote = data.savingsGoals[0]
      ? ` Putting that toward "${data.savingsGoals[0].title}" gets you closer to ${formatMoney(data.savingsGoals[0].targetAmount, c)} (currently ${formatMoney(data.savingsGoals[0].currentAmount, c)}).`
      : '';
    return {
      text: `Your current paycheck plan targets ${data.profile.paycheckSplit.savings}% savings (${formatMoney(splitAmt, c)}/mo). Based on your real cash flow (${formatMoney(maxSafeSave, c)} left after bills & commitments), setting aside ${formatMoney(realistic, c)} this month is completely doable without stretching tight.${goalNote}`,
      mood: realistic >= splitAmt ? 'celebrating' : 'thinking',
      suggestedPrompts: ['What are my biggest financial commitments?', 'Can I afford to spend more this month?'],
      actionCard: {
        title: 'Recommended Monthly Save',
        subtitle: `Based on your ${formatMoney(s.monthlyIncome, c)} income`,
        metric: formatMoney(realistic, c),
        route: 'plan',
        ctaLabel: 'Adjust Split',
      },
    };
  }

  // Spending more than earn
  if (q.includes('more than') || q.includes('overspend') || q.includes('deficit')) {
    const gap = s.monthlyIncome - (s.monthlyExpenses + s.debtCommitments);
    if (gap < 0) {
      return {
        text: `Yes — right now your outflows (${formatMoney(s.monthlyExpenses + s.debtCommitments, c)}) exceed your income (${formatMoney(s.monthlyIncome, c)}) by ${formatMoney(Math.abs(gap), c)}. Let's look at your flexible categories (${formatMoney(s.spendingSpent, c)}) first to bring it back into green.`,
        mood: 'worried',
        suggestedPrompts: ['How can I reduce my monthly expenses?', 'Where am I spending most of my money?'],
      };
    }
    return {
      text: `Good news, ${firstName}! You're spending less than you earn. You bring in ${formatMoney(s.monthlyIncome, c)} and have ${formatMoney(s.monthlyExpenses + s.debtCommitments, c)} in expenses & commitments — keeping a positive cushion of ${formatMoney(gap, c)} (${s.savingsRate}%).`,
      mood: 'celebrating',
      suggestedPrompts: ['How much should I save from my paycheck?', 'How much am I spending on subscriptions?'],
    };
  }

  // Reduce expenses
  if (q.includes('reduce') || q.includes('save money') || q.includes('lower') || q.includes('optimize') || q.includes('cut')) {
    const disc = s.categoryBreakdown.filter((x) =>
      ['dining', 'shopping', 'entertainment', 'subscriptions'].includes(x.category)
    );
    const discSum = disc.reduce((a, b) => a + b.spent, 0);
    const save15 = Math.round(discSum * 0.15);
    const topDisc = disc[0];
    if (!topDisc) {
      return {
        text: `Most of your logged expenses are essentials (${formatMoney(s.essentialsSpent, c)}). Try tracking dining, shopping, or subscriptions to uncover easy savings wins!`,
        mood: 'happy',
      };
    }
    return {
      text: `Your flexible categories (dining, shopping, entertainment, subscriptions) total ${formatMoney(discSum, c)}/mo. Trimming just 15% frees up ${formatMoney(save15, c)}/mo (${formatMoney(save15 * 12, c)}/yr). Best starting spot: ${topDisc.label} at ${formatMoney(topDisc.spent, c)}${topDisc.isOver ? ` — currently ${formatMoney(topDisc.spent - topDisc.budget, c)} over budget.` : '.'}`,
      mood: 'excited',
      suggestedPrompts: ['How much am I spending on subscriptions?', 'How much should I save from my paycheck?'],
      actionCard: {
        title: 'Potential Monthly Savings',
        subtitle: '15% trim on flexible spending',
        metric: `+${formatMoney(save15, c)}/mo`,
        route: 'plan',
        ctaLabel: 'Update Caps',
      },
    };
  }

  // Debt question
  if (q.includes('debt') || q.includes('loan') || q.includes('credit card')) {
    if (data.profile.existingDebt <= 0) {
      return {
        text: `You have ${formatMoney(0, c)} in recorded debt — awesome position! Focus on building your emergency buffer and long-term goals.`,
        mood: 'celebrating',
      };
    }
    const months = data.profile.monthlyDebtPayment > 0
      ? Math.ceil(data.profile.existingDebt / data.profile.monthlyDebtPayment)
      : null;
    return {
      text: `Your recorded debt is ${formatMoney(data.profile.existingDebt, c)} with a ${formatMoney(data.profile.monthlyDebtPayment, c)}/mo payment.${months ? ` At that pace, you'd clear it in roughly ${months} months (before interest).` : ''} Adding an extra ${formatMoney(Math.max(50, Math.round(Math.max(0, s.afterDebtBalance) * 0.2)), c)}/mo from your surplus would speed that up noticeably.`,
      mood: 'thinking',
      suggestedPrompts: ['How much money do I have left this month?', 'How can I reduce my monthly expenses?'],
    };
  }

  // Statement upload info
  if (q.includes('statement') || q.includes('upload') || q.includes('pdf')) {
    return {
      text: `You can upload a PDF, CSV, or TXT bank statement right inside Money → Import Statement (or in onboarding). I preview the file, extract dated transactions, auto-categorize them, and let you edit every row before adding them to your dashboard.`,
      mood: 'happy',
      actionCard: { title: 'Import a Statement', subtitle: 'Extract & categorize transactions automatically', route: 'money', ctaLabel: 'Open Money' },
    };
  }

  // Default personalized snapshot answer
  return {
    text: `Here's where things stand right now, ${firstName}: ${formatMoney(s.monthlyIncome, c)} monthly income, ${formatMoney(s.monthlyExpenses, c)} spent so far${s.topCategory ? ` (led by ${s.topCategory.label} at ${formatMoney(s.topCategory.spent, c)})` : ''}, and ${formatMoney(s.afterDebtBalance, c)} remaining after commitments. What would you like to dig into?`,
    mood: s.isOverspending ? 'worried' : 'happy',
    suggestedPrompts: [
      'Where am I spending most of my money?',
      'How much should I save from my paycheck?',
      'How much am I spending on subscriptions?',
    ],
  };
}

export function createNewConversation(data: WorkspaceData): ConversationThread {
  const s = computeFinancialSnapshot(data);
  const c = data.profile.currency;
  const nowIso = new Date().toISOString();
  const firstName = data.profile.name.split(' ')[0] || 'there';

  const greeting =
    s.monthlyIncome > 0
      ? `Hey ${firstName}! You're at ${formatMoney(s.monthlyIncome, c)} in and ${formatMoney(s.monthlyExpenses, c)} out this month — leaving ${formatMoney(s.afterDebtBalance, c)} after commitments. What's on your mind?`
      : `Hey ${firstName}! I'm Nemo, your personal finance companion. Ask me anything about budgeting, savings, or upload a statement so we can crunch real numbers together.`;

  return {
    id: makeId('chat'),
    title: 'New conversation',
    createdAt: nowIso,
    updatedAt: nowIso,
    messages: [
      {
        id: makeId('msg'),
        role: 'nemo',
        text: greeting,
        timestamp: nowIso,
        mood: s.isOverspending ? 'worried' : 'waving',
        suggestedPrompts: [
          'How much money do I have left this month?',
          'Where am I spending most of my money?',
          'How much am I spending on subscriptions?',
        ],
      },
    ],
  };
}
