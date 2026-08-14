// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : DB Config
// LAST EDITED : 14/08/2026
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

/***************************CREATE POOL**********************************/
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 8889),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'dschitfund',
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true,
  timezone: 'Z',
});

/***************************GET POOL**********************************/
export async function getPool(): Promise<mysql.Pool> {
  // Touch the pool so startup fails fast if MySQL is down
  const connection = await pool.getConnection();
  connection.release();
  return pool;
}

/***************************CLOSE POOL**********************************/
  export async function closePool(): Promise<void> {
  await pool.end();
}

/***************************EXPORT TYPE**********************************/
export type { RowDataPacket, ResultSetHeader } from 'mysql2';
export { pool };
