export type LogLevel = 'ERROR' | 'WARNING' | 'INFO' | 'DEBUG' | 'NOTICE' | 'ALERT' | 'CRITICAL';

export interface LogEvent {
  id: number;
  timestamp: string | null;
  env: string | null;
  level: LogLevel;
  headline: string;
  context: Record<string, unknown> | null;
  exception: string | null;
  exceptionAt: string | null;
  stack: string[];
  raw: string;
}

const LOG_PREFIX = /^\[([^\]]+)]\s+([A-Za-z0-9_-]+)\.([A-Z]+):\s?(.*)$/;

function asLevel(raw: string): LogLevel {
  const value = raw.toUpperCase();
  if (
    value === 'ERROR' ||
    value === 'WARNING' ||
    value === 'INFO' ||
    value === 'DEBUG' ||
    value === 'NOTICE' ||
    value === 'ALERT' ||
    value === 'CRITICAL'
  ) {
    return value;
  }
  return 'INFO';
}

export function isHeaderLine(line: string): boolean {
  return LOG_PREFIX.test(line);
}

function tryParseObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    return null;
  }
  return null;
}

function splitHeadlineAndJson(message: string): { headline: string; jsonText: string | null } {
  const trimmed = message.trim();
  const idx = trimmed.indexOf(' {');
  if (idx === -1) {
    if (trimmed.startsWith('{')) return { headline: '', jsonText: trimmed };
    return { headline: trimmed, jsonText: null };
  }
  return {
    headline: trimmed.slice(0, idx).trim(),
    jsonText: trimmed.slice(idx).trim(),
  };
}

function parseExceptionBlob(blob: string): { exception: string | null; at: string | null } {
  const cleaned = blob.replace(/^\[object]\s*/, '').replace(/^"+|"+$/g, '').trim();
  const codeMatch = cleaned.match(/^[^(]*\((?:code:\s*)?(\d+)\):\s*(.+)$/s);
  const body = codeMatch ? codeMatch[2].trim() : cleaned;
  const atMatch = body.match(/^(.*?)\s+at\s+(\/\S+?:\d+)\s*$/s);
  if (atMatch) {
    return { exception: atMatch[1].trim(), at: atMatch[2] };
  }
  return { exception: body.split('\n')[0]?.trim() || null, at: null };
}

function extractStack(extra: string[]): string[] {
  const frames: string[] = [];
  for (const line of extra) {
    const trimmed = line.replace(/\r$/, '').trim();
    if (/^#\d+\s+/.test(trimmed)) {
      frames.push(trimmed);
    }
  }
  return frames;
}

export function groupLogEvents(lines: string[]): LogEvent[] {
  const events: LogEvent[] = [];
  let current: { header: string; extra: string[] } | null = null;

  const flush = () => {
    if (!current) return;
    const match = LOG_PREFIX.exec(current.header);
    const rest = match?.[4] ?? current.header;
    const { headline, jsonText } = splitHeadlineAndJson(rest);
    const context = jsonText ? tryParseObject(jsonText) : null;
    const blob = [jsonText ?? '', ...current.extra].join('\n');
    const exceptionSource =
      typeof context?.exception === 'string'
        ? context.exception
        : blob.includes('[stacktrace]') || blob.includes('(code:')
          ? blob
          : null;
    const parsedEx = exceptionSource ? parseExceptionBlob(exceptionSource) : { exception: null, at: null };

    events.push({
      id: events.length,
      timestamp: match?.[1] ?? null,
      env: match?.[2] ?? null,
      level: asLevel(match?.[3] ?? 'INFO'),
      headline: headline || parsedEx.exception || 'Log event',
      context,
      exception: parsedEx.exception,
      exceptionAt: parsedEx.at,
      stack: extractStack(current.extra),
      raw: [current.header, ...current.extra].join('\n'),
    });
    current = null;
  };

  for (const line of lines) {
    if (isHeaderLine(line)) {
      flush();
      current = { header: line, extra: [] };
    } else if (current) {
      current.extra.push(line);
    } else if (line.trim()) {
      events.push({
        id: events.length,
        timestamp: null,
        env: null,
        level: 'INFO',
        headline: line,
        context: null,
        exception: null,
        exceptionAt: null,
        stack: [],
        raw: line,
      });
    }
  }
  flush();
  return events;
}

export function shortenPath(path: string): string {
  return path
    .replace(/\/home\/[^/]+\/otragh-releases\/backend\/[a-f0-9]{7,}\//g, 'release/')
    .replace(/\/home\/[^/]+\/[^/\s]+\/vendor\//g, 'vendor/')
    .replace(/\/vendor\//g, 'vendor/');
}

export function formatStackFrame(line: string): { index: string; location: string } {
  const trimmed = line.trim();
  const match = trimmed.match(/^#(\d+)\s+(.+)$/);
  if (!match) {
    return { index: '', location: shortenPath(trimmed) };
  }
  return { index: `#${match[1]}`, location: shortenPath(match[2]) };
}

export function prettyValue(value: unknown): string {
  if (value === null) return 'null';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function contextEntries(context: Record<string, unknown> | null): Array<[string, unknown]> {
  if (!context) return [];
  return Object.entries(context).filter(([key]) => key !== 'exception');
}

export function levelTone(level: LogLevel): {
  card: string;
  badge: string;
  bar: string;
} {
  switch (level) {
    case 'ERROR':
    case 'CRITICAL':
    case 'ALERT':
      return {
        card: 'bg-white border-red-200 shadow-sm',
        badge: 'bg-red-600 text-white',
        bar: 'bg-red-500',
      };
    case 'WARNING':
      return {
        card: 'bg-white border-amber-200 shadow-sm',
        badge: 'bg-amber-500 text-white',
        bar: 'bg-amber-400',
      };
    case 'DEBUG':
    case 'NOTICE':
      return {
        card: 'bg-white border-slate-200 shadow-sm',
        badge: 'bg-slate-500 text-white',
        bar: 'bg-slate-400',
      };
    default:
      return {
        card: 'bg-white border-slate-200 shadow-sm',
        badge: 'bg-sky-600 text-white',
        bar: 'bg-sky-500',
      };
  }
}
