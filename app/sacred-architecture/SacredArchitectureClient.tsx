'use client';

import { trackUmami } from '../lib/analytics';
import { useJourneyDialog } from '@/app/lib/useJourneyDialog';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import ChurchCard from '@/app/components/ChurchCard';
import { Headphones, Info, Landmark, Lightbulb, Loader2, MapPin, Mic, Palette, ScrollText, Sparkles, Square } from 'lucide-react';
import JourneyFrame from '@/app/components/JourneyFrame';
import { useDailyArchitecture, architectureHeroImage } from '@/app/lib/useDailyArchitecture';

interface SacredArchitectureClientProps {
  churches: any[];
  countries: string[];
  styles: string[];
}

export default function SacredArchitectureClient({ churches, countries, styles }: SacredArchitectureClientProps) {
  const searchParams = useSearchParams();
  const isPreviewMode = searchParams.get('preview') === 'true';

  const [selectedChurch, setSelectedChurch] = useState<any>(null);
  useEffect(() => {
    const id = searchParams.get('place');
    if (id) setSelectedChurch(churches.find(church => String(church.id) === id) || null);
  }, [searchParams, churches]);
  const todaysFeaturedChurch = useDailyArchitecture(churches);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [error, setError] = useState('');
  const [currentSection, setCurrentSection] = useState<'history' | 'architecture' | 'funFacts' | null>(null);
  const [podcastDialogue, setPodcastDialogue] = useState<Array<{ speaker: 'Claire' | 'Andrew'; text: string }>>([]);
  const [podcastSummary, setPodcastSummary] = useState<string>('');
  const [expandedFunFact, setExpandedFunFact] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const backgroundMusicRef = useRef<HTMLAudioElement | null>(null);

  // Gregorian chant for sacred architecture
  const musicOptions = [
    '/audio/background/gregorian-chant.mp3',
  ];

  const handleCardClick = (church: any) => {
    setSelectedChurch(church);
    trackUmami('architecture_opened', { church: church?.name || String(church?.id || '') });
  };

  const handleCloseModal = () => {
    // Stop audio if playing
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (backgroundMusicRef.current) {
      fadeOutMusic();
    }
    setIsPlaying(false);
    setCurrentSection(null);
    setExpandedFunFact(null);
    setPodcastDialogue([]);
    setPodcastSummary('');
    setError('');
    setSelectedChurch(null);
  };

  const handleListen = async (
    section: 'history' | 'architecture' | 'funFacts',
    overrideChurch?: any
  ) => {
    const church = overrideChurch || selectedChurch;
    trackUmami('architecture_audio_played', { section, church: church?.name || '' });
    if (!church) return;
    setError('');

    if (isPlaying && currentSection === section) {
      handleStop();
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }

    try {
      setIsGenerating(true);
      setCurrentSection(section);

      let audioBody: Record<string, unknown>;
      if (section === 'funFacts') {
        setLoadingMessage('Preparing Claire & Andrew podcast discussion…');
        const podRes = await fetch('/api/podcast-discussion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topicType: 'architecture',
            title: church.name,
            subtitle: church.location ? `${church.location.city}, ${church.location.country}` : '',
            facts: Array.isArray(church.quickFacts) ? church.quickFacts : [],
            story: church.history || '',
            extra: church.architecture || '',
          }),
        });
        if (!podRes.ok) {
          throw new Error('Could not prepare podcast discussion');
        }
        const podData = await podRes.json();
        const turns = Array.isArray(podData.dialogue) ? podData.dialogue : [];
        setPodcastDialogue(turns);
        setPodcastSummary(podData.summary || '');
        setLoadingMessage('Synthesizing Claire & Andrew voices…');
        audioBody = { dialogue: turns, rate: 1.0 };
      } else {
        setLoadingMessage('Generating audio narration…');
        const textContent = section === 'history' ? church.history : church.architecture;
        audioBody = {
          text: String(textContent || ''),
          voice: 'en-US-AndrewNeural',
          rate: 0.94,
        };
      }

      const ttsRes = await fetch('/api/generate-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(audioBody),
      });
      if (!ttsRes.ok) {
        throw new Error('Speech synthesis unavailable right now');
      }
      const audioBlob = await ttsRes.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audioElement = new Audio(audioUrl);
      audioRef.current = audioElement;
      startBackgroundMusic();
      await audioElement.play();
      setIsPlaying(true);
      setIsGenerating(false);
      setLoadingMessage('');
      audioElement.onended = () => {
        URL.revokeObjectURL(audioUrl);
        setIsPlaying(false);
        setCurrentSection(null);
        fadeOutMusic();
      };
    } catch (err) {
      setIsGenerating(false);
      setLoadingMessage('');
      setCurrentSection(null);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(`Failed to play audio: ${errorMessage}`);
    }
  };

  const handleStop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (backgroundMusicRef.current) {
      fadeOutMusic();
    }
    setIsPlaying(false);
    setCurrentSection(null);
  };

  const startBackgroundMusic = () => {
    if (!backgroundMusicRef.current) {
      const bgMusic = new Audio(musicOptions[0]);
      bgMusic.loop = true;
      bgMusic.volume = 0;
      backgroundMusicRef.current = bgMusic;

      bgMusic.play().catch(console.error);

      // Fade in to 12% volume (subtle background)
      let volume = 0;
      const fadeIn = setInterval(() => {
        if (volume < 0.12) {
          volume += 0.01;
          bgMusic.volume = Math.min(volume, 0.12);
        } else {
          clearInterval(fadeIn);
        }
      }, 50);
    }
  };

  const fadeOutMusic = () => {
    if (backgroundMusicRef.current) {
      const bgMusic = backgroundMusicRef.current;
      let volume = bgMusic.volume;

      const fadeOut = setInterval(() => {
        if (volume > 0.01) {
          volume -= 0.01;
          bgMusic.volume = Math.max(volume, 0);
        } else {
          clearInterval(fadeOut);
          bgMusic.pause();
          bgMusic.currentTime = 0;
          backgroundMusicRef.current = null;
        }
      }, 50);
    }
  };

  useJourneyDialog(Boolean(selectedChurch), () => handleCloseModal());

  if (!todaysFeaturedChurch && !isPreviewMode) {
    return <main className="journey-shell journey-architecture"><p className="journey-loading" role="status">Opening today’s sacred space…</p></main>;
  }

  const featured = todaysFeaturedChurch ? {
    name: todaysFeaturedChurch.name,
    location: `${todaysFeaturedChurch.location.city}, ${todaysFeaturedChurch.location.country}`,
    image: architectureHeroImage(todaysFeaturedChurch),
  } : undefined;

  // PREVIEW MODE - Show all 21 churches (secret admin view)

  if (isPreviewMode) {
    return (
      <JourneyFrame kind="architecture" featured={featured}>
        <section className="max-w-7xl mx-auto px-5 pb-8">
          <div className="text-center mb-8">
            <div className="inline-block bg-red-600 px-6 py-2 rounded-full text-white font-bold text-sm mb-4">
              🔒 PREVIEW MODE - Admin Only
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-[#2C5F87] mb-3 font-serif">
              All 30 Churches Preview
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto mb-4">
              This view is only visible with the ?preview=true URL parameter
            </p>
            <p className="text-sm text-gray-500">
              Regular users will only see one church per day
            </p>
          </div>

          {/* All Churches Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {churches.map((church: any) => (
              <div key={church.id}>
                <div className="text-xs text-gray-500 mb-2 text-center">
                  Church #{church.id} - Day {church.id}
                </div>
                <ChurchCard
                  church={church}
                  onClick={() => handleCardClick(church)}
                />
              </div>
            ))}
          </div>
        </section>
      </JourneyFrame>
    );
  }

  // NORMAL MODE - Show only today's featured church
  return (
    <JourneyFrame kind="architecture" featured={featured}>
      {/* Today's Featured Church - ONLY THIS ONE */}
      <section className="max-w-7xl mx-auto px-5 pb-8">
        <div className="text-center mb-8">
          <p className="pilgrim-eyebrow text-[#866c42] mb-4">TODAY’S FEATURED CHURCH</p>
          <h2 className="text-4xl md:text-5xl font-normal tracking-[-0.03em] text-[#342d35] mb-4 font-serif">
            Discover one sacred space, <em className="text-[#9d7d43]">daily.</em>
          </h2>
          <p className="text-[#746b70] max-w-2xl mx-auto">
            Experience a new magnificent church each day. Explore its history, architecture, and fascinating facts with audio tours.
          </p>
        </div>

        {/* Featured Church Card */}
        <div className="max-w-2xl mx-auto">
          <ChurchCard
            church={todaysFeaturedChurch}
            onClick={() => handleCardClick(todaysFeaturedChurch)}
          />

          {/* Quick Two-Voice Podcast Discussion Bar right on Today's Church */}
          <div className="mt-5 border border-[#dcd5c9] bg-[#fbf9f2] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="pilgrim-eyebrow text-[#866c42]">
                  Claire &amp; Andrew Podcast · Today’s Sacred Space
                </div>
                <p className="text-sm text-[#5a4e57] mt-1">
                  Hear a lively 60-second two-host conversation on {todaysFeaturedChurch.name} &amp; its “Did You Know?” gems.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleListen('funFacts', todaysFeaturedChurch)}
                disabled={isGenerating}
                className={`inline-flex items-center gap-2 px-5 min-h-[44px] font-semibold text-sm transition-all cursor-pointer ${
                  currentSection === 'funFacts' && isPlaying
                    ? 'bg-[#866c42] hover:bg-[#6f5733] text-white'
                    : 'bg-[#422d40] hover:bg-[#302430] text-white'
                } disabled:opacity-50`}
              >
                {isGenerating && currentSection === 'funFacts' ? (
                  <><Loader2 size={16} className="animate-spin" /> Preparing podcast…</>
                ) : currentSection === 'funFacts' && isPlaying ? (
                  <><Square size={14} /> Stop podcast</>
                ) : (
                  <><Mic size={16} strokeWidth={1.5} /> Listen: 60s podcast</>
                )}
              </button>
            </div>
            {error && !selectedChurch && (
              <p className="mt-2 text-xs text-red-600">{error}</p>
            )}
            {podcastDialogue.length > 0 && !selectedChurch && (
              <div className="mt-4 space-y-2 border-t border-[#E6DDD0] pt-3">
                {podcastSummary && (
                  <p className="text-xs text-[#655C50] italic">{podcastSummary}</p>
                )}
                {podcastDialogue.map((t, idx) => (
                  <div key={idx} className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${t.speaker === 'Claire' ? 'bg-[#f6efe1] border border-[#e6d8bd]' : 'bg-[#f3ecf2] border border-[#e2d3df]'}`}>
                    <span className={`font-bold uppercase tracking-wider mr-1.5 ${t.speaker === 'Claire' ? 'text-[#866c42]' : 'text-[#422d40]'}`}>
                      {t.speaker}:
                    </span>
                    <span className="text-[#2A241E]">{t.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Come Back Tomorrow Message */}
        <div className="text-center mt-10 pt-8 border-t border-[#dcd5c9] max-w-2xl mx-auto">
          <Sparkles size={20} strokeWidth={1} className="mx-auto mb-3 text-[#866c42]" />
          <p className="font-serif text-xl text-[#342d35] mb-2">
            Come back tomorrow <em className="text-[#9d7d43]">for another sacred space.</em>
          </p>
          <p className="text-sm text-[#746b70]">
            Each day features a different church from our collection of 30 magnificent Catholic sacred buildings
          </p>
        </div>
      </section>

      {/* Modal */}
      {selectedChurch && (
        <div role="dialog" aria-modal="true" aria-label={selectedChurch.name} className="journey-dialog fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-[#fbf9f2] text-[#342d35] shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header with Image */}
            <div className="relative h-80 overflow-hidden">
              <img
                src={selectedChurch.images[0].url}
                alt={selectedChurch.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                <h2 className="font-serif text-4xl font-normal tracking-[-0.02em] mb-2">{selectedChurch.name}</h2>
                <p className="text-white/90 text-lg">
                  {selectedChurch.location.city}, {selectedChurch.location.country} • {selectedChurch.built}
                </p>
              </div>
              <button
                aria-label="Close details" onClick={handleCloseModal}
                className="absolute top-4 right-4 text-white hover:bg-white/20 rounded-full p-2 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="p-8 space-y-6">
              {/* Audio Tour Buttons */}
              <div className="bg-[#f7f4ec] p-6 border border-[#dcd5c9]">
                <h3 className="text-xl font-serif font-normal text-[#342d35] mb-4 flex items-center gap-2">
                  <Headphones size={20} strokeWidth={1.3} className="text-[#866c42]" />
                  <span>Audio Tours</span>
                </h3>
                <p className="text-[#746b70] text-sm mb-4">
                  Listen to detailed narrations with soothing Gregorian chant background
                </p>
                <div className="grid md:grid-cols-2 gap-3">
                  <button
                    onClick={() => handleListen('history')}
                    disabled={isGenerating}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold transition-all ${
                      currentSection === 'history' && isPlaying
                        ? 'bg-[#866c42] hover:bg-[#6f5733] text-white'
                        : 'bg-[#422d40] hover:bg-[#302430] text-white'
                    } disabled:opacity-50`}
                  >
                    {currentSection === 'history' && isPlaying ? <><Square size={14} /> Stop</> : <><ScrollText size={16} strokeWidth={1.5} /> History</>}
                  </button>
                  <button
                    onClick={() => handleListen('architecture')}
                    disabled={isGenerating}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold transition-all ${
                      currentSection === 'architecture' && isPlaying
                        ? 'bg-[#866c42] hover:bg-[#6f5733] text-white'
                        : 'bg-[#422d40] hover:bg-[#302430] text-white'
                    } disabled:opacity-50`}
                  >
                    {currentSection === 'architecture' && isPlaying ? <><Square size={14} /> Stop</> : <><Landmark size={16} strokeWidth={1.5} /> Architecture</>}
                  </button>
                </div>
                {isGenerating && (
                  <p className="text-center text-sm text-[#746b70] mt-3">
                    {loadingMessage}
                  </p>
                )}
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mt-3 text-sm">
                    {error}
                  </div>
                )}
              </div>

              {/* Fun Facts - Audio First */}
              <div className="bg-[#f7f4ec] p-6 border border-[#dcd5c9]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-serif font-normal text-[#342d35] flex items-center gap-2">
                    <Lightbulb size={20} strokeWidth={1.3} className="text-[#866c42]" />
                    <span>Fun Facts</span>
                  </h3>
                  <button
                    onClick={() => handleListen('funFacts')}
                    disabled={isGenerating}
                    className={`inline-flex items-center gap-2 px-4 py-2 font-semibold text-sm transition-all ${
                      currentSection === 'funFacts' && isPlaying
                        ? 'bg-[#866c42] hover:bg-[#6f5733] text-white'
                        : 'bg-[#422d40] hover:bg-[#302430] text-white'
                    } disabled:opacity-50`}
                  >
                    {currentSection === 'funFacts' && isPlaying ? <><Square size={14} /> Stop podcast</> : <><Mic size={16} strokeWidth={1.5} /> Podcast discussion</>}
                  </button>
                </div>
                <p className="text-[#746b70] text-sm mb-4">
                  Hear Claire & Andrew discuss the “Did You Know?” highlights aloud, or click each card below to read.
                </p>
                {podcastDialogue.length > 0 && (
                  <div className="mb-4 space-y-2 border border-[#dcd5c9] bg-[#fbf9f2] p-3.5">
                    <div className="pilgrim-eyebrow text-[#866c42]">
                      Claire &amp; Andrew Discussion Transcript
                    </div>
                    {podcastDialogue.map((t, idx) => (
                      <div key={idx} className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${t.speaker === 'Claire' ? 'bg-[#f6efe1]' : 'bg-[#f3ecf2]'}`}>
                        <span className={`font-bold mr-1.5 ${t.speaker === 'Claire' ? 'text-[#866c42]' : 'text-[#422d40]'}`}>
                          {t.speaker}:
                        </span>
                        <span className="text-gray-800">{t.text}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="space-y-3">
                  {selectedChurch.quickFacts.map((fact: string, i: number) => (
                    <div key={i} className="bg-[#fbf9f2] border border-[#dcd5c9] overflow-hidden">
                      <button
                        onClick={() => setExpandedFunFact(expandedFunFact === i ? null : i)}
                        className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#D4AF37]/5 transition-colors"
                      >
                        <span className="font-semibold text-[#342d35] flex items-center gap-2">
                          <span className="bg-[#422d40] text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">
                            {i + 1}
                          </span>
                          <span>Fun Fact #{i + 1}</span>
                        </span>
                        <span className="text-[#9d7d43]">
                          {expandedFunFact === i ? '▼' : '▶'}
                        </span>
                      </button>
                      {expandedFunFact === i && (
                        <div className="px-4 py-3 bg-[#D4AF37]/5 border-t border-[#D4AF37]/20">
                          <p className="text-[#4a4049]">{fact}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Architecture Style & Architects */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-[#fbf9f2] border border-[#dcd5c9] p-4">
                  <h4 className="font-serif font-normal text-[#342d35] mb-2">Architecture Style</h4>
                  <p className="text-[#4a4049]">{selectedChurch.architectureStyle}</p>
                </div>
                <div className="bg-[#fbf9f2] border border-[#dcd5c9] p-4">
                  <h4 className="font-serif font-normal text-[#342d35] mb-2">Architects</h4>
                  <p className="text-[#4a4049]">{selectedChurch.architects.join(', ')}</p>
                </div>
              </div>

              {/* History */}
              <div>
                <h3 className="text-2xl font-serif font-normal text-[#342d35] mb-3 flex items-center gap-2">
                  <ScrollText size={22} strokeWidth={1.2} className="text-[#866c42]" />
                  <span>History</span>
                </h3>
                <p className="text-[#4a4049] leading-relaxed">{selectedChurch.history}</p>
              </div>

              {/* Architecture */}
              <div>
                <h3 className="text-2xl font-serif font-normal text-[#342d35] mb-3 flex items-center gap-2">
                  <Landmark size={22} strokeWidth={1.2} className="text-[#866c42]" />
                  <span>Architecture</span>
                </h3>
                <p className="text-[#4a4049] leading-relaxed">{selectedChurch.architecture}</p>
              </div>

              {/* Notable Art */}
              <div>
                <h3 className="text-2xl font-serif font-normal text-[#342d35] mb-3 flex items-center gap-2">
                  <Palette size={22} strokeWidth={1.2} className="text-[#866c42]" />
                  <span>Notable Art & Features</span>
                </h3>
                <ul className="space-y-2">
                  {selectedChurch.notableArt.map((art: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-[#4a4049]">
                      <span className="text-[#9d7d43] font-bold mt-1">•</span>
                      <span>{art}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Visit Info */}
              <div className="bg-[#f7f4ec] border border-[#dcd5c9] p-6">
                <h3 className="text-xl font-serif font-normal text-[#342d35] mb-3 flex items-center gap-2">
                  <Info size={20} strokeWidth={1.3} className="text-[#866c42]" />
                  <span>Visitor Information</span>
                </h3>
                <p className="text-[#4a4049] leading-relaxed">{selectedChurch.visitInfo}</p>
              </div>

              {/* Google Maps Link */}
              <div className="text-center">
                <a
                  href={selectedChurch.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#422d40] hover:bg-[#302430] text-white px-8 min-h-[44px] font-semibold transition-colors"
                >
                  <MapPin size={16} strokeWidth={1.5} /> View on Google Maps
                </a>
              </div>

              {/* Image Credit */}
              <p className="text-xs text-gray-400 text-center">
                Image: {selectedChurch.images[0].credit}
              </p>
            </div>
          </div>
        </div>
      )}
    </JourneyFrame>
  );
}
