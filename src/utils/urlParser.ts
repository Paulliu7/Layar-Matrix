import { DistributionMode, ParsedLink, PlatformId, ScreenSlot } from '../types/matrix';

export const MIN_SCREENS = 100;
export const MAX_SCREENS = 10000;

export const PLATFORM_META: Record<
  PlatformId,
  {
    label: string;
    shortLabel: string;
    accentHex: string;
    badgeTextClass: string;
    borderHoverClass: string;
  }
> = {
  youtube_shorts: {
    label: 'YouTube Shorts',
    shortLabel: 'YT Shorts',
    accentHex: '#EF4444',
    badgeTextClass: 'text-red-400',
    borderHoverClass: 'hover:border-red-500/40',
  },
  facebook_reels: {
    label: 'Facebook Reels',
    shortLabel: 'FB Reels',
    accentHex: '#3B82F6',
    badgeTextClass: 'text-blue-400',
    borderHoverClass: 'hover:border-blue-500/40',
  },
  tiktok: {
    label: 'TikTok Video',
    shortLabel: 'TikTok',
    accentHex: '#14B8A6',
    badgeTextClass: 'text-teal-400',
    borderHoverClass: 'hover:border-teal-500/40',
  },
  instagram_reels: {
    label: 'Instagram Reels',
    shortLabel: 'IG Reels',
    accentHex: '#EC4899',
    badgeTextClass: 'text-pink-400',
    borderHoverClass: 'hover:border-pink-500/40',
  },
  trends: {
    label: 'Trends',
    shortLabel: 'Trends',
    accentHex: '#F59E0B',
    badgeTextClass: 'text-amber-400',
    borderHoverClass: 'hover:border-amber-500/40',
  },
  twitter_x: {
    label: 'Twitter / X View',
    shortLabel: 'X View',
    accentHex: '#94A3B8',
    badgeTextClass: 'text-slate-300',
    borderHoverClass: 'hover:border-slate-500/40',
  },
  other: {
    label: 'Tautan Web',
    shortLabel: 'Web',
    accentHex: '#64748B',
    badgeTextClass: 'text-slate-400',
    borderHoverClass: 'hover:border-slate-600/40',
  },
};

function simpleHash(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function normalizeInputUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^(trend|trends):/i.test(trimmed)) {
    const query = trimmed.replace(/^(trend|trends):/i, '').trim();
    return `https://trends.google.com/trends/explore?q=${encodeURIComponent(query)}&geo=ID`;
  }
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function parseLinkUrl(rawInput: string, customTitle?: string): ParsedLink | null {
  const raw = rawInput.trim();
  if (!raw || raw.startsWith('#') || raw.startsWith('//')) return null;

  const normalizedUrl = normalizeInputUrl(raw);
  let urlObj: URL;
  try {
    urlObj = new URL(normalizedUrl);
  } catch {
    return null;
  }

  const host = urlObj.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  const path = urlObj.pathname;

  // 1. YouTube Shorts & YouTube Videos
  if (host === 'youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = path.split('/').filter(Boolean)[0] || '';
    } else if (path.startsWith('/shorts/')) {
      videoId = path.split('/')[2] || '';
    } else if (path.startsWith('/embed/')) {
      videoId = path.split('/')[2] || '';
    } else if (path.startsWith('/live/')) {
      videoId = path.split('/')[2] || '';
    } else {
      videoId = urlObj.searchParams.get('v') || '';
    }

    if (videoId) {
      return {
        id: `yt_${videoId}_${simpleHash(normalizedUrl)}`,
        rawUrl: raw,
        normalizedUrl,
        platform: 'youtube_shorts',
        platformLabel: PLATFORM_META.youtube_shorts.label,
        contentId: videoId,
        title: customTitle || `YouTube Shorts (${videoId})`,
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        supportsIframe: true,
      };
    }
  }

  // 2. Facebook Reels & Watch
  if (host === 'facebook.com' || host === 'fb.watch' || host === 'web.facebook.com') {
    const reelMatch =
      path.match(/\/reel\/([a-zA-Z0-9._-]+)/i) ||
      path.match(/\/reels\/([a-zA-Z0-9._-]+)/i) ||
      path.match(/\/share\/(?:r|v)\/([a-zA-Z0-9._-]+)/i);
    const videoMatch = path.match(/\/videos\/(\d+)/i);
    const watchId = urlObj.searchParams.get('v');
    const fbWatchId = host === 'fb.watch' ? path.split('/').filter(Boolean)[0] : '';
    const contentId = reelMatch?.[1] || videoMatch?.[1] || watchId || fbWatchId || simpleHash(normalizedUrl);

    return {
      id: `fb_${contentId}_${simpleHash(normalizedUrl)}`,
      rawUrl: raw,
      normalizedUrl,
      platform: 'facebook_reels',
      platformLabel: PLATFORM_META.facebook_reels.label,
      contentId,
      title: customTitle || `Facebook Reels (${contentId.slice(0, 12)})`,
      supportsIframe: true,
      iframeHint: host === 'fb.watch' ? 'Link fb.watch mungkin memerlukan pembukaan langsung jika redirect diblokir browser.' : undefined,
    };
  }

  // 3. TikTok Video
  if (host === 'tiktok.com' || host === 'vm.tiktok.com' || host === 'vt.tiktok.com') {
    const fullMatch = path.match(/\/@([^/]+)\/video\/(\d+)/i);
    const photoMatch = path.match(/\/@([^/]+)\/photo\/(\d+)/i);
    const shortCode = path.split('/').filter(Boolean).pop() || '';
    const videoId = fullMatch?.[2] || photoMatch?.[2] || (/^\d{15,22}$/.test(shortCode) ? shortCode : '');
    const author = fullMatch?.[1] || photoMatch?.[1];

    return {
      id: `tt_${videoId || shortCode}_${simpleHash(normalizedUrl)}`,
      rawUrl: raw,
      normalizedUrl,
      platform: 'tiktok',
      platformLabel: PLATFORM_META.tiktok.label,
      contentId: videoId || shortCode || 'tiktok',
      author: author ? `@${author}` : undefined,
      title: customTitle || (author ? `TikTok @${author}` : `TikTok (${shortCode})`),
      supportsIframe: Boolean(videoId),
      iframeHint: videoId
        ? undefined
        : 'Shortlink TikTok (vm/vt) tidak memiliki ID numerik. Gunakan URL lengkap @user/video/ID untuk pemutaran langsung.',
    };
  }

  // 4. Instagram Reels / Posts
  if (host === 'instagram.com' || host === 'instagr.am') {
    const igMatch = path.match(/\/(reel|reels|p|tv)\/([a-zA-Z0-9_-]+)/i);
    const kind = igMatch?.[1]?.toLowerCase() || 'reel';
    const shortcode = igMatch?.[2] || path.split('/').filter(Boolean)[0] || simpleHash(normalizedUrl);

    return {
      id: `ig_${shortcode}_${simpleHash(normalizedUrl)}`,
      rawUrl: raw,
      normalizedUrl,
      platform: 'instagram_reels',
      platformLabel: PLATFORM_META.instagram_reels.label,
      contentId: `${kind === 'p' ? 'p' : 'reel'}:${shortcode}`,
      title: customTitle || `Instagram Reels (${shortcode})`,
      supportsIframe: Boolean(igMatch?.[2]),
      iframeHint: igMatch?.[2] ? undefined : 'Gunakan URL lengkap instagram.com/reel/{kode}/',
    };
  }

  // 5. Google Trends
  if (host === 'trends.google.com' || host.endsWith('.trends.google.com')) {
    const q = urlObj.searchParams.get('q') || '';
    const geo = urlObj.searchParams.get('geo') || 'ID';
    const topicLabel = q ? `Trends: ${q} (${geo})` : `Google Trends (${geo})`;
    const isEmbedEndpoint = path.includes('/trends/embed/');

    return {
      id: `tr_${simpleHash(normalizedUrl)}`,
      rawUrl: raw,
      normalizedUrl,
      platform: 'trends',
      platformLabel: PLATFORM_META.trends.label,
      contentId: q || geo,
      title: customTitle || topicLabel,
      supportsIframe: isEmbedEndpoint || Boolean(q),
      iframeHint: isEmbedEndpoint
        ? undefined
        : 'Google Trends membatasi iframe penuh di sebagian browser; gunakan tombol Buka Tab jika tampilan diblokir CSP.',
    };
  }

  // 6. Twitter / X Video & View
  if (
    host === 'twitter.com' ||
    host === 'x.com' ||
    host === 'mobile.twitter.com' ||
    host === 'fxtwitter.com' ||
    host === 'vxtwitter.com'
  ) {
    const statusMatch = path.match(/\/([^/]+)\/status\/(\d+)/i);
    const iVideoMatch = path.match(/\/i\/videos\/tweet\/(\d+)/i);
    const iWebMatch = path.match(/\/i\/web\/status\/(\d+)/i);
    const author = statusMatch?.[1] && statusMatch[1] !== 'i' ? statusMatch[1] : undefined;
    const statusId = statusMatch?.[2] || iVideoMatch?.[1] || iWebMatch?.[1] || '';
    const isVideoPath = path.includes('/video/') || Boolean(iVideoMatch);

    return {
      id: `x_${statusId || simpleHash(normalizedUrl)}`,
      rawUrl: raw,
      normalizedUrl,
      platform: 'twitter_x',
      platformLabel: PLATFORM_META.twitter_x.label,
      contentId: statusId || path,
      author: author ? `@${author}` : undefined,
      title:
        customTitle ||
        (isVideoPath
          ? author
            ? `Twitter Video @${author}`
            : 'Twitter Video'
          : author
            ? `Post @${author}`
            : 'Twitter/X View'),
      supportsIframe: Boolean(statusId),
      iframeHint: statusId
        ? undefined
        : 'Gunakan URL status atau video Twitter/X (contoh: x.com/user/status/ID atau /video/1).',
    };
  }

  // 7. Generic Fallback URL
  return {
    id: `web_${simpleHash(normalizedUrl)}`,
    rawUrl: raw,
    normalizedUrl,
    platform: 'other',
    platformLabel: PLATFORM_META.other.label,
    contentId: host,
    title: customTitle || host,
    supportsIframe: true,
  };
}

export function buildEmbedUrl(
  link: ParsedLink,
  options: { autoplay: boolean; muted: boolean }
): string {
  const { autoplay, muted } = options;

  switch (link.platform) {
    case 'youtube_shorts': {
      const id = encodeURIComponent(link.contentId);
      return `https://www.youtube.com/embed/${id}?autoplay=${autoplay ? 1 : 0}&mute=${
        muted ? 1 : 0
      }&loop=1&playlist=${id}&playsinline=1&rel=0&modestbranding=1`;
    }
    case 'facebook_reels': {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        link.normalizedUrl
      )}&show_text=false&autoplay=${autoplay ? 'true' : 'false'}&muted=${muted ? 'true' : 'false'}`;
    }
    case 'tiktok': {
      return `https://www.tiktok.com/embed/v2/${encodeURIComponent(link.contentId)}?autoplay=${
        autoplay ? 1 : 0
      }`;
    }
    case 'instagram_reels': {
      const [kind, code] = link.contentId.includes(':')
        ? link.contentId.split(':')
        : ['reel', link.contentId];
      return `https://www.instagram.com/${kind}/${encodeURIComponent(code)}/embed/`;
    }
    case 'trends': {
      if (link.normalizedUrl.includes('/trends/embed/')) {
        return link.normalizedUrl;
      }
      const urlObj = new URL(link.normalizedUrl);
      const q = urlObj.searchParams.get('q') || 'viral';
      const geo = urlObj.searchParams.get('geo') || 'ID';
      const reqPayload = JSON.stringify({
        comparisonItem: [{ keyword: q, geo, time: 'now 7-d' }],
        category: 0,
        property: '',
      });
      return `https://trends.google.com/trends/embed/explore/TIMESERIES?req=${encodeURIComponent(
        reqPayload
      )}&tz=-420&hl=id`;
    }
    case 'twitter_x': {
      return `https://platform.twitter.com/embed/Tweet.html?id=${encodeURIComponent(
        link.contentId
      )}&theme=dark&dnt=true`;
    }
    default:
      return link.normalizedUrl;
  }
}

export function parseBulkUrls(text: string): {
  validLinks: ParsedLink[];
  invalidLines: string[];
} {
  const tokens = text
    .split(/[\n,\s]+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));

  const validLinks: ParsedLink[] = [];
  const invalidLines: string[] = [];

  for (const token of tokens) {
    const parsed = parseLinkUrl(token);
    if (parsed) {
      validLinks.push(parsed);
    } else {
      invalidLines.push(token);
    }
  }

  return { validLinks, invalidLines };
}

/**
 * Deterministic O(1) screen mapping across 100..10,000 screens without allocating 10,000 duplicate objects.
 */
export function resolveScreenSlot(
  screenIndex: number,
  screenCount: number,
  links: ParsedLink[],
  distributionMode: DistributionMode,
  overrides: Record<number, string>,
  shuffleSeed: number
): ScreenSlot {
  const screenNumber = screenIndex + 1;
  const overrideUrl = overrides[screenNumber];
  if (overrideUrl) {
    const parsedOverride = parseLinkUrl(overrideUrl);
    if (parsedOverride) {
      return {
        screenIndex,
        screenNumber,
        link: parsedOverride,
        isOverride: true,
      };
    }
  }

  if (links.length === 0) {
    return {
      screenIndex,
      screenNumber,
      link: null,
      isOverride: false,
    };
  }

  let mappedIndex = 0;
  if (distributionMode === 'cycle') {
    mappedIndex = screenIndex % links.length;
  } else if (distributionMode === 'block') {
    const blockSize = Math.max(1, Math.ceil(screenCount / links.length));
    mappedIndex = Math.min(links.length - 1, Math.floor(screenIndex / blockSize));
  } else {
    // Deterministic pseudo-random permutation per screen index & seed
    let x = ((screenIndex + 1) * 374761393 + shuffleSeed * 668265263) >>> 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
    x = (x ^ (x >>> 16)) >>> 0;
    mappedIndex = x % links.length;
  }

  return {
    screenIndex,
    screenNumber,
    link: links[mappedIndex],
    isOverride: false,
  };
}

export const STARTER_DEMO_URLS = [
  'https://www.youtube.com/shorts/aqz-KE-bpKQ',
  'https://www.youtube.com/shorts/LXb3EKWsInQ',
  'https://www.tiktok.com/@tiktok/video/7106594312292453675',
  'https://www.instagram.com/reel/C0x8nB1rA1Q/',
  'https://www.facebook.com/reel/10159843210984321',
  'https://x.com/NASA/status/1777389389838237700',
  'https://trends.google.com/trends/explore?q=Teknologi%20AI&geo=ID',
  'https://www.youtube.com/shorts/jNQXAC9IVRw',
];
