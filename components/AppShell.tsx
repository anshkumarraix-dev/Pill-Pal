'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ShieldAlert, WifiOff } from 'lucide-react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import i18n, {
  LANGUAGE_STORAGE_KEY,
  applyDocumentLanguage,
  detectBrowserLanguage,
  getLanguageMeta,
  normalizeLanguage,
} from '@/i18n/config';
import { cancelAllSpeech } from '@/hooks/useSpeech';
import { fetchHealthStatus, postInteractionsCheck } from '@/lib/apiClient';
import {
  clearSavedMedicines,
  createSavedMedicineId,
  loadSavedMedicines,
  persistSavedMedicines,
  requestPersistentStorage,
} from '@/lib/storage';
import {
  DEFAULT_DISCLAIMER_STATE,
  OPEN_DISCLAIMER_EVENT,
  loadDisclaimerState,
  persistDisclaimerAck,
  type DisclaimerAckState,
} from '@/lib/consent';
import type {
  AppTab,
  InteractionCheckResult,
  MedicineEntry,
  SavedMedicine,
  ScheduleSlot,
  SupportedLanguage,
} from '@/types/medicine';
import AboutView from './AboutView';
import AskPillPalView, { type AskChatTurn } from './AskPillPalView';
import BottomTabBar from './BottomTabBar';
import DisclaimerModal from './DisclaimerModal';
import HomeView from './HomeView';
import WelcomeTour from './visuals/WelcomeTour';
import MyMedicinesView from './MyMedicinesView';
import type { SaveMedicineInput } from './SaveMedicineForm';
import ScheduleView from './ScheduleView';
import {
  TEXT_SIZE_STORAGE_KEY,
  applyTextSize,
  loadStoredTextSize,
  type TextSizePx,
} from './TextSizeControl';
import TopBar from './TopBar';

interface AppShellProps {
  medicines: MedicineEntry[];
}

function PillPalWorkspace({ medicines }: AppShellProps) {
  const { t, i18n: i18nInstance } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<AppTab>('scan');
  const language = normalizeLanguage(i18nInstance.language);

  const [textSize, setTextSize] = useState<TextSizePx>(18);
  const [isOffline, setIsOffline] = useState(false);

  const [savedMedicines, setSavedMedicines] = useState<SavedMedicine[]>([]);
  const [storageBlocked, setStorageBlocked] = useState(false);
  const [recoveredFromCorruption, setRecoveredFromCorruption] = useState(false);

  const [interactions, setInteractions] = useState<InteractionCheckResult[]>(
    []
  );
  const [isCheckingInteractions, setIsCheckingInteractions] = useState(false);
  const [interactionCheckFailed, setInteractionCheckFailed] = useState(false);

  // Ask PillPal (ephemeral React state only; gated by /api/health chatEnabled)
  const [chatEnabled, setChatEnabled] = useState(false);
  const [askTurns, setAskTurns] = useState<AskChatTurn[]>([]);
  const [askContextMedicine, setAskContextMedicine] =
    useState<MedicineEntry | null>(null);
  const [requestedLeafletMedicine, setRequestedLeafletMedicine] =
    useState<MedicineEntry | null>(null);

  // Medical disclaimer acknowledgement state
  const [consentReady, setConsentReady] = useState(false);
  const [disclaimerState, setDisclaimerState] = useState<DisclaimerAckState>(
    DEFAULT_DISCLAIMER_STATE
  );
  const [disclaimerModalOpen, setDisclaimerModalOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(
    null
  );

  // Service worker registration (production only) + ?nosw=1 kill switch
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('nosw') === '1') {
        void navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .then(() =>
            'caches' in window
              ? caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
              : undefined
          )
          .catch(() => {});
        return;
      }

      if (process.env.NODE_ENV !== 'production') {
        return;
      }

      void navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          if (reg.waiting) {
            setWaitingWorker(reg.waiting);
          }
          reg.addEventListener('updatefound', () => {
            const next = reg.installing;
            if (!next) return;
            next.addEventListener('statechange', () => {
              if (
                next.state === 'installed' &&
                navigator.serviceWorker.controller
              ) {
                setWaitingWorker(next);
              }
            });
          });
        })
        .catch(() => {});
    } catch {
      // Ignore SW registration errors in restricted contexts.
    }
  }, []);

  // Detect browser language, restore text size, track offline state, load saved medicines
  useEffect(() => {
    const detected = detectBrowserLanguage();
    applyDocumentLanguage(detected);
    if (detected !== normalizeLanguage(i18n.language)) {
      void i18n.changeLanguage(detected);
    }

    const storedSize = loadStoredTextSize();
    applyTextSize(storedSize);

    const loaded = loadSavedMedicines();
    const loadedDisclaimer = loadDisclaimerState();
    const timer = window.setTimeout(() => {
      setTextSize(storedSize);
      setIsOffline(typeof navigator !== 'undefined' && !navigator.onLine);
      setSavedMedicines(loaded.medicines);
      setStorageBlocked(loaded.storageBlocked);
      setRecoveredFromCorruption(loaded.recoveredFromCorruption);
      setDisclaimerState(loadedDisclaimer);
      setDisclaimerModalOpen(!loadedDisclaimer.acknowledged);
      setConsentReady(true);
      try {
        const seenTour = window.localStorage.getItem('pillpal_welcome_tour_v1');
        if (!seenTour && loadedDisclaimer.acknowledged) {
          setTourOpen(true);
        }
      } catch {
        if (loadedDisclaimer.acknowledged) {
          setTourOpen(true);
        }
      }
    }, 0);

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    const handleOpenDisclaimer = () => {
      setDisclaimerModalOpen(true);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener(OPEN_DISCLAIMER_EVENT, handleOpenDisclaimer);

    const healthController = new AbortController();
    void fetchHealthStatus(healthController.signal)
      .then((health) => {
        setChatEnabled(Boolean(health.chatEnabled));
      })
      .catch(() => {
        setChatEnabled(false);
      });

    return () => {
      window.clearTimeout(timer);
      healthController.abort();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener(OPEN_DISCLAIMER_EVENT, handleOpenDisclaimer);
    };
  }, []);

  useEffect(() => {
    applyDocumentLanguage(language);
  }, [language]);

  function handleChangeTextSize(next: TextSizePx) {
    setTextSize(next);
    applyTextSize(next);
    try {
      window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage write errors in restricted contexts.
    }
  }

  function handleAcknowledgeDisclaimer() {
    const next = persistDisclaimerAck();
    setDisclaimerState(next);
    setDisclaimerModalOpen(false);
    try {
      const seenTour = window.localStorage.getItem('pillpal_welcome_tour_v1');
      if (!seenTour) {
        setTourOpen(true);
      }
    } catch {
      setTourOpen(true);
    }
  }

  function handleCloseTour() {
    setTourOpen(false);
    try {
      window.localStorage.setItem('pillpal_welcome_tour_v1', '1');
    } catch {
      // If storage is blocked, tour stays dismissed for this session.
    }
  }

  const uniqueMedicineIdsKey = useMemo(() => {
    const unique = Array.from(
      new Set(savedMedicines.map((item) => item.medicineId))
    ).sort();
    return unique.join(',');
  }, [savedMedicines]);

  useEffect(() => {
    const ids = uniqueMedicineIdsKey ? uniqueMedicineIdsKey.split(',') : [];
    if (ids.length < 2) {
      const clearTimer = window.setTimeout(() => {
        setInteractions([]);
        setIsCheckingInteractions(false);
        setInteractionCheckFailed(false);
      }, 0);
      return () => window.clearTimeout(clearTimer);
    }

    const controller = new AbortController();
    let active = true;

    const runCheck = async () => {
      setIsCheckingInteractions(true);
      setInteractionCheckFailed(false);
      try {
        const result = await postInteractionsCheck(ids, controller.signal);
        if (!active) return;
        setInteractions(result);
        setInteractionCheckFailed(false);
      } catch (err) {
        if (!active) return;
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setInteractions([]);
        setInteractionCheckFailed(true);
      } finally {
        if (active) {
          setIsCheckingInteractions(false);
        }
      }
    };

    void runCheck();

    return () => {
      active = false;
      controller.abort();
    };
  }, [uniqueMedicineIdsKey]);

  const updateAndPersist = useCallback(
    (updater: (prev: SavedMedicine[]) => SavedMedicine[]) => {
      setSavedMedicines((prev) => {
        const next = updater(prev);
        const result = persistSavedMedicines(next);
        if (result.storageBlocked) {
          setStorageBlocked(true);
        }
        return next;
      });
    },
    []
  );

  const handleSaveMedicine = useCallback(
    (input: SaveMedicineInput) => {
      const record: SavedMedicine = {
        savedId: createSavedMedicineId(),
        medicineId: input.medicineId,
        inn: input.inn,
        brandLabel: input.brandLabel,
        strength: input.strength,
        expiryRaw: input.expiryRaw,
        expiryISO: input.expiryISO,
        slots: [...input.slots],
        takenDates: {},
        addedAt: new Date().toISOString(),
      };
      updateAndPersist((prev) => [record, ...prev]);
      requestPersistentStorage();
    },
    [updateAndPersist]
  );

  const handleImportMedicines = useCallback(
    (nextMedicines: SavedMedicine[]) => {
      updateAndPersist(() => nextMedicines);
      requestPersistentStorage();
    },
    [updateAndPersist]
  );

  const handleUpdateExpiry = useCallback(
    (savedId: string, expiryRaw: string | null, expiryISO: string | null) => {
      updateAndPersist((prev) =>
        prev.map((item) =>
          item.savedId === savedId
            ? { ...item, expiryRaw, expiryISO }
            : item
        )
      );
    },
    [updateAndPersist]
  );

  const handleRemoveMedicine = useCallback(
    (savedId: string) => {
      updateAndPersist((prev) =>
        prev.filter((item) => item.savedId !== savedId)
      );
    },
    [updateAndPersist]
  );

  const handleToggleTaken = useCallback(
    (savedId: string, dateKey: string, slot: ScheduleSlot) => {
      updateAndPersist((prev) =>
        prev.map((item) => {
          if (item.savedId !== savedId) return item;
          const existingForDate = item.takenDates[dateKey] ?? [];
          const alreadyTaken = existingForDate.includes(slot);
          const nextSlotsForDate = alreadyTaken
            ? existingForDate.filter((s) => s !== slot)
            : [...existingForDate, slot];

          const nextTakenDates = { ...item.takenDates };
          if (nextSlotsForDate.length === 0) {
            delete nextTakenDates[dateKey];
          } else {
            nextTakenDates[dateKey] = nextSlotsForDate;
          }

          return {
            ...item,
            takenDates: nextTakenDates,
          };
        })
      );
    },
    [updateAndPersist]
  );

  const handleClearAllData = useCallback(() => {
    cancelAllSpeech();
    clearSavedMedicines();
    setSavedMedicines([]);
    setInteractions([]);
    setInteractionCheckFailed(false);
    setRecoveredFromCorruption(false);
  }, []);

  function handleChangeLanguage(nextLang: SupportedLanguage) {
    cancelAllSpeech();
    void i18n.changeLanguage(nextLang);
    applyDocumentLanguage(nextLang);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage write errors in restricted contexts.
    }
  }

  function handleSelectTab(nextTab: AppTab) {
    cancelAllSpeech();
    setActiveTab(nextTab);
    if (typeof window !== 'undefined') {
      const reduced = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      window.scrollTo({
        top: 0,
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
  }

  const isRtl = getLanguageMeta(language).dir === 'rtl';

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      <a
        href="#pillpal-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-4 focus:z-[var(--z-toast)] focus:px-4 focus:py-3 focus:rounded-[var(--r-control)] focus:bg-[var(--primary)] focus:text-white focus:font-semibold"
      >
        {t('app.skipToContent')}
      </a>

      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        language={language}
        onChangeLanguage={handleChangeLanguage}
        textSize={textSize}
        onChangeTextSize={handleChangeTextSize}
        chatEnabled={chatEnabled}
      />

      {/* Slim, non-blocking persistent offline banner */}
      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[var(--caution-bg)] border-b-2 border-[var(--caution-ink)] text-[var(--caution-ink)]"
        >
          <div className="clinic-container py-2.5 flex items-center gap-2.5 text-[0.95rem] font-semibold">
            <WifiOff className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t('offline.banner')}</span>
          </div>
        </div>
      )}

      {/* Persistent calm medical disclaimer strip */}
      <div
        role="note"
        className="bg-[var(--surface-tint)] border-b border-[var(--border)] text-[var(--ink)]"
      >
        <div className="clinic-container py-2 flex flex-wrap items-center justify-between gap-2 text-[0.86rem]">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert
              className="w-4 h-4 shrink-0 text-[var(--primary)]"
              aria-hidden="true"
            />
            <span className="text-[var(--muted)] font-medium">
              {t('legal.disclaimer.barText')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDisclaimerModalOpen(true)}
            className="text-[var(--primary)] font-semibold underline underline-offset-2 hover:text-[var(--primary-hover)] cursor-pointer shrink-0 py-1"
          >
            {t('legal.disclaimer.openButton')}
          </button>
        </div>
      </div>

      <main
        id="pillpal-main-content"
        tabIndex={-1}
        className="flex-1 focus:outline-none pb-[84px] md:pb-0"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${activeTab}-${language}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.12 : 0.18 }}
          >
            {activeTab === 'scan' && (
              <HomeView
                language={language}
                isRtl={isRtl}
                isOffline={isOffline}
                onNetworkOffline={() => setIsOffline(true)}
                medicines={medicines}
                savedMedicines={savedMedicines}
                storageBlocked={storageBlocked}
                onSaveMedicine={handleSaveMedicine}
                onNavigateTab={handleSelectTab}
                onChangeLanguage={handleChangeLanguage}
                chatEnabled={chatEnabled}
                onAskAboutMedicine={(entry) => {
                  setAskContextMedicine(entry);
                  handleSelectTab('ask');
                }}
                requestedMedicine={requestedLeafletMedicine}
                onConsumeRequestedMedicine={() =>
                  setRequestedLeafletMedicine(null)
                }
              />
            )}
            {activeTab === 'medicines' && (
              <MyMedicinesView
                language={language}
                isRtl={isRtl}
                medicinesCatalog={medicines}
                savedMedicines={savedMedicines}
                interactions={interactions}
                isCheckingInteractions={isCheckingInteractions}
                interactionCheckFailed={interactionCheckFailed}
                storageBlocked={storageBlocked}
                recoveredFromCorruption={recoveredFromCorruption}
                onUpdateExpiry={handleUpdateExpiry}
                onRemoveMedicine={handleRemoveMedicine}
                onImportMedicines={handleImportMedicines}
                onNavigateTab={handleSelectTab}
              />
            )}
            {activeTab === 'schedule' && (
              <ScheduleView
                language={language}
                isRtl={isRtl}
                savedMedicines={savedMedicines}
                onToggleTaken={handleToggleTaken}
                onNavigateTab={handleSelectTab}
              />
            )}
            {activeTab === 'ask' && chatEnabled && (
              <AskPillPalView
                language={language}
                isRtl={isRtl}
                contextMedicine={askContextMedicine}
                onClearContextMedicine={() => setAskContextMedicine(null)}
                onOpenMedicine={(medicineId) => {
                  const found = medicines.find((m) => m.id === medicineId);
                  if (found) {
                    setRequestedLeafletMedicine(found);
                    handleSelectTab('scan');
                  }
                }}
                onNavigateTab={handleSelectTab}
                turns={askTurns}
                onTurnsChange={setAskTurns}
              />
            )}
            {activeTab === 'about' && (
              <AboutView
                language={language}
                isRtl={isRtl}
                savedCount={savedMedicines.length}
                chatEnabled={chatEnabled}
                onShowTour={() => setTourOpen(true)}
                onClearAllData={handleClearAllData}
                onNavigateTab={handleSelectTab}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {waitingWorker && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[76px] md:bottom-5 end-4 z-[var(--z-toast)] max-w-sm p-3.5 rounded-[var(--r-card)] bg-[var(--surface)] border-2 border-[var(--primary)] shadow-[var(--shadow-lg)] flex items-center justify-between gap-3"
        >
          <span className="text-[0.92rem] font-semibold text-[var(--ink)]">
            {t('pwa.updateReady')}
          </span>
          <button
            type="button"
            onClick={() => {
              navigator.serviceWorker.addEventListener(
                'controllerchange',
                () => {
                  window.location.reload();
                },
                { once: true }
              );
              waitingWorker.postMessage({ type: 'SKIP_WAITING' });
            }}
            className="btn-primary min-h-[48px] px-4 text-[0.9rem] shrink-0"
          >
            {t('pwa.reload')}
          </button>
        </div>
      )}

      <BottomTabBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        chatEnabled={chatEnabled}
      />

      {consentReady && (
        <>
          <DisclaimerModal
            open={disclaimerModalOpen}
            acknowledged={disclaimerState.acknowledged}
            onAcknowledge={handleAcknowledgeDisclaimer}
            onClose={() => setDisclaimerModalOpen(false)}
            onOpenSafetyPage={() => {
              if (!disclaimerState.acknowledged) {
                handleAcknowledgeDisclaimer();
              } else {
                setDisclaimerModalOpen(false);
              }
              handleSelectTab('about');
            }}
          />
          <WelcomeTour
            open={tourOpen && !disclaimerModalOpen}
            isRtl={isRtl}
            onClose={handleCloseTour}
          />
        </>
      )}
    </div>
  );
}

export default function AppShell(props: AppShellProps) {
  return (
    <I18nextProvider i18n={i18n}>
      <PillPalWorkspace {...props} />
    </I18nextProvider>
  );
}
