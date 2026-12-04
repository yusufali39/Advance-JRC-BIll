import { useEffect, useState } from 'react';

const emptyForm = { 
  name: '', 
  category: 'Boys', 
  price: '', 
  purchasePrice: '', // <-- Naya field add kiya
  qty: '', 
  threshold: 5 
};

export default function AddItemModal({ show, onClose, onSave, editingItem, saving }) {
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (editingItem) {
      setForm({
        name: editingItem.name || '',
        category: editingItem.category || 'Boys',
        price: editingItem.price ?? '',
        purchasePrice: editingItem.purchasePrice ?? '', // <-- Edit karte waqt dikhega
        qty: editingItem.qty ?? '',
        threshold: editingItem.threshold ?? 5,
      });
    } else {
      setForm(emptyForm);
    }
  }, [editingItem, show]);

  if (!show) return null;

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return alert('Item description required');
    if (form.price === '' || Number(form.price) < 0) return alert('Valid selling rate required');
    if (form.qty === '' || Number(form.qty) < 0) return alert('Valid quantity required');

    onSave({ 
      ...form, 
      price: Number(form.price), 
      purchasePrice: Number(form.purchasePrice) || 0, // <-- Save karte waqt number banayenge
      qty: Number(form.qty), 
      threshold: Number(form.threshold) || 5 
    });
  };

  return (
    <div className="modal fade show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1050 }} onClick={onClose}>
      <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              <i className={`fas ${editingItem ? 'fa-pen' : 'fa-plus-circle'} me-2`} style={{ color: '#3b82f6' }}></i>
              {editingItem ? 'Edit Item' : 'Add New Item'}
            </h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          <form onSubmit={submit}>
            <div className="modal-body">
              
              <div className="mb-3">
                <label className="form-label">Item Description *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  name="name" 
                  value={form.name} 
                  onChange={change} 
                  placeholder="e.g. BABY TSHIRT 24/34" 
                  required 
                />
              </div>

              <div className="row mb-3">
                {/* PURCHASE PRICE (Naya Input) */}
                <div className="col-6">
                  <label className="form-label text-danger">Purchase Rate (₹) *</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    name="purchasePrice" 
                    value={form.purchasePrice} 
                    onChange={change} 
                    step="0.01" 
                    min="0" 
                    placeholder="e.g. 120"
                    required 
                  />
                </div>

                {/* SELLING PRICE */}
                <div className="col-6">
                  <label className="form-label text-success">Selling Rate (₹) *</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    name="price" 
                    value={form.price} 
                    onChange={change} 
                    step="0.01" 
                    min="0" 
                    placeholder="e.g. 180"
                    required 
                  />
                </div>
              </div>

              <div className="row mb-3">
                {/* QUANTITY */}
                <div className="col-6">
                  <label className="form-label">Quantity *</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    name="qty" 
                    value={form.qty} 
                    onChange={change} 
                    min="0" 
                    placeholder="e.g. 36"
                    required 
                  />
                </div>

                {/* CATEGORY */}
                <div className="col-6">
                  <label className="form-label">Category</label>
                  <select className="form-select" name="category" value={form.category} onChange={change}>
                    <option value="Boys">Boys</option>
                    <option value="Girls">Girls</option>
                    <option value="Infants">Infants</option>
                    <option value="Unisex">Unisex</option>
                  </select>
                </div>
              </div>

              <div>
                {/* LOW STOCK THRESHOLD */}
                <label className="form-label">Min. Stock Alert</label>
                <input 
                  type="number" 
                  className="form-control" 
                  name="threshold" 
                  value={form.threshold} 
                  onChange={change} 
                  min="1" 
                  title="Alert when stock goes below this number"
                />
              </div>

            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-light" style={{ borderRadius: 12, fontWeight: 600 }} onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving} style={{ borderRadius: 12, fontWeight: 600, background: '#2563eb', border: 'none', padding: '8px 24px' }}>
                {saving ? 'Saving...' : editingItem ? 'Update Item' : 'Save Item'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}