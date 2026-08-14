// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Renumber Branches
// LAST EDITED : 14/08/2026
import { pool, closePool, RowDataPacket } from '../config/db';

/**
 * Renumbers all branches to sequential IDs starting at 1,
 * preserving current sort order by BranchId.
 */
async function renumberBranches(): Promise<void> {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');

    const [rows] = await connection.query<(RowDataPacket & { BranchId: number })[]>(
      `SELECT BranchId FROM tblBranch ORDER BY BranchId ASC`
    );

    if (!rows.length) {
      console.log('No branches found.');
      await connection.commit();
      return;
    }

    const offset = 100000;
    await connection.query(`UPDATE tblBranch SET BranchId = BranchId + ${offset}`);

    const [shifted] = await connection.query<(RowDataPacket & { BranchId: number })[]>(
      `SELECT BranchId FROM tblBranch ORDER BY BranchId ASC`
    );

    for (let index = 0; index < shifted.length; index += 1) {
      const newId = index + 1;
      await connection.query(
        `UPDATE tblBranch SET BranchId = :newId WHERE BranchId = :oldId`,
        { newId, oldId: shifted[index].BranchId }
      );
    }

    await connection.query(
      `ALTER TABLE tblBranch AUTO_INCREMENT = ${shifted.length + 1}`
    );
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    await connection.commit();

    console.log(`Renumbered ${shifted.length} branches to IDs 1–${shifted.length}.`);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
    await closePool();
  }
}

renumberBranches().catch((error) => {
  console.error('Failed to renumber branches:', error);
  process.exit(1);
});
