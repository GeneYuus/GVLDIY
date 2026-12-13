// components/admin/AdminManagerClient.tsx
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Compass,
  Copy,
  Database,
  Gavel,
  LayoutGrid,
  Lock,
  Music,
  Palette,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  AdminSiteSettings,
  ArchiveDataset,
  AuditLogEntry,
  CommentNode,
  FlacRecording,
  FutureTaskLedgerItem,
  InstagramAuctionItem,
  PhotoPlate,
  PuckPageRecord,
  RememberedPlace,
  RuntimePostureSnapshot,
  SceneArtist,
  SceneChatMessage,
  ShowCalendarEvent,
  SubscriberCsvRow,
  TimelineEra,
  VideoTape,
} from '@/types/archive';
import {
  adminFetch,
  createBoundaryNavHandler,
  setAdminMemoryToken,
} from '@/lib/dal/adminClientSession';
import VideosFlacPanel from '@/components/admin/panels/VideosFlacPanel';
import PhotosArtistsPanel from '@/components/admin/panels/PhotosArtistsPanel';
import TimelineRememberedPanel from '@/components/admin/panels/TimelineRememberedPanel';
import CalendarAuctionsPanel from '@/components/admin/panels/CalendarAuctionsPanel';
import SubscribersSecurityPanel from '@/components/admin/panels/SubscribersSecurityPanel';

interface AdminManagerClientProps {
  initialData: ArchiveDataset & {
    storageDriver: 'hostinger-mysql' | 'preview-memory';
    runtimePosture?: RuntimePostureSnapshot;
    auditLogs?: AuditLogEntry[];
    auditTotal?: number;
  };
  onLocked?: () => void;
}

type ManagerTab = 'puck' | 'theme' | 'media' | 'timeline' | 'calendar' | 'auctions' | 'csv' | 'ledger';
type MediaSubSection = 'flac' | 'videos' | 'photos' | 'artists' | 'comments';

export default function AdminManagerClient({ initialData, onLocked }: AdminManagerClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ManagerTab>('puck');
  const [mediaSub, setMediaSub] = useState<MediaSubSection>('flac');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [siteSettings, setSiteSettings] = useState<AdminSiteSettings>(initialData.siteSettings);
  const [puckPages, setPuckPages] = useState<PuckPageRecord[]>(initialData.puckPages || []);
  const [videos, setVideos] = useState<VideoTape[]>(initialData.videos);
  const [audioTracks, setAudioTracks] = useState<FlacRecording[]>(initialData.audio);
  const [photos, setPhotos] = useState<PhotoPlate[]>(initialData.photos);
  const [artists, setArtists] = useState<SceneArtist[]>(initialData.artists);
  const [timeline, setTimeline] = useState<TimelineEra[]>(initialData.timeline);
  const [remembered, setRemembered] = useState<RememberedPlace[]>(initialData.remembered);
  const [calendarEvents, setCalendarEvents] = useState<ShowCalendarEvent[]>(initialData.calendar);
  const [auctions, setAuctions] = useState<InstagramAuctionItem[]>(initialData.auctions);
  const [commentsByItem, setCommentsByItem] = useState<Record<string, CommentNode[]>>(initialData.commentsByItem);
  const [sceneChat, setSceneChat] = useState<SceneChatMessage[]>(initialData.sceneChat || []);
  const [subscribers, setSubscribers] = useState<SubscriberCsvRow[]>(initialData.subscribers);
  const [futureTasks, setFutureTasks] = useState<FutureTaskLedgerItem[]>(initialData.futureTasks);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(initialData.auditLogs || []);
  const [auditTotal, setAuditTotal] = useState<number>(
    typeof initialData.auditTotal === 'number'
      ? initialData.auditTotal
      : (initialData.auditLogs || []).length
  );
  const [newZineTitle, setNewZineTitle] = useState('');
  const [newZineSlug, setNewZineSlug] = useState('');

  const showToast = (msg: string) => setToastMsg(msg);
  const syncAuditLogs = (maybeLogs?: unknown, maybeTotal?: unknown) => {
    if (Array.isArray(maybeLogs)) {
      setAuditLogs(maybeLogs as AuditLogEntry[]);
      if (typeof maybeTotal === 'number') {
        setAuditTotal(maybeTotal);
      } else {
        setAuditTotal((prev) => Math.max(prev, maybeLogs.length));
      }
    }
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', 'tea-carbon');
    if (siteSettings.defaultContrast === 'dark') {
      document.documentElement.setAttribute('data-contrast', 'dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.setAttribute('data-contrast', 'light');
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.classList.remove('dark');
    }
  }, [siteSettings.defaultContrast]);

  const postAdminAction = async (payload: Record<string, unknown>): Promise<Record<string, unknown>> => {
    try {
      const res = await adminFetch('/api/admin/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        setAdminMemoryToken(null);
        if (onLocked) onLocked();
        else router.push('/admin/login');
        return { ok: false, error: 'Session expired' };
      }
      return await res.json();
    } catch {
      showToast('Connection interrupted — please retry');
      return { ok: false, error: 'Connection interrupted' };
    }
  };

  const handleLogout = async () => {
    try {
      await adminFetch('/api/admin/auth', { method: 'DELETE' });
    } catch {
      // Clear local session posture even if network reset during logout
    }
    setAdminMemoryToken(null);
    onLocked?.();
    window.location.assign('/');
  };

  const handleSaveSiteSettings = async (patch: Partial<Omit<AdminSiteSettings, 'updatedAtIso'>>, label?: string) => {
    try {
      const data = await postAdminAction({ action: 'update-site-settings', ...patch });
      if (data.ok && data.siteSettings) {
        setSiteSettings(data.siteSettings as AdminSiteSettings);
        syncAuditLogs(data.auditLogs);
        showToast(label || 'Saved site configuration');
      }
    } catch {
      showToast('Could not save settings');
    }
  };

  const handleCreatePuckPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newZineTitle.trim() || !newZineSlug.trim()) return;
    try {
      const res = await adminFetch('/api/admin/puck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', title: newZineTitle.trim(), slug: newZineSlug.trim() }),
      });
      if (res.status === 401) {
        setAdminMemoryToken(null);
        if (onLocked) onLocked();
        else router.push('/admin/login');
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) return showToast(data.error || 'Could not create zine page');
      setPuckPages((prev) => [...prev, data.page]);
      setNewZineTitle('');
      setNewZineSlug('');
      showToast(`Created /p/${data.page.slug}`);
    } catch {
      showToast('Failed to create zine page');
    }
  };

  const handleDeleteOrClearPuck = async (slug: string, isSlot: boolean) => {
    try {
      const res = await adminFetch('/api/admin/puck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', slug }),
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.pages)) {
        setPuckPages(data.pages);
        showToast(isSlot ? `Cleared ${slug} blocks` : `Deleted /p/${slug}`);
      }
    } catch {
      showToast('Could not update Puck record');
    }
  };

  const totalCommentsCount = Object.values(commentsByItem).reduce((sum, list) => sum + list.length, 0);
  const calendarPublic = Boolean(siteSettings.calendarEnabled);
  const auctionsPublic = Boolean(siteSettings.auctionsEnabled);
  const navTabs: {
    id: ManagerTab;
    label: string;
    badge?: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'puck', label: `01. Visual Studio (${puckPages.length})`, Icon: LayoutGrid },
    { id: 'theme', label: '02. Theme & Config', Icon: Palette },
    { id: 'media', label: '03. Media CRUD', Icon: Music },
    { id: 'timeline', label: `04. Timeline & Places (${timeline.length + remembered.length})`, Icon: Compass },
    { id: 'calendar', label: `05. Calendar (${calendarEvents.length})`, badge: calendarPublic ? undefined : '[HIDDEN]', Icon: Calendar },
    { id: 'auctions', label: `06. Auctions (${auctions.length})`, badge: auctionsPublic ? undefined : '[HIDDEN]', Icon: Gavel },
    { id: 'csv', label: `07. Subscribers (${subscribers.length})`, Icon: Users },
    { id: 'ledger', label: `08. Cutover & Next Pass (${futureTasks.length})`, Icon: ClipboardList },
  ];

  return (
    <div className="min-h-screen pb-24">
      <div className="scroll-edge-top" aria-hidden="true" />
      <header className="masthead">
        <div className="brand-wrap">
          <CheckCircle2 className="w-4 h-4 text-[var(--green-sold)] shrink-0" />
          <h1 className="brand-title whitespace-nowrap">Greenville DIY · Admin</h1>
          <span className="font-mono text-[11px] text-[var(--ink-mono)] hidden sm:inline-flex items-center gap-1.5 tabular-nums">
            <span>·</span><Database className="w-3 h-3" />
            <span>{initialData.storageDriver === 'hostinger-mysql' ? 'Hostinger MySQL · 127.0.0.1' : `Port ${initialData.runtimePosture?.activePort || '3000'} · Demo Memory`}</span>
          </span>
        </div>
        <div className="top-bar-actions">
          <Link href="/" prefetch={false} onClick={createBoundaryNavHandler('/')} className="typo-action"><ArrowLeft className="w-3.5 h-3.5" /><span>Archive</span></Link>
          <span className="text-[var(--mute)] font-mono text-xs" aria-hidden="true">·</span>
          <button type="button" onClick={handleLogout} className="typo-action"><Lock className="w-3.5 h-3.5" /><span>Lock session</span></button>
        </div>
      </header>

      <main className="archive-fluid-shell pt-7">
        <nav aria-label="Manager Sections" className="admin-tab-strip mb-7">
          {navTabs.map(({ id, label, badge, Icon }) => (
            <button key={id} type="button" className={`admin-tab-btn ${activeTab === id ? 'active' : ''}`} onClick={() => setActiveTab(id)}>
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
              {badge && (
                <span className="font-mono text-[10px] opacity-75 ml-0.5">
                  {badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* ==================== 01. PUCK VISUAL STUDIO ==================== */}
        {activeTab === 'puck' && (
          <div className="flex flex-col gap-5 anim-in">
            <section className="content-panel p-5 sm:p-6 flex flex-col gap-4">
              <div>
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent)] m-0 mb-1">
                  Inline Archive Drop-Slots (Videos · Remembered · Auctions)
                </h2>
                <p className="text-xs text-[var(--mute)] m-0">
                  Drag custom banners, 2-column layouts, mixed-media flyers, or sandboxed HTML zines above archive tabs. Empty slots stay invisible to visitors.
                </p>
              </div>
              <div className="brutal-grid">
                {puckPages.filter((p) => p.isSlot).map((slot) => {
                  const count = slot.puckData?.content?.length || 0;
                  return (
                    <div key={slot.slug} className="arch-plate p-4 justify-between gap-3">
                      <div>
                        <div className="font-mono text-[11px] text-[var(--accent)] font-semibold">{slot.slug}</div>
                        <div className="text-sm font-bold mt-0.5">{slot.title}</div>
                        <div className="font-mono text-xs text-[var(--ink-mono)] mt-1 tabular-nums">
                          {count} {count === 1 ? 'block' : 'blocks'} active
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--grid-hairline)]">
                        <Link href={`/admin/editor/${encodeURIComponent(slot.slug)}`} prefetch={false} className="typo-action typo-action-accent">
                          <span>Open in Puck</span><ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                        {count > 0 && (
                          <button type="button" onClick={() => handleDeleteOrClearPuck(slot.slug, true)} className="typo-action typo-action-danger">
                            Clear slot
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="content-panel p-5 sm:p-6 flex flex-col gap-4">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent)] m-0">
                Create Standalone Zine / Landing Page (/p/[slug])
              </h2>
              <form onSubmit={handleCreatePuckPage} className="grid grid-cols-1 sm:grid-cols-12 items-end gap-3.5">
                <div className="field-group sm:col-span-5">
                  <label htmlFor="puck-zine-title" className="field-label">Zine Page Title</label>
                  <input
                    id="puck-zine-title"
                    type="text"
                    required
                    value={newZineTitle}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewZineTitle(val);
                      if (!newZineSlug) {
                        setNewZineSlug(val.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/(^-|-$)/g, ''));
                      }
                    }}
                    placeholder="e.g. Barn Winter Zine"
                    className="input-clean"
                  />
                </div>
                <div className="field-group sm:col-span-4">
                  <label htmlFor="puck-zine-slug" className="field-label">URL Slug (/p/...)</label>
                  <input
                    id="puck-zine-slug"
                    type="text"
                    required
                    value={newZineSlug}
                    onChange={(e) => setNewZineSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/(^-|-$)/g, ''))}
                    placeholder="e.g. barn-winter-zine"
                    className="input-clean font-mono"
                  />
                </div>
                <div className="sm:col-span-3 flex">
                  <button type="submit" className="btn-arch btn-cta-bright w-full py-2">
                    <Plus className="w-3.5 h-3.5" /><span>Create zine page</span>
                  </button>
                </div>
              </form>

              <div className="table-wrap">
                <table className="clean-table">
                  <thead>
                    <tr><th>Title</th><th>Public Route</th><th>Blocks</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {puckPages.filter((p) => !p.isSlot).map((p) => (
                      <tr key={p.slug}>
                        <td><strong>{p.title}</strong></td>
                        <td className="font-mono text-xs text-[var(--accent)]">/p/{p.slug}</td>
                        <td className="font-mono text-xs tabular-nums">{p.puckData?.content?.length || 0}</td>
                        <td>
                          <div className="inline-flex flex-wrap items-center gap-3">
                            <Link href={`/admin/editor/${encodeURIComponent(p.slug)}`} prefetch={false} className="typo-action typo-action-accent">
                              <span>Edit in Puck</span><ArrowUpRight className="w-3 h-3" />
                            </Link>
                            <span className="text-[var(--mute)]" aria-hidden="true">·</span>
                            <Link href={`/p/${p.slug}`} prefetch={false} target="_blank" rel="noopener noreferrer" className="typo-action">
                              <span>View</span><ArrowUpRight className="w-3 h-3" />
                            </Link>
                            <span className="text-[var(--mute)]" aria-hidden="true">·</span>
                            <button
                              type="button"
                              className="typo-action"
                              onClick={() => {
                                navigator.clipboard?.writeText(`${window.location.origin}/p/${p.slug}`);
                                showToast(`Copied /p/${p.slug}`);
                              }}
                            >
                              <Copy className="w-3 h-3" /><span>Copy URL</span>
                            </button>
                            <span className="text-[var(--mute)]" aria-hidden="true">·</span>
                            <button type="button" className="typo-action typo-action-danger" onClick={() => handleDeleteOrClearPuck(p.slug, false)}>
                              <Trash2 className="w-3 h-3" /><span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ==================== 02. THEME & SITE CONFIG ==================== */}
        {activeTab === 'theme' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 anim-in">
            <section className="content-panel p-6 flex flex-col justify-between gap-5">
              <div>
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent)] mb-1.5">
                  Default Site Polarity (Tea &amp; Carbon)
                </h2>
                <p className="text-xs text-[var(--mute)] mb-3.5">
                  Sets the initial surface posture for visitors arriving on the archive or standalone zines. Visitors can toggle Carbon Dark or Tea Green Light in the masthead.
                </p>
                <div className="flex flex-wrap items-center gap-3 mb-6 pb-5 border-b border-[var(--glass-border)]">
                  <button
                    type="button"
                    aria-pressed={siteSettings.defaultContrast === 'dark'}
                    className={`btn-mechanical ${siteSettings.defaultContrast === 'dark' ? 'active' : ''}`}
                    onClick={() =>
                      handleSaveSiteSettings(
                        { defaultContrast: 'dark' },
                        'Default polarity: Carbon Dark (#201D1D)'
                      )
                    }
                  >
                    Carbon dark · #201D1D
                  </button>
                  <button
                    type="button"
                    aria-pressed={siteSettings.defaultContrast === 'light'}
                    className={`btn-mechanical ${siteSettings.defaultContrast === 'light' ? 'active' : ''}`}
                    onClick={() =>
                      handleSaveSiteSettings(
                        { defaultContrast: 'light' },
                        'Default polarity: Tea Green Light (#DBEDBF)'
                      )
                    }
                  >
                    Tea green light · #DBEDBF
                  </button>
                </div>

                <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ink-primary)] m-0 mb-2.5">
                  Tea &amp; Carbon Design System Tokens
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                  {[
                    { hex: '#DBEDBF', name: 'Tea Green', role: 'Dark CTA / Light Ground' },
                    { hex: '#201D1D', name: 'Carbon Black', role: 'Dark Ground / Light Ink' },
                    { hex: '#1E555C', name: 'Dark Teal', role: 'Light CTA / Glass Rim' },
                    { hex: '#633F2C', name: 'Brown Bark', role: 'Warm Glass / Mono Meta' },
                  ].map((swatch) => (
                    <div
                      key={swatch.hex}
                      className="rounded-[var(--r-xs)] border border-[var(--glass-border)] p-2 bg-[var(--glass-pill)]"
                    >
                      <div
                        className="h-6 w-full rounded-[3px] border border-black/15 mb-1.5"
                        style={{ backgroundColor: swatch.hex }}
                        aria-hidden="true"
                      />
                      <div className="font-mono text-[10px] font-bold text-[var(--ink-primary)] tabular-nums">
                        {swatch.hex}
                      </div>
                      <div className="font-sans text-[11px] font-medium text-[var(--ink-body)]">
                        {swatch.name}
                      </div>
                      <div className="font-mono text-[9px] text-[var(--ink-mono)] leading-tight mt-0.5">
                        {swatch.role}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-xs">
                  <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--ink-mono)]">
                    Typography Stack:{' '}
                  </span>
                  <span className="font-sans text-[var(--ink-primary)]">
                    Syne · Noto Serif Thai · Plus Jakarta · Space Mono
                  </span>
                </div>
              </div>
            </section>

            <section className="content-panel p-6 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3.5">
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent)] m-0">
                  Curator Submission Mailboxes
                </h2>
                <div className="field-group">
                  <label htmlFor="cfg-archive-email" className="field-label">FLAC &amp; Scan Submissions Email</label>
                  <input id="cfg-archive-email" type="email" value={siteSettings.archiveSubmissionEmail} onChange={(e) => setSiteSettings((p) => ({ ...p, archiveSubmissionEmail: e.target.value }))} className="input-clean w-full" />
                </div>
                <div className="field-group">
                  <label htmlFor="cfg-calendar-email" className="field-label">Calendar Flyer Submissions Email</label>
                  <input id="cfg-calendar-email" type="email" value={siteSettings.calendarSubmissionEmail} onChange={(e) => setSiteSettings((p) => ({ ...p, calendarSubmissionEmail: e.target.value }))} className="input-clean w-full" />
                </div>
                <div className="field-group">
                  <label htmlFor="cfg-auction-email" className="field-label">Barter Market Auctions Email</label>
                  <input id="cfg-auction-email" type="email" value={siteSettings.auctionSubmissionEmail} onChange={(e) => setSiteSettings((p) => ({ ...p, auctionSubmissionEmail: e.target.value }))} className="input-clean w-full" />
                </div>
              </div>
              <button
                type="button"
                className="btn-arch btn-cta-bright mt-1"
                onClick={() =>
                  handleSaveSiteSettings({
                    archiveSubmissionEmail: siteSettings.archiveSubmissionEmail,
                    calendarSubmissionEmail: siteSettings.calendarSubmissionEmail,
                    auctionSubmissionEmail: siteSettings.auctionSubmissionEmail,
                  })
                }
              >
                Save mailbox routing
              </button>
            </section>

            {/* Public Feature Visibility Switches (Calendar & Auctions) */}
            <section className="content-panel p-6 md:col-span-2 flex flex-col gap-4">
              <div>
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent)] m-0 mb-1">
                  Public Archive Feature Visibility
                </h2>
                <p className="text-xs text-[var(--mute)] m-0">
                  Control whether Calendar and Barter Art Market Auctions are visible to visitors. Both remain fully editable in Admin tabs 05 &amp; 06 while hidden publicly.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="adaptive-row-wrap rounded-[var(--r-sm)] border border-[var(--separator)] bg-[var(--bg-elevated)] p-4">
                  <div className="adaptive-row gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-sm font-semibold text-[var(--ink-primary)]">
                          Show Calendar on public archive
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--ink-mono)]">
                          {calendarPublic && (
                            <span className="status-breathing-dot" aria-hidden="true" />
                          )}
                          <span>{calendarPublic ? '[PUBLIC]' : '[HIDDEN]'}</span>
                        </span>
                      </div>
                      <p className="text-xs text-[var(--mute)] m-0 leading-relaxed">
                        While hidden, Photos replaces Calendar in the mobile bottom bar and Calendar deep links fall back to Videos.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={calendarPublic}
                      aria-label="Toggle public Calendar visibility"
                      className="feature-toggle-switch shrink-0"
                      onClick={() =>
                        handleSaveSiteSettings(
                          { calendarEnabled: !calendarPublic },
                          !calendarPublic
                            ? 'Calendar is now live on the public archive'
                            : 'Calendar hidden from public visitors (still editable in Admin)'
                        )
                      }
                    >
                      <span className="feature-toggle-track">
                        <span className="feature-toggle-thumb" />
                      </span>
                    </button>
                  </div>
                </div>

                <div className="adaptive-row-wrap rounded-[var(--r-sm)] border border-[var(--separator)] bg-[var(--bg-elevated)] p-4">
                  <div className="adaptive-row gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-sm font-semibold text-[var(--ink-primary)]">
                          Show Auctions (BAM) on public archive
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--ink-mono)]">
                          {auctionsPublic && (
                            <span className="status-breathing-dot" aria-hidden="true" />
                          )}
                          <span>{auctionsPublic ? '[PUBLIC]' : '[HIDDEN]'}</span>
                        </span>
                      </div>
                      <p className="text-xs text-[var(--mute)] m-0 leading-relaxed">
                        While hidden, Barter Art Market auctions are omitted from public navigation and links while staying editable here.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={auctionsPublic}
                      aria-label="Toggle public Auctions visibility"
                      className="feature-toggle-switch shrink-0"
                      onClick={() =>
                        handleSaveSiteSettings(
                          { auctionsEnabled: !auctionsPublic },
                          !auctionsPublic
                            ? 'Auctions (BAM) are now live on the public archive'
                            : 'Auctions hidden from public visitors (still editable in Admin)'
                        )
                      }
                    >
                      <span className="feature-toggle-track">
                        <span className="feature-toggle-thumb" />
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ==================== 03. MEDIA & MODERATION CRUD ==================== */}
        {activeTab === 'media' && (
          <div className="flex flex-col gap-5 anim-in">
            <div className="admin-tab-strip">
              <button type="button" className={`admin-tab-btn ${mediaSub === 'flac' ? 'active' : ''}`} onClick={() => setMediaSub('flac')}>24-Bit FLAC Audio ({audioTracks.length})</button>
              <button type="button" className={`admin-tab-btn ${mediaSub === 'videos' ? 'active' : ''}`} onClick={() => setMediaSub('videos')}>Videos &amp; Chapters ({videos.length})</button>
              <button type="button" className={`admin-tab-btn ${mediaSub === 'photos' ? 'active' : ''}`} onClick={() => setMediaSub('photos')}>35mm Photo Plates ({photos.length})</button>
              <button type="button" className={`admin-tab-btn ${mediaSub === 'artists' ? 'active' : ''}`} onClick={() => setMediaSub('artists')}>Bands &amp; Artists ({artists.length})</button>
              <button type="button" className={`admin-tab-btn ${mediaSub === 'comments' ? 'active' : ''}`} onClick={() => setMediaSub('comments')}>Scene Notes &amp; Chat ({totalCommentsCount + sceneChat.length})</button>
            </div>

            {(mediaSub === 'flac' || mediaSub === 'videos') && (
              <VideosFlacPanel mode={mediaSub} videos={videos} setVideos={setVideos} audioTracks={audioTracks} setAudioTracks={setAudioTracks} postAdminAction={postAdminAction} syncAuditLogs={syncAuditLogs} showToast={showToast} />
            )}

            {(mediaSub === 'photos' || mediaSub === 'artists' || mediaSub === 'comments') && (
              <PhotosArtistsPanel mode={mediaSub} photos={photos} setPhotos={setPhotos} artists={artists} setArtists={setArtists} commentsByItem={commentsByItem} setCommentsByItem={setCommentsByItem} sceneChat={sceneChat} setSceneChat={setSceneChat} postAdminAction={postAdminAction} syncAuditLogs={syncAuditLogs} showToast={showToast} />
            )}
          </div>
        )}

        {activeTab === 'timeline' && (
          <TimelineRememberedPanel timeline={timeline} setTimeline={setTimeline} remembered={remembered} setRemembered={setRemembered} postAdminAction={postAdminAction} syncAuditLogs={syncAuditLogs} showToast={showToast} />
        )}

        {(activeTab === 'calendar' || activeTab === 'auctions') && (
          <CalendarAuctionsPanel
            mode={activeTab}
            calendarEvents={calendarEvents}
            setCalendarEvents={setCalendarEvents}
            auctions={auctions}
            setAuctions={setAuctions}
            calendarEnabled={calendarPublic}
            auctionsEnabled={auctionsPublic}
            onOpenVisibilityConfig={() => setActiveTab('theme')}
            postAdminAction={postAdminAction}
            syncAuditLogs={syncAuditLogs}
            showToast={showToast}
          />
        )}

        {(activeTab === 'csv' || activeTab === 'ledger') && (
          <SubscribersSecurityPanel
            mode={activeTab}
            storageDriver={initialData.storageDriver}
            runtimePosture={initialData.runtimePosture}
            subscribers={subscribers}
            setSubscribers={setSubscribers}
            futureTasks={futureTasks}
            setFutureTasks={setFutureTasks}
            auditLogs={auditLogs}
            setAuditLogs={setAuditLogs}
            auditTotal={auditTotal}
            setAuditTotal={setAuditTotal}
            postAdminAction={postAdminAction}
            syncAuditLogs={syncAuditLogs}
            showToast={showToast}
            onLocked={onLocked}
          />
        )}
      </main>

      {toastMsg && (
        <div role="status" className="fixed bottom-5 right-5 z-50 liquid-glass rounded-full px-4 py-2.5 font-mono text-xs font-semibold text-[var(--ink)]">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
