import { Router } from 'express';
import { getWorkspaceSettings, updateWorkspaceSettings } from '../controllers/workspaceController.js';
import { protect, allowRoles } from '../middleware/auth.js';

const router = Router();
router.use(protect);
router.get('/settings', getWorkspaceSettings);
router.patch('/settings', allowRoles('admin'), updateWorkspaceSettings);
export default router;
