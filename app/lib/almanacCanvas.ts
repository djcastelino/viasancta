'use client';

import {
  ALMANAC_THEMES,
  groupMilestonesByMonth,
  type AlmanacLayout,
  type AlmanacTheme,
  type AlmanacThemeId,
  type FamilyAlmanacState,
  type MedallionSymbol,
} from './feastAlmanac';

function wrapLines(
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

function drawMedallionCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  symbol: MedallionSymbol,
  theme: AlmanacTheme
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = theme.surface;
  ctx.fill();
  ctx.lineWidth = Math.max(2, radius * 0.08);
  ctx.strokeStyle = theme.rule;
  ctx.stroke();

  ctx.translate(cx, cy);
  ctx.strokeStyle = theme.accent;
  ctx.fillStyle = theme.accent;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = radius * 0.56;
  ctx.lineWidth = Math.max(2, radius * 0.085);

  if (symbol === 'chi-rho') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(0, s);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 0.16, -s * 0.42, s * 0.34, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, -s * 0.25);
    ctx.lineTo(s * 0.55, s * 0.72);
    ctx.moveTo(s * 0.55, -s * 0.25);
    ctx.lineTo(-s * 0.55, s * 0.72);
    ctx.stroke();
  } else if (symbol === 'cross') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(0, s);
    ctx.moveTo(-s * 0.7, -s * 0.28);
    ctx.lineTo(s * 0.7, -s * 0.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -s * 0.28, s * 0.32, 0, Math.PI * 2);
    ctx.stroke();
  } else if (symbol === 'rose') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.1, s * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * s * 0.4, -s * 0.1 + Math.sin(a) * s * 0.4, s * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, s * 0.55);
    ctx.lineTo(0, s);
    ctx.stroke();
  } else if (symbol === 'dove') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.85, s * 0.25);
    ctx.quadraticCurveTo(0, -s * 0.6, s * 0.85, -s * 0.45);
    ctx.quadraticCurveTo(s * 0.3, s * 0.25, -s * 0.85, s * 0.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, -s * 0.05);
    ctx.lineTo(-s * 0.6, -s * 0.75);
    ctx.lineTo(s * 0.05, -s * 0.3);
    ctx.stroke();
  } else if (symbol === 'lily') {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.9);
    ctx.lineTo(0, -s * 0.85);
    ctx.moveTo(0, -s * 0.05);
    ctx.quadraticCurveTo(-s * 0.75, -s * 0.7, -s * 0.7, s * 0.05);
    ctx.moveTo(0, -s * 0.05);
    ctx.quadraticCurveTo(s * 0.75, -s * 0.7, s * 0.7, s * 0.05);
    ctx.stroke();
  } else if (symbol === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.85, s * 0.55);
    ctx.lineTo(-s * 0.65, -s * 0.35);
    ctx.lineTo(-s * 0.22, s * 0.1);
    ctx.lineTo(0, -s * 0.65);
    ctx.lineTo(s * 0.22, s * 0.1);
    ctx.lineTo(s * 0.65, -s * 0.35);
    ctx.lineTo(s * 0.85, s * 0.55);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.75, s * 0.82);
    ctx.lineTo(s * 0.75, s * 0.82);
    ctx.stroke();
  } else if (symbol === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 - Math.PI / 2;
      const r = i % 2 === 0 ? s * 0.95 : s * 0.3;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (symbol === 'anchor') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.65, s * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.43);
    ctx.lineTo(0, s * 0.85);
    ctx.moveTo(-s * 0.45, -s * 0.1);
    ctx.lineTo(s * 0.45, -s * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, s * 0.2, s * 0.65, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  } else {
    // chalice
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, -s * 0.65);
    ctx.lineTo(s * 0.55, -s * 0.65);
    ctx.arc(0, -s * 0.2, s * 0.55, 0, Math.PI);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.lineTo(0, s * 0.85);
    ctx.moveTo(-s * 0.45, s * 0.85);
    ctx.lineTo(s * 0.45, s * 0.85);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: AlmanacTheme,
  padOuter: number,
  padInner: number
) {
  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = theme.rule;
  ctx.lineWidth = Math.max(3, Math.round(w * 0.002));
  ctx.strokeRect(padOuter, padOuter, w - padOuter * 2, h - padOuter * 2);

  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = Math.max(2, Math.round(w * 0.0012));
  ctx.strokeRect(padInner, padInner, w - padInner * 2, h - padInner * 2);

  // Subtle corner diamond ornaments
  const d = Math.round(w * 0.008);
  const corners = [
    [padInner, padInner],
    [w - padInner, padInner],
    [padInner, h - padInner],
    [w - padInner, h - padInner],
  ];
  ctx.fillStyle = theme.accent;
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - d);
    ctx.lineTo(cx + d, cy);
    ctx.lineTo(cx, cy + d);
    ctx.lineTo(cx - d, cy);
    ctx.closePath();
    ctx.fill();
  }
}

export async function downloadAlmanacPng(
  state: FamilyAlmanacState,
  themeId: AlmanacThemeId,
  layout: AlmanacLayout
): Promise<{ ok: boolean; fileName: string; width: number; height: number }> {
  const theme = ALMANAC_THEMES[themeId] || ALMANAC_THEMES.ivory;
  const isPortrait = layout === 'portrait';
  const W = isPortrait ? 2550 : 1600;
  const H = isPortrait ? 3300 : 1600;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { ok: false, fileName: '', width: W, height: H };
  }

  const padOuter = isPortrait ? 90 : 54;
  const padInner = isPortrait ? 118 : 74;
  drawFrame(ctx, W, H, theme, padOuter, padInner);

  const cx = W / 2;
  const headerCrossY = isPortrait ? 220 : 140;
  const crossLen = isPortrait ? 42 : 28;
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = isPortrait ? 5 : 3.5;
  ctx.beginPath();
  ctx.moveTo(cx, headerCrossY - crossLen);
  ctx.lineTo(cx, headerCrossY + crossLen);
  ctx.moveTo(cx - crossLen * 0.65, headerCrossY - crossLen * 0.25);
  ctx.lineTo(cx + crossLen * 0.65, headerCrossY - crossLen * 0.25);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = theme.secondary;
  ctx.font = `700 ${isPortrait ? 30 : 20}px "Courier New", monospace`;
  ctx.fillText('FAMILY FEAST-DAY ALMANAC', cx, isPortrait ? 318 : 202);

  const titleText = state.title.trim() || 'Our Family Feast-Day Almanac';
  ctx.fillStyle = theme.ink;
  ctx.font = `400 ${isPortrait ? 96 : 62}px Georgia, serif`;
  const titleLines = wrapLines(ctx, titleText, W - padInner * 2 - 120, 2);
  let cursorY = isPortrait ? 430 : 276;
  for (const tl of titleLines) {
    ctx.fillText(tl, cx, cursorY);
    cursorY += isPortrait ? 110 : 72;
  }

  if (state.subtitle.trim()) {
    ctx.fillStyle = theme.muted;
    ctx.font = `italic 400 ${isPortrait ? 42 : 28}px Georgia, serif`;
    ctx.fillText(state.subtitle.trim().slice(0, 90), cx, cursorY - (isPortrait ? 18 : 10));
    cursorY += isPortrait ? 48 : 30;
  }

  // Divider under header
  ctx.strokeStyle = theme.rule;
  ctx.lineWidth = isPortrait ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(padInner + (isPortrait ? 110 : 80), cursorY + 10);
  ctx.lineTo(W - padInner - (isPortrait ? 110 : 80), cursorY + 10);
  ctx.stroke();

  const footerH = isPortrait ? 170 : 112;
  const footerY = H - padInner - footerH;
  const bodyTop = cursorY + (isPortrait ? 78 : 48);
  const bodyBottom = footerY - (isPortrait ? 46 : 30);
  const bodyH = bodyBottom - bodyTop;

  const flat = groupMilestonesByMonth(state.milestones).flatMap((g) =>
    g.items.map((item) => ({ ...item, monthName: g.monthName }))
  );

  const useTwoCols = !isPortrait || flat.length > 6;
  const cols = useTwoCols ? 2 : 1;
  const colGap = isPortrait ? 84 : 46;
  const innerW = W - padInner * 2 - (isPortrait ? 160 : 88);
  const colW = (innerW - colGap * (cols - 1)) / cols;
  const rows = Math.max(1, Math.ceil(flat.length / cols));
  const rowH = Math.min(isPortrait ? 310 : 185, bodyH / rows);
  const startX = padInner + (isPortrait ? 80 : 44);

  flat.forEach((item, idx) => {
    const col = Math.floor(idx / rows);
    const row = idx % rows;
    const x = startX + col * (colW + colGap);
    const y = bodyTop + row * rowH;

    // Subtle card hairline divider
    ctx.strokeStyle = theme.rule;
    ctx.lineWidth = 1.5;
    if (row > 0) {
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + colW, y - 6);
      ctx.stroke();
    }

    const radius = isPortrait ? (useTwoCols ? 44 : 58) : 34;
    drawMedallionCanvas(ctx, x + radius + 8, y + rowH * 0.44, radius, item.feast.symbol, theme);

    const textX = x + radius * 2 + (isPortrait ? 34 : 24);
    const textW = colW - (radius * 2 + (isPortrait ? 42 : 30));
    ctx.textAlign = 'left';

    const dateLine = `${item.monthName.toUpperCase()} ${item.day}${item.year ? ` · ${item.year}` : ''} — ${item.type.toUpperCase()}`;
    ctx.fillStyle = theme.accent;
    ctx.font = `700 ${isPortrait ? (useTwoCols ? 21 : 24) : 16}px "Courier New", monospace`;
    const dateClipped = wrapLines(ctx, dateLine, textW, 1)[0] || '';
    ctx.fillText(dateClipped, textX, y + (isPortrait ? 42 : 30));

    ctx.fillStyle = theme.ink;
    ctx.font = `400 ${isPortrait ? (useTwoCols ? 42 : 50) : 30}px Georgia, serif`;
    const nameClipped = wrapLines(ctx, item.name || 'Family Member', textW, 1)[0] || '';
    ctx.fillText(nameClipped, textX, y + (isPortrait ? 92 : 64));

    ctx.fillStyle = theme.secondary;
    ctx.font = `600 ${isPortrait ? (useTwoCols ? 25 : 30) : 19}px Arial, Helvetica, sans-serif`;
    const saintClipped = wrapLines(ctx, `Feast: ${item.feast.saintName}`, textW, 1)[0] || '';
    ctx.fillText(saintClipped, textX, y + (isPortrait ? 132 : 92));

    if (rowH >= (isPortrait ? 195 : 135)) {
      ctx.fillStyle = theme.muted;
      ctx.font = `italic 400 ${isPortrait ? (useTwoCols ? 23 : 27) : 16}px Georgia, serif`;
      const blessLines = wrapLines(ctx, item.feast.blessing, textW, isPortrait ? 2 : 1);
      let by = y + (isPortrait ? 172 : 120);
      for (const bl of blessLines) {
        ctx.fillText(bl, textX, by);
        by += isPortrait ? 31 : 22;
      }
    }
  });

  // Footer attribution bar (subtle, zero watermark across poster body)
  ctx.fillStyle = theme.footerBg;
  ctx.fillRect(padInner, footerY, W - padInner * 2, footerH);
  ctx.textAlign = 'center';
  ctx.fillStyle = theme.footerInk;
  ctx.font = `400 ${isPortrait ? 42 : 28}px Georgia, serif`;
  ctx.fillText('divinepilgrim.com/almanac', cx, footerY + (isPortrait ? 82 : 54));

  ctx.fillStyle = theme.footerSub;
  ctx.font = `600 ${isPortrait ? 22 : 15}px "Courier New", monospace`;
  ctx.fillText(
    'DIVINE PILGRIM  ·  365 SAINTS & FAMILY KEEPSAKE STUDIO',
    cx,
    footerY + (isPortrait ? 128 : 86)
  );

  const safeSlug = titleText
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'family-almanac';
  const fileName = `divine-pilgrim-${safeSlug}-${layout}.png`;

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/png', 1);
  });
  if (!blob) return { ok: false, fileName, width: W, height: H };

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);

  return { ok: true, fileName, width: W, height: H };
}
