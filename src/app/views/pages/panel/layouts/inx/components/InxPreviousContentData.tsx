import { cleanHTML } from '@utils/helper';
import { PageLoader } from '@/app/views/components/loaders/Loader';
import Show from '@/app/views/components/Show/Show';
import { type FC, useMemo } from 'react';
import type { IntelPreviewEntry } from '@moduleHooks/inx/useIntelPreview';
import { INX_MAX_PREVIEW_LINES } from '@moduleHooks/inx/inxLimits';

interface InxPreviousContentDataProps {
  preview: IntelPreviewEntry[];
  storageID: string;
  loading: boolean;
}

export const InxPreviousContentData: FC<InxPreviousContentDataProps> = ({
  preview,
  storageID,
  loading,
}) => {
  const entry = preview.find(item => item.id === storageID);

  const previewHTML = useMemo(() => {
    if (!entry?.preview) return '';

    return entry.preview
      .replace(/█/g, '-')
      .split(/\r?\n/)
      .slice(0, INX_MAX_PREVIEW_LINES)
      .map((line: string) => {
        const parts = line.split('\t');
        if (parts.length === 3) {
          const [domain, owner, email] = parts;
          return `<p><strong>${domain}</strong>: ${owner} - ${email}</p>`;
        }
        return `<p>${line}</p>`;
      })
      .join('');
  }, [entry?.preview]);

  const emptyMessage =
    entry?.status === 'error'
      ? 'Preview unavailable'
      : entry?.status === 'empty'
        ? 'There are no previews yet'
        : 'There are no previews yet';

  return (
    <Show
      when={!loading}
      fallback={
        <div className="loader">
          <PageLoader />
        </div>
      }>
      <div
        className="intel-preview-container"
        dangerouslySetInnerHTML={{
          __html: previewHTML ? cleanHTML(previewHTML) : emptyMessage,
        }}
      />
    </Show>
  );
};
