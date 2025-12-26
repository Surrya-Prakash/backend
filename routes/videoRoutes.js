import express from 'express';
import { uploadVideo, getAllVideos, getVideoById, deleteVideo } from '../controllers/videoController.js';
import { auth } from '../middleware/auth.js';
import { roleCheck } from '../middleware/roleCheck.js';
import { upload } from '../middleware/upload.js';
import { videoUploadValidation, handleValidationErrors } from '../middleware/validation.js';

const router = express.Router();

router.post('/upload', 
  auth, 
  roleCheck('editor', 'admin'), 
  upload.single('video'),
  videoUploadValidation,
  handleValidationErrors,
  uploadVideo
);

router.get('/', auth, getAllVideos);
router.get('/:id', auth, getVideoById);
router.delete('/:id', auth, deleteVideo);

export default router;
