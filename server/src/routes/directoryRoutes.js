import { Router } from 'express';
import { listCustomers, listTeamMembers } from '../controllers/directoryController.js';
import { protect, allowRoles } from '../middleware/auth.js';

const router = Router();
router.use(protect, allowRoles('agent', 'admin'));
router.get('/team', listTeamMembers);
router.get('/customers', listCustomers);
export default router;
