import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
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
import {
  contextEntries,
  formatStackFrame,
  groupLogEvents,
  levelTone,
  prettyValue,
  redactSensitivePaymentUrls,
  shortenPath,
  type LogEvent,
} from './debugLogFormat';

const TOKEN_STORAGE_KEY = 'otragh.debug_token';
const LINE_OPTIONS = [50, 200, 500, 1000] as const;
const GREP_CHIPS = ['ERROR', 'WARNING', 'Failed API', 'request_id', 'OTP', 'SMS.ir', 'Fake SMS OTP', 'register'] as const;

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

function ContextBlock({ event, grep }: { event: LogEvent; grep: string }): React.ReactElement | null {
  const entries = contextEntries(event.context);
  if (entries.length === 0) return null;
  return (
    <dl className="mt-3 grid gap-2 rounded-xl bg-slate-50 border border-slate-200 p-3" dir="ltr">
      {entries.map(([key, value]) => {
        const formatted = prettyValue(value);
        const multiline = formatted.includes('\n') || formatted.length > 80;
        return (
          <div key={key} className="min-w-0">
            <dt className="text-[10px] font-black uppercase tracking-wide text-slate-500">{key}</dt>
            <dd className="mt-0.5 m-0">
              {multiline ? (
                <pre className="m-0 whitespace-pre-wrap break-all text-[11px] leading-relaxed font-mono text-slate-800 bg-white rounded-lg border border-slate-200 p-2">
                  {highlightGrep(formatted, grep)}
                </pre>
              ) : (
                <span className="text-[12px] font-mono text-slate-800 break-all">{highlightGrep(formatted, grep)}</span>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function StackBlock({
  event,
  expanded,
  onToggle,
}: {
  event: LogEvent;
  expanded: boolean;
  onToggle: () => void;
}): React.ReactElement | null {
  if (event.stack.length === 0) return null;
  const preview = formatStackFrame(event.stack[0]);
  return (
    <div className="mt-3 rounded-xl border border-slate-200 overflow-hidden" dir="ltr">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-3 py-2.5 bg-slate-900 text-slate-100 text-[11px] font-bold border-none cursor-pointer text-left min-h-11"
        aria-expanded={expanded}
      >
        {expanded ? <ChevronDown className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
        <span>Stack trace · {event.stack.length} frames</span>
        {!expanded && preview.location ? (
          <span className="truncate text-slate-400 font-mono font-normal">{preview.location}</span>
        ) : null}
      </button>
      {expanded ? (
        <ol className="m-0 p-0 list-none divide-y divide-slate-100 bg-white max-h-72 overflow-auto">
          {event.stack.map((frame) => {
            const parsed = formatStackFrame(frame);
            return (
              <li key={frame} className="px-3 py-2 flex gap-2 items-start">
                <span className="shrink-0 w-8 text-[10px] font-mono font-black text-slate-400 pt-0.5">
                  {parsed.index}
                </span>
                <span className="text-[11px] font-mono leading-relaxed text-slate-700 break-all">
                  {parsed.location}
                </span>
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}

const LogEventCard: React.FC<{
  event: LogEvent;
  grep: string;
  expanded: boolean;
  copied: boolean;
  onToggleStack: () => void;
  onCopy: () => void;
}> = ({ event, grep, expanded, copied, onToggleStack, onCopy }) => {
  const tone = levelTone(event.level);
  return (
    <article className={`rounded-2xl border overflow-hidden ${tone.card}`}>
      <div className={`h-1 ${tone.bar}`} />
      <div className="p-3 sm:p-4">
        <div className="flex items-start gap-2">
          <span className={`shrink-0 px-2 py-1 rounded-lg text-[10px] font-black tracking-wide ${tone.badge}`}>
            {event.level}
          </span>
          <div className="min-w-0 flex-1">
            {event.timestamp ? (
              <p className="text-[10px] font-mono text-slate-500 mb-1" dir="ltr">
                {event.timestamp}
                {event.env ? ` · ${event.env}` : ''}
              </p>
            ) : null}
            <p className="text-[13px] font-bold text-slate-900 leading-snug" dir="ltr">
              {highlightGrep(event.headline, grep)}
            </p>
            {event.exception && event.exception !== event.headline ? (
              <p className="mt-2 text-[12px] leading-relaxed text-red-800 bg-red-50 border border-red-100 rounded-xl px-3 py-2" dir="ltr">
                {highlightGrep(event.exception, grep)}
              </p>
            ) : null}
            {event.exceptionAt ? (
              <p className="mt-1.5 text-[10px] font-mono text-slate-500" dir="ltr">
                at {shortenPath(event.exceptionAt)}
              </p>
            ) : null}
            <ContextBlock event={event} grep={grep} />
            <StackBlock event={event} expanded={expanded} onToggle={onToggleStack} />
          </div>
          <button
            type="button"
            onClick={onCopy}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 border-none bg-transparent cursor-pointer min-w-11 min-h-11 flex items-center justify-center"
            aria-label="Copy event"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </article>
  );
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
  const [openStacks, setOpenStacks] = useState<Set<number>>(() => new Set());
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

  const events = useMemo(() => groupLogEvents(logLines), [logLines]);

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
      setOpenStacks(new Set());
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
  }, [events, scrollToBottom]);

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

  const toggleStack = (id: number) => {
    setOpenStacks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAllStacks = () => {
    setOpenStacks(new Set(events.filter((event) => event.stack.length > 0).map((event) => event.id)));
  };

  const collapseAllStacks = () => setOpenStacks(new Set());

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

      <section className="bg-slate-100 rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 bg-white">
          <div className="text-[11px] text-slate-500 font-semibold">
            {fetchedAt ? `آخرین خواندن: ${fetchedAt}` : 'هنوز خوانده نشده'}
            {events.length ? ` — ${events.length} رویداد / ${logLines.length} خط` : ''}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={expandAllStacks}
              disabled={!events.some((event) => event.stack.length > 0)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 text-[10px] font-bold border-none cursor-pointer"
            >
              باز کردن همه stack
            </button>
            <button
              type="button"
              onClick={collapseAllStacks}
              disabled={openStacks.size === 0}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 text-[10px] font-bold border-none cursor-pointer"
            >
              بستن stackها
            </button>
            <button
              type="button"
              onClick={() => void copyText(logLines.map(redactSensitivePaymentUrls).join('\n'), 'all')}
              disabled={logLines.length === 0}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-[10px] font-bold border-none cursor-pointer flex items-center gap-1.5"
            >
              {copied === 'all' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              کپی همه
            </button>
          </div>
        </div>

        {error ? (
          <div className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            {error}
          </div>
        ) : null}

        {!error && !loading && savedToken && events.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500 font-semibold">
            خطی با این فیلتر پیدا نشد.
          </p>
        ) : null}

        {!savedToken && !error ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500 font-semibold">
            توکن را ذخیره کنید تا لاگ‌ها از سرور خوانده شوند.
          </p>
        ) : null}

        <div ref={listRef} className="max-h-[62vh] overflow-auto p-3 space-y-3">
          {events.map((event) => (
            <LogEventCard
              key={event.id}
              event={event}
              grep={grep}
              expanded={openStacks.has(event.id)}
              copied={copied === event.id}
              onToggleStack={() => toggleStack(event.id)}
              onCopy={() => {
                void copyText(event.raw, event.id);
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
