// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Migrate Dues List
// LAST EDITED : 14/08/2026
import { pool } from '../config/db';

/********
 * MIGRATE DUES LIST
 *************************************************************/
async function migrateDuesList(): Promise<void> {
  /********
   * CREATE DUES LIST BATCH TABLE
   *************************************************************/
  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`tblDuesListBatch\` (
      \`BatchId\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`FileName\` VARCHAR(255) NOT NULL,
      \`BranchName\` VARCHAR(150) NULL,
      \`ReportDate\` DATE NULL,
      \`TotalRecords\` INT UNSIGNED NOT NULL DEFAULT 0,
      \`TotalDueAmount\` DECIMAL(18, 2) NOT NULL DEFAULT 0,
      \`UploadedBy\` INT UNSIGNED NULL,
      \`CreatedAt\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (\`BatchId\`),
      KEY \`IX_tblDuesListBatch_BranchName\` (\`BranchName\`),
      KEY \`IX_tblDuesListBatch_ReportDate\` (\`ReportDate\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  /********
   * CREATE DUES LIST TABLE
   *************************************************************/
  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`tblDuesList\` (
      \`DuesId\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`BatchId\` INT UNSIGNED NOT NULL,
      \`BranchName\` VARCHAR(150) NULL,
      \`GroupName\` VARCHAR(50) NULL,
      \`ChitNo\` INT UNSIGNED NULL,
      \`PersonName\` VARCHAR(255) NOT NULL,
      \`EnrolDate\` DATE NULL,
      \`RunningInstNo\` INT UNSIGNED NULL,
      \`PaidInst\` INT UNSIGNED NULL,
      \`Payable\` DECIMAL(15, 2) NOT NULL DEFAULT 0,
      \`Paid\` DECIMAL(15, 2) NOT NULL DEFAULT 0,
      \`PrevDue\` DECIMAL(15, 2) NOT NULL DEFAULT 0,
      \`Month0\` DECIMAL(15, 2) NOT NULL DEFAULT 0,
      \`Month1\` DECIMAL(15, 2) NOT NULL DEFAULT 0,
      \`Interest\` DECIMAL(15, 2) NOT NULL DEFAULT 0,
      \`LessCr\` DECIMAL(15, 2) NOT NULL DEFAULT 0,
      \`TotalDue\` DECIMAL(15, 2) NOT NULL DEFAULT 0,
      \`EnlPos\` VARCHAR(10) NULL,
      \`AgentName\` VARCHAR(255) NULL,
      \`CellNo\` VARCHAR(30) NULL,
      \`LastReceiptDate\` DATE NULL,
      \`AreaName\` VARCHAR(150) NULL,
      \`CollAgentName\` VARCHAR(255) NULL,
      \`CreatedAt\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (\`DuesId\`),
      KEY \`IX_tblDuesList_BatchId\` (\`BatchId\`),
      KEY \`IX_tblDuesList_GroupName\` (\`GroupName\`),
      KEY \`IX_tblDuesList_AgentName\` (\`AgentName\`(100)),
      KEY \`IX_tblDuesList_EnlPos\` (\`EnlPos\`),
      KEY \`IX_tblDuesList_TotalDue\` (\`TotalDue\`),
      CONSTRAINT \`FK_tblDuesList_tblDuesListBatch\`
        FOREIGN KEY (\`BatchId\`) REFERENCES \`tblDuesListBatch\` (\`BatchId\`)
        ON DELETE CASCADE ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  /********
   * LOG SUCCESS
   *************************************************************/
  console.log('Dues list tables are ready.');
}

/********
 * MIGRATE DUES LIST
 *************************************************************/
migrateDuesList()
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
