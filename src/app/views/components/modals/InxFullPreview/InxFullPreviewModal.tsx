import { type ChangeEvent, type FormEvent, useMemo, useState } from 'react';
import ModalTitleWrapper from '@modals/modalwrapper/ModalTitleWrapper';
import { SearchIcon } from '@icons';
import { cleanHTML } from '@utils/helper';
import './InxFullPreviewModal.scss';

interface InxFullPreviewModalProps {
  results?: string;
  fileName?: string;
  fileType?: string;
  search?: string;
  open: boolean;
  close: () => void;
}

const splitLines = (text: string): string[] =>
  text ? text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n') : [];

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

const formatLineHtml = (line: string, term: string): string => {
  const highlighted = highlightTerm(line, term);
  if (!line.includes('\t')) {
    return `<div class="inx-preview-line">${highlighted}</div>`;
  }

  const columns = highlighted.split('\t').map(col => `<span>${col}</span>`);
  return `<div class="inx-preview-line inx-preview-line--cols">${columns.join('<span class="inx-preview-sep">|</span>')}</div>`;
};

const InxFullPreviewModal = ({
  results = '',
  open,
  close,
  fileName = '',
  fileType = '',
  search = '',
}: InxFullPreviewModalProps) => {
  const [filter, setFilter] = useState('');
  const lines = useMemo(() => splitLines(results), [results]);
  const activeFilter = filter.trim() || search.trim();

  const matchedLines = useMemo(() => {
    if (!activeFilter) return [];
    const needle = activeFilter.toLowerCase();
    return lines.filter(line => line.toLowerCase().includes(needle));
  }, [lines, activeFilter]);

  const visibleLines = filter.trim() ? matchedLines : lines;

  const matchesHtml = cleanHTML(
    matchedLines.map(line => formatLineHtml(line, activeFilter)).join('')
  );
  const listHtml = cleanHTML(
    visibleLines.map(line => formatLineHtml(line, activeFilter)).join('')
  );

  const handleFilterSubmit = (event?: FormEvent) => {
    event?.preventDefault();
  };

  const handleFilterChange = (event: ChangeEvent<HTMLInputElement>) => {
    setFilter(event.target.value);
  };

  const handleClose = () => {
    setFilter('');
    close();
  };

  const subtitle = [fileName, fileType].filter(Boolean).join(' · ');

  return (
    <ModalTitleWrapper
      close={handleClose}
      headerTitle="Intelligence record"
      type="inx-full-preview"
      isActive={Boolean(results) && open}>
      <div className="inx-full-preview">
        <header className="inx-full-preview__toolbar">
          <div className="inx-full-preview__meta">
            <h2 className="inx-full-preview__title" title={subtitle}>
              {subtitle || 'Untitled record'}
            </h2>
            <p className="inx-full-preview__stats">
              <span>{lines.length.toLocaleString()} lines</span>
              {activeFilter ? (
                <span>
                  {matchedLines.length.toLocaleString()} match
                  {matchedLines.length === 1 ? '' : 'es'} for “{activeFilter}”
                </span>
              ) : null}
            </p>
          </div>

          <form className="inx-full-preview__search" onSubmit={handleFilterSubmit}>
            <span className="inx-full-preview__search-icon" aria-hidden>
              <SearchIcon />
            </span>
            <input
              type="search"
              value={filter}
              onChange={handleFilterChange}
              placeholder={search ? `Filter within results (seed: ${search})` : 'Filter lines…'}
              aria-label="Filter record lines"
            />
            {filter ? (
              <button
                type="button"
                className="inx-full-preview__clear"
                onClick={() => setFilter('')}>
                Clear
              </button>
            ) : null}
          </form>
        </header>

        <div className="inx-full-preview__body">
          {!filter.trim() && matchedLines.length > 0 ? (
            <section className="inx-full-preview__section">
              <h3>Matches</h3>
              <div
                className="inx-full-preview__content"
                dangerouslySetInnerHTML={{ __html: matchesHtml }}
              />
            </section>
          ) : null}

          <section className="inx-full-preview__section">
            <h3>{filter.trim() ? 'Filtered list' : 'Full list'}</h3>
            {visibleLines.length > 0 ? (
              <div
                className="inx-full-preview__content"
                dangerouslySetInnerHTML={{ __html: listHtml }}
              />
            ) : (
              <p className="inx-full-preview__empty">No lines match this filter.</p>
            )}
          </section>
        </div>
      </div>
    </ModalTitleWrapper>
  );
};

export default InxFullPreviewModal;
