import { useCallback, useEffect, useRef, useState } from 'react';
import dictionaryUrl from '../assets/ovro-words.txt.gz?url';
import metadata from '../assets/ovro-words.meta.json';
import type { DictionarySearchResult, DictionaryStatus } from './dictionary';

interface PendingRequest {
  resolve: (result: DictionarySearchResult) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export function useWordDictionary() {
  const [status, setStatus] = useState<DictionaryStatus>('loading');
  const [wordCount, setWordCount] = useState(metadata.words);
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const pendingRef = useRef(new Map<number, PendingRequest>());

  useEffect(() => {
    let cancelled = false;
    const worker = new Worker(new URL('./dictionary.worker.ts', import.meta.url), { type: 'module' });
    workerRef.current = worker;

    const rejectPending = (error: Error) => {
      pendingRef.current.forEach((request) => {
        clearTimeout(request.timer);
        request.reject(error);
      });
      pendingRef.current.clear();
    };

    worker.onmessage = (event) => {
      if (cancelled) return;
      const message = event.data;
      if (message.type === 'ready') {
        setWordCount(message.words);
        setStatus('ready');
      } else if (message.type === 'result') {
        const request = pendingRef.current.get(message.id);
        if (!request) return;
        clearTimeout(request.timer);
        pendingRef.current.delete(message.id);
        request.resolve({ words: message.words, total: message.total });
      } else if (message.type === 'error') {
        if (message.id) {
          const request = pendingRef.current.get(message.id);
          if (request) {
            clearTimeout(request.timer);
            pendingRef.current.delete(message.id);
            request.reject(new Error(message.message));
          }
        } else {
          setStatus('error');
          rejectPending(new Error(message.message));
        }
      }
    };

    worker.onerror = () => {
      if (cancelled) return;
      setStatus('error');
      rejectPending(new Error('The Bangla dictionary could not be started.'));
    };

    const load = async () => {
      try {
        let buffer: ArrayBuffer;
        if (window.ovroDesktop?.readAsset) {
          const bytes = await window.ovroDesktop.readAsset(dictionaryUrl);
          buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
        } else {
          const response = await fetch(dictionaryUrl);
          if (!response.ok) throw new Error(`Dictionary download failed (${response.status})`);
          buffer = await response.arrayBuffer();
        }
        if (cancelled) return;
        worker.postMessage({ type: 'load', buffer }, [buffer]);
      } catch {
        if (!cancelled) setStatus('error');
      }
    };
    load();

    return () => {
      cancelled = true;
      worker.terminate();
      workerRef.current = null;
      rejectPending(new Error('Dictionary request cancelled.'));
    };
  }, []);

  const search = useCallback(async (query: string, limit = 6, offset = 0): Promise<DictionarySearchResult> => {
    const worker = workerRef.current;
    if (!worker || status !== 'ready') return { words: [], total: 0 };
    const id = ++requestIdRef.current;

    return new Promise<DictionarySearchResult>((resolve, reject) => {
      const timer = setTimeout(() => {
        pendingRef.current.delete(id);
        reject(new Error('Dictionary search timed out.'));
      }, 5000);
      pendingRef.current.set(id, { resolve, reject, timer });
      worker.postMessage({ type: 'search', id, query, limit, offset });
    });
  }, [status]);

  return { status, wordCount, search };
}
