import express from 'express';
import {
  getUserById,
  updateUser,
  deleteUser,
  getProviderProfile,
  setProviderProfile,
} from '../data/store.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { uploadAvatar, uploadWorkPhoto, getUploadUrl } from '../config/upload.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const out = { ...user };
    if (req.user.role === 'ServiceProvider') {
      out.providerProfile = (await getProviderProfile(req.user.id)) || null;
    }
    res.json(out);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

router.post('/avatar', uploadAvatar, async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image file uploaded' });
    const url = getUploadUrl('avatars', req.file.filename);
    const user = await updateUser(req.user.id, { avatarUrl: url });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ ...user, AvatarUrl: url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to upload avatar' });
  }
});

router.post('/works', requireRole('ServiceProvider'), uploadWorkPhoto, async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image file uploaded' });
    const url = getUploadUrl('works', req.file.filename);
    await setProviderProfile(req.user.id, { addWorkPhoto: url });
    const profile = await getProviderProfile(req.user.id);
    res.json(profile);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to upload work photo' });
  }
});

router.delete('/works/:filename', requireRole('ServiceProvider'), async (req, res) => {
  try {
    const url = `/uploads/works/${req.params.filename}`;
    await setProviderProfile(req.user.id, { removeWorkPhoto: url });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to remove work photo' });
  }
});

router.put('/', async (req, res) => {
  try {
    const { fullName, phone, location } = req.body || {};
    const updates = {};
    if (fullName !== undefined) updates.fullName = fullName.trim();
    if (phone !== undefined) updates.phone = phone.trim() || null;
    const hasProfileUpdates = req.user.role === 'ServiceProvider' && (
      location != null || req.body.businessName !== undefined || req.body.bio !== undefined || req.body.serviceArea !== undefined
    );
    if (req.user.role === 'ServiceProvider') {
      const { businessName, bio, serviceArea } = req.body || {};
      await setProviderProfile(req.user.id, {
        businessName: businessName?.trim() ?? undefined,
        bio: bio?.trim() ?? undefined,
        serviceArea: serviceArea?.trim() ?? undefined,
        location: location != null ? location : undefined,
      });
    }
    if (Object.keys(updates).length > 0) {
      const user = await updateUser(req.user.id, updates);
      if (!user) return res.status(404).json({ error: 'User not found' });
    }
    if (Object.keys(updates).length === 0 && !hasProfileUpdates) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    const user = await getUserById(req.user.id);
    user.providerProfile = req.user.role === 'ServiceProvider' ? await getProviderProfile(req.user.id) : null;
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

router.delete('/', async (req, res) => {
  try {
    const ok = await deleteUser(req.user.id);
    if (!ok) return res.status(404).json({ error: 'User not found' });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

export default router;
