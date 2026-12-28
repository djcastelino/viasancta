import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getLibraryBookBySlug } from '@/app/lib/sacredLibrary';

interface StoredTextChapter {
  index: number;
  title: string;
  paragraphs: string[];
}

interface StoredTextFile {
  slug: string;
  sourceUrl: string;
  chapters: StoredTextChapter[];
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const book = getLibraryBookBySlug(slug);
  if (!book) {
    return NextResponse.json({ error: 'Book not found.' }, { status: 404 });
  }

  const chapterParam = Number(request.nextUrl.searchParams.get('chapter') ?? '0');
  const requestedIndex =
    Number.isFinite(chapterParam) && chapterParam >= 0 ? Math.floor(chapterParam) : 0;

  try {
    const filePath = path.join(
      process.cwd(),
      'src',
      'data',
      'library-texts',
      `${book.slug}.json`
    );
    const raw = await fs.readFile(filePath, 'utf8');
    const data = JSON.parse(raw) as StoredTextFile;
    const total = Array.isArray(data.chapters) ? data.chapters.length : 0;
    if (total === 0) {
      return NextResponse.json(
        { error: 'Text chapters unavailable.' },
        { status: 404 }
      );
    }

    // Map audio chapter index smoothly onto available text section index
    const safeAudioIdx = Math.min(requestedIndex, Math.max(0, book.chapterCount - 1));
    const mappedIdx =
      book.chapterCount > 1 && total > 1 && total !== book.chapterCount
        ? Math.min(
            total - 1,
            Math.round((safeAudioIdx / (book.chapterCount - 1)) * (total - 1))
          )
        : Math.min(total - 1, safeAudioIdx);

    const chapter = data.chapters[mappedIdx];
    return NextResponse.json(
      {
        slug: book.slug,
        chapterIndex: mappedIdx,
        totalTextChapters: total,
        title: chapter.title,
        paragraphs: chapter.paragraphs,
        sourceUrl: data.sourceUrl || book.gutenbergUrl,
      },
      {
        headers: {
          'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: 'Unable to load chapter text right now.' },
      { status: 500 }
    );
  }
}
