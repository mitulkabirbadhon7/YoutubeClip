import { z } from 'zod';
import {
  ALLOWED_CLIP_DURATIONS_SEC,
  ALLOWED_QUALITIES,
  ALLOWED_SUBTITLE_PRESETS,
  MAX_CLIPS_PER_VIDEO,
  VIDEO_STATUS
} from '../constants.js';

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'm.youtube.com',
  'youtu.be'
]);

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

// Parse, validate, and canonicalize a YouTube URL to prevent SSRF and command injection
export function parseAndCanonicalizeYouTubeUrl(rawUrl) {
  if (typeof rawUrl !== 'string') {
    return null;
  }

  const trimmed = rawUrl.trim();
  // Reject whitespace or shell metacharacters early (allow '&' for query params)
  if (!trimmed || /[\s"'`$;|<>\\]/.test(trimmed)) {
    return null;
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  // Extract 11-char video ID from youtu.be/<id>, /watch?v=<id>, or /shorts/<id>
  let videoId = null;
  if (host === 'youtu.be') {
    const segments = parsed.pathname.split('/').filter(Boolean);
    videoId = segments[0] || null;
  } else if (parsed.pathname === '/watch') {
    videoId = parsed.searchParams.get('v');
  } else if (parsed.pathname.startsWith('/shorts/')) {
    const segments = parsed.pathname.split('/').filter(Boolean);
    videoId = segments[1] || null;
  }

  if (!videoId || !YOUTUBE_ID_REGEX.test(videoId)) {
    return null;
  }

  // Discard raw user URL and return safe canonical URL
  return {
    youtubeVideoId: videoId,
    youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`
  };
}

// Validate POST /api/v1/videos payload
export const submitVideoSchema = z.object({
  youtubeUrl: z
    .string()
    .trim()
    .min(1, 'YouTube URL is required')
    .refine((val) => parseAndCanonicalizeYouTubeUrl(val) !== null, {
      message: 'Must be a valid public YouTube video URL'
    }),
  targetClipDurationSec: z.coerce
    .number()
    .int()
    .refine((val) => ALLOWED_CLIP_DURATIONS_SEC.includes(val), {
      message: `Clip duration must be one of: ${ALLOWED_CLIP_DURATIONS_SEC.join(', ')}`
    }),
  targetQuality: z.enum(ALLOWED_QUALITIES).default('720p'),
  requestedClipCount: z.coerce
    .number()
    .int()
    .min(1, 'Must request at least 1 clip')
    .max(MAX_CLIPS_PER_VIDEO, `Cannot request more than ${MAX_CLIPS_PER_VIDEO} clips`)
    .default(3),
  subtitlePreset: z.enum(ALLOWED_SUBTITLE_PRESETS).default('default')
});

// Validate GET /api/v1/videos query parameters
export const listVideosQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(Object.values(VIDEO_STATUS)).optional()
});

// Validate MongoDB ObjectId route params
export const videoIdParamSchema = z.object({
  videoId: z.string().regex(OBJECT_ID_REGEX, 'Invalid videoId')
});

export const clipIdParamSchema = z.object({
  videoId: z.string().regex(OBJECT_ID_REGEX, 'Invalid videoId'),
  clipId: z.string().regex(OBJECT_ID_REGEX, 'Invalid clipId')
});
