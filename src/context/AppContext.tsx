import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { createDemoWorkspace, createEmptyWorkspace } from '../constants';
import {
  clearUserWorkspace,
  loadSessionUserId,
  loadUsers,
  loadWorkspace,
  saveSessionUserId,
  saveUsers,
  saveWorkspace,
  simpleHash,
} from '../storage/store';
import {
  AppStage,
  CategoryBudget,
  ChatMessage,
  ConversationThread,
  ExpenseCategory,
  ExpenseEntry,
  FinancialProfile,
  IncomeEntry,
  IncomeSource,
  NotificationPrefs,
  SavingsGoal,
  StatementTransactionDraft,
  TabRoute,
  UserAccount,
  WorkspaceData,
} from '../types';
import { computeFinancialSnapshot, FinancialSnapshot } from '../utils/finance';
import { makeId, todayISO } from '../utils/format';
import { createNewConversation, generateNemoReply } from '../utils/nemoBrain';

// Configure foreground notifications cleanly (skip unsupported web handlers)
if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // ignore in unsupported environments
  }
}

interface AppContextValue {
  ready: boolean;
  stage: AppStage;
  activeTab: TabRoute;
  setActiveTab: (tab: TabRoute) => void;
  setStage: (stage: AppStage) => void;
  user: UserAccount | null;
  workspace: WorkspaceData;
  snapshot: FinancialSnapshot;

  // Auth
  signUp: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  launchDemoMode: () => Promise<void>;
  logout: () => Promise<void>;

  // Profile & Onboarding
  updateProfile: (patch: Partial<FinancialProfile>) => void;
  completeOnboarding: (opts?: {
    profilePatch?: Partial<FinancialProfile>;
    incomes?: IncomeEntry[];
    expenses?: ExpenseEntry[];
    categoryBudgets?: CategoryBudget[];
  }) => void;
  reopenOnboarding: () => void;

  // Income CRUD
  addIncome: (entry: Omit<IncomeEntry, 'id'>) => void;
  updateIncome: (id: string, patch: Partial<IncomeEntry>) => void;
  deleteIncome: (id: string) => void;

  // Expense CRUD
  addExpense: (entry: Omit<ExpenseEntry, 'id'>) => void;
  updateExpense: (id: string, patch: Partial<ExpenseEntry>) => void;
  deleteExpense: (id: string) => void;

  // Budgets & Goals
  upsertCategoryBudget: (category: ExpenseCategory, limit: number) => void;
  updatePaycheckSplit: (split: { essentials: number; savings: number; spending: number }, budgetTarget?: number) => void;
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  updateSavingsGoal: (id: string, patch: Partial<SavingsGoal>) => void;
  deleteSavingsGoal: (id: string) => void;
  contributeToGoal: (id: string, amount: number) => void;

  // Bank Statement Import
  importStatementDrafts: (drafts: StatementTransactionDraft[], fileName: string) => void;

  // AI Chat & History
  activeConversation: ConversationThread | null;
  isNemoTyping: boolean;
  startNewConversation: () => ConversationThread;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  clearAllConversations: () => void;
  sendMessageToNemo: (text: string) => Promise<void>;

  // Settings & Notifications
  updateNotifications: (patch: Partial<NotificationPrefs>) => Promise<void>;
  sendTestNotification: () => Promise<{ ok: boolean; message: string }>;
  setGeminiApiKey: (key: string) => void;
  resetWorkspaceData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const AVATAR_COLORS = ['#00C4B3', '#9B82FF', '#FF7A96', '#FFC947', '#4DA6FF'];

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState<AppStage>('splash');
  const [activeTab, setActiveTab] = useState<TabRoute>('dashboard');
  const [user, setUser] = useState<UserAccount | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceData>(() => createEmptyWorkspace());
  const [isNemoTyping, setIsNemoTyping] = useState(false);

  // Restore saved session on launch
  useEffect(() => {
    (async () => {
      try {
        const sessionUserId = await loadSessionUserId();
        if (sessionUserId) {
          const users = await loadUsers();
          const found = users.find((u) => u.id === sessionUserId);
          if (found) {
            const ws = await loadWorkspace(found.id, found.name);
            setUser(found);
            setWorkspace(ws);
            setStage(ws.profile.onboardingCompleted ? 'main' : 'onboarding');
          }
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  // Persist workspace whenever it changes while logged in
  useEffect(() => {
    if (!ready || !user) return;
    saveWorkspace(user.id, workspace);
  }, [ready, user, workspace]);

  const snapshot = useMemo(() => computeFinancialSnapshot(workspace), [workspace]);

  const mutateWorkspace = useCallback((updater: (prev: WorkspaceData) => WorkspaceData) => {
    setWorkspace((prev) => updater(prev));
  }, []);

  // Auth
  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || cleanName.length < 2) return { ok: false, error: 'Please enter your name.' };
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) return { ok: false, error: 'Please enter a valid email address.' };
    if (password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };

    const users = await loadUsers();
    if (users.some((u) => u.email === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists. Try logging in!' };
    }

    const newUser: UserAccount = {
      id: makeId('usr'),
      name: cleanName,
      email: cleanEmail,
      passwordHash: simpleHash(password),
      createdAt: new Date().toISOString(),
      avatarColor: AVATAR_COLORS[users.length % AVATAR_COLORS.length],
    };

    const nextUsers = [...users, newUser];
    const ws = createEmptyWorkspace(cleanName);
    await saveUsers(nextUsers);
    await saveWorkspace(newUser.id, ws);
    await saveSessionUserId(newUser.id);

    setUser(newUser);
    setWorkspace(ws);
    setActiveTab('dashboard');
    setStage('onboarding');
    return { ok: true };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const users = await loadUsers();
    const found = users.find((u) => u.email === cleanEmail);
    if (!found) return { ok: false, error: 'No account found with that email. Try Sign Up or Live Demo.' };
    if (found.passwordHash !== simpleHash(password)) return { ok: false, error: 'Incorrect password. Please try again.' };

    const ws = await loadWorkspace(found.id, found.name);
    await saveSessionUserId(found.id);
    setUser(found);
    setWorkspace(ws);
    setActiveTab('dashboard');
    setStage(ws.profile.onboardingCompleted ? 'main' : 'onboarding');
    return { ok: true };
  }, []);

  const launchDemoMode = useCallback(async () => {
    const demoEmail = 'maya@demo.nemo.app';
    const users = await loadUsers();
    let demoUser = users.find((u) => u.email === demoEmail);
    if (!demoUser) {
      demoUser = {
        id: 'demo-user-maya',
        name: 'Maya Patel',
        email: demoEmail,
        passwordHash: simpleHash('demo1234'),
        createdAt: new Date().toISOString(),
        avatarColor: '#00C4B3',
      };
      await saveUsers([...users, demoUser]);
    }
    const demoWs = createDemoWorkspace();
    await saveWorkspace(demoUser.id, demoWs);
    await saveSessionUserId(demoUser.id);
    setUser(demoUser);
    setWorkspace(demoWs);
    setActiveTab('dashboard');
    setStage('main');
  }, []);

  const logout = useCallback(async () => {
    await saveSessionUserId(null);
    setUser(null);
    setWorkspace(createEmptyWorkspace());
    setActiveTab('dashboard');
    setStage('auth');
  }, []);

  // Profile & Onboarding
  const updateProfile = useCallback(
    (patch: Partial<FinancialProfile>) => {
      mutateWorkspace((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
      if (patch.name && user) {
        const updatedUser = { ...user, name: patch.name };
        setUser(updatedUser);
        loadUsers().then((list) =>
          saveUsers(list.map((u) => (u.id === updatedUser.id ? updatedUser : u)))
        );
      }
    },
    [mutateWorkspace, user]
  );

  const completeOnboarding = useCallback(
    (opts?: {
      profilePatch?: Partial<FinancialProfile>;
      incomes?: IncomeEntry[];
      expenses?: ExpenseEntry[];
      categoryBudgets?: CategoryBudget[];
    }) => {
      mutateWorkspace((prev) => {
        const nextWs: WorkspaceData = {
          ...prev,
          profile: {
            ...prev.profile,
            ...(opts?.profilePatch || {}),
            onboardingCompleted: true,
          },
          incomes: opts?.incomes ? opts.incomes : prev.incomes,
          expenses: opts?.expenses ? opts.expenses : prev.expenses,
          categoryBudgets: opts?.categoryBudgets ? opts.categoryBudgets : prev.categoryBudgets,
        };
        if (nextWs.conversations.length === 0) {
          const welcome = createNewConversation(nextWs);
          nextWs.conversations = [welcome];
          nextWs.activeConversationId = welcome.id;
        }
        return nextWs;
      });
      setActiveTab('dashboard');
      setStage('main');
    },
    [mutateWorkspace]
  );

  const reopenOnboarding = useCallback(() => {
    setStage('onboarding');
  }, []);

  // Income CRUD
  const addIncome = useCallback(
    (entry: Omit<IncomeEntry, 'id'>) => {
      mutateWorkspace((prev) => ({
        ...prev,
        incomes: [{ ...entry, id: makeId('inc') }, ...prev.incomes],
      }));
    },
    [mutateWorkspace]
  );

  const updateIncome = useCallback(
    (id: string, patch: Partial<IncomeEntry>) => {
      mutateWorkspace((prev) => ({
        ...prev,
        incomes: prev.incomes.map((i) => (i.id === id ? { ...i, ...patch } : i)),
      }));
    },
    [mutateWorkspace]
  );

  const deleteIncome = useCallback(
    (id: string) => {
      mutateWorkspace((prev) => ({
        ...prev,
        incomes: prev.incomes.filter((i) => i.id !== id),
      }));
    },
    [mutateWorkspace]
  );

  // Expense CRUD
  const addExpense = useCallback(
    (entry: Omit<ExpenseEntry, 'id'>) => {
      mutateWorkspace((prev) => ({
        ...prev,
        expenses: [{ ...entry, id: makeId('exp') }, ...prev.expenses],
      }));
    },
    [mutateWorkspace]
  );

  const updateExpense = useCallback(
    (id: string, patch: Partial<ExpenseEntry>) => {
      mutateWorkspace((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      }));
    },
    [mutateWorkspace]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      mutateWorkspace((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }));
    },
    [mutateWorkspace]
  );

  // Budgets & Goals
  const upsertCategoryBudget = useCallback(
    (category: ExpenseCategory, limit: number) => {
      mutateWorkspace((prev) => {
        const exists = prev.categoryBudgets.some((b) => b.category === category);
        const categoryBudgets = exists
          ? prev.categoryBudgets.map((b) => (b.category === category ? { ...b, limit } : b))
          : [...prev.categoryBudgets, { category, limit }];
        return { ...prev, categoryBudgets };
      });
    },
    [mutateWorkspace]
  );

  const updatePaycheckSplit = useCallback(
    (split: { essentials: number; savings: number; spending: number }, budgetTarget?: number) => {
      mutateWorkspace((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          paycheckSplit: split,
          monthlyBudgetTarget: budgetTarget ?? prev.profile.monthlyBudgetTarget,
        },
      }));
    },
    [mutateWorkspace]
  );

  const addSavingsGoal = useCallback(
    (goal: Omit<SavingsGoal, 'id'>) => {
      mutateWorkspace((prev) => ({
        ...prev,
        savingsGoals: [{ ...goal, id: makeId('goal') }, ...prev.savingsGoals],
      }));
    },
    [mutateWorkspace]
  );

  const updateSavingsGoal = useCallback(
    (id: string, patch: Partial<SavingsGoal>) => {
      mutateWorkspace((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
      }));
    },
    [mutateWorkspace]
  );

  const deleteSavingsGoal = useCallback(
    (id: string) => {
      mutateWorkspace((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.filter((g) => g.id !== id),
      }));
    },
    [mutateWorkspace]
  );

  const contributeToGoal = useCallback(
    (id: string, amount: number) => {
      mutateWorkspace((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          currentSavings: prev.profile.currentSavings + amount,
        },
        savingsGoals: prev.savingsGoals.map((g) =>
          g.id === id ? { ...g, currentAmount: Math.min(g.targetAmount, g.currentAmount + amount) } : g
        ),
      }));
    },
    [mutateWorkspace]
  );

  // Bank Statement Import
  const importStatementDrafts = useCallback(
    (drafts: StatementTransactionDraft[], fileName: string) => {
      const selected = drafts.filter((d) => d.selected);
      const newIncomes: IncomeEntry[] = [];
      const newExpenses: ExpenseEntry[] = [];

      selected.forEach((d) => {
        if (d.type === 'income') {
          newIncomes.push({
            id: makeId('st-inc'),
            amount: d.amount,
            source: (d.category as IncomeSource) || 'Other',
            label: d.description,
            frequency: 'Monthly',
            date: d.date || todayISO(),
            isEstimate: false,
            sourceType: 'statement',
          });
        } else {
          newExpenses.push({
            id: makeId('st-exp'),
            amount: d.amount,
            category: (d.category as ExpenseCategory) || 'other',
            description: d.description,
            date: d.date || todayISO(),
            isEstimate: false,
            isRecurring: d.category === 'subscriptions' || d.category === 'housing' || d.category === 'utilities',
            sourceType: 'statement',
          });
        }
      });

      mutateWorkspace((prev) => ({
        ...prev,
        profile: { ...prev.profile, hasUploadedStatement: true },
        incomes: [...newIncomes, ...prev.incomes],
        expenses: [...newExpenses, ...prev.expenses],
        lastStatementName: fileName,
        lastStatementDate: new Date().toISOString(),
      }));
    },
    [mutateWorkspace]
  );

  // Chat & History
  const activeConversation = useMemo(() => {
    if (!workspace.activeConversationId) return workspace.conversations[0] || null;
    return workspace.conversations.find((c) => c.id === workspace.activeConversationId) || workspace.conversations[0] || null;
  }, [workspace.activeConversationId, workspace.conversations]);

  const startNewConversation = useCallback(() => {
    const thread = createNewConversation(workspace);
    mutateWorkspace((prev) => ({
      ...prev,
      conversations: [thread, ...prev.conversations],
      activeConversationId: thread.id,
    }));
    return thread;
  }, [workspace, mutateWorkspace]);

  const selectConversation = useCallback(
    (id: string) => {
      mutateWorkspace((prev) => ({ ...prev, activeConversationId: id }));
    },
    [mutateWorkspace]
  );

  const deleteConversation = useCallback(
    (id: string) => {
      mutateWorkspace((prev) => {
        const remaining = prev.conversations.filter((c) => c.id !== id);
        return {
          ...prev,
          conversations: remaining,
          activeConversationId: prev.activeConversationId === id ? remaining[0]?.id || null : prev.activeConversationId,
        };
      });
    },
    [mutateWorkspace]
  );

  const clearAllConversations = useCallback(() => {
    mutateWorkspace((prev) => ({ ...prev, conversations: [], activeConversationId: null }));
  }, [mutateWorkspace]);

  const sendMessageToNemo = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const nowIso = new Date().toISOString();
      const userMsg: ChatMessage = {
        id: makeId('u'),
        role: 'user',
        text: trimmed,
        timestamp: nowIso,
      };

      let targetThreadId = activeConversation?.id;
      let priorMessages: ChatMessage[] = activeConversation?.messages || [];

      if (!targetThreadId) {
        const fresh = createNewConversation(workspace);
        targetThreadId = fresh.id;
        priorMessages = fresh.messages;
        mutateWorkspace((prev) => ({
          ...prev,
          conversations: [
            {
              ...fresh,
              title: trimmed.slice(0, 34),
              updatedAt: nowIso,
              messages: [...fresh.messages, userMsg],
            },
            ...prev.conversations,
          ],
          activeConversationId: fresh.id,
        }));
      } else {
        const tId = targetThreadId;
        mutateWorkspace((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === tId
              ? {
                  ...c,
                  title: c.title === 'New conversation' ? trimmed.slice(0, 34) : c.title,
                  updatedAt: nowIso,
                  messages: [...c.messages, userMsg],
                }
              : c
          ),
        }));
      }

      setIsNemoTyping(true);
      try {
        await new Promise((r) => setTimeout(r, 550));
        const reply = await generateNemoReply(trimmed, workspace, [...priorMessages, userMsg]);
        const nemoMsg: ChatMessage = {
          id: makeId('n'),
          role: 'nemo',
          text: reply.text,
          timestamp: new Date().toISOString(),
          mood: reply.mood,
          suggestedPrompts: reply.suggestedPrompts,
          actionCard: reply.actionCard,
        };
        const tId = targetThreadId;
        mutateWorkspace((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === tId ? { ...c, updatedAt: nemoMsg.timestamp, messages: [...c.messages, nemoMsg] } : c
          ),
        }));
      } finally {
        setIsNemoTyping(false);
      }
    },
    [activeConversation, workspace, mutateWorkspace]
  );

  // Notifications
  const updateNotifications = useCallback(
    async (patch: Partial<NotificationPrefs>) => {
      mutateWorkspace((prev) => ({
        ...prev,
        notifications: { ...prev.notifications, ...patch },
      }));
      if (Platform.OS !== 'web' && patch.enabled) {
        try {
          await Notifications.requestPermissionsAsync();
        } catch {
          // ignore permission errors on simulators
        }
      }
    },
    [mutateWorkspace]
  );

  const sendTestNotification = useCallback(async () => {
    if (Platform.OS === 'web') {
      return { ok: true, message: 'Preview mode: budget alert would fire when the app is closed on Android/iOS.' };
    }
    try {
      const perm = await Notifications.requestPermissionsAsync();
      if (perm.status !== 'granted') {
        return { ok: false, message: 'Notification permission was denied in system settings.' };
      }
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Nemo Check-In ✨',
          body: `Friendly nudge: you have ${snapshot.daysRemainingInMonth} days left in your monthly budget!`,
          data: { route: 'dashboard' },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2 },
      });
      return { ok: true, message: 'Scheduled! Watch for Nemo’s notification in 2 seconds.' };
    } catch {
      return { ok: false, message: 'Could not schedule notification on this device.' };
    }
  }, [snapshot.daysRemainingInMonth]);

  const setGeminiApiKey = useCallback(
    (key: string) => {
      mutateWorkspace((prev) => ({ ...prev, geminiApiKey: key.trim() }));
    },
    [mutateWorkspace]
  );

  const resetWorkspaceData = useCallback(async () => {
    if (user) {
      await clearUserWorkspace(user.id);
      const empty = createEmptyWorkspace(user.name);
      setWorkspace(empty);
      setStage('onboarding');
    }
  }, [user]);

  const value: AppContextValue = {
    ready,
    stage,
    activeTab,
    setActiveTab,
    setStage,
    user,
    workspace,
    snapshot,
    signUp,
    login,
    launchDemoMode,
    logout,
    updateProfile,
    completeOnboarding,
    reopenOnboarding,
    addIncome,
    updateIncome,
    deleteIncome,
    addExpense,
    updateExpense,
    deleteExpense,
    upsertCategoryBudget,
    updatePaycheckSplit,
    addSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    contributeToGoal,
    importStatementDrafts,
    activeConversation,
    isNemoTyping,
    startNewConversation,
    selectConversation,
    deleteConversation,
    clearAllConversations,
    sendMessageToNemo,
    updateNotifications,
    sendTestNotification,
    setGeminiApiKey,
    resetWorkspaceData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
