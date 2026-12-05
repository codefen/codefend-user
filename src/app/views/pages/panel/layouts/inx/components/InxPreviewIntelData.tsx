import { type FC, useEffect, useState } from 'react';
import { useIntersectionObserver } from 'usehooks-ts';

import { formatDateTimeFormat, useIntelPreview } from '../../../../../../data';
import { formatInxBytes } from '@moduleHooks/inx/inxLimits';
import { InxPreviousContentData } from './InxPreviousContentData';

interface InxPreviewIntelDataProps {
  intel: any;
  readFile: (intel: any, previewText?: string) => void;
  moreResults: (id?: string, more?: boolean) => Promise<void>;
  companyID: string;
  index: number;
  page: number;
  maxPage: number;
}

export const InxPreviewIntelData: FC<InxPreviewIntelDataProps> = ({
  intel,
  readFile,
  companyID,
  index,
  page,
  moreResults,
  maxPage,
}) => {
  const { isIntersecting, ref } = useIntersectionObserver({
    threshold: 0.35,
  });
  const { intelPreview, isLoadingPreview, refetchPreview } = useIntelPreview();
  const [previewReq, setPreviewReq] = useState(false);
  const storageId = String(intel?.storageid || '');
  const bucket = String(intel?.bucket || '');

  useEffect(() => {
    if (!isIntersecting || previewReq || !storageId || !bucket) return;

    const params = {
      sid: storageId,
      bid: bucket,
      mid: String(intel?.type ?? '0'),
    };

    setPreviewReq(true);
    void refetchPreview(params, companyID);

    if (page < maxPage && index === page - 3) {
      void moreResults('', true);
    }
  }, [isIntersecting, previewReq, storageId, bucket, companyID, intel?.type, index, page, maxPage]);

  const formatDate = formatDateTimeFormat(intel.date);
  const previewEntry = intelPreview.find(item => item.id === storageId);
  const loading = isLoadingPreview(storageId) && !previewEntry;

  return (
    <article
      ref={ref}
      className="intel-data-card"
      onClick={() => readFile(intel, previewEntry?.preview || '')}>
      <header className="intel-data-header">
        <div className="title-container">
          <h3 className="intel-header-title" title={intel.name}>
            {intel.name.slice(0, 50)}
          </h3>
        </div>
        <div className="secondary-title">
          <h4 className="intel-header-title intel-secondary-title">{intel.bucket}</h4>
          <span className="intel-header-text" title={formatDate}>
            {formatInxBytes(intel?.size) ? `${formatInxBytes(intel.size)} · ` : ''}
            {formatDate}
          </span>
        </div>
      </header>

      <section className="intel-data-content">
        <InxPreviousContentData
          loading={loading}
          preview={intelPreview}
          storageID={storageId}
        />
      </section>
    </article>
  );
};
