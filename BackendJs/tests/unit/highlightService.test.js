import { jest } from '@jest/globals';
import { detectHighlightClips } from '../../src/utils/highlightService.js';

describe('highlightService', () => {
  const sampleSegments = [
    { start: 0, end: 15, text: 'Intro discussion' },
    { start: 15, end: 45, text: 'Big insight about scaling Node.js workers' },
    { start: 45, end: 75, text: 'Security best practices for ffmpeg' }
  ];

  it('parses LLM JSON, clamps timestamps to sourceDurationSec, and sorts by viralScore', async () => {
    const mockClient = {
      chat: {
        completions: {
          create: jest.fn().mockResolvedValue({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    clips: [
                      {
                        title: 'FFmpeg Security',
                        summary: 'Never use shell: true',
                        viralScore: 88,
                        startTimeSec: 45,
                        endTimeSec: 999 // exceeds 75s sourceDurationSec
                      },
                      {
                        title: 'Scaling Workers',
                        summary: 'BullMQ pattern',
                        viralScore: 95,
                        startTimeSec: -5, // below 0
                        endTimeSec: 45
                      },
                      {
                        title: 'Too Short',
                        viralScore: 99,
                        startTimeSec: 10,
                        endTimeSec: 12 // < 5s, should be filtered out
                      }
                    ]
                  })
                }
              }
            ]
          })
        }
      }
    };

    const clips = await detectHighlightClips({
      segments: sampleSegments,
      title: 'Backend Deep Dive',
      sourceDurationSec: 75,
      targetClipDurationSec: 30,
      requestedClipCount: 2,
      client: mockClient
    });

    expect(clips).toHaveLength(2);
    expect(clips[0]).toMatchObject({
      title: 'Scaling Workers',
      viralScore: 95,
      startTimeSec: 0,
      endTimeSec: 45
    });
    expect(clips[1]).toMatchObject({
      title: 'FFmpeg Security',
      viralScore: 88,
      startTimeSec: 45,
      endTimeSec: 75
    });
  });

  it('throws on empty transcript', async () => {
    await expect(
      detectHighlightClips({ segments: [], client: {} })
    ).rejects.toThrow(/empty transcript/i);
  });
});
