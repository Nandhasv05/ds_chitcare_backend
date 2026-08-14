// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Migrate Log
// LAST EDITED : 14/08/2026
import { pool } from '../config/db';

/********
 * MIGRATE LOG
 *************************************************************/
async function migrateLog(): Promise<void> {
  /********
   * CREATE LOG TABLE
   *************************************************************/
  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`tbLog\` (
      \`LogId\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`UserId\` INT UNSIGNED NULL,
      \`UserName\` VARCHAR(150) NULL,
      \`Action\` VARCHAR(100) NOT NULL,
      \`Module\` VARCHAR(100) NULL,
      \`Message\` VARCHAR(500) NULL,
      \`IpAddress\` VARCHAR(45) NULL,
      \`CreatedAt\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (\`LogId\`),
      KEY \`IX_tbLog_UserId\` (\`UserId\`),
      KEY \`IX_tbLog_Action\` (\`Action\`),
      KEY \`IX_tbLog_CreatedAt\` (\`CreatedAt\`),
      CONSTRAINT \`FK_tbLog_tblUser\`
        FOREIGN KEY (\`UserId\`) REFERENCES \`tblUser\` (\`UserId\`)
        ON DELETE SET NULL ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  console.log('tbLog table is ready.');
}

/********
 * MIGRATE LOG
 *************************************************************/
migrateLog()
  .then(async () => {
    /********
     * CLOSE POOL
     *************************************************************/
    const { closePool } = await import('../config/db');
    await closePool();
  })
  .catch(async (error) => {
    console.error('Migration failed:', error);
    /********
     * CLOSE POOL
     *************************************************************/
    const { closePool } = await import('../config/db');
    await closePool();
    process.exit(1);
  });
