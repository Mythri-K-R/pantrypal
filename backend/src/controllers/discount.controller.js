/**
 * 🎯 SMART DISCOUNT CONTROLLER
 */

const discountService = require('../services/discount.service');
const pool = require('../config/db');

exports.getDiscountSuggestion = async (req, res) => {
  try {
    const { batchId } = req.params;

    const suggestion =
      await discountService.getDiscountSuggestionForBatch(batchId);

    res.json({
      success: true,
      suggestion
    });

  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

/**
 * Get discount suggestions for all batches of a product by barcode
 */
exports.getDiscountsByBarcode = async (req, res) => {
  try {
    const { barcode } = req.params;

    // Find product by barcode
    const productRes = await pool.query(
      `SELECT product_id, product_name, brand FROM products WHERE barcode = $1`,
      [barcode]
    );

    if (!productRes.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const product = productRes.rows[0];

    // Fetch all non-empty batches for this product, sorted by expiry (earliest first)
    const batchesRes = await pool.query(
      `SELECT batch_id, quantity_available, expiry_date, mfd_date
       FROM batches
       WHERE product_id = $1 AND quantity_available > 0
       ORDER BY expiry_date ASC`,
      [product.product_id]
    );

    if (!batchesRes.rowCount) {
      return res.json({
        success: true,
        product,
        batches: [],
        message: 'No active batches for this product'
      });
    }

    // Get discount suggestion for each batch
    const batchesWithDiscounts = [];
    for (const batch of batchesRes.rows) {
      try {
        const suggestion = await discountService.getDiscountSuggestionForBatch(batch.batch_id);
        batchesWithDiscounts.push(suggestion);
      } catch (err) {
        // If discount calculation fails for one batch, continue with others
      }
    }

    res.json({
      success: true,
      product,
      batches: batchesWithDiscounts,
      message: batchesWithDiscounts.length > 0 ? 'Discount suggestions loaded' : 'No batches require discounts'
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

