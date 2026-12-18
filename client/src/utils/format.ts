const nf = new Intl.NumberFormat('ru-RU');
const dtfTime = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
const dtfDayShortCurrent = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });
const dtfDayShortOther = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const dtfDayLongCurrent = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
const dtfDayLongOther = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function isHttpUrl(value: unknown): boolean {
  return /^https?:\/\//i.test(String(value ?? ''));
}

export function enc(value: unknown): string {
  return encodeURIComponent(String(value ?? ''));
}

export function toDate(value: unknown): Date | null {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(value as string | number);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function fmtNum(n: unknown): string {
  return nf.format(Number(n) || 0);
}

export function fmtCost(n: unknown): string {
  if (n == null || Number.isNaN(Number(n))) return '';
  const v = Number(n);
  if (v === 0) return '$0';
  const abs = Math.abs(v);
  if (abs >= 100) return '$' + v.toFixed(0);
  if (abs >= 1) return '$' + v.toFixed(2);
  return '$' + v.toFixed(3);
}

export function fmtBytes(n: unknown): string {
  const v = Number(n) || 0;
  if (v < 1024) return `${v} Б`;
  if (v < 1024 * 1024) return `${(v / 1024).toFixed(1).replace('.', ',')} КБ`;
  return `${(v / (1024 * 1024)).toFixed(1).replace('.', ',')} МБ`;
}

export function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(Number(n) || 0) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

export function fmtTime(value: unknown): string {
  const d = toDate(value);
  return d ? dtfTime.format(d) : '';
}

export function fmtDayShort(value: unknown): string {
  const d = toDate(value);
  if (!d) return '';
  const fmt = d.getFullYear() === new Date().getFullYear() ? dtfDayShortCurrent : dtfDayShortOther;
  return fmt.format(d);
}

export function fmtDayLong(value: unknown): string {
  const d = toDate(value);
  if (!d) return '';
  const fmt = d.getFullYear() === new Date().getFullYear() ? dtfDayLongCurrent : dtfDayLongOther;
  return fmt.format(d).replace(/\s*г\.$/, '');
}

export function fmtDateTime(value: unknown): string {
  const d = toDate(value);
  if (!d) return '';
  return `${fmtDayShort(d)}, ${dtfTime.format(d)}`;
}

export function fmtRange(start: unknown, end: unknown): string {
  const a = toDate(start);
  const b = toDate(end);
  if (!a) return '';
  if (!b) return fmtDateTime(a);
  if (a.toDateString() === b.toDateString()) {
    return `${fmtDayLong(a)}, ${dtfTime.format(a)} – ${dtfTime.format(b)}`;
  }
  return `${fmtDateTime(a)} — ${fmtDateTime(b)}`;
}

export function fmtDayRange(start: unknown, end: unknown): string {
  const a = toDate(start);
  const b = toDate(end);
  if (!a) return '';
  if (!b || a.toDateString() === b.toDateString()) return fmtDayLong(a);
  return `${fmtDayShort(a)} — ${fmtDayShort(b)}`;
}

export function dayKey(value: unknown): string {
  const d = toDate(value);
  if (!d) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function firstMatch(text: unknown, re: RegExp): string {
  const m = String(text || '').match(re);
  return m ? m[1] : '';
}

export function shortPath(p: unknown, keep = 3): string {
  const s = String(p || '');
  if (!s) return '';
  const parts = s.split('/').filter(Boolean);
  if (parts.length <= keep) return s;
  return '…/' + parts.slice(-keep).join('/');
}

export function truncateText(text: unknown, max = 120): string {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
}

export function previewText(content: unknown): string {
  return truncateText(
    String(content || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[#*`>_~\-[\]()|]/g, ' ')
      .replace(/\s+/g, ' '),
    220,
  );
}

export function cleanUserText(text: unknown): string {
  return String(text || '')
    .replace(/<pasted_content[^>]*>\n?/g, '')
    .replace(/\n?<\/pasted_content>/g, '')
    .replace(/^\s+|\s+$/g, '');
}

export function stripLocalTags(text: unknown): string {
  return String(text || '')
    .replace(/<\/?(?:local-command-stdout|local-command-caveat)>/g, '')
    .trim();
}
