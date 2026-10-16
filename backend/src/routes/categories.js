const express = require('express');
const { pool } = require('../config/database');

const router = express.Router();

/**
 * GET /api/categories
 * Get all service categories (public)
 */
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM service_categories ORDER BY name ASC'
    );

    const categories = result.rows.map(c => ({
      id: c.id,
      name: c.name,
      icon: c.icon,
      description: c.description,
      priceStart: c.price_start,
    }));

    res.json({ categories });

  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * GET /api/categories/:id
 * Get single category
 */
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM service_categories WHERE id = $1',
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Catégorie non trouvée' });
    }

    const c = result.rows[0];
    res.json({
      category: {
        id: c.id,
        name: c.name,
        icon: c.icon,
        description: c.description,
        priceStart: c.price_start,
      },
    });

  } catch (error) {
    console.error('Get category error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
