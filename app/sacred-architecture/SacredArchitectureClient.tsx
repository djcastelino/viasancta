'use client';

import { trackUmami } from '../lib/analytics';
import { useJourneyDialog } from '@/app/lib/useJourneyDialog';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import ChurchCard from '@/app/components/ChurchCard';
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
          <div className="inline-block bg-gradient-to-r from-amber-600 to-yellow-600 px-6 py-2 rounded-full text-white font-bold text-sm mb-4">
            TODAY'S FEATURED CHURCH
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-[#2C5F87] mb-3 font-serif">
            Discover One Sacred Space Daily
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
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
          <div className="mt-5 rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#FCFBF8] to-[#F7F1E3] p-5 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#A65B3A]">
                  Claire &amp; Andrew Podcast · Today’s Sacred Space
                </div>
                <p className="text-sm text-[#4E463D] mt-0.5">
                  Hear a lively 60-second two-host conversation on {todaysFeaturedChurch.name} &amp; its “Did You Know?” gems.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleListen('funFacts', todaysFeaturedChurch)}
                disabled={isGenerating}
                className={`px-4 py-2.5 rounded-xl font-semibold text-sm transition-all cursor-pointer ${
                  currentSection === 'funFacts' && isPlaying
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-[#4F6348] hover:bg-[#3F5139] text-white'
                } disabled:opacity-50`}
              >
                {isGenerating && currentSection === 'funFacts'
                  ? '⏳ Preparing Podcast…'
                  : currentSection === 'funFacts' && isPlaying
                  ? '⏹️ Stop Podcast'
                  : '🎙️ Listen: 60s Podcast'}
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
                  <div key={idx} className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${t.speaker === 'Claire' ? 'bg-[#FBF6EE] border border-[#E6D4BE]' : 'bg-[#EFF4EC] border border-[#C8D4C2]'}`}>
                    <span className={`font-bold uppercase tracking-wider mr-1.5 ${t.speaker === 'Claire' ? 'text-[#A65B3A]' : 'text-[#35462F]'}`}>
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
        <div className="text-center mt-8 p-6 bg-gradient-to-br from-[#f5f5f0] to-[#e8e8f5] rounded-2xl max-w-2xl mx-auto">
          <p className="text-lg text-gray-700 mb-2">
            <span className="text-2xl mr-2">✨</span>
            <strong>Come back tomorrow</strong> for another stunning sacred space
          </p>
          <p className="text-sm text-gray-600">
            Each day features a different church from our collection of 30 magnificent Catholic sacred buildings
          </p>
        </div>
      </section>

      {/* Modal */}
      {selectedChurch && (
        <div role="dialog" aria-modal="true" aria-label={selectedChurch.name} className="journey-dialog fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header with Image */}
            <div className="relative h-80 rounded-t-3xl overflow-hidden">
              <img
                src={selectedChurch.images[0].url}
                alt={selectedChurch.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                <h2 className="text-4xl font-bold mb-2">{selectedChurch.name}</h2>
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
              <div className="bg-gradient-to-br from-[#D4AF37]/10 to-amber-100/50 p-6 rounded-xl border-2 border-[#D4AF37]/30">
                <h3 className="text-xl font-bold text-[#2C5F87] mb-4 flex items-center gap-2">
                  <span>🎧</span>
                  <span>Audio Tours</span>
                </h3>
                <p className="text-gray-600 text-sm mb-4">
                  Listen to detailed narrations with soothing Gregorian chant background
                </p>
                <div className="grid md:grid-cols-2 gap-3">
                  <button
                    onClick={() => handleListen('history')}
                    disabled={isGenerating}
                    className={`px-4 py-3 rounded-lg font-semibold transition-all ${
                      currentSection === 'history' && isPlaying
                        ? 'bg-red-500 hover:bg-red-600 text-white'
                        : 'bg-[#2C5F87] hover:bg-[#1e4a5f] text-white'
                    } disabled:opacity-50`}
                  >
                    {currentSection === 'history' && isPlaying ? '⏹️ Stop' : '📜 History'}
                  </button>
                  <button
                    onClick={() => handleListen('architecture')}
                    disabled={isGenerating}
                    className={`px-4 py-3 rounded-lg font-semibold transition-all ${
                      currentSection === 'architecture' && isPlaying
                        ? 'bg-red-500 hover:bg-red-600 text-white'
                        : 'bg-[#2C5F87] hover:bg-[#1e4a5f] text-white'
                    } disabled:opacity-50`}
                  >
                    {currentSection === 'architecture' && isPlaying ? '⏹️ Stop' : '🏛️ Architecture'}
                  </button>
                </div>
                {isGenerating && (
                  <p className="text-center text-sm text-gray-600 mt-3">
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
              <div className="bg-gradient-to-br from-amber-50 to-yellow-50 p-6 rounded-xl border-2 border-[#D4AF37]/20">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-[#2C5F87] flex items-center gap-2">
                    <span>💡</span>
                    <span>Fun Facts</span>
                  </h3>
                  <button
                    onClick={() => handleListen('funFacts')}
                    disabled={isGenerating}
                    className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                      currentSection === 'funFacts' && isPlaying
                        ? 'bg-red-500 hover:bg-red-600 text-white'
                        : 'bg-[#D4AF37] hover:bg-[#c49d2f] text-white'
                    } disabled:opacity-50`}
                  >
                    {currentSection === 'funFacts' && isPlaying ? '⏹️ Stop Podcast' : '🎙️ Podcast Discussion'}
                  </button>
                </div>
                <p className="text-gray-600 text-sm mb-4">
                  🎙️ Hear Claire & Andrew discuss the “Did You Know?” highlights aloud, or click each card below to read.
                </p>
                {podcastDialogue.length > 0 && (
                  <div className="mb-4 space-y-2 rounded-xl border border-[#D4AF37]/30 bg-white/90 p-3.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#A65B3A]">
                      Claire &amp; Andrew Discussion Transcript
                    </div>
                    {podcastDialogue.map((t, idx) => (
                      <div key={idx} className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${t.speaker === 'Claire' ? 'bg-[#FBF6EE]' : 'bg-[#EFF4EC]'}`}>
                        <span className={`font-bold mr-1.5 ${t.speaker === 'Claire' ? 'text-[#A65B3A]' : 'text-[#35462F]'}`}>
                          {t.speaker}:
                        </span>
                        <span className="text-gray-800">{t.text}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="space-y-3">
                  {selectedChurch.quickFacts.map((fact: string, i: number) => (
                    <div key={i} className="bg-white border-2 border-[#D4AF37]/30 rounded-lg overflow-hidden">
                      <button
                        onClick={() => setExpandedFunFact(expandedFunFact === i ? null : i)}
                        className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#D4AF37]/5 transition-colors"
                      >
                        <span className="font-semibold text-[#2C5F87] flex items-center gap-2">
                          <span className="bg-[#D4AF37] text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">
                            {i + 1}
                          </span>
                          <span>Fun Fact #{i + 1}</span>
                        </span>
                        <span className="text-[#D4AF37]">
                          {expandedFunFact === i ? '▼' : '▶'}
                        </span>
                      </button>
                      {expandedFunFact === i && (
                        <div className="px-4 py-3 bg-[#D4AF37]/5 border-t border-[#D4AF37]/20">
                          <p className="text-gray-700">{fact}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Architecture Style & Architects */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-white border-2 border-gray-200 p-4 rounded-xl">
                  <h4 className="font-bold text-[#2C5F87] mb-2">Architecture Style</h4>
                  <p className="text-gray-700">{selectedChurch.architectureStyle}</p>
                </div>
                <div className="bg-white border-2 border-gray-200 p-4 rounded-xl">
                  <h4 className="font-bold text-[#2C5F87] mb-2">Architects</h4>
                  <p className="text-gray-700">{selectedChurch.architects.join(', ')}</p>
                </div>
              </div>

              {/* History */}
              <div>
                <h3 className="text-2xl font-bold text-[#2C5F87] mb-3 flex items-center gap-2">
                  <span>📜</span>
                  <span>History</span>
                </h3>
                <p className="text-gray-700 leading-relaxed">{selectedChurch.history}</p>
              </div>

              {/* Architecture */}
              <div>
                <h3 className="text-2xl font-bold text-[#2C5F87] mb-3 flex items-center gap-2">
                  <span>🏛️</span>
                  <span>Architecture</span>
                </h3>
                <p className="text-gray-700 leading-relaxed">{selectedChurch.architecture}</p>
              </div>

              {/* Notable Art */}
              <div>
                <h3 className="text-2xl font-bold text-[#2C5F87] mb-3 flex items-center gap-2">
                  <span>🎨</span>
                  <span>Notable Art & Features</span>
                </h3>
                <ul className="space-y-2">
                  {selectedChurch.notableArt.map((art: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-gray-700">
                      <span className="text-[#D4AF37] font-bold mt-1">•</span>
                      <span>{art}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Visit Info */}
              <div className="bg-[#D4AF37]/10 border-2 border-[#D4AF37]/30 p-6 rounded-xl">
                <h3 className="text-xl font-bold text-[#2C5F87] mb-3 flex items-center gap-2">
                  <span>ℹ️</span>
                  <span>Visitor Information</span>
                </h3>
                <p className="text-gray-700 leading-relaxed">{selectedChurch.visitInfo}</p>
              </div>

              {/* Google Maps Link */}
              <div className="text-center">
                <a
                  href={selectedChurch.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block bg-[#D4AF37] hover:bg-[#c49d2f] text-white px-8 py-3 rounded-full font-semibold transition-colors"
                >
                  📍 View on Google Maps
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
