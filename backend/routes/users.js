import express from 'express';
import bcrypt from 'bcryptjs';
import { getUsers, getUserById, getUserByEmail, createUser, updateUser, deleteUser } from '../data/store.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);
router.use(requireRole('Admin'));

router.get('/', async (req, res) => {
  try {
    res.json(await getUsers());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const user = await getUserById(id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { email, password, fullName, phone, role } = req.body || {};
    const allowedRoles = ['Admin', 'Client', 'ServiceProvider'];
    if (!email || !password || !fullName || !role || !allowedRoles.includes(role)) {
      return res.status(400).json({
        error: 'Email, password, fullName and role required',
      });
    }
    if (await getUserByEmail(email)) {
      return res.status(409).json({ error: 'Email already in use' });
    }
    const hash = await bcrypt.hash(password, 10);
    const user = await createUser({
      email: email.trim().toLowerCase(),
      passwordHash: hash,
      fullName: (fullName || '').trim(),
      phone: (phone || '').trim() || null,
      role,
    });
    res.status(201).json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { fullName, phone, role, isActive, password } = req.body || {};
    const allowedRoles = ['Admin', 'Client', 'ServiceProvider'];
    const updates = {};
    if (fullName !== undefined) updates.fullName = fullName.trim();
    if (phone !== undefined) updates.phone = phone.trim() || null;
    if (role !== undefined && allowedRoles.includes(role)) updates.role = role;
    if (isActive !== undefined) updates.isActive = isActive;
    if (password !== undefined && password.length >= 6) {
      updates.passwordHash = await bcrypt.hash(password, 10);
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }
    const user = await updateUser(id, updates);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (id === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }
    const ok = await deleteUser(id);
    if (!ok) return res.status(404).json({ error: 'User not found' });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

export default router;
