import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { jest } from '@jest/globals';
import { transcribeAudioFile } from '../../src/utils/transcriptionService.js';

describe('transcriptionService', () => {
  let tmpDir;
  let audioPath;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ytclip-stt-'));
    audioPath = path.join(tmpDir, 'audio.mp3');
    await fs.writeFile(audioPath, 'fake-audio');
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('normalizes Whisper segments and filters empty or zero-length entries', async () => {
    const mockClient = {
      audio: {
        transcriptions: {
          create: jest.fn().mockResolvedValue({
            segments: [
              { start: 0, end: 4.5, text: '  Welcome to the show  ' },
              { start: 5, end: 5, text: 'Zero length' },
              { start: 6, end: 9, text: '   ' },
              { start: 9.2, end: 14.8, text: 'Here is the key takeaway.' }
            ]
          })
        }
      }
    };

    const result = await transcribeAudioFile(audioPath, { client: mockClient });

    expect(mockClient.audio.transcriptions.create).toHaveBeenCalledTimes(1);
    expect(result).toEqual([
      { start: 0, end: 4.5, text: 'Welcome to the show' },
      { start: 9.2, end: 14.8, text: 'Here is the key takeaway.' }
    ]);
  });
});
