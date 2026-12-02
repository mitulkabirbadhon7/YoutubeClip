import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { jest } from '@jest/globals';
import { buildClipStorageKey, deleteStoredFile, uploadClipFile } from '../../src/utils/storage.js';

describe('storage utility', () => {
  let tmpDir;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ytclip-storage-'));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('builds safe storage keys and rejects invalid filenames', () => {
    expect(buildClipStorageKey('u1', 'v1', 'clip_0.mp4')).toBe('clips/u1/v1/clip_0.mp4');
    expect(() => buildClipStorageKey('u1', 'v1', '../evil.mp4')).toThrow(/Invalid clip filename/);
  });

  it('uploads and deletes files using local storage provider', async () => {
    const srcFile = path.join(tmpDir, 'rendered.mp4');
    await fs.writeFile(srcFile, 'fake-mp4-bytes');

    const uploadsDir = path.join(tmpDir, 'uploads');
    const storageKey = buildClipStorageKey('u1', 'v1', 'clip_0.mp4');

    const result = await uploadClipFile({
      localFilePath: srcFile,
      storageKey,
      provider: 'local',
      localBaseDir: uploadsDir
    });

    expect(result).toEqual({
      storageKey,
      videoUrl: `/uploads/${storageKey}`
    });

    const savedContent = await fs.readFile(path.join(uploadsDir, storageKey), 'utf-8');
    expect(savedContent).toBe('fake-mp4-bytes');

    await deleteStoredFile({
      storageKey,
      provider: 'local',
      localBaseDir: uploadsDir
    });

    await expect(fs.access(path.join(uploadsDir, storageKey))).rejects.toThrow();
  });

  it('uploads and deletes files using s3 provider with mocked S3Client', async () => {
    process.env.S3_BUCKET = 'my-clips-bucket';
    process.env.S3_PUBLIC_URL = 'https://cdn.example.com';

    const srcFile = path.join(tmpDir, 'rendered.mp4');
    await fs.writeFile(srcFile, 'fake-mp4-bytes');

    const mockS3 = { send: jest.fn().mockResolvedValue({}) };
    const storageKey = buildClipStorageKey('u1', 'v1', 'clip_0.mp4');

    const result = await uploadClipFile({
      localFilePath: srcFile,
      storageKey,
      provider: 's3',
      s3Client: mockS3
    });

    expect(result.videoUrl).toBe('https://cdn.example.com/clips/u1/v1/clip_0.mp4');
    expect(mockS3.send).toHaveBeenCalledTimes(1);

    await deleteStoredFile({ storageKey, provider: 's3', s3Client: mockS3 });
    expect(mockS3.send).toHaveBeenCalledTimes(2);
  });
});
