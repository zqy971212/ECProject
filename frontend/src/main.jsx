import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes, useParams } from 'react-router-dom';
import './styles.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  if (!response.ok) {
    let message = 'Something went wrong. Please try again.';
    try {
      const errorBody = await response.json();
      message = errorBody.message || message;
    } catch {
      message = `Request failed with status ${response.status}.`;
    }
    throw new Error(message);
  }

  return response.json();
}

function currency(value) {
  return new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY'
  }).format(value);
}

function App() {
  return (
    <BrowserRouter>
      <header className="site-header">
        <Link className="brand" to="/">Mini EC</Link>
        <span>Simple store MVP</span>
      </header>
      <main className="page">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}

function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/products')
      .then(setProducts)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section>
      <div className="page-title">
        <h1>Products</h1>
        <p>Choose an item and place a test order.</p>
      </div>
      {loading && <p className="notice">Loading products...</p>}
      {error && <p className="message error">{error}</p>}
      {!loading && !error && (
        <div className="product-grid">
          {products.map((product) => (
            <Link className="product-card" to={`/products/${product.id}`} key={product.id}>
              <img src={product.imageUrl} alt={product.name} />
              <div>
                <h2>{product.name}</h2>
                <p>{product.description}</p>
                <div className="card-meta">
                  <strong>{currency(product.price)}</strong>
                  <span>{product.stock} in stock</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    apiFetch(`/api/products/${id}`)
      .then(setProduct)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  function handleOrderCreated(order) {
    setResult({ type: 'success', text: `Order #${order.id} created. Total: ${currency(order.totalPrice)}.` });
    setProduct((current) => current ? { ...current, stock: current.stock - order.quantity } : current);
  }

  return (
    <section>
      <Link className="back-link" to="/">Back to products</Link>
      {loading && <p className="notice">Loading product...</p>}
      {error && <p className="message error">{error}</p>}
      {product && (
        <div className="detail-layout">
          <article className="detail-card">
            <img src={product.imageUrl} alt={product.name} />
            <div>
              <h1>{product.name}</h1>
              <p>{product.description}</p>
              <div className="detail-meta">
                <strong>{currency(product.price)}</strong>
                <span>{product.stock} in stock</span>
              </div>
            </div>
          </article>
          <OrderForm product={product} onOrderCreated={handleOrderCreated} onMessage={setResult} />
          {result && <p className={`message ${result.type}`}>{result.text}</p>}
        </div>
      )}
    </section>
  );
}

function OrderForm({ product, onOrderCreated, onMessage }) {
  const [form, setForm] = useState({
    quantity: 1,
    customerName: '',
    customerEmail: '',
    shippingAddress: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const total = useMemo(() => Number(product.price) * Number(form.quantity || 0), [product.price, form.quantity]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submitOrder(event) {
    event.preventDefault();
    onMessage(null);

    if (Number(form.quantity) < 1) {
      onMessage({ type: 'error', text: 'Quantity must be at least 1.' });
      return;
    }

    setSubmitting(true);
    try {
      const order = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          quantity: Number(form.quantity),
          customerName: form.customerName,
          customerEmail: form.customerEmail,
          shippingAddress: form.shippingAddress
        })
      });
      onOrderCreated(order);
      setForm((current) => ({ ...current, quantity: 1 }));
    } catch (err) {
      onMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="order-form" onSubmit={submitOrder}>
      <h2>Order this item</h2>
      <label>
        Quantity
        <input
          type="number"
          name="quantity"
          min="1"
          max={product.stock}
          value={form.quantity}
          onChange={updateField}
          required
        />
      </label>
      <label>
        Name
        <input name="customerName" value={form.customerName} onChange={updateField} required maxLength="120" />
      </label>
      <label>
        Email
        <input type="email" name="customerEmail" value={form.customerEmail} onChange={updateField} required maxLength="255" />
      </label>
      <label>
        Shipping address
        <textarea name="shippingAddress" value={form.shippingAddress} onChange={updateField} required maxLength="1000" rows="4" />
      </label>
      <div className="order-total">
        <span>Total</span>
        <strong>{currency(total)}</strong>
      </div>
      <button type="submit" disabled={submitting || product.stock < 1}>
        {submitting ? 'Placing order...' : 'Place order'}
      </button>
    </form>
  );
}

createRoot(document.getElementById('root')).render(<App />);
