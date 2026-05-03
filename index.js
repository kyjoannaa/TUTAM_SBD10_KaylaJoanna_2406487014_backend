const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
app.use(cors({
    origin: '*', 
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
}));
app.use(express.json());

const pool = new Pool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  ssl: {
    require: true,
  }
});



app.post('/api/register', async (req, res) => {
  const { email, username, password } = req.body; 
  try {
    const newUser = await pool.query(
      'INSERT INTO users (email, username, password) VALUES ($1, $2, $3) RETURNING id, username, email',
      [email, username, password]
    );
    res.status(201).json(newUser.rows[0]);
  } catch (error) {
    if (error.code === '23505') return res.status(400).json({ message: 'Email atau Username sudah dipakai' });
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await pool.query('SELECT * FROM users WHERE username = $1 AND password = $2', [username, password]);
    if (user.rows.length === 0) return res.status(401).json({ message: 'Username atau password salah' });
    res.json({ id: user.rows[0].id, username: user.rows[0].username });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/movies/search', async (req, res) => {
  const { query } = req.query;
  try {
    const response = await axios.get(`https://api.themoviedb.org/3/search/movie`, {
      params: { api_key: process.env.TMDB_API_KEY, query: query }
    });
    res.json(response.data.results); 
  } catch (error) {
    res.status(500).json({ message: 'Error fetching data from TMDB' });
  }
});

app.get('/api/favorites/:user_id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM favorites WHERE user_id = $1 ORDER BY id DESC', [req.params.user_id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/favorites', async (req, res) => {
  const { user_id, movie_id, title, poster_path } = req.body;
  try {
    const newFav = await pool.query(
      'INSERT INTO favorites (user_id, movie_id, title, poster_path) VALUES ($1, $2, $3, $4) RETURNING *',
      [user_id, movie_id, title, poster_path]
    );
    res.status(201).json(newFav.rows[0]);
  } catch (error) {
    if (error.code === '23505') return res.status(400).json({ message: 'Film sudah ada di My List' });
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/favorites/:user_id/:movie_id', async (req, res) => {
  try {
    await pool.query('DELETE FROM favorites WHERE user_id = $1 AND movie_id = $2', [req.params.user_id, req.params.movie_id]);
    res.json({ message: 'Dihapus dari My List' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/watched/:user_id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM watched WHERE user_id = $1 ORDER BY id DESC', [req.params.user_id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/watched', async (req, res) => {
  const { user_id, movie_id, title, poster_path, rating } = req.body;
  try {
    const newWatched = await pool.query(
      'INSERT INTO watched (user_id, movie_id, title, poster_path, rating) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [user_id, movie_id, title, poster_path, rating]
    );
    res.status(201).json(newWatched.rows[0]);
  } catch (error) {
    if (error.code === '23505') return res.status(400).json({ message: 'Film sudah ada di daftar Watched' });
    res.status(500).json({ message: error.message });
  }
});

//const PORT = process.env.PORT || 5000;
//app.listen(PORT, () => {
//  console.log(`Server is running on http://localhost:${PORT}`);
//});

module.exports = app;