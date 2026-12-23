import { NextRequest, NextResponse } from 'next/server';
import { apiError, generateText, object, readInput, required } from '@/app/lib/ai';
import { guardApiRequest } from '@/app/lib/apiGuard';
import prompts from '@/app/lib/prompts.json';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    guardApiRequest(request, {
      bucket: 'tour-narration',
      maxRequests: 20,
      windowMs: 10 * 60 * 1000,
    });
    const body = await readInput(request);
    const data = object(body.stopData);
    required(data, 'name');
    const prompt = prompts.narration;
    const text = await generateText(prompt.system,
      prompt.prompt + '\n\nSUPPLIED DATA:\n' + JSON.stringify(body), 1600);
    return NextResponse.json({ narration: text });
  } catch (error) { return apiError(error); }
}
