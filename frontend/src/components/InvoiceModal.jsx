import React from 'react';

export default function InvoiceModal({ show, onClose, cart, total, customerName, setCustomerName, prevDues, setPrevDues, amountPaid, setAmountPaid }) {
  if (!show) return null;

  const handlePrint = () => {
    window.print();
  };

  const currentDue = total + Number(prevDues) - Number(amountPaid);

  return (
    <div className="modal fade show d-block" style={{ background: 'rgba(0,0,0,0.6)', zIndex: 1050 }} onClick={onClose}>
      <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content" style={{ borderRadius: 12 }}>
          <div className="modal-header">
            <h5 className="modal-title">Generate Thermal Invoice</h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          <div className="modal-body p-0">
            
            {/* Settings before print */}
            <div className="p-3 bg-light border-bottom" style={{ print: 'hidden' }}>
              <div className="mb-2">
                <label className="form-label">Customer Name</label>
                <input type="text" className="form-control" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer name" />
              </div>
              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label">Prev Dues</label>
                  <input type="number" className="form-control" value={prevDues} onChange={(e) => setPrevDues(e.target.value)} />
                </div>
                <div className="col-6">
                  <label className="form-label">Amount Paid</label>
                  <input type="number" className="form-control" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} />
                </div>
              </div>
            </div>

            {/* THE 80MM RECEIPT */}
            <div className="d-flex justify-content-center bg-secondary p-4 overflow-auto">
              <div id="thermal-invoice" style={{
                width: '80mm', background: '#fff', padding: '8px 6px 12px', 
                fontFamily: "'Courier New', Courier, monospace", color: '#000', fontSize: '14px', lineHeight: '1.4'
              }}>
                <div style={{ textAlign: 'center', fontWeight: '900', fontSize: '18px', marginBottom: '8px' }}>
                  JUNAID READYMADE<br/>
                  <span style={{ fontSize: '10px' }}>TELHATTA BAZAR, Siwan</span>
                </div>
                <hr style={{ borderTop: '2px dashed #000', margin: '8px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span>Date: {new Date().toLocaleDateString()}</span>
                  <span>Bill To: {customerName || 'Walk-in'}</span>
                </div>
                <hr style={{ borderTop: '2px dashed #000', margin: '8px 0' }} />
                
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', fontWeight: 'bold' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #000' }}>
                      <th style={{ textAlign: 'left' }}>ITEM</th>
                      <th style={{ textAlign: 'right' }}>QTY</th>
                      <th style={{ textAlign: 'right' }}>AMT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((item, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px dotted #666' }}>
                        <td style={{ padding: '4px 0', textTransform: 'uppercase' }}>{item.name}</td>
                        <td style={{ textAlign: 'right' }}>{item.cartQty}</td>
                        <td style={{ textAlign: 'right' }}>₹{item.price * item.cartQty}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <hr style={{ borderTop: '2px dashed #000', margin: '8px 0' }} />
                
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                  <span>TOTAL AMOUNT:</span>
                  <span>₹{total}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>OLD DUES:</span>
                  <span>₹{prevDues || 0}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>AMT PAID:</span>
                  <span>₹{amountPaid || 0}</span>
                </div>
                <hr style={{ borderTop: '2px dashed #000', margin: '8px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '900', fontSize: '15px' }}>
                  <span>CURRENT DUE:</span>
                  <span>₹{currentDue > 0 ? currentDue : 0}</span>
                </div>
                
                <div style={{ textAlign: 'center', marginTop: '16px', fontSize: '12px', fontWeight: 'bold' }}>
                  THANKS FOR VISIT
                </div>
              </div>
            </div>

          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
            <button type="button" className="btn btn-primary" onClick={handlePrint}><i className="fas fa-print"></i> Print Receipt</button>
          </div>
        </div>
      </div>
    </div>
  );
}