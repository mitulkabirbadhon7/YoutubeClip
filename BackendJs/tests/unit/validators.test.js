import {
  parseAndCanonicalizeYouTubeUrl,
  submitVideoSchema,
  listVideosQuerySchema
} from '../../src/utils/validators.js';

describe('YouTube URL Validator & Canonicalizer', () => {
  it('canonicalizes standard watch, short youtu.be, mobile, and shorts URLs', () => {
    expect(
      parseAndCanonicalizeYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s')
    ).toEqual({
      youtubeVideoId: 'dQw4w9WgXcQ',
      youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
    });

    expect(parseAndCanonicalizeYouTubeUrl('https://youtu.be/dQw4w9WgXcQ?si=abc')).toEqual({
      youtubeVideoId: 'dQw4w9WgXcQ',
      youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
    });

    expect(parseAndCanonicalizeYouTubeUrl('https://m.youtube.com/shorts/dQw4w9WgXcQ')).toEqual({
      youtubeVideoId: 'dQw4w9WgXcQ',
      youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
    });
  });

  it('rejects non-YouTube domains (SSRF) and shell injection payloads', () => {
    const badUrls = [
      'http://169.254.169.254/latest/meta-data/',
      'http://localhost:6379/watch?v=dQw4w9WgXcQ',
      'https://evil.com/watch?v=dQw4w9WgXcQ',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ;rm -rf /',
      'https://www.youtube.com/watch?v=$(whoami)',
      'https://www.youtube.com/watch?v=short',
      'ftp://www.youtube.com/watch?v=dQw4w9WgXcQ',
      ''
    ];

    for (const url of badUrls) {
      expect(parseAndCanonicalizeYouTubeUrl(url)).toBeNull();
    }
  });
});

describe('submitVideoSchema & listVideosQuerySchema', () => {
  it('validates valid video submission payload with defaults', () => {
    const parsed = submitVideoSchema.parse({
      youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
      targetClipDurationSec: 30
    });

    expect(parsed).toEqual({
      youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
      targetClipDurationSec: 30,
      targetQuality: '720p',
      requestedClipCount: 3,
      subtitlePreset: 'default'
    });
  });

  it('rejects invalid duration, quality, and clip count', () => {
    const res = submitVideoSchema.safeParse({
      youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
      targetClipDurationSec: 999,
      targetQuality: '4k',
      requestedClipCount: 20
    });
    expect(res.success).toBe(false);
  });

  it('parses pagination query defaults and bounds', () => {
    expect(listVideosQuerySchema.parse({})).toEqual({ page: 1, limit: 10 });
    expect(listVideosQuerySchema.safeParse({ limit: 100 }).success).toBe(false);
  });
});
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
