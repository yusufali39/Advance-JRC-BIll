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
  const [importing, setImporting] = useState(false);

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

  // --- SAVE LOGIC ---
  const handleSave = async (data) => {
    setSaving(true);
    try {
      const payload = {
        name: data.name,
        category: data.category,
        price: Number(data.price),
        purchasePrice: Number(data.purchasePrice) || 0,
        qty: Number(data.qty),
        threshold: Number(data.threshold) || 5
      };

      if (editingItem) {
        await api.updateItem(editingItem._id, payload);
      } else {
        await api.createItem(payload);
      }
      
      setModalOpen(false);
      setEditingItem(null);
      fetchItems();
    } catch (err) {
      alert(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  // --- IMPORT CSV LOGIC ---
  const handleImportCSV = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImporting(true);
    const reader = new FileReader();
    
    reader.onload = async (event) => {
      try {
        const csvText = event.target.result;
        const lines = csvText.split('\n');
        const importedItems = [];
        
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          
          const columns = line.split(',');
          
          if (columns.length >= 4) {
            importedItems.push({
              name: columns[0].replace(/"/g, '').trim(),
              category: columns[1].replace(/"/g, '').trim(),
              price: Number(columns[2]) || 0,
              qty: Number(columns[3]) || 0,
              threshold: Number(columns[4]) || 5,
              purchasePrice: Number(columns[5]) || 0
            });
          }
        }

        if (importedItems.length === 0) {
          alert("Koi valid item nahi mila file mein. Format check karein.");
          setImporting(false);
          return;
        }

        const response = await api.bulkImportItems(importedItems);
        alert(response.data.message); 
        fetchItems();
        
      } catch (err) {
        console.error(err);
        alert("Import fail ho gaya. File format sahi hai?");
      } finally {
        setImporting(false);
        e.target.value = null;
      }
    };

    reader.readAsText(file);
  };

  // --- TOTAL STOCK VALUE CALCULATE ---
  const totalStockValue = useMemo(() => {
    return items.reduce((sum, item) => sum + (item.price * item.qty), 0);
  }, [items]);

  // --- FILTER LOGIC with DEAD STOCK & MISSING PURCHASE RATE ---
  const filteredItems = useMemo(() => {
    const today = new Date();
    
    return items.map(item => {
      const lastUpdated = new Date(item.updatedAt);
      const diffDays = Math.ceil((today - lastUpdated) / (1000 * 60 * 60 * 24));
      
      const isDeadStock = diffDays > 30 && item.qty > 0;
      const isMissingPurchaseRate = !item.purchasePrice || item.purchasePrice === 0;
      
      return { ...item, isDeadStock, isMissingPurchaseRate };
    }).filter(item => {
      const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
      const matchCategory = category === 'all' || item.category === category;
      
      let matchStock = true;
      if (stockFilter === 'low') matchStock = item.qty > 0 && item.qty <= item.threshold;
      if (stockFilter === 'out') matchStock = item.qty === 0;
      if (stockFilter === 'dead') matchStock = item.isDeadStock;
      if (stockFilter === 'missing_purchase') matchStock = item.isMissingPurchaseRate;

      return matchSearch && matchCategory && matchStock;
    });
  }, [items, search, category, stockFilter]);

  // --- EXPORT CSV LOGIC ---
  const handleExport = () => {
    const headers = ['Item Name', 'Category', 'Selling Rate', 'Stock', 'Threshold', 'Purchase Rate'];
    const rows = filteredItems.map(i => [
      `"${i.name}"`, 
      `"${i.category}"`, 
      i.price, 
      i.qty, 
      i.threshold, 
      i.purchasePrice || 0
    ]);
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

      {/* TOTAL STOCK VALUE CARD */}
      <div className="alert alert-info d-flex justify-content-between align-items-center mb-3 shadow-sm" style={{ borderRadius: 10 }}>
        <span className="fw-bold fs-5"><i className="fas fa-warehouse"></i> Total Inventory Value (Selling Price):</span>
        <span className="fw-bold fs-4">₹{totalStockValue.toLocaleString('en-IN')}</span>
      </div>

      {/* CONTROLS (Search & Filter) */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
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
        <div className="col-md-2">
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
            <option value="dead">Dead Stock (30+ Days)</option>
            <option value="missing_purchase">Missing Purchase Rate</option>
          </select>
        </div>
        
        {/* Import aur Export Buttons */}
        <div className="col-md-4 text-end d-flex gap-2 justify-content-end">
          <input 
            type="file" 
            accept=".csv" 
            id="csvUpload" 
            style={{ display: 'none' }} 
            onChange={handleImportCSV} 
          />
          <button 
            className="btn btn-outline-primary w-50" 
            onClick={() => document.getElementById('csvUpload').click()}
            disabled={importing}
          >
            {importing ? <><i className="fas fa-spinner fa-spin"></i> Wait...</> : <><i className="fas fa-upload"></i> Import</>}
          </button>
          
          <button className="btn btn-outline-success w-50" onClick={handleExport}>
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
                <th>Selling Rate</th>
                <th>Purchase Rate</th>
                <th>Stock Qty</th>
                <th>Status</th>
                <th>Profit %</th> {/* <-- Naya Column */}
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="text-center py-4">Loading records...</td></tr>
              ) : filteredItems.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-4">No items found matching your search.</td></tr>
              ) : (
                filteredItems.map((item) => (
                  <tr 
                    key={item._id} 
                    className={item.isMissingPurchaseRate ? 'table-danger' : (item.isDeadStock ? 'table-warning' : '')}
                  >
                    <td className="fw-bold">{item.name}</td>
                    <td>{item.category}</td>
                    <td className="text-success fw-bold">₹{item.price}</td>
                    <td className={item.isMissingPurchaseRate ? 'text-danger fw-bold' : 'text-muted'}>
                      ₹{item.purchasePrice || 0}
                    </td>
                    <td className="fw-bold">{item.qty}</td>
                    <td>
                      {item.isMissingPurchaseRate && (
                        <span className="badge bg-danger me-1"><i className="fas fa-exclamation-triangle"></i> Rate Missing</span>
                      )}
                      {item.isDeadStock && (
                        <span className="badge bg-warning text-dark me-1"><i className="fas fa-clock"></i> Dead</span>
                      )}
                      {item.qty === 0 ? (
                        <span className="badge bg-danger">Out of Stock</span>
                      ) : item.qty <= item.threshold ? (
                        <span className="badge bg-warning text-dark">Low Stock</span>
                      ) : (
                        <span className="badge bg-success">In Stock</span>
                      )}
                    </td>
                    <td>
                      {/* Profit % Calculation */}
                      {item.purchasePrice > 0 ? (
                        <span className={`badge ${((item.price - item.purchasePrice) / item.purchasePrice) * 100 > 0 ? 'bg-success' : 'bg-danger'}`}>
                          {(((item.price - item.purchasePrice) / item.purchasePrice) * 100).toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-muted">-</span>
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