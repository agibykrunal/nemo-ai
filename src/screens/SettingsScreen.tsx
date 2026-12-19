import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NemoMascot } from '../components/NemoMascot';
import { Badge, Card, Chip, InputField, PillButton, SectionHeader, SheetModal } from '../components/UI';
import { CURRENCIES } from '../constants';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, RADIUS } from '../theme';
import { CurrencyCode } from '../types';

export const SettingsScreen: React.FC = () => {
  const {
    user,
    workspace,
    updateProfile,
    reopenOnboarding,
    updateNotifications,
    sendTestNotification,
    setGeminiApiKey,
    clearAllConversations,
    resetWorkspaceData,
    logout,
  } = useApp();

  const [profileOpen, setProfileOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [toast, setToast] = useState('');

  const [editName, setEditName] = useState(workspace.profile.name);
  const [editOcc, setEditOcc] = useState(workspace.profile.occupation);
  const [editSavings, setEditSavings] = useState(String(workspace.profile.currentSavings));
  const [editDebt, setEditDebt] = useState(String(workspace.profile.existingDebt));
  const [apiKeyInput, setApiKeyInput] = useState(workspace.geminiApiKey || '');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const n = workspace.notifications;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Profile & Settings</Text>

        {!!toast && (
          <View style={styles.toast}>
            <Ionicons name="checkmark-circle" size={16} color={COLORS.tealDeep} />
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        )}

        {/* User Card */}
        <Card style={styles.userCard}>
          <View style={[styles.avatar, { backgroundColor: user?.avatarColor || COLORS.teal }]}>
            <Text style={styles.avatarText}>{(workspace.profile.name || 'N').charAt(0).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{workspace.profile.name}</Text>
            <Text style={styles.userEmail}>{user?.email || 'Local Workspace'}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 5 }}>
              <Badge label={workspace.profile.employmentStatus} bg={COLORS.tealSoft} color={COLORS.tealDeep} />
              <Badge label={workspace.profile.currency} bg={COLORS.lavenderSoft} color="#6348C9" />
            </View>
          </View>
          <Pressable onPress={() => {
            setEditName(workspace.profile.name);
            setEditOcc(workspace.profile.occupation);
            setEditSavings(String(workspace.profile.currentSavings));
            setEditDebt(String(workspace.profile.existingDebt));
            setProfileOpen(true);
          }} style={styles.editIcon}>
            <Ionicons name="pencil" size={17} color={COLORS.tealDeep} />
          </Pressable>
        </Card>

        {/* Financial Profile */}
        <SectionHeader title="Financial Profile" />
        <Card style={{ paddingVertical: 4, marginBottom: 16 }}>
          <SettingsRow
            icon="sparkles-outline"
            color={COLORS.tealDark}
            label="Re-run Financial Onboarding"
            sub="Update income, expenses, voice setup & statement"
            onPress={reopenOnboarding}
          />
          <View style={styles.divider} />
          <View style={{ paddingVertical: 12 }}>
            <Text style={styles.rowLabel}>Display Currency</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8 }}>
              {(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => (
                <Chip
                  key={c}
                  label={`${CURRENCIES[c].symbol} ${c}`}
                  active={workspace.profile.currency === c}
                  onPress={() => {
                    updateProfile({ currency: c });
                    showToast(`Currency updated to ${c}`);
                  }}
                />
              ))}
            </View>
          </View>
        </Card>

        {/* Notifications */}
        <SectionHeader title="Notifications & Reminders" />
        <Card style={{ paddingVertical: 4, marginBottom: 16 }}>
          <SwitchRow
            label="Enable Reminders"
            sub="Smart nudges & budget check-ins"
            value={n.enabled}
            onChange={(v) => updateNotifications({ enabled: v })}
          />
          <View style={styles.divider} />
          <SwitchRow
            label="Monthly Budget Reminders"
            value={n.monthlyBudgetReminders}
            disabled={!n.enabled}
            onChange={(v) => updateNotifications({ monthlyBudgetReminders: v })}
          />
          <View style={styles.divider} />
          <SwitchRow
            label="Savings Goal Nudges"
            value={n.savingsGoalReminders}
            disabled={!n.enabled}
            onChange={(v) => updateNotifications({ savingsGoalReminders: v })}
          />
          <View style={styles.divider} />
          <SwitchRow
            label="Spending Limit Alerts"
            value={n.spendingLimitAlerts}
            disabled={!n.enabled}
            onChange={(v) => updateNotifications({ spendingLimitAlerts: v })}
          />
          <View style={styles.divider} />
          <SwitchRow
            label="Monthly Financial Summary"
            value={n.monthlySummary}
            disabled={!n.enabled}
            onChange={(v) => updateNotifications({ monthlySummary: v })}
          />
          <View style={{ paddingVertical: 10 }}>
            <PillButton
              label="Send Test Notification"
              variant="secondary"
              icon="notifications-outline"
              compact
              onPress={async () => {
                const res = await sendTestNotification();
                showToast(res.message);
              }}
            />
          </View>
        </Card>

        {/* AI & History */}
        <SectionHeader title="Nemo AI & Privacy" />
        <Card style={{ paddingVertical: 4, marginBottom: 16 }}>
          <SettingsRow
            icon="hardware-chip-outline"
            color="#6348C9"
            label="Live Gemini API Key (Optional)"
            sub={workspace.geminiApiKey ? 'Connected — live LLM enabled' : 'Using built-in zero-hallucination engine'}
            onPress={() => {
              setApiKeyInput(workspace.geminiApiKey || '');
              setAiOpen(true);
            }}
          />
          <View style={styles.divider} />
          <SettingsRow
            icon="chatbubbles-outline"
            color={COLORS.coralDark}
            label="Clear Conversation History"
            sub={`${workspace.conversations.length} saved chat thread${workspace.conversations.length === 1 ? '' : 's'}`}
            onPress={() => {
              clearAllConversations();
              showToast('Conversation history cleared.');
            }}
          />
          <View style={styles.divider} />
          <SettingsRow
            icon="shield-checkmark-outline"
            color={COLORS.emerald}
            label="Privacy & Data Control"
            sub="How Nemo stores and protects your numbers"
            onPress={() => setPrivacyOpen(true)}
          />
        </Card>

        {/* Account Actions */}
        <View style={{ gap: 10 }}>
          <PillButton
            label="Reset Workspace Data"
            variant="outline"
            icon="refresh-outline"
            onPress={resetWorkspaceData}
          />
          <PillButton
            label="Log Out"
            variant="danger"
            icon="log-out-outline"
            onPress={logout}
          />
        </View>

        <View style={{ alignItems: 'center', marginTop: 22 }}>
          <NemoMascot mood="calm" size={56} showShadow={false} showSparkles={false} />
          <Text style={styles.version}>Nemo AI Prototype · v1.0.0</Text>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <SheetModal visible={profileOpen} title="Edit Profile" onClose={() => setProfileOpen(false)}>
        <InputField label="Name" value={editName} onChangeText={setEditName} />
        <InputField label="Occupation" value={editOcc} onChangeText={setEditOcc} placeholder="e.g. Designer" />
        <InputField label="Current Savings" prefix={CURRENCIES[workspace.profile.currency].symbol} keyboardType="numeric" value={editSavings} onChangeText={setEditSavings} />
        <InputField label="Existing Debt" prefix={CURRENCIES[workspace.profile.currency].symbol} keyboardType="numeric" value={editDebt} onChangeText={setEditDebt} />
        <PillButton
          label="Save Profile"
          onPress={() => {
            updateProfile({
              name: editName.trim() || workspace.profile.name,
              occupation: editOcc.trim(),
              currentSavings: Math.max(0, parseFloat(editSavings) || 0),
              existingDebt: Math.max(0, parseFloat(editDebt) || 0),
            });
            setProfileOpen(false);
            showToast('Profile saved!');
          }}
        />
      </SheetModal>

      {/* Gemini API Key Modal */}
      <SheetModal
        visible={aiOpen}
        title="Live AI Engine (Optional)"
        subtitle="Connect a Gemini API key or keep Nemo’s built-in grounded engine"
        onClose={() => setAiOpen(false)}
      >
        <InputField
          label="Gemini API Key"
          placeholder="AIza..."
          value={apiKeyInput}
          onChangeText={setApiKeyInput}
          autoCapitalize="none"
          secureTextEntry
        />
        <Text style={styles.privacyBody}>
          Stored strictly on this device. Nemo always injects your live income, expenses, budgets, and goals with zero-hallucination guardrails.
        </Text>
        <View style={{ gap: 10, marginTop: 12 }}>
          <PillButton
            label="Save API Key"
            onPress={() => {
              setGeminiApiKey(apiKeyInput);
              setAiOpen(false);
              showToast(apiKeyInput.trim() ? 'Gemini live key saved!' : 'Reverted to built-in Nemo engine.');
            }}
          />
          {!!workspace.geminiApiKey && (
            <PillButton
              label="Remove Key"
              variant="danger"
              onPress={() => {
                setGeminiApiKey('');
                setApiKeyInput('');
                setAiOpen(false);
              }}
            />
          )}
        </View>
      </SheetModal>

      {/* Privacy Modal */}
      <SheetModal visible={privacyOpen} title="Privacy & Transparency" onClose={() => setPrivacyOpen(false)}>
        <Text style={styles.privacyBody}>
          • Local-first storage: Your profile, income, expenses, goals, and conversation history stay on your device via encrypted-ready AsyncStorage.{'\n\n'}
          • No bank credentials: Statement uploads never ask for your bank username or password.{'\n\n'}
          • Honest numbers: Nemo clearly distinguishes Actual entries, PDF-imported transactions, and Estimated onboarding figures — and never invents financial balances.{'\n\n'}
          • Full control: Clear chat history, reset workspace data, or log out anytime.
        </Text>
      </SheetModal>
    </SafeAreaView>
  );
};

const SettingsRow: React.FC<{ icon: string; color: string; label: string; sub?: string; onPress: () => void }> = ({
  icon,
  color,
  label,
  sub,
  onPress,
}) => (
  <Pressable onPress={onPress} style={styles.row}>
    <View style={[styles.rowIcon, { backgroundColor: `${color}18` }]}>
      <Ionicons name={icon as any} size={18} color={color} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.rowLabel}>{label}</Text>
      {sub && <Text style={styles.rowSub}>{sub}</Text>}
    </View>
    <Ionicons name="chevron-forward" size={18} color={COLORS.inkLight} />
  </Pressable>
);

const SwitchRow: React.FC<{
  label: string;
  sub?: string;
  value: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}> = ({ label, sub, value, disabled, onChange }) => (
  <View style={[styles.row, disabled && { opacity: 0.45 }]}>
    <View style={{ flex: 1 }}>
      <Text style={styles.rowLabel}>{label}</Text>
      {sub && <Text style={styles.rowSub}>{sub}</Text>}
    </View>
    <Switch
      value={value}
      disabled={disabled}
      onValueChange={onChange}
      trackColor={{ false: COLORS.borderStrong, true: COLORS.teal }}
      thumbColor={COLORS.white}
    />
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingHorizontal: 16, paddingBottom: 112 },
  title: { fontFamily: FONTS.extraBold, fontSize: 23, color: COLORS.ink, letterSpacing: -0.5, paddingTop: 8, paddingBottom: 12 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.tealSoft,
    borderWidth: 1,
    borderColor: COLORS.tealSoftBorder,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 12,
  },
  toastText: { flex: 1, fontFamily: FONTS.bold, fontSize: 12.5, color: COLORS.tealDeep },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  avatar: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: FONTS.extraBold, fontSize: 22, color: COLORS.white },
  userName: { fontFamily: FONTS.extraBold, fontSize: 17, color: COLORS.ink },
  userEmail: { fontFamily: FONTS.medium, fontSize: 12.5, color: COLORS.inkMuted },
  editIcon: { width: 36, height: 36, borderRadius: 99, backgroundColor: COLORS.tealSoft, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontFamily: FONTS.bold, fontSize: 14, color: COLORS.ink },
  rowSub: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.inkMuted, marginTop: 1 },
  divider: { height: 1, backgroundColor: COLORS.cardMuted },
  privacyBody: { fontFamily: FONTS.medium, fontSize: 13.5, color: COLORS.inkSoft, lineHeight: 20 },
  version: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.inkLight, marginTop: 2 },
});
