'use client';

import { trackUmami } from './analytics';

export interface DailyShareCardData {
  dateLabel: string;
  dayKey: string;
  saintName: string;
  saintMeta: string;
  scriptureClue: string;
  scriptureMeta: string;
  churchName: string;
  churchMeta: string;
}

export interface SaintShareCardData {
  saintId: string;
  saintName: string;
  feastDay: string;
  eraSpan: string;
  subtitle?: string;
  summary?: string;
  quote?: string;
}

export type ShareCardOutcome = 'shared' | 'downloaded' | 'cancelled' | 'error';

const CARD_W = 1080;
const CARD_H = 1920;

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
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
        while (
          clipped.length > 4 &&
          ctx.measureText(`${clipped}…`).width > maxWidth
        ) {
          clipped = clipped.slice(0, -1).trimEnd();
        }
        lines.push(
          ctx.measureText(rest).width <= maxWidth ? rest : `${clipped}…`,
        );
        return lines;
      }
    }
  }
  lines.push(line);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawCardFrame(
  ctx: CanvasRenderingContext2D,
  dateLabel: string,
) {
  // Parchment background
  ctx.fillStyle = '#f7f4ec';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Subtle double editorial hairline frame
  ctx.strokeStyle = '#dcd5c9';
  ctx.lineWidth = 2;
  ctx.strokeRect(44, 44, CARD_W - 88, CARD_H - 88);

  ctx.strokeStyle = '#d8bf86';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(58, 58, CARD_W - 116, CARD_H - 116);

  // Top cross emblem (geometric line cross)
  const cx = CARD_W / 2;
  ctx.strokeStyle = '#866c42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, 114);
  ctx.lineTo(cx, 174);
  ctx.moveTo(cx - 21, 134);
  ctx.lineTo(cx + 21, 134);
  ctx.stroke();

  // Brand eyebrow
  ctx.textAlign = 'center';
  ctx.fillStyle = '#866c42';
  ctx.font = '700 22px "Courier New", monospace';
  ctx.fillText('DIVINE PILGRIM', cx, 222);

  if (dateLabel) {
    ctx.fillStyle = '#746b70';
    ctx.font = '600 20px "Courier New", monospace';
    ctx.fillText(dateLabel.toUpperCase(), cx, 260);
  }

  // Horizontal divider
  ctx.strokeStyle = '#dcd5c9';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(110, 294);
  ctx.lineTo(CARD_W - 110, 294);
  ctx.stroke();
}

function drawFooterBar(ctx: CanvasRenderingContext2D) {
  const barY = CARD_H - 252;
  ctx.fillStyle = '#422d40';
  ctx.fillRect(58, barY, CARD_W - 116, 194);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7f4ec';
  ctx.font = '400 38px Georgia, serif';
  ctx.fillText('Read & listen free at DivinePilgrim.com', CARD_W / 2, barY + 86);

  ctx.fillStyle = '#d8bf86';
  ctx.font = '600 20px "Courier New", monospace';
  ctx.fillText(
    '365 SAINTS  ·  SCRIPTURE  ·  DOCTORS  ·  AUDIO JOURNEYS',
    CARD_W / 2,
    barY + 138,
  );
}

function drawSectionCard(
  ctx: CanvasRenderingContext2D,
  y: number,
  h: number,
  kicker: string,
  title: string,
  detail: string,
  italicTitle = false,
) {
  const x = 94;
  const w = CARD_W - 188;
  drawRoundedRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = '#fbf9f2';
  ctx.fill();
  ctx.strokeStyle = '#dcd5c9';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#866c42';
  ctx.font = '700 20px "Courier New", monospace';
  ctx.fillText(kicker.toUpperCase(), x + 46, y + 66);

  const fontStyle = italicTitle ? 'italic ' : '';
  ctx.fillStyle = '#342d35';
  ctx.font = `${fontStyle}400 44px Georgia, serif`;
  const maxLines = italicTitle ? 5 : 3;
  const titleLines = wrapLines(ctx, title, w - 92, maxLines);

  let textY = y + 132;
  for (const line of titleLines) {
    ctx.fillText(line, x + 46, textY);
    textY += 56;
  }

  ctx.fillStyle = '#5e565d';
  ctx.font = '400 26px Arial, Helvetica, sans-serif';
  const detailLines = wrapLines(ctx, detail, w - 92, 2);
  let detailY = y + h - 46 - (detailLines.length - 1) * 34;
  for (const dLine of detailLines) {
    ctx.fillText(dLine, x + 46, detailY);
    detailY += 34;
  }
}

async function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not generate image blob'));
      },
      'image/png',
      1,
    );
  });
}

async function deliverCardPng(
  blob: Blob,
  fileName: string,
  shareTitle: string,
  shareText: string,
  shareUrl: string,
  kind: 'daily' | 'saint',
): Promise<ShareCardOutcome> {
  const file = new File([blob], fileName, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        trackUmami('daily_card_shared', { method: 'native_image', kind });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  trackUmami('daily_card_shared', { method: 'download', kind });
  return 'downloaded';
}

export async function shareOrDownloadDailyCard(
  data: DailyShareCardData,
): Promise<ShareCardOutcome> {
  if (typeof document === 'undefined') return 'error';
  try {
    const canvas = document.createElement('canvas');
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'error';

    drawCardFrame(ctx, data.dateLabel || 'Daily Reflection');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#342d35';
    ctx.font = '400 54px Georgia, serif';
    ctx.fillText('Today on Divine Pilgrim', CARD_W / 2, 376);

    drawSectionCard(
      ctx,
      432,
      340,
      'SAINT OF THE DAY',
      data.saintName,
      data.saintMeta,
    );

    drawSectionCard(
      ctx,
      804,
      450,
      'DAILY SCRIPTURE CHALLENGE · CLUE 1 OF 6',
      data.scriptureClue ? `“${data.scriptureClue}”` : 'Six clues. One biblical discovery.',
      data.scriptureMeta,
      true,
    );

    drawSectionCard(
      ctx,
      1286,
      320,
      'ARCHITECTURE OF THE DAY',
      data.churchName,
      data.churchMeta,
    );

    drawFooterBar(ctx);

    const blob = await canvasToBlob(canvas);
    const slugDate = data.dayKey || 'today';
    return deliverCardPng(
      blob,
      `divine-pilgrim-today-${slugDate}.png`,
      'Today on Divine Pilgrim',
      `Today's Saint (${data.saintName}) and Daily Scripture Clue on Divine Pilgrim`,
      'https://www.divinepilgrim.com/?utm_source=share_card&utm_medium=story',
      'daily',
    );
  } catch {
    return 'error';
  }
}

export async function shareOrDownloadSaintCard(
  data: SaintShareCardData,
): Promise<ShareCardOutcome> {
  if (typeof document === 'undefined') return 'error';
  try {
    const canvas = document.createElement('canvas');
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'error';

    drawCardFrame(ctx, `FEAST DAY: ${data.feastDay}`);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#866c42';
    ctx.font = '700 22px "Courier New", monospace';
    ctx.fillText('365 SAINTS ARCHIVE', CARD_W / 2, 374);

    ctx.fillStyle = '#342d35';
    ctx.font = '400 62px Georgia, serif';
    const nameLines = wrapLines(ctx, data.saintName, CARD_W - 180, 3);
    let y = 456;
    for (const line of nameLines) {
      ctx.fillText(line, CARD_W / 2, y);
      y += 74;
    }

    if (data.eraSpan) {
      ctx.fillStyle = '#5e565d';
      ctx.font = '400 28px Arial, Helvetica, sans-serif';
      ctx.fillText(data.eraSpan, CARD_W / 2, y + 12);
    }

    const bodyStart = Math.max(y + 72, 680);
    if (data.quote) {
      drawSectionCard(
        ctx,
        bodyStart,
        420,
        'WORDS TO PONDER',
        `“${data.quote}”`,
        data.saintName,
        true,
      );
      drawSectionCard(
        ctx,
        bodyStart + 452,
        450,
        'SACRED PILGRIMAGE & PODCAST',
        data.subtitle || `Walk the stops of ${data.saintName}`,
        data.summary ||
          'Listen to the two-voice Claire & Andrew discussion and explore every historical stop.',
      );
    } else {
      drawSectionCard(
        ctx,
        bodyStart,
        660,
        'SACRED PILGRIMAGE & PODCAST',
        data.subtitle || data.saintName,
        data.summary ||
          'Walk the historical stops and listen to the two-voice Claire & Andrew podcast free.',
      );
    }

    drawFooterBar(ctx);

    const blob = await canvasToBlob(canvas);
    const safeId = data.saintId.replace(/[^a-z0-9-]/gi, '-').toLowerCase();
    return deliverCardPng(
      blob,
      `divine-pilgrim-${safeId}.png`,
      `${data.saintName} — Divine Pilgrim`,
      `Explore the pilgrimage stops and podcast of ${data.saintName} on Divine Pilgrim`,
      `https://www.divinepilgrim.com/saints/${encodeURIComponent(data.saintId)}?utm_source=share_card&utm_medium=story`,
      'saint',
    );
  } catch {
    return 'error';
  }
}
