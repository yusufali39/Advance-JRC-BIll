export default function Filters({ search, setSearch, category, setCategory, stock, setStock }) {
  return (
    <div className="d-flex flex-wrap gap-3 align-items-center">
      <div className="search-box">
        <i className="fas fa-search"></i>
        <input
          type="text"
          placeholder="Search items, SKU, supplier..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="d-flex gap-2">
        <select
          className="form-select form-select-sm"
          style={{ width: 'auto', borderRadius: 40, background: '#f1f5f9', border: 'none', fontWeight: 500, padding: '8px 16px' }}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">All categories</option>
          <option value="Boys">Boys</option>
          <option value="Girls">Girls</option>
          <option value="Infants">Infants</option>
          <option value="Unisex">Unisex</option>
        </select>
        <select
          className="form-select form-select-sm"
          style={{ width: 'auto', borderRadius: 40, background: '#f1f5f9', border: 'none', fontWeight: 500, padding: '8px 16px' }}
          value={stock}
          onChange={(e) => setStock(e.target.value)}
        >
          <option value="all">All stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
      </div>
    </div>
  );
}