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

    const finalBillDate = billDate ? billDate : new Date().toLocaleDateString('en-CA');

    const initialPayments = [];
    if (amountPaid > 0) {
      initialPayments.push({
        amount: Number(amountPaid),
        date: finalBillDate,
        mode: 'Cash'
      });
    }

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
      payments: initialPayments,
      currentDue,
    });
    await newBill.save();

    for (const item of items) {
      if (item.itemId) {
        await Item.findByIdAndUpdate(
          item.itemId,
          { $inc: { qty: -item.qty } },
          { returnDocument: 'after' } // Mongoose warning fix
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

// 3. GET: Sales Stats
router.get('/stats/sales', async (req, res) => {
  try {
    const todayString = new Date().toLocaleDateString('en-CA'); 
    const d = new Date(); d.setDate(d.getDate() - 7);
    const lastWeekString = d.toLocaleDateString('en-CA');
    const m = new Date(); m.setMonth(m.getMonth() - 1);
    const lastMonthString = m.toLocaleDateString('en-CA');

    const dailySales = await Bill.aggregate([{ $match: { billDate: todayString } }, { $group: { _id: null, total: { $sum: "$totalAmount" }, count: { $sum: 1 } } }]);
    const weeklySales = await Bill.aggregate([{ $match: { billDate: { $gte: lastWeekString, $lte: todayString } } }, { $group: { _id: null, total: { $sum: "$totalAmount" }, count: { $sum: 1 } } }]);
    const monthlySales = await Bill.aggregate([{ $match: { billDate: { $gte: lastMonthString, $lte: todayString } } }, { $group: { _id: null, total: { $sum: "$totalAmount" }, count: { $sum: 1 } } }]);

    res.json({
      daily: dailySales[0] || { total: 0, count: 0 },
      weekly: weeklySales[0] || { total: 0, count: 0 },
      monthly: monthlySales[0] || { total: 0, count: 0 },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 4. GET: Profit Stats
router.get('/stats/profit', async (req, res) => {
  try {
    const todayString = new Date().toLocaleDateString('en-CA');
    const d = new Date(); d.setDate(1);
    const firstDayOfMonthString = d.toLocaleDateString('en-CA');
    const y = new Date(); y.setMonth(0, 1);
    const firstDayOfYearString = y.toLocaleDateString('en-CA');

    const overallStats = await Bill.aggregate([{ $match: { currentDue: 0 } }, { $group: { _id: null, totalSale: { $sum: "$totalAmount" }, totalProfit: { $sum: "$totalProfit" }, billsCount: { $sum: 1 } } }]);
    const yearlyStats = await Bill.aggregate([{ $match: { currentDue: 0, billDate: { $gte: firstDayOfYearString, $lte: todayString } } }, { $group: { _id: null, totalSale: { $sum: "$totalAmount" }, totalProfit: { $sum: "$totalProfit" }, billsCount: { $sum: 1 } } }]);
    const monthlyStats = await Bill.aggregate([{ $match: { currentDue: 0, billDate: { $gte: firstDayOfMonthString, $lte: todayString } } }, { $group: { _id: null, totalSale: { $sum: "$totalAmount" }, totalProfit: { $sum: "$totalProfit" }, billsCount: { $sum: 1 } } }]);
    const dailyStats = await Bill.aggregate([{ $match: { currentDue: 0, billDate: todayString } }, { $group: { _id: null, totalSale: { $sum: "$totalAmount" }, totalProfit: { $sum: "$totalProfit" }, billsCount: { $sum: 1 } } }]);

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

// 6. PUT: Update Bill & Payment History (Naya Date Option ke saath)
router.put('/:id', async (req, res) => {
  try {
    // NAYA: paymentDate destructure kiya
    const { amountPaid, currentDue, paymentStatus, paymentMode, paymentDate } = req.body;
    const bill = await Bill.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });

    const oldPaid = bill.amountPaid || 0;
    const newPaid = Number(amountPaid);

    let updatedPayments = bill.payments || [];
    if (newPaid > oldPaid) {
      const newPaymentAmount = newPaid - oldPaid;
      updatedPayments.push({
        amount: newPaymentAmount,
        // NAYA: Agar paymentDate aayi hai toh wo use karein, warna aaj ki date
        date: paymentDate ? paymentDate : new Date().toLocaleDateString('en-CA'),
        mode: paymentMode || 'Cash'
      });
    }

    // Profit calculate karein
    let actualTotalProfit = 0;
    for (let i = 0; i < bill.items.length; i++) {
      const dbItem = await Item.findById(bill.items[i].itemId);
      if (dbItem) {
        actualTotalProfit += (bill.items[i].price - (dbItem.purchasePrice || 0)) * bill.items[i].qty;
      }
    }

    let realizedProfit = 0;
    if (bill.totalAmount > 0) {
      realizedProfit = (newPaid / bill.totalAmount) * actualTotalProfit;
    }

    let profitPercentage = bill.totalAmount > 0 ? (actualTotalProfit / bill.totalAmount) * 100 : 0;

    const updatedBill = await Bill.findByIdAndUpdate(
      req.params.id,
      { 
        amountPaid: newPaid,
        currentDue: Number(currentDue),
        paymentStatus: newPaid >= bill.totalAmount ? 'Paid' : 'Partial',
        payments: updatedPayments,
        totalProfit: Math.round(realizedProfit),
        profitPercentage: Math.round(profitPercentage * 100) / 100
      },
      { returnDocument: 'after' } // Mongoose warning fix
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
        await Item.findByIdAndUpdate(item.itemId, { $inc: { qty: item.qty } }, { returnDocument: 'after' });
      }
    }

    await Bill.findByIdAndDelete(req.params.id);
    res.json({ message: 'Bill deleted and stock restored' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 8. HARD FIX: Purane bills ko fix karne ke liye
router.get('/fix-old-bills', async (req, res) => {
  try {
    const bills = await Bill.find();
    let count = 0;

    for (let bill of bills) {
      if (bill.customerName.includes("Rahul")) {
        bill.billDate = "2026-12-07";
      } else {
        bill.billDate = "2026-12-06";
      }

      let currentTotalProfit = 0;
      for (let i = 0; i < bill.items.length; i++) {
        const dbItem = await Item.findById(bill.items[i].itemId);
        if (dbItem) {
          currentTotalProfit += (bill.items[i].price - (dbItem.purchasePrice || 0)) * bill.items[i].qty;
        }
      }
      
      if (bill.currentDue === 0) {
        bill.totalProfit = currentTotalProfit;
      } else {
        bill.totalProfit = Math.round((bill.amountPaid / bill.totalAmount) * currentTotalProfit);
      }
      
      bill.profitPercentage = bill.totalAmount > 0 ? Math.round((currentTotalProfit / bill.totalAmount) * 10000) / 100 : 0;
      await bill.save();
      count++;
    }

    res.json({ message: `Success! ${count} bills fix ho gaye hain.` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 9. NAYA: Specific Payment ko Edit karne ke liye (Date, Mode, Amount)
router.put('/:billId/payment/:paymentId', async (req, res) => {
  try {
    const { newAmount, newMode, newDate } = req.body;
    const bill = await Bill.findById(req.params.billId);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });

    // Us specific payment ko dhoondhein aur update karein
    const paymentIndex = bill.payments.findIndex(p => p._id.toString() === req.params.paymentId);
    if (paymentIndex === -1) return res.status(404).json({ message: 'Payment not found' });

    const oldPaymentAmount = bill.payments[paymentIndex].amount;
    
    // Payment details update karein
    bill.payments[paymentIndex].amount = Number(newAmount);
    bill.payments[paymentIndex].mode = newMode;
    bill.payments[paymentIndex].date = newDate;

    // Bill ka total paid amount recalculate karein
    const diff = Number(newAmount) - oldPaymentAmount;
    bill.amountPaid = bill.amountPaid + diff;
    bill.currentDue = bill.totalAmount - bill.amountPaid;
    bill.paymentStatus = bill.currentDue <= 0 ? 'Paid' : 'Partial';

    await bill.save();
    res.json({ message: 'Payment updated successfully', bill });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 10. NAYA ROUTE: Bill mein naya payment add karne ke liye
router.post('/:id/payments', async (req, res) => {
  try {
    const { amount, date, mode } = req.body;
    const bill = await Bill.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });

    const newPaymentAmount = Number(amount);
    
    // Naya payment history mein add karein
    bill.payments.push({
      amount: newPaymentAmount,
      date: date || new Date().toLocaleDateString('en-CA'),
      mode: mode || 'Cash'
    });

    // Total paid amount update karein
    bill.amountPaid = bill.amountPaid + newPaymentAmount;
    bill.currentDue = bill.totalAmount - bill.amountPaid;
    
    // Agar due 0 ho gaya toh status Paid
    if (bill.currentDue <= 0) {
      bill.currentDue = 0;
      bill.paymentStatus = 'Paid';
    } else {
      bill.paymentStatus = 'Partial';
    }

    // Profit recalculate karein (Sirf paid portion ka)
    let actualTotalProfit = 0;
    for (let i = 0; i < bill.items.length; i++) {
      const dbItem = await Item.findById(bill.items[i].itemId);
      if (dbItem) {
        actualTotalProfit += (bill.items[i].price - (dbItem.purchasePrice || 0)) * bill.items[i].qty;
      }
    }
    let realizedProfit = (bill.amountPaid / bill.totalAmount) * actualTotalProfit;
    bill.totalProfit = Math.round(realizedProfit);

    await bill.save();
    res.json({ message: 'Payment added successfully', bill });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;