'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Download,
  Lock,
  Plus,
  Printer,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import AlmanacMedallion from '@/app/components/AlmanacMedallion';
import {
  ALMANAC_THEMES,
  daysInMonth,
  groupMilestonesByMonth,
  MILESTONE_TYPES,
  MONTH_NAMES,
  SAMPLE_FAMILY_ALMANAC,
  type AlmanacLayout,
  type AlmanacThemeId,
  type FamilyAlmanacState,
  type FamilyMilestone,
  type MilestoneType,
} from '@/app/lib/feastAlmanac';
import { downloadAlmanacPng } from '@/app/lib/almanacCanvas';
import { trackUmami } from '@/app/lib/analytics';

const STORAGE_KEY = 'divinePilgrimFamilyAlmanac';
const MAX_MILESTONES = 16;

const EMPTY_STATE: FamilyAlmanacState = {
  title: 'Our Family Feast-Day Almanac',
  subtitle: 'In every season, grace remembers our home',
  milestones: [],
};

export default function AlmanacStudioClient() {
  const [state, setState] = useState<FamilyAlmanacState>(EMPTY_STATE);
  const [themeId, setThemeId] = useState<AlmanacThemeId>('ivory');
  const [layout, setLayout] = useState<AlmanacLayout>('portrait');
  const [exportStatus, setExportStatus] = useState('');

  // Draft milestone inputs
  const [draftName, setDraftName] = useState('');
  const [draftType, setDraftType] = useState<MilestoneType>('Birthday');
  const [draftMonth, setDraftMonth] = useState(1);
  const [draftDay, setDraftDay] = useState(1);
  const [draftYear, setDraftYear] = useState('');

  // Hydrate saved almanac safely inside useEffect (zero SSR mismatch / zero cascading render warning)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<FamilyAlmanacState> & {
          themeId?: AlmanacThemeId;
          layout?: AlmanacLayout;
        };
        if (parsed && typeof parsed === 'object') {
          setState({
            title: typeof parsed.title === 'string' ? parsed.title : EMPTY_STATE.title,
            subtitle:
              typeof parsed.subtitle === 'string' ? parsed.subtitle : EMPTY_STATE.subtitle,
            milestones: Array.isArray(parsed.milestones)
              ? parsed.milestones.slice(0, MAX_MILESTONES)
              : [],
          });
          if (parsed.themeId && parsed.themeId in ALMANAC_THEMES) {
            setThemeId(parsed.themeId);
          }
          if (parsed.layout === 'portrait' || parsed.layout === 'square') {
            setLayout(parsed.layout);
          }
        }
      } catch {
        // Ignore storage read errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const persist = (
    nextState: FamilyAlmanacState,
    nextTheme: AlmanacThemeId = themeId,
    nextLayout: AlmanacLayout = layout
  ) => {
    setState(nextState);
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          ...nextState,
          themeId: nextTheme,
          layout: nextLayout,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleLoadSample = () => {
    persist(SAMPLE_FAMILY_ALMANAC, themeId, layout);
    trackUmami('almanac_sample_loaded', {
      count: SAMPLE_FAMILY_ALMANAC.milestones.length,
    });
  };

  const handleClearAll = () => {
    persist(EMPTY_STATE, themeId, layout);
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftName.trim().slice(0, 60);
    if (!cleanName || state.milestones.length >= MAX_MILESTONES) return;

    const maxDay = daysInMonth(draftMonth);
    const safeDay = Math.max(1, Math.min(maxDay, draftDay));
    const entry: FamilyMilestone = {
      id: `m-${Date.now()}`,
      name: cleanName,
      type: draftType,
      month: draftMonth,
      day: safeDay,
      year: draftYear.trim().slice(0, 4) || undefined,
    };
    const nextState: FamilyAlmanacState = {
      ...state,
      milestones: [...state.milestones, entry],
    };
    persist(nextState);
    setDraftName('');
    setDraftYear('');
    trackUmami('almanac_created', { count: nextState.milestones.length });
  };

  const handleRemoveMilestone = (id: string) => {
    persist({
      ...state,
      milestones: state.milestones.filter((m) => m.id !== id),
    });
  };

  const handleThemeChange = (nextTheme: AlmanacThemeId) => {
    setThemeId(nextTheme);
    persist(state, nextTheme, layout);
  };

  const handleLayoutChange = (nextLayout: AlmanacLayout) => {
    setLayout(nextLayout);
    persist(state, themeId, nextLayout);
  };

  const handleDownloadPng = async () => {
    if (state.milestones.length === 0) return;
    setExportStatus('Rendering 300 DPI PNG…');
    const result = await downloadAlmanacPng(state, themeId, layout);
    if (result.ok) {
      setExportStatus(`Saved ${result.width}×${result.height} PNG`);
      trackUmami('almanac_downloaded', {
        theme: themeId,
        layout,
        count: state.milestones.length,
      });
    } else {
      setExportStatus('Could not export PNG on this browser.');
    }
    window.setTimeout(() => setExportStatus(''), 3500);
  };

  const handlePrint = () => {
    trackUmami('almanac_printed', {
      theme: themeId,
      layout,
      count: state.milestones.length,
    });
    window.print();
  };

  const theme = ALMANAC_THEMES[themeId];
  const monthGroups = useMemo(
    () => groupMilestonesByMonth(state.milestones),
    [state.milestones]
  );
  const maxDayForDraft = daysInMonth(draftMonth);

  return (
    <div className="mt-6">
      {/* Privacy Trust Badge */}
      <div className="almanac-no-print mb-6 flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#c8b38a] dark:border-[#6e5a3c] bg-[#fbf6ea] dark:bg-[#2c2630] px-4 py-2 text-xs font-semibold text-[#5a4528] dark:text-[#e4cda0]">
          <Lock className="h-3.5 w-3.5 text-[#866c42] dark:text-[#d3b984]" aria-hidden="true" />
          <span>100% Private — Your family dates never leave your device.</span>
        </div>
      </div>

      <div className="almanac-grid grid grid-cols-1 gap-8 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start">
        {/* BUILDER SIDEBAR */}
        <aside className="almanac-no-print min-w-0 max-w-full space-y-5 rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-4 shadow-sm sm:p-5">
          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#422d40] dark:bg-[#573c54] px-3 py-2 text-xs font-semibold text-[#f7f4ec] hover:bg-[#302430] dark:hover:bg-[#6a4a66] transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Load Sample Family</span>
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              disabled={state.milestones.length === 0}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] px-3 py-2 text-xs font-semibold text-[#5e565d] dark:text-[#d5cbd3] hover:border-[#8a3b2c] hover:text-[#8a3b2c] disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear All</span>
            </button>
          </div>

          {/* Family Title & Motto */}
          <div className="space-y-3 border-t border-[#e9e2d4] dark:border-[#49404a] pt-4">
            <div>
              <label
                htmlFor="almanac-title"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#746b70] dark:text-[#bbafb8]"
              >
                Family Title
              </label>
              <input
                id="almanac-title"
                type="text"
                maxLength={64}
                value={state.title}
                onChange={(e) => persist({ ...state, title: e.target.value })}
                placeholder="The Castelino Family Almanac"
                className="mt-1 w-full rounded-lg border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] px-3 py-2 text-sm text-[#342d35] dark:text-[#eee6da]"
              />
            </div>
            <div>
              <label
                htmlFor="almanac-subtitle"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#746b70] dark:text-[#bbafb8]"
              >
                Subtitle / Motto (Optional)
              </label>
              <input
                id="almanac-subtitle"
                type="text"
                maxLength={90}
                value={state.subtitle}
                onChange={(e) => persist({ ...state, subtitle: e.target.value })}
                placeholder="In every season, grace remembers our home"
                className="mt-1 w-full rounded-lg border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] px-3 py-2 text-sm text-[#342d35] dark:text-[#eee6da]"
              />
            </div>
          </div>

          {/* Add Family Milestone Form */}
          <form
            onSubmit={handleAddMilestone}
            className="space-y-3 border-t border-[#e9e2d4] dark:border-[#49404a] pt-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#746b70] dark:text-[#bbafb8]">
                Add Milestone
              </span>
              <span className="font-mono text-[11px] text-[#866c42] dark:text-[#d3b984]">
                {state.milestones.length} / {MAX_MILESTONES}
              </span>
            </div>

            <input
              type="text"
              aria-label="Milestone name"
              maxLength={60}
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Name (e.g., Claire, Grandpa Francis)"
              className="w-full rounded-lg border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] px-3 py-2 text-sm text-[#342d35] dark:text-[#eee6da]"
            />

            <select
              aria-label="Milestone type"
              value={draftType}
              onChange={(e) => setDraftType(e.target.value as MilestoneType)}
              className="w-full rounded-lg border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] px-3 py-2 text-sm text-[#342d35] dark:text-[#eee6da]"
            >
              {MILESTONE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-3 gap-2">
              <select
                aria-label="Month"
                value={draftMonth}
                onChange={(e) => {
                  const nextMonth = Number(e.target.value);
                  setDraftMonth(nextMonth);
                  const maxD = daysInMonth(nextMonth);
                  if (draftDay > maxD) setDraftDay(maxD);
                }}
                className="rounded-lg border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] px-2 py-2 text-xs text-[#342d35] dark:text-[#eee6da]"
              >
                {MONTH_NAMES.map((mName, idx) => (
                  <option key={mName} value={idx + 1}>
                    {mName.slice(0, 3)}
                  </option>
                ))}
              </select>

              <select
                aria-label="Day"
                value={draftDay}
                onChange={(e) => setDraftDay(Number(e.target.value))}
                className="rounded-lg border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] px-2 py-2 text-xs text-[#342d35] dark:text-[#eee6da]"
              >
                {Array.from({ length: maxDayForDraft }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <input
                type="text"
                inputMode="numeric"
                aria-label="Year (optional)"
                maxLength={4}
                value={draftYear}
                onChange={(e) => setDraftYear(e.target.value.replace(/\D/g, ''))}
                placeholder="Year"
                className="rounded-lg border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] px-2 py-2 text-xs text-[#342d35] dark:text-[#eee6da]"
              />
            </div>

            <button
              type="submit"
              disabled={!draftName.trim() || state.milestones.length >= MAX_MILESTONES}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#b69b64] bg-[#fbf6ea] dark:bg-[#352e3a] px-3 py-2 text-xs font-semibold text-[#422d40] dark:text-[#d3b984] hover:bg-[#422d40] hover:text-[#f7f4ec] dark:hover:bg-[#573c54] disabled:opacity-45 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add to Almanac</span>
            </button>
          </form>

          {/* Added Dates List */}
          {state.milestones.length > 0 && (
            <div className="border-t border-[#e9e2d4] dark:border-[#49404a] pt-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#746b70] dark:text-[#bbafb8]">
                Saved Locally ({state.milestones.length})
              </span>
              <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto pr-1">
                {state.milestones.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#e9e2d4] dark:border-[#49404a] px-2.5 py-1.5 text-xs"
                  >
                    <span className="truncate text-[#342d35] dark:text-[#eee6da]">
                      <strong>{m.name}</strong> · {MONTH_NAMES[m.month - 1].slice(0, 3)} {m.day}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMilestone(m.id)}
                      aria-label={`Remove ${m.name}`}
                      className="text-[#746b70] hover:text-[#8a3b2c] dark:hover:text-[#f0a392] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Theme & Layout */}
          <div className="space-y-3 border-t border-[#e9e2d4] dark:border-[#49404a] pt-4">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#746b70] dark:text-[#bbafb8]">
              Heirloom Theme
            </span>
            <div className="space-y-2">
              {Object.values(ALMANAC_THEMES).map((t) => {
                const active = t.id === themeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleThemeChange(t.id)}
                    className={`flex w-full min-w-0 max-w-full items-center gap-3 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-[#422d40] dark:border-[#d3b984] bg-[#fbf6ea] dark:bg-[#352e3a]'
                        : 'border-[#dcd5c9] dark:border-[#49404a]'
                    }`}
                  >
                    <span
                      className="h-6 w-6 shrink-0 rounded-full border"
                      style={{
                        backgroundColor: t.paper,
                        borderColor: t.accent,
                        borderWidth: 2,
                      }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-[#342d35] dark:text-[#eee6da]">
                        {t.label}
                      </span>
                      <span className="block truncate text-[11px] text-[#746b70] dark:text-[#bbafb8]">
                        {t.description}
                      </span>
                    </span>
                    {active && <Check className="h-4 w-4 text-[#866c42] dark:text-[#d3b984]" />}
                  </button>
                );
              })}
            </div>

            <span className="block pt-1 text-[11px] font-semibold uppercase tracking-wider text-[#746b70] dark:text-[#bbafb8]">
              Poster Format
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={layout === 'portrait'}
                onClick={() => handleLayoutChange('portrait')}
                className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  layout === 'portrait'
                    ? 'border-[#422d40] dark:border-[#d3b984] bg-[#422d40] dark:bg-[#573c54] text-[#f7f4ec]'
                    : 'border-[#dcd5c9] dark:border-[#49404a] text-[#4a4049] dark:text-[#d5cbd3]'
                }`}
              >
                Portrait Print (Letter)
              </button>
              <button
                type="button"
                aria-pressed={layout === 'square'}
                onClick={() => handleLayoutChange('square')}
                className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  layout === 'square'
                    ? 'border-[#422d40] dark:border-[#d3b984] bg-[#422d40] dark:bg-[#573c54] text-[#f7f4ec]'
                    : 'border-[#dcd5c9] dark:border-[#49404a] text-[#4a4049] dark:text-[#d5cbd3]'
                }`}
              >
                Square Share (1:1)
              </button>
            </div>
          </div>

          {/* Export Buttons */}
          <div className="space-y-2 border-t border-[#e9e2d4] dark:border-[#49404a] pt-4">
            <button
              type="button"
              onClick={() => void handleDownloadPng()}
              disabled={state.milestones.length === 0}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#422d40] dark:bg-[#573c54] px-4 py-2.5 text-sm font-semibold text-[#f7f4ec] hover:bg-[#302430] dark:hover:bg-[#6a4a66] disabled:opacity-45 transition cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download High-Res PNG</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={state.milestones.length === 0}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#352e3a] px-4 py-2 text-xs font-semibold text-[#342d35] dark:text-[#eee6da] hover:border-[#866c42] disabled:opacity-45 transition cursor-pointer"
            >
              <Printer className="h-4 w-4 text-[#866c42] dark:text-[#d3b984]" aria-hidden="true" />
              <span>Print / Save as PDF</span>
            </button>
            {exportStatus && (
              <p className="text-center text-xs font-medium text-[#866c42] dark:text-[#d3b984]">
                {exportStatus}
              </p>
            )}
          </div>
        </aside>

        {/* LIVE PRINT-READY POSTER PREVIEW */}
        <div className="flex min-w-0 max-w-full justify-center">
          <article
            id="almanac-print-poster"
            aria-label="Family Feast-Day Almanac Poster Preview"
            className={`w-full overflow-hidden rounded-lg p-3 shadow-lg transition-colors sm:p-5 ${
              layout === 'square' ? 'max-w-[720px]' : 'max-w-[760px]'
            }`}
            style={{
              backgroundColor: theme.paper,
              color: theme.ink,
              border: `1.5px solid ${theme.rule}`,
            }}
          >
            <div
              className="flex min-h-[620px] flex-col justify-between p-5 sm:p-9"
              style={{ border: `1px solid ${theme.accent}` }}
            >
              <div>
                {/* Poster Header */}
                <div className="text-center">
                  <div
                    className="mx-auto mb-3 inline-flex h-8 w-8 items-center justify-center"
                    style={{ color: theme.accent }}
                    aria-hidden="true"
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                      <path d="M12 3v18M7 9h10" />
                    </svg>
                  </div>
                  <p
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.22em]"
                    style={{ color: theme.secondary }}
                  >
                    FAMILY FEAST-DAY ALMANAC
                  </p>
                  <h2
                    className="mt-2 font-serif text-3xl font-normal tracking-tight sm:text-4xl"
                    style={{ color: theme.ink }}
                  >
                    {state.title.trim() || 'Our Family Feast-Day Almanac'}
                  </h2>
                  {state.subtitle.trim() && (
                    <p
                      className="mt-2 font-serif text-sm italic sm:text-base"
                      style={{ color: theme.muted }}
                    >
                      {state.subtitle}
                    </p>
                  )}
                  <div
                    className="mx-auto mt-5 h-px w-36"
                    style={{ backgroundColor: theme.rule }}
                  />
                </div>

                {/* Milestones Body */}
                {monthGroups.length === 0 ? (
                  <div className="my-16 text-center">
                    <p className="font-serif text-xl" style={{ color: theme.ink }}>
                      Begin your family keepsake
                    </p>
                    <p
                      className="mx-auto mt-2 max-w-sm text-sm leading-relaxed"
                      style={{ color: theme.muted }}
                    >
                      Add birthdays, baptisms, anniversaries, memorials, or feast
                      days — or click below to preview a sample heirloom poster.
                    </p>
                    <button
                      type="button"
                      onClick={handleLoadSample}
                      className="almanac-no-print mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold transition cursor-pointer"
                      style={{
                        backgroundColor: theme.footerBg,
                        color: theme.footerInk,
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Load Sample Family</span>
                    </button>
                  </div>
                ) : (
                  <div
                    className={`mt-7 grid gap-6 ${
                      layout === 'square' || state.milestones.length > 6
                        ? 'sm:grid-cols-2'
                        : 'grid-cols-1'
                    }`}
                  >
                    {monthGroups.map((group) => (
                      <section key={group.month}>
                        <h3
                          className="mb-3 border-b pb-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
                          style={{
                            color: theme.accent,
                            borderColor: theme.rule,
                          }}
                        >
                          {group.monthName}
                        </h3>
                        <div className="space-y-4">
                          {group.items.map((item) => (
                            <div key={item.id} className="flex items-start gap-3">
                              <AlmanacMedallion
                                symbol={item.feast.symbol}
                                color={theme.accent}
                                ruleColor={theme.rule}
                                bgColor={theme.surface}
                                size={42}
                              />
                              <div className="min-w-0 flex-1">
                                <p
                                  className="font-mono text-[10px] font-bold uppercase tracking-wider"
                                  style={{ color: theme.accent }}
                                >
                                  {group.monthName.slice(0, 3)} {item.day}
                                  {item.year ? ` · ${item.year}` : ''} — {item.type}
                                </p>
                                <p
                                  className="mt-0.5 font-serif text-lg leading-snug"
                                  style={{ color: theme.ink }}
                                >
                                  {item.name}
                                </p>
                                <p className="mt-0.5 text-xs font-semibold" style={{ color: theme.secondary }}>
                                  {item.feast.saintHref ? (
                                    <Link
                                      href={item.feast.saintHref}
                                      onClick={() =>
                                        trackUmami('almanac_saint_clicked', {
                                          saint: item.feast.saintId || '',
                                        })
                                      }
                                      className="underline decoration-dotted underline-offset-2 hover:opacity-80"
                                    >
                                      {item.feast.saintName}
                                    </Link>
                                  ) : (
                                    <span>{item.feast.saintName}</span>
                                  )}
                                  {item.feast.libraryHref && (
                                    <Link
                                      href={item.feast.libraryHref}
                                      className="almanac-no-print ml-2 text-[10px] font-normal underline opacity-85 hover:opacity-100"
                                    >
                                      Listen →
                                    </Link>
                                  )}
                                </p>
                                <p
                                  className="mt-0.5 font-serif text-xs italic leading-relaxed"
                                  style={{ color: theme.muted }}
                                >
                                  {item.feast.blessing}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                )}
              </div>

              {/* Poster Attribution Footer */}
              <footer
                className="mt-8 px-4 py-4 text-center"
                style={{
                  backgroundColor: theme.footerBg,
                  color: theme.footerInk,
                }}
              >
                <p className="font-serif text-sm tracking-wide">
                  divinepilgrim.com/almanac
                </p>
                <p
                  className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em]"
                  style={{ color: theme.footerSub }}
                >
                  Divine Pilgrim · 365 Saints &amp; Family Keepsake Studio
                </p>
              </footer>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
