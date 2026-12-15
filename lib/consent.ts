export const DISCLAIMER_STORAGE_KEY = 'pillpal_disclaimer_ack_v1';

export const OPEN_DISCLAIMER_EVENT = 'pillpal:open-disclaimer';

export interface DisclaimerAckState {
  acknowledged: boolean;
  acknowledgedAt: string | null;
}

export const DEFAULT_DISCLAIMER_STATE: DisclaimerAckState = {
  acknowledged: false,
  acknowledgedAt: null,
};

export function loadDisclaimerState(): DisclaimerAckState {
  if (typeof window === 'undefined') return DEFAULT_DISCLAIMER_STATE;
  try {
    const raw = window.localStorage.getItem(DISCLAIMER_STORAGE_KEY);
    if (!raw) return DEFAULT_DISCLAIMER_STATE;
    const parsed = JSON.parse(raw) as Partial<DisclaimerAckState>;
    if (parsed && parsed.acknowledged === true) {
      return {
        acknowledged: true,
        acknowledgedAt:
          typeof parsed.acknowledgedAt === 'string'
            ? parsed.acknowledgedAt
            : null,
      };
    }
    return DEFAULT_DISCLAIMER_STATE;
  } catch {
    return DEFAULT_DISCLAIMER_STATE;
  }
}

export function persistDisclaimerAck(): DisclaimerAckState {
  const next: DisclaimerAckState = {
    acknowledged: true,
    acknowledgedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DISCLAIMER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage failures in restricted/private contexts.
    }
  }
  return next;
}

export function dispatchOpenDisclaimer(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_DISCLAIMER_EVENT));
  }
}
