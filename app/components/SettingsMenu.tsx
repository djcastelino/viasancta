'use client';

import { useEffect, useRef, useState } from 'react';
import { Lock, MessageCircle, Moon, Settings, Star, Sun, X } from 'lucide-react';
import { useDarkMode } from './DarkModeProvider';

const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.divinepilgrim.www.twa';

export default function SettingsMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const { isDarkMode, toggleDarkMode } = useDarkMode();
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const handleRateApp = () => {
    window.open(PLAY_STORE_URL, '_blank', 'noopener,noreferrer');
  };

  const handleFeedback = () => {
    window.location.href = 'mailto:feedback@divinepilgrim.com?subject=Divine Pilgrim Feedback';
  };

  return (
    <div className="pilgrim-settings">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="pilgrim-icon-button"
        aria-label="Settings"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <Settings size={20} strokeWidth={1.4} />
      </button>

      {isOpen && (
        <>
          <div className="pilgrim-settings-backdrop" onClick={() => setIsOpen(false)} />

          <div className="pilgrim-settings-panel" role="dialog" aria-label="Settings">
            <div className="pilgrim-settings-head">
              <div>
                <p className="pilgrim-eyebrow">PREFERENCES</p>
                <h3>Settings</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="pilgrim-icon-button"
                aria-label="Close settings"
              >
                <X size={18} strokeWidth={1.4} />
              </button>
            </div>

            <div className="pilgrim-settings-list">
              <button
                type="button"
                className="pilgrim-settings-row"
                onClick={toggleDarkMode}
                role="switch"
                aria-checked={isDarkMode}
              >
                {isDarkMode ? <Moon size={20} strokeWidth={1.2} /> : <Sun size={20} strokeWidth={1.2} />}
                <span>
                  <strong>Dark mode</strong>
                  <small>Gentler on the eyes at night</small>
                </span>
                <span className="pilgrim-switch" data-on={isDarkMode} aria-hidden="true" />
              </button>

              <div className="pilgrim-settings-divider" />

              <button type="button" className="pilgrim-settings-row" onClick={handleRateApp}>
                <Star size={20} strokeWidth={1.2} />
                <span>
                  <strong>Rate on Google Play</strong>
                  <small>Help other pilgrims find us</small>
                </span>
              </button>

              <button type="button" className="pilgrim-settings-row" onClick={handleFeedback}>
                <MessageCircle size={20} strokeWidth={1.2} />
                <span>
                  <strong>Send feedback</strong>
                  <small>Share a thought or correction</small>
                </span>
              </button>

              <a href="/privacy" className="pilgrim-settings-row">
                <Lock size={20} strokeWidth={1.2} />
                <span>
                  <strong>Privacy policy</strong>
                  <small>How your data is handled</small>
                </span>
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
