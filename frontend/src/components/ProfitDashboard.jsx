import { useEffect, useState } from 'react';
import * as api from '../api';

export default function ProfitDashboard({ onBack }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.getProfitStats();
        setStats(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <div className="text-center mt-5">Loading Profit Data...</div>;

  // Helper function to render a card
  const renderCard = (title, data, colorClass) => (
    <div className="col-md-6 col-lg-3 mb-4">
      <div className="card ui-card h-100 border-0 shadow-sm">
        <div className="card-body text-center">
          <h6 className="text-muted text-uppercase fw-bold mb-3">{title}</h6>
          <h2 className={`fw-bold ${colorClass}`}>
            ₹{(data.totalProfit || 0).toLocaleString('en-IN')}
          </h2>
          <p className="text-muted mb-1">Total Sale: ₹{(data.totalSale || 0).toLocaleString('en-IN')}</p>
          <span className="badge bg-secondary">{data.billsCount} Bills</span>
        </div>
      </div>
    </div>
  );

  // Average Profit Percentage calculate karein
  const avgProfitPercent = stats.overall.totalSale > 0 
    ? ((stats.overall.totalProfit / stats.overall.totalSale) * 100).toFixed(2) 
    : 0;

  return (
    <div className="container app-wrapper mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="shop-heading text-dark">Profit & Loss Dashboard</h2>
        <button className="btn btn-outline-secondary" onClick={onBack}>
          <i className="fas fa-arrow-left"></i> Back to Billing
        </button>
      </div>

      <div className="row">
        {renderCard('Aaj ka Profit (Daily)', stats.daily, 'text-primary')}
        {renderCard('Is Mahine ka Profit (Monthly)', stats.monthly, 'text-success')}
        {renderCard('Is Saal ka Profit (Yearly)', stats.yearly, 'text-warning')}
        {renderCard('Overall Profit (Sabhi Time)', stats.overall, 'text-dark')}
      </div>

      {/* NAYA: Average Profit Percentage Card */}
      <div className="row mt-2">
        <div className="col-md-12">
          <div className="card ui-card p-4 text-center border-info" style={{ background: '#f0f9ff' }}>
            <h5 className="fw-bold text-muted mb-2">Average Profit Margin (Overall)</h5>
            <h1 className="fw-bold text-info display-4">{avgProfitPercent}%</h1>
            <p className="text-muted mb-0">Aapki total sale par average munafa</p>
          </div>
        </div>
      </div>

      <div className="alert alert-info mt-4 border-0 shadow-sm" style={{ borderRadius: 10 }}>
        <i className="fas fa-info-circle me-2"></i>
        <strong>Note:</strong> Profit nikalne ke liye aapko Inventory mein items ka "Purchase Rate" dalna zaroori hai. Agar Purchase Rate 0 hai, toh profit poora Selling Price ke barabar dikhega.
      </div>
    </div>
  );
}