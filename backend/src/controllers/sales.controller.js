const saleModel = require('../models/sale.model');

const pool = require('../config/db');

exports.createSale = async (req, res) => {
  try {
    const { items } = req.body;
    const user = req.user;

    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!items?.length) return res.status(400).json({ error: 'Items are required' });

    // Resolve retailer_id from retailers table using user.user_id or phone
    let retailerRow = await pool.query(
      `SELECT retailer_id FROM retailers WHERE user_id = $1 OR contact_phone = $2 LIMIT 1`,
      [user.user_id, user.phone]
    );

    let retailer_id;
    if (retailerRow.rowCount) {
      retailer_id = retailerRow.rows[0].retailer_id;
    } else {
      // Create a simple retailer entry linked to this user
      const insert = await pool.query(
        `INSERT INTO retailers (retailer_name, contact_phone, user_id, created_at)
         VALUES ($1, $2, $3, NOW()) RETURNING retailer_id`,
        [`Store ${user.phone}`, user.phone, user.user_id]
      );
      retailer_id = insert.rows[0].retailer_id;
    }

    const sale = await saleModel.createSale({ retailer_id, items });

    res.status(201).json({
      message: 'Sale created successfully',
      sale_id: sale.sale_id,
      passcode: sale.passcode,
      total_price: sale.total_price,
      created_at: sale.created_at
    });

  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
};

exports.getSalesHistory = async (req, res) => {
  try {
    console.log("DEBUG req.user:", req.user);

    const retailer_id = req.user?.user_id;

    if (!retailer_id) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const sales = await saleModel.getSalesByRetailer(retailer_id);

    res.json({
      message: 'Sales history retrieved',
      sales
    });

  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
};

exports.getSaleDetails = async (req, res) => {
  try {
    const { saleId } = req.params;
    const retailer_id = req.user?.user_id;

    if (!retailer_id) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const sale = await saleModel.getSaleById(saleId);

    // Verify sale belongs to this retailer
    if (sale.retailer_id !== retailer_id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    res.json({
      message: 'Sale details retrieved',
      sale
    });

  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
};

exports.claimByPasscode = async (req, res) => {
  try {
    const { passcode } = req.body;

    if (!passcode) {
      return res.status(400).json({ error: 'Passcode is required' });
    }

    const sale = await saleModel.getSaleByPasscode(passcode);

    res.json({
      message: 'Purchase claimed successfully',
      purchase: sale
    });

  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
};

