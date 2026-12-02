import { Router } from 'express';
import { healthCheck } from '../controllers/health.controller.js';

const router = Router();

router.route('/').get(healthCheck);

export default router;
<<<<<<< HEAD

=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
