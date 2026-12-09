import { useEffect, useState } from 'react';
import * as api from '../api';

export default function DuesDashboard({ onBack }) {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- Month Filter State ---
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  // --- Edit Payment States ---
  const [editPaymentModalOpen, setEditPaymentModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [editAmount, setEditAmount] = useState(0);
  const [editMode, setEditMode] = useState('Cash');
  const [editDate, setEditDate] = useState('');

  // --- Customer History Modal State ---
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.getBills();
        setBills(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="text-center mt-5">Loading Dues Data...</div>;

  // Filter Bills by Month
  const filteredBills = bills.filter(bill => bill.billDate.startsWith(selectedMonth));

  // Customer-wise total due
  const customerDues = {};
  filteredBills.forEach(bill => {
    if (bill.currentDue > 0) {
      if (customerDues[bill.customerName]) {
        customerDues[bill.customerName].amount += bill.currentDue;
        customerDues[bill.customerName].date = bill.billDate;
      } else {
        customerDues[bill.customerName] = {
          amount: bill.currentDue,
          date: bill.billDate
        };
      }
    }
  });
  const sortedDues = Object.entries(customerDues).sort(([,a], [,b]) => b.amount - a.amount);

  // Payment History separation and Daily Grouping
  const newBillPayments = [];
  const duePayments = [];
  const dailyTotals = {}; // { '2026-12-09': { cash: 100, upi: 200, total: 300 } }
  let totalCollected = 0;

  bills.forEach(bill => {
    if (bill.payments) {
      bill.payments.forEach(p => { 
        if (p.date.startsWith(selectedMonth)) {
          totalCollected += p.amount;
          
          // Daily Total calculation
          if (!dailyTotals[p.date]) {
            dailyTotals[p.date] = { cash: 0, upi: 0, total: 0 };
          }
          dailyTotals[p.date].total += p.amount;
          if (p.mode === 'Cash') dailyTotals[p.date].cash += p.amount;
          if (p.mode === 'UPI') dailyTotals[p.date].upi += p.amount;

          const paymentData = {
            ...p,
            billId: bill._id,
            customerName: bill.customerName,
            billDate: bill.billDate
          };

          if (p.date === bill.billDate) {
            newBillPayments.push(paymentData);
          } else {
            duePayments.push(paymentData);
          }
        }
      });
    }
  });

  newBillPayments.sort((a, b) => new Date(b.date) - new Date(a.date));
  duePayments.sort((a, b) => new Date(b.date) - new Date(a.date));
  const sortedDailyTotals = Object.entries(dailyTotals).sort((a, b) => new Date(b[0]) - new Date(a[0]));

  // Payment Edit Logic
  const handleEditPaymentClick = (billId, payment) => {
    setEditingPayment({ billId, paymentId: payment._id, customer: payment.customerName });
    setEditAmount(payment.amount);
    setEditMode(payment.mode || 'Cash');
    setEditDate(payment.date);
    setEditPaymentModalOpen(true);
  };

  const handleSavePaymentEdit = async () => {
    try {
      await api.updateSpecificPayment(editingPayment.billId, editingPayment.paymentId, {
        newAmount: Number(editAmount),
        newMode: editMode,
        newDate: editDate
      });
      setEditPaymentModalOpen(false);
      window.location.reload(); 
    } catch (err) {
      alert("Payment update failed!");
    }
  };

  // Customer History Logic
  const handleCustomerClick = (customerName) => {
    const customerBills = bills.filter(b => b.customerName === customerName);
    const allPayments = [];
    
    customerBills.forEach(bill => {
      if (bill.payments) {
        bill.payments.forEach(p => {
          allPayments.push({
            ...p,
            billAmount: bill.totalAmount,
            billDate: bill.billDate,
            isDuePayment: p.date !== bill.billDate 
          });
        });
      }
    });

    allPayments.sort((a, b) => new Date(b.date) - new Date(a.date));
    setSelectedCustomer({ name: customerName, payments: allPayments });
    setHistoryModalOpen(true);
  };

  return (
    <div className="container app-wrapper">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="shop-heading text-dark">Dues & Payments Dashboard</h2>
        <button className="btn btn-outline-secondary" onClick={onBack}>
          <i className="fas fa-arrow-left"></i> Back to Admin
        </button>
      </div>

      {/* Top 3 Cards */}
      <div className="row g-4 mb-4 align-items-stretch">
        <div className="col-md-4">
          <div className="card ui-card h-100 p-4 bg-light d-flex justify-content-center">
            <label className="form-label fw-bold text-muted small mb-2">Select Month</label>
            <input type="month" className="form-control ui-input mb-2" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} />
            <span className="text-muted fw-bold small text-end">Showing: {selectedMonth}</span>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card ui-card h-100 p-4 bg-danger text-white" style={{ background: 'linear-gradient(135deg, #dc3545, #b02a37)' }}>
            <h5 className="fw-bold"><i className="fas fa-exclamation-triangle"></i> Total Outstanding</h5>
            <h2 className="display-5 fw-bold mt-auto">₹{sortedDues.reduce((sum, [,data]) => sum + data.amount, 0).toLocaleString('en-IN')}</h2>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card ui-card h-100 p-4 bg-success text-white" style={{ background: 'linear-gradient(135deg, #198754, #157347)' }}>
            <h5 className="fw-bold"><i className="fas fa-check-circle"></i> Total Collected</h5>
            <h2 className="display-5 fw-bold mt-auto">₹{totalCollected.toLocaleString('en-IN')}</h2>
          </div>
        </div>
      </div>

      {/* Main Content: Payments UPAR, Dues NEECHE */}
      <div className="row g-4">
        
        {/* Payment History Section (Full Width Up) */}
        <div className="col-md-12">
          <div className="row g-4">
            
            {/* 1. Daily Collection Summary */}
            <div className="col-lg-4">
              <div className="card ui-card h-100 border-primary">
                <div className="card-header bg-primary text-white fw-bold"><i className="fas fa-calendar-day"></i> Daily Collection</div>
                <div className="table-responsive" style={{ maxHeight: '400px' }}>
                  <table className="table ui-table mb-0">
                    <thead className="bg-light"><tr><th>Date</th><th className="text-end">Total Paid</th></tr></thead>
                    <tbody>
                      {sortedDailyTotals.length === 0 ? <tr><td colSpan="2" className="text-center py-4">No Collections</td></tr> :
                        sortedDailyTotals.map(([date, data], idx) => (
                          <tr key={idx}>
                            <td>
                              <div className="fw-bold">{new Date(date).toLocaleDateString('en-GB')}</div>
                              <small className="text-muted">Cash: ₹{data.cash} | UPI: ₹{data.upi}</small>
                            </td>
                            <td className="text-end text-success fw-bold fs-5">₹{data.total}</td>
                          </tr>
                        ))
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 2. Due Paid History */}
            <div className="col-lg-4">
              <div className="card ui-card h-100 border-warning">
                <div className="card-header bg-warning text-dark fw-bold"><i className="fas fa-clock"></i> Due Paid History</div>
                <div className="table-responsive" style={{ maxHeight: '400px' }}>
                  <table className="table ui-table mb-0">
                    <thead className="bg-light"><tr><th>Date & Customer</th><th className="text-end">Amount</th><th></th></tr></thead>
                    <tbody>
                      {duePayments.length === 0 ? <tr><td colSpan="3" className="text-center py-4">No Due Payments</td></tr> :
                        duePayments.map((p, idx) => (
                          <tr key={idx}>
                            <td>
                              <div className="fw-bold">{p.customerName}</div>
                              <small className="text-muted">{new Date(p.date).toLocaleDateString('en-GB')} • {p.mode}</small>
                            </td>
                            <td className="text-end text-success fw-bold">₹{p.amount}</td>
                            <td className="text-center">
                              <button className="btn btn-sm btn-light text-primary" onClick={() => handleEditPaymentClick(p.billId, p)}><i className="fas fa-edit"></i></button>
                            </td>
                          </tr>
                        ))
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 3. New Bill Payments */}
            <div className="col-lg-4">
              <div className="card ui-card h-100 border-info">
                <div className="card-header bg-info text-white fw-bold"><i className="fas fa-receipt"></i> New Bill Payments</div>
                <div className="table-responsive" style={{ maxHeight: '400px' }}>
                  <table className="table ui-table mb-0">
                    <thead className="bg-light"><tr><th>Date & Customer</th><th className="text-end">Amount</th><th></th></tr></thead>
                    <tbody>
                      {newBillPayments.length === 0 ? <tr><td colSpan="3" className="text-center py-4">No New Bill Payments</td></tr> :
                        newBillPayments.map((p, idx) => (
                          <tr key={idx}>
                            <td>
                              <div className="fw-bold">{p.customerName}</div>
                              <small className="text-muted">{new Date(p.date).toLocaleDateString('en-GB')} • {p.mode}</small>
                            </td>
                            <td className="text-end text-success fw-bold">₹{p.amount}</td>
                            <td className="text-center">
                              <button className="btn btn-sm btn-light text-primary" onClick={() => handleEditPaymentClick(p.billId, p)}><i className="fas fa-edit"></i></button>
                            </td>
                          </tr>
                        ))
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Pending Dues Section (Full Width Neeche) */}
        <div className="col-md-12">
          <div className="card ui-card border-danger">
            <div className="card-header bg-danger text-white fw-bold"><i className="fas fa-users"></i> Pending Dues</div>
            <div className="table-responsive" style={{ maxHeight: '400px' }}>
              <table className="table ui-table mb-0">
                <thead className="bg-light">
                  <tr>
                    <th>Customer Name</th>
                    <th>Bill Date</th>
                    <th className="text-end">Due Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedDues.length === 0 ? <tr><td colSpan="3" className="text-center py-4">No Dues</td></tr> : 
                    sortedDues.map(([name, data], idx) => (
                      <tr key={idx} style={{ cursor: 'pointer' }} onClick={() => handleCustomerClick(name)}>
                        <td className="fw-bold text-primary">{name}</td>
                        <td>{new Date(data.date).toLocaleDateString('en-GB')}</td>
                        <td className="text-end text-danger fw-bold fs-5">₹{data.amount.toLocaleString('en-IN')}</td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

      {/* Customer Payment History Modal */}
      {historyModalOpen && selectedCustomer && (
        <div className="modal fade show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content" style={{ borderRadius: 16, border: 'none' }}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold"><i className="fas fa-user-clock text-primary"></i> Payment History: {selectedCustomer.name}</h5>
                <button type="button" className="btn-close" onClick={() => setHistoryModalOpen(false)}></button>
              </div>
              <div className="modal-body">
                {selectedCustomer.payments.length === 0 ? (
                  <p className="text-center text-muted">No payments found.</p>
                ) : (
                  <table className="table ui-table mb-0">
                    <thead><tr><th>Date</th><th>Amount</th><th>Mode</th><th>Type</th></tr></thead>
                    <tbody>
                      {selectedCustomer.payments.map((p, idx) => (
                        <tr key={idx}>
                          <td>{new Date(p.date).toLocaleDateString('en-GB')}</td>
                          <td className="text-success fw-bold">₹{p.amount}</td>
                          <td>
                            <span className={`badge ${p.mode === 'Cash' ? 'bg-success' : p.mode === 'UPI' ? 'bg-primary' : 'bg-warning text-dark'}`}>{p.mode || 'Cash'}</span>
                          </td>
                          <td>
                            {p.isDuePayment ? (
                              <span className="badge bg-danger">Due Paid (Bill: {new Date(p.billDate).toLocaleDateString('en-GB')})</span>
                            ) : (
                              <span className="badge bg-info text-dark">New Bill</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Payment Modal */}
      {editPaymentModalOpen && editingPayment && (
        <div className="modal fade show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content" style={{ borderRadius: 16, border: 'none' }}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold"><i className="fas fa-pen text-primary"></i> Edit Payment</h5>
                <button type="button" className="btn-close" onClick={() => setEditPaymentModalOpen(false)}></button>
              </div>
              <div className="modal-body">
                <p className="text-muted">Customer: <strong>{editingPayment.customer}</strong></p>
                <div className="mb-3">
                  <label className="form-label fw-bold text-muted small">Amount (₹)</label>
                  <input type="number" className="form-control ui-input" value={editAmount} onChange={(e) => setEditAmount(e.target.value)} />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-bold text-muted small">Payment Date</label>
                  <input type="date" className="form-control ui-input" value={editDate} onChange={(e) => setEditDate(e.target.value)} />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-bold text-muted small">Payment Mode</label>
                  <select className="form-select ui-input" value={editMode} onChange={(e) => setEditMode(e.target.value)}>
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer border-0">
                <button type="button" className="btn btn-light" onClick={() => setEditPaymentModalOpen(false)}>Cancel</button>
                <button type="button" className="btn btn-primary" onClick={handleSavePaymentEdit}><i className="fas fa-save"></i> Save Changes</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}