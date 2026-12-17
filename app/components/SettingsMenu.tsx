'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell, CalendarPlus, Lock, MessageCircle, Moon, Settings, Star, Sun, X } from 'lucide-react';
import { useDarkMode } from './DarkModeProvider';
import {
  formatReminderTime,
  requestNotificationPermission,
  useDailyReminder,
  useNotificationPermission,
} from '@/app/lib/dailyReminder';

const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.divinepilgrim.www.twa';

export default function SettingsMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [calendarSaved, setCalendarSaved] = useState(false);
  const { isDarkMode, toggleDarkMode } = useDarkMode();
  const { reminder, setEnabled, setTime, downloadCalendar } = useDailyReminder();
  const permission = useNotificationPermission();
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

  const handleToggleReminder = () => {
    setCalendarSaved(false);
    setEnabled(!reminder.enabled);
  };

  const handleDownloadCalendar = () => {
    downloadCalendar();
    setCalendarSaved(true);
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

              <button
                type="button"
                className="pilgrim-settings-row"
                onClick={handleToggleReminder}
                role="switch"
                aria-checked={reminder.enabled}
              >
                <Bell size={20} strokeWidth={1.2} />
                <span>
                  <strong>Daily reminder</strong>
                  <small>
                    {reminder.enabled
                      ? `Every day at ${formatReminderTime(reminder.time)}`
                      : 'A quiet daily nudge for Scripture & Saint'}
                  </small>
                </span>
                <span className="pilgrim-switch" data-on={reminder.enabled} aria-hidden="true" />
              </button>

              {reminder.enabled && (
                <div className="pilgrim-reminder-box">
                  <div className="pilgrim-reminder-time-row">
                    <label htmlFor="pilgrim-reminder-time">Time</label>
                    <input
                      id="pilgrim-reminder-time"
                      type="time"
                      value={reminder.time}
                      onChange={(event) => {
                        setCalendarSaved(false);
                        setTime(event.target.value);
                      }}
                      className="pilgrim-reminder-time"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadCalendar}
                    className="pilgrim-reminder-btn"
                  >
                    <CalendarPlus size={15} strokeWidth={1.5} aria-hidden="true" />
                    <span>Add to Calendar (.ics)</span>
                  </button>
                  {calendarSaved && (
                    <p className="pilgrim-reminder-note">
                      Calendar file saved — open it to set your daily reminder.
                    </p>
                  )}
                  {permission === 'default' && (
                    <button
                      type="button"
                      onClick={() => void requestNotificationPermission()}
                      className="pilgrim-reminder-secondary"
                    >
                      Enable browser alerts
                    </button>
                  )}
                  {permission === 'granted' && (
                    <p className="pilgrim-reminder-note">Browser alerts active while open</p>
                  )}
                  {permission === 'denied' && (
                    <p className="pilgrim-reminder-note">
                      Calendar reminder works even when browser alerts are off
                    </p>
                  )}
                </div>
              )}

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
