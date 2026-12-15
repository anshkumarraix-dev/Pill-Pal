'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  ClipboardList,
  ExternalLink,
  HeartPulse,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSpeech } from '@/hooks/useSpeech';
import { ClientApiError, postChatMessage } from '@/lib/apiClient';
import { CHAT_MESSAGE_MAX_LENGTH } from '@/server/config';
import type {
  AppTab,
  ChatApiResponse,
  ChatBlock,
  ChatSuggestionId,
  MedicineEntry,
  SupportedLanguage,
} from '@/types/medicine';
import ConfirmDialog from './ConfirmDialog';
import SafetyNotice from './SafetyNotice';
import { SectionVoiceButton } from './VoiceButton';

export interface AskChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  response?: ChatApiResponse;
  errorCode?: string;
  retryText?: string;
}

interface AskPillPalViewProps {
  language: SupportedLanguage;
  isRtl: boolean;
  contextMedicine: MedicineEntry | null;
  onClearContextMedicine: () => void;
  onOpenMedicine: (medicineId: string) => void;
  onNavigateTab: (tab: AppTab) => void;
  turns: AskChatTurn[];
  onTurnsChange: (updater: (prev: AskChatTurn[]) => AskChatTurn[]) => void;
}

const TOPIC_ICON_MAP = {
  purpose: BookOpen,
  howToTake: ClipboardList,
  avoid: ShieldAlert,
  sideEffects: AlertTriangle,
  seeDoctorIf: Stethoscope,
  interaction: HeartPulse,
} as const;

export default function AskPillPalView({
  language,
  isRtl,
  contextMedicine,
  onClearContextMedicine,
  onOpenMedicine,
  onNavigateTab,
  turns,
  onTurnsChange,
}: AskPillPalViewProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const speech = useSpeech(language);
  const inputId = useId();
  const counterId = useId();

  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'end',
    });
  }, [turns.length, isSending, prefersReducedMotion]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function sendQuestion(rawText: string, overrideContextId?: string) {
    const clean = rawText.trim().slice(0, CHAT_MESSAGE_MAX_LENGTH);
    if (!clean || isSending) return;

    const userTurnId = `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const userTurn: AskChatTurn = {
      id: userTurnId,
      role: 'user',
      text: clean,
    };

    onTurnsChange((prev) => [...prev, userTurn]);
    setDraft('');
    setIsSending(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await postChatMessage(
        {
          message: clean,
          language,
          contextMedicineId: overrideContextId ?? contextMedicine?.id,
        },
        controller.signal
      );

      onTurnsChange((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: 'assistant',
          response,
        },
      ]);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const code =
        err instanceof ClientApiError ? err.code : 'UPSTREAM_ERROR';
      onTurnsChange((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: 'assistant',
          errorCode: code,
          retryText: clean,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  function handleSuggestionClick(
    suggestionId: ChatSuggestionId,
    lastMedicineId?: string | null
  ) {
    if (suggestionId === 'manual_search') {
      onNavigateTab('scan');
      return;
    }
    const query = t(`ask.chips.${suggestionId}.query`);
    void sendQuestion(query, lastMedicineId ?? undefined);
  }

  function renderBlock(block: ChatBlock, turnId: string, index: number) {
    const displayText = block.i18nKey ? t(block.i18nKey) : block.text;

    if (block.severity === 'danger' || block.severity === 'red') {
      return (
        <SafetyNotice
          key={`${turnId}-b-${index}`}
          variant="danger"
          role="alert"
          title={block.medicineName}
        >
          <p className="font-semibold leading-relaxed">{displayText}</p>
        </SafetyNotice>
      );
    }

    if (block.severity === 'caution' || block.severity === 'yellow') {
      return (
        <SafetyNotice
          key={`${turnId}-b-${index}`}
          variant="caution"
          role="status"
          title={block.medicineName}
        >
          <p className="leading-relaxed">{displayText}</p>
        </SafetyNotice>
      );
    }

    if (block.severity === 'info') {
      return (
        <SafetyNotice key={`${turnId}-b-${index}`} variant="info" role="note">
          <p className="leading-relaxed">{displayText}</p>
        </SafetyNotice>
      );
    }

    const TopicIcon =
      TOPIC_ICON_MAP[block.topic as keyof typeof TOPIC_ICON_MAP] ?? BookOpen;
    const topicLabel = t(`ask.topics.${block.topic}`, {
      defaultValue: block.topic,
    });

    return (
      <article
        key={`${turnId}-b-${index}`}
        className="bg-[var(--surface)] border border-[var(--border)] border-s-4 border-s-[var(--primary)] rounded-[var(--r-card)] p-4 shadow-[var(--shadow-sm)] space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {block.medicineName && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[var(--surface-tint)] text-[var(--info-ink)] text-[0.82rem] font-bold">
                {block.medicineName}
              </span>
            )}
            <h3 className="inline-flex items-center gap-1.5 text-[0.98rem] font-bold text-[var(--ink)]">
              <TopicIcon
                className="w-4 h-4 shrink-0 text-[var(--primary)]"
                aria-hidden="true"
              />
              <span>{topicLabel}</span>
            </h3>
          </div>

          <SectionVoiceButton
            speech={speech}
            sectionId={`${turnId}-b-${index}`}
            sectionLabel={`${block.medicineName ?? ''} ${topicLabel}`.trim()}
            text={displayText}
          />
        </div>

        <p className="clinic-body leading-relaxed whitespace-pre-line">
          {displayText}
        </p>

        {!block.translationReviewed && block.englishText && (
          <div className="p-3 rounded-[var(--r-inner)] bg-[var(--caution-bg)] border border-[var(--caution-ink)]/30 text-[var(--caution-ink)] text-[0.88rem] space-y-1">
            <p className="font-bold">{t('ask.englishReferenceLabel')}</p>
            <p className="leading-relaxed" dir="ltr">
              {block.englishText}
            </p>
          </div>
        )}

        <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-[0.82rem] text-[var(--muted)]">
          <span>{t('ask.sourceLine')}</span>
          {block.medicineId && (
            <button
              type="button"
              onClick={() => onOpenMedicine(block.medicineId!)}
              className="btn-link text-[0.86rem] inline-flex items-center gap-1"
            >
              <span>{t('ask.openFullLeaflet')}</span>
              {isRtl ? (
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </article>
    );
  }

  const starterChips: ChatSuggestionId[] = [
    'example_paracetamol',
    'example_ibuprofen_avoid',
    'example_interaction',
  ];

  return (
    <div className="clinic-container pt-6 md:pt-10 pb-8 max-w-4xl">
      {/* Header */}
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="clinic-label text-[var(--primary)] mb-1">
            {t('ask.label')}
          </p>
          <h1 className="clinic-h1-inner break-words">{t('ask.title')}</h1>
        </div>

        {turns.length > 0 && (
          <button
            type="button"
            onClick={() => setClearOpen(true)}
            className="btn-secondary min-h-[48px] px-4 text-[0.9rem]"
          >
            <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('ask.clearChat')}</span>
          </button>
        )}
      </header>

      {/* Persistent safety & privacy banner */}
      <div className="mb-4">
        <SafetyNotice variant="info" role="note">
          <p className="font-medium leading-relaxed">{t('ask.banner')}</p>
        </SafetyNotice>
      </div>

      {/* Active context medicine chip */}
      {contextMedicine && (
        <div className="mb-4 flex flex-wrap items-center gap-2 p-3 rounded-[var(--r-inner)] bg-[var(--surface)] border border-[var(--border)]">
          <Sparkles
            className="w-4 h-4 shrink-0 text-[var(--primary)]"
            aria-hidden="true"
          />
          <span className="text-[0.9rem] font-semibold text-[var(--ink)]">
            {t('ask.contextMedicine', { name: contextMedicine.inn })}
          </span>
          <button
            type="button"
            onClick={onClearContextMedicine}
            aria-label={t('ask.clearContext')}
            className="ms-auto min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[var(--r-control)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-tint)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Starter quick-reply chips when thread is empty */}
      {turns.length === 0 && (
        <section
          aria-label={t('ask.examplesHeading')}
          className="mb-5 p-4 rounded-[var(--r-card)] bg-[var(--surface)] border border-[var(--border)] space-y-3"
        >
          <div className="flex items-center gap-2 text-[var(--ink)] font-bold">
            <MessageSquare
              className="w-4 h-4 shrink-0 text-[var(--primary)]"
              aria-hidden="true"
            />
            <span>{t('ask.examplesHeading')}</span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {starterChips.map((chipId) => (
              <button
                key={chipId}
                type="button"
                disabled={isSending}
                onClick={() => handleSuggestionClick(chipId)}
                className="min-h-[48px] px-4 rounded-[var(--r-control)] border border-[var(--border-strong)] bg-[var(--surface-tint)]/60 hover:bg-[var(--surface-tint)] text-[var(--ink)] text-[0.9rem] font-semibold text-start cursor-pointer transition-colors disabled:opacity-50"
              >
                {t(`ask.chips.${chipId}.label`)}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Message log */}
      <div
        role="log"
        aria-live="polite"
        aria-label={t('ask.threadLabel')}
        className="space-y-4 mb-6 min-h-[140px]"
      >
        <AnimatePresence initial={false}>
          {turns.map((turn) => (
            <motion.div
              key={turn.id}
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.08 : 0.2 }}
              className={
                turn.role === 'user'
                  ? 'flex justify-end'
                  : 'space-y-3'
              }
            >
              {turn.role === 'user' ? (
                <div className="max-w-[85%] sm:max-w-[75%] px-4 py-3 rounded-[var(--r-card)] bg-[var(--primary)] text-white text-[0.98rem] font-medium leading-relaxed shadow-[var(--shadow-sm)]">
                  {turn.text}
                </div>
              ) : turn.errorCode ? (
                <SafetyNotice variant="caution" role="alert">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span>
                      {t(`errors.${turn.errorCode}`, {
                        defaultValue: t('ask.errorGeneric'),
                      })}
                    </span>
                    {turn.retryText && (
                      <button
                        type="button"
                        onClick={() => void sendQuestion(turn.retryText!)}
                        className="btn-secondary min-h-[48px] px-3.5 text-[0.88rem]"
                      >
                        <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t('ask.retry')}</span>
                      </button>
                    )}
                  </div>
                </SafetyNotice>
              ) : turn.response ? (
                <div className="space-y-3">
                  {turn.response.blocks.map((block, idx) =>
                    renderBlock(block, turn.id, idx)
                  )}

                  {turn.response.notices.length > 0 && (
                    <ul className="space-y-1 text-[0.84rem] text-[var(--muted)] ps-1">
                      {turn.response.notices.map((noticeKey) => (
                        <li key={noticeKey}>• {t(noticeKey)}</li>
                      ))}
                    </ul>
                  )}

                  {turn.response.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {turn.response.suggestions.map((chipId) => {
                        const firstMedId =
                          turn.response?.blocks.find((b) => b.medicineId)
                            ?.medicineId ?? null;
                        return (
                          <button
                            key={chipId}
                            type="button"
                            disabled={isSending}
                            onClick={() =>
                              handleSuggestionClick(chipId, firstMedId)
                            }
                            className="min-h-[48px] px-4 rounded-[var(--r-control)] border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-tint)] text-[var(--primary)] text-[0.88rem] font-semibold cursor-pointer transition-colors disabled:opacity-50"
                          >
                            {t(`ask.chips.${chipId}.label`)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : null}
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Loading skeleton bubble (no spinner) */}
        {isSending && (
          <div
            role="status"
            aria-live="polite"
            className="bg-[var(--surface)] border border-[var(--border)] border-s-4 border-s-[var(--primary)] rounded-[var(--r-card)] p-4 space-y-2.5"
          >
            <p className="text-[0.9rem] font-semibold text-[var(--primary)]">
              {t('ask.thinking')}
            </p>
            <div className="h-3.5 w-3/4 rounded bg-[var(--surface-tint)] animate-pulse" />
            <div className="h-3.5 w-1/2 rounded bg-[var(--surface-tint)] animate-pulse" />
          </div>
        )}

        <div ref={logEndRef} />
      </div>

      {/* Input form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuestion(draft);
        }}
        className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-card)] p-3 sm:p-4 shadow-[var(--shadow-sm)] space-y-2"
      >
        <label
          htmlFor={inputId}
          className="block text-[0.9rem] font-semibold text-[var(--ink)]"
        >
          {t('ask.inputLabel')}
        </label>

        <div className="flex items-end gap-2.5">
          <textarea
            id={inputId}
            value={draft}
            onChange={(e) =>
              setDraft(e.target.value.slice(0, CHAT_MESSAGE_MAX_LENGTH))
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendQuestion(draft);
              }
            }}
            rows={2}
            maxLength={CHAT_MESSAGE_MAX_LENGTH}
            disabled={isSending}
            aria-describedby={counterId}
            placeholder={t('ask.inputPlaceholder')}
            className="flex-1 min-h-[52px] px-3.5 py-2.5 rounded-[var(--r-control)] border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-[1rem] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--primary)] disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={isSending || draft.trim().length === 0}
            aria-label={t('ask.send')}
            className="btn-primary min-h-[52px] min-w-[52px] px-4 shrink-0 disabled:opacity-50"
          >
            <Send className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t('ask.send')}</span>
          </button>
        </div>

        <div className="flex items-center justify-between text-[0.8rem] text-[var(--muted)]">
          <span>{t('ask.ephemeralNote')}</span>
          <span id={counterId} className="clinic-mono">
            {draft.length}/{CHAT_MESSAGE_MAX_LENGTH}
          </span>
        </div>
      </form>

      <ConfirmDialog
        open={clearOpen}
        title={t('ask.clearConfirmTitle')}
        description={t('ask.clearConfirmBody')}
        confirmLabel={t('ask.clearConfirmAction')}
        cancelLabel={t('ask.clearCancelAction')}
        onConfirm={() => {
          speech.stop();
          onTurnsChange(() => []);
          setClearOpen(false);
        }}
        onClose={() => setClearOpen(false)}
      />
    </div>
  );
}
