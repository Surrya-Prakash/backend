import express from 'express';
import { streamVideo } from '../controllers/streamController.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

router.get('/:id', auth, streamVideo);

export default router;
