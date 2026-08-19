import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Search,
  ScrollText,
  Trash2,
} from 'lucide-react';
import { ApiError } from '../api/client';
import { DEBUG_LOG_MAX_LINES, fetchDebugLogs } from '../api/debug';

const TOKEN_STORAGE_KEY = 'otragh.debug_token';
const LINE_OPTIONS = [50, 200, 500, 1000] as const;
const GREP_CHIPS = ['ERROR', 'WARNING', 'OTP', 'SMS.ir', 'Fake SMS OTP', 'register'] as const;
const LOG_PREFIX = /^\[([^\]]+)]\s+([A-Za-z0-9_-]+)\.([A-Z]+):\s?(.*)$/;

type LogLevel = 'ERROR' | 'WARNING' | 'INFO' | 'DEBUG' | 'STACK';

interface ParsedLogLine {
  raw: string;
  timestamp: string | null;
  env: string | null;
  level: LogLevel;
  message: string;
}

function readStoredToken(): string {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeStoredToken(token: string): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore quota / private-mode failures.
  }
}

function parseLogLine(raw: string): ParsedLogLine {
  const match = LOG_PREFIX.exec(raw);
  if (!match) {
    return { raw, timestamp: null, env: null, level: 'STACK', message: raw };
  }
  const levelRaw = match[3].toUpperCase();
  const level: LogLevel =
    levelRaw === 'ERROR' || levelRaw === 'WARNING' || levelRaw === 'INFO' || levelRaw === 'DEBUG'
      ? levelRaw
      : 'INFO';
  return {
    raw,
    timestamp: match[1],
    env: match[2],
    level,
    message: match[4] ?? '',
  };
}

function levelStyles(level: LogLevel): { badge: string; row: string } {
  switch (level) {
    case 'ERROR':
      return { badge: 'bg-red-100 text-red-700 border-red-200', row: 'bg-red-50/70 border-red-100' };
    case 'WARNING':
      return { badge: 'bg-amber-100 text-amber-800 border-amber-200', row: 'bg-amber-50/70 border-amber-100' };
    case 'DEBUG':
      return { badge: 'bg-slate-100 text-slate-600 border-slate-200', row: 'bg-slate-50 border-slate-100' };
    case 'STACK':
      return { badge: 'bg-slate-100 text-slate-500 border-slate-200', row: 'bg-white border-slate-100' };
    default:
      return { badge: 'bg-sky-100 text-sky-800 border-sky-200', row: 'bg-white border-slate-100' };
  }
}

function highlightGrep(text: string, grep: string): React.ReactNode {
  const needle = grep.trim();
  if (!needle) return text;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, index) =>
    part.toLowerCase() === needle.toLowerCase() ? (
      <mark key={`${part}-${index}`} className="bg-orange-200/90 text-slate-900 rounded px-0.5">
        {part}
      </mark>
    ) : (
      <React.Fragment key={`${part}-${index}`}>{part}</React.Fragment>
    ),
  );
}

function errorMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 404) {
    return 'API دیباگ در دسترس نیست. توکن را بررسی کنید یا مطمئن شوید روی staging هستید.';
  }
  if (err instanceof ApiError) {
    return err.message;
  }
  return 'خواندن لاگ‌ها ناموفق بود.';
}

export const AdminDebugLogs: React.FC = () => {
  const [tokenDraft, setTokenDraft] = useState('');
  const [savedToken, setSavedToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [grep, setGrep] = useState('');
  const [lines, setLines] = useState<number>(200);
  const [logLines, setLogLines] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<'all' | number | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const grepRef = useRef(grep);
  const linesRef = useRef(lines);
  const tokenRef = useRef(savedToken);

  useEffect(() => {
    const stored = readStoredToken();
    setSavedToken(stored);
    tokenRef.current = stored;
  }, []);

  useEffect(() => {
    grepRef.current = grep;
  }, [grep]);
  useEffect(() => {
    linesRef.current = lines;
  }, [lines]);
  useEffect(() => {
    tokenRef.current = savedToken;
  }, [savedToken]);

  const parsed = useMemo(() => logLines.map(parseLogLine), [logLines]);

  const scrollToBottom = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, []);

  const loadLogs = useCallback(async (opts?: { silent?: boolean; grep?: string; lines?: number }) => {
    const token = tokenRef.current.trim();
    if (!token) {
      setError('ابتدا توکن دیباگ را ذخیره کنید.');
      setLogLines([]);
      return;
    }
    if (!opts?.silent) setLoading(true);
    setError(null);
    try {
      const result = await fetchDebugLogs({
        token,
        grep: opts?.grep ?? grepRef.current,
        lines: Math.min(opts?.lines ?? linesRef.current, DEBUG_LOG_MAX_LINES),
      });
      setLogLines(result.lines);
      setFetchedAt(new Date().toLocaleTimeString('fa-IR'));
    } catch (err) {
      setLogLines([]);
      setError(errorMessage(err));
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (savedToken) {
      void loadLogs();
    }
  }, [savedToken, loadLogs]);

  useEffect(() => {
    if (!autoRefresh || !savedToken) return;
    const id = window.setInterval(() => {
      void loadLogs({ silent: true });
    }, 10_000);
    return () => window.clearInterval(id);
  }, [autoRefresh, savedToken, loadLogs]);

  useEffect(() => {
    scrollToBottom();
  }, [logLines, scrollToBottom]);

  const saveToken = () => {
    const next = tokenDraft.trim();
    writeStoredToken(next);
    setSavedToken(next);
    setTokenDraft('');
    setShowToken(false);
    if (!next) {
      setLogLines([]);
      setError(null);
      setAutoRefresh(false);
    }
  };

  const forgetToken = () => {
    writeStoredToken('');
    setSavedToken('');
    setTokenDraft('');
    setLogLines([]);
    setError(null);
    setAutoRefresh(false);
  };

  const copyText = async (text: string, key: 'all' | number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      setError('کپی در کلیپ‌بورد ناموفق بود.');
    }
  };

  return (
    <div className="space-y-4 no-print">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] font-semibold text-amber-900 leading-relaxed">
        این صفحه فقط روی staging کار می‌کند و از API موقت دیباگ می‌خواند. توکن را در باندل فرانت نگذارید؛ همان مقدار
        {' '}
        <span className="font-mono" dir="ltr">OTRAGH_DEBUG_TOKEN</span>
        {' '}
        روی سرور را اینجا وارد کنید. در production این API پاسخ ۴۰۴ می‌دهد.
      </div>

      <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs p-4 md:p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            <ScrollText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-slate-900">توکن و فیلتر لاگ</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">توکن فقط در این نشست مرورگر ذخیره می‌شود.</p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_auto] items-end">
          <label className="block">
            <span className="block text-[11px] font-bold text-slate-600 mb-1.5">توکن دیباگ</span>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100">
              <input
                type={showToken ? 'text' : 'password'}
                value={tokenDraft}
                onChange={(e) => setTokenDraft(e.target.value)}
                placeholder={savedToken ? 'توکن ذخیره شده — برای جایگزینی دوباره وارد کنید' : 'OTRAGH_DEBUG_TOKEN'}
                autoComplete="off"
                dir="ltr"
                className="flex-1 bg-transparent border-none outline-none text-xs font-mono text-slate-800 placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white border-none bg-transparent cursor-pointer"
                aria-label={showToken ? 'مخفی کردن توکن' : 'نمایش توکن'}
              >
                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={saveToken}
              className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold border-none cursor-pointer shadow-md shadow-orange-600/10"
            >
              ذخیره توکن
            </button>
            {savedToken ? (
              <button
                type="button"
                onClick={forgetToken}
                className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold border-none cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                پاک کردن
              </button>
            ) : null}
          </div>
        </div>

        {savedToken ? (
          <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            توکن برای این نشست ذخیره شد (متن نمایش داده نمی‌شود).
          </p>
        ) : null}

        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto] items-end">
          <label className="block">
            <span className="block text-[11px] font-bold text-slate-600 mb-1.5">جستجو در سرور</span>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="search"
                value={grep}
                onChange={(e) => setGrep(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void loadLogs();
                }}
                placeholder="مثلاً OTP یا قالب یافت نشد"
                className="flex-1 bg-transparent border-none outline-none text-xs text-slate-800"
              />
            </div>
          </label>
          <label className="block">
            <span className="block text-[11px] font-bold text-slate-600 mb-1.5">تعداد خط</span>
            <select
              value={lines}
              onChange={(e) => {
                const next = Number(e.target.value);
                setLines(next);
                void loadLogs({ lines: next });
              }}
              className="w-full md:w-28 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 bg-white"
            >
              {LINE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void loadLogs()}
              disabled={loading || !savedToken}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold border-none cursor-pointer flex items-center gap-1.5"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              بروزرسانی
            </button>
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              disabled={!savedToken}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold border-none cursor-pointer flex items-center gap-1.5 disabled:opacity-50 ${
                autoRefresh ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {autoRefresh ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {autoRefresh ? 'توقف ۱۰ثانیه' : 'خودکار ۱۰ثانیه'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {GREP_CHIPS.map((chip) => {
            const active = grep === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  const next = active ? '' : chip;
                  setGrep(next);
                  void loadLogs({ grep: next });
                }}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                  active
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-orange-300'
                }`}
                dir="ltr"
              >
                {chip}
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-slate-950 rounded-2xl border border-slate-800 shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-900">
          <div className="text-[11px] text-slate-400 font-semibold">
            {fetchedAt ? `آخرین خواندن: ${fetchedAt}` : 'هنوز خوانده نشده'}
            {logLines.length ? ` — ${logLines.length} خط` : ''}
          </div>
          <button
            type="button"
            onClick={() => void copyText(logLines.join('\n'), 'all')}
            disabled={logLines.length === 0}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[10px] font-bold border-none cursor-pointer flex items-center gap-1.5"
          >
            {copied === 'all' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            کپی همه
          </button>
        </div>

        {error ? (
          <div className="m-4 rounded-xl border border-red-500/30 bg-red-950/40 px-4 py-3 text-xs text-red-200 font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            {error}
          </div>
        ) : null}

        {!error && !loading && savedToken && logLines.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500 font-semibold">
            خطی با این فیلتر پیدا نشد.
          </p>
        ) : null}

        {!savedToken && !error ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500 font-semibold">
            توکن را ذخیره کنید تا لاگ‌ها از سرور خوانده شوند.
          </p>
        ) : null}

        <div ref={listRef} className="max-h-[62vh] overflow-auto p-3 space-y-1.5" dir="ltr">
          {parsed.map((entry, index) => {
            const styles = levelStyles(entry.level);
            const display = entry.level === 'STACK' ? entry.raw : entry.message;
            return (
              <div
                key={`${index}-${entry.raw.slice(0, 40)}`}
                className={`group rounded-xl border px-3 py-2 ${styles.row}`}
              >
                <div className="flex items-start gap-2">
                  <span className={`shrink-0 mt-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-black border ${styles.badge}`}>
                    {entry.level}
                  </span>
                  <div className="min-w-0 flex-1">
                    {entry.timestamp ? (
                      <p className="text-[10px] font-mono text-slate-500 mb-0.5">
                        {entry.timestamp}
                        {entry.env ? ` · ${entry.env}` : ''}
                      </p>
                    ) : null}
                    <pre className="whitespace-pre-wrap break-all text-[11px] leading-relaxed font-mono text-slate-800 m-0">
                      {highlightGrep(display, grep)}
                    </pre>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyText(entry.raw, index)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/80 border-none bg-transparent cursor-pointer"
                    aria-label="Copy line"
                  >
                    {copied === index ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
