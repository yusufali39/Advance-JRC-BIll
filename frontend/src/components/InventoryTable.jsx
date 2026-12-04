const formatCurrency = (n) => '₹' + n.toLocaleString('en-IN');

function StatusBadge({ item }) {
  if (item.qty === 0) return <span className="badge-stock badge-outstock">Out of stock</span>;
  if (item.qty <= item.threshold) return <span className="badge-stock badge-lowstock">Low stock</span>;
  return <span className="badge-stock badge-instock">In stock</span>;
}

export default function InventoryTable({ items, loading, onEdit, onDelete }) {
  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner-border text-primary"></div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="empty-state">
        <i className="fas fa-box-open"></i>
        <p style={{ fontWeight: 600, color: '#64748b', marginTop: 8 }}>No items found</p>
        <p style={{ fontSize: '0.85rem' }}>Try adjusting search or filters</p>
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table table-inventory">
        <thead>
          <tr>
            <th>Item / SKU</th>
            <th>Category</th>
            <th>Supplier</th>
            <th>Unit Price</th>
            <th>Qty</th>
            <th>Status</th>
            <th style={{ width: 100 }}></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item._id}>
              <td>
                <div className="product-name">{item.name}</div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: 2 }}>
                  {item.sku || '—'}
                </div>
              </td>
              <td><span style={{ fontWeight: 600, color: '#475569' }}>{item.category}</span></td>
              <td>{item.supplier || <span style={{ color: '#cbd5e1' }}>—</span>}</td>
              <td style={{ fontWeight: 600 }}>{formatCurrency(item.price)}</td>
              <td>
                <span style={{
                  fontWeight: 700, fontSize: '1rem',
                  color: item.qty === 0 ? '#b91c1c' : item.qty <= item.threshold ? '#a16207' : '#0f172a',
                }}>{item.qty}</span>
                <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}> / {item.threshold}</span>
              </td>
              <td><StatusBadge item={item} /></td>
              <td>
                <div className="d-flex gap-1">
                  <button className="btn btn-sm btn-success text-white" style={{ borderRadius: 8, padding: '4px 8px', fontSize: '0.75rem' }} onClick={() => onAddToCart(item)} title="Add to Bill">
                    <i className="fas fa-cart-plus"></i>
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}