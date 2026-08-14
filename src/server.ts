// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Server
// LAST EDITED : 14/08/2026
import dotenv from 'dotenv';
import app from './app';
import { getPool } from './config/db';

dotenv.config();

/***************************PORT**********************************/
const PORT = Number(process.env.PORT || 5000);

/***************************START SERVER**********************************/
async function start(): Promise<void> {
  try {
    await getPool();
    console.log('Connected to MySQL (dschitfund)');

    app.listen(PORT, '0.0.0.0', () => {
      console.log('');
      console.log('  DsChitFund API — server is running');
      console.log(`  Local:  http://localhost:${PORT}`);
      console.log(`  Health: http://localhost:${PORT}/api/health`);
      console.log(`  LAN:    http://<this-pc-ip>:${PORT}`);
      console.log('');
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Failed to start server:', message);
    process.exit(1);
  }
}

/***************************START SERVER**********************************/
start();
