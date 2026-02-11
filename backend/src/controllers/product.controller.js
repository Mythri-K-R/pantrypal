const productModel = require('../models/product.model');

exports.addOrGetProductByBarcode = async (req, res) => {
  try {
    const { barcode, product_name, brand, category, unit } = req.body;

    if (!barcode) {
      return res.status(400).json({ error: 'Barcode is required' });
    }

    let product = await productModel.findByBarcode(barcode);

    // If product already exists
    if (product) {
      return res.json({
        message: 'Product already exists',
        product
      });
    }

    // Create new product
    if (!product_name) {
      return res.status(400).json({
        error: 'Product not found. Product details required to create.'
      });
    }

    product = await productModel.createProduct({
      barcode,
      product_name,
      brand,
      category,
      unit
    });

    res.status(201).json({
      message: 'Product created successfully',
      product
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Product operation failed' });
  }
};
