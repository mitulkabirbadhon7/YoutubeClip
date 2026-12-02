import { formatAssTimestamp, generateAssSubtitles } from '../../src/utils/subtitleGenerator.js';

describe('subtitleGenerator', () => {
  it('formats seconds into ASS H:MM:SS.cc timestamps', () => {
    expect(formatAssTimestamp(0)).toBe('0:00:00.00');
    expect(formatAssTimestamp(65.5)).toBe('0:01:05.50');
    expect(formatAssTimestamp(3661.25)).toBe('1:01:01.25');
  });

  it('generates relative .ass dialogues clamped to clip window and strips ASS braces', () => {
    const ass = generateAssSubtitles({
      clipStartSec: 10,
      clipEndSec: 40,
      quality: '1080p',
      preset: 'bold',
      segments: [
        { start: 0, end: 8, text: 'Before clip' },
        { start: 8, end: 14, text: 'Partially {overlapping} start' },
        { start: 15, end: 25, text: 'This is a longer line that should wrap cleanly onto two lines' },
        { start: 42, end: 50, text: 'After clip' }
      ]
    });

    expect(ass).toContain('PlayResX: 1080');
    expect(ass).toContain('PlayResY: 1920');
    expect(ass).not.toContain('Before clip');
    expect(ass).not.toContain('After clip');
    expect(ass).toContain('Dialogue: 0,0:00:00.00,0:00:04.00,Default,,0,0,0,,Partially overlapping start');
    expect(ass).toContain('Dialogue: 0,0:00:05.00,0:00:15.00,Default,,0,0,0,,');
    expect(ass).toContain('\\N');
  });
});
