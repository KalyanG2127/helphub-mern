import { Router } from 'express';
import { getReportSummary } from '../controllers/reportController.js';
import { protect, allowRoles } from '../middleware/auth.js';

const router = Router();
router.use(protect, allowRoles('agent', 'admin'));
router.get('/summary', getReportSummary);
export default router;
