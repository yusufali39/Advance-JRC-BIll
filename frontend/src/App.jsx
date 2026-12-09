import { useCallback, useEffect, useState, useRef } from 'react';
import * as api from './api';
import History from './components/History'; 
import Inventory from './components/Inventory';
import ProfitDashboard from './components/ProfitDashboard';
import DuesDashboard from './components/DuesDashboard'; 
import PdfToCsvConverter from './components/PdfToCsvConverter';
import './App.css';

export default function App() {
  const [currentView, setCurrentView] = useState('billing'); 
  const [adminView, setAdminView] = useState('dashboard'); 

  const [items, setItems] = useState([]);
  
  const [billDate, setBillDate] = useState(new Date().toISOString().split('T')[0]);
  const [customerName, setCustomerName] = useState('');
  const [overallDue, setOverallDue] = useState(0);
  
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  
  // Item Suggestions
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
  const listRef = useRef(null);
  const itemNameRef = useRef(null);
  const itemQtyRef = useRef(null); // <-- Naya Ref Qty ke liye

  // Customer Suggestions
  const [customerSuggestions, setCustomerSuggestions] = useState([]);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const [activeCustomerIndex, setActiveCustomerIndex] = useState(0); 
  const customerListRef = useRef(null); 
  const [allCustomers, setAllCustomers] = useState([]);

  const [cart, setCart] = useState([]);
  const [prevDues, setPrevDues] = useState(0);
  const [amountPaid, setAmountPaid] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const res = await api.getItems();
      setItems(res.data);
    } catch (err) {
      console.error("Backend error", err);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Fetch Unique Customers for Suggestions
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const res = await api.getBills(); 
        const uniqueCustomers = [];
        
        res.data.forEach(bill => {
          if (!uniqueCustomers.find(c => c.name.toLowerCase() === bill.customerName.toLowerCase())) {
            uniqueCustomers.push({
              name: bill.customerName,
            });
          }
        });
        setAllCustomers(uniqueCustomers);
      } catch (err) {
        console.log("Error fetching customers", err);
      }
    };
    fetchCustomers();
  }, []);

  // Check Customer Due when name changes
  useEffect(() => {
    const checkCustomerDue = async () => {
      if (customerName.trim().length > 2) {
        try {
          const res = await api.getCustomerDue(customerName.trim());
          setOverallDue(res.data.totalDue);
        } catch (err) {
          console.log("Error fetching customer due:", err);
        }
      } else {
        setOverallDue(0);
      }
    };

    const delayDebounceFn = setTimeout(() => {
      checkCustomerDue();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [customerName]);

  // Item scroll logic
  useEffect(() => {
    if (showSuggestions && listRef.current) {
      const activeElement = listRef.current.children[activeSuggestionIndex];
      if (activeElement) {
        activeElement.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }
    }
  }, [activeSuggestionIndex, showSuggestions]);

  // Customer scroll logic
  useEffect(() => {
    if (showCustomerSuggestions && customerListRef.current) {
      const activeElement = customerListRef.current.children[activeCustomerIndex];
      if (activeElement) {
        activeElement.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }
    }
  }, [activeCustomerIndex, showCustomerSuggestions]);

  // Item Name Change
  const handleItemNameChange = (e) => {
    const value = e.target.value;
    setItemName(value);
    if (value.trim().length > 0) {
      const filtered = items.filter(item => 
        item.name.toLowerCase().includes(value.toLowerCase())
      ).slice(0, 5);
      setSuggestions(filtered);
      setShowSuggestions(true);
      setActiveSuggestionIndex(0); 
    } else {
      setShowSuggestions(false);
    }
  };

  // Customer Name Change
  const handleCustomerNameChange = (e) => {
    const value = e.target.value;
    setCustomerName(value);
    
    if (value.trim().length > 0) {
      const filtered = allCustomers.filter(c => 
        c.name.toLowerCase().includes(value.toLowerCase())
      ).slice(0, 5);
      setCustomerSuggestions(filtered);
      setShowCustomerSuggestions(true);
      setActiveCustomerIndex(0); 
    } else {
      setShowCustomerSuggestions(false);
    }
  };

  // Customer Keyboard Navigation
  const handleCustomerKeyDown = (e) => {
    if (!showCustomerSuggestions || customerSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveCustomerIndex(prev => prev < customerSuggestions.length - 1 ? prev + 1 : prev);
    } 
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveCustomerIndex(prev => prev > 0 ? prev - 1 : 0);
    } 
    else if (e.key === 'Enter') {
      e.preventDefault(); 
      selectCustomerSuggestion(customerSuggestions[activeCustomerIndex]);
    }
  };

  const selectCustomerSuggestion = (customer) => {
    setCustomerName(customer.name);
    setShowCustomerSuggestions(false);
  };

  // Item KeyDown
  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => prev < suggestions.length - 1 ? prev + 1 : prev);
    } 
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => prev > 0 ? prev - 1 : 0);
    } 
    else if (e.key === 'Enter') {
      e.preventDefault(); 
      selectSuggestion(suggestions[activeSuggestionIndex]);
    }
  };

  const selectSuggestion = (item) => {
    setItemName(item.name);
    setItemPrice(item.price);
    setShowSuggestions(false);
    
    // NAYA: Item select hone ke baad cursor Qty mein le jayein
    setTimeout(() => {
      if (itemQtyRef.current) {
        itemQtyRef.current.focus();
      }
    }, 100);
  };

  const addToCart = async (e) => {
    e.preventDefault();
    if (!itemName || !itemQty || !itemPrice) return alert("Please fill item details");

    let matchedItem = items.find(
      (i) => i.name.trim().toLowerCase() === itemName.trim().toLowerCase()
    );

    if (!matchedItem) {
      const confirmAdd = window.confirm(`Item "${itemName}" inventory mein nahi hai. Kya aap ise naye item ke roop mein add karna chahte hain?`);
      if (!confirmAdd) return;

      try {
        const res = await api.createItem({
          name: itemName.trim(),
          category: 'Boys',
          price: Number(itemPrice),
          qty: Number(itemQty), 
          purchasePrice: 0, 
          threshold: 5
        });
        
        matchedItem = res.data;
        fetchData(); 

      } catch (err) {
        alert("Naya item create nahi ho paya: " + (err.response?.data?.message || err.message));
        return;
      }
    }

    const newItem = {
      itemId: matchedItem._id, 
      name: matchedItem.name,
      price: Number(itemPrice),
      qty: Number(itemQty),
      amount: Number(itemPrice) * Number(itemQty)
    };

    setCart([...cart, newItem]);
    
    setItemName(''); 
    setItemQty(''); 
    setItemPrice('');

    if (itemNameRef.current) {
      itemNameRef.current.focus();
    }
  };

  const processImportedData = (text) => {
    if (!text.trim()) return alert("No data to import.");

    const lines = text.split('\n');
    const extractedItems = [];

    lines.forEach(line => {
      line = line.trim();
      if (!line) return; 

      let name = '';
      let qty = 0;
      let price = 0;

      if (line.includes(',')) {
        const parts = line.split(',');
        if (parts.length >= 3) {
          name = parts[0].replace(/"/g, '').trim(); 
          qty = Number(parts[1].trim());
          price = Number(parts[2].trim());
        }
      } else {
        const regex = /^\d+\s+(.+?)\s+(\d+)\s+₹?(\d+(?:\.\d+)?)/;
        const match = line.match(regex);
        if (match) {
          name = match[1].trim();
          qty = Number(match[2]);
          price = Number(match[3]);
        }
      }

      if (name && qty > 0 && price >= 0) {
        let matchedItem = items.find(
          (i) => i.name.trim().toLowerCase() === name.toLowerCase()
        );

        extractedItems.push({
          itemId: matchedItem ? matchedItem._id : null,
          name: name,
          price: price,
          qty: qty,
          amount: price * qty
        });
      }
    });

    if (extractedItems.length === 0) {
      return alert("Koi valid item nahi mila. Format check karein (Name, Qty, Price).");
    }

    setCart([...cart, ...extractedItems]);
    setShowImportModal(false);
    setImportText('');
    alert(`${extractedItems.length} items imported to cart successfully!`);
  };

  const removeItem = (index) => {
    const newCart = [...cart];
    newCart.splice(index, 1);
    setCart(newCart);
  };

  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = cart.reduce((sum, item) => sum + item.amount, 0);
  const finalTotal = totalAmount + Number(prevDues);
  const currentDue = finalTotal - Number(amountPaid);

  const handleGenerateInvoice = async () => {
    if (!customerName.trim()) return alert("Please enter customer name");
    if (cart.length === 0) return alert("Cart is empty");

    setIsSaving(true);
    try {
      await api.createBill({
        customerName,
        billDate, 
        items: cart,
        totalQty,
        totalAmount: finalTotal,
        prevDues: Number(prevDues),
        amountPaid: Number(amountPaid),
        currentDue: currentDue
      });

      window.print();

      setTimeout(() => {
        alert("Bill Generated & Stock Updated!");
        setCart([]);
        setCustomerName('');
        setOverallDue(0);
        setPrevDues(0);
        setAmountPaid(0);
        setBillDate(new Date().toISOString().split('T')[0]);
        fetchData();
      }, 500);

    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || "Unknown error";
      alert("Failed to generate bill: " + errorMsg);    
    } finally {
      setIsSaving(false);
    }
  };

  if (currentView === 'admin') {
    return (
      <div className="container app-wrapper">
        <div className="admin-header">
          <div>
            <h2><i className="fas fa-shield-alt"></i> Admin Panel</h2>
            <p className="mb-0 mt-1" style={{ color: '#94a3b8' }}>Manage Inventory, Sales & Analytics</p>
          </div>
          <button className="btn btn-light fw-bold px-4 py-2" style={{ borderRadius: 12, color: '#0f172a' }} onClick={() => setCurrentView('billing')}>
            <i className="fas fa-arrow-left"></i> Back to Billing
          </button>
        </div>

        <div className="d-flex gap-3 mb-4 flex-wrap">
          <button className={`btn ${adminView === 'dashboard' ? 'btn-dark' : 'btn-outline-dark'} fw-bold px-4 py-2`} style={{ borderRadius: 10 }} onClick={() => setAdminView('dashboard')}>
            <i className="fas fa-chart-pie"></i> Profit Dashboard
          </button>
          <button className={`btn ${adminView === 'history' ? 'btn-dark' : 'btn-outline-dark'} fw-bold px-4 py-2`} style={{ borderRadius: 10 }} onClick={() => setAdminView('history')}>
            <i className="fas fa-history"></i> Bill History
          </button>
          <button className={`btn ${adminView === 'dues' ? 'btn-dark' : 'btn-outline-dark'} fw-bold px-4 py-2`} style={{ borderRadius: 10 }} onClick={() => setAdminView('dues')}>
            <i className="fas fa-hand-holding-usd"></i> Dues & Payments
          </button>
          <button className={`btn ${adminView === 'inventory' ? 'btn-dark' : 'btn-outline-dark'} fw-bold px-4 py-2`} style={{ borderRadius: 10 }} onClick={() => setAdminView('inventory')}>
            <i className="fas fa-boxes"></i> Inventory Management
          </button>
        </div>

        <div className="admin-content">
          {adminView === 'dashboard' && <ProfitDashboard onBack={() => setAdminView('dashboard')} />}
          {adminView === 'history' && <History onBack={() => setAdminView('dashboard')} />}
          {adminView === 'dues' && <DuesDashboard onBack={() => setAdminView('dashboard')} />}
          {adminView === 'inventory' && <Inventory onBack={() => setAdminView('dashboard')} />}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="container app-wrapper mt-4 d-print-none">
        
        <div className="pos-header">
          <div className="pos-brand">
            <h2>JUNAID READYMADE</h2>
            <p>TELHATTA BAZAR, SIWAN</p>
          </div>
          <div>
            <button className="btn-admin" onClick={() => setCurrentView('admin')}>
              <i className="fas fa-shield-alt"></i> Admin Panel
            </button>
          </div>
        </div>

        <div className="row g-4">
          
          <div className="col-md-7">
            <div className="card ui-card">
              <div className="card-header ui-card-header">
                <i className="fas fa-cart-plus"></i> Create New Bill
              </div>
              <div className="card-body p-4">
                <form onSubmit={addToCart}>
                  
                  <div className="row mb-4">
                    <div className="col-md-5">
                      <label className="form-label fw-bold text-muted small">BILL DATE</label>
                      <input 
                        type="date" 
                        className="form-control ui-input" 
                        value={billDate} 
                        onChange={(e) => setBillDate(e.target.value)} 
                      />
                    </div>
                    <div className="col-md-7 position-relative">
                      <label className="form-label fw-bold text-muted small">BILL TO (CUSTOMER NAME)</label>
                      <input 
                        type="text" 
                        className="form-control ui-input" 
                        placeholder="Search or type customer name..." 
                        value={customerName} 
                        onChange={handleCustomerNameChange} 
                        onKeyDown={handleCustomerKeyDown}
                        autoComplete="off"
                      />
                      
                      {showCustomerSuggestions && customerSuggestions.length > 0 && (
                        <ul 
                          ref={customerListRef}
                          className="list-group position-absolute w-100 shadow-lg border-0" 
                          style={{ zIndex: 1000, maxHeight: '200px', overflowY: 'auto', borderRadius: 12 }}
                        >
                          {customerSuggestions.map((c, idx) => (
                            <li 
                              key={idx} 
                              className={`list-group-item list-group-item-action py-3 ${idx === activeCustomerIndex ? 'active bg-primary text-white' : ''}`} 
                              style={{ cursor: 'pointer', borderBottom: '1px solid #f1f5f9' }} 
                              onClick={() => selectCustomerSuggestion(c)}
                              onMouseEnter={() => setActiveCustomerIndex(idx)}
                            >
                              <div className="d-flex justify-content-between">
                                <span className="fw-bold">{c.name}</span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}

                      {customerName.trim().length > 2 && (
                        <div className={`alert ${overallDue > 0 ? 'alert-warning' : 'alert-success'} py-2 px-3 mt-2 mb-0 d-flex justify-content-between align-items-center`} style={{ borderRadius: 10, fontSize: '0.9rem' }}>
                          <span><i className={`fas ${overallDue > 0 ? 'fa-exclamation-circle' : 'fa-check-circle'}`}></i> Overall Due for <strong>{customerName}</strong>:</span>
                          <span className="fw-bold fs-6">₹{overallDue}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mb-4 position-relative">
                    <label className="form-label fw-bold text-muted small">ITEM NAME</label>
                    <input 
                      type="text" 
                      className="form-control ui-input" 
                      placeholder="Search or type item name..." 
                      value={itemName} 
                      onChange={handleItemNameChange} 
                      onKeyDown={handleKeyDown}
                      autoComplete="off" 
                      ref={itemNameRef}
                    />
                    
                    {showSuggestions && suggestions.length > 0 && (
                      <ul 
                        ref={listRef}
                        className="list-group position-absolute w-100 shadow-lg border-0" 
                        style={{ zIndex: 1000, maxHeight: '200px', overflowY: 'auto', borderRadius: 12 }}
                      >
                        {suggestions.map((s, idx) => (
                          <li 
                            key={idx} 
                            className={`list-group-item list-group-item-action py-3 ${idx === activeSuggestionIndex ? 'active bg-primary text-white' : ''}`} 
                            style={{ cursor: 'pointer', borderBottom: '1px solid #f1f5f9' }} 
                            onClick={() => selectSuggestion(s)}
                            onMouseEnter={() => setActiveSuggestionIndex(idx)}
                          >
                            <div className="d-flex justify-content-between">
                              <span className="fw-bold">{s.name}</span>
                              <span className={idx === activeSuggestionIndex ? 'text-white fw-bold' : 'text-success fw-bold'}>
                                ₹{s.price} <small className={idx === activeSuggestionIndex ? 'text-light' : 'text-muted fw-normal'}>(Stock: {s.qty})</small>
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="row mb-4">
                    <div className="col-6">
                      <label className="form-label fw-bold text-muted small">QUANTITY</label>
                      <input 
                        type="number" 
                        className="form-control ui-input" 
                        placeholder="0" 
                        value={itemQty} 
                        onChange={(e) => setItemQty(e.target.value)} 
                        ref={itemQtyRef} // <-- NAYA: Ref attach kiya
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold text-muted small">PRICE (₹)</label>
                      <input type="number" className="form-control ui-input" placeholder="0.00" value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary ui-add-btn w-100">
                    <i className="fas fa-plus-circle"></i> Add to Cart
                  </button>
                </form>
                
                <div className="text-center mt-3">
                  <button type="button" className="btn btn-link text-decoration-none" onClick={() => setShowImportModal(true)}>
                    <i className="fas fa-file-import"></i> Import from CSV / Text
                  </button>
                </div>
              </div>
            </div>
            
            <PdfToCsvConverter onDirectImport={processImportedData} />

          </div>

          <div className="col-md-5">
            <div className="card ui-card mb-4">
              <div className="card-header ui-card-header bg-white">
                <i className="fas fa-shopping-basket"></i> Current Bill Items
              </div>
              <div className="table-responsive" style={{ maxHeight: '300px' }}>
                <table className="table ui-table mb-0">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Qty</th>
                      <th>Amount</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.length === 0 ? (
                      <tr><td colSpan="4" className="text-center py-5 text-muted"><i className="fas fa-box-open fs-3 mb-3 d-block"></i>Cart is empty</td></tr>
                    ) : (
                      cart.map((item, index) => (
                        <tr key={index}>
                          <td>
                            <div className="cart-item-name">{item.name}</div>
                            <small className="text-muted">₹{item.price}</small>
                          </td>
                          <td className="fw-bold">{item.qty}</td>
                          <td className="fw-bold">₹{(item.price * item.qty).toFixed(2)}</td>
                          <td>
                            <button className="btn btn-sm btn-light text-danger" onClick={() => removeItem(index)}>
                              <i className="fas fa-trash"></i>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card ui-card">
              <div className="card-body p-4">
                <div className="d-flex justify-content-between mb-2">
                  <span className="text-muted fw-bold">Total Items:</span>
                  <span className="fw-bold">{totalQty}</span>
                </div>
                <div className="d-flex justify-content-between mb-4">
                  <span className="text-muted fw-bold">Sub Total:</span>
                  <span className="fw-bold">₹{totalAmount.toFixed(2)}</span>
                </div>

                <div className="row g-3 mb-4">
                  <div className="col-6">
                    <label className="form-label fw-bold text-muted small">PREV DUES</label>
                    <input type="number" className="form-control ui-input" value={prevDues} onChange={(e) => setPrevDues(e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-bold text-muted small">PAID AMOUNT</label>
                    <input type="number" className="form-control ui-input" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} />
                  </div>
                </div>

                <div className="due-row d-flex justify-content-between align-items-center">
                  <span className="fw-bold">Current Due:</span>
                  <span className="fw-bold">₹{currentDue.toFixed(2)}</span>
                </div>
                <div className="total-row d-flex justify-content-between align-items-center">
                  <span>TOTAL:</span>
                  <span>₹{finalTotal.toFixed(2)}</span>
                </div>

                <button className="btn btn-success w-100 mt-4 py-3 fw-bold fs-5" style={{ borderRadius: 12 }} onClick={handleGenerateInvoice} disabled={isSaving}>
                  <i className="fas fa-print"></i> {isSaving ? 'Processing...' : 'Generate & Print Bill'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* IMPORT MODAL */}
      {showImportModal && (
        <div className="modal fade show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content" style={{ borderRadius: 16, border: 'none' }}>
              <div className="modal-header">
                <h5 className="modal-title fw-bold"><i className="fas fa-file-import text-primary"></i> Import from CSV / Text</h5>
                <button type="button" className="btn-close" onClick={() => setShowImportModal(false)}></button>
              </div>
              <div className="modal-body">
                <p className="text-muted small mb-3">
                  Aap CSV file upload kar sakte hain ya seedha text paste kar sakte hain.<br/>
                  <b>CSV Format:</b> <code>Item Name, Qty, Price</code> (Jaise: MONI 20/30, 6, 220)
                </p>

                <div className="mb-3">
                  <label className="form-label fw-bold text-muted small">Upload CSV File</label>
                  <input 
                    type="file" 
                    className="form-control" 
                    accept=".csv,.txt"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = (event) => setImportText(event.target.result);
                      reader.readAsText(file);
                    }}
                  />
                </div>

                <div className="text-center text-muted small mb-2">OR</div>

                <div>
                  <label className="form-label fw-bold text-muted small">Paste Text</label>
                  <textarea 
                    className="form-control" 
                    rows="6" 
                    placeholder="Example CSV Data:&#10;MONI 20/30, 6, 220&#10;JEANS 32, 2, 500"
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    style={{ fontFamily: 'monospace' }}
                  ></textarea>
                </div>
              </div>
              <div className="modal-footer border-0">
                <button type="button" className="btn btn-light" onClick={() => setShowImportModal(false)}>Cancel</button>
                <button type="button" className="btn btn-primary" onClick={() => processImportedData(importText)}>
                  <i className="fas fa-check"></i> Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* THERMAL PRINT RECEIPT */}
      {cart.length > 0 && (
        <div id="thermal-invoice" className="d-none d-print-block p-3">
          <div className="text-center mb-2">
            <h4 style={{ fontWeight: 900, margin: 0 }}>JUNAID READYMADE</h4>
            <p style={{ fontSize: '12px', margin: 0 }}>TELHATTA BAZAR, SIWAN - 8294257086</p>
          </div>
          
          <hr style={{ borderTop: '1px dashed #000', margin: '5px 0' }} />
          
          <div className="d-flex justify-content-between" style={{ fontSize: '12px', fontWeight: 'bold' }}>
            <span>TM: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            <span>Date: {billDate ? new Date(billDate).toLocaleDateString() : new Date().toLocaleDateString()}</span>
          </div>
          
          <div style={{ fontSize: '13px', fontWeight: 'bold', marginTop: '5px' }}>
            Bill To: {customerName}
          </div>
          
          <hr style={{ borderTop: '1px dashed #000', margin: '5px 0' }} />

          <table style={{ width: '100%', fontSize: '12px', fontWeight: 'bold' }}>
            <thead>
              <tr style={{ borderBottom: '1px dashed #000' }}>
                <th style={{ textAlign: 'left' }}>SN</th>
                <th style={{ textAlign: 'left' }}>ITEMS</th>
                <th style={{ textAlign: 'right' }}>QTY</th>
                <th style={{ textAlign: 'right' }}>RATE</th>
                <th style={{ textAlign: 'right' }}>AMNT</th>
              </tr>
            </thead>
            <tbody>
              {cart.map((item, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td style={{ textTransform: 'uppercase' }}>{item.name}</td>
                  <td style={{ textAlign: 'right' }}>{item.qty}</td>
                  <td style={{ textAlign: 'right' }}>₹{item.price}</td>
                  <td style={{ textAlign: 'right' }}>₹{item.price * item.qty}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <hr style={{ borderTop: '1px dashed #000', margin: '5px 0' }} />

          <div className="d-flex justify-content-between" style={{ fontSize: '13px', fontWeight: 'bold' }}>
            <span>T QTY: {totalQty}</span>
            <span>AMOUNT: ₹{totalAmount}</span>
          </div>
          
          <div className="d-flex justify-content-between" style={{ fontSize: '13px', fontWeight: 'bold', marginTop: '4px' }}>
            <span>OLD DUES:</span>
            <span>₹{prevDues}</span>
          </div>
          
          <div className="d-flex justify-content-between" style={{ fontSize: '14px', fontWeight: '900', marginTop: '4px' }}>
            <span>TOTAL:</span>
            <span>₹{finalTotal}</span>
          </div>

          <div className="d-flex justify-content-between" style={{ fontSize: '13px', fontWeight: 'bold', marginTop: '4px' }}>
            <span>AMT PAID:</span>
            <span>₹{amountPaid}</span>
          </div>
          
          <div className="d-flex justify-content-between" style={{ fontSize: '14px', fontWeight: '900', marginTop: '4px', borderTop: '1px solid #000', paddingTop: '4px' }}>
            <span>CURR DUES:</span>
            <span>₹{currentDue}</span>
          </div>

          <div className="text-center mt-3" style={{ fontSize: '12px', fontWeight: 'bold' }}>
            THANKS FOR VISIT
          </div>
        </div>
      )}
    </>
  );
}