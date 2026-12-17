'use client';
import { useJourneyDialog } from '@/app/lib/useJourneyDialog';
import PilgrimageTile from '@/app/components/PilgrimageTile';

import { useState, useRef, useEffect } from 'react';
import mountainsData from '@/public/sacred-mountains.json';
import * as sdk from 'microsoft-cognitiveservices-speech-sdk';
import SourceLinks from '@/app/components/SourceLinks';
import { recordListening } from '@/app/lib/recentListening';
import {
  BookOpen,
  Cross,
  Headphones,
  Library,
  Lightbulb,
  MapPin,
  Mountain as MountainIcon,
  Play,
  ScrollText,
  Sparkles,
  Square,
} from 'lucide-react';

function stripLeadingEmoji(text: string): string {
  return text.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '');
}

interface Mountain {
  id: number;
  name: string;
  location: string;
  elevation: string;
  testament: string;
  significance: string;
  biblicalReferences: string[];
  keyEvents: string[];
  cccReferences: string[];
  sources: string[];
  historicalContext: string;
  theologicalSignificance: string;
  funFacts: string[];
  audioSections: any[];
  images: any[];
  mapUrl: string;
  totalAudioDuration: number;
}

export default function SacredMountainsClient() {
  const [selectedMountain, setSelectedMountain] = useState<Mountain | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('place');
    if (id) setSelectedMountain(mountainsData.find(mountain => String(mountain.id) === id) as Mountain || null);
  }, []);
  const [isPlayingSection, setIsPlayingSection] = useState<string | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);

  // Contemplative background music (royalty-free from Incompetech)
  // Music by Kevin MacLeod (incompetech.com)
  // Licensed under Creative Commons: By Attribution 4.0 License
  const backgroundMusicUrl = '/audio/background/contemplative-3.mp3';

  const handleCardClick = (mountain: Mountain) => {
    setSelectedMountain(mountain);
  };

  const handleCloseModal = () => {
    // Stop any playing audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (musicRef.current) {
      musicRef.current.pause();
      musicRef.current = null;
    }
    setIsPlayingSection(null);
    setIsMusicPlaying(false);
    setSelectedMountain(null);
  };

  const playAudioSection = async (section: any) => {
    // Stop any current audio and music
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (musicRef.current) {
      musicRef.current.pause();
      musicRef.current = null;
    }

    setIsPlayingSection(section.id);

    // Start background music
    const music = new Audio(backgroundMusicUrl);
    music.loop = true;
    music.volume = 0.15;
    musicRef.current = music;
    music.play().catch(err => console.log('Music playback prevented:', err));

    // Generate Azure TTS narration
    try {
      const azureKey = process.env.NEXT_PUBLIC_AZURE_SPEECH_KEY;
      const azureRegion = process.env.NEXT_PUBLIC_AZURE_SPEECH_REGION;

      if (!azureKey || !azureRegion) {
        console.error('Azure credentials not configured');
        return;
      }

      const speechConfig = sdk.SpeechConfig.fromSubscription(azureKey, azureRegion);
      speechConfig.speechSynthesisVoiceName = section.voice;
      speechConfig.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Audio16Khz32KBitRateMonoMp3;

      const ssml = `
        <speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">
          <voice name="${section.voice}">
            <prosody rate="0.95">
              ${section.script}
            </prosody>
          </voice>
        </speak>
      `;

      const synthesizer = new sdk.SpeechSynthesizer(speechConfig, null);

      const audioBlob = await new Promise<Blob>((resolve, reject) => {
        synthesizer.speakSsmlAsync(
          ssml,
          (result) => {
            if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
              const blob = new Blob([result.audioData], { type: 'audio/mp3' });
              synthesizer.close();
              resolve(blob);
            } else {
              synthesizer.close();
              reject(new Error(`Speech synthesis failed: ${result.errorDetails}`));
            }
          },
          (error) => {
            synthesizer.close();
            reject(new Error(`Azure TTS error: ${error}`));
          }
        );
      });

      const audioUrl = URL.createObjectURL(audioBlob);
      const audioElement = new Audio(audioUrl);

      audioElement.onended = () => {
        setIsPlayingSection(null);
        URL.revokeObjectURL(audioUrl);
        // Stop background music when narration ends
        if (musicRef.current) {
          musicRef.current.pause();
          musicRef.current = null;
        }
      };

      audioRef.current = audioElement;
      await audioElement.play();
      if (selectedMountain) {
        recordListening({
          kind: 'mountain',
          title: selectedMountain.name,
          subtitle: `${stripLeadingEmoji(section.title || 'Audio Reflection')} · Sacred Mountains`,
          href: `/sacred-mountains?place=${encodeURIComponent(String(selectedMountain.id))}`,
          durationSec: audioElement.duration,
        });
      }
    } catch (error) {
      console.error('Audio playback error:', error);
      setIsPlayingSection(null);
      if (musicRef.current) {
        musicRef.current.pause();
        musicRef.current = null;
      }
    }
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (musicRef.current) {
      musicRef.current.pause();
      musicRef.current = null;
    }
    setIsPlayingSection(null);
    setIsMusicPlaying(false);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useJourneyDialog(Boolean(selectedMountain), () => handleCloseModal());

  return (
    <>
      {/* Mountain Cards Grid */}
      <section className="max-w-7xl mx-auto px-5 pb-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {mountainsData.map((mountain) => {
            const heroImage = mountain.images.find(img => img.isHero) || mountain.images[0];

            return (
              <PilgrimageTile key={mountain.id} onClick={() => handleCardClick(mountain as Mountain)} title={mountain.name} eyebrow={mountain.testament} meta={`${mountain.location} · ${mountain.elevation}`} description={mountain.significance} image={heroImage.url} fallback="/images/home/beatitudes.webp" />
            );
          })}
        </div>
      </section>

      {/* Modal */}
      {selectedMountain && (
        <div role="dialog" aria-modal="true" aria-label={selectedMountain.name} className="journey-dialog fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-[#fbf9f2] dark:bg-[#2c2630] text-[#342d35] dark:text-[#eee6da] shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto border border-[#dcd5c9] dark:border-[#49404a]">
            {/* Header */}
            <div className="sticky top-0 bg-[#422d40] text-[#f7eddf] p-6 z-10 border-b border-[#7a6074]/50">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <p className="pilgrim-eyebrow text-[#d8bf86] mb-2">
                    {selectedMountain.testament}
                  </p>
                  <h2 className="font-serif text-3xl font-normal tracking-[-0.02em] mb-1.5">{selectedMountain.name}</h2>
                  <p className="text-[#eadfe5] text-sm">
                    {selectedMountain.location} · {selectedMountain.elevation}
                  </p>
                </div>
                <button
                  aria-label="Close details" onClick={handleCloseModal}
                  className="text-white hover:bg-white/20 rounded-full p-2 min-w-[44px] min-h-[44px] flex items-center justify-center transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 sm:p-8 space-y-6">
              {/* Hero Image */}
              {selectedMountain.images[0] && (
                <div className="overflow-hidden border border-[#dcd5c9] dark:border-[#49404a]">
                  <img
                    src={selectedMountain.images[0].url}
                    alt={selectedMountain.name}
                    className="w-full h-64 object-cover"
                  />
                </div>
              )}

              {/* Audio Sections */}
              {selectedMountain.audioSections.length > 0 && (
                <div className="bg-[#f7f4ec] dark:bg-[#231f25] border border-[#dcd5c9] dark:border-[#49404a] p-6">
                  <h3 className="text-xl font-serif font-normal text-[#342d35] dark:text-[#eee6da] mb-4 flex items-center gap-2">
                    <Headphones size={20} strokeWidth={1.3} className="text-[#866c42] dark:text-[#d3b984]" />
                    <span>Audio Tour</span>
                  </h3>
                  <div className="space-y-3">
                    {selectedMountain.audioSections.map((section, idx) => (
                      <div key={section.id} className="bg-[#fbf9f2] dark:bg-[#2c2630] border border-[#dcd5c9] dark:border-[#49404a] p-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="bg-[#422d40] dark:bg-[#573c54] text-white w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <h4 className="font-semibold text-[#342d35] dark:text-[#eee6da]">{section.title}</h4>
                              <p className="text-xs text-[#746b70] dark:text-[#bbafb8]">{formatDuration(section.duration)}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => isPlayingSection === section.id ? stopAudio() : playAudioSection(section)}
                            className={`inline-flex items-center gap-2 px-4 min-h-[40px] font-semibold text-sm transition shrink-0 ${
                              isPlayingSection === section.id
                                ? 'bg-[#866c42] hover:bg-[#6f5733] text-white'
                                : 'bg-[#422d40] dark:bg-[#573c54] hover:bg-[#302430] dark:hover:bg-[#6a4a66] text-white'
                            }`}
                          >
                            {isPlayingSection === section.id ? (
                              <><Square size={14} /> Stop</>
                            ) : (
                              <><Play size={14} /> Play</>
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Significance */}
              <div>
                <h3 className="text-2xl font-serif font-normal text-[#342d35] dark:text-[#eee6da] mb-3 flex items-center gap-2">
                  <MountainIcon size={22} strokeWidth={1.2} className="text-[#866c42] dark:text-[#d3b984]" />
                  <span>Why This Mountain Matters</span>
                </h3>
                <p className="text-[#4a4049] dark:text-[#d5cbd3] leading-relaxed">{selectedMountain.significance}</p>
              </div>

              {/* Historical Context */}
              <div>
                <h3 className="text-2xl font-serif font-normal text-[#342d35] dark:text-[#eee6da] mb-3 flex items-center gap-2">
                  <ScrollText size={22} strokeWidth={1.2} className="text-[#866c42] dark:text-[#d3b984]" />
                  <span>Historical Context</span>
                </h3>
                <p className="text-[#4a4049] dark:text-[#d5cbd3] leading-relaxed">{selectedMountain.historicalContext}</p>
              </div>

              {/* Theological Significance */}
              <div>
                <h3 className="text-2xl font-serif font-normal text-[#342d35] dark:text-[#eee6da] mb-3 flex items-center gap-2">
                  <Cross size={22} strokeWidth={1.2} className="text-[#866c42] dark:text-[#d3b984]" />
                  <span>Theological Significance</span>
                </h3>
                <p className="text-[#4a4049] dark:text-[#d5cbd3] leading-relaxed">{selectedMountain.theologicalSignificance}</p>
              </div>

              {/* Key Events */}
              <div>
                <h3 className="text-2xl font-serif font-normal text-[#342d35] dark:text-[#eee6da] mb-3 flex items-center gap-2">
                  <Sparkles size={22} strokeWidth={1.2} className="text-[#866c42] dark:text-[#d3b984]" />
                  <span>Key Events</span>
                </h3>
                <ul className="space-y-2">
                  {selectedMountain.keyEvents.map((event, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-[#9d7d43] dark:text-[#d3b984] font-bold">•</span>
                      <p className="text-[#4a4049] dark:text-[#d5cbd3]">{event}</p>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Fun Facts */}
              <div className="bg-[#f7f4ec] dark:bg-[#231f25] border border-[#dcd5c9] dark:border-[#49404a] p-6">
                <h3 className="text-xl font-serif font-normal text-[#342d35] dark:text-[#eee6da] mb-4 flex items-center gap-2">
                  <Lightbulb size={20} strokeWidth={1.3} className="text-[#866c42] dark:text-[#d3b984]" />
                  <span>Fun Facts</span>
                </h3>
                <div className="space-y-3">
                  {selectedMountain.funFacts.map((fact, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <span className="text-[#9d7d43] dark:text-[#d3b984] font-bold">•</span>
                      <p className="text-[#4a4049] dark:text-[#d5cbd3]">{stripLeadingEmoji(fact)}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Biblical References */}
              <div>
                <h3 className="text-2xl font-serif font-normal text-[#342d35] dark:text-[#eee6da] mb-3 flex items-center gap-2">
                  <BookOpen size={20} strokeWidth={1.3} className="text-[#866c42] dark:text-[#d3b984]" />
                  <span>Biblical References</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedMountain.biblicalReferences.map((ref, index) => (
                    <span
                      key={index}
                      className="border border-[#dcd5c9] dark:border-[#49404a] bg-[#f7f4ec] dark:bg-[#231f25] text-[#422d40] dark:text-[#d3b984] px-3 py-1 text-xs font-mono tracking-wide"
                    >
                      {ref}
                    </span>
                  ))}
                </div>
              </div>

              {/* Sources & References (includes CCC) */}
              <div className="bg-[#f7f4ec] dark:bg-[#231f25] p-6 border border-[#dcd5c9] dark:border-[#49404a]">
                <h3 className="text-xl font-serif font-normal text-[#342d35] dark:text-[#eee6da] mb-4 flex items-center gap-2">
                  <Library size={20} strokeWidth={1.3} className="text-[#866c42] dark:text-[#d3b984]" />
                  <span>Sources &amp; References</span>
                </h3>
                <SourceLinks sources={selectedMountain.sources} />
                <p className="text-xs text-[#746b70] dark:text-[#bbafb8] mt-4 italic">
                  References include Catechism of the Catholic Church (CCC) and Sacred Scripture. Click links to read more.
                </p>
              </div>

              {/* View on Map */}
              <div className="text-center">
                <a
                  href={selectedMountain.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#422d40] dark:bg-[#573c54] hover:bg-[#302430] dark:hover:bg-[#6a4a66] text-white px-8 min-h-[44px] font-semibold transition-colors"
                >
                  <MapPin size={16} strokeWidth={1.5} /> View {selectedMountain.name} on Google Maps
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
