import express from 'express';
import cors from 'cors';
import { loginWithBrowser } from './auth.js';
import { lookupAccount, getFollowers, getFollowing } from './scraper.js';
import { exportToJSON, exportToCSV } from './exporter.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

let browser = null;
let page = null;
let loginInProgress = false;

app.post('/api/login', async (req, res) => {
  if (loginInProgress) {
    return res.status(400).json({ error: 'Login already in progress' });
  }

  loginInProgress = true;

  // Send immediate response that login is starting
  res.setTimeout(300000); // 5 minute timeout

  try {
    if (browser) {
      await browser.close().catch(() => {});
      browser = null;
      page = null;
    }

    const session = await loginWithBrowser();
    browser = session.browser;
    page = session.page;

    loginInProgress = false;
    res.json({ success: true, message: 'Logged in successfully' });
  } catch (error) {
    loginInProgress = false;
    console.error('Login error:', error.message);
    res.status(500).json({ success: false, error: error.message || 'Failed to open browser' });
  }
});

app.get('/api/lookup/:username', async (req, res) => {
  if (!page) {
    return res.status(401).json({ error: 'Not logged in' });
  }

  try {
    const stats = await lookupAccount(page, req.params.username);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/followers/:username', async (req, res) => {
  if (!page) {
    return res.status(401).json({ error: 'Not logged in' });
  }

  const limit = parseInt(req.query.limit) || 100;

  try {
    const followers = await getFollowers(page, req.params.username, limit);
    res.json(followers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/following/:username', async (req, res) => {
  if (!page) {
    return res.status(401).json({ error: 'Not logged in' });
  }

  const limit = parseInt(req.query.limit) || 100;

  try {
    const following = await getFollowing(page, req.params.username, limit);
    res.json(following);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/export', async (req, res) => {
  const { data, username, type, format } = req.body;

  try {
    let filepath;
    if (format === 'json') {
      filepath = await exportToJSON(data, username, type);
    } else {
      filepath = await exportToCSV(data, username, type);
    }

    // Generate a download URL
    const filename = filepath.split('/').pop();
    const downloadUrl = `/api/download/${encodeURIComponent(filename)}`;

    res.json({ success: true, filepath, downloadUrl, filename });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/download/:filename', (req, res) => {
  const filename = decodeURIComponent(req.params.filename);
  const filepath = `./data/${filename}`;

  try {
    res.download(filepath, filename, (err) => {
      if (err) {
        console.error('Download error:', err);
        res.status(404).json({ error: 'File not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/status', (req, res) => {
  res.json({
    loggedIn: !!page,
    loginInProgress
  });
});

app.get('/test', (req, res) => {
  res.send('Server is working!');
});

const PORT = 3333;
app.listen(PORT, '127.0.0.1', () => {
  console.log(`\n🚀 Instagram Scraper Web Interface`);
  console.log(`📍 Open http://localhost:${PORT} in your browser\n`);
});

process.on('SIGINT', async () => {
  if (browser) {
    await browser.close();
  }
  process.exit();
});