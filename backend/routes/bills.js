import express from 'express';
import Bill from '../models/Bill.js';
import Item from '../models/Item.js';

const router = express.Router();

// 1. POST: Create a new bill and deduct stock
router.post('/', async (req, res) => {
  try {
    const { customerName, items, totalQty, totalAmount, prevDues, amountPaid, currentDue } = req.body;

    // Validation check
    if (!customerName || !items || items.length === 0) {
      return res.status(400).json({ message: 'Customer name and items are required' });
    }

    // Create the Bill
    const newBill = new Bill({
      customerName,
      items,
      totalQty,
      totalAmount,
      prevDues: prevDues || 0,
      amountPaid: amountPaid || 0,
      currentDue,
    });
    await newBill.save();

    // Deduct Stock for each item
    for (const item of items) {
      if (item.itemId) {
        await Item.findByIdAndUpdate(
          item.itemId,
          { $inc: { qty: -item.qty } },
          { new: true }
        );
      }
    }

    res.status(201).json({ message: 'Bill generated and stock updated', bill: newBill });
  } catch (err) {
    console.error("Backend Error:", err);
    res.status(500).json({ message: err.message });
  }
});

// 2. GET: Saare bills ki history (Latest pehle)
router.get('/', async (req, res) => {
  try {
    const bills = await Bill.find().sort({ createdAt: -1 });
    res.json(bills);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. GET: Sales Stats (Daily, Weekly, Monthly)
router.get('/stats/sales', async (req, res) => {
  try {
    const now = new Date();
    
    // Aaj ka start
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    // Haftay ka start (7 din pehle)
    const lastWeek = new Date(today);
    lastWeek.setDate(lastWeek.getDate() - 7);
    // Mahine ka start
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());

    // Aggregation queries
    const dailySales = await Bill.aggregate([
      { $match: { createdAt: { $gte: today } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" }, count: { $sum: 1 } } }
    ]);

    const weeklySales = await Bill.aggregate([
      { $match: { createdAt: { $gte: lastWeek } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" }, count: { $sum: 1 } } }
    ]);

    const monthlySales = await Bill.aggregate([
      { $match: { createdAt: { $gte: lastMonth } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" }, count: { $sum: 1 } } }
    ]);

    res.json({
      daily: dailySales[0] || { total: 0, count: 0 },
      weekly: weeklySales[0] || { total: 0, count: 0 },
      monthly: monthlySales[0] || { total: 0, count: 0 },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}
);
// 4. GET: Overall, Yearly & Monthly Profit Stats
router.get('/stats/profit', async (req, res) => {
  try {
    const now = new Date();
    
    // Aaj ka start
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    // Mahine ka start
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    // Saal ka start
    const firstDayOfYear = new Date(now.getFullYear(), 0, 1);

    // 1. Overall (Sabhi time ka)
    const overallStats = await Bill.aggregate([
      { $group: { 
          _id: null, 
          totalSale: { $sum: "$totalAmount" }, 
          totalProfit: { $sum: "$totalProfit" },
          billsCount: { $sum: 1 }
      } }
    ]);

    // 2. Yearly (Is saal ka)
    const yearlyStats = await Bill.aggregate([
      { $match: { createdAt: { $gte: firstDayOfYear } } },
      { $group: { 
          _id: null, 
          totalSale: { $sum: "$totalAmount" }, 
          totalProfit: { $sum: "$totalProfit" },
          billsCount: { $sum: 1 }
      } }
    ]);

    // 3. Monthly (Is mahine ka)
    const monthlyStats = await Bill.aggregate([
      { $match: { createdAt: { $gte: firstDayOfMonth } } },
      { $group: { 
          _id: null, 
          totalSale: { $sum: "$totalAmount" }, 
          totalProfit: { $sum: "$totalProfit" },
          billsCount: { $sum: 1 }
      } }
    ]);

    // 4. Daily (Aaj ka)
    const dailyStats = await Bill.aggregate([
      { $match: { createdAt: { $gte: today } } },
      { $group: { 
          _id: null, 
          totalSale: { $sum: "$totalAmount" }, 
          totalProfit: { $sum: "$totalProfit" },
          billsCount: { $sum: 1 }
      } }
    ]);

    res.json({
      overall: overallStats[0] || { totalSale: 0, totalProfit: 0, billsCount: 0 },
      yearly: yearlyStats[0] || { totalSale: 0, totalProfit: 0, billsCount: 0 },
      monthly: monthlyStats[0] || { totalSale: 0, totalProfit: 0, billsCount: 0 },
      daily: dailyStats[0] || { totalSale: 0, totalProfit: 0, billsCount: 0 }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 1. GET: Customer ke naam se total due nikaalne ke liye
router.get('/customer-due/:name', async (req, res) => {
  try {
    const customerName = req.params.name;
    // Us customer ke saare bills ka total currentDue nikaalenge
    const bills = await Bill.find({ customerName: { $regex: new RegExp('^' + customerName + '$', 'i') } });
    const totalDue = bills.reduce((sum, bill) => sum + bill.currentDue, 0);
    
    res.json({ customerName, totalDue });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. DELETE: Kisi bill ko delete karne ke liye
router.delete('/:id', async (req, res) => {
  try {
    const deletedBill = await Bill.findByIdAndDelete(req.params.id);
    if (!deletedBill) return res.status(404).json({ message: 'Bill not found' });
    res.json({ message: 'Bill deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
export default router;