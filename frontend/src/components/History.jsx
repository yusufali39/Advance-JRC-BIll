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

  const fetchHistory = async () => {
    try {
      const [billsRes, statsRes] = await Promise.all([
        api.getBills(),
        api.getSalesStats()
      ]);
      setBills(billsRes.data);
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

  // --- NAYA: Bill Delete karne ka function ---
  const handleDeleteBill = async (id) => {
    const confirmDelete = window.confirm("Kya aap sach mein ye bill delete karna chahte hain? Ye action wapas nahi hoga.");
    if (!confirmDelete) return;

    try {
      await api.deleteBill(id);
      // Delete hone ke baad list aur stats turant refresh karein
      fetchHistory();
    } catch (err) {
      alert("Bill delete failed!");
    }
  };

  if (loading) return <div className="text-center mt-5">Loading history...</div>;

  return (
    <div className="container app-wrapper mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="shop-heading text-dark">Bills & Sales History</h2>
        <button className="btn btn-outline-secondary" onClick={onBack}>
          <i className="fas fa-arrow-left"></i> Back to Billing
        </button>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-4">
          <div className="card ui-card p-3 text-center">
            <h6 className="text-muted">Today's Sale</h6>
            <h3 className="text-success fw-bold">₹{stats.daily.total}</h3>
            <small>{stats.daily.count} Bills</small>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card ui-card p-3 text-center">
            <h6 className="text-muted">Last 7 Days</h6>
            <h3 className="text-primary fw-bold">₹{stats.weekly.total}</h3>
            <small>{stats.weekly.count} Bills</small>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card ui-card p-3 text-center">
            <h6 className="text-muted">Last 30 Days</h6>
            <h3 className="text-warning fw-bold">₹{stats.monthly.total}</h3>
            <small>{stats.monthly.count} Bills</small>
          </div>
        </div>
      </div>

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
                <th>Paid</th>
                <th>Due</th>
                <th>Action</th> {/* Naya Column */}
              </tr>
            </thead>
            <tbody>
              {bills.length === 0 ? (
                <tr><td colSpan="7" className="text-center py-4">No bills found.</td></tr>
              ) : (
                bills.map((bill) => (
                  <tr key={bill._id}>
                    <td>{new Date(bill.createdAt).toLocaleString()}</td>
                    <td className="fw-bold">{bill.customerName}</td>
                    <td><span className="badge bg-secondary">{bill.totalQty} Pcs</span></td>
                    <td className="fw-bold text-success">₹{bill.totalAmount}</td>
                    <td>₹{bill.amountPaid}</td>
                    <td className="text-danger fw-bold">₹{bill.currentDue}</td>
                    <td>
                      <button 
                        className="btn btn-sm btn-danger" 
                        onClick={() => handleDeleteBill(bill._id)}
                        title="Delete Bill"
                      >
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}