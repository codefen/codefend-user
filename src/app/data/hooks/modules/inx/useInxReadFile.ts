import { useCallback, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useFetcher } from '#commonHooks/useFetcher.ts';
import { companyIdIsNull } from '@/app/constants/validations';
import {
  INX_MAX_MODAL_LINES,
  INX_MODEST_FILE_BYTES,
  INX_READ_TIMEOUT_MS,
  inxTrace,
  truncateInxText,
} from '@moduleHooks/inx/inxLimits';
import { inxLineWindowAsync } from '@moduleHooks/inx/inxLineWindow';

const splitPreviewLines = (previewText: string): string[] => {
  const { text } = truncateInxText(previewText, 8_000, 40);
  if (!text.trim()) return [];
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
};

const asPayload = (data: unknown): any => {
  if (typeof data !== 'string') return data;
  try {
    return JSON.parse(data.trim());
  } catch {
    return null;
  }
};

export const useInxReadFile = () => {
  const [fetcher, cancelRequest] = useFetcher();
  const [lines, setLines] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [capped, setCapped] = useState(false);
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('');
  const [fileBytes, setFileBytes] = useState(0);
  const [loadedBytes, setLoadedBytes] = useState(0);
  const [readMode, setReadMode] = useState<'full' | 'prefix'>('prefix');
  const [note, setNote] = useState('');

  const sessionRef = useRef(0);
  const loadingRef = useRef(false);
  const hasMoreRef = useRef(false);
  const nextOffsetRef = useRef(0);
  const lineCapRef = useRef(INX_MAX_MODAL_LINES);
  const apiSyncedRef = useRef(false);
  const intelRef = useRef<any>(null);
  const companyRef = useRef('');
  const termRef = useRef('');
  const activeSidRef = useRef('');

  hasMoreRef.current = hasMore;

  const fetchPage = useCallback(
    (offset: number) => {
      const intel = intelRef.current;
      const session = sessionRef.current;
      const storageId = String(intel?.storageid || '');
      const bucket = String(intel?.bucket || '');

      if (!storageId || !bucket || companyIdIsNull(companyRef.current)) {
        loadingRef.current = false;
        setLoading(false);
        setHasMore(false);
        return;
      }

      if (offset >= lineCapRef.current) {
        loadingRef.current = false;
        setLoading(false);
        setHasMore(false);
        setCapped(true);
        inxTrace('read:truncated', { sid: storageId, offset, reason: 'line-cap' });
        return;
      }

      const fileSize = Number(intel?.size) || 0;
      const modest = fileSize > 0 && fileSize <= INX_MODEST_FILE_BYTES;
      loadingRef.current = true;
      setLoading(true);
      setError('');
      setLoadedBytes(0);
      inxTrace('read:start', { sid: storageId, bid: bucket, offset, bytes: fileSize });
      let lastProgressPaint = 0;
      const watchdog = window.setTimeout(() => {
        if (session !== sessionRef.current) return;
        sessionRef.current += 1;
        setError('This page timed out.');
        toast.error('This page timed out.');
        setHasMore(false);
        loadingRef.current = false;
        setLoading(false);
        inxTrace('read:timeout', { sid: storageId, offset, message: 'watchdog' });
      }, INX_READ_TIMEOUT_MS + 1_000);

      fetcher('post', {
        body: {
          model: 'modules/inx',
          ac: 'read',
          company_id: companyRef.current,
          sid: storageId,
          bid: bucket,
          systemid: String(intel?.systemid || ''),
          term: termRef.current,
          offset: 0,
          limit: 0,
          filesize: fileSize > 0 ? fileSize : 0,
        },
        requestId: `inx-read-${storageId}`,
        timeout: INX_READ_TIMEOUT_MS,
        responseType: 'text',
        onDownloadProgress: (loaded, total) => {
          if (session !== sessionRef.current) return;
          const now = Date.now();
          const expected = total > 0 ? total : fileSize;
          const finished = expected > 0 && loaded >= expected;
          if (!finished && now - lastProgressPaint < 120) return;
          lastProgressPaint = now;
          setLoadedBytes(loaded);
          if (total > 0) setFileBytes(current => current || total);
        },
      })
        .then(async (response: any) => {
          if (session !== sessionRef.current) return;
          const data = response?.data;
          if (data && typeof data === 'object') {
            const message = String(data?.error?.message || '').toLowerCase().includes('timeout')
              ? 'This page timed out.'
              : 'Could not load these lines.';
            setError(message);
            toast.error(message);
            setHasMore(false);
            inxTrace('read:error', { sid: storageId, offset, reason: 'transport' });
            return;
          }

          const headerMode = String(response?.headers?.['x-inx-mode'] || '');
          const raw = typeof data === 'string' ? data : '';
          const contentType = String(response?.headers?.['content-type'] || '');
          if (contentType.includes('json') && raw.trim().startsWith('{')) {
            const payload = asPayload(raw);
            const message = payload?.info || 'Could not load these lines.';
            setError(message);
            toast.error(message);
            setHasMore(false);
            inxTrace('read:error', { sid: storageId, offset, reason: 'api' });
            return;
          }

          if (!raw) {
            const message = 'IntelX returned no text for this record.';
            setError(message);
            toast.error(message);
            setHasMore(false);
            inxTrace('read:empty', { sid: storageId, offset });
            return;
          }

          const bytesArrived = raw.length;
          setLoadedBytes(bytesArrived);
          const complete = fileSize > 0 ? bytesArrived >= Math.floor(fileSize * 0.95) : headerMode === 'full';
          const full = complete && (headerMode === 'full' || (headerMode === '' && modest));
          const parsed = await inxLineWindowAsync(raw, termRef.current, INX_MAX_MODAL_LINES, () => {
            return session !== sessionRef.current;
          });
          if (session !== sessionRef.current || parsed.lines.length === 0 && !raw) return;
          if (session !== sessionRef.current) return;
          lineCapRef.current = INX_MAX_MODAL_LINES;
          setLines(parsed.lines);
          setFileBytes(fileSize || bytesArrived);
          setLoadedBytes(fileSize || bytesArrived);
          setReadMode(full ? 'full' : 'prefix');
          setNote(
            !complete
              ? 'The download stopped before the file finished. Showing the lines that arrived.'
              : full
                ? parsed.matched
                  ? 'Read the file. Scroll to move through the loaded lines around the match.'
                  : parsed.capped
                    ? 'Read the file. The search is not in it. Showing the start of the file.'
                    : 'Read the whole file. Scroll to move through the loaded lines.'
                : 'This file is larger than 4 MB, so only the start was loaded. IntelX cannot seek to the match.'
          );
          apiSyncedRef.current = true;
          nextOffsetRef.current = parsed.lines.length;
          setHasMore(false);
          setCapped(parsed.capped || !full);
          inxTrace(parsed.capped || !full ? 'read:truncated' : 'read:ok', {
            sid: storageId,
            offset,
            lines: parsed.lines.length,
            more: false,
            bytes: raw.length,
          });
        })
        .catch((requestError: any) => {
          if (session !== sessionRef.current) return;
          const message = String(requestError?.message || '');
          const isTimeout =
            requestError?.code === 'ECONNABORTED' || message.toLowerCase().includes('timeout');
          setError(isTimeout ? 'This page timed out.' : 'Could not load these lines.');
          setHasMore(false);
          inxTrace(isTimeout ? 'read:timeout' : 'read:error', {
            sid: storageId,
            offset,
            message: message || 'unknown',
          });
        })
        .finally(() => {
          window.clearTimeout(watchdog);
          if (session !== sessionRef.current) return;
          loadingRef.current = false;
          setLoading(false);
        });
    },
    [fetcher]
  );

  const readFile = (intel: any, companyID: string, previewText = '', searchTerm = '') => {
    if (!intel?.storageid || !intel?.bucket) {
      toast.error('Missing leak identifiers');
      inxTrace('read:error', { reason: 'missing-id', companyID: companyID || '' });
      return;
    }

    if (activeSidRef.current) cancelRequest(`inx-read-${activeSidRef.current}`);

    sessionRef.current += 1;
    intelRef.current = intel;
    companyRef.current = companyID;
    termRef.current = searchTerm || '';
    activeSidRef.current = String(intel.storageid);
    const fileSize = Number(intel?.size) || 0;
    lineCapRef.current = INX_MAX_MODAL_LINES;
    setFileBytes(fileSize);
    setLoadedBytes(0);
    setReadMode('prefix');
    setNote('');
    apiSyncedRef.current = false;
    nextOffsetRef.current = 0;
    loadingRef.current = true;

    const seeded = splitPreviewLines(previewText);
    setLines(seeded);
    setError('');
    setCapped(false);
    setHasMore(false);
    setLoading(true);
    setFileName(intel.name || '');
    setFileType(intel.bucket || '');
    fetchPage(0);
  };

  const loadMore = useCallback(() => {
    if (loadingRef.current || !hasMoreRef.current) return;
    if (nextOffsetRef.current >= lineCapRef.current) {
      setHasMore(false);
      setCapped(true);
      return;
    }
    fetchPage(nextOffsetRef.current);
  }, [fetchPage]);

  const retry = useCallback(() => {
    if (loadingRef.current) return;
    setError('');
    setHasMore(false);
    hasMoreRef.current = false;
    fetchPage(0);
  }, [fetchPage]);

  return {
    lines,
    loading,
    error,
    hasMore,
    capped,
    fileName,
    fileType,
    fileBytes,
    loadedBytes,
    readMode,
    note,
    readFile,
    loadMore,
    retry,
  };
};
