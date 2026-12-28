#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_MANIFEST = path.join(ROOT, 'src', 'data', 'sacredLibrary.json');
const OUT_TEXTS_DIR = path.join(ROOT, 'src', 'data', 'library-texts');

const UA = 'DivinePilgrimLibraryBuilder/1.0 (+https://www.divinepilgrim.com)';

const BOOKS = [
  {
    slug: 'the-confessions',
    title: 'The Confessions',
    author: 'St. Augustine of Hippo',
    region: 'North Africa & Italy',
    century: '4th–5th Century (written c. 397–400)',
    feastDay: 'August 28',
    filters: ['Saints & Doctors', 'Bedtime Stillness'],
    intro:
      'One of the most honest spiritual autobiographies ever written — a prayerful conversation tracing Augustine’s restless youth, dramatic conversion in a Milan garden, and abiding peace in God.',
    lvTitle: 'Confessions',
    lvAuthor: 'Augustine',
    gutenbergId: 3296,
    artQueries: [
      'Saint Augustine in His Study',
      'Saint Augustine',
      'Botticelli Augustine',
      'Renaissance bishop book gold',
    ],
    relatedSaintId: 'augustine',
    relatedQuestionSlug: 'what-does-st-augustine-say-about-restlessness',
    quotes: [
      {
        text: 'Thou hast made us for thyself, O Lord, and our heart is restless until it finds its rest in thee.',
        chapterHint: 'Book I, Chapter 1',
      },
      {
        text: 'Late have I loved thee, O Beauty so ancient and so new, late have I loved thee.',
        chapterHint: 'Book X, Chapter 27',
      },
      {
        text: 'Give me chastity and continency, only not yet.',
        chapterHint: 'Book VIII, Chapter 7',
      },
      {
        text: 'Behold, thou wert within, and I abroad, and there I searched for thee.',
        chapterHint: 'Book X, Chapter 27',
      },
      {
        text: 'Take up and read; take up and read.',
        chapterHint: 'Book VIII, Chapter 12',
      },
      {
        text: 'Command what thou wilt, and give what thou commandest.',
        chapterHint: 'Book X, Chapter 29',
      },
      {
        text: 'The house of my soul is too narrow for thee to come in unto it; let it be enlarged by thee.',
        chapterHint: 'Book I, Chapter 5',
      },
    ],
  },
  {
    slug: 'the-imitation-of-christ',
    title: 'The Imitation of Christ',
    author: 'Thomas à Kempis',
    region: 'Low Countries (Germany & Netherlands)',
    century: '15th Century (c. 1418–1427)',
    feastDay: null,
    filters: ['5–10 Min Reflections', 'Bedtime Stillness'],
    intro:
      'Short, luminous chapters born in monastic stillness. For six centuries, pilgrims have opened a single page at morning or night to quiet the heart and follow Christ with humility.',
    lvTitle: 'Imitation of Christ',
    lvAuthor: 'Kempis',
    gutenbergId: 1653,
    artQueries: [
      'Christ Carrying the Cross',
      'Fra Angelico Christ',
      'Monk reading candlelight',
      'Illuminated manuscript prayer book',
    ],
    relatedSaintId: null,
    relatedQuestionSlug: null,
    quotes: [
      {
        text: 'He that followeth Me walketh not in darkness, saith the Lord.',
        chapterHint: 'Book I, Chapter 1',
      },
      {
        text: 'Truly at the day of judgment we shall not be examined on what we have read, but on what we have done.',
        chapterHint: 'Book I, Chapter 3',
      },
      {
        text: 'If thy heart were sincere and upright, then every creature would be unto thee a looking-glass of life and a book of holy doctrine.',
        chapterHint: 'Book II, Chapter 4',
      },
      {
        text: 'When Jesus is present, all is well, and nothing seems difficult; but when Jesus is absent, everything is hard.',
        chapterHint: 'Book II, Chapter 8',
      },
      {
        text: 'Be not angry that thou canst not make others as thou wishest them to be, since thou canst not make thyself as thou wishest to be.',
        chapterHint: 'Book I, Chapter 16',
      },
      {
        text: 'Love feels no burden, thinks nothing of trouble, attempts what is above its strength, pleads no excuse of impossibility.',
        chapterHint: 'Book III, Chapter 5',
      },
      {
        text: 'Let all doctors hold their peace; let all creatures be silent in thy sight; speak thou alone unto me.',
        chapterHint: 'Book III, Chapter 2',
      },
    ],
  },
  {
    slug: 'story-of-a-soul',
    title: 'The Story of a Soul',
    author: 'St. Thérèse of Lisieux',
    region: 'Normandy, France',
    century: '19th Century (1895–1897)',
    feastDay: 'October 1',
    filters: ['Saints & Doctors', 'Bedtime Stillness'],
    intro:
      'The tender autobiography of the young Carmelite Doctor of the Church who discovered the “Little Way” — holiness found not in grand feats, but in small acts done with great love.',
    lvTitle: 'Story of a Soul',
    lvAuthor: 'Lisieux',
    gutenbergId: 16772,
    artQueries: [
      'Roses still life painting',
      'Young nun portrait painting',
      'Carmelite cloister courtyard',
      'Pink roses Fantin-Latour',
    ],
    relatedSaintId: 'therese-of-lisieux',
    relatedQuestionSlug: 'st-therese-of-lisieux-little-way',
    quotes: [
      {
        text: 'I will spend my Heaven in doing good upon earth. I will let fall a shower of roses.',
        chapterHint: 'Last Conversations',
      },
      {
        text: 'For me, prayer is an aspiration of the heart, it is a simple glance directed to heaven.',
        chapterHint: 'Manuscript C',
      },
      {
        text: 'In the heart of the Church, my Mother, I will be Love.',
        chapterHint: 'Manuscript B',
      },
      {
        text: 'Our Lord does not look so much at the greatness of our actions, nor even at their difficulty, as at the love with which we do them.',
        chapterHint: 'Manuscript A',
      },
      {
        text: 'I choose all! I do not wish to be a saint by halves.',
        chapterHint: 'Manuscript A',
      },
      {
        text: 'Everything is grace.',
        chapterHint: 'Last Words',
      },
      {
        text: 'You know well enough that Our Lord does not look so much at the greatness of our actions as at the love with which we do them.',
        chapterHint: 'The Little Way',
      },
    ],
  },
  {
    slug: 'introduction-to-the-devout-life',
    title: 'Introduction to the Devout Life',
    author: 'St. Francis de Sales',
    region: 'Savoy & Geneva (France / Switzerland)',
    century: '17th Century (1609)',
    feastDay: 'January 24',
    filters: ['5–10 Min Reflections', 'Saints & Doctors'],
    intro:
      'Addressed to ordinary laypeople in busy households, courts, and workplaces, St. Francis de Sales offers gentle, practical counsel on cultivating peace, patience, and authentic devotion in daily life.',
    lvTitle: 'Introduction to the Devout Life',
    lvAuthor: 'Sales',
    gutenbergId: 40202,
    artQueries: [
      'Interior Dutch sunlit home Vermeer',
      'Window sunlight quiet room painting',
      'Alpine lake landscape Savoy',
      'Still life flowers Bible book',
    ],
    relatedSaintId: 'francis-de-sales',
    relatedQuestionSlug: 'st-francis-de-sales-anxiety-and-worry',
    quotes: [
      {
        text: 'Wherever we may be, we can and should aspire to the perfect life.',
        chapterHint: 'Part I, Chapter 3',
      },
      {
        text: 'Be patient with everyone, but above all with yourself.',
        chapterHint: 'Part III, Chapter 9',
      },
      {
        text: 'A half-hour’s meditation each day is essential, except when you are busy. Then a full hour is needed.',
        chapterHint: 'Part II (Tradition)',
      },
      {
        text: 'Do not lose your inward peace for anything whatsoever, even if your whole world seems upset.',
        chapterHint: 'Part III, Chapter 2',
      },
      {
        text: 'True devotion adorns the soul and makes service and duty agreeable.',
        chapterHint: 'Part I, Chapter 1',
      },
      {
        text: 'Have patience with all things, but chiefly have patience with yourself.',
        chapterHint: 'Part III, Chapter 9',
      },
      {
        text: 'Every calling requires a different expression of devotion, suited to its duties and state of life.',
        chapterHint: 'Part I, Chapter 3',
      },
    ],
  },
  {
    slug: 'the-interior-castle',
    title: 'The Interior Castle',
    author: 'St. Teresa of Ávila',
    region: 'Castile, Spain',
    century: '16th Century (1577)',
    feastDay: 'October 15',
    filters: ['Saints & Doctors', 'Bedtime Stillness'],
    intro:
      'Composed in just a few months for her Carmelite sisters, St. Teresa compares the human soul to a radiant crystal castle with seven mansions — guiding the listener inward toward intimate prayer.',
    lvTitle: 'Interior Castle',
    lvAuthor: 'Teresa',
    gutenbergId: 25663,
    artQueries: [
      'Spanish castle Avila twilight painting',
      'Gothic cathedral interior light painting',
      'Baroque saint light rays painting',
      'Crystal vessel golden light painting',
    ],
    relatedSaintId: 'teresa-of-avila',
    relatedQuestionSlug: 'st-teresa-of-avila-mental-prayer',
    quotes: [
      {
        text: 'The soul is like a castle made entirely out of a diamond or of very clear crystal, in which there are many rooms.',
        chapterHint: 'First Mansions, Chapter 1',
      },
      {
        text: 'Mental prayer is nothing else than an intimate sharing between friends; it means taking time frequently to be alone with Him who we know loves us.',
        chapterHint: 'The Life / Prayer',
      },
      {
        text: 'There is no need to grow wings to find Him, but only to go into solitude and look within yourself.',
        chapterHint: 'Fourth Mansions',
      },
      {
        text: 'The important thing is not to think much, but to love much; and so do that which best stirs you to love.',
        chapterHint: 'Fourth Mansions, Chapter 1',
      },
      {
        text: 'Humility must always be doing its work, like the bee making its honey in the hive.',
        chapterHint: 'First Mansions, Chapter 2',
      },
      {
        text: 'What God looks at is not the greatness of the work, but the love with which it is done.',
        chapterHint: 'Seventh Mansions',
      },
      {
        text: 'In the center of the castle dwells the King of Glory.',
        chapterHint: 'First Mansions, Chapter 1',
      },
    ],
  },
  {
    slug: 'orthodoxy',
    title: 'Orthodoxy',
    author: 'G. K. Chesterton',
    region: 'London, England',
    century: '20th Century (1908)',
    feastDay: null,
    filters: ['Chesterton & Stories'],
    intro:
      'Sparkling with paradox, humor, and wonder, Chesterton recounts how setting out to invent his own philosophy led him straight back to historic Christianity as the most adventurous romance on earth.',
    lvTitle: 'Orthodoxy',
    lvAuthor: 'Chesterton',
    gutenbergId: 130,
    artQueries: [
      'London Thames twilight Whistler painting',
      'English cathedral landscape Constable',
      'Starry night sky landscape painting',
      'Medieval doorway lantern painting',
    ],
    relatedSaintId: null,
    relatedQuestionSlug: null,
    quotes: [
      {
        text: 'Angels can fly because they can take themselves lightly.',
        chapterHint: 'Chapter IX, Authority and the Adventurer',
      },
      {
        text: 'The Christian ideal has not been tried and found wanting. It has been found difficult; and left untried.',
        chapterHint: 'Chapter III, The Suicide of Thought',
      },
      {
        text: 'Tradition means giving votes to the most obscure of all classes, our ancestors. It is the democracy of the dead.',
        chapterHint: 'Chapter IV, The Ethics of Elfland',
      },
      {
        text: 'The world will never starve for want of wonders; but only for want of wonder.',
        chapterHint: 'Chapter IV, The Ethics of Elfland',
      },
      {
        text: 'Joy is the gigantic secret of the Christian.',
        chapterHint: 'Chapter IX, Authority and the Adventurer',
      },
      {
        text: 'A dead thing can go with the stream, but only a living thing can go against it.',
        chapterHint: 'Chapter VII, The Eternal Revolution',
      },
      {
        text: 'It is possible that God says every morning, “Do it again” to the sun; and every evening, “Do it again” to the moon.',
        chapterHint: 'Chapter IV, The Ethics of Elfland',
      },
    ],
  },
  {
    slug: 'the-innocence-of-father-brown',
    title: 'The Innocence of Father Brown',
    author: 'G. K. Chesterton',
    region: 'England',
    century: '20th Century (1911)',
    feastDay: null,
    filters: ['Chesterton & Stories'],
    intro:
      'Twelve timeless detective mysteries featuring the humble Catholic priest whose quiet understanding of human weakness — learned in the confessional — outwits the cleverest criminals in Europe.',
    lvTitle: 'Innocence of Father Brown',
    lvAuthor: 'Chesterton',
    gutenbergId: 204,
    artQueries: [
      'Foggy London street evening painting',
      'Nocturne street lamp painting',
      'Stone bridge mist painting',
      'Victorian evening rain painting',
    ],
    relatedSaintId: null,
    relatedQuestionSlug: null,
    quotes: [
      {
        text: 'You always attack reason; it’s bad theology.',
        chapterHint: 'The Blue Cross',
      },
      {
        text: 'Where does a wise man hide a leaf? In the forest.',
        chapterHint: 'The Sign of the Broken Sword',
      },
      {
        text: 'The criminal is the creative artist; the detective only the critic.',
        chapterHint: 'The Blue Cross',
      },
      {
        text: 'Just as there is no such thing as a big or little sin against God, there is no limit to His mercy.',
        chapterHint: 'The Secret Garden',
      },
      {
        text: 'I don’t think there is any sin that a man cannot commit if he thinks himself incapable of it.',
        chapterHint: 'The Hammer of God',
      },
      {
        text: 'Reason is always reasonable, even in the last limbo, in the lost borderland of things.',
        chapterHint: 'The Blue Cross',
      },
      {
        text: 'Has it never struck you that a man who does next to nothing but hear men’s real sins is not likely to be wholly unaware of human evil?',
        chapterHint: 'The Blue Cross',
      },
    ],
  },
  {
    slug: 'practice-of-the-presence-of-god',
    title: 'The Practice of the Presence of God',
    author: 'Brother Lawrence',
    region: 'Paris, France',
    century: '17th Century (1692)',
    feastDay: null,
    filters: ['5–10 Min Reflections', 'Bedtime Stillness'],
    intro:
      'Conversations and letters from a humble Carmelite kitchen brother who turned peeling potatoes and washing dishes into unbroken prayer — one of the shortest, gentlest classics in Christian literature.',
    lvTitle: 'Practice of the Presence of God',
    lvAuthor: 'Lawrence',
    gutenbergId: 5657,
    artQueries: [
      'Kitchen still life Chardin painting',
      'Peasant kitchen sunlight Dutch painting',
      'Copper pot bread still life painting',
      'Monastery garden quiet painting',
    ],
    relatedSaintId: null,
    relatedQuestionSlug: null,
    quotes: [
      {
        text: 'The time of business does not with me differ from the time of prayer.',
        chapterHint: 'Fourth Conversation',
      },
      {
        text: 'There is not in the world a kind of life more sweet and delightful than that of a continual conversation with God.',
        chapterHint: 'Second Letter',
      },
      {
        text: 'We ought not to be weary of doing little things for the love of God, who regards not the greatness of the work, but the love with which it is performed.',
        chapterHint: 'Eleventh Letter',
      },
      {
        text: 'Let us think often that our only business in this life is to please God.',
        chapterHint: 'Fifth Letter',
      },
      {
        text: 'I flip my little omelette in the pan for the love of God.',
        chapterHint: 'Conversations',
      },
      {
        text: 'God does not ask much of us: merely a thought of Him from time to time, a little act of adoration.',
        chapterHint: 'First Letter',
      },
      {
        text: 'All that is necessary is to recognize God intimately present with us and to address ourselves to Him every moment.',
        chapterHint: 'Seventh Letter',
      },
    ],
  },
];

async function fetchJson(url, timeoutMs = 20000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchText(url, timeoutMs = 25000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

function parsePlaytime(raw) {
  if (!raw) return 0;
  if (typeof raw === 'number') return Math.round(raw);
  const str = String(raw).trim();
  if (/^\d+(\.\d+)?$/.test(str)) return Math.round(Number(str));
  const parts = str.split(':').map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

function formatDurationLabel(sec) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function iaIdentifierFromUrl(url) {
  if (!url) return null;
  const m = String(url).match(/archive\.org\/details\/([^/?#]+)/i);
  return m ? m[1] : null;
}

async function checkImageUrl(url) {
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { 'User-Agent': UA, Range: 'bytes=0-1023' },
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    const ok = (res.status === 200 || res.status === 206) && ct.startsWith('image/');
    await res.body?.cancel?.();
    return ok;
  } catch {
    return false;
  }
}

async function checkAudioUrl(url) {
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { 'User-Agent': UA, Range: 'bytes=0-2047' },
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    const ok =
      (res.status === 200 || res.status === 206) &&
      (ct.startsWith('audio/') || ct.includes('mpeg') || ct.includes('octet-stream'));
    await res.body?.cancel?.();
    return { ok, status: res.status, contentType: ct };
  } catch (err) {
    return { ok: false, status: 0, contentType: err?.message || 'error' };
  }
}

async function findVerifiedArtwork(book, usedUrls) {
  // Try Art Institute of Chicago first (reliable IIIF public-domain images)
  for (const query of book.artQueries) {
    try {
      const api = `https://api.artic.edu/api/v1/artworks/search?q=${encodeURIComponent(query)}&query[term][is_public_domain]=true&fields=id,title,artist_title,date_display,image_id,is_public_domain&limit=8`;
      const data = await fetchJson(api);
      for (const art of data.data || []) {
        if (!art?.is_public_domain || !art?.image_id) continue;
        const url = `https://www.artic.edu/iiif/2/${art.image_id}/full/843,/0/default.jpg`;
        if (usedUrls.has(url)) continue;
        if (await checkImageUrl(url)) {
          usedUrls.add(url);
          return {
            url,
            title: art.title || 'Public Domain Sacred Art',
            artist: art.artist_title || 'Unknown Artist',
            date: art.date_display || '',
            museum: 'Art Institute of Chicago',
            license: 'CC0 / Public Domain',
            sourceUrl: `https://www.artic.edu/artworks/${art.id}`,
          };
        }
      }
    } catch {
      // continue to next query
    }
  }

  // Fallback: Met Museum Open Access API
  for (const query of book.artQueries) {
    try {
      const searchUrl = `https://collectionapi.metmuseum.org/public/collection/v1/search?hasImages=true&isPublicDomain=true&q=${encodeURIComponent(query)}`;
      const search = await fetchJson(searchUrl);
      for (const id of (search.objectIDs || []).slice(0, 8)) {
        try {
          const obj = await fetchJson(
            `https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`,
            10000
          );
          if (!obj?.isPublicDomain || !obj?.primaryImageSmall) continue;
          const url = obj.primaryImageSmall;
          if (usedUrls.has(url)) continue;
          if (await checkImageUrl(url)) {
            usedUrls.add(url);
            return {
              url,
              title: obj.title || 'Public Domain Sacred Art',
              artist: obj.artistDisplayName || 'Unknown Artist',
              date: obj.objectDate || '',
              museum: 'The Metropolitan Museum of Art',
              license: 'CC0 / Public Domain',
              sourceUrl: obj.objectURL || `https://www.metmuseum.org/art/collection/search/${id}`,
            };
          }
        } catch {
          // continue
        }
      }
    } catch {
      // continue
    }
  }

  throw new Error(`No verified CC0 artwork found for ${book.slug}`);
}

function extractReaderInfo(meta, mp3Files) {
  const desc = String(meta?.metadata?.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const m = desc.match(/Read in English by\s+([^.;(\n]+)/i);
  if (m) {
    const raw = m[1].trim();
    const isGroup = /\band\b|;|,|various|volunteers/i.test(raw);
    return { narrator: raw.slice(0, 80), isSolo: !isGroup };
  }
  const artists = new Set(
    mp3Files
      .map((f) => String(f.creator || f.artist || '').trim())
      .filter((a) => a && !/librivox/i.test(a) && !/augustine|kempis|therese|francis|teresa|chesterton|lawrence/i.test(a))
  );
  if (artists.size === 1) {
    return { narrator: [...artists][0], isSolo: true };
  }
  const iaCreator = String(meta?.metadata?.creator || '').trim();
  return {
    narrator: 'LibriVox Solo Reader',
    isSolo: Boolean(iaCreator && !/various|volunteers/i.test(desc)),
  };
}

async function resolveLibriVoxChapters(book) {
  const q = encodeURIComponent(
    `collection:librivoxaudio AND title:("${book.lvTitle}") AND creator:(${book.lvAuthor})`
  );
  let searchUrl = `https://archive.org/advancedsearch.php?q=${q}&fl[]=identifier&fl[]=title&fl[]=downloads&fl[]=language&sort[]=downloads+desc&rows=12&output=json`;
  let search = await fetchJson(searchUrl);
  let docs = (search?.response?.docs || []).filter((d) => {
    const lang = String(d.language || 'english').toLowerCase();
    return !d.language || lang.includes('eng');
  });

  if (docs.length === 0) {
    const q2 = encodeURIComponent(
      `collection:librivoxaudio AND title:(${book.lvTitle}) AND creator:(${book.lvAuthor})`
    );
    searchUrl = `https://archive.org/advancedsearch.php?q=${q2}&fl[]=identifier&fl[]=title&fl[]=downloads&fl[]=language&sort[]=downloads+desc&rows=12&output=json`;
    search = await fetchJson(searchUrl);
    docs = (search?.response?.docs || []).filter((d) => {
      const lang = String(d.language || 'english').toLowerCase();
      return !d.language || lang.includes('eng');
    });
  }

  if (docs.length === 0) {
    throw new Error(`No English Internet Archive LibriVox edition found for ${book.slug}`);
  }

  // Filter out obvious non-English / dramatic / summary editions, inspect top candidates
  const cleanedDocs = docs.filter(
    (d) => !/\b(french|spanish|german|italian|latin|portuguese|polish|russian|dutch|dramatic|version\s+2\s+dramatic|summary)\b/i.test(String(d.title || ''))
  );
  const candidates = cleanedDocs.length > 0 ? cleanedDocs : docs;

  let bestSolo = null;
  let bestAny = null;

  for (const doc of candidates.slice(0, 6)) {
    const iaId = doc.identifier;
    if (!iaId) continue;

    let iaMeta;
    try {
      iaMeta = await fetchJson(`https://archive.org/metadata/${encodeURIComponent(iaId)}`);
    } catch {
      continue;
    }

    const files = Array.isArray(iaMeta.files) ? iaMeta.files : [];
    const primaryMp3 = files
      .filter((f) => {
        const name = String(f.name || '').toLowerCase();
        const fmt = String(f.format || '').toLowerCase();
        return (
          name.endsWith('.mp3') &&
          !name.includes('_64kb') &&
          !name.includes('_128kb') &&
          !name.includes('_vbr') &&
          (fmt.includes('mp3') || fmt === '')
        );
      })
      .sort((a, bFile) => String(a.name).localeCompare(String(bFile.name), undefined, { numeric: true }));

    const fallbackMp3 = files
      .filter((f) => String(f.name || '').toLowerCase().endsWith('_64kb.mp3'))
      .sort((a, bFile) => String(a.name).localeCompare(String(bFile.name), undefined, { numeric: true }));

    const chosenFiles = primaryMp3.length > 0 ? primaryMp3 : fallbackMp3;
    if (chosenFiles.length === 0) continue;

    const readerInfo = extractReaderInfo(iaMeta, chosenFiles);
    const chapters = chosenFiles.map((file, idx) => {
      const durationSec = parsePlaytime(file.length || 0);
      const rawTitle =
        file.title ||
        file.name
          .replace(/\.mp3$/i, '')
          .replace(/_64kb$/i, '')
          .replace(/[_-]+/g, ' ')
          .trim();
      const mp3Url = `https://archive.org/download/${encodeURIComponent(iaId)}/${encodeURIComponent(file.name)}`;
      return {
        index: idx,
        title: String(rawTitle).replace(/^\d+\s*[-_.]?\s*/, '').trim() || `Chapter ${idx + 1}`,
        mp3Url,
        durationSec,
        durationLabel: formatDurationLabel(durationSec),
      };
    });

    const totalDurationSec = chapters.reduce((acc, c) => acc + c.durationSec, 0);
    if (totalDurationSec < 600) continue; // skip tiny excerpts

    const candidateObj = {
      iaId,
      librivoxUrl: String(iaMeta?.metadata?.source || `https://archive.org/details/${iaId}`),
      archiveUrl: `https://archive.org/details/${iaId}`,
      narrator: readerInfo.narrator,
      isSolo: readerInfo.isSolo,
      editionTitle: String(iaMeta?.metadata?.title || doc.title || book.title),
      totalDurationSec,
      chapters,
      downloads: Number(doc.downloads || 0),
    };

    if (!bestAny) bestAny = candidateObj;
    if (readerInfo.isSolo && !bestSolo) {
      // Verify first, middle, and last chapter MP3 URLs before locking in
      const sampleIndices = [...new Set([0, Math.floor(chapters.length / 2), chapters.length - 1])];
      let ok = true;
      for (const si of sampleIndices) {
        const check = await checkAudioUrl(chapters[si].mp3Url);
        if (!check.ok) {
          console.warn(`  [warn] ${book.slug} iaId=${iaId} sample ${si} failed (${check.status} ${check.contentType})`);
          ok = false;
          break;
        }
      }
      if (ok) {
        bestSolo = candidateObj;
        break;
      }
    }
  }

  if (bestSolo) return bestSolo;

  if (bestAny) {
    const sampleIndices = [...new Set([0, Math.floor(bestAny.chapters.length / 2), bestAny.chapters.length - 1])];
    for (const si of sampleIndices) {
      const check = await checkAudioUrl(bestAny.chapters[si].mp3Url);
      if (!check.ok) {
        throw new Error(`Sample MP3 check failed for ${book.slug} (${bestAny.iaId}): ${check.status} ${check.contentType}`);
      }
    }
    return bestAny;
  }

  throw new Error(`No verified playable MP3 recording found for ${book.slug}`);
}

function stripGutenbergBoilerplate(raw) {
  let text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const startMatch = text.match(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i);
  if (startMatch) {
    text = text.slice(startMatch.index + startMatch[0].length);
  }
  const endMatch = text.match(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i);
  if (endMatch) {
    text = text.slice(0, endMatch.index);
  }
  return text.trim();
}

function cleanParagraphs(block) {
  return block
    .split(/\n{2,}/)
    .map((p) =>
      p
        .replace(/\n+/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .replace(/\[Illustration[^\]]*\]/gi, '')
        .trim()
    )
    .filter((p) => p.length > 1 && !/^[\s*_=~-]+$/.test(p));
}

function splitIntoChapters(cleanedText, targetCount) {
  const headingRe =
    /^(?:BOOK\s+[IVXLCDM\d]+|CHAPTER\s+[IVXLCDM\d]+|FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|PART\s+[IVXLCDM\d]+|LETTER\s+[IVXLCDM\d]+|CONVERSATION\s+[IVXLCDM\d]+|MANSIONS?\s+[IVXLCDM\d]+|[IVXLCDM]+\.\s+[A-Z][A-Z\s,:'-]{3,}|[IVXLCDM]+\.)/i;

  const paras = cleanParagraphs(cleanedText);
  const sections = [];
  let current = { title: 'Opening', paragraphs: [] };

  for (const p of paras) {
    const looksLikeHeading = p.length < 110 && headingRe.test(p);
    if (looksLikeHeading && current.paragraphs.length >= 3) {
      sections.push(current);
      current = { title: p.slice(0, 90), paragraphs: [] };
    } else if (looksLikeHeading && current.paragraphs.length === 0) {
      current.title = p.slice(0, 90);
    } else {
      current.paragraphs.push(p);
    }
  }
  if (current.paragraphs.length > 0) sections.push(current);

  // If heading detection produced far too few sections, chunk evenly into readable segments
  if (sections.length < Math.min(targetCount, 4) && paras.length > 8) {
    const bucketCount = Math.max(1, Math.min(targetCount, 12));
    const perBucket = Math.ceil(paras.length / bucketCount);
    const even = [];
    for (let i = 0; i < paras.length; i += perBucket) {
      even.push({
        title: `Section ${even.length + 1}`,
        paragraphs: paras.slice(i, i + perBucket),
      });
    }
    return even.map((sec, idx) => ({ index: idx, ...sec }));
  }

  // Keep section count reasonable & trim trailing tiny scraps
  const normalized = sections
    .filter((s) => s.paragraphs.length > 0)
    .map((sec, idx) => ({
      index: idx,
      title: sec.title.trim(),
      // Cap each stored chapter at ~120 paragraphs to keep responses fast & mobile-friendly
      paragraphs: sec.paragraphs.slice(0, 120),
    }));

  return normalized;
}

async function fetchAndCleanText(book, chapterCount) {
  const urls = [
    `https://www.gutenberg.org/cache/epub/${book.gutenbergId}/pg${book.gutenbergId}.txt`,
    `https://www.gutenberg.org/files/${book.gutenbergId}/${book.gutenbergId}-0.txt`,
    `https://www.gutenberg.org/files/${book.gutenbergId}/${book.gutenbergId}.txt`,
  ];

  let raw = null;
  let usedUrl = '';
  for (const url of urls) {
    try {
      raw = await fetchText(url);
      if (raw && raw.length > 5000) {
        usedUrl = url;
        break;
      }
    } catch {
      // try next
    }
  }

  if (!raw) {
    throw new Error(`Could not download Project Gutenberg text for ${book.slug} (id=${book.gutenbergId})`);
  }

  const stripped = stripGutenbergBoilerplate(raw);
  const chapters = splitIntoChapters(stripped, Math.max(1, chapterCount));
  return {
    slug: book.slug,
    gutenbergId: book.gutenbergId,
    sourceUrl: `https://www.gutenberg.org/ebooks/${book.gutenbergId}`,
    rawTextUrl: usedUrl,
    chapters,
  };
}

async function main() {
  await fs.mkdir(path.dirname(OUT_MANIFEST), { recursive: true });
  await fs.mkdir(OUT_TEXTS_DIR, { recursive: true });

  const usedArtUrls = new Set();
  const manifest = [];

  for (const book of BOOKS) {
    console.log(`\nResolving: ${book.title} (${book.author})`);

    const [audio, artwork] = await Promise.all([
      resolveLibriVoxChapters(book),
      findVerifiedArtwork(book, usedArtUrls),
    ]);
    console.log(
      `  Audio OK: ${audio.chapters.length} chapters · ${formatDurationLabel(audio.totalDurationSec)} · ${audio.isSolo ? 'SOLO' : 'GROUP'} (${audio.narrator}) · ia=${audio.iaId}`
    );
    console.log(`  Art OK: ${artwork.title} — ${artwork.artist} (${artwork.museum})`);

    const textData = await fetchAndCleanText(book, audio.chapters.length);
    await fs.writeFile(
      path.join(OUT_TEXTS_DIR, `${book.slug}.json`),
      JSON.stringify(textData),
      'utf8'
    );
    console.log(`  Text OK: ${textData.chapters.length} cleaned sections saved`);

    manifest.push({
      slug: book.slug,
      title: book.title,
      author: book.author,
      region: book.region,
      century: book.century,
      feastDay: book.feastDay,
      filters: book.filters,
      intro: book.intro,
      narrator: audio.narrator,
      isSoloNarrator: audio.isSolo,
      editionTitle: audio.editionTitle,
      iaIdentifier: audio.iaId,
      librivoxUrl: audio.librivoxUrl,
      archiveUrl: audio.archiveUrl,
      totalDurationSec: audio.totalDurationSec,
      totalDurationLabel: formatDurationLabel(audio.totalDurationSec),
      chapterCount: audio.chapters.length,
      chapters: audio.chapters,
      artwork,
      gutenbergUrl: textData.sourceUrl,
      textSectionCount: textData.chapters.length,
      quotes: book.quotes,
      relatedSaintId: book.relatedSaintId,
      relatedQuestionSlug: book.relatedQuestionSlug,
    });
  }

  await fs.writeFile(
    OUT_MANIFEST,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        books: manifest,
      },
      null,
      2
    ),
    'utf8'
  );
  console.log(`\nWrote ${OUT_MANIFEST} (${manifest.length} verified works)`);
}

main().catch((err) => {
  console.error('\nFAILED:', err);
  process.exit(1);
});
