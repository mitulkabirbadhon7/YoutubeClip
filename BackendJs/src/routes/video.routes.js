import { Router } from 'express';
import {
  submitVideo,
  listVideos,
  getVideoDetails,
  getVideoStatus,
  retryVideo,
  deleteVideo,
  downloadClip,
  deleteClip
} from '../controllers/video.controller.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  standardLimiter,
  videoRetryLimiter,
  videoSubmitLimiter
} from '../middlewares/rateLimit.middleware.js';
import {
  clipIdParamSchema,
  listVideosQuerySchema,
  submitVideoSchema,
  videoIdParamSchema
} from '../utils/validators.js';

const router = Router();

// Every video & clip route requires authentication
router.use(verifyJWT);

router
  .route('/')
  .post(videoSubmitLimiter, validate(submitVideoSchema), submitVideo)
  .get(standardLimiter, validate(listVideosQuerySchema, 'query'), listVideos);

router
  .route('/:videoId')
  .get(standardLimiter, validate(videoIdParamSchema, 'params'), getVideoDetails)
  .delete(standardLimiter, validate(videoIdParamSchema, 'params'), deleteVideo);

router.get(
  '/:videoId/status',
  standardLimiter,
  validate(videoIdParamSchema, 'params'),
  getVideoStatus
);

router.post(
  '/:videoId/retry',
  videoRetryLimiter,
  validate(videoIdParamSchema, 'params'),
  retryVideo
);

router.get(
  '/:videoId/clips/:clipId/download',
  standardLimiter,
  validate(clipIdParamSchema, 'params'),
  downloadClip
);

router.delete(
  '/:videoId/clips/:clipId',
  standardLimiter,
  validate(clipIdParamSchema, 'params'),
  deleteClip
);

export default router;
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
