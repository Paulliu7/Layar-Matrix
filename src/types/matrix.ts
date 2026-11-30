export type PlatformId =
  | 'youtube_shorts'
  | 'facebook_reels'
  | 'tiktok'
  | 'instagram_reels'
  | 'trends'
  | 'twitter_x'
  | 'other';

export interface ParsedLink {
  id: string;
  rawUrl: string;
  normalizedUrl: string;
  platform: PlatformId;
  platformLabel: string;
  contentId: string;
  author?: string;
  title?: string;
  thumbnailUrl?: string;
  supportsIframe: boolean;
  iframeHint?: string;
}

export type DistributionMode = 'cycle' | 'block' | 'shuffle';

export type PlaybackStrategy = 'paginated_auto' | 'virtual_budget' | 'click_to_play';

export type AspectMode = '9:16' | '16:9' | '1:1';

export type WorkspaceView = 'wall' | 'links' | 'distribution' | 'io';

export interface MatrixSettings {
  screenCount: number; // 100 to 10000
  columns: number; // 2 to 10
  pageSize: number; // 12, 24, 36, 48, 60, 100
  aspectMode: AspectMode;
  playbackStrategy: PlaybackStrategy;
  maxActiveIframes: number; // 6 to 48 safe browser cap
  globalMuted: boolean;
  globalAutoplay: boolean;
  autoPatrolSeconds: number; // 0 = off, 15, 30, 60
  autoRefreshSeconds: number; // 0 = off, 60, 180, 300
  distributionMode: DistributionMode;
  shuffleSeed: number;
}

export interface ScreenSlot {
  screenIndex: number; // 0-based (0 .. screenCount - 1)
  screenNumber: number; // 1-based (1 .. screenCount)
  link: ParsedLink | null;
  isOverride: boolean;
}
