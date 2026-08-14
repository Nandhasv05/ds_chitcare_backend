// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Remove Nidhi Zones
// LAST EDITED : 14/08/2026
import { pool, closePool, RowDataPacket, ResultSetHeader } from '../config/db';

/********
 * REMOVE NIDHI AND ABAD ZONES
 *************************************************************/
async function removeNidhiAndAbadZones(): Promise<void> {
  /********
   * GET CONNECTION
   *************************************************************/
  const connection = await pool.getConnection();

  try {
    /********
     * BEGIN TRANSACTION
     *************************************************************/
    await connection.beginTransaction();
    /********
     * SET FOREIGN KEY CHECKS
     *************************************************************/
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');

    /********
     * GET ZONE ROWS
     *************************************************************/
    const [zoneRows] = await connection.query<(RowDataPacket & { ZoneId: number })[]>(
      `SELECT ZoneId FROM tblZone WHERE ZoneCode = 'NDH' OR ZoneName LIKE '%NIDHI%'`
    );
    /********
     * GET NIDHI ZONE IDS
     *************************************************************/
    const nidhiZoneIds = zoneRows.map((row) => row.ZoneId);

    /********
     * DELETED BRANCH COUNT
     *************************************************************/
    let deletedBranchCount = 0;

    if (nidhiZoneIds.length) {
      /********
       * DELETE BRANCHES
       *************************************************************/
      const [result] = await connection.query<ResultSetHeader>(
        `DELETE FROM tblBranch WHERE ZoneId IN (${nidhiZoneIds.join(',')})`
      );
      /********
       * DELETED BRANCH COUNT
       *************************************************************/
      deletedBranchCount += result.affectedRows ?? 0;
    }

    /********
     * DELETE EXTRA BRANCHES
     *************************************************************/
    const [extraResult] = await connection.query<ResultSetHeader>(
      `DELETE FROM tblBranch
       WHERE BranchName LIKE '%-NIDHI'
          OR BranchName LIKE '%NIDHI%'
          OR BranchName LIKE '%HYDRABAD%'
          OR BranchName LIKE '%HYDERABAD%'
          OR District LIKE '%HYDRABAD%'
          OR District LIKE '%HYDERABAD%'
          OR Place LIKE '%HYDRABAD%'
          OR Place LIKE '%HYDERABAD%'`
    );
    /********
     * DELETED BRANCH COUNT
     *************************************************************/
      deletedBranchCount += extraResult.affectedRows ?? 0;

    /********
     * DELETE ZONE
     *************************************************************/
    const [deletedZone] = await connection.query<ResultSetHeader>(
      `DELETE FROM tblZone WHERE ZoneCode = 'NDH' OR ZoneName LIKE '%NIDHI%'`
    );

    /********
     * GET BRANCH ROWS
     *************************************************************/
    const [rows] = await connection.query<(RowDataPacket & { BranchId: number })[]>(
      `SELECT BranchId FROM tblBranch ORDER BY BranchId ASC`
    );

    /********
     * OFFSET
     *************************************************************/
    const offset = 100000;
    if (rows.length) {
      await connection.query(`UPDATE tblBranch SET BranchId = BranchId + ${offset}`);

      /********
       * GET SHIFTED BRANCH ROWS
       *************************************************************/
      const [shifted] = await connection.query<(RowDataPacket & { BranchId: number })[]>(
        `SELECT BranchId FROM tblBranch ORDER BY BranchId ASC`
      );

      /********
       * SHIFT BRANCHES
       *************************************************************/
      for (let index = 0; index < shifted.length; index += 1) {
        await connection.query(
          `UPDATE tblBranch SET BranchId = :newId WHERE BranchId = :oldId`,
          { newId: index + 1, oldId: shifted[index].BranchId }
        );
      }

      /********
       * ALTER TABLE
       *************************************************************/
      await connection.query(
        `ALTER TABLE tblBranch AUTO_INCREMENT = ${shifted.length + 1}`
      );
    }

    /********
     * SET FOREIGN KEY CHECKS
     *************************************************************/
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    await connection.commit();

    /********
     * LOG SUCCESS
     *************************************************************/
    console.log(`Removed NIDHI zone (${deletedZone.affectedRows ?? 0} zone row).`);
    console.log(`Removed NIDHI/Hyderabad branches (${deletedBranchCount} branch rows).`);
    console.log(`Remaining branches renumbered 1–${rows.length}.`);
  } catch (error) {
    /********
     * ROLLBACK TRANSACTION
     *************************************************************/
    await connection.rollback();
    throw error;
  } finally {
    /********
     * RELEASE CONNECTION
     *************************************************************/
    connection.release();
    await closePool();
  }
}

/********
 * REMOVE NIDHI AND ABAD ZONES
 *************************************************************/
removeNidhiAndAbadZones().catch((error) => {
  console.error('Cleanup failed:', error);
  process.exit(1);
});
