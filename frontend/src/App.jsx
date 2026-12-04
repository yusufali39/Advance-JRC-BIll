import { useCallback, useEffect, useState } from 'react';
import * as api from './api';
import History from './components/History'; 
import Inventory from './components/Inventory';
import ProfitDashboard from './components/ProfitDashboard';
import './App.css';

export default function App() {
  // --- View Switch State ---
  const [currentView, setCurrentView] = useState('billing'); 

  const [items, setItems] = useState([]);
  
  const [customerName, setCustomerName] = useState('');
  const [overallDue, setOverallDue] = useState(0); // <-- Naya State Overall Due ke liye
  
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [cart, setCart] = useState([]);
  const [prevDues, setPrevDues] = useState(0);
  const [amountPaid, setAmountPaid] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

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

  // --- NAYA EFFECT: Customer ka Overall Due check karne ke liye ---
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

    // Type karte waqt lag na ho isliye 500ms ka delay (Debounce)
    const delayDebounceFn = setTimeout(() => {
      checkCustomerDue();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [customerName]);

  const handleItemNameChange = (e) => {
    const value = e.target.value;
    setItemName(value);
    if (value.trim().length > 0) {
      const filtered = items.filter(item => 
        item.name.toLowerCase().includes(value.toLowerCase())
      ).slice(0, 5);
      setSuggestions(filtered);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const selectSuggestion = (item) => {
    setItemName(item.name);
    setItemPrice(item.price);
    setShowSuggestions(false);
  };

  const addToCart = (e) => {
    e.preventDefault();
    if (!itemName || !itemQty || !itemPrice) return alert("Please fill item details");

    const matchedItem = items.find(
      (i) => i.name.trim().toLowerCase() === itemName.trim().toLowerCase()
    );

    if (!matchedItem) {
      return alert("Item inventory mein nahi mila. Please list se exact naam select karein.");
    }

    const newItem = {
      itemId: matchedItem._id, 
      name: matchedItem.name,
      price: Number(itemPrice),
      qty: Number(itemQty),
      amount: Number(itemPrice) * Number(itemQty)
    };

    setCart([...cart, newItem]);
    setItemName(''); setItemQty(''); setItemPrice('');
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
        setOverallDue(0); // Due reset karein
        setPrevDues(0);
        setAmountPaid(0);
        fetchData();
      }, 500);

    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || "Unknown error";
      alert("Failed to generate bill: " + errorMsg);    
    } finally {
      setIsSaving(false);
    }
  };

  // --- CONDITIONAL RENDERING ---
  if (currentView === 'history') {
    return <History onBack={() => setCurrentView('billing')} />;
  }

  if (currentView === 'inventory') {
    return <Inventory onBack={() => setCurrentView('billing')} />;
  }

  if (currentView === 'profit') {
    return <ProfitDashboard onBack={() => setCurrentView('billing')} />;
  }

  // --- BILLING PAGE ---
  return (
    <>
      <div className="container app-wrapper mt-4 d-print-none">
        
        <div className="header-bar text-center mb-4">
          <h2 className="shop-heading">JUNAID READYMADE</h2>
          <p className="sub-heading">TELHATTA BAZAR, Siwan</p>
        </div>

        {/* --- TOP BUTTONS --- */}
        <div className="text-center mb-4 d-flex justify-content-center gap-2 flex-wrap">
          <button className="btn btn-success generate-btn" onClick={handleGenerateInvoice} disabled={isSaving}>
            <i className="fas fa-file-invoice"></i> {isSaving ? 'Saving...' : 'Generate Invoice'}
          </button>
          
          <button className="btn btn-dark generate-btn" onClick={() => setCurrentView('history')}>
            <i className="fas fa-chart-line"></i> View History
          </button>

          <button className="btn btn-warning generate-btn text-dark fw-bold" onClick={() => setCurrentView('inventory')}>
            <i className="fas fa-boxes"></i> Manage Stock
          </button>

          <button className="btn btn-info generate-btn text-dark fw-bold" onClick={() => setCurrentView('profit')}>
            <i className="fas fa-chart-pie"></i> Profit Dashboard
          </button>
        </div>

        <div className="row g-4">
          
          <div className="col-md-6">
            <div className="card ui-card">
              <div className="card-header ui-card-header">
                <i className="fas fa-plus-circle"></i> ADD ITEM
              </div>
              <div className="card-body">
                <form onSubmit={addToCart}>
                  
                  {/* BILL TO WITH OVERALL DUE */}
                  <div className="mb-3">
                    <label className="form-label"><i className="fas fa-user"></i> Bill To</label>
                    <input type="text" className="form-control ui-input" placeholder="Customer name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
                    
                    {/* Overall Due Alert Box */}
                    {customerName.trim().length > 2 && (
                      <div className={`alert ${overallDue > 0 ? 'alert-warning' : 'alert-success'} py-1 px-2 mt-2 mb-0 d-flex justify-content-between align-items-center`} style={{ fontSize: '0.85rem' }}>
                        <span><i className={`fas ${overallDue > 0 ? 'fa-exclamation-circle' : 'fa-check-circle'}`}></i> <strong>{customerName}</strong> ka purana hisaab:</span>
                        <span className="fw-bold fs-6">₹{overallDue}</span>
                      </div>
                    )}
                  </div>

                  <div className="mb-3 position-relative">
                    <label className="form-label"><i className="fas fa-box"></i> Item Name</label>
                    <input type="text" className="form-control ui-input" placeholder="Type item name..." value={itemName} onChange={handleItemNameChange} autoComplete="off" />
                    
                    {showSuggestions && suggestions.length > 0 && (
                      <ul className="list-group position-absolute w-100 shadow" style={{ zIndex: 1000, maxHeight: '200px', overflowY: 'auto' }}>
                        {suggestions.map((s, idx) => (
                          <li key={idx} className="list-group-item list-group-item-action" style={{ cursor: 'pointer' }} onClick={() => selectSuggestion(s)}>
                            <strong>{s.name}</strong> - ₹{s.price} (Stock: {s.qty})
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="row mb-3">
                    <div className="col-6">
                      <label className="form-label"><i className="fas fa-hashtag"></i> Qty</label>
                      <input type="number" className="form-control ui-input" placeholder="Qty" value={itemQty} onChange={(e) => setItemQty(e.target.value)} />
                    </div>
                    <div className="col-6">
                      <label className="form-label"><i className="fas fa-rupee-sign"></i> Price</label>
                      <input type="number" className="form-control ui-input" placeholder="Price" value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary ui-add-btn w-100">
                    <i className="fas fa-cart-plus"></i> Add To Cart
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-md-6">
            <div className="card ui-card mb-3">
              <div className="card-header ui-card-header">
                <i className="fas fa-shopping-cart"></i> CART
              </div>
              <div className="table-responsive">
                <table className="table ui-table mb-0">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Price</th>
                      <th>Qty</th>
                      <th>Amount</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.length === 0 ? (
                      <tr><td colSpan="5" className="text-center py-3">Cart is empty</td></tr>
                    ) : (
                      cart.map((item, index) => (
                        <tr key={index}>
                          <td className="cart-item-name">{item.name}</td>
                          <td>₹{item.price}</td>
                          <td>{item.qty}</td>
                          <td>₹{(item.price * item.qty).toFixed(2)}</td>
                          <td>
                            <button className="btn btn-sm btn-danger" onClick={() => removeItem(index)}>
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

            <div className="card ui-card">
              <div className="card-header ui-card-header">
                <i className="fas fa-calculator"></i> SUMMARY
              </div>
              <div className="card-body">
                <div className="summary-row">
                  <span>Total Qty</span>
                  <span>{totalQty}</span>
                </div>
                <div className="summary-row">
                  <span>Amount</span>
                  <span>₹{totalAmount.toFixed(2)}</span>
                </div>

                <hr />

                <div className="mb-2">
                  <label className="form-label">Prev Dues</label>
                  <input type="number" className="form-control ui-input" value={prevDues} onChange={(e) => setPrevDues(e.target.value)} />
                </div>
                <div className="mb-2">
                  <label className="form-label">Amount Paid</label>
                  <input type="number" className="form-control ui-input" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} />
                </div>

                <div className="summary-row due-row mt-3">
                  <span>Current Due</span>
                  <span>₹{currentDue.toFixed(2)}</span>
                </div>
                <div className="summary-row total-row">
                  <span>TOTAL</span>
                  <span>₹{finalTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {cart.length > 0 && (
        <div id="thermal-invoice" className="d-none d-print-block p-3">
          <div className="text-center mb-2">
            <h4 style={{ fontWeight: 900, margin: 0 }}>JUNAID READYMADE</h4>
            <p style={{ fontSize: '12px', margin: 0 }}>TELHATTA BAZAR, SIWAN - 8294257086</p>
          </div>
          
          <hr style={{ borderTop: '1px dashed #000', margin: '5px 0' }} />
          
          <div className="d-flex justify-content-between" style={{ fontSize: '12px', fontWeight: 'bold' }}>
            <span>TM: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            <span>Date: {new Date().toLocaleDateString()}</span>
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