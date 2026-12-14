require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');


const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

app.get('/api/circuits', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM circuits');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/pois', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM pois');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.post('/api/auth/register', async (req, res) => {
  const { email, password, name } = req.body;
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
      [email, hash, name, 'user']
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Email sau parolă incorectă' });
    }
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Neautentificat' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token invalid' });
  }
};

app.get('/api/pois/:id/details', async (req, res) => {
  try {
    const reviews = await pool.query(
      'SELECT r.*, u.name AS user_name FROM reviews r JOIN users u ON r.user_id = u.id WHERE r.poi_id = $1 ORDER BY r.created_at DESC',
      [req.params.id]
    );
    const crowd = await pool.query(
      'SELECT * FROM crowd_reports WHERE poi_id = $1 ORDER BY created_at DESC LIMIT 1',
      [req.params.id]
    );
    res.json({ reviews: reviews.rows, latestCrowd: crowd.rows[0] || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reviews', auth, async (req, res) => {
  const { poi_id, rating, comment } = req.body;
  try {
    const { rows } = await pool.query(
      'INSERT INTO reviews (user_id, poi_id, rating, comment) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.user.id, poi_id, rating, comment]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/crowd-reports', auth, async (req, res) => {
  const { poi_id, level } = req.body;
  try {
    const { rows } = await pool.query(
      'INSERT INTO crowd_reports (user_id, poi_id, level) VALUES ($1, $2, $3) RETURNING *',
      [req.user.id, poi_id, level]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.listen(process.env.PORT || 5000, () => console.log('Server pornit pe :5000'));