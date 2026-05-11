import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import servicesRoutes from './routes/services.js';
import complaintsRoutes from './routes/complaints.js';
import profileRoutes from './routes/profile.js';
import { seedAdmin } from './data/store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Use PORT from .env — defaults to 3001 to avoid clashing with SQL Server on 1433.
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/complaints', complaintsRoutes);
app.use('/api/profile', profileRoutes);

app.get('/api/health', (req, res) => {
  res.json({ ok: true, port: PORT });
});

// Multer / upload error handler
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Image too large. Max 15MB avatar, 25MB work photo.' });
    }
    return res.status(400).json({ error: err.message || 'Upload failed' });
  }
  return next(err);
});

async function start() {
  try {
    await seedAdmin();
  } catch (err) {
    console.error('[server] Database startup check failed. API will run, but DB-backed features may fail until the SQL Server connection is restored.');
    console.error(err.message);
  }

  app.listen(PORT, () => {
    console.log(`Handy Worx API running on http://localhost:${PORT}`);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n[server] Port ${PORT} is already in use.`);
      console.error(`  Run this to find what's using it:  netstat -ano | findstr :${PORT}`);
      console.error(`  Then either stop that process or set a different PORT in your .env\n`);
    } else {
      console.error('[server] Unexpected error:', err);
    }
    process.exit(1);
  });
}

start().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
