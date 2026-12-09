import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Package,
  Layers,
  Lock,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  KeyRound,
  Truck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  adminLogin,
  fetchAdminProducts,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
} from '../services/productApi';
import ProductEditorModal from '../components/admin/ProductEditorModal';
import PaymentSettingsPanel from '../components/admin/PaymentSettingsPanel';
import OrdersTrajectoryPanel from '../components/admin/OrdersTrajectoryPanel';

const SESSION_KEY = 'drp_admin_passcode';

export default function AdminPage() {
  const [adminKey, setAdminKey] = useState(() => sessionStorage.getItem(SESSION_KEY) || '');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [activeSection, setActiveSection] = useState('products');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadAll = useCallback(async (key) => {
    if (!key) return;
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await fetchAdminProducts(key);
      setProducts(data.products || []);
    } catch (err) {
      if (String(err.message).includes('401') || String(err.message).includes('Unauthorized')) {
        sessionStorage.removeItem(SESSION_KEY);
        setAdminKey('');
      } else {
        setLoadError(err.message || 'Could not reach product API server (port 4242).');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminKey) {
      loadAll(adminKey);
    }
  }, [adminKey, loadAll]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setIsLoggingIn(true);
    try {
      await adminLogin(passwordInput);
      sessionStorage.setItem(SESSION_KEY, passwordInput);
      setAdminKey(passwordInput);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err.message || 'Invalid admin passcode.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setAdminKey('');
    setProducts([]);
  };

  const handleSaveProduct = async (formPayload) => {
    if (editingProduct) {
      const res = await updateAdminProduct(adminKey, editingProduct.id, formPayload);
      setProducts(res.products || []);
      showToast(`Updated "${res.product.name}"`);
    } else {
      const res = await createAdminProduct(adminKey, formPayload);
      setProducts(res.products || []);
      showToast(`Created "${res.product.name}"`);
    }
    setEditorOpen(false);
    setEditingProduct(null);
  };

  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Delete "${prod.name}" permanently?`)) return;
    try {
      const res = await deleteAdminProduct(adminKey, prod.id);
      setProducts(res.products || []);
      showToast(`Deleted "${prod.name}"`);
    } catch (err) {
      setLoadError(err.message);
    }
  };

  // Auth Gate Screen
  if (!adminKey) {
    return (
      <div className="min-h-screen bg-[#0B0A09] text-white flex items-center justify-center px-6 pt-28 pb-16">
        <div className="w-full max-w-md bg-[#141210] border border-white/10 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#2D0891] flex items-center justify-center">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#A78BFA] font-bold">
                Admin Only
              </p>
              <h1 className="font-archivo text-xl font-black uppercase">
                Store Manager Login
              </h1>
            </div>
          </div>

          <p className="text-xs text-white/60 leading-relaxed">
            Enter your admin passcode to manage products, pricing, inventory quantities, images, and variations.
          </p>

          {authError && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              required
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Admin Passcode"
              className="w-full px-4 py-3.5 rounded-xl bg-white/5 border border-white/15 text-sm text-white placeholder-white/40 focus:outline-none focus:border-[#7C3AED]"
            />
            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3.5 rounded-full bg-[#2D0891] hover:bg-[#3D0CB8] text-white font-sans text-xs font-bold uppercase tracking-wider cursor-pointer transition-all"
            >
              {isLoggingIn ? 'Verifying...' : 'Unlock Product Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const categories = ['ALL', ...new Set(products.map((p) => p.category).filter(Boolean))];
  const filtered = products.filter((p) => {
    const matchesSearch =
      !searchQuery.trim() ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.sku || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = categoryFilter === 'ALL' || p.category === categoryFilter;
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesCat && matchesStatus;
  });

  const totalUnits = products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
  const lowOrOut = products.filter((p) => (Number(p.stock) || 0) <= 5 || p.stockStatus === 'outofstock').length;

  return (
    <div className="min-h-screen bg-[#0B0A09] text-white pt-28 pb-20">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-12 space-y-8">
        
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] font-bold">
              Admin Backend · Store &amp; Payment Manager
            </p>
            <h1 className="font-archivo text-3xl sm:text-4xl font-black uppercase tracking-tight mt-1">
              {activeSection === 'products'
                ? 'Product Management'
                : activeSection === 'orders'
                ? 'Order Trajectory'
                : 'Payment Gateways (API)'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/shop"
              className="px-4 py-2.5 rounded-full border border-white/20 hover:bg-white/10 text-xs font-mono uppercase tracking-wider flex items-center gap-2"
            >
              <span>View Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            {activeSection === 'products' && (
              <>
                <button
                  type="button"
                  onClick={() => loadAll(adminKey)}
                  className="p-2.5 rounded-full border border-white/20 hover:bg-white/10 cursor-pointer"
                  title="Refresh products"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setEditorOpen(true);
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#2D0891] hover:bg-[#3D0CB8] text-white text-xs font-sans font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#2D0891]/30 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="p-2.5 rounded-full border border-white/15 hover:border-red-400/50 hover:text-red-300 cursor-pointer"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Admin Section Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('products')}
            className={`px-5 py-2.5 rounded-full font-mono text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
              activeSection === 'products'
                ? 'bg-[#2D0891] text-white font-bold shadow-lg shadow-[#2D0891]/30'
                : 'bg-[#141210] text-white/60 hover:text-white border border-white/10'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Products ({products.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('orders')}
            className={`px-5 py-2.5 rounded-full font-mono text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
              activeSection === 'orders'
                ? 'bg-[#2D0891] text-white font-bold shadow-lg shadow-[#2D0891]/30'
                : 'bg-[#141210] text-white/60 hover:text-white border border-white/10'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Orders &amp; Trajectory</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('payments')}
            className={`px-5 py-2.5 rounded-full font-mono text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
              activeSection === 'payments'
                ? 'bg-[#2D0891] text-white font-bold shadow-lg shadow-[#2D0891]/30'
                : 'bg-[#141210] text-white/60 hover:text-white border border-white/10'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Payment Gateways (Stripe &amp; PayPal API)</span>
          </button>
        </div>

        {/* Toast */}
        {toast && (
          <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{toast}</span>
          </div>
        )}

        {loadError && (
          <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {activeSection === 'payments' ? (
          <PaymentSettingsPanel adminKey={adminKey} onSaved={showToast} />
        ) : activeSection === 'orders' ? (
          <OrdersTrajectoryPanel adminKey={adminKey} onNotify={showToast} />
        ) : (
          <>
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#141210] border border-white/10">
            <p className="font-mono text-[10px] uppercase tracking-wider text-white/50">Total Products</p>
            <p className="font-archivo text-3xl font-black mt-1">{products.length}</p>
          </div>
          <div className="p-5 rounded-2xl bg-[#141210] border border-white/10">
            <p className="font-mono text-[10px] uppercase tracking-wider text-white/50">Published</p>
            <p className="font-archivo text-3xl font-black mt-1 text-emerald-400">
              {products.filter((p) => p.status !== 'draft').length}
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#141210] border border-white/10">
            <p className="font-mono text-[10px] uppercase tracking-wider text-white/50">Inventory Units</p>
            <p className="font-archivo text-3xl font-black mt-1">{totalUnits}</p>
          </div>
          <div className="p-5 rounded-2xl bg-[#141210] border border-white/10">
            <p className="font-mono text-[10px] uppercase tracking-wider text-white/50">Low / Out of Stock</p>
            <p className={`font-archivo text-3xl font-black mt-1 ${lowOrOut > 0 ? 'text-amber-400' : 'text-white'}`}>
              {lowOrOut}
            </p>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="flex flex-wrap items-center gap-3 bg-[#141210] p-4 rounded-2xl border border-white/10">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by product name or SKU..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-white/40 focus:outline-none focus:border-[#7C3AED]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-[#1A1715] border border-white/10 text-xs font-mono uppercase text-white"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-[#1A1715] border border-white/10 text-xs font-mono uppercase text-white"
          >
            <option value="ALL">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        {/* Products Table */}
        <div className="bg-[#141210] border border-white/10 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02] font-mono text-[10px] uppercase tracking-wider text-white/50">
                  <th className="py-4 px-5">Product</th>
                  <th className="py-4 px-4">SKU</th>
                  <th className="py-4 px-4">Stock</th>
                  <th className="py-4 px-4">Price</th>
                  <th className="py-4 px-4">Variations</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {filtered.map((prod) => (
                  <tr key={prod.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl bg-white p-1 shrink-0 flex items-center justify-center">
                          <img
                            src={prod.img}
                            alt={prod.name}
                            onError={(e) => {
                              if (prod.cdnImg && e.currentTarget.src !== prod.cdnImg) {
                                e.currentTarget.src = prod.cdnImg;
                              }
                            }}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-archivo font-bold text-sm text-white truncate max-w-[260px]">
                            {prod.name}
                          </p>
                          <span className="font-mono text-[10px] text-[#A78BFA] uppercase">
                            {prod.category}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 font-mono text-white/60">
                      {prod.sku || '—'}
                    </td>

                    <td className="py-4 px-4 font-mono">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                          prod.stockStatus === 'outofstock' || prod.stock <= 0
                            ? 'bg-red-500/15 text-red-300'
                            : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        <Package className="w-3 h-3" />
                        {prod.stockStatus === 'outofstock' || prod.stock <= 0
                          ? 'Out of Stock'
                          : `In Stock (${prod.stock})`}
                      </span>
                    </td>

                    <td className="py-4 px-4 font-mono">
                      {prod.salePrice ? (
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-emerald-400">${prod.salePrice}</span>
                          <span className="line-through text-white/40 text-[11px]">${prod.regularPrice}</span>
                        </div>
                      ) : (
                        <span className="font-bold text-white">{prod.price}</span>
                      )}
                    </td>

                    <td className="py-4 px-4 font-mono text-white/70">
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[#A78BFA]" />
                        {Array.isArray(prod.variations) && prod.variations.length > 0
                          ? `${prod.variations.length} variants`
                          : `${(prod.sizes || []).length} sizes`}
                      </span>
                    </td>

                    <td className="py-4 px-4 font-mono">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-bold ${
                          prod.status === 'draft'
                            ? 'bg-white/10 text-white/60'
                            : 'bg-[#2D0891]/40 text-[#C4B5FD] border border-[#7C3AED]/40'
                        }`}
                      >
                        {prod.status === 'draft' ? 'Draft' : 'Published'}
                      </span>
                    </td>

                    <td className="py-4 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(prod);
                            setEditorOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#2D0891] text-white font-mono text-[11px] uppercase flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(prod)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-white/50 hover:text-red-300 cursor-pointer transition-colors"
                          title="Delete product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-white/50 font-mono text-xs">
                      No products match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
          </>
        )}
      </div>

      <ProductEditorModal
        isOpen={editorOpen}
        product={editingProduct}
        adminKey={adminKey}
        onClose={() => {
          setEditorOpen(false);
          setEditingProduct(null);
        }}
        onSave={handleSaveProduct}
      />
    </div>
  );
}
