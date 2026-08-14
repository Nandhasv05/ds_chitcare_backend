// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Init DB
// LAST EDITED : 14/08/2026
import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

const TEST_EMAIL = 'admin@dschitfund.com';
const TEST_PHONE = '9876543210';
const TEST_PASSWORD = 'Admin@123';

/********
 * INIT DB
 *************************************************************/
async function initDb(): Promise<void> {
  const host = process.env.DB_HOST || 'localhost';
  const port = Number(process.env.DB_PORT || 8889);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || 'root';
  const dbName = process.env.DB_NAME || 'dschitfund';

  /********
   * CREATE CONNECTION
   *************************************************************/
  const connection = await mysql.createConnection({
    host,
    port,
    user,
    password,
    multipleStatements: true,
  });

  /********
   * READ SCHEMA
   *************************************************************/
  const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  /********
   * EXECUTE SCHEMA
   *************************************************************/
  await connection.query(schemaSql);

  /********
   * HASH PASSWORD
   *************************************************************/
  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);

  /********
   * UPDATE USER
   *************************************************************/
  await connection.query(
    `UPDATE tblUser
     SET PasswordHash = ?, FullName = 'Admin User', Phone = ?, IsActive = 1
     WHERE Email = ?`,
    [passwordHash, TEST_PHONE, TEST_EMAIL]
  );

  /********
   * SELECT USER
   *************************************************************/
  const [rows] = await connection.query(
    `SELECT u.UserId, u.Email, r.RoleName
     FROM tblUser u
     INNER JOIN tblRole r ON r.RoleId = u.RoleId
     WHERE u.Email = ?`,
    [TEST_EMAIL]
  );

  /********
   * END CONNECTION
   *************************************************************/
  await connection.end();

  console.log(`Database "${dbName}" initialized successfully`);
  console.log('Tables: tblRole, tblZone, tblBranch, tblAgentMaster, tblUser');
  console.log('Test login:');
  console.log(`  Phone:    ${TEST_PHONE}`);
  console.log(`  Password: ${TEST_PASSWORD}`);
  console.log('User row:', rows);
}

/********
 * INIT DB
 *************************************************************/
initDb().catch((error) => {
  console.error('DB init failed:', error);
  process.exit(1);
});
