'use client';

import { trackUmami } from './analytics';

export interface QuotePostcardInput {
  slug: string;
  quote: string;
  author: string;
  bookTitle: string;
  chapterHint?: string;
}

export type QuoteCardOutcome = 'shared' | 'downloaded' | 'cancelled' | 'error';

const CARD_W = 1080;
const CARD_H = 1350;

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];

  const lines: string[] = [];
  let line = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${line} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        let clipped = rest;
        while (clipped.length > 4 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1).trimEnd();
        }
        lines.push(ctx.measureText(rest).width <= maxWidth ? rest : `${clipped}…`);
        return lines;
      }
    }
  }
  lines.push(line);
  return lines;
}

export async function renderQuotePostcardBlob(input: QuotePostcardInput): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Warm parchment background
  ctx.fillStyle = '#f7f4ec';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Vintage double border
  ctx.strokeStyle = '#dcd5c9';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, CARD_W - 84, CARD_H - 84);

  ctx.strokeStyle = '#d8bf86';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(58, 58, CARD_W - 116, CARD_H - 116);

  // Minimal geometric cross mark at top
  const cx = CARD_W / 2;
  ctx.strokeStyle = '#866c42';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx, 122);
  ctx.lineTo(cx, 178);
  ctx.moveTo(cx - 20, 141);
  ctx.lineTo(cx + 20, 141);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#866c42';
  ctx.font = '700 20px "Courier New", monospace';
  ctx.fillText('SACRED AUDIO LIBRARY', cx, 226);

  // Subtle decorative divider
  ctx.strokeStyle = '#d8bf86';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 90, 258);
  ctx.lineTo(cx + 90, 258);
  ctx.stroke();

  // Dynamic quote typography
  const quoteClean = input.quote.trim().replace(/^["“]+|["”]+$/g, '');
  const charLen = quoteClean.length;
  const fontSize = charLen > 240 ? 38 : charLen > 160 ? 44 : charLen > 95 ? 50 : 56;
  const lineHeight = Math.round(fontSize * 1.42);
  const maxWidth = CARD_W - 220;

  ctx.fillStyle = '#342d35';
  ctx.font = `italic 400 ${fontSize}px Georgia, serif`;
  const lines = wrapTextLines(ctx, `“${quoteClean}”`, maxWidth, 10);

  const blockHeight = lines.length * lineHeight;
  const areaTop = 290;
  const areaBottom = 945;
  let y = Math.round(areaTop + (areaBottom - areaTop - blockHeight) / 2 + fontSize * 0.8);

  for (const line of lines) {
    ctx.fillText(line, cx, y);
    y += lineHeight;
  }

  // Lower ornamental rule
  ctx.strokeStyle = '#d8bf86';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 110, 976);
  ctx.lineTo(cx + 110, 976);
  ctx.stroke();

  // Author + Book Title
  ctx.fillStyle = '#422d40';
  ctx.font = '400 34px Georgia, serif';
  ctx.fillText(input.author, cx, 1036);

  ctx.fillStyle = '#5e565d';
  ctx.font = 'italic 400 26px Georgia, serif';
  const metaLine = input.chapterHint
    ? `${input.bookTitle} · ${input.chapterHint}`
    : input.bookTitle;
  const metaLines = wrapTextLines(ctx, metaLine, CARD_W - 200, 2);
  let my = 1082;
  for (const ml of metaLines) {
    ctx.fillText(ml, cx, my);
    my += 34;
  }

  // Clean plum attribution bar
  const barY = CARD_H - 178;
  ctx.fillStyle = '#422d40';
  ctx.fillRect(58, barY, CARD_W - 116, 120);

  ctx.fillStyle = '#f7f4ec';
  ctx.font = '400 30px Georgia, serif';
  ctx.fillText('divinepilgrim.com/library', cx, barY + 56);

  ctx.fillStyle = '#d8bf86';
  ctx.font = '600 17px "Courier New", monospace';
  ctx.fillText('FREE PUBLIC-DOMAIN AUDIOBOOKS & CLASSICS', cx, barY + 90);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not export postcard PNG.'));
      },
      'image/png',
      1
    );
  });
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadQuotePostcard(
  input: QuotePostcardInput
): Promise<QuoteCardOutcome> {
  if (typeof document === 'undefined') return 'error';
  try {
    const blob = await renderQuotePostcardBlob(input);
    const fileName = `divine-pilgrim-quote-${input.slug}.png`;
    triggerDownload(blob, fileName);
    trackUmami('quote_card_downloaded', { slug: input.slug, method: 'download' });
    return 'downloaded';
  } catch {
    return 'error';
  }
}

export async function shareQuotePostcard(
  input: QuotePostcardInput
): Promise<QuoteCardOutcome> {
  if (typeof document === 'undefined') return 'error';
  try {
    const blob = await renderQuotePostcardBlob(input);
    const fileName = `divine-pilgrim-quote-${input.slug}.png`;
    const file = new File([blob], fileName, { type: 'image/png' });
    const shareUrl = `https://www.divinepilgrim.com/library/${encodeURIComponent(input.slug)}?utm_source=quote_card&utm_medium=share`;

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function'
    ) {
      try {
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `${input.bookTitle} — ${input.author}`,
            text: `“${input.quote.trim()}” — ${input.author} (${input.bookTitle})`,
            url: shareUrl,
          });
          trackUmami('quote_card_downloaded', { slug: input.slug, method: 'native_share' });
          return 'shared';
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return 'cancelled';
      }
    }

    triggerDownload(blob, fileName);
    trackUmami('quote_card_downloaded', { slug: input.slug, method: 'download' });
    return 'downloaded';
  } catch {
    return 'error';
  }
}
