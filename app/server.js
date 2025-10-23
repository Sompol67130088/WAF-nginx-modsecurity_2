const express = require('express');
const bodyParser = require('body-parser');
const { Pool } = require('pg');

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER || 'app',
  password: process.env.DB_PASSWORD || 'appsecret',
  database: process.env.DB_NAME || 'testdb',
  connectionTimeoutMillis: 5000, // ถ้า DB ไม่ตอบ จะ timeout เร็ว (ไม่ค้าง)
  idleTimeoutMillis: 10000
};

const pool = new Pool(dbConfig);

// ทดสอบว่า DB ตอบไหม (ไม่บังคับ)
pool.query('SELECT 1')
  .then(() => console.log('DB ready'))
  .catch(err => console.error('DB not ready yet:', err.message));

// Home page
app.get('/', (req, res) => {
  res.set('Content-Type', 'text/html');
  res.send(`
    <h1>SQLi Test App</h1>
    <p>Deliberately vulnerable endpoints for WAF testing.</p>
    <ul>
      <li>Normal search (vulnerable): <code>/search?name=alice</code></li>
      <li>Hex-decoded search (vulnerable): <code>/hex?q=27204F5220313D31202D2D</code> (decodes to <code>' OR 1=1 --</code>)</li>
      <li>Safe search (parameterized): <code>/safe?name=alice</code></li>
    </ul>
  `);
});

// Helper: hex string to ASCII (เดโมแนวคิด bypass)
function hexToAscii(hex) {
  if (!hex || !/^[0-9a-fA-F]+$/.test(hex)) return '';
  let str = '';
  for (let i = 0; i < hex.length; i += 2) {
    str += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
  }
  return str;
}

// เปราะบาง: string concatenation
app.get('/search', async (req, res) => {
  const name = req.query.name || '';
  const sql = `SELECT id, name, email FROM users WHERE name = '${name}'`;
  console.log('VULN SQL:', sql);
  try {
    const rows = (await pool.query({ text: sql /*, query_timeout: 5000 */ })).rows;
    res.json({ sql, rows });
  } catch (err) {
    res.status(500).json({ error: err.message, sql });
  }
});

// เปราะบางแบบ hex-decoded เพื่อจำลอง bypass
app.get('/hex', async (req, res) => {
  const decoded = hexToAscii(req.query.q || '');
  const sql = `SELECT id, name, email FROM users WHERE name = '${decoded}'`;
  console.log('HEX VULN SQL:', sql);
  try {
    const rows = (await pool.query({ text: sql })).rows;
    res.json({ decoded, sql, rows });
  } catch (err) {
    res.status(500).json({ error: err.message, decoded, sql });
  }
});

// ปลอดภัย: parameterized
app.get('/safe', async (req, res) => {
  const name = req.query.name || '';
  try {
    const rows = (await pool.query('SELECT id, name, email FROM users WHERE name = $1', [name])).rows;
    res.json({ rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log(`Test app listening on port 3000`));

