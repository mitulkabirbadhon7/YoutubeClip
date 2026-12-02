import { Router } from 'express';
import { healthCheck } from '../controllers/health.controller.js';

const router = Router();

router.route('/').get(healthCheck);

export default router;
<<<<<<< HEAD
=======
<<<<<<< HEAD

=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
