import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookA,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Copy,
  Download,
  FileText,
  GraduationCap,
  HardDriveDownload,
  HelpCircle,
  Keyboard as KeyboardIcon,
  Lightbulb,
  Menu,
  MonitorDown,
  Moon,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Type,
  WandSparkles,
  X,
  Zap,
} from 'lucide-react';
import DictionaryView from './components/DictionaryView';
import DownloadsView from './components/DownloadsView';
import Keyboard from './components/Keyboard';
import Logo from './components/Logo';
import Modal from './components/Modal';
import StudioView from './components/StudioView';
import Toggle from './components/Toggle';
import { GUIDE_ENTRIES, PRACTICE_WORDS, QUICK_PHRASES } from './lib/data';
import {
  convertPhonetic,
  countCharacters,
  countWords,
  getCurrentLatinWord,
  getSuggestions,
  OVRO_DICTIONARY,
} from './lib/phonetic';
import { useWordDictionary } from './lib/useWordDictionary';
import { getNextWordSuggestions } from './lib/prediction';

interface Note {
  id: string;
  title: string;
  text: string;
  updatedAt: number;
}

interface AppSettings {
  theme: 'light' | 'dark';
  fontSize: number;
  keySound: boolean;
  showKeyboard: boolean;
  banglaDigits: boolean;
  banglaFullStop: boolean;
  smartPredictions: boolean;
}

interface WordRange {
  start: number;
  end: number;
  raw: string;
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type View = 'write' | 'practice' | 'guide' | 'dictionary';
type ModalName = 'settings' | 'notes' | 'clear' | 'install' | 'shortcuts' | 'downloads' | 'studio' | 'guide' | null;

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  fontSize: 23,
  keySound: false,
  showKeyboard: true,
  banglaDigits: true,
  banglaFullStop: true,
  smartPredictions: true,
};

function makeId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `note-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function createBlankNote(): Note {
  return { id: makeId(), title: 'Untitled note', text: '', updatedAt: Date.now() };
}

function createWelcomeNote(): Note {
  return {
    id: makeId(),
    title: 'Welcome to Ovro',
    text: convertPhonetic('ami banglay gan gai.'),
    updatedAt: Date.now(),
  };
}

function loadNotes(): Note[] {
  try {
    const stored = localStorage.getItem('ovro-notes');
    if (stored) {
      const parsed = JSON.parse(stored) as Note[];
      if (Array.isArray(parsed) && parsed.length && parsed.every((note) => note.id && typeof note.text === 'string')) {
        return parsed;
      }
    }
  } catch {
    // A fresh note is used if local storage is unavailable or malformed.
  }
  return [createWelcomeNote()];
}

function loadSettings(): AppSettings {
  try {
    const stored = localStorage.getItem('ovro-settings');
    if (stored) return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
  } catch {
    // Defaults keep the app usable when storage is restricted.
  }
  return DEFAULT_SETTINGS;
}

function relativeTime(timestamp: number) {
  const minutes = Math.floor((Date.now() - timestamp) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'Yesterday' : `${days}d ago`;
}

function App() {
  const [notes, setNotes] = useState<Note[]>(loadNotes);
  const [activeId, setActiveId] = useState(() => {
    const stored = localStorage.getItem('ovro-active-note');
    return stored && notes.some((note) => note.id === stored) ? stored : notes[0].id;
  });
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [view, setView] = useState<View>(() => {
    const requested = new URLSearchParams(window.location.search).get('view');
    return requested === 'practice' || requested === 'guide' || requested === 'dictionary' ? requested : 'write';
  });
  const [modal, setModal] = useState<ModalName>(null);
  const [mode, setMode] = useState<'bangla' | 'english'>('bangla');
  const [saveState, setSaveState] = useState<'saving' | 'saved'>('saved');
  const [toast, setToast] = useState('');
  const [activeWord, setActiveWord] = useState<WordRange | null>(null);
  const [dictionarySuggestions, setDictionarySuggestions] = useState<string[]>([]);
  const [shift, setShift] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [pressedKey, setPressedKey] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(() => Boolean(window.ovroDesktop) || window.matchMedia('(display-mode: standalone)').matches);
  const [guideSearch, setGuideSearch] = useState('');
  const [guideCategory, setGuideCategory] = useState('All');
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [practiceInput, setPracticeInput] = useState('');
  const [practiceStatus, setPracticeStatus] = useState<'idle' | 'correct' | 'try-again'>('idle');

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const sessionRef = useRef<WordRange | null>(null);
  const pendingCaretRef = useRef<number | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const launchHandledRef = useRef(false);
  const { status: dictionaryStatus, wordCount, search: searchDictionary } = useWordDictionary();

  const activeNote = notes.find((note) => note.id === activeId) ?? notes[0];
  const text = activeNote.text;
  const phoneticOptions = useMemo(
    () => ({ banglaDigits: settings.banglaDigits, banglaFullStop: settings.banglaFullStop }),
    [settings.banglaDigits, settings.banglaFullStop],
  );
  const localSuggestions = useMemo(() => getSuggestions(activeWord?.raw ?? ''), [activeWord?.raw]);
  const nextWordSuggestions = useMemo(
    () => mode === 'bangla' && settings.smartPredictions ? getNextWordSuggestions(text, notes) : [],
    [mode, notes, settings.smartPredictions, text],
  );
  const suggestions = useMemo(() => {
    const raw = activeWord?.raw ?? '';
    if (!dictionarySuggestions.length) return localSuggestions;
    const canonical = OVRO_DICTIONARY[raw.toLowerCase()];
    const merged = canonical ? [{ text: canonical, roman: raw }] : [];
    const add = (text: string, roman: string) => {
      if (!merged.some((item) => item.text === text)) merged.push({ text, roman });
    };
    dictionarySuggestions.forEach((word) => add(word, raw));
    localSuggestions.forEach((item) => add(item.text, item.roman));
    return merged.slice(0, 6);
  }, [activeWord?.raw, dictionarySuggestions, localSuggestions]);
  const recentNotes = useMemo(() => [...notes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3), [notes]);
  const currentPractice = PRACTICE_WORDS[practiceIndex];
  const practicePreview = convertPhonetic(practiceInput, phoneticOptions);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((previous) => ({ ...previous, ...patch }));
  }, []);

  const updateActiveNote = useCallback((patch: Partial<Pick<Note, 'text' | 'title'>>) => {
    setNotes((previous) => previous.map((note) => (
      note.id === activeId ? { ...note, ...patch, updatedAt: Date.now() } : note
    )));
  }, [activeId]);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = setTimeout(() => setToast(''), 2800);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.style.colorScheme = settings.theme;
    try {
      localStorage.setItem('ovro-settings', JSON.stringify(settings));
    } catch {
      // Preferences still apply for this session when storage is unavailable.
    }
  }, [settings]);

  useEffect(() => {
    setSaveState('saving');
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('ovro-notes', JSON.stringify(notes));
        localStorage.setItem('ovro-active-note', activeId);
        setSaveState('saved');
      } catch {
        setSaveState('saved');
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [notes, activeId]);

  useEffect(() => {
    setDictionarySuggestions([]);
    const raw = activeWord?.raw ?? '';
    if (raw.length < 2 || dictionaryStatus !== 'ready') return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchDictionary(convertPhonetic(raw, phoneticOptions), 6, 0)
        .then((result) => {
          if (!cancelled) setDictionarySuggestions(result.words);
        })
        .catch(() => {
          if (!cancelled) setDictionarySuggestions([]);
        });
    }, 55);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeWord?.raw, dictionaryStatus, phoneticOptions, searchDictionary]);

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      showToast('Ovro is installed and ready to use');
    };
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, [showToast]);

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    if (pressedTimerRef.current) clearTimeout(pressedTimerRef.current);
    audioContextRef.current?.close().catch(() => undefined);
  }, []);

  useLayoutEffect(() => {
    if (pendingCaretRef.current !== null && textareaRef.current) {
      const caret = Math.min(pendingCaretRef.current, textareaRef.current.value.length);
      textareaRef.current.setSelectionRange(caret, caret);
      pendingCaretRef.current = null;
    }
  }, [text, activeId]);

  const playKeySound = useCallback(() => {
    if (!settings.keySound) return;
    try {
      const AudioContextClass = window.AudioContext;
      const context = audioContextRef.current ?? new AudioContextClass();
      audioContextRef.current = context;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(520, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(340, context.currentTime + 0.025);
      gain.gain.setValueAtTime(0.025, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.03);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.03);
    } catch {
      // Sound is optional; typing remains fully functional without Web Audio.
    }
  }, [settings.keySound]);

  const flashKey = useCallback((key: string) => {
    if (pressedTimerRef.current) clearTimeout(pressedTimerRef.current);
    setPressedKey(key);
    pressedTimerRef.current = setTimeout(() => setPressedKey(''), 100);
  }, []);

  const setEditorCaret = (caret: number) => {
    pendingCaretRef.current = caret;
  };

  const resetWordSession = () => {
    sessionRef.current = null;
    setActiveWord(null);
  };

  const insertPlainText = useCallback((value: string, keepSuggestions = false) => {
    const textarea = textareaRef.current;
    const start = textarea?.selectionStart ?? text.length;
    const end = textarea?.selectionEnd ?? start;
    const next = text.slice(0, start) + value + text.slice(end);
    sessionRef.current = null;
    if (!keepSuggestions) setActiveWord(null);
    updateActiveNote({ text: next });
    setEditorCaret(start + value.length);
    textarea?.focus();
  }, [text, updateActiveNote]);

  const insertRoman = useCallback((roman: string) => {
    playKeySound();
    flashKey(roman);
    setShift(false);
    if (!/^[A-Za-z]+$/.test(roman) || mode === 'english') {
      insertPlainText(mode === 'bangla' ? convertPhonetic(roman, phoneticOptions) : roman);
      return;
    }

    const textarea = textareaRef.current;
    const caret = textarea?.selectionStart ?? text.length;
    const selectionEnd = textarea?.selectionEnd ?? caret;
    const session = sessionRef.current;
    let range: WordRange;

    if (session && caret === session.end && caret === selectionEnd) {
      range = { start: session.start, raw: session.raw + roman, end: session.end };
    } else {
      range = { start: caret, raw: roman, end: selectionEnd };
    }

    const output = convertPhonetic(range.raw, phoneticOptions);
    const next = text.slice(0, range.start) + output + text.slice(range.end);
    const nextRange = { start: range.start, end: range.start + output.length, raw: range.raw };
    sessionRef.current = nextRange;
    setActiveWord(nextRange);
    updateActiveNote({ text: next });
    setEditorCaret(nextRange.end);
    textarea?.focus();
  }, [flashKey, insertPlainText, mode, phoneticOptions, playKeySound, text, updateActiveNote]);

  const deleteBackward = useCallback(() => {
    playKeySound();
    flashKey('Backspace');
    const textarea = textareaRef.current;
    const caret = textarea?.selectionStart ?? text.length;
    const selectionEnd = textarea?.selectionEnd ?? caret;
    const session = sessionRef.current;

    if (session && caret === session.end && caret === selectionEnd) {
      const raw = session.raw.slice(0, -1);
      const output = convertPhonetic(raw, phoneticOptions);
      const next = text.slice(0, session.start) + output + text.slice(session.end);
      const nextRange = raw ? { start: session.start, end: session.start + output.length, raw } : null;
      sessionRef.current = nextRange;
      setActiveWord(nextRange);
      updateActiveNote({ text: next });
      setEditorCaret(session.start + output.length);
      textarea?.focus();
      return;
    }

    if (caret !== selectionEnd) {
      updateActiveNote({ text: text.slice(0, caret) + text.slice(selectionEnd) });
      setEditorCaret(caret);
    } else if (caret > 0) {
      const previousCharacter = Array.from(text.slice(0, caret)).pop() ?? '';
      const deleteFrom = caret - previousCharacter.length;
      updateActiveNote({ text: text.slice(0, deleteFrom) + text.slice(caret) });
      setEditorCaret(deleteFrom);
    }
    resetWordSession();
    textarea?.focus();
  }, [flashKey, phoneticOptions, playKeySound, text, updateActiveNote]);

  const handleEditorChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const input = event.target.value;
    const caret = event.target.selectionStart;
    const nativeEvent = event.nativeEvent as InputEvent;
    const inputType = nativeEvent.inputType ?? '';
    const data = nativeEvent.data ?? '';
    const session = sessionRef.current;
    playKeySound();

    if (mode === 'english') {
      resetWordSession();
      updateActiveNote({ text: input });
      return;
    }

    if (session && inputType === 'insertText' && /^[A-Za-z]+$/.test(data)) {
      const expected = text.slice(0, session.end) + data + text.slice(session.end);
      if (input === expected) {
        const raw = session.raw + data;
        const output = convertPhonetic(raw, phoneticOptions);
        const next = text.slice(0, session.start) + output + text.slice(session.end);
        const nextRange = { start: session.start, end: session.start + output.length, raw };
        sessionRef.current = nextRange;
        setActiveWord(nextRange);
        updateActiveNote({ text: next });
        setEditorCaret(nextRange.end);
        return;
      }
    }

    if (session && inputType === 'deleteContentBackward' && caret >= session.start && caret < session.end) {
      const raw = session.raw.slice(0, -1);
      const output = convertPhonetic(raw, phoneticOptions);
      const next = text.slice(0, session.start) + output + text.slice(session.end);
      const nextRange = raw ? { start: session.start, end: session.start + output.length, raw } : null;
      sessionRef.current = nextRange;
      setActiveWord(nextRange);
      updateActiveNote({ text: next });
      setEditorCaret(session.start + output.length);
      return;
    }

    const raw = getCurrentLatinWord(input, caret);
    if (raw && inputType.startsWith('insert')) {
      const start = caret - raw.length;
      const output = convertPhonetic(raw, phoneticOptions);
      const next = input.slice(0, start) + output + input.slice(caret);
      const nextRange = { start, end: start + output.length, raw };
      sessionRef.current = nextRange;
      setActiveWord(nextRange);
      updateActiveNote({ text: next });
      setEditorCaret(nextRange.end);
      return;
    }

    const next = convertPhonetic(input, phoneticOptions);
    const nextCaret = convertPhonetic(input.slice(0, caret), phoneticOptions).length;
    sessionRef.current = null;
    if (!(session && /^[\s.,!?;:'")]+$/.test(data))) setActiveWord(null);
    updateActiveNote({ text: next });
    setEditorCaret(nextCaret);
  };

  const applyNextWordSuggestion = (word: string) => {
    insertPlainText(`${word} `, true);
    showToast(`Added “${word}”`);
  };

  const applySuggestion = (suggestion: { text: string; roman: string }) => {
    if (!activeWord) return;
    const next = text.slice(0, activeWord.start) + suggestion.text + text.slice(activeWord.end);
    const nextRange = {
      start: activeWord.start,
      end: activeWord.start + suggestion.text.length,
      raw: suggestion.roman,
    };
    sessionRef.current = null;
    setActiveWord(nextRange);
    updateActiveNote({ text: next });
    setEditorCaret(nextRange.end);
    textareaRef.current?.focus();
    showToast('Suggestion applied');
  };

  const insertPhrase = (roman: string) => {
    const phrase = convertPhonetic(roman, phoneticOptions);
    const textarea = textareaRef.current;
    const caret = textarea?.selectionStart ?? text.length;
    const prefix = caret > 0 && !/\s/.test(text[caret - 1]) ? ' ' : '';
    insertPlainText(prefix + phrase);
    setView('write');
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const createNote = useCallback(() => {
    const note = createBlankNote();
    setNotes((previous) => [note, ...previous]);
    setActiveId(note.id);
    setView('write');
    setModal(null);
    setMobileMenu(false);
    resetWordSession();
    setTimeout(() => titleInputRef.current?.select(), 60);
  }, []);

  useEffect(() => {
    if (launchHandledRef.current) return;
    launchHandledRef.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'new') createNote();
    if (params.has('action') || params.has('view')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [createNote]);

  const openNote = (id: string) => {
    setActiveId(id);
    setView('write');
    setModal(null);
    setMobileMenu(false);
    resetWordSession();
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const deleteNote = (id: string) => {
    const remaining = notes.filter((note) => note.id !== id);
    if (!remaining.length) {
      const blank = createBlankNote();
      setNotes([blank]);
      setActiveId(blank.id);
    } else {
      setNotes(remaining);
      if (id === activeId) setActiveId(remaining[0].id);
    }
    resetWordSession();
    showToast('Note deleted');
  };

  const copyText = useCallback(async () => {
    if (!text) {
      showToast('Write something first');
      return;
    }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        helper.remove();
      }
      showToast('Bangla text copied to clipboard');
    } catch {
      showToast('Select the text and press Ctrl+C to copy');
    }
  }, [showToast, text]);

  const downloadText = useCallback(async () => {
    if (!text) {
      showToast('Write something first');
      return;
    }
    if (window.ovroDesktop?.saveText) {
      try {
        const result = await window.ovroDesktop.saveText(text, activeNote.title);
        if (!result.canceled) showToast(`Saved ${result.path?.split(/[\\/]/).pop() ?? 'your note'}`);
      } catch {
        showToast('The note could not be saved. Please try again.');
      }
      return;
    }
    const blob = new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeNote.title.trim().replace(/[^a-zA-Z0-9\u0980-\u09FF-_ ]/g, '').slice(0, 60) || 'ovro-note'}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Your note has been downloaded');
  }, [activeNote.title, showToast, text]);

  const handleInstall = useCallback(async () => {
    if (!installPrompt) {
      setModal('install');
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') setInstallPrompt(null);
  }, [installPrompt]);

  const toggleMode = useCallback(() => {
    setMode((previous) => previous === 'bangla' ? 'english' : 'bangla');
    resetWordSession();
  }, []);

  useEffect(() => {
    const handleShortcuts = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === 'm') {
        event.preventDefault();
        toggleMode();
      } else if (key === 'k') {
        event.preventDefault();
        setView('write');
        setTimeout(() => textareaRef.current?.focus(), 30);
      } else if (key === 's') {
        event.preventDefault();
        localStorage.setItem('ovro-notes', JSON.stringify(notes));
        setSaveState('saved');
        showToast('All notes saved on this device');
      } else if (event.key === 'Enter') {
        event.preventDefault();
        copyText();
      }
    };
    window.addEventListener('keydown', handleShortcuts);
    return () => window.removeEventListener('keydown', handleShortcuts);
  }, [copyText, notes, showToast, toggleMode]);

  useEffect(() => {
    const dispose = window.ovroDesktop?.onAction((action) => {
      if (action === 'new-note') createNote();
      else if (action === 'save-text') downloadText();
      else if (action === 'copy-text') copyText();
      else if (action === 'toggle-language') toggleMode();
      else if (action === 'open-dictionary') setView('dictionary');
      else if (action === 'open-guide') setView('guide');
    });
    return () => dispose?.();
  }, [copyText, createNote, downloadText, toggleMode]);

  const checkPractice = () => {
    const isCorrect = practicePreview.trim() === currentPractice.bangla;
    setPracticeStatus(isCorrect ? 'correct' : 'try-again');
  };

  const nextPractice = () => {
    setPracticeIndex((previous) => (previous + 1) % PRACTICE_WORDS.length);
    setPracticeInput('');
    setPracticeStatus('idle');
  };

  const filteredGuide = GUIDE_ENTRIES.filter((entry) => {
    const inCategory = guideCategory === 'All' || entry.category === guideCategory;
    const query = guideSearch.toLowerCase().trim();
    const matches = !query || `${entry.roman} ${entry.bangla} ${entry.note ?? ''}`.toLowerCase().includes(query);
    return inCategory && matches;
  });

  const renderWriteView = () => (
    <>
      <div className="hero-row">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14} /> Bangla, made effortless</div>
          <h1>Type in English. <span>Write in Bangla.</span></h1>
          <p>No new layout to learn. Just type the way Bangla sounds.</p>
        </div>
        <div className="hero-actions">
          <div className="privacy-note"><ShieldCheck size={17} /><span>Private by design<small>Everything stays on your device</small></span></div>
          <button className="button secondary new-note-button" onClick={createNote}><Plus size={17} /> New note</button>
        </div>
      </div>

      <div className="workspace-grid">
        <div className="writing-column">
          <section className="editor-card">
            <div className="note-header">
              <span className="note-icon"><FileText size={18} /></span>
              <input
                ref={titleInputRef}
                className="note-title-input"
                value={activeNote.title}
                onChange={(event) => updateActiveNote({ title: event.target.value })}
                aria-label="Note title"
                placeholder="Untitled note"
              />
              <span className={`save-status ${saveState}`}>
                {saveState === 'saved' ? <Check size={13} /> : <span className="saving-spinner" />}
                {saveState === 'saved' ? 'Saved' : 'Saving'}
              </span>
              <button className="icon-button subtle desktop-only" onClick={() => setModal('notes')} aria-label="Open my notes" title="My notes">
                <MoreHorizontal size={19} />
              </button>
            </div>

            <div className="editor-toolbar">
              <div className="language-switch" aria-label="Typing language">
                <button className={mode === 'english' ? 'active' : ''} onClick={() => mode !== 'english' && toggleMode()}>
                  <Type size={14} /> English
                </button>
                <button className={mode === 'bangla' ? 'active' : ''} onClick={() => mode !== 'bangla' && toggleMode()}>
                  <span className="bangla-symbol">অ</span> বাংলা
                </button>
              </div>
              <div className="toolbar-right">
                <span className="engine-label"><span className="status-dot" /> Avro Phonetic</span>
                <span className="toolbar-divider" />
                <button className={`icon-button subtle ${settings.showKeyboard ? 'selected' : ''}`} onClick={() => updateSettings({ showKeyboard: !settings.showKeyboard })} aria-label="Toggle on-screen keyboard" title="Toggle keyboard">
                  <KeyboardIcon size={18} />
                </button>
                <button className="icon-button subtle" onClick={() => setModal('settings')} aria-label="Open settings" title="Settings">
                  <Settings2 size={17} />
                </button>
              </div>
            </div>

            <div className="textarea-wrap">
              <textarea
                ref={textareaRef}
                value={text}
                onChange={handleEditorChange}
                onKeyDown={(event) => {
                  if (event.key === 'Tab' && mode === 'bangla' && activeWord && suggestions.length) {
                    event.preventDefault();
                    applySuggestion(suggestions[0]);
                    return;
                  }
                  if (event.key === 'Tab' && mode === 'bangla' && !activeWord && nextWordSuggestions.length && event.currentTarget.selectionStart === text.length) {
                    event.preventDefault();
                    applyNextWordSuggestion(nextWordSuggestions[0]);
                    return;
                  }
                  flashKey(event.key);
                  if (event.key === 'Shift') setShift(true);
                  if (event.getModifierState) setCapsLock(event.getModifierState('CapsLock'));
                }}
                onKeyUp={(event) => {
                  if (event.key === 'Shift') setShift(false);
                }}
                onClick={(event) => {
                  const session = sessionRef.current;
                  const caret = event.currentTarget.selectionStart;
                  if (!session || caret < session.start || caret > session.end) resetWordSession();
                }}
                style={{ fontSize: `${settings.fontSize}px` }}
                className={`bangla-editor ${mode === 'english' ? 'english-mode' : ''}`}
                placeholder={mode === 'bangla' ? 'Start typing in Banglish…\n\nTry:  amar sonar bangla' : 'Type in English…'}
                aria-label="Bangla text editor"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
              {!text && mode === 'bangla' && (
                <button className="example-button" onClick={() => insertPhrase('ami banglay gan gai.')}>
                  <WandSparkles size={14} /> Insert an example
                </button>
              )}
              <span className="editor-language-hint">{mode === 'bangla' ? 'EN → অ' : 'EN'}</span>
            </div>

            <div className="suggestion-bar">
              <div className="suggestion-label">
                {activeWord || nextWordSuggestions.length ? <WandSparkles size={15} /> : <Zap size={15} />}
                <span>{activeWord ? 'Suggestions' : nextWordSuggestions.length ? 'Next words' : 'Quick words'}</span>
              </div>
              <div className="suggestion-list">
                {activeWord ? (
                  suggestions.length ? suggestions.map((suggestion, index) => (
                    <button key={`${suggestion.roman}-${suggestion.text}`} className={`suggestion-chip ${index === 0 ? 'primary' : ''}`} onClick={() => applySuggestion(suggestion)}>
                      <span>{suggestion.text}</span><small>{suggestion.roman}</small>
                    </button>
                  )) : <span className="no-suggestions">Keep typing — we’re listening</span>
                ) : nextWordSuggestions.length ? (
                  nextWordSuggestions.map((word, index) => (
                    <button key={word} className={`suggestion-chip ${index === 0 ? 'primary' : ''}`} onClick={() => applyNextWordSuggestion(word)} title="Add this predicted next word">
                      <span>{word}</span><small>পরের শব্দ</small>
                    </button>
                  ))
                ) : (
                  QUICK_PHRASES.slice(0, 4).map((phrase) => (
                    <button key={phrase.roman} className="suggestion-chip" onClick={() => insertPhrase(phrase.roman)}>
                      <span>{phrase.bangla}</span><small>{phrase.roman}</small>
                    </button>
                  ))
                )}
              </div>
              {dictionaryStatus === 'ready' && <button className="dictionary-inline-badge" onClick={() => setView('dictionary')} title="Open the complete Bangla word library"><BookA size={12} /> {Math.round(wordCount / 1000)}K words</button>}
              {(activeWord || nextWordSuggestions.length > 0) && <span className="suggestion-shortcut">Tab <ChevronRight size={12} /></span>}
            </div>

            <div className="editor-footer">
              <div className="document-stats">
                <span><strong>{countWords(text)}</strong> words</span>
                <i />
                <span><strong>{countCharacters(text)}</strong> characters</span>
              </div>
              <div className="editor-actions">
                <button className="text-action clear-action" onClick={() => text && setModal('clear')} disabled={!text}><Trash2 size={15} /> Clear</button>
                <button className="text-action" onClick={downloadText}><Download size={15} /> <span className="action-label">Download</span></button>
                <button className="button primary copy-button" onClick={copyText}><Copy size={16} /> Copy text</button>
              </div>
            </div>
          </section>

          {settings.showKeyboard ? (
            <Keyboard
              shift={shift}
              capsLock={capsLock}
              pressedKey={pressedKey}
              mode={mode}
              onShift={() => setShift((previous) => !previous)}
              onCapsLock={() => { setCapsLock((previous) => !previous); setShift(false); }}
              onKey={insertRoman}
              onBackspace={deleteBackward}
              onSpace={() => insertPlainText(' ', true)}
              onEnter={() => insertPlainText('\n')}
              onToggleMode={toggleMode}
              onHide={() => updateSettings({ showKeyboard: false })}
            />
          ) : (
            <button className="show-keyboard-button" onClick={() => updateSettings({ showKeyboard: true })}>
              <KeyboardIcon size={18} /><span>Show on-screen keyboard</span><ChevronDown size={17} />
            </button>
          )}
        </div>

        <aside className="sidebar">
          <section className="side-card quick-start-card">
            <div className="side-card-heading">
              <span className="small-icon-tile amber"><Lightbulb size={17} /></span>
              <div><h2>A little phonetic magic</h2><p>Tap a word to try it</p></div>
            </div>
            <div className="phonetic-examples">
              {QUICK_PHRASES.slice(0, 4).map((phrase) => (
                <button key={phrase.roman} onClick={() => insertPhrase(phrase.roman)}>
                  <span className="roman-example">{phrase.roman}</span>
                  <ArrowRight size={14} />
                  <span className="bangla-example">{phrase.bangla}</span>
                  <Plus size={14} className="example-plus" />
                </button>
              ))}
            </div>
            <div className="side-card-links"><button className="inline-link" onClick={() => setView('guide')}>Phonetic guide <ArrowRight size={14} /></button><button className="inline-link" onClick={() => setView('dictionary')}>{Math.round(wordCount / 1000)}K words <ArrowRight size={14} /></button></div>
          </section>

          <section className="side-card recent-card">
            <div className="side-title-row"><h2>Recent notes</h2><button onClick={() => setModal('notes')}>View all</button></div>
            <div className="recent-note-list">
              {recentNotes.map((note) => (
                <button key={note.id} className={`recent-note ${note.id === activeId ? 'current' : ''}`} onClick={() => openNote(note.id)}>
                  <span className="recent-note-icon"><FileText size={16} /></span>
                  <span className="recent-note-copy">
                    <strong>{note.title || 'Untitled note'}</strong>
                    <span>{note.text || 'Empty note'}</span>
                    <small><Clock3 size={11} /> {relativeTime(note.updatedAt)}</small>
                  </span>
                  <ChevronRight size={15} className="recent-chevron" />
                </button>
              ))}
            </div>
            <button className="new-note-subtle" onClick={createNote}><Plus size={15} /> Create a new note</button>
          </section>

          <section className="shortcut-card">
            <div className="shortcut-card-title"><span><Zap size={16} /></span><h2>Move a little faster</h2></div>
            <p>A few shortcuts to keep your flow.</p>
            <div className="shortcut-row"><span>Switch language</span><span><kbd>Ctrl</kbd><b>+</b><kbd>M</kbd></span></div>
            <div className="shortcut-row"><span>Copy your text</span><span><kbd>Ctrl</kbd><b>+</b><kbd>↵</kbd></span></div>
            <button onClick={() => setModal('shortcuts')}>See all shortcuts <ArrowRight size={14} /></button>
          </section>
        </aside>
      </div>
    </>
  );

  const renderPracticeView = () => (
    <div className="subpage practice-page">
      <button className="back-link" onClick={() => setView('write')}><ArrowLeft size={16} /> Back to keyboard</button>
      <div className="subpage-heading">
        <div className="eyebrow"><GraduationCap size={15} /> A little practice goes a long way</div>
        <h1>Find your <span>Bangla flow.</span></h1>
        <p>Type the Roman spelling and watch each word come alive.</p>
      </div>
      <div className="practice-layout">
        <section className="practice-card">
          <div className="practice-progress-row">
            <span>Word {practiceIndex + 1} of {PRACTICE_WORDS.length}</span>
            <span>{Math.round(((practiceIndex + (practiceStatus === 'correct' ? 1 : 0)) / PRACTICE_WORDS.length) * 100)}% complete</span>
          </div>
          <div className="progress-track"><span style={{ width: `${((practiceIndex + (practiceStatus === 'correct' ? 1 : 0)) / PRACTICE_WORDS.length) * 100}%` }} /></div>
          <div className="practice-prompt">
            <span className="practice-label">HOW DO YOU WRITE</span>
            <h2>{currentPractice.english}</h2>
            <p>in Bangla?</p>
          </div>
          <div className={`practice-preview ${practiceStatus}`}>
            <span>{practicePreview || 'আপনার লেখা এখানে দেখুন'}</span>
            {practiceStatus === 'correct' && <CheckCircle2 size={24} />}
          </div>
          <label className="practice-input-label" htmlFor="practice-input">Type the phonetic spelling</label>
          <div className="practice-input-row">
            <input
              id="practice-input"
              value={practiceInput}
              onChange={(event) => { setPracticeInput(event.target.value); setPracticeStatus('idle'); }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') practiceStatus === 'correct' ? nextPractice() : checkPractice();
              }}
              placeholder="e.g. ami"
              autoComplete="off"
              spellCheck={false}
            />
            {practiceStatus === 'correct' ? (
              <button className="button primary" onClick={nextPractice}>Next word <ArrowRight size={16} /></button>
            ) : (
              <button className="button primary" onClick={checkPractice} disabled={!practiceInput.trim()}>Check answer <Check size={16} /></button>
            )}
          </div>
          <div className={`practice-feedback ${practiceStatus}`}>
            {practiceStatus === 'correct' ? (
              <><CheckCircle2 size={16} /> Exactly right. Beautiful typing!</>
            ) : practiceStatus === 'try-again' ? (
              <><RotateCcw size={15} /> Almost there. Hint: {currentPractice.hint}</>
            ) : (
              <><Lightbulb size={15} /> Hint: {currentPractice.hint}</>
            )}
          </div>
        </section>
        <aside className="practice-answer-card">
          <span className="small-icon-tile"><BookOpen size={18} /></span>
          <h3>Build your muscle memory</h3>
          <p>Ovro follows familiar Avro phonetics, so the sounds you already know work here.</p>
          <div className="practice-word-list">
            {PRACTICE_WORDS.map((word, index) => (
              <button key={word.roman} className={index === practiceIndex ? 'active' : ''} onClick={() => { setPracticeIndex(index); setPracticeInput(''); setPracticeStatus('idle'); }}>
                <span>{word.bangla}</span><small>{word.roman}</small>{index < practiceIndex && <Check size={14} />}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );

  const renderGuideView = () => (
    <div className="subpage guide-page">
      <button className="back-link" onClick={() => setView('write')}><ArrowLeft size={16} /> Back to keyboard</button>
      <div className="subpage-heading guide-heading">
        <div>
          <div className="eyebrow"><BookOpen size={15} /> Your phonetic pocket guide</div>
          <h1>Sounds in. <span>Bangla out.</span></h1>
          <p>Find a letter, combination, or everyday word in seconds.</p>
        </div>
        <div className="guide-search"><Search size={18} /><input value={guideSearch} onChange={(event) => setGuideSearch(event.target.value)} placeholder="Search ami, kSh, ভালো…" aria-label="Search phonetic guide" />{guideSearch && <button onClick={() => setGuideSearch('')} aria-label="Clear search"><X size={16} /></button>}</div>
      </div>
      <div className="guide-filter-row">
        {['All', 'Vowels', 'Consonants', 'Everyday words'].map((category) => (
          <button key={category} className={guideCategory === category ? 'active' : ''} onClick={() => setGuideCategory(category)}>{category}</button>
        ))}
        <span>{filteredGuide.length} mappings</span>
      </div>
      <section className="guide-grid">
        {filteredGuide.map((entry) => (
          <button className="guide-entry" key={`${entry.category}-${entry.roman}`} onClick={() => insertPhrase(entry.roman)} title={`Try ${entry.roman} in the editor`}>
            <span className="guide-entry-category">{entry.category}</span>
            <div><code>{entry.roman}</code><ArrowRight size={17} /><strong>{entry.bangla}</strong></div>
            <p>{entry.note ?? 'Click to try this in your note'}</p>
            <span className="guide-try">Try it <ArrowRight size={13} /></span>
          </button>
        ))}
      </section>
      {!filteredGuide.length && <div className="empty-search"><Search size={28} /><h3>No mappings found</h3><p>Try a simpler sound or choose another category.</p><button className="button secondary" onClick={() => { setGuideSearch(''); setGuideCategory('All'); }}>Reset guide</button></div>}
    </div>
  );

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <button className="brand-button" onClick={() => setView('write')}><Logo /></button>
          <nav className={`main-nav ${mobileMenu ? 'mobile-open' : ''}`} aria-label="Main navigation">
            <button className={view === 'write' ? 'active' : ''} onClick={() => { setView('write'); setMobileMenu(false); }}><KeyboardIcon size={16} /> Keyboard</button>
            <button className={view === 'practice' ? 'active' : ''} onClick={() => { setView('practice'); setMobileMenu(false); }}><GraduationCap size={16} /> Practice</button>
            <button className={view === 'dictionary' ? 'active' : ''} onClick={() => { setView('dictionary'); setMobileMenu(false); }}><BookA size={16} /> Word library</button>
            <button className={view === 'guide' ? 'active' : ''} onClick={() => { setView('guide'); setMobileMenu(false); }}><BookOpen size={16} /> Phonetic guide</button>
          </nav>
          <div className="header-actions">
            <span className="local-badge"><span className="status-dot" /> {window.ovroDesktop ? (window.ovroDesktop.platform === 'win32' ? 'Windows desktop' : 'Linux desktop') : 'Saved locally'}</span>
            <button className="icon-button header-icon" onClick={() => setModal('shortcuts')} aria-label="Help and keyboard shortcuts" title="Keyboard shortcuts"><HelpCircle size={19} /></button>
            <button className="icon-button header-icon" onClick={() => updateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' })} aria-label={`Use ${settings.theme === 'light' ? 'dark' : 'light'} theme`} title="Change theme">
              {settings.theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button
              className="button install-button"
              onClick={() => setModal('studio')}
              title="Fancy Text Styles, Stickers &amp; Animated GIFs"
              type="button"
            >
              <Sparkles size={16} /> <span>Styles &amp; GIF</span>
            </button>
            <button
              className="button install-button"
              onClick={() => setModal('downloads')}
              title="Download Ovro for Windows & Linux"
              type="button"
            >
              <HardDriveDownload size={16} /> <span>Downloads</span>
            </button>
            {!isInstalled && <button className="button install-button" onClick={handleInstall}><MonitorDown size={16} /> <span>Install app</span></button>}
            <button className="icon-button mobile-menu-button" onClick={() => setMobileMenu((previous) => !previous)} aria-label="Toggle navigation">{mobileMenu ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {view === 'write' && renderWriteView()}
        {view === 'practice' && renderPracticeView()}
        {view === 'guide' && renderGuideView()}
        {view === 'dictionary' && <DictionaryView status={dictionaryStatus} wordCount={wordCount} search={searchDictionary} onBack={() => setView('write')} onSelect={insertPhrase} />}
        <footer className="app-footer"><span><Logo compact /> Made for the language you love.</span><span>No sign-up. No tracking. Just Bangla.</span></footer>
      </main>

      {modal === 'settings' && (
        <Modal title="Make Ovro yours" eyebrow="PREFERENCES" onClose={() => setModal(null)} className="settings-modal">
          <div className="settings-section">
            <h3>Typing</h3>
            <div className="setting-row"><div><strong>Bangla digits</strong><span>Write 123 as ১২৩</span></div><Toggle label="Bangla digits" checked={settings.banglaDigits} onChange={(checked) => updateSettings({ banglaDigits: checked })} /></div>
            <div className="setting-row"><div><strong>Bangla full stop</strong><span>Turn a sentence-ending period into dari (।)</span></div><Toggle label="Bangla full stop" checked={settings.banglaFullStop} onChange={(checked) => updateSettings({ banglaFullStop: checked })} /></div>
            <div className="setting-row"><div><strong>Smart next-word suggestions</strong><span>Predict likely words offline from context and your saved notes</span></div><Toggle label="Smart next-word suggestions" checked={settings.smartPredictions} onChange={(checked) => updateSettings({ smartPredictions: checked })} /></div>
            <div className="setting-row"><div><strong>On-screen keyboard</strong><span>Keep the phonetic keys below your editor</span></div><Toggle label="On-screen keyboard" checked={settings.showKeyboard} onChange={(checked) => updateSettings({ showKeyboard: checked })} /></div>
          </div>
          <div className="settings-section">
            <h3>Experience</h3>
            <div className="setting-row"><div><strong>Soft key sounds</strong><span>A gentle click as you type</span></div><Toggle label="Soft key sounds" checked={settings.keySound} onChange={(checked) => updateSettings({ keySound: checked })} /></div>
            <div className="setting-row"><div><strong>Dark appearance</strong><span>Easy on your eyes, day or night</span></div><Toggle label="Dark appearance" checked={settings.theme === 'dark'} onChange={(checked) => updateSettings({ theme: checked ? 'dark' : 'light' })} /></div>
            <div className="font-size-setting"><div><strong>Editor text size</strong><span>{settings.fontSize}px</span></div><input type="range" min="18" max="34" step="1" value={settings.fontSize} onChange={(event) => updateSettings({ fontSize: Number(event.target.value) })} aria-label="Editor text size" /><div className="font-size-preview"><small>অ</small><span>আ</span><strong>আমি</strong></div></div>
          </div>
          <div className="settings-note"><ShieldCheck size={17} /><span>Your preferences and notes are stored only in this browser.</span></div>
          <div className="modal-footer"><button className="button primary" onClick={() => setModal(null)}>Done</button></div>
        </Modal>
      )}

      {modal === 'notes' && (
        <Modal title="Your notes" eyebrow="SAVED ON THIS DEVICE" onClose={() => setModal(null)} className="notes-modal">
          <div className="notes-modal-top"><span>{notes.length} {notes.length === 1 ? 'note' : 'notes'}</span><button className="button secondary" onClick={createNote}><Plus size={16} /> New note</button></div>
          <div className="all-notes-list">
            {[...notes].sort((a, b) => b.updatedAt - a.updatedAt).map((note) => (
              <div key={note.id} className={`all-note-item ${note.id === activeId ? 'current' : ''}`}>
                <button className="all-note-open" onClick={() => openNote(note.id)}>
                  <span className="recent-note-icon"><FileText size={18} /></span>
                  <span><strong>{note.title || 'Untitled note'}</strong><p>{note.text || 'Empty note'}</p><small>{relativeTime(note.updatedAt)} · {countWords(note.text)} words</small></span>
                </button>
                <button className="icon-button delete-note-button" onClick={() => deleteNote(note.id)} aria-label={`Delete ${note.title}`}><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
          <div className="settings-note"><HardDriveDownload size={17} /><span>Notes save automatically. Download important writing to keep a separate backup.</span></div>
        </Modal>
      )}

      {modal === 'clear' && (
        <Modal title="Clear this note?" onClose={() => setModal(null)} className="confirm-modal">
          <div className="confirm-icon"><Trash2 size={23} /></div>
          <p className="confirm-copy">The text in <strong>{activeNote.title || 'Untitled note'}</strong> will be removed. Your note title will stay right where it is.</p>
          <div className="confirm-actions"><button className="button secondary" onClick={() => setModal(null)}>Keep writing</button><button className="button danger" onClick={() => { updateActiveNote({ text: '' }); resetWordSession(); setModal(null); showToast('Note cleared'); setTimeout(() => textareaRef.current?.focus(), 50); }}>Clear note</button></div>
        </Modal>
      )}

      {modal === 'install' && (
        <Modal title="A home on your desktop" eyebrow="INSTALL OVRO" onClose={() => setModal(null)} className="install-modal">
          <div className="install-hero"><span><MonitorDown size={30} /></span><div><h3>Your Bangla keyboard, one click away.</h3><p>Install Ovro for a focused, app-like experience on your PC. It also works offline after your first visit.</p></div></div>
          <ol className="install-steps"><li><span>1</span><div><strong>Open your browser menu</strong><p>Look for the ⋮ menu in Chrome or the ⋯ menu in Edge.</p></div></li><li><span>2</span><div><strong>Choose “Cast, save and share” or “Apps”</strong><p>Then select <b>Install Ovro</b> or <b>Install this site as an app</b>.</p></div></li><li><span>3</span><div><strong>Pin it for everyday typing</strong><p>Launch Ovro from your desktop, dock, or Start menu.</p></div></li></ol>
          <div className="modal-footer"><button className="button primary" onClick={() => setModal(null)}>Got it</button></div>
        </Modal>
      )}

      {modal === 'guide' && (
        <Modal title="How to Use &amp; Type with Ovro" eyebrow="COMPLETE GUIDE" onClose={() => setModal(null)} className="settings-modal">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13.5px', lineHeight: 1.55 }}>
            <div>
              <strong>1. Setup &amp; Default Keyboard (Windows):</strong>
              <div>Press <code>Win + Space</code> and select <strong>Ovro Bangla Phonetic</strong>. To make it your permanent default, go to <em>Settings → Time &amp; language → Typing → Advanced keyboard settings</em> and choose <strong>Ovro Bangla Phonetic</strong>.</div>
            </div>
            <div>
              <strong>2. F12 Mode Switching:</strong>
              <div>Press <code>F12</code> anytime to cycle between <strong>Ovro Phonetic</strong> → <strong>Direct Bangla</strong> → <strong>English</strong>.</div>
            </div>
            <div>
              <strong>3. Typing in Ovro Phonetic:</strong>
              <div>Type Bangla using English letters (e.g. <code>ami banglay gaan gai</code> → আমি বাংলায় গান গাই). Up to <strong>40 suggestions</strong> (8 per page) appear—use <code>PageDown</code>/<code>PageUp</code> for more, <code>1</code>–<code>8</code> or <code>Up</code>/<code>Down</code> + <code>Space</code>/<code>Enter</code> to commit.</div>
            </div>
            <div>
              <strong>4. Typing in Direct Bangla (Bijoy / UniBijoy):</strong>
              <div>Fixed physical layout: <code>z</code>/<code>Z</code> = ্য/্র, <code>f</code>/<code>F</code> = া/অ, <code>g</code>/<code>G</code> = ্/।, <code>1</code>–<code>0</code> = ১–০.</div>
            </div>
            <div>
              <strong>5. Floating Bar &amp; System Tray (Desktop App):</strong>
              <div>Drag the floating Ovro bar anywhere on screen, or click <strong>—</strong> to hide it to the System Tray. Click the tray icon to show/hide it again.</div>
            </div>
            <div>
              <strong>6. Styles, Stickers &amp; Animated GIFs:</strong>
              <div>Open <strong>Styles &amp; GIF</strong> in the header for 21+ fancy Unicode text styles and 15 sticker/GIF designs (including boxless <em>No Box</em>, <em>Outline</em>, <em>Neon Text</em>, plus <em>Calendar</em>, <em>Heart</em>, <em>Cloud</em>, etc.).</div>
            </div>
          </div>
        </Modal>
      )}
      {modal === 'studio' && (
        <Modal title="Text Studio &amp; Stickers" eyebrow="STYLES · PNG · ANIMATED GIF" onClose={() => setModal(null)} className="settings-modal">
          <StudioView initialText={text} />
        </Modal>
      )}
      {modal === 'downloads' && (
        <Modal title="Download Ovro" eyebrow="V1.2.2 RELEASES &amp; PWA" onClose={() => setModal(null)} className="settings-modal">
          <DownloadsView isInstalled={isInstalled} onInstallPwa={handleInstall} />
        </Modal>
      )}
      {modal === 'shortcuts' && (
        <Modal title="Less clicking. More writing." eyebrow="KEYBOARD SHORTCUTS" onClose={() => setModal(null)} className="shortcuts-modal">
          <div className="all-shortcuts">
            {[
              ['Focus the editor', 'Ctrl', 'K'],
              ['Switch Bangla / English', 'Ctrl', 'M'],
              ['Copy all text', 'Ctrl', 'Enter'],
              ['Save notes now', 'Ctrl', 'S'],
              ['Close a dialog', 'Esc', ''],
            ].map(([label, first, second]) => <div className="all-shortcut-row" key={label}><span>{label}</span><span><kbd>{first}</kbd>{second && <><b>+</b><kbd>{second}</kbd></>}</span></div>)}
          </div>
          <div className="tip-box"><Lightbulb size={19} /><div><strong>A tiny phonetic tip</strong><p>Use uppercase letters for retroflex sounds: <code>T</code> → ট, <code>D</code> → ড, and <code>N</code> → ণ.</p></div></div>
          <div className="modal-footer"><span>On macOS, use ⌘ instead of Ctrl.</span><button className="button primary" onClick={() => setModal(null)}>Let’s type</button></div>
        </Modal>
      )}

      {toast && <div className="toast" role="status"><span><Check size={15} /></span>{toast}<button onClick={() => setToast('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
    </div>
  );
}

export default App;
