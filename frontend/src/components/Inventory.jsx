import { useEffect, useState, useMemo } from 'react';
import * as api from '../api';
import AddItemModal from './AddItemModal';

export default function Inventory({ onBack }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filter States
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');

  // Modal States
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await api.getItems();
      setItems(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Kya aap sach mein ye item delete karna chahte hain? Ye wapas nahi aayega.')) return;
    try {
      await api.deleteItem(id);
      fetchItems();
    } catch {
      alert('Delete failed');
    }
  };

  const handleSave = async (data) => {
    setSaving(true);
    try {
      if (editingItem) await api.updateItem(editingItem._id, data);
      else await api.createItem(data);
      setModalOpen(false);
      setEditingItem(null);
      fetchItems();
    } catch (err) {
      alert(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  // --- FILTER LOGIC ---
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
      const matchCategory = category === 'all' || item.category === category;
      
      let matchStock = true;
      if (stockFilter === 'low') matchStock = item.qty > 0 && item.qty <= item.threshold;
      if (stockFilter === 'out') matchStock = item.qty === 0;

      return matchSearch && matchCategory && matchStock;
    });
  }, [items, search, category, stockFilter]);

  // --- EXPORT CSV LOGIC ---
  const handleExport = () => {
    const headers = ['Item Name', 'Category', 'Rate', 'Stock', 'Threshold'];
    const rows = filteredItems.map(i => [i.name, i.category, i.price, i.qty, i.threshold]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div className="container app-wrapper mt-4">
      
      {/* HEADER */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="shop-heading text-dark">Inventory Management</h2>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary" onClick={onBack}>
            <i className="fas fa-arrow-left"></i> Back to Billing
          </button>
          <button className="btn btn-primary" onClick={() => { setEditingItem(null); setModalOpen(true); }}>
            <i className="fas fa-plus"></i> Add New Item
          </button>
        </div>
      </div>

      {/* CONTROLS (Search & Filter) */}
      <div className="row g-3 mb-4">
        <div className="col-md-5">
          <div className="input-group">
            <span className="input-group-text bg-white"><i className="fas fa-search"></i></span>
            <input 
              type="text" 
              className="form-control" 
              placeholder="Search item name..." 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
            />
          </div>
        </div>
        <div className="col-md-3">
          <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All Categories</option>
            <option value="Boys">Boys</option>
            <option value="Girls">Girls</option>
            <option value="Infants">Infants</option>
            <option value="Unisex">Unisex</option>
          </select>
        </div>
        <div className="col-md-2">
          <select className="form-select" value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}>
            <option value="all">All Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
        </div>
        <div className="col-md-2 text-end">
          <button className="btn btn-outline-success w-100" onClick={handleExport}>
            <i className="fas fa-download"></i> Export
          </button>
        </div>
      </div>

      {/* TABLE */}
      <div className="card ui-card">
        <div className="table-responsive" style={{ maxHeight: '600px', overflowY: 'auto' }}>
          <table className="table ui-table mb-0">
            <thead style={{ position: 'sticky', top: 0, zIndex: 1 }}>
              <tr>
                <th>Item Name</th>
                <th>Category</th>
                <th>Rate</th>
                <th>Stock Qty</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-4">Loading records...</td></tr>
              ) : filteredItems.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-4">No items found matching your search.</td></tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item._id}>
                    <td className="fw-bold">{item.name}</td>
                    <td>{item.category}</td>
                    <td>₹{item.price}</td>
                    <td className="fw-bold">{item.qty}</td>
                    <td>
                      {item.qty === 0 ? (
                        <span className="badge bg-danger">Out of Stock</span>
                      ) : item.qty <= item.threshold ? (
                        <span className="badge bg-warning text-dark">Low Stock</span>
                      ) : (
                        <span className="badge bg-success">In Stock</span>
                      )}
                    </td>
                    <td>
                      <button className="btn btn-sm btn-light me-2" onClick={() => { setEditingItem(item); setModalOpen(true); }} title="Edit/Update Stock">
                        <i className="fas fa-pen"></i>
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(item._id)} title="Delete">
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
      
      {/* MODAL */}
      <AddItemModal
        show={modalOpen}
        onClose={() => { setModalOpen(false); setEditingItem(null); }}
        onSave={handleSave}
        editingItem={editingItem}
        saving={saving}
      />
    </div>
  );
}