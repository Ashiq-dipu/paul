import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Upload, Image as ImageIcon, Save, Layers, DollarSign, Package, FileText } from 'lucide-react';
import { uploadAdminProductImage } from '../../services/productApi';

const CATEGORY_PRESETS = ['TEES', 'HOODIES', 'KIDS & BABY', 'ACCESSORIES', 'BOOKS'];

export default function ProductEditorModal({
  isOpen,
  product,
  adminKey,
  onClose,
  onSave,
}) {
  const [activeTab, setActiveTab] = useState('general');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    name: '',
    sku: '',
    category: 'TEES',
    status: 'published',
    regularPrice: '29.99',
    salePrice: '',
    stock: 25,
    stockStatus: 'instock',
    img: '',
    desc: '',
    variations: [],
  });

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setActiveTab('general');

    if (product) {
      const reg =
        product.regularPrice ||
        String(product.price || '0').replace(/[^0-9.]/g, '') ||
        '0.00';
      setForm({
        name: product.name || '',
        sku: product.sku || '',
        category: product.category || 'TEES',
        status: product.status || 'published',
        regularPrice: reg,
        salePrice: product.salePrice || '',
        stock: product.stock ?? 0,
        stockStatus: product.stockStatus || 'instock',
        img: product.img || '',
        desc: product.desc || '',
        variations: Array.isArray(product.variations)
          ? product.variations.map((v) => ({ ...v }))
          : [],
      });
    } else {
      setForm({
        name: '',
        sku: '',
        category: 'TEES',
        status: 'published',
        regularPrice: '29.99',
        salePrice: '',
        stock: 25,
        stockStatus: 'instock',
        img: '/images/shop/merch-greentech-tee.jpg',
        desc: '',
        variations: [
          { id: 'var-1', size: 'S', color: 'Black', sku: '', price: '29.99', stock: 10 },
          { id: 'var-2', size: 'M', color: 'Black', sku: '', price: '29.99', stock: 10 },
          { id: 'var-3', size: 'L', color: 'Black', sku: '', price: '29.99', stock: 10 },
        ],
      });
    }
  }, [isOpen, product]);

  if (!isOpen) return null;

  const handleField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddVariation = () => {
    const basePrice = form.salePrice || form.regularPrice || '29.99';
    setForm((prev) => ({
      ...prev,
      variations: [
        ...prev.variations,
        {
          id: `var-${Date.now()}`,
          size: 'XL',
          color: 'Default',
          sku: prev.sku ? `${prev.sku}-XL` : '',
          price: basePrice,
          stock: 10,
        },
      ],
    }));
  };

  const handleUpdateVariation = (idx, field, value) => {
    setForm((prev) => {
      const next = [...prev.variations];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, variations: next };
    });
  };

  const handleRemoveVariation = (idx) => {
    setForm((prev) => ({
      ...prev,
      variations: prev.variations.filter((_, i) => i !== idx),
    }));
  };

  const syncStockFromVariations = () => {
    const total = form.variations.reduce((sum, v) => sum + (parseInt(v.stock, 10) || 0), 0);
    setForm((prev) => ({
      ...prev,
      stock: total,
      stockStatus: total > 0 ? 'instock' : 'outofstock',
    }));
  };

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await uploadAdminProductImage(adminKey, file.name, reader.result);
          handleField('img', res.url);
        } catch (err) {
          setErrorMsg(err.message || 'Image upload failed.');
        } finally {
          setIsUploading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrorMsg('Product name is required.');
      return;
    }
    setErrorMsg('');
    setIsSaving(true);
    try {
      await onSave(form);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save product.');
    } finally {
      setIsSaving(false);
    }
  };

  const tabs = [
    { id: 'general', label: 'General & Image', icon: FileText },
    { id: 'pricing', label: 'Pricing & Stock', icon: DollarSign },
    { id: 'variations', label: `Variations (${form.variations.length})`, icon: Layers },
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#12100E] border border-white/10 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl text-white my-auto"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between bg-[#171412]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#A78BFA] font-bold">
              WooCommerce Product Editor
            </p>
            <h2 className="font-archivo text-lg sm:text-xl font-black text-white mt-0.5">
              {product ? `Edit: ${product.name}` : 'Add New Product'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-4 border-b border-white/10 flex gap-2 bg-[#141210] overflow-x-auto">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2.5 rounded-t-xl font-mono text-xs uppercase tracking-wider flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#7C3AED] text-white bg-white/5 font-bold'
                    : 'border-transparent text-white/50 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs">
              {errorMsg}
            </div>
          )}

          {activeTab === 'general' && (
            <div className="grid md:grid-cols-12 gap-6">
              <div className="md:col-span-7 space-y-4">
                <div>
                  <label className="block font-mono text-[11px] uppercase text-white/60 mb-1.5">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => handleField('name', e.target.value)}
                    placeholder="e.g., Sovereign Leadership Hoodie"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-[11px] uppercase text-white/60 mb-1.5">
                      Category
                    </label>
                    <select
                      value={CATEGORY_PRESETS.includes(form.category) ? form.category : 'CUSTOM'}
                      onChange={(e) => {
                        if (e.target.value !== 'CUSTOM') handleField('category', e.target.value);
                      }}
                      className="w-full px-4 py-3 rounded-xl bg-[#1A1715] border border-white/10 text-sm text-white focus:outline-none focus:border-[#7C3AED]"
                    >
                      {CATEGORY_PRESETS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-mono text-[11px] uppercase text-white/60 mb-1.5">
                      Visibility Status
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) => handleField('status', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#1A1715] border border-white/10 text-sm text-white focus:outline-none focus:border-[#7C3AED]"
                    >
                      <option value="published">Published (Live in Shop)</option>
                      <option value="draft">Draft (Hidden from Shop)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase text-white/60 mb-1.5">
                    Product Description
                  </label>
                  <textarea
                    rows={5}
                    value={form.desc}
                    onChange={(e) => handleField('desc', e.target.value)}
                    placeholder="Describe materials, fit, story, and product details..."
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
              </div>

              {/* Image Manager */}
              <div className="md:col-span-5 space-y-4">
                <label className="block font-mono text-[11px] uppercase text-white/60">
                  Product Image
                </label>
                <div className="aspect-square rounded-2xl bg-white p-4 flex items-center justify-center border border-white/10 overflow-hidden">
                  {form.img ? (
                    <img
                      src={form.img}
                      alt={form.name || 'Preview'}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <ImageIcon className="w-12 h-12 text-black/20" />
                  )}
                </div>

                <input
                  type="text"
                  value={form.img}
                  onChange={(e) => handleField('img', e.target.value)}
                  placeholder="Image URL or /images/shop/..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-[#7C3AED]"
                />

                <label className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span>{isUploading ? 'Uploading...' : 'Upload Image File'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFile}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {activeTab === 'pricing' && (
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                <h3 className="font-mono text-xs uppercase tracking-wider text-[#A78BFA] font-bold flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Pricing
                </h3>
                <div>
                  <label className="block font-mono text-[11px] uppercase text-white/60 mb-1.5">
                    Regular Price ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.regularPrice}
                    onChange={(e) => handleField('regularPrice', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] uppercase text-white/60 mb-1.5">
                    Sale Price ($) (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.salePrice}
                    onChange={(e) => handleField('salePrice', e.target.value)}
                    placeholder="Leave empty for no sale"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                <h3 className="font-mono text-xs uppercase tracking-wider text-[#A78BFA] font-bold flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  Inventory & SKU
                </h3>
                <div>
                  <label className="block font-mono text-[11px] uppercase text-white/60 mb-1.5">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => handleField('sku', e.target.value)}
                    placeholder="e.g., GTG-HOOD-01"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[11px] uppercase text-white/60 mb-1.5">
                      Stock Quantity
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.stock}
                      onChange={(e) => {
                        const qty = parseInt(e.target.value, 10) || 0;
                        handleField('stock', qty);
                        handleField('stockStatus', qty > 0 ? 'instock' : 'outofstock');
                      }}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] uppercase text-white/60 mb-1.5">
                      Stock Status
                    </label>
                    <select
                      value={form.stockStatus}
                      onChange={(e) => handleField('stockStatus', e.target.value)}
                      className="w-full px-3 py-3 rounded-xl bg-[#1A1715] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-[#7C3AED]"
                    >
                      <option value="instock">In Stock</option>
                      <option value="outofstock">Out of Stock</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'variations' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-mono text-xs uppercase tracking-wider text-[#A78BFA] font-bold">
                    Size / Color Variations
                  </h3>
                  <p className="text-xs text-white/55 mt-0.5">
                    Each variation controls available size options, per-variant pricing, and stock counts.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={syncStockFromVariations}
                    className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-mono uppercase cursor-pointer"
                  >
                    Sum Stock ({form.variations.reduce((s, v) => s + (parseInt(v.stock, 10) || 0), 0)})
                  </button>
                  <button
                    type="button"
                    onClick={handleAddVariation}
                    className="px-4 py-2 rounded-xl bg-[#2D0891] hover:bg-[#3D0CB8] text-xs font-mono uppercase font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Variation
                  </button>
                </div>
              </div>

              {form.variations.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-white/15 text-center text-xs text-white/50">
                  No variations yet. Click &ldquo;Add Variation&rdquo; to configure sizes, colors, and per-variant stock.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {form.variations.map((v, idx) => (
                    <div
                      key={v.id || idx}
                      className="grid grid-cols-12 gap-2.5 items-center p-3 rounded-xl bg-white/[0.03] border border-white/10"
                    >
                      <div className="col-span-3 sm:col-span-2">
                        <label className="block text-[9px] font-mono uppercase text-white/40 mb-1">Size</label>
                        <input
                          type="text"
                          value={v.size}
                          onChange={(e) => handleUpdateVariation(idx, 'size', e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 text-xs font-mono text-white"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-3">
                        <label className="block text-[9px] font-mono uppercase text-white/40 mb-1">Color</label>
                        <input
                          type="text"
                          value={v.color}
                          onChange={(e) => handleUpdateVariation(idx, 'color', e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-white"
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-2">
                        <label className="block text-[9px] font-mono uppercase text-white/40 mb-1">SKU</label>
                        <input
                          type="text"
                          value={v.sku}
                          onChange={(e) => handleUpdateVariation(idx, 'sku', e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 text-xs font-mono text-white"
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-2">
                        <label className="block text-[9px] font-mono uppercase text-white/40 mb-1">Price ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={v.price}
                          onChange={(e) => handleUpdateVariation(idx, 'price', e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 text-xs font-mono text-white"
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-2">
                        <label className="block text-[9px] font-mono uppercase text-white/40 mb-1">Stock</label>
                        <input
                          type="number"
                          min="0"
                          value={v.stock}
                          onChange={(e) => handleUpdateVariation(idx, 'stock', parseInt(e.target.value, 10) || 0)}
                          className="w-full px-2.5 py-2 rounded-lg bg-white/5 border border-white/10 text-xs font-mono text-white"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1 flex justify-end pt-4">
                        <button
                          type="button"
                          onClick={() => handleRemoveVariation(idx)}
                          className="p-2 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                          title="Remove variation"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Footer Save Bar */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 rounded-full border border-white/20 hover:bg-white/10 text-xs font-mono uppercase tracking-wider cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-7 py-3 rounded-full bg-[#2D0891] hover:bg-[#3D0CB8] text-white text-xs font-sans font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#2D0891]/30 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : product ? 'Update Product' : 'Publish Product'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
