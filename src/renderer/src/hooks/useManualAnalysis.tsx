import { store } from '@renderer/store/store';
import { useNavigate } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { toInputLines } from './useLyricsAnalysis';

type Phase =
  | 'idle'
  | 'queued'
  | 'running'
  | 'partial'
  | 'ready'
  | 'setup'
  | 'limited'
  | 'auth'
  | 'error';
const byId = (lines: LyricsAnalysisLine[] = []) =>
  Object.fromEntries(
    lines.filter((line) => line.tokens.length > 0).map((line) => [line.lineId, line])
  );

// Mounted per track. Only the two click handlers below can submit work. The main
// process owns its lifetime, so leaving the player just detaches the listeners.
export default function useManualAnalysis(lyrics?: SongLyrics | null) {
  const song = useStore(store, (state) => state.currentSongData);
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const input = useMemo(() => toInputLines(lyrics), [lyrics]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [lines, setLines] = useState<Record<string, LyricsAnalysisLine>>({});
  const pending = useRef(false);
  const opened = useRef(false);
  const available = Boolean(song.path && song.title && input.length);
  useEffect(() => {
    if (!available) return;
    const api = window.api.lyricsAnalysis;
    const onLine = (_: unknown, event: LyricsAnalysisLineEvent) => {
      if (!pending.current || event.songPath !== song.path || !event.line.tokens.length) return;
      setPhase('running');
      setLines((previous) => ({ ...previous, [event.line.lineId]: event.line }));
    };
    const onSnapshot = (_: unknown, next: LyricsAnalysisSnapshot) => {
      if (!pending.current || next.songPath !== song.path || next.status !== 'analyzing') return;
      setPhase('running');
      setLines((previous) => ({ ...byId(next.lines), ...previous }));
    };
    api.onLine(onLine);
    api.onSnapshot(onSnapshot);
    return () => {
      api.removeLineListener(onLine);
      api.removeSnapshotListener(onSnapshot);
    };
  }, [available, song.path]);

  async function submit(resume: boolean) {
    if (!available || pending.current || (opened.current && !resume)) return;
    opened.current = true;
    pending.current = true;
    setPhase('queued');
    try {
      const api = window.api.lyricsAnalysis;
      // Rejoin an in-flight job after closing the player, even between batches.
      void api
        .getSession()
        .then((snapshot) => {
          if (
            pending.current &&
            snapshot?.songPath === song.path &&
            snapshot.status === 'analyzing'
          ) {
            setPhase('running');
            setLines((previous) => ({ ...byId(snapshot.lines), ...previous }));
          }
        })
        .catch(() => undefined);
      const result = await api.manual(
        {
          songPath: song.path,
          songTitle: song.title,
          songArtists: song.artists?.map((a) => a.name) ?? [],
          lines: input,
          uiLanguage: i18n.language
        },
        resume
      );
      if (!result) {
        setPhase('error');
        return;
      }
      const saved = byId(result.lines);
      if (result.lines) setLines(saved);
      if (Object.keys(saved).length === input.length) setPhase('ready');
      else if (result.status === 'notConfigured') setPhase('setup');
      else if (result.error?.statusCode === 429) setPhase('limited');
      else if (result.error?.code === 'authFailed') setPhase('auth');
      else setPhase(Object.keys(saved).length ? 'partial' : 'error');
    } catch {
      setPhase('error');
    } finally {
      pending.current = false;
    }
  }
  const count = Object.keys(lines).length;
  return {
    available,
    lines,
    label:
      phase === 'idle'
        ? ''
        : t(`lyricsAnalysis.manual.${phase}`, { done: count, total: input.length }),
    canResume: ['partial', 'error', 'limited'].includes(phase),
    needsSetup: phase === 'setup' || phase === 'auth',
    configure: () =>
      navigate({
        to: '/main-player/settings',
        hash: 'lyrics-analysis-settings-container',
        hashScrollIntoView: false
      }),
    open: () => submit(false),
    resume: () => submit(true)
  };
}
