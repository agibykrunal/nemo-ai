import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import { NemoMascot } from '../components/NemoMascot';
import { Badge, Card, PillButton, SheetModal } from '../components/UI';
import { QUICK_PROMPTS } from '../constants';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, RADIUS } from '../theme';
import { NemoMood } from '../types';
import { formatRelativeTime } from '../utils/format';

export const ChatScreen: React.FC = () => {
  const {
    workspace,
    snapshot,
    activeConversation,
    isNemoTyping,
    startNewConversation,
    selectConversation,
    deleteConversation,
    sendMessageToNemo,
    setActiveTab,
  } = useApp();

  const [draft, setDraft] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const scrollRef = useRef<any>(null);

  useEffect(() => {
    if (!activeConversation) {
      startNewConversation();
    }
  }, [activeConversation, startNewConversation]);

  const messages = activeConversation?.messages || [];
  const lastNemoMood: NemoMood = isNemoTyping
    ? 'thinking'
    : speakingId
    ? 'talking'
    : [...messages].reverse().find((m) => m.role === 'nemo')?.mood || (snapshot.isOverspending ? 'worried' : 'happy');

  const handleSend = async (text?: string) => {
    const msg = (text ?? draft).trim();
    if (!msg || isNemoTyping) return;
    setDraft('');
    await sendMessageToNemo(msg);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
  };

  const toggleSpeak = (id: string, text: string) => {
    if (speakingId === id) {
      try { Speech.stop(); } catch {}
      setSpeakingId(null);
      return;
    }
    try {
      Speech.stop();
      setSpeakingId(id);
      Speech.speak(text, {
        rate: 1.02,
        onDone: () => setSpeakingId(null),
        onStopped: () => setSpeakingId(null),
        onError: () => setSpeakingId(null),
      });
    } catch {
      setSpeakingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* Live Animated Nemo Companion Header */}
      <View style={styles.header}>
        <NemoMascot mood={lastNemoMood} size={62} showShadow={false} showSparkles={lastNemoMood === 'celebrating'} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={styles.headerName}>Nemo AI</Text>
            <Badge
              label={workspace.geminiApiKey ? 'GEMINI LIVE' : 'GROUNDED AI'}
              bg={COLORS.tealSoft}
              color={COLORS.tealDeep}
            />
          </View>
          <Text style={styles.headerStatus}>
            {isNemoTyping ? 'Checking your real numbers…' : speakingId ? 'Speaking reply aloud…' : 'Always cites your actual profile'}
          </Text>
        </View>
        <Pressable onPress={() => setHistoryOpen(true)} style={styles.iconBtn} hitSlop={6}>
          <Ionicons name="time-outline" size={20} color={COLORS.ink} />
        </Pressable>
        <Pressable onPress={() => startNewConversation()} style={styles.iconBtn} hitSlop={6}>
          <Ionicons name="create-outline" size={19} color={COLORS.ink} />
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.messagesWrap}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map((m) => {
            const isUser = m.role === 'user';
            return (
              <View key={m.id} style={[styles.msgGroup, isUser ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
                <View style={[styles.bubble, isUser ? styles.userBubble : styles.nemoBubble]}>
                  <Text style={[styles.msgText, isUser && { color: COLORS.white }]}>{m.text}</Text>
                  {!isUser && (
                    <View style={styles.msgFoot}>
                      <Text style={styles.msgTime}>{formatRelativeTime(m.timestamp)}</Text>
                      <Pressable onPress={() => toggleSpeak(m.id, m.text)} hitSlop={8} style={styles.speakBtn}>
                        <Ionicons
                          name={speakingId === m.id ? 'stop-circle-outline' : 'volume-medium-outline'}
                          size={15}
                          color={COLORS.tealDark}
                        />
                        <Text style={styles.speakText}>{speakingId === m.id ? 'Stop' : 'Listen'}</Text>
                      </Pressable>
                    </View>
                  )}
                </View>

                {m.actionCard && (
                  <Card
                    style={styles.actionCard}
                    onPress={() => m.actionCard?.route && setActiveTab(m.actionCard.route)}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.actionTitle}>{m.actionCard.title}</Text>
                        <Text style={styles.actionSub}>{m.actionCard.subtitle}</Text>
                      </View>
                      {m.actionCard.metric && (
                        <Text style={styles.actionMetric}>{m.actionCard.metric}</Text>
                      )}
                    </View>
                    <View style={styles.actionCtaRow}>
                      <Text style={styles.actionCta}>{m.actionCard.ctaLabel}</Text>
                      <Ionicons name="arrow-forward" size={14} color={COLORS.tealDark} />
                    </View>
                  </Card>
                )}

                {!isUser && m.suggestedPrompts && m.id === messages[messages.length - 1]?.id && (
                  <View style={styles.promptWrap}>
                    {m.suggestedPrompts.map((p) => (
                      <Pressable key={p} onPress={() => handleSend(p)} style={styles.promptChip}>
                        <Text style={styles.promptText}>{p}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            );
          })}

          {isNemoTyping && (
            <View style={[styles.bubble, styles.nemoBubble, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
              <View style={[styles.typingDot, { opacity: 0.45 }]} />
              <View style={[styles.typingDot, { opacity: 0.7 }]} />
              <View style={[styles.typingDot, { opacity: 1 }]} />
            </View>
          )}

          {messages.length <= 1 && (() => {
            const shown = new Set(messages[0]?.suggestedPrompts || []);
            const extra = QUICK_PROMPTS.filter((q) => !shown.has(q)).slice(0, 4);
            if (extra.length === 0) return null;
            return (
              <View style={{ marginTop: 10 }}>
                <Text style={styles.quickTitle}>More questions to try:</Text>
                <View style={styles.promptWrap}>
                  {extra.map((q) => (
                    <Pressable key={q} onPress={() => handleSend(q)} style={styles.promptChip}>
                      <Text style={styles.promptText}>{q}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })()}
        </ScrollView>

        {/* Composer */}
        <View style={styles.composerOuter}>
          <View style={styles.composer}>
            <TextInput
              placeholder="Ask Nemo about your money…"
              placeholderTextColor={COLORS.inkLight}
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={() => handleSend()}
              style={styles.input}
              returnKeyType="send"
            />
            <Pressable
              disabled={!draft.trim() || isNemoTyping}
              onPress={() => handleSend()}
              style={[styles.sendBtn, (!draft.trim() || isNemoTyping) && { opacity: 0.4 }]}
            >
              <Ionicons name="arrow-up" size={20} color={COLORS.white} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Conversation History Modal */}
      <SheetModal
        visible={historyOpen}
        title="Conversation History"
        subtitle={`${workspace.conversations.length} saved chat${workspace.conversations.length === 1 ? '' : 's'}`}
        onClose={() => setHistoryOpen(false)}
      >
        <PillButton
          label="Start New Conversation"
          icon="add-circle-outline"
          onPress={() => {
            startNewConversation();
            setHistoryOpen(false);
          }}
          style={{ marginBottom: 14 }}
        />
        <View style={{ gap: 9 }}>
          {workspace.conversations.map((thread) => {
            const isActive = thread.id === activeConversation?.id;
            return (
              <Card
                key={thread.id}
                style={isActive ? [styles.threadCard, { borderColor: COLORS.teal, backgroundColor: COLORS.tealSoft }] : styles.threadCard}
                onPress={() => {
                  selectConversation(thread.id);
                  setHistoryOpen(false);
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Ionicons name="chatbubble-ellipses-outline" size={20} color={isActive ? COLORS.tealDeep : COLORS.inkMuted} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.threadTitle} numberOfLines={1}>{thread.title}</Text>
                    <Text style={styles.threadSub}>
                      {thread.messages.length} messages · {formatRelativeTime(thread.updatedAt)}
                    </Text>
                  </View>
                  <Pressable onPress={() => deleteConversation(thread.id)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={18} color={COLORS.coralDark} />
                  </Pressable>
                </View>
              </Card>
            );
          })}
        </View>
      </SheetModal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerName: { fontFamily: FONTS.extraBold, fontSize: 18, color: COLORS.ink },
  headerStatus: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.inkMuted, marginTop: 1 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 99,
    backgroundColor: COLORS.cardMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messagesWrap: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 24, gap: 10 },
  msgGroup: { gap: 8 },
  bubble: {
    maxWidth: '86%',
    borderRadius: RADIUS.lg,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  nemoBubble: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderTopLeftRadius: 6,
  },
  userBubble: {
    backgroundColor: COLORS.teal,
    borderTopRightRadius: 6,
  },
  msgText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14.2,
    lineHeight: 20,
    color: COLORS.ink,
  },
  msgFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 7,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardMuted,
  },
  msgTime: { fontFamily: FONTS.medium, fontSize: 10.5, color: COLORS.inkLight },
  speakBtn: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  speakText: { fontFamily: FONTS.bold, fontSize: 11, color: COLORS.tealDark },
  actionCard: { maxWidth: '86%', width: 280, padding: 13, backgroundColor: COLORS.tealSoft, borderColor: COLORS.tealSoftBorder },
  actionTitle: { fontFamily: FONTS.extraBold, fontSize: 13.5, color: COLORS.tealDeep },
  actionSub: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.inkSoft, marginTop: 1 },
  actionMetric: { fontFamily: FONTS.extraBold, fontSize: 16, color: COLORS.tealDeep, marginLeft: 8 },
  actionCtaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  actionCta: { fontFamily: FONTS.extraBold, fontSize: 12.5, color: COLORS.tealDark },
  quickTitle: { fontFamily: FONTS.bold, fontSize: 12.5, color: COLORS.inkMuted, marginBottom: 8 },
  promptWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  promptChip: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.tealSoftBorder,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  promptText: { fontFamily: FONTS.bold, fontSize: 12, color: COLORS.tealDeep },
  typingDot: { width: 8, height: 8, borderRadius: 99, backgroundColor: COLORS.teal },
  composerOuter: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 92, // clears floating BottomNav cleanly
    backgroundColor: COLORS.bg,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.pill,
    borderWidth: 1.2,
    borderColor: COLORS.borderStrong,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 5,
    gap: 8,
  },
  input: { flex: 1, fontFamily: FONTS.semiBold, fontSize: 14.5, color: COLORS.ink, paddingVertical: 6 },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 99,
    backgroundColor: COLORS.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  threadCard: { padding: 13 },
  threadTitle: { fontFamily: FONTS.extraBold, fontSize: 14, color: COLORS.ink },
  threadSub: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.inkMuted, marginTop: 1 },
});
