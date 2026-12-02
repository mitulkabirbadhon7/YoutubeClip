import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getDBStatus } from '../db/index.js';

// Return API uptime and current DB connection state
export const healthCheck = asyncHandler(async (_req, res) => {
  const dbStatus = getDBStatus();
  const payload = {
    status: 'ok',
    db: dbStatus,
    uptimeSec: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  };

  return res.status(200).json(new ApiResponse(200, payload, 'Service healthy'));
});
<<<<<<< HEAD

=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
