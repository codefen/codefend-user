import {
  type ChangeEvent,
  type UIEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import ModalTitleWrapper from '@modals/modalwrapper/ModalTitleWrapper';
import { SearchIcon } from '@icons';
import { cleanHTML } from '@utils/helper';
import { formatInxBytes } from '@moduleHooks/inx/inxLimits';
import { inxVisibleRows } from '@moduleHooks/inx/inxLineWindow';
import './InxFullPreviewModal.scss';

interface InxFullPreviewModalProps {
  lines?: string[];
  fileName?: string;
  fileType?: string;
  search?: string;
  loading?: boolean;
  error?: string;
  hasMore?: boolean;
  capped?: boolean;
  fileBytes?: number;
  loadedBytes?: number;
  readMode?: 'full' | 'prefix';
  note?: string;
  open: boolean;
  close: () => void;
  onNeedMore?: () => void;
  onRetry?: () => void;
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const highlightTerm = (line: string, term: string): string => {
  const safe = escapeHtml(line);
  const query = term.trim();
  if (!query) return safe;

  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return safe.replace(new RegExp(`(${escaped})`, 'gi'), '<mark>$1</mark>');
};

const formatLineInner = (line: string, term: string): string => {
  const highlighted = highlightTerm(line, term);
  if (!line.includes('\t')) return highlighted;

  const columns = highlighted.split('\t').map(col => `<span>${col}</span>`);
  return columns.join('<span class="inx-preview-sep">|</span>');
};

const lineHasTerm = (line: string, term: string): boolean =>
  Boolean(term) && line.toLowerCase().includes(term.toLowerCase());

const OVERSCAN_ROWS = 8;

const InxFullPreviewModal = ({
  lines = [],
  open,
  close,
  fileName = '',
  fileType = '',
  search = '',
  loading = false,
  error = '',
  hasMore = false,
  capped = false,
  fileBytes = 0,
  loadedBytes = 0,
  readMode = 'prefix',
  note = '',
  onNeedMore,
  onRetry,
}: InxFullPreviewModalProps) => {
  const [highlight, setHighlight] = useState('');
  const [focusMatch, setFocusMatch] = useState(0);
  const [lineHeight, setLineHeight] = useState(0);
  const [paneHeight, setPaneHeight] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef('');
  const userMoved = useRef(false);
  const scrollLock = useRef(false);
  const activeTerm = highlight.trim() || search.trim();
  const matchIndexes = useMemo(() => {
    if (!activeTerm) return [];
    const hits: number[] = [];
    lines.forEach((line, index) => {
      if (lineHasTerm(line, activeTerm)) hits.push(index);
    });
    return hits;
  }, [lines, activeTerm]);
  const focusSlot = matchIndexes.length
    ? Math.min(focusMatch, matchIndexes.length - 1)
    : 0;
  const focusIndex = matchIndexes[focusSlot] ?? -1;
  const subtitle = [fileName, fileType].filter(Boolean).join(' · ');
  const visibleRange = useMemo(
    () => inxVisibleRows(lines.length, lineHeight, paneHeight, scrollTop, OVERSCAN_ROWS),
    [lineHeight, lines.length, paneHeight, scrollTop]
  );

  useEffect(() => {
    setFocusMatch(0);
  }, [activeTerm, lines]);

  useEffect(() => {
    if (!open) {
      anchorRef.current = '';
      userMoved.current = false;
    }
  }, [open]);

  useLayoutEffect(() => {
    const pane = scrollerRef.current;
    const probe = probeRef.current;
    if (!open || !pane) return;

    const measuredLine = probe?.getBoundingClientRect().height ?? 0;
    const measuredPane = pane.clientHeight;
    if (measuredLine > 0 && Math.abs(measuredLine - lineHeight) > 0.5) setLineHeight(measuredLine);
    if (measuredPane > 0 && Math.abs(measuredPane - paneHeight) > 1) setPaneHeight(measuredPane);

    const anchor = `${activeTerm}:${focusIndex}:${lines.length}`;
    if (anchorRef.current !== anchor) {
      anchorRef.current = anchor;
      userMoved.current = false;
    }

    const rowHeight = measuredLine > 0 ? measuredLine : lineHeight;
    if (userMoved.current || !rowHeight || focusIndex < 0 || measuredPane <= 0) return;
    const nextTop = Math.max(0, focusIndex * rowHeight - (measuredPane - rowHeight) / 2);
    if (Math.abs(pane.scrollTop - nextTop) <= 1) return;
    scrollLock.current = true;
    pane.scrollTop = nextTop;
    setScrollTop(pane.scrollTop);
    requestAnimationFrame(() => {
      scrollLock.current = false;
    });
  }, [open, focusIndex, lines.length, lineHeight, paneHeight, activeTerm]);

  useEffect(() => {
    const pane = scrollerRef.current;
    if (!open || !pane) return;
    const observer = new ResizeObserver(() => {
      setPaneHeight(pane.clientHeight);
    });
    observer.observe(pane);
    return () => observer.disconnect();
  }, [open, lines.length]);

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const el = event.currentTarget;
    setScrollTop(el.scrollTop);
    if (!scrollLock.current) userMoved.current = true;
    if (loading || !hasMore || capped || error) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight > 96) return;
    onNeedMore?.();
  };

  const handleHighlightChange = (event: ChangeEvent<HTMLInputElement>) => {
    setHighlight(event.target.value);
  };

  const handleClose = () => {
    setHighlight('');
    close();
  };

  const progressTotal = fileBytes > 0 ? fileBytes : 0;
  const progressKnown = progressTotal > 0 && loadedBytes > 0;
  const progressPct = progressKnown
    ? Math.max(4, Math.min(100, Math.round((loadedBytes / progressTotal) * 100)))
    : 0;

  const status = (() => {
    if (loading) return '';
    if (error) return '';
    if (note) return note;
    if (capped) return `Stopped at ${lines.length.toLocaleString()} lines from the start of the file. The rest was not downloaded.`;
    if (!hasMore && lines.length > 0) return 'End of the lines returned from the start of the file.';
    if (hasMore) return 'Scroll to load more lines from the start of the file.';
    return '';
  })();

  return (
    <ModalTitleWrapper
      close={handleClose}
      headerTitle={
        <span className="inx-full-preview__header-title" title={subtitle || fileName}>
          {fileName || 'Untitled record'}
        </span>
      }
      type="inx-full-preview"
      isActive={open && (lines.length > 0 || loading)}>
      <div className="inx-full-preview">
        <header className="inx-full-preview__toolbar">
          <form className="inx-full-preview__search" onSubmit={event => event.preventDefault()}>
            <span className="inx-full-preview__search-icon" aria-hidden>
              <SearchIcon />
            </span>
            <input
              type="search"
              value={highlight}
              onChange={handleHighlightChange}
              placeholder={search ? `Highlight within lines (seed: ${search})` : 'Highlight within lines…'}
              aria-label="Highlight a term in the loaded lines"
            />
            {highlight ? (
              <button
                type="button"
                className="inx-full-preview__clear"
                onClick={() => setHighlight('')}>
                Clear
              </button>
            ) : null}
          </form>
          <p className="inx-full-preview__stats">
            <span>
              {lines.length.toLocaleString()} lines
              {formatInxBytes(fileBytes) ? ` · ${formatInxBytes(fileBytes)}` : ''}
              {fileType ? ` · ${fileType}` : ''}
              {loading && loadedBytes > 0 ? ` · loaded ${formatInxBytes(loadedBytes)}` : ''}
            </span>
            {activeTerm && !loading ? (
              <span>
                {matchIndexes.length > 0
                  ? `${matchIndexes.length.toLocaleString()} loaded ${matchIndexes.length === 1 ? 'line contains' : 'lines contain'} “${activeTerm}”`
                  : readMode === 'full'
                    ? `“${activeTerm}” is not in this file.`
                    : `“${activeTerm}” is not in the loaded lines. IntelX cannot seek into a larger file.`}
              </span>
            ) : null}
            {matchIndexes.length > 1 ? (
              <span className="inx-full-preview__match-nav">
                <button
                  type="button"
                  onClick={() => setFocusMatch(slot => Math.max(0, slot - 1))}
                  disabled={focusSlot === 0}>
                  Previous
                </button>
                <span>
                  {focusSlot + 1} / {matchIndexes.length.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFocusMatch(slot => Math.min(matchIndexes.length - 1, slot + 1))
                  }
                  disabled={focusSlot >= matchIndexes.length - 1}>
                  Next
                </button>
              </span>
            ) : null}
          </p>
        </header>

        <div className="inx-full-preview__body">
          <section className="inx-full-preview__section">
            {lines.length > 0 ? (
              <div
                className="inx-full-preview__scroller"
                ref={scrollerRef}
                onScroll={handleScroll}>
                <div
                  ref={probeRef}
                  className="inx-preview-line inx-preview-line--probe"
                  aria-hidden>
                  probe
                </div>
                <div
                  className="inx-full-preview__canvas"
                  style={{ height: lineHeight ? lines.length * lineHeight : undefined }}>
                  <div
                    className="inx-full-preview__window"
                    style={{ transform: `translateY(${visibleRange.start * (lineHeight || 0)}px)` }}>
                    {lines.slice(visibleRange.start, visibleRange.end).map((line, offset) => {
                      const index = visibleRange.start + offset;
                      const isHit = lineHasTerm(line, activeTerm);
                      const hasColumns = line.includes('\t');
                      return (
                        <div
                          key={index}
                          className={`inx-preview-line${hasColumns ? ' inx-preview-line--cols' : ''}${isHit ? ' is-hit' : ''}${index === focusIndex ? ' is-focus' : ''}`}
                          title={line}
                          style={lineHeight ? { height: lineHeight } : undefined}
                          dangerouslySetInnerHTML={{
                            __html: cleanHTML(formatLineInner(line, activeTerm)),
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <p className="inx-full-preview__empty">
                {loading ? 'Loading the first lines…' : 'No lines were returned for this record.'}
              </p>
            )}
            {loading ? (
              <div className="inx-full-preview__progress">
                <p className="inx-full-preview__progress-label">
                  {progressTotal > 0
                    ? `Loading ${formatInxBytes(loadedBytes) || '0 B'} / ${formatInxBytes(progressTotal)}`
                    : loadedBytes > 0
                      ? `Loading ${formatInxBytes(loadedBytes)}`
                      : 'Loading'}
                </p>
                <div
                  className="inx-full-preview__progress-track"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={progressTotal || undefined}
                  aria-valuenow={progressKnown ? loadedBytes : undefined}
                  aria-label="File download progress">
                  <div
                    className={`inx-full-preview__progress-bar${progressKnown ? '' : ' is-indeterminate'}`}
                    style={progressKnown ? { width: `${progressPct}%` } : undefined}
                  />
                </div>
              </div>
            ) : null}
            {status ? <p className="inx-full-preview__status">{status}</p> : null}
            {error ? (
              <p className="inx-full-preview__status inx-full-preview__status--error">
                {error}{' '}
                {onRetry ? (
                  <button type="button" className="inx-full-preview__retry" onClick={onRetry}>
                    Retry
                  </button>
                ) : null}
              </p>
            ) : null}
          </section>
        </div>
      </div>
    </ModalTitleWrapper>
  );
};

export default InxFullPreviewModal;
