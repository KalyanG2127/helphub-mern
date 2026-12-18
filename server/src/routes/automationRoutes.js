import { Router } from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import { createAutomationRule, deleteAutomationRule, listAutomationRules, updateAutomationRule } from '../controllers/automationController.js';

const router = Router();
router.use(protect, allowRoles('admin'));
router.route('/').get(listAutomationRules).post(createAutomationRule);
router.route('/:id').patch(updateAutomationRule).delete(deleteAutomationRule);
export default router;
