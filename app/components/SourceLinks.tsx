'use client';

import { linkSources } from '@/lib/sourceLinks';

interface SourceLinksProps {
  sources: string[];
  className?: string;
}

export default function SourceLinks({ sources, className = '' }: SourceLinksProps) {
  const linkedSources = linkSources(sources);

  return (
    <div className={`space-y-2 ${className}`}>
      {linkedSources.map((source, index) => (
        <div key={index} className="flex items-start">
          <span className="text-[#866c42] dark:text-[#d3b984] mr-2">•</span>
          {source.url ? (
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-[#4a4049] dark:text-[#d5cbd3] hover:text-[#422d40] dark:hover:text-[#e4cda0] underline decoration-[#d8bf86] dark:decoration-[#786340] hover:decoration-[#866c42] dark:hover:decoration-[#d3b984] transition-colors"
            >
              {source.text}
              <svg
                className="inline-block w-3 h-3 ml-1 mb-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
            </a>
          ) : (
            <span className="text-sm text-[#4a4049] dark:text-[#d5cbd3]">
              {source.text}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
