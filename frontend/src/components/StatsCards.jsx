export default function StatsCards({ stats }) {
  const cards = [
    { label: 'Total Items', value: stats.totalItems, sub: 'Across all categories', icon: 'fa-cubes', bg: '#e0f2fe', color: '#0369a1' },
    { label: 'Stock Value', value: '₹' + (stats.stockValue || 0).toLocaleString('en-IN'), sub: 'Total inventory worth', icon: 'fa-warehouse', bg: '#dcfce7', color: '#15803d' },
    { label: 'Low Stock', value: stats.lowStock, sub: 'Below threshold', icon: 'fa-exclamation-triangle', bg: '#fef9c3', color: '#a16207' },
    { label: 'Suppliers', value: stats.suppliers, sub: 'Active vendors', icon: 'fa-truck', bg: '#f1f5f9', color: '#475569' },
  ];

  return (
    <div className="row g-4 mb-4">
      {cards.map((c, i) => (
        <div key={i} className="col-6 col-lg-3">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: c.bg, color: c.color }}>
              <i className={`fas ${c.icon}`}></i>
            </div>
            <div className="stat-label">{c.label}</div>
            <div className="stat-value">{c.value}</div>
            <div className="stat-sub">{c.sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
}