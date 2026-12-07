import { useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import 'pdfjs-dist/build/pdf.worker.min.mjs';

export default function PdfToCsvConverter({ onDirectImport }) {
  const [csvData, setCsvData] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Agar user CSV upload karta hai, toh seedha import kar do
    if (file.name.endsWith('.csv')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCsvData(event.target.result);
      };
      reader.readAsText(file);
      return;
    }

    setLoading(true);
    setError('');
    setCsvData('');

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      
      let allItems = [];
      
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        
        // 1. Y-position (line) ke hisaab se words ko group karein
        let linesMap = new Map();
        textContent.items.forEach(item => {
          const y = Math.round(item.transform[5]); 
          if (!linesMap.has(y)) linesMap.set(y, []);
          linesMap.get(y).push({ text: item.str, x: item.transform[4] });
        });

        // 2. Line ko left-to-right sort karein aur ek string banayein
        const sortedLines = Array.from(linesMap.entries())
          .sort((a, b) => b[0] - a[0])
          .map(([y, words]) => words.sort((a, b) => a.x - b.x).map(w => w.text).join(' '));

        // 3. Har line ko parse karein
        sortedLines.forEach(line => {
          // Regex ko dheela kiya gaya hai taaki '₹' aur extra spaces ignore ho sakein
          // Format: [SN] [Description with spaces] [Qty] [Rate] [Amount]
          const regex = /(\d+)\s+(.+?)\s+(\d+)\s+₹?\s*(\d+(?:\.\d+)?)/;
          const match = line.match(regex);
          
          if (match) {
            let name = match[2].trim();
            const qty = match[3].trim();
            const price = match[4].trim();
            
            // Faltu words ko hata dein
            if (
              !name.toLowerCase().includes('total') && 
              !name.toLowerCase().includes('dues') && 
              !name.toLowerCase().includes('amount') &&
              name.length > 2
            ) {
              // CSV row banayein: Name, Qty, Price
              allItems.push(`${name},${qty},${price}`);
            }
          }
        });
      }

      if (allItems.length === 0) {
        setError("PDF se koi item nahi mila. Kya aap ise CSV format mein save karke upload kar sakte hain?");
      } else {
        setCsvData(allItems.join('\n'));
      }

    } catch (err) {
      console.error("PDF Parse Error:", err);
      setError("PDF padhne mein error aaya. Kripya CSV file upload karein.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyAndImport = () => {
    // 1. Clipboard mein copy karein
    navigator.clipboard.writeText(csvData);
    // 2. Direct parent component ko data bhej dein taaki wo cart mein add kar le
    if (onDirectImport) {
      onDirectImport(csvData);
    }
  };

  return (
    <div className="card ui-card p-4 mt-4 border-primary" style={{ borderWidth: '2px' }}>
      <h5 className="fw-bold mb-3"><i className="fas fa-magic text-primary"></i> Auto Import (PDF / CSV)</h5>
      
      <div className="mb-3">
        <label className="form-label fw-bold text-muted small">Upload Invoice File (.pdf ya .csv)</label>
        <input 
          type="file" 
          accept=".pdf,.csv" 
          className="form-control" 
          onChange={handleFileUpload} 
        />
        <small className="text-muted mt-1 d-block">
          <i className="fas fa-info-circle"></i> Agar PDF se error aaye, toh invoice ko Excel mein khol kar CSV mein save karein aur wahan upload karein.
        </small>
      </div>

      {loading && <p className="text-primary fw-bold"><i className="fas fa-spinner fa-spin"></i> Data nikaala ja raha hai...</p>}
      {error && <p className="text-danger fw-bold"><i className="fas fa-exclamation-triangle"></i> {error}</p>}

      {csvData && (
        <div className="mt-3">
          <label className="form-label fw-bold text-success">Extracted Data:</label>
          <textarea 
            className="form-control mb-2" 
            rows="4" 
            value={csvData} 
            readOnly 
            style={{ fontFamily: 'monospace', backgroundColor: '#f8fafc' }}
          ></textarea>
          
          <button className="btn btn-primary w-100 fw-bold py-2" onClick={handleCopyAndImport}>
            <i className="fas fa-cart-plus"></i> Direct Add to Cart
          </button>
        </div>
      )}
    </div>
  );
}