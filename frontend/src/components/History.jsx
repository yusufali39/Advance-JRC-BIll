import { useEffect, useState } from 'react';
import * as api from '../api';

export default function History({ onBack }) {
  const [bills, setBills] = useState([]);
  const [stats, setStats] = useState({
    daily: { total: 0, count: 0 },
    weekly: { total: 0, count: 0 },
    monthly: { total: 0, count: 0 }
  });
  const [loading, setLoading] = useState(true);

  // --- Date Filter States ---
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filteredBills, setFilteredBills] = useState([]);

  // Edit Modal States
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  
  // NAYA: Naya Payment Add karne ke states
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);

  const fetchHistory = async () => {
    try {
      const [billsRes, statsRes] = await Promise.all([
        api.getBills(),
        api.getSalesStats()
      ]);
      setBills(billsRes.data);
      setFilteredBills(billsRes.data); 
      setStats(statsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // --- Date Filter Logic ---
  useEffect(() => {
    let result = bills;

    if (fromDate) {
      result = result.filter(bill => bill.billDate >= fromDate);
    }
    if (toDate) {
      result = result.filter(bill => bill.billDate <= toDate);
    }

    result.sort((a, b) => new Date(b.billDate) - new Date(a.billDate));
    setFilteredBills(result);
  }, [fromDate, toDate, bills]);

  // --- Total Due aur Customer-wise Due ---
  const customerDues = {};
  let grandTotalDue = 0;

  bills.forEach(bill => {
    if (bill.currentDue > 0) {
      grandTotalDue += bill.currentDue;
      if (customerDues[bill.customerName]) {
        customerDues[bill.customerName] += bill.currentDue;
      } else {
        customerDues[bill.customerName] = bill.currentDue;
      }
    }
  });

  const sortedCustomerDues = Object.entries(customerDues).sort(([,a], [,b]) => b - a);

  // --- Overall Profit Calculation ---
  const overallRealizedProfit = bills.reduce((sum, bill) => {
    if (bill.currentDue === 0) return sum + (bill.totalProfit || 0);
    return sum;
  }, 0);

  const overallUpcomingProfit = bills.reduce((sum, bill) => {
    if (bill.currentDue > 0) {
      const totalProfit = bill.totalProfit || 0;
      const dueRatio = bill.currentDue / bill.totalAmount;
      return sum + (totalProfit * dueRatio);
    }
    return sum;
  }, 0);

  const overallTotalProfit = overallRealizedProfit + overallUpcomingProfit;

  const handleDeleteBill = async (id) => {
    const confirmDelete = window.confirm("Bill delete karne par stock wapas inventory mein chala jayega. Kya aap aage badhna chahte hain?");
    if (!confirmDelete) return;

    try {
      await api.deleteBill(id);
      fetchHistory();
      alert("Bill deleted & Stock restored!");
    } catch (err) {
      alert("Bill delete failed!");
    }
  };

  const handleEditClick = (bill) => {
    setEditingBill(bill);
    setPaymentAmount(''); // Default blank
    setPaymentMode('Cash'); 
    setPaymentDate(new Date().toISOString().split('T')[0]); 
    setEditModalOpen(true);
  };

  // NAYA: Naya payment add karne ka function
  const handleSavePayment = async () => {
    if (!paymentAmount || Number(paymentAmount) <= 0) return alert("Please enter valid amount");

    try {
      await api.addPaymentToBill(editingBill._id, {
        amount: Number(paymentAmount),
        date: paymentDate,
        mode: paymentMode
      });
      setEditModalOpen(false);
      fetchHistory();
      alert("Naya payment successfully add ho gaya!");
    } catch (err) {
      alert("Payment add failed!");
    }
  };

  if (loading) return <div className="text-center mt-5">Loading history...</div>;

  return (
    <div className="container app-wrapper">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="shop-heading text-dark">Bills & Sales History</h2>
        <button className="btn btn-outline-secondary" onClick={onBack}>
          <i className="fas fa-arrow-left"></i> Back
        </button>
      </div>

      {/* Stats Cards */}
      <div className="row g-4 mb-4">
        <div className="col-md-3">
          <div className="card ui-card p-3 text-center">
            <h6 className="text-muted">Today's Sale</h6>
            <h3 className="text-success fw-bold">₹{stats.daily.total}</h3>
            <small>{stats.daily.count} Bills</small>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card ui-card p-3 text-center">
            <h6 className="text-muted">Last 7 Days</h6>
            <h3 className="text-primary fw-bold">₹{stats.weekly.total}</h3>
            <small>{stats.weekly.count} Bills</small>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card ui-card p-3 text-center">
            <h6 className="text-muted">Last 30 Days</h6>
            <h3 className="text-warning fw-bold">₹{stats.monthly.total}</h3>
            <small>{stats.monthly.count} Bills</small>
          </div>
        </div>
        
        {/* Overall Profit Card */}
        <div className="col-md-3">
          <div className="card ui-card p-3 text-center border-info" style={{ background: '#f8fafc' }}>
            <h6 className="text-muted">Overall Profit</h6>
            <h3 className="text-dark fw-bold mb-1">₹{Math.round(overallTotalProfit)}</h3>
            <div className="d-flex justify-content-between px-2 mt-2" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
              <span className="text-success"><i className="fas fa-check-circle"></i> Realized: ₹{Math.round(overallRealizedProfit)}</span>
              <span className="text-danger"><i className="fas fa-clock"></i> Upcoming: ₹{Math.round(overallUpcomingProfit)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Total Due & Customer Dues Section */}
      <div className="row g-4 mb-4">
        <div className="col-md-4">
          <div className="card ui-card p-4 h-100 bg-danger text-white" style={{ background: 'linear-gradient(135deg, #dc3545, #b02a37)' }}>
            <h5 className="fw-bold mb-1"><i className="fas fa-exclamation-triangle"></i> Total Market Due</h5>
            <h1 className="fw-bold mb-0 display-4">₹{grandTotalDue.toLocaleString('en-IN')}</h1>
            <p className="mb-0 mt-2 opacity-75">Total outstanding amount to be collected</p>
          </div>
        </div>
        
        <div className="col-md-8">
          <div className="card ui-card h-100">
            <div className="card-header bg-white fw-bold py-3">
              <i className="fas fa-users text-primary"></i> Customer-wise Outstanding Dues
            </div>
            <div className="table-responsive" style={{ maxHeight: '200px' }}>
              <table className="table ui-table mb-0">
                <thead>
                  <tr>
                    <th>Customer Name</th>
                    <th className="text-end">Total Due Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedCustomerDues.length === 0 ? (
                    <tr><td colSpan="2" className="text-center py-4 text-success fw-bold"><i className="fas fa-check-circle"></i> No pending dues! All clear.</td></tr>
                  ) : (
                    sortedCustomerDues.map(([name, amount], idx) => (
                      <tr key={idx}>
                        <td className="fw-bold">{name}</td>
                        <td className="text-end text-danger fw-bold fs-5">₹{amount.toLocaleString('en-IN')}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Date Filter Section */}
      <div className="card ui-card p-4 mb-4 bg-light">
        <div className="row align-items-end">
          <div className="col-md-4">
            <label className="form-label fw-bold text-muted small">FROM DATE</label>
            <input 
              type="date" 
              className="form-control ui-input" 
              value={fromDate} 
              onChange={(e) => setFromDate(e.target.value)} 
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-bold text-muted small">TO DATE</label>
            <input 
              type="date" 
              className="form-control ui-input" 
              value={toDate} 
              onChange={(e) => setToDate(e.target.value)} 
            />
          </div>
          <div className="col-md-4 mt-3 mt-md-0">
            <button 
              className="btn btn-outline-secondary w-100" 
              onClick={() => { setFromDate(''); setToDate(''); }}
            >
              <i className="fas fa-sync-alt"></i> Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card ui-card">
        <div className="card-header ui-card-header">
          <i className="fas fa-history"></i> Recent Bills
        </div>
        <div className="table-responsive">
          <table className="table ui-table mb-0">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Profit</th>
                <th>Profit %</th>
                <th>Paid</th>
                <th>Due</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredBills.length === 0 ? (
                <tr><td colSpan="9" className="text-center py-4">No bills found for this date range.</td></tr>
              ) : (
                filteredBills.map((bill) => (
                  <tr key={bill._id} className={bill.currentDue > 0 ? 'table-danger' : ''}>
                    <td>{new Date(bill.billDate).toLocaleDateString('en-GB')}</td>
                    <td className="fw-bold">{bill.customerName}</td>
                    <td><span className="badge bg-secondary">{bill.totalQty} Pcs</span></td>
                    <td className="fw-bold text-success">₹{bill.totalAmount}</td>
                    <td className="text-primary fw-bold">₹{bill.totalProfit || 0}</td>
                    <td>
                      <span className={`badge ${bill.profitPercentage > 0 ? 'bg-success' : 'bg-danger'}`}>
                        {bill.profitPercentage || 0}%
                      </span>
                    </td>
                    <td>₹{bill.amountPaid}</td>
                    <td className="text-danger fw-bold">₹{bill.currentDue}</td>
                    <td>
                      <div className="d-flex gap-2">
                        <button className="btn btn-sm btn-primary" onClick={() => handleEditClick(bill)} title="Add New Payment">
                          <i className="fas fa-plus"></i>
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDeleteBill(bill._id)} title="Delete Bill & Restore Stock">
                          <i className="fas fa-trash-alt"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* NAYA: Add Payment Modal */}
      {editModalOpen && editingBill && (
        <div className="modal fade show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content" style={{ borderRadius: 16, border: 'none' }}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold"><i className="fas fa-plus-circle text-success"></i> Add New Payment</h5>
                <button type="button" className="btn-close" onClick={() => setEditModalOpen(false)}></button>
              </div>
              <div className="modal-body">
                <div className="alert alert-info py-2 mb-3">
                  <div className="d-flex justify-content-between">
                    <span>Customer: <strong>{editingBill.customerName}</strong></span>
                    <span>Total Bill: <strong>₹{editingBill.totalAmount}</strong></span>
                  </div>
                  <div className="d-flex justify-content-between mt-1">
                    <span className="text-success">Ab tak paid: <strong>₹{editingBill.amountPaid}</strong></span>
                    <span className="text-danger">Baki Due: <strong>₹{editingBill.currentDue}</strong></span>
                  </div>
                </div>
                
                <div className="mb-3">
                  <label className="form-label fw-bold text-muted small">Naya Payment Amount (₹)</label>
                  <input 
                    type="number" 
                    className="form-control ui-input" 
                    placeholder="Enter amount..."
                    value={paymentAmount} 
                    onChange={(e) => setPaymentAmount(e.target.value)} 
                  />
                </div>
                
                <div className="mb-3">
                  <label className="form-label fw-bold text-muted small">Payment Date</label>
                  <input 
                    type="date" 
                    className="form-control ui-input" 
                    value={paymentDate} 
                    onChange={(e) => setPaymentDate(e.target.value)} 
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-bold text-muted small">Payment Mode</label>
                  <select 
                    className="form-select ui-input" 
                    value={paymentMode} 
                    onChange={(e) => setPaymentMode(e.target.value)}
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer border-0">
                <button type="button" className="btn btn-light" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="button" className="btn btn-success" onClick={handleSavePayment}>
                  <i className="fas fa-save"></i> Add Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}