const batchModel = require('../models/batch.model');
const productModel = require('../models/product.model');

exports.addBatch = async (req, res) => {
  try {
    const { barcode, expiry_date, quantity } = req.body;

    if (!barcode || !expiry_date || !quantity) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const product = await productModel.findByBarcode(barcode);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const batch = await batchModel.createBatch({
      product_id: product.product_id,
      expiry_date,
      quantity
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
