/**
 * Validate claim code and return sale
 */
const getUnclaimedSale = async (client, claim_code) => {
  const result = await client.query(
    `SELECT sale_id
     FROM sales
     WHERE claim_code = $1
       AND processed = false`,
    [claim_code]
  );

  if (!result.rowCount) {
    throw new Error('Invalid or already claimed code');
  }

  return result.rows[0].sale_id;
};

module.exports = {
  getUnclaimedSale
};
