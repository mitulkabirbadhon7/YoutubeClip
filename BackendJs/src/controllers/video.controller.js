import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseAndCanonicalizeYouTubeUrl } from '../utils/validators.js';
<<<<<<< HEAD
import { deleteStoredFile } from '../utils/storage.js';
=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
import { VIDEO_STATUS } from '../constants.js';
import { Video } from '../models/video.model.js';
import { Clip } from '../models/clip.model.js';
import { enqueueVideoJob, removeVideoJob } from '../workers/queue.js';

// Check if user has enough monthly clip quota for this request
function assertMonthlyQuota(user, requestedClipCount) {
  if (user.clipsUsedThisMonth + requestedClipCount > user.monthlyClipQuota) {
    throw new ApiError(
      403,
      `Monthly clip quota exceeded (${user.clipsUsedThisMonth}/${user.monthlyClipQuota} used)`
    );
  }
}

// POST /api/v1/videos
export const submitVideo = asyncHandler(async (req, res) => {
  const {
    youtubeUrl,
    targetClipDurationSec,
    targetQuality,
    requestedClipCount,
    subtitlePreset
  } = req.body;

  assertMonthlyQuota(req.user, requestedClipCount);

  const canonical = parseAndCanonicalizeYouTubeUrl(youtubeUrl);
  if (!canonical) {
    throw new ApiError(400, 'Invalid YouTube URL');
  }

  // Create Video job document in queued state
  const video = await Video.create({
    owner: req.user._id,
    youtubeUrl: canonical.youtubeUrl,
    youtubeVideoId: canonical.youtubeVideoId,
    targetClipDurationSec,
    targetQuality,
    requestedClipCount,
    subtitlePreset,
    status: VIDEO_STATUS.QUEUED,
    progress: 0
  });

  // Enqueue background processing job in BullMQ
  const jobId = await enqueueVideoJob({
    videoId: video._id.toString(),
    userId: req.user._id.toString(),
    youtubeUrl: canonical.youtubeUrl,
    youtubeVideoId: canonical.youtubeVideoId,
    targetClipDurationSec,
    targetQuality,
    requestedClipCount,
    subtitlePreset
  });

  video.bullmqJobId = jobId;
  await video.save();

  return res
    .status(202)
    .json(new ApiResponse(202, { video }, 'Video queued for processing'));
});

// GET /api/v1/videos
export const listVideos = asyncHandler(async (req, res) => {
  const { page, limit, status } = req.query;
  const filter = { owner: req.user._id };
  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;
  const [videos, totalDocs] = await Promise.all([
    Video.find(filter)
      .select('-transcriptSegments')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Video.countDocuments(filter)
  ]);

  const totalPages = Math.ceil(totalDocs / limit) || 1;

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        videos,
        pagination: { page, limit, totalDocs, totalPages }
      },
      'Videos fetched'
    )
  );
});

// GET /api/v1/videos/:videoId
export const getVideoDetails = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  // Enforce ownership in DB query to prevent IDOR
  const video = await Video.findOne({ _id: videoId, owner: req.user._id });
  if (!video) {
    throw new ApiError(404, 'Video not found');
  }

  const clips = await Clip.find({ videoId: video._id, owner: req.user._id }).sort({
    viralScore: -1
  });

  return res
    .status(200)
    .json(new ApiResponse(200, { video, clips }, 'Video details fetched'));
});

// GET /api/v1/videos/:videoId/status
export const getVideoStatus = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  const video = await Video.findOne({ _id: videoId, owner: req.user._id }).select(
    'status progress errorMessage title'
  );
  if (!video) {
    throw new ApiError(404, 'Video not found');
  }

  const clipCount = await Clip.countDocuments({ videoId: video._id, owner: req.user._id });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        _id: video._id,
        title: video.title,
        status: video.status,
        progress: video.progress,
        errorMessage: video.errorMessage,
        clipCount
      },
      'Video status fetched'
    )
  );
});

// POST /api/v1/videos/:videoId/retry
export const retryVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  const video = await Video.findOne({ _id: videoId, owner: req.user._id });
  if (!video) {
    throw new ApiError(404, 'Video not found');
  }

  if (video.status !== VIDEO_STATUS.FAILED) {
    throw new ApiError(400, 'Only failed video jobs can be retried');
  }

  assertMonthlyQuota(req.user, video.requestedClipCount);

  video.status = VIDEO_STATUS.QUEUED;
  video.progress = 0;
  video.errorMessage = null;

  const jobId = await enqueueVideoJob({
    videoId: video._id.toString(),
    userId: req.user._id.toString(),
    youtubeUrl: video.youtubeUrl,
    youtubeVideoId: video.youtubeVideoId,
    targetClipDurationSec: video.targetClipDurationSec,
    targetQuality: video.targetQuality,
    requestedClipCount: video.requestedClipCount,
    subtitlePreset: video.subtitlePreset
  });

  video.bullmqJobId = jobId;
  await video.save();

  return res
    .status(202)
    .json(new ApiResponse(202, { video }, 'Video re-queued for processing'));
});

// DELETE /api/v1/videos/:videoId
export const deleteVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  const video = await Video.findOne({ _id: videoId, owner: req.user._id });
  if (!video) {
    throw new ApiError(404, 'Video not found');
  }

<<<<<<< HEAD
  // Delete stored clip files, queued job, clip docs, and video doc
  const clips = await Clip.find({ videoId: video._id, owner: req.user._id }).select('storageKey');
  await Promise.all(clips.map((c) => deleteStoredFile({ storageKey: c.storageKey })));

=======
  // Remove queued BullMQ job if present, then cascade delete clips and video
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
  await removeVideoJob(video.bullmqJobId);
  await Clip.deleteMany({ videoId: video._id, owner: req.user._id });
  await Video.deleteOne({ _id: video._id, owner: req.user._id });

  return res
    .status(200)
    .json(new ApiResponse(200, null, 'Video and associated clips deleted'));
});

// GET /api/v1/videos/:videoId/clips/:clipId/download
export const downloadClip = asyncHandler(async (req, res) => {
  const { videoId, clipId } = req.params;

  const clip = await Clip.findOne({
    _id: clipId,
    videoId,
    owner: req.user._id
  });
  if (!clip) {
    throw new ApiError(404, 'Clip not found');
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        clipId: clip._id,
        title: clip.title,
        downloadUrl: clip.videoUrl,
        storageKey: clip.storageKey
      },
      'Clip download link ready'
    )
  );
});

// DELETE /api/v1/videos/:videoId/clips/:clipId
export const deleteClip = asyncHandler(async (req, res) => {
  const { videoId, clipId } = req.params;

  const deleted = await Clip.findOneAndDelete({
    _id: clipId,
    videoId,
    owner: req.user._id
  });
  if (!deleted) {
    throw new ApiError(404, 'Clip not found');
  }

<<<<<<< HEAD
  await deleteStoredFile({ storageKey: deleted.storageKey });

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
  return res.status(200).json(new ApiResponse(200, null, 'Clip deleted'));
});
