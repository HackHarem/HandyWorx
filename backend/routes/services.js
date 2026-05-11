import express from 'express';
import {
  getServicesPublic,
  getProvidersPublic,
  getServicesByProvider,
  getServiceById,
  createService,
  updateService,
  deleteService,
  getServicesAdmin,
  getUserById,
} from '../data/store.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/public', async (req, res) => {
  try {
    res.json(await getServicesPublic());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

router.get('/public/providers', async (req, res) => {
  try {
    res.json(await getProvidersPublic());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch providers' });
  }
});

router.get('/my', authMiddleware, requireRole('ServiceProvider'), async (req, res) => {
  try {
    res.json(await getServicesByProvider(req.user.id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

router.post('/my', authMiddleware, requireRole('ServiceProvider'), async (req, res) => {
  try {
    const { name, description, category, price } = req.body || {};
    if (!name || price == null) {
      return res.status(400).json({ error: 'Name and price required' });
    }
    const service = await createService({
      providerUserId: req.user.id,
      name: (name || '').trim(),
      description: (description || '').trim() || null,
      category: (category || '').trim() || null,
      price: parseFloat(price),
    });
    res.status(201).json(service);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create service' });
  }
});

router.put('/my/:id', authMiddleware, requireRole('ServiceProvider'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const s = await getServiceById(id);
    if (!s || s.ProviderUserId !== req.user.id) {
      return res.status(404).json({ error: 'Service not found' });
    }
    const { name, description, category, price, isActive } = req.body || {};
    const updates = {};
    if (name !== undefined) updates.name = name.trim();
    if (description !== undefined) updates.description = description?.trim() || null;
    if (category !== undefined) updates.category = category?.trim() || null;
    if (price !== undefined) updates.price = parseFloat(price);
    if (isActive !== undefined) updates.isActive = isActive;
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    const updated = await updateService(id, updates);
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update service' });
  }
});

router.delete('/my/:id', authMiddleware, requireRole('ServiceProvider'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const s = await getServiceById(id);
    if (!s || s.ProviderUserId !== req.user.id) {
      return res.status(404).json({ error: 'Service not found' });
    }
    await deleteService(id);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete service' });
  }
});

router.get('/admin', authMiddleware, requireRole('Admin'), async (req, res) => {
  try {
    res.json(await getServicesAdmin());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

router.put('/admin/:id', authMiddleware, requireRole('Admin'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { name, description, category, price, isActive, providerUserId } = req.body || {};
    const updates = {};
    if (name !== undefined) updates.name = name.trim();
    if (description !== undefined) updates.description = description?.trim() || null;
    if (category !== undefined) updates.category = category?.trim() || null;
    if (price !== undefined) updates.price = parseFloat(price);
    if (isActive !== undefined) updates.isActive = isActive;
    if (providerUserId !== undefined) updates.providerUserId = parseInt(providerUserId, 10);
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    const updated = await updateService(id, updates);
    if (!updated) return res.status(404).json({ error: 'Service not found' });
    const u = await getUserById(updated.ProviderUserId);
    res.json({ ...updated, ProviderName: u?.FullName, ProviderEmail: u?.Email });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update service' });
  }
});

router.delete('/admin/:id', authMiddleware, requireRole('Admin'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const ok = await deleteService(id);
    if (!ok) return res.status(404).json({ error: 'Service not found' });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete service' });
  }
});

export default router;
