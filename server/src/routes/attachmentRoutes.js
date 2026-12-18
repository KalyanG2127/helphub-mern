import { Router } from 'express';
import multer from 'multer';
import { deleteAttachment, downloadAttachment, listAttachments, uploadAttachment } from '../controllers/attachmentController.js';

const router = Router({ mergeParams: true });
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }
});

router.route('/').get(listAttachments).post(upload.single('file'), uploadAttachment);
router.route('/:fileId').get(downloadAttachment).delete(deleteAttachment);
export default router;
