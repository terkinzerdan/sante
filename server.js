const express = require('express');
const { Pool } = require('pg');
const crypto = require('crypto');
const app = express();

app.use(express.json());
app.use(express.static('public'));

// ── PostgreSQL ───────────────────────────────────────────────────
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS enquetes (
      id SERIAL PRIMARY KEY,
      age INTEGER NOT NULL,
      sexe VARCHAR(10) NOT NULL,
      region VARCHAR(50) NOT NULL,
      tabac VARCHAR(20) NOT NULL,
      alcool VARCHAR(20) NOT NULL,
      sport VARCHAR(20) NOT NULL,
      alimentation VARCHAR(20) NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);
  console.log('Base de données initialisée.');
}

// ── Routes ───────────────────────────────────────────────────────

// Soumettre une réponse
app.post('/api/enquetes', async (req, res) => {
  const { age, sexe, region, tabac, alcool, sport, alimentation } = req.body;
  if (!age || !sexe || !region || !tabac || !alcool || !sport || !alimentation) {
    return res.status(400).json({ error: 'Tous les champs sont obligatoires.' });
  }
  if (age < 1 || age > 120) return res.status(400).json({ error: 'Âge invalide.' });

  try {
    await pool.query(
      `INSERT INTO enquetes (age, sexe, region, tabac, alcool, sport, alimentation)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [age, sexe, region, tabac, alcool, sport, alimentation]
    );
    res.json({ success: true, message: 'Réponse enregistrée. Merci !' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// Stats pour le dashboard
app.get('/api/stats', async (req, res) => {
  try {
    const total = await pool.query('SELECT COUNT(*) FROM enquetes');

    const parSexe = await pool.query(
      `SELECT sexe, COUNT(*) as count FROM enquetes GROUP BY sexe ORDER BY count DESC`
    );

    const parRegion = await pool.query(
      `SELECT region, COUNT(*) as count FROM enquetes GROUP BY region ORDER BY count DESC`
    );

    const parAgeGroupe = await pool.query(
      `SELECT
        CASE
          WHEN age < 18 THEN 'Moins de 18'
          WHEN age BETWEEN 18 AND 29 THEN '18-29'
          WHEN age BETWEEN 30 AND 44 THEN '30-44'
          WHEN age BETWEEN 45 AND 59 THEN '45-59'
          ELSE '60 et plus'
        END as groupe,
        COUNT(*) as count
       FROM enquetes GROUP BY groupe ORDER BY MIN(age)`
    );

    const habitudes = await pool.query(
      `SELECT
        tabac, COUNT(*) as count FROM enquetes GROUP BY tabac`
    );
    const habAlcool = await pool.query(
      `SELECT alcool, COUNT(*) as count FROM enquetes GROUP BY alcool`
    );
    const habSport = await pool.query(
      `SELECT sport, COUNT(*) as count FROM enquetes GROUP BY sport`
    );
    const habAlimentation = await pool.query(
      `SELECT alimentation, COUNT(*) as count FROM enquetes GROUP BY alimentation`
    );

    const recentes = await pool.query(
      `SELECT age, sexe, region, tabac, alcool, sport, alimentation,
              TO_CHAR(created_at, 'DD/MM/YYYY HH24:MI') as date
       FROM enquetes ORDER BY created_at DESC LIMIT 10`
    );

    res.json({
      total: parseInt(total.rows[0].count),
      parSexe: parSexe.rows,
      parRegion: parRegion.rows,
      parAgeGroupe: parAgeGroupe.rows,
      habitudes: {
        tabac: habitudes.rows,
        alcool: habAlcool.rows,
        sport: habSport.rows,
        alimentation: habAlimentation.rows,
      },
      recentes: recentes.rows,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// Export CSV
app.get('/api/export', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, age, sexe, region, tabac, alcool, sport, alimentation,
              TO_CHAR(created_at, 'DD/MM/YYYY HH24:MI') as date
       FROM enquetes ORDER BY created_at DESC`
    );
    const header = 'ID,Age,Sexe,Region,Tabac,Alcool,Sport,Alimentation,Date\n';
    const rows = result.rows.map(r =>
      `${r.id},${r.age},${r.sexe},${r.region},${r.tabac},${r.alcool},${r.sport},${r.alimentation},${r.date}`
    ).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="enquetes.csv"');
    res.send(header + rows);
  } catch (e) {
    res.status(500).json({ error: 'Erreur export.' });
  }
});

// ── Start ────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
initDB().then(() => {
  app.listen(PORT, () => console.log(`Serveur lancé sur le port ${PORT}`));
});
