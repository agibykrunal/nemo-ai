import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { NemoMascot } from '../components/NemoMascot';
import { Badge, Card, PillButton, SheetModal } from '../components/UI';
import { CATEGORY_MAP, EXPENSE_CATEGORIES } from '../constants';
import { COLORS, FONTS, RADIUS } from '../theme';
import { CurrencyCode, ExpenseCategory, StatementTransactionDraft } from '../types';
import { formatMoney, formatShortDate } from '../utils/format';
import { parseStatementFile } from '../utils/statementParser';

interface Props {
  visible: boolean;
  currency: CurrencyCode;
  onClose: () => void;
  onImport: (drafts: StatementTransactionDraft[], fileName: string) => void;
}

type Step = 'pick' | 'preview' | 'processing' | 'review' | 'error';

export const StatementUploadModal: React.FC<Props> = ({ visible, currency, onClose, onImport }) => {
  const [step, setStep] = useState<Step>('pick');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState<number | undefined>(undefined);
  const [note, setNote] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState('');
  const [drafts, setDrafts] = useState<StatementTransactionDraft[]>([]);
  const [processStage, setProcessStage] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);

  const resetAndClose = () => {
    setStep('pick');
    setFileName('');
    setFileSize(undefined);
    setErrorMsg('');
    setDrafts([]);
    setEditingId(null);
    onClose();
  };

  const runExtraction = async (opts: { name: string; size?: number; mimeType?: string; rawText?: string; forceSample?: boolean }) => {
    setFileName(opts.name);
    setFileSize(opts.size);
    setStep('processing');
    setProcessStage(1);
    await new Promise((r) => setTimeout(r, 450));
    setProcessStage(2);
    await new Promise((r) => setTimeout(r, 500));
    setProcessStage(3);
    await new Promise((r) => setTimeout(r, 400));

    const res = await parseStatementFile(opts);
    if (!res.success) {
      setErrorMsg(res.errorMessage || 'Could not process this document.');
      setStep('error');
      return;
    }
    setDrafts(res.drafts);
    setNote(res.note);
    setStep('review');
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/csv', 'text/plain'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setFileName(asset.name);
      setFileSize(asset.size);
      setStep('preview');
    } catch {
      setErrorMsg('Could not open the file picker. You can try the sample statement instead.');
      setStep('error');
    }
  };

  const selectedDrafts = drafts.filter((d) => d.selected);
  const sumIncome = selectedDrafts.filter((d) => d.type === 'income').reduce((s, d) => s + d.amount, 0);
  const sumExpense = selectedDrafts.filter((d) => d.type === 'expense').reduce((s, d) => s + d.amount, 0);

  return (
    <SheetModal
      visible={visible}
      title="Bank Statement Upload"
      subtitle="Extract & categorize transactions automatically"
      onClose={resetAndClose}
    >
      {step === 'pick' && (
        <View style={{ gap: 14 }}>
          <View style={styles.dropZone}>
            <NemoMascot mood="curious" size={84} showShadow={false} showSparkles={false} />
            <Text style={styles.dropTitle}>Upload your latest statement</Text>
            <Text style={styles.dropSub}>Supports PDF, CSV, or TXT (up to 25 MB). Everything is reviewed before importing.</Text>
            <PillButton label="Choose PDF or CSV" icon="document-attach-outline" onPress={handlePickDocument} style={{ marginTop: 10, width: '100%' }} />
          </View>

          <Card style={styles.sampleCard} onPress={() => runExtraction({ name: 'Sample_Chase_Statement.pdf', size: 412000, forceSample: true })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={styles.sampleIcon}>
                <Ionicons name="sparkles" size={20} color={COLORS.tealDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sampleTitle}>Try a sample bank statement</Text>
                <Text style={styles.sampleSub}>Preview 10 extracted rows with auto-categorization</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.inkMuted} />
            </View>
          </Card>

          <Card style={{ backgroundColor: COLORS.coralSoft, borderColor: '#FFD6DF' }} onPress={() => runExtraction({ name: 'Encrypted_Statement_Locked.pdf', size: 220000 })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name="lock-closed-outline" size={18} color={COLORS.coralDark} />
              <Text style={{ fontFamily: FONTS.semiBold, fontSize: 12.5, color: COLORS.coralDark, flex: 1 }}>
                Test error handling (locked PDF preview)
              </Text>
            </View>
          </Card>

          <View style={styles.privacyRow}>
            <Ionicons name="shield-checkmark-outline" size={15} color={COLORS.tealDark} />
            <Text style={styles.privacyText}>No bank login credentials required. You stay in full control.</Text>
          </View>
        </View>
      )}

      {step === 'preview' && (
        <View style={{ gap: 14 }}>
          <Card style={{ backgroundColor: COLORS.surface }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={styles.pdfThumb}>
                <Ionicons name="document-text" size={28} color={COLORS.tealDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Badge label="READY TO SCAN" bg={COLORS.tealSoft} color={COLORS.tealDeep} />
                <Text style={styles.previewName} numberOfLines={2}>{fileName}</Text>
                {fileSize !== undefined && (
                  <Text style={styles.sampleSub}>{Math.max(1, Math.round(fileSize / 1024))} KB · Document preview ready</Text>
                )}
              </View>
            </View>
          </Card>
          <PillButton
            label="Extract Transactions"
            icon="scan-outline"
            onPress={() => runExtraction({ name: fileName, size: fileSize })}
          />
          <PillButton label="Pick a different file" variant="outline" onPress={handlePickDocument} compact />
        </View>
      )}

      {step === 'processing' && (
        <View style={styles.centerBox}>
          <NemoMascot mood="thinking" size={108} />
          <Text style={styles.procTitle}>Nemo is reading your statement…</Text>
          <View style={{ gap: 8, width: '100%', marginTop: 12 }}>
            {[
              { id: 1, label: 'Validating document preview' },
              { id: 2, label: 'Extracting dates, merchants & amounts' },
              { id: 3, label: 'Categorizing income & expenses' },
            ].map((s) => (
              <View key={s.id} style={styles.stageRow}>
                {processStage > s.id ? (
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.emerald} />
                ) : processStage === s.id ? (
                  <ActivityIndicator size="small" color={COLORS.teal} />
                ) : (
                  <Ionicons name="ellipse-outline" size={18} color={COLORS.borderStrong} />
                )}
                <Text style={[styles.stageText, processStage >= s.id && { color: COLORS.ink, fontFamily: FONTS.bold }]}>
                  {s.label}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {step === 'error' && (
        <View style={styles.centerBox}>
          <NemoMascot mood="worried" size={96} />
          <Text style={styles.procTitle}>Couldn’t read that file</Text>
          <Text style={[styles.dropSub, { marginTop: 4 }]}>{errorMsg}</Text>
          <View style={{ width: '100%', gap: 10, marginTop: 14 }}>
            <PillButton label="Try another file" icon="refresh-outline" onPress={() => setStep('pick')} />
            <PillButton
              label="Use sample statement instead"
              variant="secondary"
              onPress={() => runExtraction({ name: 'Sample_Chase_Statement.pdf', size: 412000, forceSample: true })}
            />
          </View>
        </View>
      )}

      {step === 'review' && (
        <View style={{ gap: 12 }}>
          <View style={styles.summaryStrip}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sumLbl}>Income</Text>
              <Text style={[styles.sumVal, { color: COLORS.emerald }]}>{formatMoney(sumIncome, currency)}</Text>
            </View>
            <View style={styles.sumDiv} />
            <View style={{ flex: 1 }}>
              <Text style={styles.sumLbl}>Expenses</Text>
              <Text style={[styles.sumVal, { color: COLORS.coralDark }]}>{formatMoney(sumExpense, currency)}</Text>
            </View>
            <View style={styles.sumDiv} />
            <View style={{ flex: 1 }}>
              <Text style={styles.sumLbl}>Selected</Text>
              <Text style={styles.sumVal}>{selectedDrafts.length}/{drafts.length}</Text>
            </View>
          </View>

          {note && (
            <View style={styles.noteBox}>
              <Ionicons name="information-circle-outline" size={16} color={COLORS.tealDeep} />
              <Text style={styles.noteText}>{note}</Text>
            </View>
          )}

          <View style={{ gap: 8 }}>
            {drafts.map((row) => {
              const isExp = row.type === 'expense';
              const meta = isExp ? CATEGORY_MAP[row.category as ExpenseCategory] || CATEGORY_MAP.other : null;
              const isEditing = editingId === row.id;

              return (
                <View key={row.id} style={[styles.txRow, !row.selected && { opacity: 0.45 }]}>
                  <Pressable
                    onPress={() => setDrafts((prev) => prev.map((d) => (d.id === row.id ? { ...d, selected: !d.selected } : d)))}
                    hitSlop={6}
                  >
                    <Ionicons
                      name={row.selected ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={row.selected ? COLORS.teal : COLORS.inkLight}
                    />
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <TextInput
                      value={row.description}
                      onChangeText={(t) =>
                        setDrafts((prev) => prev.map((d) => (d.id === row.id ? { ...d, description: t } : d)))
                      }
                      style={styles.txDescInput}
                    />
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <Text style={styles.txDate}>{formatShortDate(row.date)}</Text>
                      <Pressable onPress={() => setEditingId(isEditing ? null : row.id)}>
                        <Badge
                          label={isExp ? meta?.label || 'Other' : String(row.category)}
                          bg={isExp ? meta?.softBg : COLORS.emeraldSoft}
                          color={isExp ? meta?.color : COLORS.emerald}
                        />
                      </Pressable>
                    </View>
                    {isEditing && isExp && (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }} contentContainerStyle={{ gap: 6 }}>
                        {EXPENSE_CATEGORIES.map((c) => (
                          <Pressable
                            key={c.id}
                            onPress={() => {
                              setDrafts((prev) => prev.map((d) => (d.id === row.id ? { ...d, category: c.id } : d)));
                              setEditingId(null);
                            }}
                            style={[styles.miniChip, row.category === c.id && { backgroundColor: COLORS.tealSoft, borderColor: COLORS.teal }]}
                          >
                            <Text style={styles.miniChipText}>{c.label}</Text>
                          </Pressable>
                        ))}
                      </ScrollView>
                    )}
                  </View>
                  <Text style={[styles.txAmt, { color: isExp ? COLORS.ink : COLORS.emerald }]}>
                    {isExp ? '-' : '+'}
                    {formatMoney(row.amount, currency)}
                  </Text>
                </View>
              );
            })}
          </View>

          <PillButton
            label={`Import ${selectedDrafts.length} transaction${selectedDrafts.length === 1 ? '' : 's'}`}
            icon="checkmark-circle-outline"
            disabled={selectedDrafts.length === 0}
            onPress={() => {
              onImport(drafts, fileName);
              resetAndClose();
            }}
            style={{ marginTop: 6 }}
          />
        </View>
      )}
    </SheetModal>
  );
};

const styles = StyleSheet.create({
  dropZone: {
    alignItems: 'center',
    backgroundColor: COLORS.tealSoft,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.teal,
    borderRadius: RADIUS.lg,
    padding: 20,
  },
  dropTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 17,
    color: COLORS.ink,
    marginTop: 6,
  },
  dropSub: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.inkSoft,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 19,
  },
  sampleCard: {
    backgroundColor: COLORS.white,
    padding: 14,
  },
  sampleIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    color: COLORS.ink,
  },
  sampleSub: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.inkMuted,
    marginTop: 1,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  privacyText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  pdfThumb: {
    width: 56,
    height: 68,
    borderRadius: 12,
    backgroundColor: COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewName: {
    fontFamily: FONTS.extraBold,
    fontSize: 15,
    color: COLORS.ink,
    marginTop: 6,
  },
  centerBox: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  procTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 18,
    color: COLORS.ink,
    marginTop: 8,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stageText: {
    fontFamily: FONTS.medium,
    fontSize: 13.5,
    color: COLORS.inkMuted,
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  sumDiv: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.border,
    marginHorizontal: 8,
  },
  sumLbl: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  sumVal: {
    fontFamily: FONTS.extraBold,
    fontSize: 15.5,
    color: COLORS.ink,
    marginTop: 1,
  },
  noteBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.tealSoft,
    padding: 10,
    borderRadius: RADIUS.sm,
    alignItems: 'flex-start',
  },
  noteText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.tealDeep,
    lineHeight: 17,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 11,
  },
  txDescInput: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    color: COLORS.ink,
    paddingVertical: 0,
  },
  txDate: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    color: COLORS.inkMuted,
  },
  txAmt: {
    fontFamily: FONTS.extraBold,
    fontSize: 14,
  },
  miniChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  miniChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.inkSoft,
  },
});
