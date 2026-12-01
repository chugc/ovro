import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookA, Database, LoaderCircle, Search, ShieldCheck, X } from 'lucide-react';
import type { DictionarySearchResult, DictionaryStatus } from '../lib/dictionary';
import { convertPhonetic } from '../lib/phonetic';

interface DictionaryViewProps {
  status: DictionaryStatus;
  wordCount: number;
  search: (query: string, limit?: number, offset?: number) => Promise<DictionarySearchResult>;
  onBack: () => void;
  onSelect: (word: string) => void;
}

const PAGE_SIZE = 60;

export default function DictionaryView({ status, wordCount, search, onBack, onSelect }: DictionaryViewProps) {
  const [query, setQuery] = useState('');
  const [words, setWords] = useState<string[]>([]);
  const [total, setTotal] = useState(wordCount);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [canLoadMore, setCanLoadMore] = useState(true);
  const requestRef = useRef(0);

  const banglaQuery = useMemo(() => {
    const trimmed = query.trim();
    return /^[A-Za-z.'? -]+$/.test(trimmed) ? convertPhonetic(trimmed) : trimmed;
  }, [query]);

  useEffect(() => {
    if (status !== 'ready') return;
    const requestId = ++requestRef.current;
    setLoading(true);
    setCanLoadMore(true);
    const timer = setTimeout(() => {
      search(banglaQuery, PAGE_SIZE, 0)
        .then((result) => {
          if (requestRef.current !== requestId) return;
          setWords(result.words);
          setTotal(result.total);
          setCanLoadMore(result.words.length < result.total && result.words.length === PAGE_SIZE);
          setLoading(false);
        })
        .catch(() => {
          if (requestRef.current === requestId) setLoading(false);
        });
    }, 140);
    return () => clearTimeout(timer);
  }, [banglaQuery, search, status]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const result = await search(banglaQuery, PAGE_SIZE, words.length);
      setWords((previous) => [...previous, ...result.words.filter((word) => !previous.includes(word))]);
      setCanLoadMore(result.words.length === PAGE_SIZE && words.length + result.words.length < result.total);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="subpage dictionary-page">
      <button className="back-link" onClick={onBack}><ArrowLeft size={16} /> Back to keyboard</button>
      <div className="subpage-heading guide-heading dictionary-heading">
        <div>
          <div className="eyebrow"><BookA size={15} /> The Ovro word library</div>
          <h1>A word for <span>every thought.</span></h1>
          <p>Search the complete offline collection in Bangla or Banglish.</p>
        </div>
        <div className="guide-search dictionary-search">
          <Search size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try porikkha or পরীক্ষা…"
            aria-label="Search the Bangla word library"
            autoComplete="off"
            spellCheck={false}
          />
          {query && <button onClick={() => setQuery('')} aria-label="Clear dictionary search"><X size={16} /></button>}
        </div>
      </div>

      <div className="dictionary-stats">
        <div><span className="dictionary-stat-icon"><Database size={19} /></span><span><strong>{wordCount.toLocaleString('en-US')}</strong><small>unique Bangla words</small></span></div>
        <div><span className="dictionary-stat-icon green"><ShieldCheck size={19} /></span><span><strong>Open & offline</strong><small>OpenBangla + BengaliDictionary · GPL-3.0</small></span></div>
        <div className="dictionary-search-summary">
          <span>{status === 'loading' ? 'Preparing your library…' : status === 'error' ? 'Library unavailable' : query ? `${total.toLocaleString('en-US')} matches` : 'Popular & useful words'}</span>
          {status === 'loading' && <LoaderCircle size={16} className="spin" />}
          {status === 'ready' && <span className="ready-badge"><span className="status-dot" /> Ready</span>}
        </div>
      </div>

      {!query && status === 'ready' && (
        <div className="dictionary-example-searches">
          <span>Try searching</span>
          {['porikkha', 'bhalobasha', 'bangladesh', 'dhonnobad'].map((example) => (
            <button key={example} onClick={() => setQuery(example)}>{example}</button>
          ))}
        </div>
      )}

      {query && banglaQuery !== query.trim() && (
        <div className="phonetic-search-note">Showing words for <strong>{banglaQuery}</strong> from <code>{query.trim()}</code></div>
      )}

      {status === 'error' ? (
        <div className="empty-search"><Database size={28} /><h3>The library could not be loaded</h3><p>Phonetic typing and its built-in dictionary still work. Reload the app to try the full collection again.</p></div>
      ) : loading ? (
        <div className="dictionary-grid" aria-label="Loading dictionary">
          {Array.from({ length: 18 }, (_, index) => <div className="dictionary-word skeleton" key={index}><span /></div>)}
        </div>
      ) : words.length ? (
        <>
          <section className="dictionary-grid" aria-label="Bangla dictionary results">
            {words.map((word, index) => (
              <button className="dictionary-word" key={`${word}-${index}`} onClick={() => onSelect(word)} title={`Insert ${word} into your note`}>
                <span>{word}</span><ArrowRight size={14} />
              </button>
            ))}
          </section>
          <div className="dictionary-results-footer">
            <span>Showing {words.length.toLocaleString('en-US')} of {total.toLocaleString('en-US')} words</span>
            {canLoadMore && <button className="button secondary" onClick={loadMore} disabled={loadingMore}>{loadingMore ? <LoaderCircle size={15} className="spin" /> : <ArrowRight size={15} />} {loadingMore ? 'Loading…' : 'Show more words'}</button>}
          </div>
        </>
      ) : (
        <div className="empty-search"><Search size={28} /><h3>No words found</h3><p>Try a shorter spelling, a different phonetic form, or search directly in Bangla.</p><button className="button secondary" onClick={() => setQuery('')}>Browse popular words</button></div>
      )}

      <div className="dictionary-attribution">
        <ShieldCheck size={15} />
        <span>Built from the GPL-3.0 word collections of OpenBangla Keyboard and Minhas Kamal’s BengaliDictionary. Desh Keyboard’s proprietary data is not copied.</span>
      </div>
    </div>
  );
}
