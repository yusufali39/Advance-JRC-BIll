import express from 'express';
import Bill from '../models/Bill.js';
import Item from '../models/Item.js';

const router = express.Router();

// 1. POST: Create a new bill
router.post('/', async (req, res) => {
  try {
    const { customerName, billDate, items, totalQty, totalAmount, prevDues, amountPaid, currentDue } = req.body;

    if (!customerName || !items || items.length === 0) {
      return res.status(400).json({ message: 'Customer name and items are required' });
    }

    let totalProfit = 0;
    for (let i = 0; i < items.length; i++) {
      const dbItem = await Item.findById(items[i].itemId);
      if (dbItem) {
        const itemProfit = (items[i].price - (dbItem.purchasePrice || 0)) * items[i].qty;
        totalProfit += itemProfit;
      }
    }

    let profitPercentage = 0;
    if (totalAmount > 0) {
      profitPercentage = (totalProfit / totalAmount) * 100;
    }

    // Date ko string format mein save karein (YYYY-MM-DD)
    const finalBillDate = billDate ? billDate : new Date().toLocaleDateString('en-CA');

    const newBill = new Bill({
      customerName,
      billDate: finalBillDate,
      items,
      totalQty,
      totalAmount,
      totalProfit: totalProfit,
      profitPercentage: Math.round(profitPercentage * 100) / 100,
      prevDues: prevDues || 0,
      amountPaid: amountPaid || 0,
      currentDue,
    });
    await newBill.save();

    for (const item of items) {
      if (item.itemId) {
        await Item.findByIdAndUpdate(
          item.itemId,
          { $inc: { qty: -item.qty } },
          { new: true }
        );
      }
    }

    res.status(201).json({ message: 'Bill generated', bill: newBill });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. GET: History
router.get('/', async (req, res) => {
  try {
    const bills = await Bill.find().sort({ billDate: -1 });
    const updatedBills = await Promise.all(bills.map(async (bill) => {
      let currentTotalProfit = 0;
      for (let i = 0; i < bill.items.length; i++) {
        const dbItem = await Item.findById(bill.items[i].itemId);
        if (dbItem) {
          currentTotalProfit += (bill.items[i].price - (dbItem.purchasePrice || 0)) * bill.items[i].qty;
        }
      }
      let currentProfitPercentage = bill.totalAmount > 0 ? (currentTotalProfit / bill.totalAmount) * 100 : 0;
      if (bill.totalProfit !== currentTotalProfit) {
        bill.totalProfit = currentTotalProfit;
        bill.profitPercentage = Math.round(currentProfitPercentage * 100) / 100;
        await bill.save();
      }
      return bill;
    }));
    res.json(updatedBills);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. GET: Sales Stats (String Date)
router.get('/stats/sales', async (req, res) => {
  try {
    const todayString = new Date().toLocaleDateString('en-CA'); // "2026-12-07"
    
    const d = new Date();
    d.setDate(d.getDate() - 7);
    const lastWeekString = d.toLocaleDateString('en-CA');
    
    const m = new Date();
    m.setMonth(m.getMonth() - 1);
    const lastMonthString = m.toLocaleDateString('en-CA');

    const dailySales = await Bill.aggregate([
      { $match: { billDate: todayString } },
      { $group: { _id: null, total: { $sum: "$totalAmount" }, count: { $sum: 1 } } }
    ]);

    const weeklySales = await Bill.aggregate([
      { $match: { billDate: { $gte: lastWeekString, $lte: todayString } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" }, count: { $sum: 1 } } }
    ]);

    const monthlySales = await Bill.aggregate([
      { $match: { billDate: { $gte: lastMonthString, $lte: todayString } } },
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
});

// 4. GET: Profit Stats (String Date)
router.get('/stats/profit', async (req, res) => {
  try {
    const todayString = new Date().toLocaleDateString('en-CA');
    
    const d = new Date();
    d.setDate(1);
    const firstDayOfMonthString = d.toLocaleDateString('en-CA');
    
    const y = new Date();
    y.setMonth(0, 1);
    const firstDayOfYearString = y.toLocaleDateString('en-CA');

    const overallStats = await Bill.aggregate([
      { $group: { _id: null, totalSale: { $sum: "$totalAmount" }, totalProfit: { $sum: "$totalProfit" }, billsCount: { $sum: 1 } } }
    ]);

    const yearlyStats = await Bill.aggregate([
      { $match: { billDate: { $gte: firstDayOfYearString, $lte: todayString } } },
      { $group: { _id: null, totalSale: { $sum: "$totalAmount" }, totalProfit: { $sum: "$totalProfit" }, billsCount: { $sum: 1 } } }
    ]);

    const monthlyStats = await Bill.aggregate([
      { $match: { billDate: { $gte: firstDayOfMonthString, $lte: todayString } } },
      { $group: { _id: null, totalSale: { $sum: "$totalAmount" }, totalProfit: { $sum: "$totalProfit" }, billsCount: { $sum: 1 } } }
    ]);

    const dailyStats = await Bill.aggregate([
      { $match: { billDate: todayString } },
      { $group: { _id: null, totalSale: { $sum: "$totalAmount" }, totalProfit: { $sum: "$totalProfit" }, billsCount: { $sum: 1 } } }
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

// 5. GET: Customer Due
router.get('/customer-due/:name', async (req, res) => {
  try {
    const customerName = req.params.name;
    const bills = await Bill.find({ customerName: { $regex: new RegExp('^' + customerName + '$', 'i') } });
    const totalDue = bills.reduce((sum, bill) => sum + bill.currentDue, 0);
    res.json({ customerName, totalDue });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 6. PUT: Update Bill
router.put('/:id', async (req, res) => {
  try {
    const { amountPaid, currentDue, paymentStatus } = req.body;
    const bill = await Bill.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });

    let totalProfit = 0;
    for (let i = 0; i < bill.items.length; i++) {
      const dbItem = await Item.findById(bill.items[i].itemId);
      if (dbItem) {
        totalProfit += (bill.items[i].price - (dbItem.purchasePrice || 0)) * bill.items[i].qty;
      }
    }

    let profitPercentage = bill.totalAmount > 0 ? (totalProfit / bill.totalAmount) * 100 : 0;

    const updatedBill = await Bill.findByIdAndUpdate(
      req.params.id,
      { 
        amountPaid: Number(amountPaid),
        currentDue: Number(currentDue),
        paymentStatus: paymentStatus || 'Partial',
        totalProfit: totalProfit,
        profitPercentage: Math.round(profitPercentage * 100) / 100
      },
      { new: true }
    );

    res.json(updatedBill);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 7. DELETE: Delete Bill & Restore Stock
router.delete('/:id', async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });

    for (const item of bill.items) {
      if (item.itemId) {
        await Item.findByIdAndUpdate(item.itemId, { $inc: { qty: item.qty } }, { new: true });
      }
    }

    await Bill.findByIdAndDelete(req.params.id);
    res.json({ message: 'Bill deleted and stock restored' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 8. HARD FIX: Database mein date ko sahi String format (YYYY-MM-DD) mein badalna
router.get('/fix-old-bills', async (req, res) => {
  try {
    const bills = await Bill.find();
    let count = 0;

    for (let bill of bills) {
      // Agar Rahul Kumar ka bill hai, toh aaj ki date (2026-12-07)
      if (bill.customerName.includes("Rahul")) {
        bill.billDate = "2026-12-07";
      } 
      // Baaki sabhi bills ko purani date (2026-12-06) par set kar dein
      else {
        bill.billDate = "2026-12-06";
      }

      // Profit recalculate karein taaki sab sync ho jaye
      let currentTotalProfit = 0;
      for (let i = 0; i < bill.items.length; i++) {
        const dbItem = await Item.findById(bill.items[i].itemId);
        if (dbItem) {
          currentTotalProfit += (bill.items[i].price - (dbItem.purchasePrice || 0)) * bill.items[i].qty;
        }
      }
      let currentProfitPercentage = bill.totalAmount > 0 ? (currentTotalProfit / bill.totalAmount) * 100 : 0;

      bill.totalProfit = currentTotalProfit;
      bill.profitPercentage = Math.round(currentProfitPercentage * 100) / 100;
      
      await bill.save();
      count++;
    }

    res.json({ message: `Success! ${count} bills ki date sahi String format mein fix ho gayi.` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;