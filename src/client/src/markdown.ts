export interface CodeBlockOptions {
  wrap?: boolean;
  error?: boolean;
  badges?: string;
  html?: string | null;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const COPY_ICON =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

export function codeBlockHtml(label: string, text: string, opts: CodeBlockOptions = {}): string {
  const classes = ['codeblock'];
  if (opts.wrap) classes.push('wrap');
  if (opts.error) classes.push('error');
  const body = opts.html != null ? opts.html : escapeHtml(text ?? '');
  return `<div class="tblock">
    <div class="${classes.join(' ')}">
      <div class="code-head">
        <span class="code-lang">${escapeHtml(label || 'код')}</span>
        <span class="code-actions">${opts.badges || ''}<button class="copy-btn" type="button" data-action="copy">${COPY_ICON}<span>Копировать</span></button></span>
      </div>
      <pre${opts.wrap ? ' class="wrap"' : ''}><code>${body}</code></pre>
    </div>
  </div>`;
}

function linkifyEscaped(escaped: string): string {
  return escaped.replace(/(^|[\s(«"])(https?:\/\/[^\s<]+)/g, (m, pre: string, url: string) => {
    let clean = url;
    let tail = '';
    while (/[.,;:!?)]$/.test(clean)) {
      if (clean.endsWith(')')) {
        const opens = (clean.match(/\(/g) || []).length;
        const closes = (clean.match(/\)/g) || []).length;
        if (opens >= closes) break;
      }
      tail = clean.slice(-1) + tail;
      clean = clean.slice(0, -1);
    }
    if (!clean) return m;
    return `${pre}<a href="${clean}" target="_blank" rel="noopener noreferrer">${clean}</a>${tail}`;
  });
}

export function renderPlainText(text: unknown): string {
  return linkifyEscaped(escapeHtml(text ?? ''));
}

function stashOnEscape(
  source: string,
  stash: (lang: string, code: string) => string,
): string {
  let text = String(source ?? '').replace(/\r\n?/g, '\n');

  text = text.replace(/```([^\n`]*)\n([\s\S]*?)```/g, (_m, lang: string, code: string) => stash(lang, code));
  text = text.replace(/```([^\n`]*)\n([\s\S]*)$/, (_m, lang: string, code: string) => stash(lang, code));

  return text;
}

interface CachedBlock {
  lang: string;
  code: string;
}

export function renderMarkdown(source: unknown): string {
  if (source == null) return '';
  const textSource = String(source);
  const blockCache = new Map<number, CachedBlock>();
  const stashBlock = (lang: string, code: string): string => {
    const idx = blockCache.size;
    blockCache.set(idx, {
      lang: String(lang || '').trim().split(/\s+/)[0] || '',
      code: String(code).replace(/\n$/, ''),
    });
    return `\u0000B${idx}\u0000`;
  };
  const text = stashOnEscape(textSource, stashBlock);

  function blockHtml(idx: number): string {
    const block = blockCache.get(idx);
    if (!block) return '';
    return codeBlockHtml(block.lang || 'код', block.code);
  }

  function makeLink(rawUrl: string, labelHtml: string): string {
    if (/^https?:\/\//i.test(rawUrl) || /^mailto:/i.test(rawUrl)) {
      return `<a href="${rawUrl}" target="_blank" rel="noopener noreferrer">${labelHtml}</a>`;
    }
    if (!/^[a-z][a-z0-9+.-]*:/i.test(rawUrl) && /\.md(?:[?#].*)?$/i.test(rawUrl)) {
      return `<a href="#" data-memory-link="${rawUrl}">${labelHtml}</a>`;
    }
    if (/^#/.test(rawUrl)) return `<a href="${rawUrl}">${labelHtml}</a>`;
    return `<span class="link-plain">${labelHtml}</span>`;
  }

  function renderInline(line: string): string {
    const holders: string[] = [];
    const put = (html: string): string => {
      holders.push(html);
      return `\u0001${holders.length - 1}\u0001`;
    };
    let s = escapeHtml(line);
    s = s.replace(/\u0000B(\d+)\u0000/g, (_m, n: string) => put(blockHtml(Number(n))));
    s = s.replace(/`([^`\n]+)`/g, (_m, code: string) => put(`<code>${code}</code>`));
    s = s.replace(
      /\[([^\]\n]+)\]\(([^()\s]+)(?:\s+&quot;[^)]*&quot;)?\)/g,
      (_m, label: string, url: string) => put(makeLink(url, label)),
    );
    s = s.replace(/(^|[\s(«"])(https?:\/\/[^\s<]+)/g, (m, pre: string, url: string) => {
      let clean = url;
      let tail = '';
      while (/[.,;:!?)]$/.test(clean)) {
        if (clean.endsWith(')')) {
          const opens = (clean.match(/\(/g) || []).length;
          const closes = (clean.match(/\)/g) || []).length;
          if (opens >= closes) break;
        }
        tail = clean.slice(-1) + tail;
        clean = clean.slice(0, -1);
      }
      if (!clean) return m;
      return `${pre}${put(makeLink(clean, clean))}${tail}`;
    });
    s = s.replace(/\*\*([^\n]+?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_\n]+?)__/g, '<strong>$1</strong>');
    s = s.replace(/~~([^~\n]+?)~~/g, '<del>$1</del>');
    s = s.replace(/(^|[^\w*])\*([^\s*][^*\n]*?)\*(?=$|[^\w*])/g, '$1<em>$2</em>');
    s = s.replace(/(^|[\s(])_([^_\n]+?)_(?=$|[\s).,;:!?])/g, '$1<em>$2</em>');
    for (let pass = 0; pass < 5 && /\u0001\d+\u0001/.test(s); pass++) {
      s = s.replace(/\u0001(\d+)\u0001/g, (_m, n: string) => holders[Number(n)] ?? '');
    }
    return s;
  }

  function splitTableRow(line: string): string[] {
    let s = line.trim();
    if (s.startsWith('|')) s = s.slice(1);
    if (s.endsWith('|')) s = s.slice(0, -1);
    return s.split('|').map((c) => c.trim());
  }

  function isTableSeparator(line: string): boolean {
    if (!line || !line.includes('-')) return false;
    const cells = splitTableRow(line);
    return cells.length >= 1 && cells.every((c) => /^:?-{2,}:?$/.test(c));
  }

  function renderTable(header: string[], sep: string[], rows: string[][]): string {
    const aligns = sep.map((c) =>
      /^:-+:$/.test(c) ? 'center' : /^-+:$/.test(c) ? 'right' : /^:-+$/.test(c) ? 'left' : '',
    );
    const cell = (tag: string, value: string, idx: number): string => {
      const align = aligns[idx] ? ` style="text-align:${aligns[idx]}"` : '';
      return `<${tag}${align}>${renderInline(value || '')}</${tag}>`;
    };
    const thead = `<thead><tr>${header.map((c, idx) => cell('th', c, idx)).join('')}</tr></thead>`;
    const tbody = rows.length
      ? `<tbody>${rows.map((row) => `<tr>${header.map((_, idx) => cell('td', row[idx] || '', idx)).join('')}</tr>`).join('')}</tbody>`
      : '';
    return `<div class="table-wrap"><table>${thead}${tbody}</table></div>`;
  }

  function renderLines(src: string): string {
    const lines = src.split('\n');
    let out = '';
    let para: string[] = [];
    const flushPara = () => {
      if (!para.length) return;
      out += `<p>${para.map((l) => renderInline(l)).join('<br>')}</p>`;
      para = [];
    };
    const listItem = (text: string): string => {
      const t = text.replace(/^\[ \]\s+/, '☐ ').replace(/^\[[xX]\]\s+/, '☑ ');
      return `<li>${renderInline(t)}</li>`;
    };
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      const blockOnly = trimmed.match(/^\u0000B(\d+)\u0000$/);
      if (blockOnly) {
        flushPara();
        out += blockHtml(Number(blockOnly[1]));
        i += 1;
        continue;
      }
      if (!trimmed) {
        flushPara();
        i += 1;
        continue;
      }
      const heading = line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
      if (heading) {
        flushPara();
        const level = heading[1].length;
        out += `<h${level}>${renderInline(heading[2])}</h${level}>`;
        i += 1;
        continue;
      }
      if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
        flushPara();
        out += '<hr>';
        i += 1;
        continue;
      }
      if (/^\s{0,3}>\s?/.test(line)) {
        flushPara();
        const quoteLines: string[] = [];
        while (i < lines.length && /^\s{0,3}>\s?/.test(lines[i])) {
          quoteLines.push(lines[i].replace(/^\s{0,3}>\s?/, ''));
          i += 1;
        }
        out += `<blockquote>${renderLines(quoteLines.join('\n'))}</blockquote>`;
        continue;
      }
      if (trimmed.includes('|') && i + 1 < lines.length && lines[i + 1].includes('-')) {
        const sepCandidate = lines[i + 1];
        if (isTableSeparator(sepCandidate)) {
          const header = splitTableRow(line);
          const sep = splitTableRow(sepCandidate);
          if (header.length === sep.length && (line.includes('|') || sepCandidate.includes('|'))) {
            flushPara();
            i += 2;
            const rows: string[][] = [];
            while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
              rows.push(splitTableRow(lines[i]));
              i += 1;
            }
            out += renderTable(header, sep, rows);
            continue;
          }
        }
      }
      const listMatch = line.match(/^\s*([-*+]|\d+[.)])\s+(.*)$/);
      if (listMatch) {
        flushPara();
        const ordered = /^\d/.test(listMatch[1]);
        const items: string[] = [];
        while (i < lines.length) {
          const lm = lines[i].match(/^\s*([-*+]|\d+[.)])\s+(.*)$/);
          if (lm) {
            if (/^\d/.test(lm[1]) !== ordered) break;
            items.push(lm[2]);
            i += 1;
            continue;
          }
          if (
            items.length &&
            lines[i].trim() &&
            !/^\s*(#{1,6}\s|>)/.test(lines[i]) &&
            !/^\u0000B\d+\u0000$/.test(lines[i].trim())
          ) {
            items[items.length - 1] += ' ' + lines[i].trim();
            i += 1;
            continue;
          }
          break;
        }
        const tag = ordered ? 'ol' : 'ul';
        out += `<${tag}>${items.map((t) => listItem(t)).join('')}</${tag}>`;
        continue;
      }
      para.push(line.replace(/^\s+/, ''));
      i += 1;
    }
    flushPara();
    return out;
  }

  return renderLines(text);
}
