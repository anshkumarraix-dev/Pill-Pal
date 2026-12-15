'use client';

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Download,
  OctagonAlert,
  Pencil,
  Printer,
  Trash2,
  Upload,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  MAX_BACKUP_FILE_BYTES,
  createBackupPayload,
  getLocalDateKey,
  mergeBackupMedicines,
  validateBackupJson,
  type BackupErrorCode,
} from '@/lib/storage';
import { parseExpiryDate } from '@/services/expiry';
import type {
  AppTab,
  InteractionCheckResult,
  MedicineEntry,
  SavedMedicine,
  ScheduleSlot,
  SupportedLanguage,
} from '@/types/medicine';
import AnimatedPageIllustration from './AnimatedPageIllustration';
import AppFooter from './AppFooter';
import ConfirmDialog from './ConfirmDialog';
import { PillOrganiserIllustration } from './EmptyIllustrations';
import InteractionAlert from './InteractionAlert';
import SafetyNotice from './SafetyNotice';
import { DosageFormIcon } from './visuals/DosageFormIcon';
import MedicineShelf from './visuals/MedicineShelf';
import { TravellerAtPharmacy } from './visuals/PeopleIllustrations';

interface MyMedicinesViewProps {
  language: SupportedLanguage;
  isRtl: boolean;
  medicinesCatalog: MedicineEntry[];
  savedMedicines: SavedMedicine[];
  interactions: InteractionCheckResult[];
  isCheckingInteractions: boolean;
  interactionCheckFailed: boolean;
  storageBlocked: boolean;
  recoveredFromCorruption: boolean;
  onUpdateExpiry: (
    savedId: string,
    expiryRaw: string | null,
    expiryISO: string | null
  ) => void;
  onRemoveMedicine: (savedId: string) => void;
  onImportMedicines: (nextMedicines: SavedMedicine[]) => void;
  onNavigateTab: (tab: AppTab) => void;
}

type SortField = 'inn' | 'expiryISO';
type SortDirection = 'asc' | 'desc';

const SLOT_LABEL_KEYS: Record<ScheduleSlot, string> = {
  morning: 'schedule.morning',
  afternoon: 'schedule.afternoon',
  night: 'schedule.night',
};

export default function MyMedicinesView({
  language,
  isRtl,
  medicinesCatalog,
  savedMedicines,
  interactions,
  isCheckingInteractions,
  interactionCheckFailed,
  storageBlocked,
  recoveredFromCorruption,
  onUpdateExpiry,
  onRemoveMedicine,
  onImportMedicines,
  onNavigateTab,
}: MyMedicinesViewProps) {
  const { t } = useTranslation();
  const DirArrow = isRtl ? ArrowLeft : ArrowRight;

  const [sortField, setSortField] = useState<SortField>('inn');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [pendingRemove, setPendingRemove] = useState<SavedMedicine | null>(
    null
  );
  const [announcement, setAnnouncement] = useState('');
  const [importPreview, setImportPreview] = useState<SavedMedicine[] | null>(
    null
  );
  const [importError, setImportError] = useState<BackupErrorCode | null>(null);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());

  function handleSelectShelfItem(savedId: string) {
    const row = rowRefs.current.get(savedId);
    row?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedId(savedId);
    window.setTimeout(() => {
      setHighlightedId((prev) => (prev === savedId ? null : prev));
    }, 600);
  }

  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    const ua = navigator.userAgent || '';
    const isIos =
      /iP(ad|hone|od)/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    const timer = window.setTimeout(() => {
      setIsIosSafari(isIos && isSafari);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const validMedicineIds = useMemo(
    () => new Set(medicinesCatalog.map((m) => m.id)),
    [medicinesCatalog]
  );

  function handleExportBackup() {
    if (savedMedicines.length === 0) return;
    const payload = createBackupPayload(savedMedicines);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pillpal-backup-${getLocalDateKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setAnnouncement(
      t('medicines.backup.exportedAnnouncement', {
        count: savedMedicines.length,
      })
    );
  }

  async function handleBackupFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportError(null);
    setImportPreview(null);

    if (file.size > MAX_BACKUP_FILE_BYTES) {
      setImportError('FILE_TOO_LARGE');
      return;
    }

    try {
      const text = await file.text();
      const result = validateBackupJson(text, validMedicineIds, file.size);
      if (!result.ok) {
        setImportError(result.code);
        return;
      }
      setImportPreview(result.medicines);
    } catch {
      setImportError('INVALID_JSON');
    }
  }

  function handleAddImportedMedicines() {
    if (!importPreview) return;
    const { merged, addedCount, skippedDuplicates } = mergeBackupMedicines(
      savedMedicines,
      importPreview
    );
    onImportMedicines(merged);
    setImportPreview(null);
    setImportError(null);
    setAnnouncement(
      t('medicines.backup.addedAnnouncement', {
        added: addedCount,
        skipped: skippedDuplicates,
      })
    );
  }

  function handleConfirmReplaceMedicines() {
    if (!importPreview) return;
    const count = importPreview.length;
    onImportMedicines(importPreview);
    setImportPreview(null);
    setImportError(null);
    setConfirmReplaceOpen(false);
    setAnnouncement(t('medicines.backup.replacedAnnouncement', { count }));
  }

  const catalogById = useMemo(() => {
    const map = new Map<string, MedicineEntry>();
    for (const item of medicinesCatalog) {
      map.set(item.id, item);
    }
    return map;
  }, [medicinesCatalog]);

  const uniqueMedicineCount = useMemo(() => {
    const ids = new Set(savedMedicines.map((item) => item.medicineId));
    return ids.size;
  }, [savedMedicines]);

  const sortedMedicines = useMemo(() => {
    return [...savedMedicines].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'inn') {
        cmp = a.inn.toLowerCase().localeCompare(b.inn.toLowerCase());
      } else {
        const aVal = a.expiryISO ?? '9999-12-31';
        const bVal = b.expiryISO ?? '9999-12-31';
        cmp = aVal.localeCompare(bVal);
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [savedMedicines, sortField, sortDirection]);

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  }

  function startEditingExpiry(item: SavedMedicine) {
    setPendingRemove(null);
    setEditingId(item.savedId);
    setEditingDraft(item.expiryRaw ?? '');
  }

  function saveExpiryEdit(item: SavedMedicine) {
    const cleaned = editingDraft.trim();
    if (!cleaned) {
      onUpdateExpiry(item.savedId, null, null);
    } else {
      const parsed = parseExpiryDate(cleaned);
      onUpdateExpiry(item.savedId, parsed.raw, parsed.iso);
    }
    setEditingId(null);
    setEditingDraft('');
    setAnnouncement(t('medicines.expiryUpdatedAnnouncement', { name: item.inn }));
  }

  function handleConfirmRemove() {
    if (!pendingRemove) return;
    const removedName = pendingRemove.inn;
    onRemoveMedicine(pendingRemove.savedId);
    setPendingRemove(null);
    setAnnouncement(t('medicines.removedAnnouncement', { name: removedName }));
  }

  return (
    <div className="clinic-container pt-8 md:pt-12 pb-6">
      <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="min-w-0 max-w-2xl">
          <p className="clinic-label text-[var(--primary)] mb-2">
            {t('medicines.label')}
          </p>
          <h1 className="clinic-h1-inner mb-3 break-words">
            {t('medicines.headline')}
          </h1>
          <p className="clinic-muted">
            {t('medicines.summary', { count: savedMedicines.length })}
          </p>
        </div>
        <AnimatedPageIllustration
          variant="medicines"
          size="banner"
          className="mx-auto md:mx-0"
        />
      </header>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      {storageBlocked && (
        <div className="mb-5 max-w-3xl">
          <SafetyNotice variant="caution" role="status">
            <p>{t('save.storageBlockedNotice')}</p>
          </SafetyNotice>
        </div>
      )}

      {recoveredFromCorruption && (
        <div className="mb-5 max-w-3xl">
          <SafetyNotice variant="caution" role="status">
            <p>{t('save.corruptStorageRecovered')}</p>
          </SafetyNotice>
        </div>
      )}

      {savedMedicines.length === 0 ? (
        <section className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-6 sm:p-8 max-w-3xl">
          <div className="flex flex-wrap items-center gap-6 mb-5">
            <PillOrganiserIllustration />
            <TravellerAtPharmacy className="hidden sm:block w-[200px]" />
          </div>
          <p className="clinic-body mb-6 max-w-xl">
            {t('medicines.emptyState')}
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('scan')}
            className="btn-primary"
          >
            <span>{t('medicines.emptyAction')}</span>
            <DirArrow className="w-5 h-5 shrink-0" aria-hidden="true" />
          </button>
        </section>
      ) : (
        <>
          <InteractionAlert
            language={language}
            medicinesCatalog={medicinesCatalog}
            interactions={interactions}
            isChecking={isCheckingInteractions}
            checkFailed={interactionCheckFailed}
            uniqueMedicineCount={uniqueMedicineCount}
          />

          <MedicineShelf
            medicines={sortedMedicines}
            catalogById={catalogById}
            onSelectItem={handleSelectShelfItem}
          />

          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-4 sm:p-5 overflow-x-auto">
            <table className="clinic-table">
              <caption className="text-start text-[0.95rem] text-[var(--muted)] mb-3">
                {t('medicines.tableCaption')}
              </caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    aria-sort={
                      sortField === 'inn'
                        ? sortDirection === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('inn')}
                      className="min-h-[48px] inline-flex items-center gap-2 clinic-label cursor-pointer hover:text-[var(--primary)]"
                    >
                      <span>{t('medicines.colMedicine')}</span>
                      {sortField === 'inn' &&
                        (sortDirection === 'asc' ? (
                          <ArrowUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                        ))}
                    </button>
                  </th>

                  <th scope="col" className="clinic-label">
                    {t('medicines.colStrength')}
                  </th>

                  <th
                    scope="col"
                    aria-sort={
                      sortField === 'expiryISO'
                        ? sortDirection === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('expiryISO')}
                      className="min-h-[48px] inline-flex items-center gap-2 clinic-label cursor-pointer hover:text-[var(--primary)]"
                    >
                      <span>{t('medicines.colExpiry')}</span>
                      {sortField === 'expiryISO' &&
                        (sortDirection === 'asc' ? (
                          <ArrowUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                        ))}
                    </button>
                  </th>

                  <th scope="col" className="clinic-label">
                    {t('medicines.colSlots')}
                  </th>

                  <th scope="col" className="clinic-label">
                    {t('medicines.colActions')}
                  </th>
                </tr>
              </thead>

              <tbody>
                {sortedMedicines.map((item) => {
                  const parsedExpiry = parseExpiryDate(
                    item.expiryRaw ?? item.expiryISO
                  );
                  const isEditing = editingId === item.savedId;
                  const catalogEntry = catalogById.get(item.medicineId);
                  const primaryForm = catalogEntry?.forms?.[0];

                  return (
                    <tr
                      key={item.savedId}
                      ref={(el) => {
                        if (el) {
                          rowRefs.current.set(item.savedId, el);
                        } else {
                          rowRefs.current.delete(item.savedId);
                        }
                      }}
                      className={`transition-colors duration-150 ${
                        highlightedId === item.savedId
                          ? 'bg-[var(--primary-soft)]'
                          : ''
                      }`}
                    >
                      <td>
                        <div className="flex items-start gap-2.5">
                          {primaryForm && (
                            <DosageFormIcon
                              form={primaryForm}
                              size={24}
                              className="mt-0.5"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--ink)] break-words">
                              {item.inn}
                            </div>
                            {item.brandLabel && (
                              <div className="text-[0.9rem] text-[var(--muted)] mt-0.5 break-words">
                                {item.brandLabel}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="clinic-mono text-[0.95rem] whitespace-nowrap">
                        {item.strength ?? t('medicines.noStrength')}
                      </td>

                      <td className="min-w-[210px]">
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              saveExpiryEdit(item);
                            }}
                            className="space-y-2.5"
                          >
                            <label
                              htmlFor={`expiry-input-${item.savedId}`}
                              className="sr-only"
                            >
                              {t('medicines.editExpiryLabel', { name: item.inn })}
                            </label>
                            <input
                              id={`expiry-input-${item.savedId}`}
                              type="text"
                              value={editingDraft}
                              onChange={(e) => setEditingDraft(e.target.value)}
                              placeholder={t('medicines.editExpiryPlaceholder')}
                              className="w-full min-h-[48px] px-3 bg-[var(--surface)] border border-[var(--border-strong)] rounded-[var(--r-control)] clinic-mono text-[0.95rem] text-[var(--ink)]"
                            />
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="submit"
                                className="btn-primary min-h-[44px] px-3.5 text-[0.9rem]"
                              >
                                {t('medicines.saveExpiry')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="btn-secondary min-h-[44px] px-3.5 text-[0.9rem]"
                              >
                                {t('medicines.cancel')}
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="clinic-mono text-[0.95rem]">
                              {item.expiryRaw ?? t('result.expiryNotPrinted')}
                            </div>
                            {item.expiryISO && (
                              <div className="clinic-mono text-[0.85rem] text-[var(--muted)]">
                                {t('result.expiryParsedLabel')}: {item.expiryISO}
                              </div>
                            )}

                            {parsedExpiry.status === 'expired' && (
                              <div className="clinic-danger px-2.5 py-1 inline-flex items-center gap-1.5 text-[0.85rem] font-bold">
                                <OctagonAlert
                                  className="w-4 h-4 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{t('safety.dangerLabel')}</span>
                              </div>
                            )}

                            {parsedExpiry.status === 'expiring-soon' && (
                              <div className="clinic-caution px-2.5 py-1 inline-flex items-center gap-1.5 text-[0.85rem] font-bold">
                                <AlertTriangle
                                  className="w-4 h-4 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{t('safety.cautionLabel')}</span>
                              </div>
                            )}

                            <div>
                              <button
                                type="button"
                                onClick={() => startEditingExpiry(item)}
                                className="min-h-[44px] inline-flex items-center gap-1.5 text-[0.88rem] font-semibold text-[var(--primary)] underline underline-offset-4 cursor-pointer"
                              >
                                <Pencil
                                  className="w-3.5 h-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{t('medicines.editExpiry')}</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="text-[0.95rem]">
                        {item.slots.length > 0
                          ? item.slots
                              .map((slot) => t(SLOT_LABEL_KEYS[slot]))
                              .join(' · ')
                          : t('medicines.noSlots')}
                      </td>

                      <td className="min-w-[140px]">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setPendingRemove(item);
                          }}
                          className="btn-secondary min-h-[48px] px-3.5 text-[0.9rem] text-[var(--danger-ink)] border-[var(--danger-ink)]/40 hover:bg-[var(--danger-bg)]"
                        >
                          <Trash2
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{t('medicines.remove')}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="no-print mt-4 space-y-2 text-[0.9rem] text-[var(--muted)]">
            <p>{t('medicines.backup.deviceOnlyNote')}</p>
            {isIosSafari && <p>{t('medicines.backup.iosTip')}</p>}
          </div>
        </>
      )}

      {/* Print-only high-contrast table (A4 and Letter) */}
      {savedMedicines.length > 0 && (
        <section className="print-only" aria-label={t('medicines.headline')}>
          <h1 style={{ fontSize: '18pt', fontWeight: 700, marginBottom: '4pt' }}>
            {t('app.name')} — {t('medicines.headline')}
          </h1>
          <p style={{ fontSize: '10pt', marginBottom: '12pt' }}>
            {getLocalDateKey()}
          </p>
          <table className="print-table">
            <thead>
              <tr>
                <th>{t('medicines.colMedicine')}</th>
                <th>{t('medicines.colStrength')}</th>
                <th>{t('medicines.colExpiry')}</th>
                <th>{t('medicines.colSchedule')}</th>
              </tr>
            </thead>
            <tbody>
              {sortedMedicines.map((item) => {
                const expiry = parseExpiryDate(item.expiryRaw ?? item.expiryISO);
                return (
                  <tr key={`print-${item.savedId}`}>
                    <td>
                      <strong>{item.inn}</strong>
                      {item.brandLabel ? ` (${item.brandLabel})` : ''}
                    </td>
                    <td>{item.strength || '—'}</td>
                    <td>
                      {item.expiryRaw || item.expiryISO || t('medicines.expiryMissing')}
                      {expiry.iso && item.expiryRaw && expiry.iso !== item.expiryRaw
                        ? ` (${expiry.iso})`
                        : ''}
                    </td>
                    <td>
                      {item.slots.length > 0
                        ? item.slots
                            .map((slot) => t(SLOT_LABEL_KEYS[slot]))
                            .join(' · ')
                        : t('medicines.noSlots')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p style={{ fontSize: '10pt', marginTop: '14pt', fontWeight: 600 }}>
            {t('medicines.backup.printDisclaimer')}
          </p>
        </section>
      )}

      {/* Portal Confirmation Modal for replacing saved medicines list */}
      <ConfirmDialog
        open={confirmReplaceOpen}
        title={t('medicines.backup.replaceConfirmTitle')}
        description={t('medicines.backup.replaceConfirmBody', {
          count: importPreview?.length ?? 0,
        })}
        confirmLabel={t('medicines.backup.replaceList')}
        cancelLabel={t('medicines.cancel')}
        onConfirm={handleConfirmReplaceMedicines}
        onClose={() => setConfirmReplaceOpen(false)}
      />

      {/* Backup, Restore & Print controls */}
      <div className="no-print mb-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            disabled={savedMedicines.length === 0}
            className={`${
              storageBlocked ? 'btn-primary ring-2 ring-[var(--caution-ink)]' : 'btn-secondary'
            } min-h-[48px] px-4 text-[0.92rem] disabled:opacity-50`}
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('medicines.backup.saveButton')}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary min-h-[48px] px-4 text-[0.92rem]"
          >
            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('medicines.backup.restoreButton')}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleBackupFileSelected(e)}
            className="sr-only"
            aria-label={t('medicines.backup.restoreButton')}
          />

          <button
            type="button"
            onClick={() => window.print()}
            disabled={savedMedicines.length === 0}
            className="btn-secondary min-h-[48px] px-4 text-[0.92rem] disabled:opacity-50"
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('medicines.backup.printButton')}</span>
          </button>
        </div>

        {importError && (
          <SafetyNotice variant="caution" role="alert">
            <p>{t(`medicines.backup.errors.${importError}`)}</p>
          </SafetyNotice>
        )}

        {importPreview && (
          <div
            role="region"
            aria-label={t('medicines.backup.previewTitle')}
            className="p-4 rounded-[var(--r-card)] bg-[var(--surface)] border-2 border-[var(--primary)] shadow-[var(--shadow-sm)] space-y-3"
          >
            <p className="font-bold text-[var(--ink)]">
              {t('medicines.backup.foundCount', { count: importPreview.length })}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleAddImportedMedicines}
                className="btn-primary min-h-[48px] px-4 text-[0.92rem]"
              >
                {t('medicines.backup.addToList')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReplaceOpen(true)}
                className="btn-danger min-h-[48px] px-4 text-[0.92rem]"
              >
                {t('medicines.backup.replaceList')}
              </button>
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="btn-secondary min-h-[48px] px-4 text-[0.92rem]"
              >
                {t('medicines.cancel')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Portal Confirmation Modal for removing a medicine */}
      <ConfirmDialog
        open={Boolean(pendingRemove)}
        title={t('medicines.remove')}
        description={
          pendingRemove
            ? t('medicines.confirmRemovePrompt', { name: pendingRemove.inn })
            : ''
        }
        confirmLabel={t('medicines.confirmRemove')}
        cancelLabel={t('medicines.cancel')}
        onConfirm={handleConfirmRemove}
        onClose={() => setPendingRemove(null)}
      />

      <AppFooter isRtl={isRtl} onNavigateTab={onNavigateTab} />
    </div>
  );
}
