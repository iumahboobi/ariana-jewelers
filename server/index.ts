import express from 'express';
import cors from 'cors';
import { resolve } from 'node:path';
import { database, readCatalog } from './db';
const app = express();
app.disable('x-powered-by');
const pool = database();
pool.on('error', () => console.error('Unexpected idle database connection error'));
const origin = process.env.FRONTEND_ORIGIN;
if (origin) app.use('/api', cors({ origin, methods: ['GET'] }));
app.get('/api/health', async (_req,res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'ok', database: 'connected' }); }
  catch { res.status(503).json({ status:'unavailable' }); }
});
app.get('/api/catalog', async (_req,res) => {
  try { const catalog = await readCatalog(pool); res.set('Cache-Control','no-cache').json(catalog); }
  catch { res.status(503).json({ error:'Catalog temporarily unavailable' }); }
});
app.use('/api', (_req,res) => res.status(404).json({ error:'Not found' }));
app.use(express.static(resolve('dist')));
app.get('/', (_req,res) => res.sendFile(resolve('dist/index.html')));
const port = Number(process.env.PORT ?? 3001);
const server = app.listen(port, () => console.log('Ariana Jewelers API listening on port ' + port));
function stop() { server.close(() => void pool.end().finally(() => process.exit(0))); }
process.on('SIGINT',stop);
process.on('SIGTERM',stop);
