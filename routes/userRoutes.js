import express from 'express';
import { getAllUsers, updateUserRole, deleteUser } from '../controllers/userController.js';
import { auth } from '../middleware/auth.js';
import { roleCheck } from '../middleware/roleCheck.js';

const router = express.Router();

router.get('/', auth, roleCheck('admin'), getAllUsers);
router.put('/:id/role', auth, roleCheck('admin'), updateUserRole);
router.delete('/:id', auth, roleCheck('admin'), deleteUser);

export default router;
