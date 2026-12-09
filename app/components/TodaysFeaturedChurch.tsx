'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface Church {
  id: number;
  name: string;
  location: {
    city: string;
    country: string;
  };
  built: string;
  architectureStyle: string;
  quickFacts: string[];
  images: Array<{
    url: string;
    caption: string;
  }>;
}

export default function TodaysFeaturedChurch() {
  const [featuredChurch, setFeaturedChurch] = useState<Church | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [podLoading, setPodLoading] = useState(false);
  const [podPlaying, setPodPlaying] = useState(false);
  const podAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (podAudioRef.current) {
        podAudioRef.current.pause();
        podAudioRef.current = null;
      }
    };
  }, []);

  const handlePlayFeaturedPodcast = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!featuredChurch) return;
    if (podPlaying && podAudioRef.current) {
      podAudioRef.current.pause();
      podAudioRef.current.currentTime = 0;
      setPodPlaying(false);
      return;
    }
    try {
      setPodLoading(true);
      const podRes = await fetch('/api/podcast-discussion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicType: 'architecture',
          title: featuredChurch.name,
          subtitle: `${featuredChurch.location.city}, ${featuredChurch.location.country}`,
          facts: featuredChurch.quickFacts || [],
          extra: `${featuredChurch.architectureStyle}. Built ${featuredChurch.built}.`,
        }),
      });
      if (!podRes.ok) throw new Error('Podcast script unavailable');
      const podData = await podRes.json();
      const ttsRes = await fetch('/api/generate-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dialogue: podData.dialogue, rate: 1.0 }),
      });
      if (!ttsRes.ok) throw new Error('Podcast audio unavailable');
      const blob = await ttsRes.blob();
      const url = URL.createObjectURL(blob);
      const audio = podAudioRef.current || new Audio();
      podAudioRef.current = audio;
      audio.src = url;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setPodPlaying(false);
      };
      await audio.play();
      setPodPlaying(true);
    } catch {
      setPodPlaying(false);
    } finally {
      setPodLoading(false);
    }
  };
  const pathname = usePathname();
  const isOnArchitecturePage = pathname === '/sacred-architecture';

  useEffect(() => {
    const loadFeaturedChurch = async () => {
      try {
        const response = await fetch('/sacred-architecture.json');
        const churches: Church[] = await response.json();

        // Calculate day of year (1-365/366)
        const today = new Date();
        const start = new Date(today.getFullYear(), 0, 0);
        const diff = today.getTime() - start.getTime();
        const oneDay = 1000 * 60 * 60 * 24;
        const dayOfYear = Math.floor(diff / oneDay);

        // Rotate through churches based on day of year
        const churchIndex = (dayOfYear - 1) % churches.length;
        const church = churches[churchIndex];

        setFeaturedChurch(church);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading featured church:', error);
        setIsLoading(false);
      }
    };

    loadFeaturedChurch();
  }, []);

  if (isLoading || !featuredChurch) {
    return null;
  }

  const handleScroll = () => {
    const element = document.getElementById('churches-grid');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const CardContent = (
    <div className="bg-gradient-to-br from-amber-700 via-amber-600 to-yellow-600 rounded-3xl shadow-2xl hover:shadow-3xl transition-all duration-300 hover:-translate-y-1 overflow-hidden">
      <div className="grid md:grid-cols-2 gap-0">
        {/* Image Side */}
        <div className="relative h-80 md:h-auto overflow-hidden">
          <img
            src={featuredChurch.images[0].url}
            alt={featuredChurch.name}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/20 to-black/60 md:to-transparent" />
        </div>

        {/* Content Side */}
        <div className="p-8 md:p-12 text-white relative">
          {/* Decorative background pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-10 right-10 w-32 h-32 bg-white rounded-full blur-2xl"></div>
            <div className="absolute bottom-10 left-10 w-48 h-48 bg-white rounded-full blur-3xl"></div>
          </div>

          <div className="relative z-10">
            <div className="flex items-center justify-start gap-2 mb-3">
              <span className="bg-white/30 px-4 py-1 rounded-full text-sm font-bold">
                TODAY'S FEATURED CHURCH
              </span>
            </div>

            <h2 className="text-3xl md:text-4xl font-bold mb-2 font-serif">
              {featuredChurch.name}
            </h2>
            <p className="text-xl text-amber-100 mb-4">
              {featuredChurch.location.city}, {featuredChurch.location.country}
            </p>

            {/* Quick Info */}
            <div className="mb-6 space-y-2">
              <div className="flex items-center gap-2 text-white/90">
                <span className="font-semibold">Built:</span>
                <span>{featuredChurch.built}</span>
              </div>
              <div className="flex items-center gap-2 text-white/90">
                <span className="font-semibold">Style:</span>
                <span>{featuredChurch.architectureStyle}</span>
              </div>
            </div>

            {/* Did You Know? */}
            <div className="bg-white/20 backdrop-blur-sm rounded-xl p-4 mb-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className="font-bold text-lg flex items-center gap-2">
                  <span>💡</span>
                  <span>Did You Know?</span>
                </h3>
                <button
                  type="button"
                  onClick={handlePlayFeaturedPodcast}
                  disabled={podLoading}
                  className="rounded-full bg-white text-amber-800 hover:bg-amber-50 px-3 py-1 text-xs font-bold shadow transition cursor-pointer disabled:opacity-60"
                >
                  {podLoading ? 'Preparing Podcast…' : podPlaying ? '⏹ Stop Podcast' : '🎙️ Listen: Claire & Andrew'}
                </button>
              </div>
              <p className="text-white/95 text-sm leading-relaxed">
                {featuredChurch.quickFacts[0]}
              </p>
            </div>

            <div className="inline-block bg-white text-amber-700 hover:bg-amber-50 px-8 py-4 rounded-full font-bold text-lg shadow-xl group-hover:scale-105 transition-transform">
              {isOnArchitecturePage ? 'Explore Below ↓' : 'Explore This Church →'}
            </div>

            <p className="text-white/70 text-xs mt-6 italic">
              ✨ Come back tomorrow for another stunning sacred space
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <section id="featured-church" className="max-w-7xl mx-auto px-5 py-8">
      {isOnArchitecturePage ? (
        <div onClick={handleScroll} className="block group cursor-pointer">
          {CardContent}
        </div>
      ) : (
        <Link href="/sacred-architecture" className="block group">
          {CardContent}
        </Link>
      )}
    </section>
  );
}
