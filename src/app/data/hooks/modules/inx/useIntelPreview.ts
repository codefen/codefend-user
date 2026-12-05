import { useCallback, useState } from 'react';
import { useFetcher } from '#commonHooks/useFetcher.ts';
import { apiErrorValidation, companyIdIsNull } from '@/app/constants/validations';
import {
  INX_MAX_PREVIEW_CHARS,
  INX_MAX_PREVIEW_LINES,
  INX_PREVIEW_TIMEOUT_MS,
  enqueueInxPreview,
  inxTrace,
  truncateInxText,
} from '@moduleHooks/inx/inxLimits';

export type IntelPreviewEntry = {
  id: string;
  preview: string;
  truncated?: boolean;
  status: 'ready' | 'empty' | 'error';
};

export const useIntelPreview = () => {
  const [fetcher, cancelRequest] = useFetcher();
  const [intelPreview, setIntelPreview] = useState<IntelPreviewEntry[]>([]);
  const [loadingIds, setLoadingIds] = useState<Record<string, boolean>>({});

  const markLoading = (id: string, value: boolean) => {
    setLoadingIds(prev => {
      if (!!prev[id] === value) return prev;
      if (value) return { ...prev, [id]: true };
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const fetchPreview = (params: { sid: string; bid: string; mid?: string }, companyID: string) => {
    const requestId = `p-${params.sid}-${params.bid}`;

    return new Promise<boolean>(resolve => {
      markLoading(params.sid, true);
      enqueueInxPreview(release => {
        inxTrace('preview:start', {
          sid: params.sid,
          bid: params.bid,
        });

        fetcher('post', {
          body: {
            model: 'modules/inx',
            ac: 'preview',
            company_id: companyID,
            ...params,
          },
          requestId,
          timeout: INX_PREVIEW_TIMEOUT_MS,
        })
          .then(({ data }: any) => {
            if (apiErrorValidation(data)) {
              inxTrace('preview:error', { sid: params.sid, reason: 'api' });
              setIntelPreview(prev => [
                ...prev.filter(item => item.id !== params.sid),
                { id: params.sid, preview: '', status: 'error' },
              ]);
              resolve(false);
              return;
            }

            const rawPreview =
              typeof data?.preview === 'string'
                ? data.preview
                : typeof data === 'string'
                  ? data
                  : '';
            const { text, truncated } = truncateInxText(
              rawPreview,
              INX_MAX_PREVIEW_CHARS,
              INX_MAX_PREVIEW_LINES
            );

            setIntelPreview(prev => [
              ...prev.filter(item => item.id !== params.sid),
              {
                id: params.sid,
                preview: text,
                truncated,
                status: text ? 'ready' : 'empty',
              },
            ]);
            inxTrace(text ? 'preview:ok' : 'preview:empty', {
              sid: params.sid,
              chars: text.length,
              truncated,
            });
            resolve(Boolean(text));
          })
          .catch((error: any) => {
            const isTimeout =
              error?.code === 'ECONNABORTED' ||
              String(error?.message || '')
                .toLowerCase()
                .includes('timeout');
            inxTrace(isTimeout ? 'preview:timeout' : 'preview:error', {
              sid: params.sid,
              message: error?.message || 'unknown',
            });
            setIntelPreview(prev => [
              ...prev.filter(item => item.id !== params.sid),
              {
                id: params.sid,
                preview: '',
                status: 'error',
              },
            ]);
            resolve(false);
          })
          .finally(() => {
            markLoading(params.sid, false);
            release();
          });
      });
    });
  };

  const refetchPreview = (params: { sid: string; bid: string; mid?: string }, companyID: string) => {
    if (companyIdIsNull(companyID) || !params.sid || !params.bid) return Promise.resolve(false);
    return fetchPreview(params, companyID);
  };

  const isLoadingPreview = useCallback((sid: string) => Boolean(loadingIds[sid]), [loadingIds]);

  const cancelPreview = (sid: string, bid: string) => {
    cancelRequest(`p-${sid}-${bid}`);
    markLoading(sid, false);
  };

  return {
    intelPreview,
    isLoadingPreview,
    setIntelPreview,
    refetchPreview,
    cancelRequest: cancelPreview,
  };
};
