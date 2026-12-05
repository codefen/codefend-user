import { INX_MAX_DOM_ROWS, INX_MAX_MODAL_LINES } from './inxLimits';

const LINE_CHAR_CAP = 4_000;
const SCAN_CHUNK = 256 * 1024;

export interface InxLineWindow {
  lines: string[];
  capped: boolean;
  matched: boolean;
}

const clipLine = (line: string): string =>
  line.length > LINE_CHAR_CAP ? `${line.slice(0, LINE_CHAR_CAP)}…` : line;

const normalizeNewlines = (text: string): string =>
  text.includes('\r') ? text.replace(/\r\n/g, '\n').replace(/\r/g, '\n') : text;

const takeLines = (text: string, from: number, maxLines: number) => {
  const lines: string[] = [];
  let index = Math.max(0, from);
  const limit = Math.max(1, maxLines);
  while (index <= text.length && lines.length < limit) {
    const next = text.indexOf('\n', index);
    const end = next === -1 ? text.length : next;
    const line = text.slice(index, end);
    const trailingEmpty = next === -1 && line === '' && lines.length > 0;
    if (!trailingEmpty) lines.push(clipLine(line));
    if (next === -1) {
      index = text.length;
      break;
    }
    index = next + 1;
  }
  return { lines, next: index };
};

const rewindLines = (text: string, at: number, count: number): number => {
  let pos = at;
  let seen = 0;
  while (pos > 0 && seen < count) {
    pos -= 1;
    if (text.charCodeAt(pos) === 10) seen += 1;
  }
  if (text.charCodeAt(pos) === 10) pos += 1;
  return pos;
};

const findTerm = (text: string, needle: string): number => {
  const step = SCAN_CHUNK;
  for (let start = 0; start < text.length; start += step) {
    const from = start === 0 ? 0 : Math.max(0, start - needle.length + 1);
    const at = text.slice(from, Math.min(text.length, start + step)).toLowerCase().indexOf(needle);
    if (at >= 0) return from + at;
  }
  return -1;
};

/** Keeps at most maxLines. Scans for the term without building an array of every line. */
export const inxLineWindow = (
  text: string,
  term: string,
  maxLines = INX_MAX_MODAL_LINES
): InxLineWindow => {
  const source = normalizeNewlines(text);
  const cap = Math.max(1, maxLines);
  const needle = term.trim().toLowerCase();
  const at = needle ? findTerm(source, needle) : -1;
  if (at < 0) {
    const taken = takeLines(source, 0, cap);
    return { lines: taken.lines, capped: taken.next < source.length, matched: false };
  }
  const from = rewindLines(source, at, Math.floor(cap / 2));
  const taken = takeLines(source, from, cap);
  return { lines: taken.lines, capped: from > 0 || taken.next < source.length, matched: true };
};

const yieldThread = () =>
  new Promise<void>(resolve => {
    setTimeout(resolve, 0);
  });

/** Same window, but the scan yields so a multi-megabyte body cannot freeze the tab. */
export const inxLineWindowAsync = async (
  text: string,
  term: string,
  maxLines: number,
  shouldStop: () => boolean
): Promise<InxLineWindow> => {
  await yieldThread();
  if (shouldStop()) return { lines: [], capped: false, matched: false };

  const source = normalizeNewlines(text);
  const cap = Math.max(1, maxLines);
  const needle = term.trim().toLowerCase();
  if (!needle) {
    const taken = takeLines(source, 0, cap);
    return { lines: taken.lines, capped: taken.next < source.length, matched: false };
  }

  let at = -1;
  for (let start = 0; start < source.length; start += SCAN_CHUNK) {
    if (shouldStop()) return { lines: [], capped: false, matched: false };
    const from = start === 0 ? 0 : Math.max(0, start - needle.length + 1);
    const found = source
      .slice(from, Math.min(source.length, start + SCAN_CHUNK))
      .toLowerCase()
      .indexOf(needle);
    if (found >= 0) {
      at = from + found;
      break;
    }
    await yieldThread();
  }

  if (at < 0) {
    const taken = takeLines(source, 0, cap);
    return { lines: taken.lines, capped: taken.next < source.length, matched: false };
  }

  const from = rewindLines(source, at, Math.floor(cap / 2));
  const taken = takeLines(source, from, cap);
  return { lines: taken.lines, capped: from > 0 || taken.next < source.length, matched: true };
};

/** Rows actually mounted. Never the whole file, and never an unbounded fallback. */
export const inxVisibleRows = (
  lineCount: number,
  lineHeight: number,
  paneHeight: number,
  scrollTop: number,
  overscan = 8
): { start: number; end: number } => {
  if (lineCount <= 0) return { start: 0, end: 0 };
  if (!lineHeight || lineHeight < 1) {
    return { start: 0, end: Math.min(lineCount, INX_MAX_DOM_ROWS) };
  }
  const viewRows = Math.min(
    INX_MAX_DOM_ROWS,
    Math.max(1, Math.ceil((paneHeight || lineHeight) / lineHeight))
  );
  const start = Math.max(0, Math.floor(Math.max(0, scrollTop) / lineHeight) - overscan);
  const end = Math.min(lineCount, start + viewRows + overscan * 2);
  return { start, end };
};
