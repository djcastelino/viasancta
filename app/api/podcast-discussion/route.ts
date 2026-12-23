import { NextRequest, NextResponse } from 'next/server';
import { apiError, readInput, required, ServiceError } from '@/app/lib/ai';
import { guardApiRequest } from '@/app/lib/apiGuard';
import type { DialogueTurn } from '@/app/lib/speech';

export const maxDuration = 45;

interface PodcastResult {
  title: string;
  summary: string;
  dialogue: DialogueTurn[];
}

const discussionCache = new Map<string, { ts: number; data: PodcastResult }>();
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour

function parseJsonObject(raw: string): Record<string, unknown> | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]);
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function buildFallbackDialogue(
  topicType: string,
  title: string,
  subtitle: string,
  facts: string[],
  story: string,
  quote: string
): PodcastResult {
  const f1 = facts[0] || story.slice(0, 220);
  const f2 = facts[1] || '';
  const f3 = facts[2] || '';

  if (topicType === 'saint') {
    const turns: DialogueTurn[] = [
      {
        speaker: 'Claire',
        text: `Welcome back, pilgrims! Today on Saint of the Day we’re stepping into ${title}${subtitle ? ` in ${subtitle}` : ''}. Andrew, what makes this moment so unforgettable?`,
      },
      {
        speaker: 'Andrew',
        text: story
          ? story.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ')
          : `It’s a remarkable chapter in the witness of ${title}, Claire.`,
      },
    ];
    if (f1) {
      turns.push({
        speaker: 'Claire',
        text: 'Wait—there is also that surprising detail pilgrims love here. What should we notice?',
      });
      turns.push({
        speaker: 'Andrew',
        text: f1,
      });
    }
    if (quote || f2) {
      turns.push({
        speaker: 'Claire',
        text: quote
          ? `And I love what still echoes today: ${quote}`
          : `That really brings the history to life—${f2}`,
      });
      turns.push({
        speaker: 'Andrew',
        text: f2 && quote
          ? `${f2} That’s why visiting or reflecting on this place still deepens our faith today.`
          : 'It’s a wonderful reminder that holiness is lived in real places and real history.',
      });
    }
    return {
      title,
      summary: f1 || story.slice(0, 180),
      dialogue: turns,
    };
  }

  // Architecture of the Day fallback
  const turns: DialogueTurn[] = [
    {
      speaker: 'Claire',
      text: `Andrew, for today’s Architecture of the Day we’re looking at ${title}${subtitle ? ` in ${subtitle}` : ''}. What stands out right away when you walk inside?`,
    },
    {
      speaker: 'Andrew',
      text: f1 || story.slice(0, 220),
    },
  ];
  if (f2) {
    turns.push({
      speaker: 'Claire',
      text: 'Hold on—I didn’t know that! What else makes this sacred space so unique?',
    });
    turns.push({
      speaker: 'Andrew',
      text: f2,
    });
  }
  if (f3 || story) {
    turns.push({
      speaker: 'Claire',
      text: 'It really shows how sacred architecture preaches without even using words.',
    });
    turns.push({
      speaker: 'Andrew',
      text: f3 || story.split(/(?<=[.!?])\s+/).slice(0, 2).join(' '),
    });
  }
  return {
    title,
    summary: f1 || story.slice(0, 180),
    dialogue: turns,
  };
}

export async function POST(request: NextRequest) {
  try {
    guardApiRequest(request, {
      bucket: 'podcast-discussion',
      maxRequests: 25,
      windowMs: 10 * 60 * 1000,
    });
    const input = await readInput(request);
    const topicType = input.topicType === 'saint' ? 'saint' : 'architecture';
    const title = required(input, 'title', 200);
    const subtitle = typeof input.subtitle === 'string' ? input.subtitle.trim().slice(0, 200) : '';
    const facts = Array.isArray(input.facts)
      ? input.facts.map((f) => String(f || '').trim()).filter(Boolean).slice(0, 6)
      : [];
    const story = typeof input.story === 'string' ? input.story.trim().slice(0, 2500) : '';
    const extra = typeof input.extra === 'string' ? input.extra.trim().slice(0, 1200) : '';
    const quote = typeof input.quote === 'string' ? input.quote.trim().slice(0, 500) : '';

    if (!facts.length && !story && !extra) {
      throw new ServiceError('Missing topic facts or story.', 400);
    }

    const cacheKey = `${topicType}::${title.toLowerCase()}::${subtitle.toLowerCase()}::${facts.join('|').slice(0, 140)}`;
    const cached = discussionCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return NextResponse.json(cached.data);
    }

    const key = process.env.GROQ_API_KEY;
    const model = process.env.GROQ_MODEL || 'qwen/qwen3.8-27b';
    const reasoningModel = model.startsWith('openai/gpt-oss-');

    if (!key) {
      const fb = buildFallbackDialogue(topicType, title, subtitle, facts, story, quote);
      return NextResponse.json(fb);
    }

    const systemPrompt = [
      'You are scripting a short, warm, lively two-host Catholic podcast clip for Divine Pilgrim.',
      'Hosts:',
      '- Claire: curious, warm, expressive female co-host who reacts naturally ("Wait—really?", "I didn’t realize that!", "That’s incredible—") and connects the facts to faith and wonder.',
      '- Andrew: warm, knowledgeable male co-host who explains the history, sacred beauty, and "Did You Know?" gems like a friend at a studio mic—NOT a dry fact reader.',
      'STRICT RULES:',
      '1. Use ONLY the verified details supplied below. NEVER invent dates, measurements, quotes, or legends not in the supplied details.',
      '2. Write 5 or 6 crisp alternating turns (starting with Claire, alternating Claire and Andrew). Aim for 130 to 175 words total (about 45–55 seconds spoken).',
      '3. Keep every line natural and spoken aloud—no markdown stars, bullet points, brackets, or stage directions like "(laughs)".',
      '4. Return ONLY valid JSON in this exact shape:',
      '{"summary":"1-2 sentence takeaway","dialogue":[{"speaker":"Claire","text":"..."},{"speaker":"Andrew","text":"..."}]}',
    ].join('\n');

    const contextLines = [
      `TYPE: ${topicType === 'saint' ? 'Saint of the Day Pilgrimage Stop' : 'Sacred Architecture of the Day'}`,
      `TITLE: ${title}${subtitle ? ` (${subtitle})` : ''}`,
      facts.length ? `DID YOU KNOW / KEY FACTS:\n- ${facts.join('\n- ')}` : '',
      story ? `STORY / HISTORY:\n${story}` : '',
      extra ? `ADDITIONAL DETAILS:\n${extra}` : '',
      quote ? `SAINT QUOTE / NOTE:\n${quote}` : '',
    ].filter(Boolean).join('\n\n');

    let result: PodcastResult | null = null;
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Turn these verified details into a warm 5-6 turn Claire & Andrew podcast discussion:\n\n${contextLines}` },
          ],
          temperature: 0.45,
          max_completion_tokens: 720 + (reasoningModel ? 1024 : 0),
          ...(reasoningModel ? { reasoning_effort: 'low', include_reasoning: false } : {}),
          ...(model === 'qwen/qwen3.8-27b' ? { reasoning_effort: 'none', reasoning_format: 'hidden' } : {}),
        }),
        signal: AbortSignal.timeout(25000),
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        const raw = data?.choices?.[0]?.message?.content?.trim() || '';
        const parsed = parseJsonObject(raw);
        if (parsed && Array.isArray(parsed.dialogue)) {
          const turns: DialogueTurn[] = parsed.dialogue
            .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
            .map((t) => ({
              speaker: (String(t.speaker || '').toLowerCase().startsWith('claire') ? 'Claire' : 'Andrew') as 'Claire' | 'Andrew',
              text: String(t.text || '').replace(/[*_`#>]+/g, '').replace(/\s+/g, ' ').trim(),
            }))
            .filter((t) => t.text.length > 0)
            .slice(0, 8);
          if (turns.length >= 2) {
            result = {
              title,
              summary: String(parsed.summary || facts[0] || '').trim(),
              dialogue: turns,
            };
          }
        }
      }
    } catch {
      // Fall back cleanly to grounded structured dialogue below
    }

    if (!result) {
      result = buildFallbackDialogue(topicType, title, subtitle, facts, story, quote);
    }

    if (discussionCache.size > 120) {
      const oldest = discussionCache.keys().next().value;
      if (oldest) discussionCache.delete(oldest);
    }
    discussionCache.set(cacheKey, { ts: Date.now(), data: result });
    return NextResponse.json(result);
  } catch (error) {
    return apiError(error);
  }
}
