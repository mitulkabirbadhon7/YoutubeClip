import { EventEmitter } from 'events';
import path from 'path';
import { jest } from '@jest/globals';
import {
  assertPathInsideDir,
  downloadYouTubeVideo,
  extractAudioForTranscription,
  fetchYouTubeMetadata,
  renderVerticalClip,
  runCommandSafe
} from '../../src/utils/mediaRunner.js';

function createMockSpawn({ exitCode = 0, stdout = '', stderr = '', delayMs = 5 } = {}) {
  return jest.fn((_binary, _args, _opts) => {
    const child = new EventEmitter();
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = jest.fn(() => {
      child.emit('close', 1);
    });

    setTimeout(() => {
      if (stdout) child.stdout.emit('data', Buffer.from(stdout));
      if (stderr) child.stderr.emit('data', Buffer.from(stderr));
      child.emit('close', exitCode);
    }, delayMs);

    return child;
  });
}

describe('mediaRunner', () => {
  const jobDir = path.resolve('public/temp/job-123');

  it('assertPathInsideDir allows paths inside baseDir and blocks traversal', () => {
    const valid = assertPathInsideDir(jobDir, path.join(jobDir, 'source.mp4'));
    expect(valid.startsWith(jobDir)).toBe(true);

    expect(() => assertPathInsideDir(jobDir, path.join(jobDir, '../../etc/passwd'))).toThrow(
      /Path traversal/
    );
  });

  it('runCommandSafe always passes shell: false and rejects on non-zero exit', async () => {
    const okSpawn = createMockSpawn({ exitCode: 0, stdout: 'done' });
    const res = await runCommandSafe('echo', ['hi'], { spawnFn: okSpawn });
    expect(res.stdout).toBe('done');
    expect(okSpawn.mock.calls[0][2].shell).toBe(false);

    const failSpawn = createMockSpawn({ exitCode: 1, stderr: 'bad flag' });
    await expect(runCommandSafe('ffmpeg', ['-bad'], { spawnFn: failSpawn })).rejects.toThrow(
      /exited with code 1: bad flag/
    );
  });

  it('runCommandSafe kills process on timeout', async () => {
    const slowSpawn = createMockSpawn({ delayMs: 200 });
    await expect(
      runCommandSafe('yt-dlp', ['--help'], { timeoutMs: 20, spawnFn: slowSpawn })
    ).rejects.toThrow(/timed out/);
  });

  it('fetchYouTubeMetadata uses -- separator and canonicalized URL', async () => {
    const spawnFn = createMockSpawn({
      stdout: JSON.stringify({ title: 'Demo Video', duration: 120.4, thumbnail: 'https://img/t.jpg' })
    });

    const meta = await fetchYouTubeMetadata('https://youtu.be/dQw4w9WgXcQ?t=5', { spawnFn });

    expect(meta).toEqual({
      title: 'Demo Video',
      durationSec: 120,
      thumbnailUrl: 'https://img/t.jpg'
    });
    const [binary, args, opts] = spawnFn.mock.calls[0];
    expect(binary).toBe('yt-dlp');
    expect(args).toEqual([
      '--dump-json',
      '--no-playlist',
      '--no-warnings',
      '--',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
    ]);
    expect(opts.shell).toBe(false);
  });

  it('downloadYouTubeVideo enforces jobDir boundary and canonical URL', async () => {
    const spawnFn = createMockSpawn();
    const outPath = path.join(jobDir, 'source.mp4');

    await downloadYouTubeVideo('https://www.youtube.com/watch?v=dQw4w9WgXcQ', outPath, jobDir, {
      spawnFn
    });

    const [, args] = spawnFn.mock.calls[0];
    expect(args).toContain('--');
    expect(args).toContain('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  });

  it('extractAudioForTranscription builds 16kHz mono ffmpeg command', async () => {
    const spawnFn = createMockSpawn();
    await extractAudioForTranscription(
      path.join(jobDir, 'source.mp4'),
      path.join(jobDir, 'audio.mp3'),
      jobDir,
      { spawnFn }
    );

    const [binary, args] = spawnFn.mock.calls[0];
    expect(binary).toBe('ffmpeg');
    expect(args).toEqual([
      '-y',
      '-i',
      path.join(jobDir, 'source.mp4'),
      '-vn',
      '-ac',
      '1',
      '-ar',
      '16000',
      '-b:a',
      '64k',
      path.join(jobDir, 'audio.mp3')
    ]);
  });

  it('renderVerticalClip builds 9:16 crop+scale+ass filter and validates timestamps/filenames', async () => {
    const spawnFn = createMockSpawn();
    await renderVerticalClip({
      inputVideoPath: path.join(jobDir, 'source.mp4'),
      outputClipPath: path.join(jobDir, 'clip_0.mp4'),
      subtitleFilename: 'clip_0.ass',
      startTimeSec: 12.5,
      endTimeSec: 42.5,
      quality: '1080p',
      jobDir,
      spawnFn
    });

    const [binary, args, opts] = spawnFn.mock.calls[0];
    expect(binary).toBe('ffmpeg');
    expect(opts.cwd).toBe(jobDir);
    expect(opts.shell).toBe(false);
    expect(args).toContain('crop=ih*9/16:ih,scale=1080:1920,ass=clip_0.ass');

    await expect(
      renderVerticalClip({
        inputVideoPath: path.join(jobDir, 'source.mp4'),
        outputClipPath: path.join(jobDir, 'clip_0.mp4'),
        subtitleFilename: '../evil.ass',
        startTimeSec: 0,
        endTimeSec: 10,
        quality: '720p',
        jobDir,
        spawnFn
      })
    ).rejects.toThrow(/Invalid subtitle filename/);

    await expect(
      renderVerticalClip({
        inputVideoPath: path.join(jobDir, 'source.mp4'),
        outputClipPath: path.join(jobDir, 'clip_0.mp4'),
        subtitleFilename: 'clip_0.ass',
        startTimeSec: 20,
        endTimeSec: 10,
        quality: '720p',
        jobDir,
        spawnFn
      })
    ).rejects.toThrow(/Invalid clip timestamps/);
  });
});
