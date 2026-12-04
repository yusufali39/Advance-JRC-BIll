import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Routes import
import itemRoutes from './routes/items.js';
import billRoutes from './routes/bills.js';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// --- API ROUTES (Ye hamesha static files se PEHLE aane chahiye) ---
app.use('/api/items', itemRoutes);
app.use('/api/bills', billRoutes);

// ES modules mein __dirname nikalne ka tarika
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- FRONTEND STATIC FILES (Render/Vercel ke liye) ---
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Agar koi API ke alawa kuch aur maange (jaise React page), toh index.html bhej dein
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

// Test Route (Optional)
app.get('/', (_req, res) => res.send('Inventory API running ✅'));

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log(`🚀 Server: http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('❌ Mongo error:', err.message);
    process.exit(1);
  });