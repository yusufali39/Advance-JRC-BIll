import express from 'express';
import Item from '../models/Item.js';

const router = express.Router();

// GET all items (with filters)
router.get('/', async (req, res) => {
  try {
    const { search, category, stock } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { supplier: { $regex: search, $options: 'i' } },
      ];
    }
    if (category && category !== 'all') query.category = category;
    if (stock === 'low') {
      query.$expr = {
        $and: [{ $gt: ['$qty', 0] }, { $lte: ['$qty', '$threshold'] }],
      };
    } else if (stock === 'out') {
      query.qty = 0;
    }

    const items = await Item.find(query).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET stats
router.get('/stats', async (_req, res) => {
  try {
    const items = await Item.find();
    const stockValue = items.reduce((s, i) => s + i.price * i.qty, 0);
    const lowStock = items.filter(i => i.qty > 0 && i.qty <= i.threshold).length;
    const outStock = items.filter(i => i.qty === 0).length;
    const suppliers = new Set(
      items.map(i => i.supplier).filter(s => s && s.trim())
    ).size;

    res.json({
      totalItems: items.length,
      stockValue,
      lowStock: lowStock + outStock,
      suppliers,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create single item
router.post('/', async (req, res) => {
  try {
    const item = new Item(req.body);
    res.status(201).json(await item.save());
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// --- BULK IMPORT (SMART UPDATE) ---
router.post('/bulk', async (req, res) => {
  try {
    const items = req.body;
    
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'No items provided for import' });
    }

    let insertedCount = 0;
    let updatedCount = 0;

    for (const item of items) {
      // Check if item already exists (matching name and category)
      const existingItem = await Item.findOne({ 
        name: item.name, 
        category: item.category 
      });

      if (existingItem) {
        // Update existing item
        existingItem.qty = item.qty;
        existingItem.price = item.price;
        existingItem.purchasePrice = item.purchasePrice || existingItem.purchasePrice;
        existingItem.threshold = item.threshold || existingItem.threshold;
        
        await existingItem.save();
        updatedCount++;
      } else {
        // Create new item
        await Item.create(item);
        insertedCount++;
      }
    }
    
    res.status(201).json({ 
      message: `Import Successful! ${insertedCount} naye items add hue, ${updatedCount} purane items update hue.`,
      inserted: insertedCount,
      updated: updatedCount
    });

  } catch (err) {
    console.error("Bulk Import Error:", err);
    res.status(500).json({ message: err.message });
  }
});

// PUT update
router.put('/:id', async (req, res) => {
  try {
    const updated = await Item.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ message: 'Not found' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Item.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;