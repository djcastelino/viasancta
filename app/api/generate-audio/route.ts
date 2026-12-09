import { NextRequest, NextResponse } from 'next/server';
import { apiError, readInput, required, ServiceError } from '@/app/lib/ai';
import { synthesize, synthesizeDialogue, type DialogueTurn } from '@/app/lib/speech';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const body = await readInput(request);
    const rate = body.rate === undefined ? 1 : body.rate;
    if (typeof rate !== 'number' || rate < 0.5 || rate > 2) {
      throw new ServiceError('Invalid speaking rate.', 400);
    }

    if (Array.isArray(body.dialogue) && body.dialogue.length > 0) {
      const turns: DialogueTurn[] = body.dialogue
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
          speaker: (String(item.speaker || '').toLowerCase().startsWith('claire') ? 'Claire' : 'Andrew') as 'Claire' | 'Andrew',
          text: String(item.text || '').trim().slice(0, 1600),
        }))
        .filter((t) => t.text.length > 0);

      if (turns.length === 0) {
        throw new ServiceError('Invalid or missing dialogue.', 400);
      }

      const audio = await synthesizeDialogue(turns, rate);
      return new NextResponse(audio, {
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }

    const text = required(body, 'text', 20000);
    const voice = required(body, 'voice', 100);
    const audio = await synthesize(text, voice, rate);
    return new NextResponse(audio, {
      headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    return apiError(error);
  }
}
