import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MatrixSettings,
  ParsedLink,
  PlatformId,
  ScreenSlot,
  WorkspaceView,
} from './types/matrix';
import {
  MAX_SCREENS,
  MIN_SCREENS,
  parseBulkUrls,
  resolveScreenSlot,
  STARTER_DEMO_URLS,
} from './utils/urlParser';
import { TopBar } from './components/TopBar';
import { ControlSidebar } from './components/ControlSidebar';
import { ScreenWall } from './components/ScreenWall';
import { BulkLinksView } from './components/BulkLinksView';
import { DistributionView } from './components/DistributionView';
import { ImportExportView } from './components/ImportExportView';
import { SpotlightModal } from './components/SpotlightModal';
import { EditScreenModal } from './components/EditScreenModal';
import { QuickPasteModal } from './components/QuickPasteModal';

const STORAGE_KEY = 'layarmatrix_workspace_v1';

const DEFAULT_SETTINGS: MatrixSettings = {
  screenCount: 100,
  columns: 4,
  pageSize: 24,
  aspectMode: '9:16',
  playbackStrategy: 'paginated_auto',
  maxActiveIframes: 12,
  globalMuted: true,
  globalAutoplay: false,
  autoPatrolSeconds: 0,
  autoRefreshSeconds: 0,
  distributionMode: 'cycle',
  shuffleSeed: 42,
};

interface PersistedWorkspace {
  settings: MatrixSettings;
  urls: string[];
  overrides: Record<number, string>;
  deletedScreenNumbers?: number[];
}

function loadInitialWorkspace(): {
  settings: MatrixSettings;
  links: ParsedLink[];
  overrides: Record<number, string>;
  deletedScreenNumbers: number[];
} {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
      const mergedSettings: MatrixSettings = {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
        screenCount: Math.max(
          MIN_SCREENS,
          Math.min(MAX_SCREENS, parsed.settings?.screenCount ?? DEFAULT_SETTINGS.screenCount)
        ),
      };
      const urls = Array.isArray(parsed.urls) ? parsed.urls : STARTER_DEMO_URLS;
      const { validLinks } = parseBulkUrls(urls.join('\n'));
      return {
        settings: mergedSettings,
        links: validLinks,
        overrides: parsed.overrides || {},
        deletedScreenNumbers: Array.isArray(parsed.deletedScreenNumbers)
          ? parsed.deletedScreenNumbers
          : [],
      };
    }
  } catch {
    // Fallback cleanly to defaults
  }

  const { validLinks } = parseBulkUrls(STARTER_DEMO_URLS.join('\n'));
  return {
    settings: DEFAULT_SETTINGS,
    links: validLinks,
    overrides: {},
    deletedScreenNumbers: [],
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialWorkspace(), []);

  const [settings, setSettings] = useState<MatrixSettings>(initial.settings);
  const [links, setLinks] = useState<ParsedLink[]>(initial.links);
  const [overrides, setOverrides] = useState<Record<number, string>>(initial.overrides);
  const [deletedScreens, setDeletedScreens] = useState<Set<number>>(
    () => new Set(initial.deletedScreenNumbers)
  );

  const [activeView, setActiveView] = useState<WorkspaceView>('wall');
  const [platformFilter, setPlatformFilter] = useState<PlatformId | 'all'>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isQuickPasteOpen, setIsQuickPasteOpen] = useState(false);

  const [activeScreens, setActiveScreens] = useState<Set<number>>(() => {
    if (initial.settings.playbackStrategy !== 'paginated_auto') return new Set();
    const initialSet = new Set<number>();
    const count = Math.min(initial.settings.maxActiveIframes, initial.settings.pageSize);
    for (let n = 1; n <= count; n++) initialSet.add(n);
    return initialSet;
  });

  const [globalReloadNonce, setGlobalReloadNonce] = useState(0);
  const [spotlightScreenNum, setSpotlightScreenNum] = useState<number | null>(null);
  const [editingSlot, setEditingSlot] = useState<ScreenSlot | null>(null);

  // Persist workspace to localStorage
  useEffect(() => {
    try {
      const payload: PersistedWorkspace = {
        settings,
        urls: links.map((l) => l.normalizedUrl),
        overrides,
        deletedScreenNumbers: Array.from(deletedScreens),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [settings, links, overrides, deletedScreens]);

  // Compute platform counts across all active (non-deleted) screens
  const platformCounts = useMemo(() => {
    const counts: Record<PlatformId, number> = {
      youtube_shorts: 0,
      facebook_reels: 0,
      tiktok: 0,
      instagram_reels: 0,
      trends: 0,
      twitter_x: 0,
      other: 0,
    };
    for (let i = 0; i < settings.screenCount; i++) {
      if (deletedScreens.has(i + 1)) continue;
      const slot = resolveScreenSlot(
        i,
        settings.screenCount,
        links,
        settings.distributionMode,
        overrides,
        settings.shuffleSeed
      );
      if (slot.link) {
        counts[slot.link.platform] += 1;
      }
    }
    return counts;
  }, [
    settings.screenCount,
    settings.distributionMode,
    settings.shuffleSeed,
    links,
    overrides,
    deletedScreens,
  ]);

  const updateSettings = useCallback((partial: Partial<MatrixSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      if (partial.screenCount !== undefined) {
        next.screenCount = Math.max(MIN_SCREENS, Math.min(MAX_SCREENS, partial.screenCount));
      }
      if (partial.playbackStrategy === 'click_to_play') {
        setActiveScreens(new Set());
      }
      return next;
    });
    if (partial.pageSize !== undefined || partial.screenCount !== undefined) {
      setCurrentPage(1);
    }
  }, []);

  // Sync active iframes when navigating pages in paginated_auto mode
  const handleChangePage = useCallback(
    (nextPage: number) => {
      setCurrentPage(nextPage);
      if (settings.playbackStrategy === 'paginated_auto') {
        const startScreen = (nextPage - 1) * settings.pageSize + 1;
        const endScreen = Math.min(settings.screenCount, startScreen + settings.pageSize - 1);
        const cap = Math.min(settings.maxActiveIframes, endScreen - startScreen + 1);
        const nextSet = new Set<number>();
        for (let i = 0; i < cap; i++) {
          nextSet.add(startScreen + i);
        }
        setActiveScreens(nextSet);
      }
    },
    [settings.playbackStrategy, settings.pageSize, settings.screenCount, settings.maxActiveIframes]
  );

  // Auto-patrol page rotation timer
  useEffect(() => {
    if (!settings.autoPatrolSeconds || activeView !== 'wall') return;
    const totalPages = Math.max(1, Math.ceil(settings.screenCount / settings.pageSize));
    const timer = window.setInterval(() => {
      setCurrentPage((prev) => {
        const next = prev >= totalPages ? 1 : prev + 1;
        if (settings.playbackStrategy === 'paginated_auto') {
          const startScreen = (next - 1) * settings.pageSize + 1;
          const cap = Math.min(settings.maxActiveIframes, settings.pageSize);
          const nextSet = new Set<number>();
          for (let i = 0; i < cap; i++) {
            if (startScreen + i <= settings.screenCount) {
              nextSet.add(startScreen + i);
            }
          }
          setActiveScreens(nextSet);
        }
        return next;
      });
    }, settings.autoPatrolSeconds * 1000);

    return () => window.clearInterval(timer);
  }, [
    settings.autoPatrolSeconds,
    settings.screenCount,
    settings.pageSize,
    settings.playbackStrategy,
    settings.maxActiveIframes,
    activeView,
  ]);

  // Auto-refresh active players timer
  useEffect(() => {
    if (!settings.autoRefreshSeconds) return;
    const timer = window.setInterval(() => {
      setGlobalReloadNonce((n) => n + 1);
    }, settings.autoRefreshSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [settings.autoRefreshSeconds]);

  const handleToggleIframe = useCallback(
    (screenNumber: number) => {
      setActiveScreens((prev) => {
        const next = new Set(prev);
        if (next.has(screenNumber)) {
          next.delete(screenNumber);
          return next;
        }
        // Enforce safe concurrent iframe cap by evicting oldest entry if needed
        if (next.size >= settings.maxActiveIframes) {
          const oldest = next.values().next().value;
          if (oldest !== undefined) next.delete(oldest);
        }
        next.add(screenNumber);
        return next;
      });
    },
    [settings.maxActiveIframes]
  );

  const handleActivatePage = useCallback(
    (screenNumbers: number[]) => {
      const next = new Set<number>();
      const limit = Math.min(settings.maxActiveIframes, screenNumbers.length);
      for (let i = 0; i < limit; i++) {
        next.add(screenNumbers[i]);
      }
      setActiveScreens(next);
    },
    [settings.maxActiveIframes]
  );

  const handleDeactivateAll = useCallback(() => {
    setActiveScreens(new Set());
  }, []);

  const handleAddLinks = useCallback(
    (newLinks: ParsedLink[], replace: boolean) => {
      setLinks((prev) => (replace ? newLinks : [...prev, ...newLinks]));
      if (replace) {
        setOverrides({});
        setDeletedScreens(new Set());
        setPlatformFilter('all');
        setCurrentPage(1);
        if (settings.playbackStrategy === 'paginated_auto') {
          const cap = Math.min(settings.maxActiveIframes, settings.pageSize, settings.screenCount);
          const nextSet = new Set<number>();
          for (let i = 1; i <= cap; i++) nextSet.add(i);
          setActiveScreens(nextSet);
        }
      }
    },
    [settings.playbackStrategy, settings.maxActiveIframes, settings.pageSize, settings.screenCount]
  );

  const handleDeleteScreen = useCallback((screenNumber: number) => {
    setDeletedScreens((prev) => {
      const next = new Set(prev);
      next.add(screenNumber);
      return next;
    });
    setActiveScreens((prev) => {
      if (!prev.has(screenNumber)) return prev;
      const next = new Set(prev);
      next.delete(screenNumber);
      return next;
    });
    setOverrides((prev) => {
      if (!(screenNumber in prev)) return prev;
      const next = { ...prev };
      delete next[screenNumber];
      return next;
    });
  }, []);

  const handleDeleteScreensBulk = useCallback((screenNumbers: number[]) => {
    if (screenNumbers.length === 0) return;
    setDeletedScreens((prev) => {
      const next = new Set(prev);
      for (const n of screenNumbers) next.add(n);
      return next;
    });
    setActiveScreens((prev) => {
      const next = new Set(prev);
      for (const n of screenNumbers) next.delete(n);
      return next;
    });
  }, []);

  const handleRestoreDeletedScreens = useCallback(() => {
    setDeletedScreens(new Set());
  }, []);

  const handleClearAllOpenScreens = useCallback(() => {
    setLinks([]);
    setOverrides({});
    setDeletedScreens(new Set());
    setActiveScreens(new Set());
    setCurrentPage(1);
  }, []);

  const handleRemoveLink = useCallback((id: string) => {
    setLinks((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearLinks = useCallback(() => {
    setLinks([]);
    setActiveScreens(new Set());
  }, []);

  const handleSaveOverride = useCallback((screenNumber: number, url: string) => {
    setOverrides((prev) => ({ ...prev, [screenNumber]: url }));
  }, []);

  const handleClearOverride = useCallback((screenNumber: number) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[screenNumber];
      return next;
    });
  }, []);

  const handleAssignRangeOverride = useCallback(
    (startScreen: number, endScreen: number, url: string) => {
      setOverrides((prev) => {
        const next = { ...prev };
        for (let s = startScreen; s <= endScreen; s++) {
          next[s] = url;
        }
        return next;
      });
    },
    []
  );

  const handleClearAllOverrides = useCallback(() => {
    setOverrides({});
  }, []);

  const handleImportWorkspace = useCallback(
    (data: {
      settings?: Partial<MatrixSettings>;
      urls: string[];
      overrides?: Record<number, string>;
    }) => {
      const { validLinks } = parseBulkUrls(data.urls.join('\n'));
      setLinks(validLinks);
      if (data.settings) {
        updateSettings(data.settings);
      }
      setOverrides(data.overrides || {});
      setCurrentPage(1);
    },
    [updateSettings]
  );

  const handleResetDefaults = useCallback(() => {
    const { validLinks } = parseBulkUrls(STARTER_DEMO_URLS.join('\n'));
    setSettings(DEFAULT_SETTINGS);
    setLinks(validLinks);
    setOverrides({});
    setDeletedScreens(new Set());
    setPlatformFilter('all');
    setCurrentPage(1);
  }, []);

  const spotlightSlot = useMemo(() => {
    if (spotlightScreenNum === null) return null;
    return resolveScreenSlot(
      spotlightScreenNum - 1,
      settings.screenCount,
      links,
      settings.distributionMode,
      overrides,
      settings.shuffleSeed
    );
  }, [
    spotlightScreenNum,
    settings.screenCount,
    settings.distributionMode,
    settings.shuffleSeed,
    links,
    overrides,
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17] text-slate-100">
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenQuickAdd={() => setIsQuickPasteOpen(true)}
        onToggleMobileSidebar={() => setIsMobileSidebarOpen((v) => !v)}
      />

      <div className="flex flex-1 min-h-0">
        <ControlSidebar
          settings={settings}
          onUpdateSettings={updateSettings}
          platformFilter={platformFilter}
          onChangePlatformFilter={(filter) => {
            setPlatformFilter(filter);
            setCurrentPage(1);
            setActiveView('wall');
          }}
          platformCounts={platformCounts}
          activeView={activeView}
          onChangeView={setActiveView}
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        <main className="flex-1 min-w-0">
          {activeView === 'wall' && (
            <ScreenWall
              settings={settings}
              links={links}
              overrides={overrides}
              deletedScreens={deletedScreens}
              platformFilter={platformFilter}
              currentPage={currentPage}
              onChangePage={handleChangePage}
              activeScreens={activeScreens}
              onToggleIframe={handleToggleIframe}
              onActivatePage={handleActivatePage}
              onDeactivateAll={handleDeactivateAll}
              onDeleteScreen={handleDeleteScreen}
              onDeleteScreensBulk={handleDeleteScreensBulk}
              onRestoreDeletedScreens={handleRestoreDeletedScreens}
              onClearAllOpenScreens={handleClearAllOpenScreens}
              globalReloadNonce={globalReloadNonce}
              onTriggerGlobalReload={() => setGlobalReloadNonce((n) => n + 1)}
              onOpenSpotlight={(slot) => setSpotlightScreenNum(slot.screenNumber)}
              onEditScreen={(slot) => setEditingSlot(slot)}
              onOpenQuickAdd={() => setIsQuickPasteOpen(true)}
              onQuickAddLinks={(newLinks, replace) => {
                handleAddLinks(newLinks, replace);
                setCurrentPage(1);
              }}
              onChangeScreenCount={(count) => updateSettings({ screenCount: count })}
            />
          )}

          {activeView === 'links' && (
            <BulkLinksView
              links={links}
              screenCount={settings.screenCount}
              onAddLinks={handleAddLinks}
              onRemoveLink={handleRemoveLink}
              onClearLinks={handleClearLinks}
              onBackToWall={() => setActiveView('wall')}
            />
          )}

          {activeView === 'distribution' && (
            <DistributionView
              settings={settings}
              links={links}
              overrides={overrides}
              onUpdateSettings={updateSettings}
              onAssignRangeOverride={handleAssignRangeOverride}
              onClearOverride={handleClearOverride}
              onClearAllOverrides={handleClearAllOverrides}
            />
          )}

          {activeView === 'io' && (
            <ImportExportView
              settings={settings}
              links={links}
              overrides={overrides}
              onImportWorkspace={handleImportWorkspace}
              onResetDefaults={handleResetDefaults}
            />
          )}
        </main>
      </div>

      <SpotlightModal
        slot={spotlightSlot}
        screenCount={settings.screenCount}
        globalMuted={settings.globalMuted}
        onClose={() => setSpotlightScreenNum(null)}
        onNavigateScreen={(num) => setSpotlightScreenNum(num)}
        onDeleteScreen={handleDeleteScreen}
      />

      <EditScreenModal
        slot={editingSlot}
        onClose={() => setEditingSlot(null)}
        onSaveOverride={handleSaveOverride}
        onClearOverride={handleClearOverride}
      />

      <QuickPasteModal
        isOpen={isQuickPasteOpen}
        screenCount={settings.screenCount}
        onChangeScreenCount={(count) => updateSettings({ screenCount: count })}
        onClose={() => setIsQuickPasteOpen(false)}
        onApplyLinks={(newLinks, replace) => {
          handleAddLinks(newLinks, replace);
          setActiveView('wall');
          setCurrentPage(1);
        }}
      />
    </div>
  );
}
