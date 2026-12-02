import fs from 'fs/promises';
import path from 'path';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

// Build safe S3/local storage key from IDs (no user-supplied strings)
export function buildClipStorageKey(userId, videoId, clipFilename) {
  if (!/^[a-zA-Z0-9_-]+\.mp4$/.test(clipFilename)) {
    throw new Error('Invalid clip filename');
  }
  return `clips/${String(userId)}/${String(videoId)}/${clipFilename}`;
}

// Create S3 client from environment variables
function createS3Client() {
  const config = {
    region: process.env.S3_REGION || 'us-east-1',
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || ''
    }
  };
  if (process.env.S3_ENDPOINT) {
    config.endpoint = process.env.S3_ENDPOINT;
    config.forcePathStyle = true;
  }
  return new S3Client(config);
}

// Upload rendered MP4 clip to configured storage provider (local or s3)
export async function uploadClipFile({
  localFilePath,
  storageKey,
  provider = process.env.STORAGE_PROVIDER || 'local',
  localBaseDir = process.env.LOCAL_STORAGE_DIR || path.resolve('public/uploads'),
  s3Client
}) {
  if (provider === 's3') {
    const bucket = process.env.S3_BUCKET;
    if (!bucket) {
      throw new Error('S3_BUCKET is required when STORAGE_PROVIDER=s3');
    }
    const client = s3Client || createS3Client();
    const body = await fs.readFile(localFilePath);

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: storageKey,
        Body: body,
        ContentType: 'video/mp4'
      })
    );

    const publicBase = process.env.S3_PUBLIC_URL || `https://${bucket}.s3.amazonaws.com`;
    return {
      storageKey,
      videoUrl: `${publicBase.replace(/\/$/, '')}/${storageKey}`
    };
  }

  // Local disk storage fallback for dev/testing
  const resolvedBase = path.resolve(localBaseDir);
  const destPath = path.resolve(resolvedBase, storageKey);
  if (!destPath.startsWith(resolvedBase + path.sep)) {
    throw new Error('Path traversal detected in storageKey');
  }

  await fs.mkdir(path.dirname(destPath), { recursive: true });
  await fs.copyFile(localFilePath, destPath);

  return {
    storageKey,
    videoUrl: `/uploads/${storageKey}`
  };
}

// Delete stored clip object from local disk or S3
export async function deleteStoredFile({
  storageKey,
  provider = process.env.STORAGE_PROVIDER || 'local',
  localBaseDir = process.env.LOCAL_STORAGE_DIR || path.resolve('public/uploads'),
  s3Client
}) {
  if (!storageKey) return;

  if (provider === 's3') {
    const bucket = process.env.S3_BUCKET;
    if (!bucket) return;
    const client = s3Client || createS3Client();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: storageKey }));
    return;
  }

  const resolvedBase = path.resolve(localBaseDir);
  const targetPath = path.resolve(resolvedBase, storageKey);
  if (!targetPath.startsWith(resolvedBase + path.sep)) {
    throw new Error('Path traversal detected in storageKey');
  }
  await fs.rm(targetPath, { force: true });
}
