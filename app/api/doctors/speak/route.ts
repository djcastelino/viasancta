import { NextRequest, NextResponse } from 'next/server';
import { apiError, readInput, ServiceError } from '@/app/lib/ai';
import { guardApiRequest } from '@/app/lib/apiGuard';
import { synthesize, synthesizeDialogue, type DialogueTurn } from '@/app/lib/speech';

export const maxDuration = 60;

const DOCTORS_API_BASE =
  process.env.DOCTORS_LIBRARY_API_URL ||
  'https://reels.192-227-172-231.sslip.io/doctors-api';

export async function POST(request: NextRequest) {
  try {
    guardApiRequest(request, {
      bucket: 'tts-speak',
      maxRequests: 20,
      windowMs: 10 * 60 * 1000,
    });
    const input = await readInput(request);
    const rawDialogue = Array.isArray(input.dialogue) ? input.dialogue : null;
    const text = typeof input.text === 'string' ? input.text.trim().slice(0, 3600) : '';
    const rate = typeof input.rate === 'number' && input.rate >= 0.6 && input.rate <= 1.6 ? input.rate : 1;

    const turns: DialogueTurn[] = rawDialogue
      ? rawDialogue
          .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
          .map((t) => ({
            speaker: (String(t.speaker || '').toLowerCase().startsWith('claire') ? 'Claire' : 'Andrew') as 'Claire' | 'Andrew',
            text: String(t.text || '').replace(/\[\d+\]/g, '').replace(/^(?:(?:Summary|Claire|Andrew)(?:\s+speaking)?)\s*[:—-]\s*/i, '').replace(/\s+/g, ' ').trim().slice(0, 1600),
          }))
          .filter((t) => t.text.length > 0)
      : [];

    if (turns.length === 0 && !text) {
      throw new ServiceError('Missing text or dialogue to speak.', 400);
    }

    // Tier 1: Synthesize directly via Azure Neural SSML on Vercel (~1.2s, native multi-voice pauses)
    try {
      const audioBuffer = turns.length > 0
        ? await synthesizeDialogue(turns, rate)
        : await synthesize(text, 'en-US-AndrewNeural', rate);
      return new NextResponse(audioBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    } catch {
      // Fall through cleanly to RackNerd edge-tts two-voice podcast stitcher
    }

    // Tier 2: RackNerd /doctors-api/tts fallback
    const res = await fetch(`${DOCTORS_API_BASE}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(turns.length > 0 ? { dialogue: turns } : { text }),
      signal: AbortSignal.timeout(45000),
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new ServiceError('Podcast narration is temporarily unavailable.', 502);
    }

    const audioBuffer = await res.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
