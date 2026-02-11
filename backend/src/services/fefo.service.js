/**
 * FEFO = First Expire First Out
 * Select batches ordered by expiry date
 */
const getFefoBatches = async (client, product_id) => {
  const result = await client.query(
    `SELECT batch_id, quantity, expiry_date
     FROM batches
     WHERE product_id = $1
       AND quantity > 0
     ORDER BY expiry_date ASC`,
    [product_id]
  );

  return result.rows;
};

module.exports = {
  getFefoBatches
};
