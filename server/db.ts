import pg from 'pg';
import type { Catalog, Category, Product } from '../shared/catalog';
const { Pool } = pg;
export function database() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is required.');
  return new Pool({ connectionString, max: 5, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000, statement_timeout: 5000 });
}
type Pool = InstanceType<typeof Pool>;
type ProductRow = { id:number; category:Category; name_en:string; name_ps:string; name_fa:string; karat:Product['k']; weight_grams:string; making_charge_afn:string; image_position:string };
type SettingsRow = { gold_24k_afn:string; whatsapp_phone:string; sample_catalog:boolean };
export async function readCatalog(pool: Pool): Promise<Catalog> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const settings = await client.query<SettingsRow>('SELECT gold_24k_afn, whatsapp_phone, sample_catalog FROM store_settings WHERE id = 1');
    const products = await client.query<ProductRow>('SELECT id, category, name_en, name_ps, name_fa, karat, weight_grams, making_charge_afn, image_position FROM products WHERE active ORDER BY id');
    if (!settings.rows[0]) throw new Error('Store settings missing');
    const s = settings.rows[0];
    await client.query('COMMIT');
    return { rate:Number(s.gold_24k_afn), phone:s.whatsapp_phone, sample:s.sample_catalog, products:products.rows.map(p => ({
      id:p.id, cat:p.category, name:[p.name_en,p.name_ps,p.name_fa], k:p.karat, g:Number(p.weight_grams), m:Number(p.making_charge_afn), pos:p.image_position
    })) };
  } catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; }
  finally { client.release(); }
}
