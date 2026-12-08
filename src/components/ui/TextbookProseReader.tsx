import React, { useMemo, useState } from 'react';
import { BookOpenCheck, Download, Maximize2, Minimize2, Sparkles, Type as TypeIcon } from 'lucide-react';
import { btnPrimaryCls, btnSecondaryCls } from './Primitives';

function renderInlineFormatting(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={k++} className="font-semibold text-slate-900 dark:text-slate-50">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={k++} className="italic text-slate-800 dark:text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

interface ParsedSectionToc {
  id: string;
  title: string;
}

export function TextbookProseReader({
  heading,
  markdown,
  wordCount,
  isStreaming,
  streamPhase,
  onGenerate,
  onRegenerate,
  onDownload,
}: {
  heading: string;
  markdown: string;
  wordCount: number;
  isStreaming?: boolean;
  streamPhase?: string;
  onGenerate?: () => void;
  onRegenerate?: () => void;
  onDownload?: () => void;
}) {
  const [fontSize, setFontSize] = useState<'comfortable' | 'large'>('comfortable');
  const [focusMode, setFocusMode] = useState(false);

  const { toc, blocks } = useMemo(() => {
    const lines = markdown.split('\n');
    const extractedToc: ParsedSectionToc[] = [];
    const parsedBlocks: React.ReactNode[] = [];
    let listBuffer: { ordered: boolean; items: string[] } | null = null;
    let bKey = 0;

    const flushList = () => {
      if (!listBuffer) return;
      const ListTag = listBuffer.ordered ? 'ol' : 'ul';
      parsedBlocks.push(
        <ListTag
          key={`list-${bKey++}`}
          className={`my-4 space-y-2.5 pl-6 ${
            listBuffer.ordered ? 'list-decimal' : 'list-disc'
          } text-slate-700 dark:text-slate-300`}
        >
          {listBuffer.items.map((item, i) => (
            <li key={i} className="leading-relaxed">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ListTag>
      );
      listBuffer = null;
    };

    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i].trim();
      if (!raw) {
        flushList();
        continue;
      }

      if (raw === '---') {
        flushList();
        parsedBlocks.push(
          <hr
            key={`hr-${bKey++}`}
            className="my-8 border-t border-slate-200 dark:border-slate-800"
          />
        );
        continue;
      }

      if (raw.startsWith('## ')) {
        flushList();
        const title = raw.slice(3).trim();
        const id = `bab-${extractedToc.length + 1}`;
        extractedToc.push({ id, title });
        parsedBlocks.push(
          <h3
            id={id}
            key={`h2-${bKey++}`}
            className="scroll-mt-20 mt-8 mb-3 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 border-b border-slate-200 pb-2 dark:border-slate-800"
          >
            {renderInlineFormatting(title)}
          </h3>
        );
        continue;
      }

      if (raw.startsWith('### ')) {
        flushList();
        const title = raw.slice(4).trim();
        parsedBlocks.push(
          <h4
            key={`h3-${bKey++}`}
            className="mt-6 mb-2 text-base font-semibold text-blue-700 dark:text-blue-300"
          >
            {renderInlineFormatting(title)}
          </h4>
        );
        continue;
      }

      if (raw.startsWith('#### ')) {
        flushList();
        const title = raw.slice(5).trim();
        parsedBlocks.push(
          <h5
            key={`h4-${bKey++}`}
            className="mt-4 mb-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            {renderInlineFormatting(title)}
          </h5>
        );
        continue;
      }

      if (raw.startsWith('> ')) {
        flushList();
        const quoteText = raw.slice(2).trim();
        parsedBlocks.push(
          <blockquote
            key={`bq-${bKey++}`}
            className="my-5 rounded-lg border border-blue-500/30 bg-blue-500/5 px-5 py-4 text-sm italic leading-7 text-slate-800 dark:text-slate-200"
          >
            {renderInlineFormatting(quoteText)}
          </blockquote>
        );
        continue;
      }

      const orderedMatch = raw.match(/^(\d+)\.\s+(.*)$/);
      if (orderedMatch) {
        if (!listBuffer || !listBuffer.ordered) {
          flushList();
          listBuffer = { ordered: true, items: [] };
        }
        listBuffer.items.push(orderedMatch[2]);
        continue;
      }

      if (raw.startsWith('- ') || raw.startsWith('* ')) {
        if (!listBuffer || listBuffer.ordered) {
          flushList();
          listBuffer = { ordered: false, items: [] };
        }
        listBuffer.items.push(raw.slice(2));
        continue;
      }

      flushList();
      parsedBlocks.push(
        <p key={`p-${bKey++}`} className="my-4 text-slate-700 dark:text-slate-300">
          {renderInlineFormatting(raw)}
        </p>
      );
    }

    flushList();
    return { toc: extractedToc, blocks: parsedBlocks };
  }, [markdown]);

  const readingMinutes = Math.max(1, Math.round(wordCount / 200));
  const meetsMinimum = wordCount >= 5000;

  const readerSurface = (
    <div
      className={`${
        focusMode
          ? 'fixed inset-0 z-50 overflow-y-auto bg-slate-50 p-4 sm:p-8 dark:bg-[#090E1A]'
          : 'rounded-xl border border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0B1220]'
      }`}
    >
      {/* Editorial Top Toolbar */}
      <div
        className={`flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between ${
          focusMode ? 'mx-auto max-w-4xl rounded-t-xl bg-white dark:bg-[#0F172A]' : ''
        }`}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-semibold">
              <BookOpenCheck className="h-3.5 w-3.5" />
              Naskah Teksbook Komprehensif
            </span>
            <span className="text-slate-400">·</span>
            <span
              className={`rounded px-2 py-0.5 font-semibold ${
                meetsMinimum
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {wordCount.toLocaleString('id-ID')} kata {meetsMinimum ? '(>= 5.000 Kata Terpenuhi)' : '(Target >= 5.000 Kata)'}
            </span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500 dark:text-slate-400">~{readingMinutes} menit baca</span>
          </div>
          {isStreaming && streamPhase && (
            <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
              Sedang menyusun: {streamPhase}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setFontSize((f) => (f === 'comfortable' ? 'large' : 'comfortable'))}
            className={btnSecondaryCls}
          >
            <TypeIcon className="h-3.5 w-3.5" />
            {fontSize === 'comfortable' ? 'Huruf Besar' : 'Huruf Normal'}
          </button>

          <button
            type="button"
            onClick={() => setFocusMode((m) => !m)}
            className={btnSecondaryCls}
          >
            {focusMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {focusMode ? 'Tutup Layar Penuh' : 'Mode Baca Fokus'}
          </button>

          {onDownload && markdown.trim().length > 0 && (
            <button type="button" onClick={onDownload} className={btnSecondaryCls}>
              <Download className="h-3.5 w-3.5" />
              Unduh (.md)
            </button>
          )}

          {onRegenerate && !isStreaming && (
            <button type="button" onClick={onRegenerate} className={btnSecondaryCls}>
              <Sparkles className="h-3.5 w-3.5" />
              Susun Ulang (&gt;= 5.000 Kata)
            </button>
          )}

          {!markdown.trim() && onGenerate && !isStreaming && (
            <button type="button" onClick={onGenerate} className={btnPrimaryCls}>
              <Sparkles className="h-3.5 w-3.5" />
              Susun Edisi Lengkap (&gt;= 5.000 Kata)
            </button>
          )}
        </div>
      </div>

      {/* Table of Contents + Narrative Canvas */}
      <div
        className={`${
          focusMode
            ? 'mx-auto max-w-4xl rounded-b-xl border-x border-b border-slate-200 bg-white p-6 sm:p-10 dark:border-slate-800 dark:bg-[#0B1220]'
            : 'p-5 sm:p-8'
        }`}
      >
        {toc.length > 0 && (
          <nav
            aria-label="Daftar Isi Sub-Materi"
            className="mb-8 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0F172A]"
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Struktur Bab · {heading}
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {toc.map((t) => (
                <a
                  key={t.id}
                  href={`#${t.id}`}
                  className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 truncate"
                >
                  {t.title}
                </a>
              ))}
            </div>
          </nav>
        )}

        <div
          className={`mx-auto max-w-3xl font-sans ${
            fontSize === 'large' ? 'text-[17px] leading-[1.9]' : 'text-[15px] leading-[1.85]'
          }`}
        >
          {blocks}
        </div>
      </div>
    </div>
  );

  return readerSurface;
}
