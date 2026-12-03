import { Router } from 'express';
import { Role } from '@prisma/client';
import * as controller from '../controllers/shot-bottle.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/rbac.middleware';

const router = Router();

router.get('/', authenticate, authorize(Role.ADMIN), controller.list);
router.get('/summary', authenticate, authorize(Role.ADMIN), controller.summary);
router.post('/open', authenticate, authorize(Role.ADMIN), controller.openBottle);
router.post('/:id/complete', authenticate, authorize(Role.ADMIN), controller.completeBottle);

export default router;
