// components/shell/ResponsiveArchiveShell.tsx
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Calendar,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  Lock,
  Menu,
  MessageSquare,
  Music,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import {
  AdminSiteSettings,
  CommentNode,
  FlacRecording,
  InstagramAuctionItem,
  PublicArchiveSection,
  PuckPageRecord,
  SceneChatMessage,
  ShowCalendarEvent,
} from '@/types/archive';
import { PublicArchivePayload } from '@/lib/storage/repository';
import PuckStaticRenderer from '@/components/puck/PuckStaticRenderer';
import { runViewTransition } from '@/lib/motion/lagless-ticker';
import TactilePortholeTimeline from '@/components/timeline/TactilePortholeTimeline';
import MonthFlyerCalendar from '@/components/calendar/MonthFlyerCalendar';
import SamplyFlacDeck from '@/components/audio/SamplyFlacDeck';
import DockedLosslessMiniPlayer from '@/components/audio/DockedLosslessMiniPlayer';
import { useLosslessAudioEngine } from '@/components/audio/useLosslessAudioEngine';
import {
  adminFetch,
  createBoundaryNavHandler,
  useAdminMemoryToken,
} from '@/lib/dal/adminClientSession';
import LiquidGlassStage from '@/components/fx/LiquidGlassStage';
import { sanitizeSafeHref } from '@/lib/security/sanitize';
import { useContrastPreference } from '@/lib/theme/useContrastPreference';
import { BrandHeaderButton } from '@/components/brand/BrandHeaderButton';
import { useBrandContext } from '@/components/brand/BrandContextProvider';
import { BamHeroMark } from '@/components/brand/BamHeroMark';

export interface InitialArchiveDeepLink {
  itemId?: string;
  timeSec?: number;
  monthKey?: string;
}

interface ResponsiveArchiveShellProps {
  initialPayload: PublicArchivePayload;
  isAdminAuthenticated?: boolean;
  initialSection?: PublicArchiveSection;
  initialDeepLink?: InitialArchiveDeepLink;
}

function formatMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function buildArchiveQueryPath(params: {
  tab: PublicArchiveSection;
  item?: string | null;
  t?: number | null;
  month?: string | null;
}): string {
  const qs = new URLSearchParams();
  qs.set('tab', params.tab);
  if (params.month) {
    qs.set('month', params.month);
  }
  if (params.item) {
    qs.set('item', params.item);
  }
  if (typeof params.t === 'number' && Number.isFinite(params.t) && params.t > 0) {
    qs.set('t', String(Math.floor(params.t)));
  }
  return `/?${qs.toString()}`;
}

const SCENE_QA_ANSWERS: Record<string, string> = {
  band: 'Check Artists (#active), drop a note in Live Chat, or pull up to a Calendar show.',
  book: 'Message organizers in Message Us with recording links for DIY bills, or reach out to Radio Room / Swanson’s Warehouse.',
  flac: 'Use "Send Recording" on Audio to share 24-bit WAV/FLAC board or room tapes.',
  poe: 'Skater-built and community-kept: pack out trash, respect curing barriers, and bring quick-set on patch days.',
  auction:
    'Artists post work on Instagram with 0% fees. Bid in IG comments; when the artist comments "SOLD", our webhook marks it SOLD.',
  news: 'Drop your email and scene interests in Message Us for show, pour, or auction updates.',
};

function answerSceneQuestion(q: string): string {
  const s = q.toLowerCase();
  if (s.includes('start') || s.includes('band') || s.includes('jam'))
    return SCENE_QA_ANSWERS.band;
  if (s.includes('book') || s.includes('show') || s.includes('play'))
    return SCENE_QA_ANSWERS.book;
  if (s.includes('flac') || s.includes('audio') || s.includes('record'))
    return SCENE_QA_ANSWERS.flac;
  if (s.includes('poe') || s.includes('skate') || s.includes('concrete'))
    return SCENE_QA_ANSWERS.poe;
  if (s.includes('auction') || s.includes('glass') || s.includes('ig'))
    return SCENE_QA_ANSWERS.auction;
  return SCENE_QA_ANSWERS.news;
}

function matchFlatQuery(parts: string[], q: string): boolean {
  const clean = (q || '').trim().toLowerCase().replace(/^#+/, '');
  if (!clean) return true;
  const hay = parts.join(' ').toLowerCase();
  return clean
    .split(/\s+/)
    .every((tok) => hay.includes(tok.replace(/^#+/, '')));
}

export default function ResponsiveArchiveShell({
  initialPayload,
  isAdminAuthenticated = false,
  initialSection = 'videos',
  initialDeepLink,
}: ResponsiveArchiveShellProps) {
  const [activeTab, setActiveTab] =
    useState<PublicArchiveSection>(initialSection);
  const [adminAuth, setAdminAuth] = useState<boolean>(isAdminAuthenticated);
  const memoryToken = useAdminMemoryToken();
  const isCuratorUnlocked = adminAuth || Boolean(memoryToken);
  const [siteSettings, setSiteSettings] = useState<AdminSiteSettings>(
    initialPayload.siteSettings
  );
  const [contrast, toggleContrast] = useContrastPreference(
    siteSettings.defaultContrast
  );
  const { activeBrand, setBrandFromRoute } = useBrandContext();
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [tabletRailCollapsed, setTabletRailCollapsed] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [copiedLinkKey, setCopiedLinkKey] = useState<string | null>(null);
  const [expandedMemorialIds, setExpandedMemorialIds] = useState<
    Record<string, boolean>
  >({});
  const [expandedAuctionIds, setExpandedAuctionIds] = useState<
    Record<string, boolean>
  >({});

  // Public feature visibility flags controlled from Admin Theme & Config
  const calendarEnabled = Boolean(siteSettings.calendarEnabled);
  const auctionsEnabled = Boolean(siteSettings.auctionsEnabled);

  // Public archive datasets
  const [videos] = useState(initialPayload.videos);
  const [audioTracks] = useState<FlacRecording[]>(initialPayload.audio);
  const [photos] = useState(initialPayload.photos);
  const [artists] = useState(initialPayload.artists);
  const [calendarEvents] = useState<ShowCalendarEvent[]>(
    initialPayload.calendar
  );
  const [timelineEras] = useState(initialPayload.timeline);
  const [rememberedPlaces] = useState(initialPayload.remembered);
  const [auctions, setAuctions] = useState<InstagramAuctionItem[]>(
    initialPayload.auctions
  );
  const [puckPages] = useState<PuckPageRecord[]>(
    initialPayload.puckPages || []
  );
  const [commentsByItem, setCommentsByItem] = useState<
    Record<string, CommentNode[]>
  >(initialPayload.commentsByItem);

  // Hoisted lossless FLAC playback engine (cues deep-linked track & timestamp ready-to-play)
  const [audioEngine, primaryAudioRef] = useLosslessAudioEngine(
    audioTracks,
    initialSection === 'audio' ? initialDeepLink : undefined,
    activeTab === 'audio'
  );

  // Per-tab flat search queries
  const [searchQueries, setSearchQueries] = useState<Record<string, string>>({
    videos: '',
    audio: '',
    photos: '',
    artists: '',
    remembered: '',
    auction: '',
  });

  // Video stage state (hydrated from ?tab=videos&item=&t= when deep-linked)
  const initialTargetVid =
    (initialSection === 'videos' && initialDeepLink?.itemId
      ? initialPayload.videos.find((v) => v.id === initialDeepLink.itemId)
      : undefined) || initialPayload.videos[0];

  const initialVidCue = (() => {
    if (!initialTargetVid) {
      return { sec: 0, text: '00:00 — Full Tape' };
    }
    if (
      initialSection === 'videos' &&
      typeof initialDeepLink?.timeSec === 'number' &&
      initialDeepLink.timeSec >= 0
    ) {
      const targetSec = Math.floor(initialDeepLink.timeSec);
      const exactTs = initialTargetVid.timestamps.find(
        (ts) => ts.sec === targetSec
      );
      if (exactTs) {
        return { sec: targetSec, text: `${exactTs.time} — ${exactTs.label}` };
      }
      const preceding = [...initialTargetVid.timestamps]
        .reverse()
        .find((ts) => ts.sec <= targetSec);
      return {
        sec: targetSec,
        text: `${formatMmSs(targetSec)} — ${
          preceding?.label || 'Cued Offset'
        }`,
      };
    }
    const firstTs = initialTargetVid.timestamps[0];
    return firstTs
      ? { sec: firstTs.sec, text: `${firstTs.time} — ${firstTs.label}` }
      : { sec: 0, text: '00:00 — Full Tape' };
  })();

  const [selectedVidId, setSelectedVidId] = useState(
    initialTargetVid?.id || 'VID-01'
  );
  const [vidSeekText, setVidSeekText] = useState(initialVidCue.text);
  const [vidSeekSeconds, setVidSeekSeconds] = useState(initialVidCue.sec);
  const [vidLiveEmbedMode, setVidLiveEmbedMode] = useState(false);
  const [videoNotesOpen, setVideoNotesOpen] = useState(false);

  // Calendar selection state (for live URL bar sync)
  const initialCalState = (() => {
    const sortedMonths = Array.from(
      new Set(initialPayload.calendar.map((e) => e.monthKey))
    ).sort();
    const matchedEv =
      initialSection === 'calendar' && initialDeepLink?.itemId
        ? initialPayload.calendar.find((e) => e.id === initialDeepLink.itemId)
        : undefined;
    const mKey =
      matchedEv?.monthKey ||
      (initialSection === 'calendar' ? initialDeepLink?.monthKey : undefined) ||
      sortedMonths[0] ||
      '2026-11';
    const firstInMonth = initialPayload.calendar
      .filter((e) => e.monthKey === mKey)
      .sort((a, b) => a.dayOfMonth - b.dayOfMonth || a.id.localeCompare(b.id))[0];
    return {
      monthKey: mKey,
      eventId: matchedEv?.id || firstInMonth?.id || null,
    };
  })();

  const [calActiveMonth, setCalActiveMonth] = useState<string>(
    initialCalState.monthKey
  );
  const [calActiveEventId, setCalActiveEventId] = useState<string | null>(
    initialCalState.eventId
  );

  // Spotlight state for deep-linked Photo, Memorial, Artist, or Auction entries
  const [spotlightItemId, setSpotlightItemId] = useState<string | null>(() => {
    if (
      initialDeepLink?.itemId &&
      (initialSection === 'photos' ||
        initialSection === 'remembered' ||
        initialSection === 'auction' ||
        initialSection === 'artists')
    ) {
      return initialDeepLink.itemId;
    }
    return null;
  });

  // Remembered sort state
  const [rememberSort, setRememberSort] = useState<'desc' | 'asc'>('desc');

  // Comments reply open state
  const [openReplyBoxes, setOpenReplyBoxes] = useState<Record<string, boolean>>(
    {}
  );

  // Collapsible Scene Room Dock state
  const [dockOpen, setDockOpen] = useState(false);
  const [dockTab, setDockTab] = useState<'chat' | 'qa' | 'msg'>('chat');
  const [chatNick, setChatNick] = useState('skater');
  const [chatMsgInput, setChatMsgInput] = useState('');
  const [chatLog, setChatLog] = useState<SceneChatMessage[]>(
    initialPayload.sceneChat || []
  );
  const [qaInput, setQaInput] = useState('');
  const [qaLog, setQaLog] = useState([
    {
      role: 'bot',
      text: 'Pick a topic below or ask about Upstate DIY:',
    },
  ]);
  const [msgName, setMsgName] = useState('');
  const [msgEmail, setMsgEmail] = useState('');
  const [msgInterests, setMsgInterests] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2400);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    if (!copiedLinkKey) return;
    const t = setTimeout(() => setCopiedLinkKey(null), 1600);
    return () => clearTimeout(t);
  }, [copiedLinkKey]);

  // Sync modular brand context (GVL plain text vs BAM animated skull mark) with active tab & focused calendar show tags
  const focusedCalendarShow =
    activeTab === 'calendar' && calActiveEventId
      ? calendarEvents.find((ev) => ev.id === calActiveEventId)
      : undefined;
  const focusedCalendarTagsKey = focusedCalendarShow?.tags?.join('|') || '';

  useEffect(() => {
    const tags = focusedCalendarTagsKey
      ? focusedCalendarTagsKey.split('|')
      : undefined;
    setBrandFromRoute({
      tab: activeTab,
      tags,
    });
  }, [activeTab, focusedCalendarTagsKey, setBrandFromRoute]);

  // Scroll deep-linked Photo, Memorial, Artist, or Auction card smoothly into view on initial load
  const initialSpotlightScrolledRef = React.useRef(false);
  useEffect(() => {
    if (initialSpotlightScrolledRef.current || !spotlightItemId) return;
    initialSpotlightScrolledRef.current = true;
    const raf = window.requestAnimationFrame(() => {
      const el = document.getElementById(`archive-item-${spotlightItemId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [spotlightItemId]);

  // Silent live address-bar synchronization (250ms debounced + __NA bypass so Next.js AppRouter never fires RSC transitions)
  const currentAudioTrackId = audioEngine.currentTrack?.id || '';
  const pausedAudioCueSec = !audioEngine.isPlaying
    ? Math.floor(audioEngine.currentPlayheadSec)
    : 0;
  const syncSignature = `${activeTab}|${selectedVidId}|${vidSeekSeconds}|${currentAudioTrackId}|${pausedAudioCueSec}|${calActiveMonth}|${calActiveEventId || ''}|${spotlightItemId || ''}`;
  const initialSyncSignatureRef = React.useRef(syncSignature);
  const userChangedSelectionRef = React.useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (syncSignature !== initialSyncSignatureRef.current) {
      userChangedSelectionRef.current = true;
    }
    // Keep clean "/" untouched on initial arrival until the visitor actually switches tabs/items
    if (!userChangedSelectionRef.current && window.location.search === '') {
      return;
    }

    let nextPath = buildArchiveQueryPath({ tab: activeTab });
    if (activeTab === 'videos') {
      nextPath = buildArchiveQueryPath({
        tab: 'videos',
        item: selectedVidId || null,
        t: vidSeekSeconds > 0 ? vidSeekSeconds : null,
      });
    } else if (activeTab === 'audio') {
      nextPath = buildArchiveQueryPath({
        tab: 'audio',
        item: currentAudioTrackId || null,
        t: pausedAudioCueSec > 0 ? pausedAudioCueSec : null,
      });
    } else if (activeTab === 'calendar') {
      nextPath = buildArchiveQueryPath({
        tab: 'calendar',
        month: calActiveMonth || null,
        item: calActiveEventId || null,
      });
    } else if (
      (activeTab === 'photos' ||
        activeTab === 'remembered' ||
        activeTab === 'auction' ||
        activeTab === 'artists') &&
      spotlightItemId
    ) {
      nextPath = buildArchiveQueryPath({
        tab: activeTab,
        item: spotlightItemId,
      });
    }

    const timerId = window.setTimeout(() => {
      const currentFull = `${window.location.pathname}${window.location.search}`;
      if (currentFull !== nextPath) {
        const baseState =
          window.history.state && typeof window.history.state === 'object'
            ? (window.history.state as Record<string, unknown>)
            : {};
        window.history.replaceState({ ...baseState, __NA: true }, '', nextPath);
      }
    }, 250);

    return () => window.clearTimeout(timerId);
  }, [
    syncSignature,
    activeTab,
    selectedVidId,
    vidSeekSeconds,
    currentAudioTrackId,
    pausedAudioCueSec,
    calActiveMonth,
    calActiveEventId,
    spotlightItemId,
  ]);

  const copyShareLink = async (params: {
    tab: PublicArchiveSection;
    item?: string;
    t?: number;
    month?: string;
    key: string;
  }) => {
    if (typeof window === 'undefined') return;
    userChangedSelectionRef.current = true;
    const relativePath = buildArchiveQueryPath({
      tab: params.tab,
      item: params.item || null,
      t: params.t && params.t > 0 ? params.t : null,
      month: params.month || null,
    });
    const fullUrl = `${window.location.origin}${relativePath}`;

    let copiedOk = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
        copiedOk = true;
      }
    } catch {
      copiedOk = false;
    }

    if (!copiedOk) {
      try {
        const ta = document.createElement('textarea');
        ta.value = fullUrl;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        copiedOk = true;
      } catch {
        copiedOk = false;
      }
    }

    const baseState =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : {};
    window.history.replaceState({ ...baseState, __NA: true }, '', relativePath);
    setCopiedLinkKey(params.key);
    showToast(
      copiedOk
        ? `COPIED LINK · ${relativePath.slice(1)}`
        : `SHARE URL · ${relativePath.slice(1)}`
    );
  };

  // Sync admin posture via in-memory Bearer token only when needed (SSR already hydrated cookie auth & siteSettings)
  useEffect(() => {
    if (!memoryToken || isAdminAuthenticated) return;
    adminFetch('/api/admin/auth')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setAdminAuth(Boolean(data.authenticated));
        if (data.siteSettings) {
          const nextSettings = data.siteSettings as AdminSiteSettings;
          setSiteSettings(nextSettings);
          setActiveTab((cur) =>
            (cur === 'calendar' && !nextSettings.calendarEnabled) ||
            (cur === 'auction' && !nextSettings.auctionsEnabled)
              ? 'videos'
              : cur
          );
        }
      })
      .catch(() => {
        // Silent ignore
      });
  }, [memoryToken, isAdminAuthenticated]);

  // Hostinger-safe conditional HTTP poller with 429 backoff (runs only when Scene Room or Auctions is active)
  useEffect(() => {
    if (!dockOpen && activeTab !== 'auction') return;

    let cancelled = false;
    let timeoutId: number | undefined;
    let nextDelayMs = 30000;

    const scheduleNext = (delayMs: number) => {
      if (cancelled) return;
      timeoutId = window.setTimeout(() => {
        void pollSnapshot();
      }, delayMs);
    };

    const pollSnapshot = async () => {
      if (cancelled) return;
      if (
        document.visibilityState !== 'visible' ||
        (typeof document.hasFocus === 'function' && !document.hasFocus())
      ) {
        scheduleNext(nextDelayMs);
        return;
      }
      try {
        const res = await fetch('/api/archive?poll=1', {
          cache: 'no-store',
          credentials: 'same-origin',
        });
        if (res.status === 429) {
          nextDelayMs = Math.min(180000, nextDelayMs * 2);
          scheduleNext(nextDelayMs);
          return;
        }
        if (!res.ok) {
          nextDelayMs = Math.min(90000, Math.round(nextDelayMs * 1.5));
          scheduleNext(nextDelayMs);
          return;
        }
        nextDelayMs = 30000;
        const data = await res.json();
        if (cancelled || !data.ok) return;
        if (Array.isArray(data.sceneChat)) {
          setChatLog(data.sceneChat);
        }
        if (Array.isArray(data.auctions)) {
          setAuctions(data.auctions);
        }
      } catch {
        nextDelayMs = Math.min(90000, Math.round(nextDelayMs * 1.5));
      }
      scheduleNext(nextDelayMs);
    };

    scheduleNext(nextDelayMs);

    return () => {
      cancelled = true;
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [dockOpen, activeTab]);

  const switchSection = (next: PublicArchiveSection) => {
    const safeNext: PublicArchiveSection =
      (next === 'calendar' && !calendarEnabled) ||
      (next === 'auction' && !auctionsEnabled)
        ? 'videos'
        : next;
    setMobileMoreOpen(false);
    if (safeNext !== activeTab) {
      setSpotlightItemId(null);
    }
    runViewTransition(() => {
      setActiveTab(safeNext);
    });
  };

  const handleSetSearch = (tabKey: string, val: string) => {
    setSearchQueries((prev) => ({ ...prev, [tabKey]: val }));
  };

  const handleToggleQuickTag = (tabKey: string, tag: string) => {
    setSearchQueries((prev) => ({
      ...prev,
      [tabKey]: prev[tabKey] === tag ? '' : tag,
    }));
  };

  // Unified Comment API actions (shared by Video Stage & Samply FLAC Deck)
  const postCommentApi = async (
    targetItemId: string,
    author: string,
    text: string,
    timestampSec?: number
  ) => {
    const cleanAuthor = author.trim();
    const cleanText = text.trim();
    if (!cleanAuthor || !cleanText) return;
    try {
      const res = await fetch('/api/archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add-comment',
          targetItemId,
          author: cleanAuthor,
          text: cleanText,
          timestampSec,
        }),
      });
      const data = await res.json();
      if (data.ok && data.comment) {
        setCommentsByItem((prev) => ({
          ...prev,
          [targetItemId]: [data.comment, ...(prev[targetItemId] || [])],
        }));
        showToast('Note posted');
      }
    } catch {
      showToast('Could not post note');
    }
  };

  const voteCommentApi = async (
    targetItemId: string,
    commentId: string,
    delta: 1 | -1
  ) => {
    try {
      const res = await fetch('/api/archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'vote-comment',
          targetItemId,
          commentId,
          delta,
        }),
      });
      const data = await res.json();
      if (data.ok && data.comment) {
        setCommentsByItem((prev) => ({
          ...prev,
          [targetItemId]: (prev[targetItemId] || []).map((c) =>
            c.id === commentId ? data.comment : c
          ),
        }));
      }
    } catch {
      // Ignore vote error
    }
  };

  const replyCommentApi = async (
    targetItemId: string,
    commentId: string,
    author: string,
    text: string
  ) => {
    const cleanAuthor = author.trim();
    const cleanText = text.trim();
    if (!cleanAuthor || !cleanText) return;
    try {
      const res = await fetch('/api/archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reply-comment',
          targetItemId,
          commentId,
          author: cleanAuthor,
          text: cleanText,
        }),
      });
      const data = await res.json();
      if (data.ok && data.comment) {
        setCommentsByItem((prev) => ({
          ...prev,
          [targetItemId]: (prev[targetItemId] || []).map((c) =>
            c.id === commentId ? data.comment : c
          ),
        }));
      }
    } catch {
      showToast('Could not post reply');
    }
  };

  // Scene Room handlers
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMsg = chatMsgInput.trim();
    if (!cleanMsg) return;
    const handle = chatNick.trim() || 'visitor';
    const d = new Date();
    const ts =
      (d.getHours() % 12 || 12) +
      ':' +
      String(d.getMinutes()).padStart(2, '0') +
      (d.getHours() >= 12 ? 'p' : 'a');

    const optimistic: SceneChatMessage = {
      id: `CHAT-OPT-${Date.now()}`,
      who: handle,
      time: ts,
      msg: cleanMsg,
      createdAtIso: d.toISOString(),
    };
    setChatLog((prev) => [...prev, optimistic]);
    setChatMsgInput('');

    try {
      const res = await fetch('/api/archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send-chat',
          who: handle,
          msg: cleanMsg,
        }),
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.sceneChat)) {
        setChatLog(data.sceneChat);
      }
    } catch {
      // Keep optimistic message in local log if offline
    }
  };

  const handleAskQa = (qText: string) => {
    const clean = qText.trim();
    if (!clean) return;
    setQaLog((prev) => [
      ...prev,
      { role: 'user', text: clean },
      { role: 'bot', text: answerSceneQuestion(clean) },
    ]);
    setQaInput('');
  };

  const handleSendMessageUs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgName.trim() || !msgEmail.trim() || !msgInterests.trim()) return;
    try {
      const res = await fetch('/api/contact-ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'Message Us',
          name: msgName,
          email: msgEmail,
          interests: msgInterests,
        }),
      });
      if (res.ok) {
        setMsgName('');
        setMsgEmail('');
        setMsgInterests('');
        showToast('Sent to organizers');
      }
    } catch {
      showToast('Failed to send message');
    }
  };

  // Reusable Stacked External-Label Search + Unboxed Hashtag Trigger Strip
  const renderSearchAndTags = (
    tabKey: string,
    fieldLabel: string,
    tags: string[]
  ) => {
    const val = searchQueries[tabKey] || '';
    const inputId = `archive-search-${tabKey}`;
    return (
      <>
        <div className="search-bar">
          <div className="field-group flex-1 min-w-[220px]">
            <label htmlFor={inputId} className="field-label">
              {fieldLabel}
            </label>
            <input
              id={inputId}
              type="search"
              value={val}
              onChange={(e) => handleSetSearch(tabKey, e.target.value)}
              placeholder=""
              className="input-clean"
            />
          </div>
          {val && (
            <button
              type="button"
              className="typo-action pb-2"
              onClick={() => handleSetSearch(tabKey, '')}
            >
              Clear
            </button>
          )}
        </div>
        <div className="tag-strip" role="group" aria-label={`${fieldLabel} tags`}>
          {tags.map((t) => {
            const isActive = val.toLowerCase() === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={isActive}
                className={`tag-trigger ${isActive ? 'active' : ''}`}
                onClick={() => handleToggleQuickTag(tabKey, t)}
              >
                #{t}
              </button>
            );
          })}
        </div>
      </>
    );
  };

  // Collapsible Video Notes Drawer — External Stacked Monospace Labels + Unboxed Votes/Replies
  const renderCollapsibleVideoNotes = (itemId: string) => {
    const list = commentsByItem[itemId] || [];
    if (!videoNotesOpen) return null;

    return (
      <div className="mt-5 pt-4 border-t border-[var(--glass-border)] anim-in">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fd = new FormData(form);
            const author = String(fd.get('author') || '');
            const text = String(fd.get('text') || '');
            await postCommentApi(itemId, author, text);
            form.reset();
          }}
          className="grid grid-cols-1 sm:grid-cols-12 items-end gap-3 mb-4"
        >
          <div className="field-group sm:col-span-3">
            <label htmlFor={`vid-note-author-${itemId}`} className="field-label">
              Handle
            </label>
            <input
              id={`vid-note-author-${itemId}`}
              type="text"
              name="author"
              required
              placeholder="e.g. vernon"
              className="input-clean"
            />
          </div>
          <div className="field-group sm:col-span-7">
            <label htmlFor={`vid-note-text-${itemId}`} className="field-label">
              Scene or timestamp note
            </label>
            <input
              id={`vid-note-text-${itemId}`}
              type="text"
              name="text"
              required
              placeholder=""
              className="input-clean"
            />
          </div>
          <div className="sm:col-span-2 flex">
            <button type="submit" className="btn-arch btn-cta-bright w-full py-2">
              Post note
            </button>
          </div>
        </form>

        {list.map((c) => (
          <div key={c.id} className="comment-row">
            <div className="flex justify-between items-center font-mono text-xs gap-2">
              <strong>@{c.author}</strong>
              <div className="inline-flex items-center gap-2.5 tabular-nums">
                <button
                  type="button"
                  className="typo-action !py-0.5"
                  onClick={() => void voteCommentApi(itemId, c.id, 1)}
                  aria-label="Upvote comment"
                >
                  <ThumbsUp className="w-3 h-3" />
                  <span>{c.votes}</span>
                </button>
                <span className="text-[var(--mute)]" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  className="typo-action !py-0.5"
                  onClick={() => void voteCommentApi(itemId, c.id, -1)}
                  aria-label="Downvote comment"
                >
                  <ThumbsDown className="w-3 h-3" />
                </button>
                <span className="text-[var(--mute)]" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  aria-pressed={Boolean(openReplyBoxes[c.id])}
                  className={`typo-action !py-0.5 ${
                    openReplyBoxes[c.id] ? 'active' : ''
                  }`}
                  onClick={() =>
                    setOpenReplyBoxes((prev) => ({
                      ...prev,
                      [c.id]: !prev[c.id],
                    }))
                  }
                >
                  Reply
                </button>
              </div>
            </div>
            <div className="mt-1 text-sm leading-relaxed">{c.text}</div>

            {(c.replies || []).map((r) => (
              <div key={r.id} className="comment-row comment-reply">
                <strong className="font-mono text-xs">@{r.author}:</strong>{' '}
                <span className="text-sm">{r.text}</span>
              </div>
            ))}

            {openReplyBoxes[c.id] && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const fd = new FormData(form);
                  const rauthor = String(fd.get('rauthor') || '');
                  const rtext = String(fd.get('rtext') || '');
                  await replyCommentApi(itemId, c.id, rauthor, rtext);
                  form.reset();
                  setOpenReplyBoxes((prev) => ({ ...prev, [c.id]: false }));
                }}
                className="grid grid-cols-1 sm:grid-cols-12 items-end mt-3 gap-2.5"
              >
                <div className="field-group sm:col-span-3">
                  <label
                    htmlFor={`vid-reply-handle-${c.id}`}
                    className="field-label"
                  >
                    Handle
                  </label>
                  <input
                    id={`vid-reply-handle-${c.id}`}
                    type="text"
                    name="rauthor"
                    required
                    className="input-clean py-1.5 px-2.5"
                  />
                </div>
                <div className="field-group sm:col-span-7">
                  <label
                    htmlFor={`vid-reply-text-${c.id}`}
                    className="field-label"
                  >
                    Reply
                  </label>
                  <input
                    id={`vid-reply-text-${c.id}`}
                    type="text"
                    name="rtext"
                    required
                    className="input-clean py-1.5 px-2.5"
                  />
                </div>
                <div className="sm:col-span-2 flex">
                  <button type="submit" className="btn-arch active w-full py-1.5">
                    Send
                  </button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>
    );
  };

  // Filtered views
  const filteredVideos = videos.filter((v) =>
    matchFlatQuery(
      [
        v.title,
        v.venue,
        v.filmer,
        v.tags.join(' '),
        v.timestamps.map((t) => t.label).join(' '),
      ],
      searchQueries.videos
    )
  );
  const activeVideo =
    videos.find((v) => v.id === selectedVidId) ||
    filteredVideos[0] ||
    videos[0];

  const filteredAudio = audioTracks.filter((a) =>
    matchFlatQuery(
      [a.title, a.artist, a.venue, a.tags.join(' ')],
      searchQueries.audio
    )
  );

  const filteredPhotos = photos.filter((p) =>
    matchFlatQuery(
      [p.title, p.photographer, p.venue, p.year, p.tags.join(' ')],
      searchQueries.photos
    )
  );

  const filteredArtists = artists.filter((a) =>
    matchFlatQuery(
      [a.name, a.role, a.genre, a.area, a.tags.join(' ')],
      searchQueries.artists
    )
  );

  const sortedRemembered = rememberedPlaces
    .slice()
    .sort((a, b) =>
      rememberSort === 'asc'
        ? a.closedSortIso.localeCompare(b.closedSortIso)
        : b.closedSortIso.localeCompare(a.closedSortIso)
    )
    .filter((p) =>
      matchFlatQuery(
        [
          p.name,
          p.closedDisplayLabel,
          p.location,
          p.memorialStory,
          p.tags.join(' '),
        ],
        searchQueries.remembered
      )
    );

  const filteredAuctions = auctions.filter((a) =>
    matchFlatQuery(
      [a.title, a.ownerUsername, a.tags.join(' '), a.sold ? 'sold' : 'live'],
      searchQueries.auction
    )
  );

  const visibleSections: {
    id: PublicArchiveSection;
    label: string;
    count: number;
  }[] = [
    { id: 'videos', label: 'Videos', count: videos.length },
    { id: 'audio', label: 'Audio (FLAC)', count: audioTracks.length },
    { id: 'photos', label: 'Photos', count: photos.length },
    { id: 'artists', label: 'Artists', count: artists.length },
    ...(calendarEnabled
      ? [
          {
            id: 'calendar' as const,
            label: 'Calendar',
            count: calendarEvents.length,
          },
        ]
      : []),
    { id: 'timeline', label: 'Timeline', count: timelineEras.length },
    {
      id: 'remembered',
      label: 'Remembered',
      count: rememberedPlaces.length,
    },
    ...(auctionsEnabled
      ? [
          {
            id: 'auction' as const,
            label: 'Auctions',
            count: auctions.length,
          },
        ]
      : []),
  ];

  const totalSectionsStr = String(visibleSections.length).padStart(2, '0');
  const formatSectionCoord = (id: PublicArchiveSection): string => {
    const idx = visibleSections.findIndex((s) => s.id === id);
    const num = String(Math.max(1, idx + 1)).padStart(2, '0');
    return `${num} / ${totalSectionsStr}`;
  };

  const primaryMobileTabs: PublicArchiveSection[] = calendarEnabled
    ? ['videos', 'audio', 'calendar', 'timeline']
    : ['videos', 'audio', 'photos', 'timeline'];

  const mobileMoreSections = visibleSections.filter(
    (s) => !primaryMobileTabs.includes(s.id)
  );

  const renderInlinePuckSlot = (slotSlug: string) => {
    const slot = puckPages.find((p) => p.slug === slotSlug);
    const hasBlocks = Boolean(slot?.puckData?.content?.length);
    if (!hasBlocks && !isCuratorUnlocked) return null;

    return (
      <div className="mb-5">
        {isCuratorUnlocked && (
          <div className="flex justify-end mb-2">
            <Link
              href={`/admin/editor/${encodeURIComponent(slotSlug)}`}
              prefetch={false}
              onClick={createBoundaryNavHandler(
                `/admin/editor/${encodeURIComponent(slotSlug)}`
              )}
              className="typo-action typo-action-accent"
            >
              <span>Edit Slot ({slotSlug})</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        )}
        {hasBlocks && slot && <PuckStaticRenderer data={slot.puckData} />}
      </div>
    );
  };

  const showMiniDock =
    activeTab !== 'audio' &&
    audioEngine.hasActivatedSession &&
    !audioEngine.miniDismissed;

  return (
    <>
      <audio
        ref={primaryAudioRef}
        src={audioEngine.resolvedStreamSrc || undefined}
        preload={audioEngine.hasActivatedSession ? 'metadata' : 'none'}
        onTimeUpdate={audioEngine.onAudioTimeUpdate}
        onEnded={audioEngine.onAudioEnded}
      />
      {audioEngine.hasActivatedSession &&
        audioEngine.isPlaying &&
        audioEngine.preloadNextSrc && (
          <audio
            src={audioEngine.preloadNextSrc}
            preload="metadata"
            className="hidden"
          />
        )}

      {/* Non-interactive soft scroll-edge feather under floating masthead */}
      <div className="scroll-edge-top" aria-hidden="true" />

      {/* ==================== CLEAN 2-ZONE CYBER-EDITORIAL MASTHEAD ==================== */}
      <header className="masthead">
        <div className="brand-wrap">
          <BrandHeaderButton
            onHomeClick={() => {
              if (activeBrand === 'gvl' && activeTab !== 'videos') {
                switchSection('videos');
              }
              if (typeof window !== 'undefined') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />
        </div>

        <div className="top-bar-actions">
          <button
            type="button"
            className="btn-mechanical whitespace-nowrap shrink-0"
            onClick={toggleContrast}
            aria-label={
              contrast === 'dark'
                ? 'Switch to Tea Green Light theme'
                : 'Switch to Carbon Dark theme'
            }
          >
            {contrast === 'dark' ? 'Tea light' : 'Carbon dark'}
          </button>
        </div>
      </header>

      {/* ==================== DESKTOP 2-COLUMN SHELL (TABLET COLLAPSIBLE RAIL) ==================== */}
      <div
        className={`shell-grid ${
          tabletRailCollapsed ? 'is-tablet-collapsed' : ''
        }`}
      >
        {/* Desktop Specular Frosted Left Index Rail + Subtle Bottom Admin Link */}
        <aside className="left-rail" aria-label="Archive Navigation">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="rail-label tabular-nums">
                Index · 01–{totalSectionsStr}
              </div>
              <button
                type="button"
                className="tablet-rail-toggle"
                aria-expanded={!tabletRailCollapsed}
                aria-label={
                  tabletRailCollapsed
                    ? 'Expand archive navigation rail'
                    : 'Collapse archive navigation rail'
                }
                onClick={() => setTabletRailCollapsed((c) => !c)}
              >
                {tabletRailCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
            </div>
            <ul className="nav-list">
              {visibleSections.map((sec, idx) => (
                <li key={sec.id}>
                  <button
                    type="button"
                    className="nav-btn"
                    aria-current={activeTab === sec.id ? 'page' : undefined}
                    onClick={() => switchSection(sec.id)}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <span className="nav-idx tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate nav-item-text">{sec.label}</span>
                    </span>
                    <span className="nav-cnt tabular-nums">{sec.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[var(--separator)]">
            <Link
              href="/admin"
              prefetch={false}
              onClick={createBoundaryNavHandler('/admin')}
              className="nav-btn text-xs text-[var(--ink-mono)] hover:text-[var(--ink-primary)]"
            >
              <span className="inline-flex items-center gap-2">
                <Lock className="w-3 h-3 text-[var(--accent)] shrink-0" />
                <span className="rail-admin-label">
                  {isCuratorUnlocked ? 'Admin · Unlocked' : 'Admin'}
                </span>
              </span>
              <ArrowUpRight className="w-3 h-3 text-[var(--ink-mono)] rail-admin-label" />
            </Link>
          </div>
        </aside>

        {/* Main Fluid Right Workspace */}
        <main className="workspace">
          {/* ==================== 1. VIDEOS VIEW ==================== */}
          {activeTab === 'videos' && (
            <div>
              {renderInlinePuckSlot('slot:videos-top')}

              <div className="sec-head">
                <div>
                  <div className="sec-kicker tabular-nums">
                    {formatSectionCoord('videos')} · Unlisted DIY Tapes &amp; Skate Parts
                  </div>
                  <h2 className="sec-title">Videos</h2>
                </div>
              </div>

              {renderSearchAndTags(
                'videos',
                'Filter Videos by Band, Spot, or Filmer',
                [
                  'poe-mill',
                  'the-barn',
                  'skate',
                  'rocco-and-his-bones',
                  'velo-fellow',
                  'vernon',
                ]
              )}

              {activeVideo && (
                <section className="content-panel mb-6 p-5 sm:p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-7 relative aspect-video bg-black border border-[var(--separator)] rounded-[var(--radius-card-inner)] overflow-hidden">
                      {vidLiveEmbedMode ? (
                        <iframe
                          title={activeVideo.title}
                          src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeUnlistedId}?start=${vidSeekSeconds}&autoplay=1&rel=0&modestbranding=1`}
                          sandbox="allow-scripts allow-same-origin allow-presentation"
                          loading="lazy"
                          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full h-full border-none"
                        />
                      ) : (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={activeVideo.posterUrl}
                            alt={activeVideo.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover opacity-90"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent pt-8 pb-3 px-3.5 text-white font-mono text-xs flex justify-between items-center gap-3">
                            <span className="truncate">{vidSeekText}</span>
                            <button
                              type="button"
                              className="btn-arch btn-cta-bright shrink-0"
                              onClick={() => setVidLiveEmbedMode(true)}
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>Play tape</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="lg:col-span-5 flex flex-col justify-between gap-3">
                      <div className="adaptive-row-wrap">
                        <div className="adaptive-row items-start gap-2">
                          <div className="min-w-0">
                            <div className="font-mono text-xs text-[var(--mute)] mb-1 tabular-nums">
                              {activeVideo.venue} · {activeVideo.recordedDate} ·{' '}
                              {activeVideo.filmer}
                            </div>
                            <h3 className="plate-title m-0 text-base sm:text-lg text-balance">
                              {activeVideo.title}
                            </h3>
                          </div>
                          <div className="inline-flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                void copyShareLink({
                                  tab: 'videos',
                                  item: activeVideo.id,
                                  t: vidSeekSeconds > 0 ? vidSeekSeconds : undefined,
                                  key: `vid-stage:${activeVideo.id}`,
                                })
                              }
                              className={`btn-arch hit-target-compact !py-1.5 !px-3 !text-xs font-mono tabular-nums whitespace-nowrap ${
                                copiedLinkKey === `vid-stage:${activeVideo.id}`
                                  ? 'active'
                                  : ''
                              }`}
                            >
                              {copiedLinkKey === `vid-stage:${activeVideo.id}`
                                ? 'Copied'
                                : 'Copy link'}
                            </button>
                            {vidLiveEmbedMode && (
                              <button
                                type="button"
                                className="typo-action shrink-0"
                                onClick={() => setVidLiveEmbedMode(false)}
                              >
                                Poster
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col mt-1 border-t border-[var(--separator)]">
                        {activeVideo.timestamps.map((ts) => {
                          const isCurrent = vidSeekSeconds === ts.sec;
                          const rowKey = `vid-ts:${activeVideo.id}:${ts.sec}`;
                          return (
                            <div
                              key={`${ts.time}-${ts.sec}`}
                              className={`chapter-row ${
                                isCurrent ? 'active' : ''
                              }`}
                            >
                              <button
                                type="button"
                                aria-pressed={isCurrent}
                                className={`chapter-trigger tabular-nums ${
                                  isCurrent ? 'active' : ''
                                }`}
                                onClick={() => {
                                  setVidSeekText(`${ts.time} — ${ts.label}`);
                                  setVidSeekSeconds(ts.sec);
                                }}
                              >
                                <span className="chapter-time shrink-0 font-semibold">
                                  {ts.time}
                                </span>
                                <span className="truncate">{ts.label}</span>
                              </button>
                              <button
                                type="button"
                                title={`Copy link to ${ts.time} — ${ts.label}`}
                                onClick={() => {
                                  setVidSeekText(`${ts.time} — ${ts.label}`);
                                  setVidSeekSeconds(ts.sec);
                                  void copyShareLink({
                                    tab: 'videos',
                                    item: activeVideo.id,
                                    t: ts.sec > 0 ? ts.sec : undefined,
                                    key: rowKey,
                                  });
                                }}
                                className={`btn-arch hit-target-compact !py-1 !px-2.5 !text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 ${
                                  copiedLinkKey === rowKey ? 'active' : ''
                                }`}
                              >
                                {copiedLinkKey === rowKey
                                  ? 'Copied'
                                  : 'Copy link'}
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          aria-pressed={videoNotesOpen}
                          className={`typo-action tabular-nums ${
                            videoNotesOpen ? 'active' : ''
                          }`}
                          onClick={() => setVideoNotesOpen((o) => !o)}
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>
                            Notes ({(commentsByItem[activeVideo.id] || []).length})
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {renderCollapsibleVideoNotes(activeVideo.id)}
                </section>
              )}

              <div className="brutal-grid">
                {filteredVideos.map((v, vIdx) => {
                  const isSelected = activeVideo?.id === v.id;
                  const selectCard = () => {
                    setSelectedVidId(v.id);
                    const first = v.timestamps[0];
                    if (first) {
                      setVidSeekText(`${first.time} — ${first.label}`);
                      setVidSeekSeconds(first.sec);
                    }
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  };

                  return (
                    <article
                      key={v.id}
                      role="button"
                      tabIndex={0}
                      onClick={selectCard}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          selectCard();
                        }
                      }}
                      className={`arch-plate cursor-pointer ${
                        isSelected ? 'is-selected' : ''
                      }`}
                    >
                      <div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={v.posterUrl}
                          alt={v.title}
                          referrerPolicy="no-referrer"
                          className="thumb-16x9"
                          loading="lazy"
                        />
                        <div className="card-pad">
                          <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--ink-mono)] tabular-nums">
                            <span className="truncate">
                              {String(vIdx + 1).padStart(2, '0')} · {v.venue} ·{' '}
                              {v.recordedDate}
                            </span>
                            {isSelected ? (
                              <span className="status-stamp status-live">
                                Playing
                              </span>
                            ) : (
                              <span>{v.timestamps.length} clips</span>
                            )}
                          </div>
                          <h3 className="plate-title mt-1.5 mb-1.5 text-sm sm:text-[15px] leading-snug text-balance">
                            {v.title}
                          </h3>
                          <div className="font-mono text-[11px] text-[var(--ink-mono)] truncate">
                            {v.tags
                              .slice(0, 4)
                              .map((t) => `#${t}`)
                              .join(' · ')}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== 2. SAMPLY-INSPIRED LOSSLESS AUDIO (FLAC) ==================== */}
          {activeTab === 'audio' && (
            <SamplyFlacDeck
              engine={audioEngine}
              tracks={audioTracks}
              filteredTracks={filteredAudio}
              submissionEmail={siteSettings.archiveSubmissionEmail}
              commentsByItem={commentsByItem}
              onAddComment={postCommentApi}
              onVoteComment={voteCommentApi}
              onReplyComment={replyCommentApi}
              onCopyShareLink={(p) => void copyShareLink(p)}
              copiedLinkKey={copiedLinkKey}
              sectionKicker={`${formatSectionCoord('audio')} · 24-Bit / 48kHz Master Tapes`}
              searchSlot={renderSearchAndTags(
                'audio',
                'Filter Lossless Recordings by Band or Venue',
                [
                  'curly-blue',
                  'rocco-and-his-bones',
                  'the-barn',
                  'marietta',
                  'flac',
                ]
              )}
            />
          )}

          {/* ==================== 3. PHOTOS VIEW (FLUSH 3:2 35MM CONTACT SHEET) ==================== */}
          {activeTab === 'photos' && (
            <div>
              <div className="adaptive-row-wrap">
                <div className="sec-head adaptive-row">
                  <div>
                    <div className="sec-kicker tabular-nums">
                      {formatSectionCoord('photos')} · 35mm Contact Sheet &amp; Darkroom Scans
                    </div>
                    <h2 className="sec-title">Photos</h2>
                  </div>
                  <a
                    href={`mailto:${siteSettings.archiveSubmissionEmail}?subject=DIY%20Photo%20Scans`}
                    className="typo-action typo-action-accent"
                  >
                    <span>Submit scans</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
              {renderSearchAndTags(
                'photos',
                'Filter 35mm Photo Plates by Venue or Photographer',
                ['poe-mill', 'the-barn', 'velo-fellow', '35mm', 'skate']
              )}
              <div className="brutal-grid-photos">
                {filteredPhotos.map((p, pIdx) => {
                  const isSpot = spotlightItemId === p.id;
                  const copyKey = `pho:${p.id}`;
                  return (
                    <article
                      key={p.id}
                      id={`archive-item-${p.id}`}
                      onClick={() => setSpotlightItemId(p.id)}
                      className={`arch-plate cursor-pointer ${
                        isSpot ? 'is-selected' : ''
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.imageUrl}
                        alt={p.title}
                        referrerPolicy="no-referrer"
                        className="thumb-3x2"
                        loading="lazy"
                      />
                      <div className="card-pad flex flex-col gap-2">
                        <div className="font-mono text-[11px] text-[var(--ink-mono)] tabular-nums">
                          {String(pIdx + 1).padStart(2, '0')} · {p.venue} ·{' '}
                          {p.year} · {p.photographer}
                        </div>
                        <div className="adaptive-row-wrap">
                          <div className="adaptive-row items-end gap-2">
                            <h3 className="plate-title m-0 text-sm sm:text-[15px] leading-snug text-balance">
                              {p.title}
                            </h3>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSpotlightItemId(p.id);
                                void copyShareLink({
                                  tab: 'photos',
                                  item: p.id,
                                  key: copyKey,
                                });
                              }}
                              className={`btn-arch hit-target-compact !py-1 !px-2.5 !text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 ${
                                copiedLinkKey === copyKey ? 'active' : ''
                              }`}
                            >
                              {copiedLinkKey === copyKey
                                ? 'Copied'
                                : 'Copy link'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== 4. BANDS & ARTISTS VIEW ==================== */}
          {activeTab === 'artists' && (
            <div>
              <div className="sec-head">
                <div>
                  <div className="sec-kicker tabular-nums">
                    {formatSectionCoord('artists')} · Upstate Bands, Photographers &amp; Collectives
                  </div>
                  <h2 className="sec-title">Artists</h2>
                </div>
              </div>
              {renderSearchAndTags(
                'artists',
                'Filter Bands, Musicians & Photographers',
                [
                  'active',
                  'inactive',
                  'band',
                  'photographer',
                  'punk-rock',
                  'greenville',
                  'marietta',
                  'asheville',
                ]
              )}
              <div className="table-wrap">
                <table className="clean-table">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Name</th>
                      <th>Role / Genre</th>
                      <th>Area</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredArtists.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <span
                            className={`status-stamp ${
                              a.active ? 'status-active' : 'status-muted'
                            }`}
                          >
                            {a.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <strong>{a.name}</strong>
                        </td>
                        <td>
                          {a.role} ·{' '}
                          <span className="text-[var(--ink-mono)]">
                            {a.genre}
                          </span>
                        </td>
                        <td className="font-mono text-xs">{a.area}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== 5. CALENDAR VIEW (ADMIN-CONTROLLED) ==================== */}
          {activeTab === 'calendar' && calendarEnabled && (
            <MonthFlyerCalendar
              events={calendarEvents}
              submissionEmail={siteSettings.calendarSubmissionEmail}
              sectionKicker={`${formatSectionCoord('calendar')} · Monthly Upstate Show Flyers`}
              initialMonthKey={
                initialSection === 'calendar'
                  ? initialDeepLink?.monthKey
                  : undefined
              }
              initialEventId={
                initialSection === 'calendar'
                  ? initialDeepLink?.itemId
                  : undefined
              }
              onSelectionChange={(mKey, evId) => {
                setCalActiveMonth(mKey);
                setCalActiveEventId(evId);
              }}
              onCopyShareLink={(p) => void copyShareLink(p)}
              copiedLinkKey={copiedLinkKey}
            />
          )}

          {/* ==================== 6. TIMELINE VIEW ==================== */}
          {activeTab === 'timeline' && (
            <TactilePortholeTimeline eras={timelineEras} />
          )}

          {/* ==================== 7. PLACES TO REMEMBER VIEW ==================== */}
          {activeTab === 'remembered' && (
            <div>
              {renderInlinePuckSlot('slot:remembered-top')}

              <div className="adaptive-row-wrap">
                <div className="sec-head adaptive-row">
                  <div>
                    <div className="sec-kicker tabular-nums">
                      {formatSectionCoord('remembered')} · Closed Venues &amp; Skate Foundations
                    </div>
                    <h2 className="sec-title">Places to Remember</h2>
                  </div>
                  <button
                    type="button"
                    className="typo-action typo-action-accent tabular-nums"
                    onClick={() =>
                      setRememberSort((s) => (s === 'desc' ? 'asc' : 'desc'))
                    }
                  >
                    {rememberSort === 'desc'
                      ? 'Newest closed ↓'
                      : 'Oldest closed ↑'}
                  </button>
                </div>
              </div>
              {renderSearchAndTags(
                'remembered',
                'Filter Closed Venues & Skateparks',
                ['velo-fellow', 'skate', 'west-end', 'venue']
              )}
              <div className="curatorial-slab-list">
                {sortedRemembered.map((p, rIdx) => {
                  const isSpot = spotlightItemId === p.id;
                  const copyKey = `rem:${p.id}`;
                  const isExpanded = Boolean(expandedMemorialIds[p.id]);
                  return (
                    <article
                      key={p.id}
                      id={`archive-item-${p.id}`}
                      onClick={() => setSpotlightItemId(p.id)}
                      className={`curatorial-slab anim-in cursor-pointer ${
                        isSpot ? 'is-selected' : ''
                      }`}
                    >
                      <div className="curatorial-media-frame">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="curatorial-media-img"
                          loading="lazy"
                        />
                      </div>

                      <div className="curatorial-content">
                        <div>
                          <header className="curatorial-meta-head">
                            <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.05em] text-[var(--accent)] tabular-nums">
                              ARCHIVE ENTRY · {p.closedSortIso || p.closedDisplayLabel}
                            </span>
                            <span className="font-mono text-[10.5px] text-[var(--ink-mono)] tabular-nums">
                              REF #{p.id} · {String(rIdx + 1).padStart(2, '0')} /{' '}
                              {String(sortedRemembered.length).padStart(2, '0')}
                            </span>
                          </header>

                          <h3 className="font-display m-0 mb-2.5 text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] text-balance">
                            {p.name}
                          </h3>

                          <p className="curatorial-prose m-0 max-w-[66ch]">
                            {p.memorialStory}
                          </p>

                          {isExpanded && (
                            <div className="tucked-recess mt-4 anim-in">
                              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                <div>
                                  <dt className="font-mono text-[11px] font-medium text-[var(--ink-mono)]">
                                    Status &amp; closure
                                  </dt>
                                  <dd className="m-0 mt-0.5 font-sans font-medium text-[var(--ink-primary)]">
                                    {p.closedDisplayLabel}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-mono text-[11px] font-medium text-[var(--ink-mono)]">
                                    Corridor / address
                                  </dt>
                                  <dd className="m-0 mt-0.5 font-sans font-medium text-[var(--ink-primary)]">
                                    {p.location}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="font-mono text-[11px] font-medium text-[var(--ink-mono)]">
                                    Catalog index
                                  </dt>
                                  <dd className="m-0 mt-0.5 font-mono text-[11px] text-[var(--ink-mono)]">
                                    {p.tags.map((t) => `#${t}`).join(' · ')}
                                  </dd>
                                </div>
                              </dl>
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="font-sans text-xs text-[var(--ink-mono)]">
                                  Have 35mm scans, flyers, or tape transfers from {p.name}?
                                </span>
                                <a
                                  href={`mailto:${siteSettings.archiveSubmissionEmail}?subject=${encodeURIComponent(
                                    `Oral History Contribution: ${p.name} (${p.id})`
                                  )}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="typo-action typo-action-accent"
                                >
                                  <span>Contribute oral history</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            </div>
                          )}
                        </div>

                        <footer className="curatorial-meta-foot">
                          <span className="font-sans text-xs text-[var(--ink-mono)]">
                            {p.closedDisplayLabel} · {p.location} · Curated by Scene Archive Committee
                          </span>
                          <div className="inline-flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedMemorialIds((prev) => ({
                                  ...prev,
                                  [p.id]: !prev[p.id],
                                }));
                              }}
                              className={`btn-mechanical hit-target-compact !py-1.5 !px-3 !text-xs ${
                                isExpanded ? 'active' : ''
                              }`}
                            >
                              <span>{isExpanded ? 'Hide log' : 'Expand log'}</span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 tucked-chevron ${
                                  isExpanded ? 'is-open' : ''
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSpotlightItemId(p.id);
                                void copyShareLink({
                                  tab: 'remembered',
                                  item: p.id,
                                  key: copyKey,
                                });
                              }}
                              className={`btn-mechanical hit-target-compact !py-1.5 !px-3 !text-xs ${
                                copiedLinkKey === copyKey ? 'active' : ''
                              }`}
                            >
                              {copiedLinkKey === copyKey ? 'Copied' : 'Copy link'}
                            </button>
                          </div>
                        </footer>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== 8. MONTHLY AUCTIONS (THE BARTER MARKET — ADMIN-CONTROLLED) ==================== */}
          {activeTab === 'auction' && auctionsEnabled && (
            <div>
              {renderInlinePuckSlot('slot:auctions-top')}

              <div className="adaptive-row-wrap">
                <div className="sec-head adaptive-row">
                  <div className="flex items-center gap-4 min-w-0">
                    <BamHeroMark />
                    <div className="min-w-0">
                      <div className="sec-kicker tabular-nums">
                        {formatSectionCoord('auction')} · Barter Art Market · 0% Platform Cut
                      </div>
                      <h2 className="sec-title">Auctions</h2>
                    </div>
                  </div>
                  {(() => {
                    const safeListWorkHref = sanitizeSafeHref(
                      `mailto:${String(siteSettings.auctionSubmissionEmail || '').trim()}?subject=Artist%20Auction%20Submission`
                    );
                    return safeListWorkHref ? (
                      <a
                        href={safeListWorkHref}
                        className="typo-action typo-action-accent"
                      >
                        <span>List work</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="typo-action opacity-50 cursor-not-allowed select-none"
                      >
                        List work
                      </button>
                    );
                  })()}
                </div>
              </div>
              {renderSearchAndTags(
                'auction',
                'Filter Barter Market Artifacts',
                ['glass', 'pedal', 'print', 'live', 'sold']
              )}
              <div className="brutal-grid">
                {filteredAuctions.map((a) => {
                  const safeIgHref = sanitizeSafeHref(a.igPermalink);
                  const isExternalIg =
                    safeIgHref !== null && /^https?:\/\//i.test(safeIgHref);
                  const isSpot = spotlightItemId === a.id;
                  const isLotDetailsOpen = Boolean(expandedAuctionIds[a.id]);
                  const copyKey = `auc:${a.id}`;

                  const mediaAndHeading = (
                    <>
                      <div className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={a.imageUrl}
                          alt={a.title}
                          referrerPolicy="no-referrer"
                          className="thumb-16x9"
                          loading="lazy"
                        />
                        <span
                          className={`plate-corner-scrim inline-flex items-center gap-1.5 ${
                            a.sold ? 'is-sold' : 'is-live'
                          }`}
                        >
                          {!a.sold && (
                            <span
                              className="status-breathing-dot"
                              aria-hidden="true"
                            />
                          )}
                          <span>{a.sold ? 'SOLD' : 'LIVE · 0% FEE'}</span>
                        </span>
                      </div>
                      <div className="px-4 pt-3.5 pb-2">
                        <div className="font-mono text-[11px] text-[var(--ink-mono)]">
                          @{a.ownerUsername.replace(/^@/, '')} · {a.pickupArea}
                        </div>
                        <h3 className="plate-title mt-1.5 mb-0 text-sm sm:text-[15px] leading-snug text-balance">
                          {a.title}
                        </h3>
                      </div>
                    </>
                  );

                  return (
                    <article
                      key={a.id}
                      id={`archive-item-${a.id}`}
                      onClick={() => setSpotlightItemId(a.id)}
                      className={`arch-plate group ${
                        isSpot ? 'is-selected' : ''
                      }`}
                    >
                      {safeIgHref ? (
                        <a
                          href={safeIgHref}
                          target={isExternalIg ? '_blank' : undefined}
                          rel={isExternalIg ? 'noopener noreferrer' : undefined}
                          className="block text-inherit hover:no-underline"
                        >
                          {mediaAndHeading}
                        </a>
                      ) : (
                        <div className="block text-inherit">
                          {mediaAndHeading}
                        </div>
                      )}

                      {isLotDetailsOpen && (
                        <div
                          className="px-4 pb-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="tucked-recess anim-in flex flex-col gap-1.5 text-xs">
                            <div className="font-mono text-[11px] text-[var(--ink-mono)]">
                              Pickup: {a.pickupArea} · Creator: @
                              {a.ownerUsername.replace(/^@/, '')}
                            </div>
                            <p className="m-0 text-[var(--ink-2)] leading-relaxed">
                              Bid directly in Instagram comments — 0% platform cut.
                              Lot closes automatically when the artist comments SOLD.
                            </p>
                            {a.tags.length > 0 && (
                              <div className="font-mono text-[11px] text-[var(--ink-mono)]">
                                {a.tags.map((t) => `#${t}`).join(' · ')}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="adaptive-row-wrap px-4 pb-3.5 pt-2 mt-auto border-t border-[var(--grid-hairline)]">
                        <div className="adaptive-row gap-2">
                          <span className="font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
                            {a.currentBidLabel}
                          </span>
                          <div className="inline-flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              aria-expanded={isLotDetailsOpen}
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedAuctionIds((prev) => ({
                                  ...prev,
                                  [a.id]: !prev[a.id],
                                }));
                              }}
                              className={`typo-action !py-0.5 text-[11px] ${
                                isLotDetailsOpen ? 'active' : ''
                              }`}
                            >
                              <span>
                                {isLotDetailsOpen ? 'Hide details' : 'Lot details'}
                              </span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 tucked-chevron ${
                                  isLotDetailsOpen ? 'is-open' : ''
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSpotlightItemId(a.id);
                                void copyShareLink({
                                  tab: 'auction',
                                  item: a.id,
                                  key: copyKey,
                                });
                              }}
                              className={`btn-arch hit-target-compact !py-1 !px-2.5 !text-[11px] font-mono tabular-nums whitespace-nowrap ${
                                copiedLinkKey === copyKey ? 'active' : ''
                              }`}
                            >
                              {copiedLinkKey === copyKey ? 'Copied' : 'Copy link'}
                            </button>
                            {safeIgHref ? (
                              <a
                                href={safeIgHref}
                                target={isExternalIg ? '_blank' : undefined}
                                rel={
                                  isExternalIg ? 'noopener noreferrer' : undefined
                                }
                                className="typo-action typo-action-accent !py-0"
                              >
                                <span>{a.sold ? 'View post' : 'Bid on IG'}</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </a>
                            ) : (
                              <span className="typo-action !py-0 opacity-50 cursor-not-allowed select-none">
                                Link unavailable
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Non-interactive soft scroll-edge feather above mobile floating bottom capsule */}
      <div className="scroll-edge-bottom" aria-hidden="true" />

      {/* ==================== CONCISE FLOATING LIQUID-GLASS MOBILE CAPSULE BAR ==================== */}
      {mobileMoreOpen && (
        <div
          className="mobile-more-sheet liquid-glass"
          aria-label="More Sections"
        >
          <div className="grid grid-cols-2 gap-2">
            {mobileMoreSections.map((sec) => {
              const secNum = String(
                visibleSections.findIndex((s) => s.id === sec.id) + 1
              ).padStart(2, '0');
              return (
                <button
                  key={sec.id}
                  type="button"
                  className={`btn-arch min-h-[44px] justify-between ${
                    activeTab === sec.id ? 'active' : ''
                  }`}
                  onClick={() => switchSection(sec.id)}
                >
                  <span className="truncate">
                    {secNum} · {sec.label}
                  </span>
                  <span className="tabular-nums opacity-75">{sec.count}</span>
                </button>
              );
            })}
            <Link
              href="/admin"
              prefetch={false}
              className="btn-arch col-span-2 min-h-[44px] justify-between"
              onClick={createBoundaryNavHandler('/admin', () =>
                setMobileMoreOpen(false)
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>
                  {isCuratorUnlocked
                    ? 'Admin Manager · Unlocked'
                    : 'Admin Manager'}
                </span>
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      <nav
        className="mobile-bottom-nav liquid-glass"
        aria-label="Mobile Primary Navigation"
      >
        <button
          type="button"
          className={`mob-nav-btn ${activeTab === 'videos' ? 'active' : ''}`}
          onClick={() => switchSection('videos')}
        >
          <Play className="w-4 h-4" />
          <span>Videos</span>
        </button>
        <button
          type="button"
          className={`mob-nav-btn ${activeTab === 'audio' ? 'active' : ''}`}
          onClick={() => switchSection('audio')}
        >
          <Music className="w-4 h-4" />
          <span>FLAC</span>
        </button>
        {calendarEnabled ? (
          <button
            type="button"
            className={`mob-nav-btn ${activeTab === 'calendar' ? 'active' : ''}`}
            onClick={() => switchSection('calendar')}
          >
            <Calendar className="w-4 h-4" />
            <span>Calendar</span>
          </button>
        ) : (
          <button
            type="button"
            className={`mob-nav-btn ${activeTab === 'photos' ? 'active' : ''}`}
            onClick={() => switchSection('photos')}
          >
            <Camera className="w-4 h-4" />
            <span>Photos</span>
          </button>
        )}
        <button
          type="button"
          className={`mob-nav-btn ${activeTab === 'timeline' ? 'active' : ''}`}
          onClick={() => switchSection('timeline')}
        >
          <Clock className="w-4 h-4" />
          <span>Timeline</span>
        </button>
        <button
          type="button"
          className={`mob-nav-btn ${
            !primaryMobileTabs.includes(activeTab) || mobileMoreOpen
              ? 'active'
              : ''
          }`}
          onClick={() => setMobileMoreOpen((o) => !o)}
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* ==================== PERSISTENT DOCKED LOSSLESS MINI-PLAYER ==================== */}
      {showMiniDock && (
        <DockedLosslessMiniPlayer
          engine={audioEngine}
          onOpenDeck={() => switchSection('audio')}
        />
      )}

      {/* ==================== COLLAPSIBLE OPTICAL LIQUID-GLASS SCENE DOCK ==================== */}
      <section
        className={`corner-dock-pos ${showMiniDock ? 'with-mini-dock' : ''}`}
        aria-label="Scene Room and Contact"
      >
        <LiquidGlassStage radius={9} bezel={15} thickness={13} specular={0.72}>
          <div
            className="dock-bar"
            role="button"
            tabIndex={0}
            aria-expanded={dockOpen}
            onClick={() => setDockOpen((o) => !o)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setDockOpen((o) => !o);
            }}
          >
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Scene Room</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--mute)]">
              {dockOpen ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </span>
          </div>

          {dockOpen && (
            <div>
              <div className="dock-tabs" role="tablist">
                <button
                  type="button"
                  className={`dock-tab ${dockTab === 'chat' ? 'active' : ''}`}
                  onClick={() => setDockTab('chat')}
                >
                  Live chat
                </button>
                <button
                  type="button"
                  className={`dock-tab ${dockTab === 'qa' ? 'active' : ''}`}
                  onClick={() => setDockTab('qa')}
                >
                  Q&amp;A
                </button>
                <button
                  type="button"
                  className={`dock-tab ${dockTab === 'msg' ? 'active' : ''}`}
                  onClick={() => setDockTab('msg')}
                >
                  Message us
                </button>
              </div>

              <div className="dock-pane">
                {dockTab === 'chat' && (
                  <>
                    <div className="scroll-log">
                      {chatLog.map((m, idx) => (
                        <div key={m.id || idx}>
                          <strong className="font-mono text-[var(--accent)]">
                            {m.who}
                          </strong>{' '}
                          <span className="text-[11px] text-[var(--mute)] tabular-nums">
                            {m.time}
                          </span>
                          : {m.msg}
                        </div>
                      ))}
                    </div>
                    <form
                      onSubmit={handleSendChat}
                      className="grid grid-cols-12 items-end gap-1.5 pt-1 border-t border-[var(--glass-border)]"
                    >
                      <div className="field-group col-span-4">
                        <label htmlFor="scene-chat-handle" className="field-label">
                          Handle
                        </label>
                        <input
                          id="scene-chat-handle"
                          type="text"
                          value={chatNick}
                          onChange={(e) => setChatNick(e.target.value)}
                          className="input-clean py-1.5 px-2"
                        />
                      </div>
                      <div className="field-group col-span-6">
                        <label htmlFor="scene-chat-msg" className="field-label">
                          Message
                        </label>
                        <input
                          id="scene-chat-msg"
                          type="text"
                          required
                          value={chatMsgInput}
                          onChange={(e) => setChatMsgInput(e.target.value)}
                          placeholder=""
                          className="input-clean py-1.5 px-2"
                        />
                      </div>
                      <div className="col-span-2 flex">
                        <button
                          type="submit"
                          className="btn-arch btn-cta-bright w-full py-1.5 px-2"
                        >
                          Send
                        </button>
                      </div>
                    </form>
                  </>
                )}

                {dockTab === 'qa' && (
                  <>
                    <div className="scroll-log">
                      {qaLog.map((m, idx) => (
                        <div
                          key={idx}
                          className={`px-2.5 py-1.5 rounded-[var(--r-xs)] ${
                            m.role === 'bot'
                              ? 'bg-[var(--glass-pill)]'
                              : 'bg-[var(--accent-soft)]'
                          }`}
                        >
                          <strong>{m.role === 'bot' ? 'Guide:' : 'You:'}</strong>{' '}
                          {m.text}
                        </div>
                      ))}
                    </div>
                    <div className="pt-1 border-t border-[var(--glass-border)]">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-2">
                        {[
                          { label: 'Start band', q: 'Start a band?' },
                          { label: 'Book show', q: 'Book a show?' },
                          { label: 'FLAC', q: 'Submit FLAC audio?' },
                          { label: 'Poe Mill', q: 'Poe Mill etiquette?' },
                          ...(auctionsEnabled
                            ? [{ label: 'Auctions', q: 'IG Auction rules?' }]
                            : []),
                        ].map((chip) => (
                          <button
                            key={chip.label}
                            type="button"
                            className="typo-action !py-0.5 !text-[11px]"
                            onClick={() => handleAskQa(chip.q)}
                          >
                            #{chip.label}
                          </button>
                        ))}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleAskQa(qaInput);
                        }}
                        className="flex items-end gap-1.5"
                      >
                        <div className="field-group flex-1">
                          <label htmlFor="scene-qa-input" className="field-label">
                            Ask a scene question
                          </label>
                          <input
                            id="scene-qa-input"
                            type="text"
                            required
                            value={qaInput}
                            onChange={(e) => setQaInput(e.target.value)}
                            placeholder=""
                            className="input-clean py-1.5 px-2"
                          />
                        </div>
                        <button
                          type="submit"
                          className="btn-arch btn-cta-bright py-1.5 px-3"
                        >
                          Ask
                        </button>
                      </form>
                    </div>
                  </>
                )}

                {dockTab === 'msg' && (
                  <form
                    onSubmit={handleSendMessageUs}
                    className="flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between gap-2 pb-1 border-b border-[var(--glass-border)]">
                      <a
                        href={`mailto:${siteSettings.archiveSubmissionEmail}`}
                        className="typo-action typo-action-accent !text-[11px]"
                      >
                        <span>Email archive</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </a>
                      {auctionsEnabled && (
                        <a
                          href={`mailto:${siteSettings.auctionSubmissionEmail}`}
                          className="typo-action typo-action-accent !text-[11px]"
                        >
                          <span>Email Barter Market</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="grid grid-cols-12 gap-1.5">
                      <div className="field-group col-span-5">
                        <label htmlFor="scene-msg-name" className="field-label">
                          Name / handle
                        </label>
                        <input
                          id="scene-msg-name"
                          type="text"
                          required
                          value={msgName}
                          onChange={(e) => setMsgName(e.target.value)}
                          placeholder=""
                          className="input-clean py-1.5 px-2"
                        />
                      </div>
                      <div className="field-group col-span-7">
                        <label htmlFor="scene-msg-email" className="field-label">
                          Email address
                        </label>
                        <input
                          id="scene-msg-email"
                          type="email"
                          required
                          value={msgEmail}
                          onChange={(e) => setMsgEmail(e.target.value)}
                          placeholder=""
                          className="input-clean py-1.5 px-2"
                        />
                      </div>
                    </div>
                    <div className="field-group">
                      <label htmlFor="scene-msg-interests" className="field-label">
                        Message &amp; scene interests
                      </label>
                      <textarea
                        id="scene-msg-interests"
                        required
                        value={msgInterests}
                        onChange={(e) => {
                          setMsgInterests(e.target.value);
                          e.currentTarget.style.height = 'auto';
                          e.currentTarget.style.height = `${Math.min(
                            110,
                            e.currentTarget.scrollHeight
                          )}px`;
                        }}
                        className="auto-textarea !min-h-[48px]"
                        placeholder=""
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn-arch btn-cta-bright w-full"
                    >
                      Send message
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </LiquidGlassStage>
      </section>

      {toastMsg && (
        <div
          className="toast-banner liquid-glass"
          role="status"
          aria-live="polite"
        >
          {toastMsg}
        </div>
      )}
    </>
  );
}
