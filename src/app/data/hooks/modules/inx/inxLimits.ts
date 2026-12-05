/** Hard caps so IntelX previews/reads cannot freeze the browser tab. */
export const INX_PREVIEW_TIMEOUT_MS = 12_000;
export const INX_READ_TIMEOUT_MS = 20_000;
export const INX_MAX_PREVIEW_CHARS = 8_000;
export const INX_MAX_PREVIEW_LINES = 40;
export const INX_MAX_READ_CHARS = 200_000;
export const INX_PAGE_LINES = 40;
/** Prefix window for files larger than INX_MODEST_FILE_BYTES, or when size is unknown. */
export const INX_MAX_MODAL_LINES = 1_500;
/** Whole-file scan is safe under this. file/read has no seek, so this is one read from byte 0. */
export const INX_MODEST_FILE_BYTES = 4 * 1024 * 1024;
/** Lines kept in memory from one read. The pane virtualizes this window; it is not a viewport size. */
export const INX_STREAM_LINE_CAP = 1_500;
/** Hard cap on row nodes mounted at once, even if line height has not been measured yet. */
export const INX_MAX_DOM_ROWS = 48;
export const INX_MODEST_LINE_CAP = 8_000;
export const INX_PREFIX_WINDOW_BYTES = 1024 * 1024;

export const formatInxBytes = (value: unknown): string => {
  const bytes = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};
export const INX_MAX_CONCURRENT_PREVIEWS = 3;

type QueueJob = () => void;

const previewQueue: QueueJob[] = [];
let previewInFlight = 0;

export const enqueueInxPreview = (job: (release: () => void) => void) => {
  const start = () => {
    previewInFlight += 1;
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      previewInFlight = Math.max(0, previewInFlight - 1);
      const next = previewQueue.shift();
      if (next) next();
    };
    try {
      job(release);
    } catch (error) {
      inxTrace('preview:error', { message: error instanceof Error ? error.message : 'queue' });
      release();
    }
  };

  if (previewInFlight >= INX_MAX_CONCURRENT_PREVIEWS) {
    previewQueue.push(start);
  } else {
    start();
  }
};

export type InxTraceEvent =
  | 'preview:start'
  | 'preview:ok'
  | 'preview:empty'
  | 'preview:error'
  | 'preview:timeout'
  | 'preview:skip'
  | 'read:start'
  | 'read:ok'
  | 'read:empty'
  | 'read:truncated'
  | 'read:error'
  | 'read:timeout';

export const inxTrace = (
  event: InxTraceEvent,
  detail: Record<string, string | number | boolean | undefined | null> = {}
) => {
  // Lightweight diagnostics in DevTools while we harden leak loading.
  console.info(`[INX] ${event}`, detail);
};

export const truncateInxText = (
  value: unknown,
  maxChars: number,
  maxLines: number
): { text: string; truncated: boolean } => {
  const raw = typeof value === 'string' ? value : value == null ? '' : String(value);
  if (!raw) return { text: '', truncated: false };

  const byLines = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const lineCapped = byLines.length > maxLines ? byLines.slice(0, maxLines).join('\n') : raw;
  if (lineCapped.length <= maxChars) {
    return {
      text: lineCapped,
      truncated: byLines.length > maxLines || lineCapped.length !== raw.length,
    };
  }

  return {
    text: `${lineCapped.slice(0, maxChars)}\n…`,
    truncated: true,
  };
};
