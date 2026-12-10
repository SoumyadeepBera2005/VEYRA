require('dotenv').config();
const app = require('./app');
const { initSchema } = require('./config/db');

const PORT = Number(process.env.PORT || 5000);

async function start() {
  try {
    await initSchema();
    console.log('MySQL schema verified.');
  } catch (err) {
    console.error('Failed to initialize MySQL schema:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`MediTrack backend listening on http://localhost:${PORT}`);
  });
}

start();
