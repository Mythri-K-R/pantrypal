const batchModel = require('../models/batch.model');
const productModel = require('../models/product.model');

exports.addBatch = async (req, res) => {
  try {
    const { barcode, product_id, expiry_date, mfd_date, quantity, quantity_available, price } = req.body;

    // Accept either barcode or product_id
    let product = null;
    if (barcode) {
      product = await productModel.findByBarcode(barcode);
      if (!product) {
        return res.status(404).json({ error: 'Product not found for barcode' });
      }
    } else if (product_id) {
      // Direct product_id provided (from frontend lookup)
      product = { product_id };
    } else {
      return res.status(400).json({ error: 'Barcode or product_id is required' });
    }

    if (!expiry_date || !(quantity || quantity_available)) {
      return res.status(400).json({ error: 'expiry_date and quantity are required' });
    }

    const batch = await batchModel.createBatch({
      product_id: product.product_id,
      expiry_date,
      quantity: quantity || quantity_available,
      mfd_date: mfd_date || null,
      price: price || null
    });

    res.status(201).json({
      message: 'Batch added successfully',
      batch
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add batch' });
  }
};
