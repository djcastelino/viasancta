import { NextRequest, NextResponse } from 'next/server';
import { apiError, generateText, object, readInput, required } from '@/app/lib/ai';
import { guardApiRequest } from '@/app/lib/apiGuard';
import prompts from '@/app/lib/prompts.json';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    guardApiRequest(request, {
      bucket: 'challenge-trivia',
      maxRequests: 20,
      windowMs: 10 * 60 * 1000,
    });
    const body = await readInput(request);
    const data = object(body.challenge);
    required(data, 'name');
    const prompt = prompts.trivia;
    const text = await generateText(prompt.system,
      prompt.prompt + '\n\nSUPPLIED DATA:\n' + JSON.stringify(body), 250);
    return NextResponse.json({ trivia: text });
  } catch (error) { return apiError(error); }
}
