import { readFile } from 'node:fs/promises';
import { database } from './db';
import { sampleCatalog } from '../shared/catalog';
const pool = database();
try {
  await pool.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const p of sampleCatalog.products) {
      await client.query('INSERT INTO products (id,category,name_en,name_ps,name_fa,karat,weight_grams,making_charge_afn,image_position) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING',
       [p.id,p.cat,...p.name,p.k,p.g,p.m,p.pos]);
    }
    await client.query('INSERT INTO store_settings (id,gold_24k_afn,whatsapp_phone,sample_catalog) VALUES (1,$1,$2,true) ON CONFLICT (id) DO NOTHING',[sampleCatalog.rate,sampleCatalog.phone]);
    // Update only the retired contact number; preserve any independently configured number.
    await client.query('UPDATE store_settings SET whatsapp_phone = $1 WHERE id = 1 AND whatsapp_phone = $2', [sampleCatalog.phone, '491781119665']);
    await client.query('COMMIT');
    console.log('Catalog schema and sample products ready. Existing products and rates were preserved; retired WhatsApp contact was updated.');
  } catch (e) { await client.query('ROLLBACK'); throw e; }
  finally { client.release(); }
} finally { await pool.end(); }
