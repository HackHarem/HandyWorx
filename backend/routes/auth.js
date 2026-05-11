import express from 'express';
import bcrypt from 'bcryptjs';
import { getUserByEmail, createUser } from '../data/store.js';
import { signToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }
    const user = await getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (!user.IsActive) {
      return res.status(403).json({ error: 'Account is deactivated' });
    }
    const match = await bcrypt.compare(password, user.PasswordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const token = signToken({
      id: user.Id,
      email: user.Email,
      role: user.Role,
      fullName: user.FullName,
    });
    res.json({
      token,
      user: {
        id: user.Id,
        email: user.Email,
        fullName: user.FullName,
        phone: user.Phone,
        role: user.Role,
        avatarUrl: user.AvatarUrl || null,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { email, password, fullName, phone, role } = req.body || {};
    const allowedRoles = ['Client', 'ServiceProvider'];
    if (!email || !password || !fullName || !role || !allowedRoles.includes(role)) {
      return res.status(400).json({
        error: 'Email, password, fullName and role (Client or ServiceProvider) required',
      });
    }
    if (await getUserByEmail(email)) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    const hash = await bcrypt.hash(password, 10);
    const user = await createUser({
      email: email.trim().toLowerCase(),
      passwordHash: hash,
      fullName: (fullName || '').trim(),
      phone: (phone || '').trim() || null,
      role,
    });
    const token = signToken({
      id: user.Id,
      email: user.Email,
      role: user.Role,
      fullName: user.FullName,
    });
    res.status(201).json({
      token,
      user: {
        id: user.Id,
        email: user.Email,
        fullName: user.FullName,
        phone: user.Phone,
        role: user.Role,
        avatarUrl: user.AvatarUrl || null,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

export default router;
