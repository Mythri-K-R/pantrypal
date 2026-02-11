const pool = require('../config/db');

/* ==============================
   HELPER FUNCTIONS
============================== */

const daysBetween = (date1, date2) => {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.floor((date2 - date1) / msPerDay);
};

const getQuantityRisk = (qty) => {
  if (qty <= 50) return 'LOW';
  if (qty <= 100) return 'MEDIUM';
  if (qty <= 150) return 'HIGH';
  return 'CRITICAL';
};

const getExpiryRiskFromShelfLife = (usedPercent) => {
  if (usedPercent < 50) return 'LOW';
  if (usedPercent < 70) return 'MEDIUM';
  if (usedPercent < 85) return 'HIGH';
  return 'CRITICAL';
};

/* ==============================
   CORE DISCOUNT LOGIC
============================== */

const calculateDiscount = (expiryRisk, quantityRisk) => {
  if (expiryRisk === 'EXPIRED') {
    return {
      discount: 0,
      reason: 'Expired product — not for sale'
    };
  }

  if (expiryRisk === 'CRITICAL' || quantityRisk === 'CRITICAL') {
    return {
      discount: 40,
      reason: 'High expiry or overstock risk — aggressive clearance recommended'
    };
  }

  if (expiryRisk === 'HIGH' && quantityRisk === 'MEDIUM') {
    return {
      discount: 25,
      reason: 'Expiry risk increasing — priority sale suggested'
    };
  }

  if (expiryRisk === 'MEDIUM' && quantityRisk === 'MEDIUM') {
    return {
      discount: 15,
      reason: 'Moderate risk — light discount can improve turnover'
    };
  }

  if (expiryRisk === 'LOW' && quantityRisk === 'HIGH') {
    return {
      discount: 8,
      reason: 'Overstock detected — small discount can help movement'
    };
  }

  return {
    discount: 0,
    reason: 'Inventory looks healthy — no discount needed'
  };
};

/* ==============================
   PUBLIC SERVICE FUNCTION
============================== */

const getDiscountSuggestionForBatch = async (batchId) => {
  const result = await pool.query(
    `SELECT 
  batch_id,
  quantity_available,
  expiry_date,
  mfd_date
FROM batches
WHERE batch_id = $1`,
    [batchId]
  );

  if (!result.rowCount) {
    throw new Error('Batch not found');
  }

  const batch = result.rows[0];
  const today = new Date();

  /* ---------- EXPIRY RISK ---------- */
  let expiryRisk = 'LOW';

  if (new Date(batch.expiry_date) < today) {
    expiryRisk = 'EXPIRED';
  } else if (batch.mfd_date) {
    const totalShelfLife = daysBetween(
      new Date(batch.mfd_date),
      new Date(batch.expiry_date)
    );
    const usedShelfLife = daysBetween(
      new Date(batch.mfd_date),
      today
    );

    const usedPercent = (usedShelfLife / totalShelfLife) * 100;
    expiryRisk = getExpiryRiskFromShelfLife(usedPercent);
  } else {
    // Fallback: expiry-based only
    const daysLeft = daysBetween(today, new Date(batch.expiry_date));
    if (daysLeft <= 3) expiryRisk = 'CRITICAL';
    else if (daysLeft <= 7) expiryRisk = 'HIGH';
    else if (daysLeft <= 14) expiryRisk = 'MEDIUM';
  }

  /* ---------- QUANTITY RISK ---------- */
  const quantityRisk = getQuantityRisk(batch.quantity);

  /* ---------- FINAL DECISION ---------- */
  const decision = calculateDiscount(expiryRisk, quantityRisk);

  return {
    batch_id: batch.batch_id,
    expiry_risk: expiryRisk,
    quantity_risk: quantityRisk,
    suggested_discount_percent: decision.discount,
    explanation: decision.reason
  };
};

module.exports = {
  getDiscountSuggestionForBatch
};
