import {
  Award,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileCheck,
  Flame,
  Hexagon,
  History,
  Lock,
  Mountain,
  ShieldCheck,
  Snowflake,
  Timer,
  Upload,
  Wind,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatTimeSeconds } from '../hooks/useZenStats';
import {
  copyBackupJsonToClipboard,
  evaluateAndPersistBadges,
  importBackupJson,
  loadWimHofStore,
  triggerBackupDownload,
  type WimHofStoreData,
} from '../services/zenStore';
import { RoundRetentionBarChart } from './RoundRetentionBarChart';
import { TimeFigure } from './TimeFigure';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Progress } from './ui/progress';
import { Separator } from './ui/separator';
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group';

interface ProgressScreenProps {
  langDict: Record<string, string>;
  combinedStreak: number;
  currentLang?: string;
}

const glassCardClass = 'glass-elevated [--card-spacing:--spacing(5)]';

export const ProgressScreen: React.FC<ProgressScreenProps> = ({ langDict, combinedStreak, currentLang = 'es' }) => {
  // BCP-47 locale for Intl formatting (month names, weekday initials):
  // derived from the active UI language, never hard-coded (audit 18).
  const activeLocale = currentLang || 'es';
  const [storeData, setStoreData] = useState<WimHofStoreData>(() => loadWimHofStore());
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'overwrite'>('merge');
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedJson, setPastedJson] = useState('');
  const [expandedSessionIds, setExpandedSessionIds] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toggleSessionExpand = (id: string) => {
    setExpandedSessionIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const refreshData = () => {
    const updated = loadWimHofStore();
    evaluateAndPersistBadges(updated, combinedStreak);
    setStoreData(updated);
  };

  const handleCopyJson = async () => {
    const success = await copyBackupJsonToClipboard();
    if (success) {
      setCopied(true);
      setImportStatus(langDict.copySuccessMsg || '¡Copia JSON copiada al portapapeles!');
      setTimeout(() => setCopied(false), 2500);
      if (importTimeoutRef.current) clearTimeout(importTimeoutRef.current);
      importTimeoutRef.current = setTimeout(() => setImportStatus(null), 3500);
    } else {
      setImportStatus(langDict.copyClipboardErrorMsg || 'No se pudo copiar al portapapeles.');
    }
  };

  const handleDirectPasteImport = () => {
    if (!pastedJson.trim()) return;
    const result = importBackupJson(pastedJson.trim(), importMode);
    if (result.success) {
      setImportStatus(langDict.importSuccessMsg || '¡Datos restaurados con éxito!');
      refreshData();
      setShowPasteModal(false);
      setPastedJson('');
    } else {
      setImportStatus(result.message || langDict.importErrorMsg || 'Error al importar datos JSON.');
    }
    if (importTimeoutRef.current) clearTimeout(importTimeoutRef.current);
    importTimeoutRef.current = setTimeout(() => setImportStatus(null), 4000);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: suscripción única al montar; refreshData lee el store, no valores de render
  useEffect(() => {
    refreshData();
    window.addEventListener('zen-store-update', refreshData);
    window.addEventListener('zen-sync', refreshData);
    return () => {
      window.removeEventListener('zen-store-update', refreshData);
      window.removeEventListener('zen-sync', refreshData);
      if (importTimeoutRef.current) {
        clearTimeout(importTimeoutRef.current);
      }
    };
  }, [combinedStreak]);

  const { totalBreathing, totalRetentionSec, maxRetentionSec, totalColdSec } = useMemo(() => {
    const totalB = storeData.breathingHistory.length;
    const totalRetSec = storeData.breathingHistory.reduce((sum, s) => sum + (s.totalRetentionTime || 0), 0);
    const maxRetSec = storeData.breathingHistory.reduce((max, s) => {
      // Reduce, never Math.max(...array): the spread throws RangeError on
      // an unbounded retentionTimes array (audit M-01).
      const top = (s.retentionTimes || []).reduce((m, t) => Math.max(m, t), 0);
      return Math.max(max, top);
    }, 0);

    const totalC = storeData.coldHistory.reduce((sum, s) => sum + (s.totalColdTime || 0), 0);

    return {
      totalBreathing: totalB,
      totalRetentionSec: totalRetSec,
      maxRetentionSec: maxRetSec,
      totalColdSec: totalC,
    };
  }, [storeData.breathingHistory, storeData.coldHistory]);

  // 28-day activity heatmap indexed by date aligned to calendar weeks.
  const { heatmapDays, weekDayHeaders } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Monday-based week index (0 = Monday, ..., 6 = Sunday)
    const currentDayOfWeek = (today.getDay() + 6) % 7;

    // Start on Monday of 3 weeks ago (4 full weeks = 28 days total)
    const currentMonday = new Date(today);
    currentMonday.setDate(today.getDate() - currentDayOfWeek);
    const startDate = new Date(currentMonday);
    startDate.setDate(currentMonday.getDate() - 21);

    const days = [];
    for (let i = 0; i < 28; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const dayStart = d.getTime();
      const dayEnd = dayStart + 86400000;

      const isToday = d.getTime() === today.getTime();
      const isFuture = d.getTime() > today.getTime();

      const hasBreath = storeData.breathingHistory.some((b) => b.date >= dayStart && b.date < dayEnd);
      const hasCold = storeData.coldHistory.some((c) => c.date >= dayStart && c.date < dayEnd);

      days.push({
        date: d,
        dayOfMonth: d.getDate(),
        isToday,
        isFuture,
        hasBreath,
        hasCold,
        level: hasBreath && hasCold ? 2 : hasBreath || hasCold ? 1 : 0,
      });
    }

    // Localized weekday initials (audit 18): format a known Monday-first
    // reference week (2024-01-01 was a Monday) with the active locale
    // instead of a hard-coded Spanish array.
    const headers = Array.from({ length: 7 }, (_, i) => {
      const ref = new Date(2024, 0, 1 + i);
      return ref.toLocaleString(activeLocale, { weekday: 'narrow' });
    });
    return { heatmapDays: days, weekDayHeaders: headers };
  }, [storeData.breathingHistory, storeData.coldHistory, activeLocale]);

  const monthRangeLabel = useMemo(() => {
    if (!heatmapDays || heatmapDays.length === 0) return '';
    const first = heatmapDays[0].date;
    const last = heatmapDays[heatmapDays.length - 1].date;
    const m1 = first.toLocaleString(activeLocale, { month: 'long' });
    const y1 = first.getFullYear();
    const m2 = last.toLocaleString(activeLocale, { month: 'long' });
    const y2 = last.getFullYear();
    if (m1 === m2 && y1 === y2) {
      return `${m1.charAt(0).toUpperCase() + m1.slice(1)} ${y1}`;
    }
    return `${m1.charAt(0).toUpperCase() + m1.slice(1)} – ${m2.charAt(0).toUpperCase() + m2.slice(1)} ${y2}`;
  }, [heatmapDays, activeLocale]);

  const monthlyAdherence = useMemo(() => {
    const eligibleDays = heatmapDays.filter((d) => !d.isFuture);
    const activeCount = eligibleDays.filter((d) => d.level > 0).length;
    const pct = eligibleDays.length > 0 ? Math.round((activeCount / eligibleDays.length) * 100) : 0;
    return { activeCount, totalCount: eligibleDays.length, pct };
  }, [heatmapDays]);

  const getBadgeProgress = (badgeId: string) => {
    switch (badgeId) {
      case 'first_breath': {
        const cur = Math.min(1, storeData.breathingHistory.length);
        return {
          current: cur,
          target: 1,
          label: `${cur}/1 ${langDict.badgeUnitSession || 'sesión'}`,
          pct: (cur / 1) * 100,
        };
      }
      case 'first_ice': {
        const cur = Math.min(1, storeData.coldHistory.length);
        return {
          current: cur,
          target: 1,
          label: `${cur}/1 ${langDict.badgeUnitSession || 'sesión'}`,
          pct: (cur / 1) * 100,
        };
      }
      case 'retention_2m': {
        const cur = Math.min(120, maxRetentionSec);
        return { current: cur, target: 120, label: `${cur}/120s`, pct: Math.round((cur / 120) * 100) };
      }
      case 'retention_3m': {
        const cur = Math.min(180, maxRetentionSec);
        return { current: cur, target: 180, label: `${cur}/180s`, pct: Math.round((cur / 180) * 100) };
      }
      case 'pushup_apnea': {
        const cur = Math.min(1, storeData.pushUpHistory.length);
        return { current: cur, target: 1, label: `${cur}/1 ${langDict.badgeUnitTest || 'test'}`, pct: (cur / 1) * 100 };
      }
      case 'ice_plunge': {
        const hasIce = storeData.coldHistory.some((c) => c.type === 'ice_bath');
        return {
          current: hasIce ? 1 : 0,
          target: 1,
          label: `${hasIce ? 1 : 0}/1 ${langDict.badgeUnitBath || 'baño'}`,
          pct: hasIce ? 100 : 0,
        };
      }
      case 'streak_7': {
        const cur = Math.min(7, combinedStreak);
        return {
          current: cur,
          target: 7,
          label: `${cur}/7 ${langDict.daysUnit || 'días'}`,
          pct: Math.round((cur / 7) * 100),
        };
      }
      case 'streak_21': {
        const cur = Math.min(21, combinedStreak);
        return {
          current: cur,
          target: 21,
          label: `${cur}/21 ${langDict.daysUnit || 'días'}`,
          pct: Math.round((cur / 21) * 100),
        };
      }
      case 'challenge_week1': {
        const completedCount = storeData.challengeDays.filter((d) => d.completed).length;
        const cur = Math.min(5, completedCount);
        return {
          current: cur,
          target: 5,
          label: `${cur}/5 ${langDict.daysUnit || 'días'}`,
          pct: Math.round((cur / 5) * 100),
        };
      }
      case 'challenge_completed': {
        const completedCount = storeData.challengeDays.filter((d) => d.completed).length;
        const cur = Math.min(20, completedCount);
        return {
          current: cur,
          target: 20,
          label: `${cur}/20 ${langDict.daysUnit || 'días'}`,
          pct: Math.round((cur / 20) * 100),
        };
      }
      default:
        return { current: 0, target: 1, label: '0/1', pct: 0 };
    }
  };

  const recentBreathingSessions = useMemo(() => {
    return storeData.breathingHistory
      .slice()
      .sort((a, b) => b.date - a.date)
      .slice(0, 5);
  }, [storeData.breathingHistory]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const result = importBackupJson(text, importMode);
      if (result.success) {
        setImportStatus(langDict.importSuccessMsg || '¡Datos restaurados con éxito!');
        refreshData();
      } else {
        setImportStatus(result.message || langDict.importFileErrorMsg || 'Error al importar datos.');
      }
      if (importTimeoutRef.current) clearTimeout(importTimeoutRef.current);
      importTimeoutRef.current = setTimeout(() => setImportStatus(null), 4000);
    };
    reader.onerror = () => {
      setImportStatus(langDict.readFileErrorMsg || 'Error al leer el archivo seleccionado.');
      if (importTimeoutRef.current) clearTimeout(importTimeoutRef.current);
      importTimeoutRef.current = setTimeout(() => setImportStatus(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // KPI figures carry the preview's domain code (screen 14): sessions
  // in the default text tone, total apnea in the apnea cyan line,
  // best apnea in verdigrís, cold total in the cold line.
  const metrics = [
    {
      icon: Wind,
      tone: 'bg-secondary-container text-secondary-container-foreground',
      valueTone: '',
      value: totalBreathing,
      label: langDict.totalBreathingSessions || 'Sesiones respiración',
    },
    {
      icon: Timer,
      tone: 'bg-tertiary-container text-tertiary-container-foreground',
      valueTone: 'text-[var(--zen-phase-apnea-line)]',
      value: <TimeFigure seconds={totalRetentionSec} />,
      label: langDict.totalRetentionTime || 'Total apnea',
    },
    {
      icon: Flame,
      tone: 'bg-tertiary-container text-tertiary-container-foreground',
      valueTone: 'text-primary',
      value: <TimeFigure seconds={maxRetentionSec} />,
      label: langDict.bestRetentionLabel || 'Récord de apnea',
    },
    {
      icon: Snowflake,
      tone: 'bg-primary-container text-primary-container-foreground',
      valueTone: 'text-[var(--zen-phase-cold-line)]',
      value: <TimeFigure seconds={totalColdSec} />,
      label: langDict.totalColdTime || 'Total en frío',
    },
  ];

  const unlockedBadges = storeData.badges.filter((b) => b.unlocked).length;
  const badgesPct = storeData.badges.length > 0 ? Math.round((unlockedBadges / storeData.badges.length) * 100) : 0;

  return (
    <div className="mx-auto flex h-full max-h-full min-h-0 w-full max-w-xl flex-1 flex-col overflow-x-hidden overflow-y-auto pr-[calc(0.625rem+var(--safe-area-inset-right,env(safe-area-inset-right,0px)))] pt-[calc(0.85rem+var(--safe-area-inset-top,env(safe-area-inset-top,0px)))] pb-[3.5rem] pl-[calc(0.625rem+var(--safe-area-inset-left,env(safe-area-inset-left,0px)))] md:max-w-[1440px] md:px-[clamp(1.5rem,3vw,3rem)] md:py-6">
      <div className="flex w-full flex-col gap-[1.1rem] md:grid md:grid-cols-2 md:items-start md:gap-6">
        <div className="flex items-center justify-between gap-3 px-1 md:col-span-2">
          <div className="flex min-w-0 items-center gap-3">
            <div className="zen-hex-badge">
              <img src="/assets/zen-icon.svg" alt="Zen" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-heading text-[1.3rem] font-bold">{langDict.tabProgress || 'Progreso'}</h3>
              <p className="mt-[0.15rem] truncate text-[0.82rem] text-muted-foreground">
                {langDict.combinedStreak || 'Racha Activa'}: {combinedStreak}{' '}
                {combinedStreak === 1 ? langDict.dayUnit || 'día' : langDict.daysUnit || 'días'}
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className="h-7 shrink-0 gap-1.5 rounded-[0.55rem] corner-squircle border-primary/50 bg-primary/10 px-3 text-primary hover:bg-primary/10"
          >
            <Hexagon size={12} />
            {unlockedBadges}/{storeData.badges.length} {langDict.badgesTitle || 'Insignias Hexagonales'}
          </Badge>
        </div>

        <Card className={`${glassCardClass} md:col-span-2`}>
          <CardContent>
            <p className="mb-3 flex items-center gap-1.5 text-[0.72rem] font-bold tracking-[0.14em] text-primary uppercase">
              <Mountain size={13} />
              <span>{langDict.yourProgressLabel || 'Tu progreso'}</span>
            </p>
            <div className="flex items-center gap-4">
              <span className="font-heading text-[2.9rem] leading-none font-extrabold tabular-nums">
                {unlockedBadges}/{storeData.badges.length}
              </span>
              <div className="min-w-0 border-l border-foreground/10 pl-4">
                <div className="truncate text-[1.02rem] font-semibold">
                  {langDict.badgesTitle || 'Insignias Hexagonales'}
                </div>
                <div className="mt-[0.15rem] truncate text-[0.82rem] text-muted-foreground">
                  {langDict.combinedStreak || 'Racha Activa'}: {combinedStreak}{' '}
                  {combinedStreak === 1 ? langDict.dayUnit || 'día' : langDict.daysUnit || 'días'}
                </div>
              </div>
            </div>
            <Progress value={badgesPct} className="mt-4 h-2 bg-foreground/10" />
            <p className="mt-2 text-right text-[0.78rem] text-muted-foreground">
              {badgesPct}% {langDict.progressCompletedLabel || 'completado'}
            </p>
          </CardContent>
        </Card>

        <Card className={glassCardClass}>
          <CardContent>
            <h4 className="mb-[0.85rem] flex items-center gap-2 text-[0.95rem] font-semibold">
              <span className="flex min-w-0 items-center gap-1.5">
                <Calendar size={18} className="shrink-0 text-primary" />
                <span className="truncate">
                  {langDict.heatmapTitle || 'Calendario de Vitalidad (Últimas 4 semanas)'}
                </span>
              </span>
            </h4>

            <div className="mb-3 flex items-center justify-between px-0.5">
              <span className="text-[0.82rem] font-bold capitalize">{monthRangeLabel}</span>
              <span className="text-[0.74rem] font-semibold text-primary">
                {monthlyAdherence.activeCount}/{monthlyAdherence.totalCount} {langDict.daysUnit || 'días'} (
                {monthlyAdherence.pct}%)
              </span>
            </div>

            <div className="mb-[0.35rem] grid grid-cols-7 gap-[0.35rem]">
              {weekDayHeaders.map((h) => (
                <div
                  key={h}
                  className="py-[0.1rem] text-center text-[0.72rem] font-bold text-muted-foreground opacity-75"
                >
                  {h}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-[0.35rem]">
              {heatmapDays.map((d) => {
                // Cell code from the approved preview (screen 14), via
                // the --zen-heat-* tokens: breath verdigrís, cold
                // glacier blue, both solid deep green — squircle
                // cells, never circles (Neon audit A2).
                const heatTone = d.level === 2 ? 'both' : d.hasBreath ? 'breath' : d.hasCold ? 'cold' : 'none';

                return (
                  <div
                    key={d.date.toISOString()}
                    title={`${d.date.toLocaleDateString(activeLocale)}: ${d.level === 2 ? langDict.heatmapBothLabel || 'Respiración + Frío' : d.hasBreath ? (langDict.heatmapBreathLabel || 'Respiración') : d.hasCold ? langDict.heatmapColdLabel || 'Frío' : langDict.heatmapNoneLabel || 'Sin sesión'}`}
                    style={{
                      backgroundColor: `var(--zen-heat-${heatTone}-bg)`,
                      color: `var(--zen-heat-${heatTone}-fg)`,
                      borderColor: `var(--zen-heat-${heatTone}-border)`,
                    }}
                    className={`flex aspect-square items-center justify-center rounded-[0.55rem] corner-squircle border text-[0.72rem] font-semibold ${
                      d.isFuture ? 'opacity-50' : ''
                    } ${
                      d.isToday ? 'font-extrabold shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--primary)]' : ''
                    }`}
                  >
                    {d.dayOfMonth}
                  </div>
                );
              })}
            </div>

            <div className="mt-[0.85rem] flex justify-center gap-[1.2rem] text-[0.72rem] text-muted-foreground">
              <span className="flex items-center gap-[0.3rem]">
                <span
                  className="size-2.5 rounded-[0.2rem] corner-squircle border"
                  style={{
                    backgroundColor: 'var(--zen-heat-breath-bg)',
                    borderColor: 'var(--zen-heat-breath-border)',
                  }}
                />
                {langDict.heatmapBreathLabel || 'Respiración'}
              </span>
              <span className="flex items-center gap-[0.3rem]">
                <span
                  className="size-2.5 rounded-[0.2rem] corner-squircle border"
                  style={{
                    backgroundColor: 'var(--zen-heat-cold-bg)',
                    borderColor: 'var(--zen-heat-cold-border)',
                  }}
                />
                {langDict.heatmapColdLabel || 'Frío'}
              </span>
              <span className="flex items-center gap-[0.3rem]">
                <span
                  className="size-2.5 rounded-[0.2rem] corner-squircle border"
                  style={{
                    backgroundColor: 'var(--zen-heat-both-bg)',
                    borderColor: 'var(--zen-heat-both-border)',
                  }}
                />
                {langDict.heatmapLegendBothLabel || 'Ambos (100%)'}
              </span>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-3">
          {metrics.map(({ icon: Icon, tone, valueTone, value, label }) => (
            <div
              key={label}
              className="flex min-w-0 items-center gap-3 rounded-3xl corner-squircle border border-foreground/10 glass-elevated px-4 py-3.5"
            >
              <div
                className={`flex size-[2.5rem] shrink-0 items-center justify-center rounded-[0.8rem] corner-squircle ${tone}`}
              >
                <Icon size={18} />
              </div>
              <div className="min-w-0 flex-1 overflow-hidden">
                <h5 className={`truncate font-heading text-[1.3rem] leading-[1.1] font-bold tabular-nums ${valueTone}`}>
                  {value}
                </h5>
                <p className="mt-[0.2rem] line-clamp-2 text-[0.73rem] leading-[1.25] text-muted-foreground">{label}</p>
              </div>
            </div>
          ))}
        </div>

        <Card className={glassCardClass}>
          <CardContent>
            <h4 className="mb-1 flex items-center gap-1.5 text-[1rem] font-semibold">
              <History size={19} className="text-primary" />
              <span>{langDict.recentBreathingHistory || 'Historial de Respiración'}</span>
            </h4>
            <p className="mb-[0.85rem] text-[0.78rem] text-muted-foreground">
              {langDict.recentBreathingHistoryDesc || 'Desglose de apnea ronda por ronda estilo Wim Hof'}
            </p>

            {storeData.breathingHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-foreground/10 bg-foreground/[0.02] px-4 py-8 text-center">
                <div className="flex size-[2.8rem] items-center justify-center rounded-full bg-secondary-container/60 text-secondary opacity-80">
                  <Wind size={22} />
                </div>
                <p className="text-[0.85rem] text-muted-foreground opacity-80">
                  {langDict.noBreathingHistoryYet || 'No hay sesiones registradas aún.'}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-[0.65rem]">
                {recentBreathingSessions.map((session, sIdx) => {
                  const isExpanded = expandedSessionIds[session.id] ?? sIdx === 0;
                  const sessionDate = new Date(session.date);
                  const dateStr = sessionDate.toLocaleDateString(activeLocale, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  const roundCount = session.rounds || (session.retentionTimes ? session.retentionTimes.length : 1);
                  const maxHold =
                    session.retentionTimes && session.retentionTimes.length > 0
                      ? session.retentionTimes.reduce((m, t) => Math.max(m, t), 0)
                      : session.totalRetentionTime || 0;

                  return (
                    <div
                      key={session.id || sIdx}
                      className="flex flex-col rounded-2xl border border-foreground/10 bg-foreground/[0.03] px-[0.85rem] py-[0.7rem]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSessionExpand(session.id || String(sIdx))}
                        className="flex w-full cursor-pointer items-center justify-between text-left"
                      >
                        <span className="flex flex-col gap-[0.15rem]">
                          <span className="text-[0.82rem] font-semibold">{dateStr}</span>
                          <span className="text-[0.72rem] text-muted-foreground">
                            {roundCount}{' '}
                            {roundCount === 1 ? langDict.roundUnit || 'ronda' : langDict.roundsUnit || 'rondas'} •{' '}
                            {langDict.maxLabel || 'Max'}:{' '}
                            <strong className="text-tertiary">{formatTimeSeconds(maxHold)}</strong>
                          </span>
                        </span>

                        <span className="flex items-center gap-2">
                          <span className="text-[0.75rem] font-bold text-primary">
                            {formatTimeSeconds(session.totalRetentionTime || 0)}
                          </span>
                          {isExpanded ? (
                            <ChevronUp size={16} className="text-muted-foreground" />
                          ) : (
                            <ChevronDown size={16} className="text-muted-foreground" />
                          )}
                        </span>
                      </button>

                      {session.sensations && session.sensations.length > 0 && (
                        <div className="mt-[0.4rem] flex flex-wrap gap-[0.3rem]">
                          {session.sensations.map((s) => (
                            <span
                              key={s}
                              className="rounded-lg border border-secondary/25 bg-secondary/10 px-1.5 py-px text-[0.68rem] font-semibold text-secondary"
                            >
                              {langDict[`sensation_${s}`] || s}
                            </span>
                          ))}
                        </div>
                      )}

                      {isExpanded && session.retentionTimes && session.retentionTimes.length > 0 && (
                        <div className="mt-2 border-t border-foreground/10 pt-1">
                          <RoundRetentionBarChart
                            retentionTimes={session.retentionTimes}
                            bestRetentionSec={maxRetentionSec}
                            compact={false}
                            langDict={langDict}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className={glassCardClass}>
          <CardContent>
            <h4 className="mb-4 flex items-center justify-between gap-2 text-[1rem] font-semibold">
              <span className="flex min-w-0 items-center gap-1.5">
                <Award size={20} className="shrink-0 text-primary" />
                <span className="truncate">{langDict.badgesTitle || 'Insignias Hexagonales'}</span>
              </span>
              <span className="shrink-0 text-[0.8rem] font-semibold text-muted-foreground tabular-nums">
                {unlockedBadges}/{storeData.badges.length}
              </span>
            </h4>

            <div className="grid auto-rows-fr grid-cols-5 gap-2">
              {storeData.badges.map((b) => {
                const title = (langDict[b.titleKey] as string) || b.titleKey;
                const desc = (langDict[b.descKey] as string) || b.descKey;
                const prog = getBadgeProgress(b.id);

                return (
                  <div
                    key={b.id}
                    title={desc}
                    className={`flex flex-col items-center gap-[0.3rem] rounded-2xl border px-1.5 py-3 text-center ${
                      b.unlocked
                        ? 'border-primary/40 bg-primary/[0.07]'
                        : 'border-foreground/10 bg-foreground/[0.03] opacity-85'
                    }`}
                  >
                    <div
                      className={`relative flex size-10 items-center justify-center text-[1.15rem] ${
                        b.unlocked
                          ? '[filter:drop-shadow(0_0_6px_color-mix(in_srgb,var(--primary)_55%,transparent))]'
                          : 'grayscale-[0.85]'
                      }`}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 200 200"
                        className="pointer-events-none absolute inset-0 size-full"
                      >
                        <defs>
                          <linearGradient id={`metallicBevel-${b.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="rgba(255, 255, 255, 0.8)" />
                            <stop offset="30%" stopColor="rgba(190, 205, 215, 0.45)" />
                            <stop offset="70%" stopColor="rgba(80, 95, 110, 0.6)" />
                            <stop offset="100%" stopColor="rgba(255, 255, 255, 0.4)" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M 87.88 21.00 Q 100.00 14.00 112.12 21.00 L 162.35 50.00 Q 174.48 57.00 174.48 71.00 L 174.48 129.00 Q 174.48 143.00 162.35 150.00 L 112.12 179.00 Q 100.00 186.00 87.88 179.00 L 37.65 150.00 Q 25.52 143.00 25.52 129.00 L 25.52 71.00 Q 25.52 57.00 37.65 50.00 Z"
                          fill={
                            b.unlocked
                              ? 'color-mix(in srgb, var(--primary) 22%, transparent)'
                              : 'rgba(255, 255, 255, 0.05)'
                          }
                          stroke={b.unlocked ? 'var(--primary)' : `url(#metallicBevel-${b.id})`}
                          strokeWidth="6"
                        />
                      </svg>
                      <span>{b.icon}</span>
                      {!b.unlocked && (
                        <div className="absolute -right-0.5 -bottom-0.5 flex size-[18px] items-center justify-center rounded-full border border-foreground/30 bg-surface-container-highest text-foreground/85 shadow-[0_2px_5px_rgba(0,0,0,0.5)]">
                          <Lock size={10} />
                        </div>
                      )}
                    </div>

                    <div
                      className={`text-[0.66rem] leading-[1.15] font-bold ${b.unlocked ? 'text-foreground' : 'text-muted-foreground'}`}
                    >
                      {title}
                    </div>

                    <div className="mt-auto w-full pt-[0.3rem]">
                      <div className="mb-[0.3rem] text-center text-[0.6rem] leading-[1.25] font-semibold">
                        <span className={b.unlocked ? 'text-primary' : 'text-muted-foreground'}>
                          {b.unlocked
                            ? langDict.badgeUnlockedLabel || 'Desbloqueado'
                            : langDict.badgeProgressLabel || 'Progreso'}
                        </span>{' '}
                        <span className="text-muted-foreground tabular-nums">{prog.label}</span>
                      </div>
                      <Progress
                        value={b.unlocked ? 100 : prog.pct}
                        className="h-1 bg-foreground/10 [&_[data-slot=progress-indicator]]:bg-primary [&_[data-slot=progress-indicator]]:transition-all"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className={`${glassCardClass} md:col-span-2`}>
          <CardContent>
            <h4 className="mb-2 flex items-center gap-1.5 text-[0.95rem] font-semibold">
              <ShieldCheck size={18} className="text-primary" />
              <span>{langDict.backupTitle || 'Privacidad y Copias de Seguridad'}</span>
            </h4>
            <p className="mb-[0.8rem] text-[0.8rem] text-muted-foreground">
              {langDict.backupPrivacyDesc ||
                'Tus datos se guardan 100% de forma local y privada en tu dispositivo. Puedes exportar, copiar o restaurar tu historial cuando quieras.'}
            </p>

            {importStatus && (
              <div className="mb-[0.8rem] rounded-lg border border-primary/40 bg-primary/10 px-3 py-2.5 text-center text-[0.8rem]">
                {importStatus}
              </div>
            )}

            <div className="mb-[0.9rem] flex items-center gap-2.5 text-[0.78rem]">
              <span className="text-muted-foreground">{langDict.importModeLabel || 'Modo de importación:'}</span>
              <ToggleGroup
                type="single"
                spacing={2}
                value={importMode}
                onValueChange={(v) => {
                  if (v) setImportMode(v as 'merge' | 'overwrite');
                }}
                aria-label={langDict.importModeLabel || 'Modo de importación:'}
                className="flex items-center gap-2.5"
              >
                <ToggleGroupItem
                  value="merge"
                  className="h-auto cursor-pointer rounded-[0.55rem] corner-squircle border px-2.5 py-1 text-xs font-normal transition-colors data-[state=off]:border-border data-[state=off]:bg-foreground/5 data-[state=off]:text-muted-foreground data-[state=on]:border-transparent data-[state=on]:bg-[var(--zen-verdigris-deep)] data-[state=on]:font-semibold data-[state=on]:text-[var(--zen-verdigris-on)] data-[state=on]:hover:bg-[var(--zen-verdigris-hover)] aria-pressed:bg-[var(--zen-verdigris-deep)] aria-pressed:text-[var(--zen-verdigris-on)]"
                >
                  {langDict.mergeOptionLabel || 'Combinar datos'}
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="overwrite"
                  className="h-auto cursor-pointer rounded-[0.55rem] corner-squircle border px-2.5 py-1 text-xs font-normal transition-colors data-[state=off]:border-border data-[state=off]:bg-foreground/5 data-[state=off]:text-muted-foreground data-[state=on]:border-transparent data-[state=on]:bg-[var(--zen-verdigris-deep)] data-[state=on]:font-semibold data-[state=on]:text-[var(--zen-verdigris-on)] data-[state=on]:hover:bg-[var(--zen-verdigris-hover)] aria-pressed:bg-[var(--zen-verdigris-deep)] aria-pressed:text-[var(--zen-verdigris-on)]"
                >
                  {langDict.overwriteOptionLabel || 'Sobrescribir todo'}
                </ToggleGroupItem>
              </ToggleGroup>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button type="button" variant="outline" onClick={triggerBackupDownload} size="tile">
                <Download data-icon="inline-start" />
                <span>{langDict.exportBackupBtn || 'Descargar (JSON)'}</span>
              </Button>

              <Button type="button" variant="outline" onClick={handleCopyJson} size="tile">
                {copied ? (
                  <Check data-icon="inline-start" className="text-primary" />
                ) : (
                  <Copy data-icon="inline-start" />
                )}
                <span>{copied ? langDict.copiedLabel || 'Copiado' : langDict.copyBackupBtn || 'Copiar JSON'}</span>
              </Button>

              <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} size="tile">
                <Upload data-icon="inline-start" />
                <span>{langDict.importBackupBtn || 'Restaurar'}</span>
              </Button>

              <Button type="button" variant="outline" onClick={() => setShowPasteModal((prev) => !prev)} size="tile">
                <FileCheck data-icon="inline-start" />
                <span>{langDict.pasteBackupBtn || 'Pegar JSON'}</span>
              </Button>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".json,application/json"
                hidden
              />
            </div>

            {showPasteModal && (
              <div className="mt-[0.9rem]">
                <Separator className="bg-foreground/10" />
                <div className="pt-[0.9rem]">
                  <textarea
                    value={pastedJson}
                    onChange={(e) => setPastedJson(e.target.value)}
                    aria-label={langDict.pasteBackupBtn || 'Pegar JSON'}
                    placeholder={
                      langDict.pasteBackupPlaceholder || 'Pega aquí el contenido JSON de tu copia de seguridad...'
                    }
                    rows={4}
                    className="w-full resize-y rounded-lg border border-border bg-background/60 px-2 py-2 font-mono text-[0.78rem] text-foreground placeholder:text-muted-foreground"
                  />
                  <div className="mt-2 flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowPasteModal(false);
                        setPastedJson('');
                      }}
                      size="compact"
                    >
                      {langDict.cancelActionLabel || 'Cancelar'}
                    </Button>
                    <Button
                      type="button"
                      onClick={handleDirectPasteImport}
                      disabled={!pastedJson.trim()}
                      size="compact-wide"
                    >
                      {langDict.importActionBtn || 'Importar'} (
                      {importMode === 'merge'
                        ? langDict.mergeShortLabel || 'Combinar'
                        : langDict.overwriteShortLabel || 'Sobrescribir'}
                      )
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProgressScreen;
