import express from 'express';
import { getComplaints, getComplaintById, createComplaint, updateComplaintStatus } from '../data/store.js';
import { authMiddleware, requireRole, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/', optionalAuth, async (req, res) => {
  try {
    const { contactName, contactEmail, contactPhone, subject, message } = req.body || {};
    const clientUserId = req.user?.id ?? null;
    if (!contactName || !contactEmail || !subject || !message) {
      return res.status(400).json({
        error: 'Contact name, contact email, subject and message required',
      });
    }
    await createComplaint({
      clientUserId,
      contactName: (contactName || '').trim(),
      contactEmail: (contactEmail || '').trim(),
      contactPhone: (contactPhone || '').trim() || null,
      subject: (subject || '').trim(),
      message: (message || '').trim(),
    });
    res.status(201).json({ message: 'Complaint submitted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to submit complaint' });
  }
});

router.get('/', authMiddleware, requireRole('Admin'), async (req, res) => {
  try {
    res.json(await getComplaints());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch complaints' });
  }
});

router.put('/:id', authMiddleware, requireRole('Admin'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body || {};
    const allowed = ['Open', 'InProgress', 'Resolved', 'Closed'];
    if (!status || !allowed.includes(status)) {
      return res.status(400).json({ error: 'Valid status required' });
    }
    const complaint = await updateComplaintStatus(id, status);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found' });
    res.json(complaint);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update complaint' });
  }
});

export default router;
