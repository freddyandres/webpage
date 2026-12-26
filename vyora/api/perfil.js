// Función de Vercel: POST /api/perfil
import pg from 'pg';
import ca from '../server/ca.js';
import { crearPerfiles } from '../server/perfiles.js';

const url = process.env.DATABASE_URL || '';
const pool = new pg.Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 8_000, ssl: { ca } });
pool.on('error', e => console.error('[perfiles] conexión', e.message));
const atender = crearPerfiles({ query: async (q, p) => (await pool.query(q, p)).rows }, 'samsy|' + url);

export const POST = req => atender(req);
