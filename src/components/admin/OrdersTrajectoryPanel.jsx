import React, { useState, useEffect, useCallback } from 'react';
import {
  Truck,
  Package,
  CheckCircle2,
  MapPin,
  Search,
  RefreshCw,
  X,
  Clock,
  Trash2,
  Plus,
  AlertTriangle,
} from 'lucide-react';
import {
  fetchAdminOrders,
  updateAdminOrderTrajectory,
  deleteAdminOrder,
} from '../../services/orderApi';

const STAGE_FLOW = [
  { id: 'placed', label: 'Order Placed' },
  { id: 'processing', label: 'Processing' },
  { id: 'packed', label: 'Packed & Ready' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'out_for_delivery', label: 'Out for Delivery' },
  { id: 'delivered', label: 'Delivered' },
];

const STAGE_BADGE = {
  placed: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  processing: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  packed: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  shipped: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  out_for_delivery: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  delivered: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  cancelled: 'bg-red-500/15 text-red-300 border-red-500/30',
};

export default function OrdersTrajectoryPanel({ adminKey, onNotify }) {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Trajectory Update Form
  const [nextStage, setNextStage] = useState('processing');
  const [carrier, setCarrier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await fetchAdminOrders(adminKey);
      setOrders(data.orders || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load orders.');
    } finally {
      setIsLoading(false);
    }
  }, [adminKey]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openTrajectoryDrawer = (order) => {
    setSelectedOrder(order);
    const currentIdx = STAGE_FLOW.findIndex((s) => s.id === order.status);
    const suggested =
      currentIdx >= 0 && currentIdx < STAGE_FLOW.length - 1
        ? STAGE_FLOW[currentIdx + 1].id
        : order.status;
    setNextStage(suggested);
    setCarrier(order.carrier || 'UPS');
    setTrackingNumber(order.trackingNumber || '');
    setLocation('');
    setNote('');
  };

  const handleUpdateTrajectory = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setIsUpdating(true);
    try {
      const res = await updateAdminOrderTrajectory(adminKey, selectedOrder.orderId, {
        stage: nextStage,
        carrier,
        trackingNumber,
        location,
        note,
      });
      setOrders(res.orders || []);
      setSelectedOrder(res.order);
      setLocation('');
      setNote('');
      if (onNotify) onNotify(`Updated trajectory for ${selectedOrder.orderId}`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update trajectory.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm(`Delete order ${orderId}?`)) return;
    try {
      const res = await deleteAdminOrder(adminKey, orderId);
      setOrders(res.orders || []);
      if (selectedOrder?.orderId === orderId) setSelectedOrder(null);
      if (onNotify) onNotify(`Deleted order ${orderId}`);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const filtered = orders.filter((o) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.orderId.toLowerCase().includes(q) ||
      (o.customerName || '').toLowerCase().includes(q) ||
      (o.email || '').toLowerCase().includes(q) ||
      (o.trackingNumber || '').toLowerCase().includes(q);
    const matchesStage = stageFilter === 'ALL' || o.status === stageFilter;
    return matchesSearch && matchesStage;
  });

  const inTransitCount = orders.filter(
    (o) => o.status === 'shipped' || o.status === 'out_for_delivery'
  ).length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;
  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + (parseFloat(o.total) || 0), 0);

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#141210] border border-white/10">
          <p className="font-mono text-[10px] uppercase tracking-wider text-white/50">Total Orders</p>
          <p className="font-archivo text-3xl font-black mt-1">{orders.length}</p>
        </div>
        <div className="p-5 rounded-2xl bg-[#141210] border border-white/10">
          <p className="font-mono text-[10px] uppercase tracking-wider text-white/50">In Transit</p>
          <p className="font-archivo text-3xl font-black mt-1 text-indigo-300">{inTransitCount}</p>
        </div>
        <div className="p-5 rounded-2xl bg-[#141210] border border-white/10">
          <p className="font-mono text-[10px] uppercase tracking-wider text-white/50">Delivered</p>
          <p className="font-archivo text-3xl font-black mt-1 text-emerald-400">{deliveredCount}</p>
        </div>
        <div className="p-5 rounded-2xl bg-[#141210] border border-white/10">
          <p className="font-mono text-[10px] uppercase tracking-wider text-white/50">Order Volume</p>
          <p className="font-archivo text-3xl font-black mt-1">${totalRevenue.toFixed(2)}</p>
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
            placeholder="Search Order ID, Customer, Email, or Tracking #..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-white/40 focus:outline-none focus:border-[#7C3AED]"
          />
        </div>

        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-[#1A1715] border border-white/10 text-xs font-mono uppercase text-white"
        >
          <option value="ALL">All Stages</option>
          {STAGE_FLOW.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
          <option value="cancelled">Cancelled</option>
        </select>

        <button
          type="button"
          onClick={loadOrders}
          className="p-2.5 rounded-xl border border-white/15 hover:bg-white/10 cursor-pointer"
          title="Refresh orders"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Orders Table */}
      <div className="bg-[#141210] border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.02] font-mono text-[10px] uppercase tracking-wider text-white/50">
                <th className="py-4 px-5">Order ID</th>
                <th className="py-4 px-4">Customer</th>
                <th className="py-4 px-4">Items &amp; Total</th>
                <th className="py-4 px-4">Gateway</th>
                <th className="py-4 px-4">Tracking</th>
                <th className="py-4 px-4">Trajectory Stage</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {filtered.map((order) => (
                <tr key={order.orderId} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-4 px-5 font-mono font-bold text-[#A78BFA]">
                    {order.orderId}
                    <div className="text-[10px] text-white/40 font-normal mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </div>
                  </td>

                  <td className="py-4 px-4">
                    <p className="font-semibold text-white">{order.customerName}</p>
                    <p className="text-[11px] text-white/50">{order.email}</p>
                  </td>

                  <td className="py-4 px-4 font-mono">
                    <span className="font-bold text-white">${order.total}</span>
                    <div className="text-[10px] text-white/50">
                      {(order.items || []).reduce((s, i) => s + (i.quantity || 1), 0)} item(s)
                    </div>
                  </td>

                  <td className="py-4 px-4 font-mono text-[11px] text-white/70">
                    {order.gateway}
                  </td>

                  <td className="py-4 px-4 font-mono text-[11px] text-white/70">
                    {order.trackingNumber ? (
                      <div>
                        <span className="text-white font-semibold">{order.carrier || 'Carrier'}</span>
                        <div className="text-[10px] text-white/50">{order.trackingNumber}</div>
                      </div>
                    ) : (
                      <span className="text-white/35">Pending</span>
                    )}
                  </td>

                  <td className="py-4 px-4 font-mono">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                        STAGE_BADGE[order.status] || STAGE_BADGE.placed
                      }`}
                    >
                      <Truck className="w-3 h-3" />
                      {STAGE_FLOW.find((s) => s.id === order.status)?.label || order.status}
                    </span>
                  </td>

                  <td className="py-4 px-5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openTrajectoryDrawer(order)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#2D0891] hover:bg-[#3D0CB8] text-white font-mono text-[11px] uppercase flex items-center gap-1.5 cursor-pointer"
                      >
                        <MapPin className="w-3 h-3" />
                        Track / Update
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOrder(order.orderId)}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-white/50 hover:text-red-300 cursor-pointer"
                        title="Delete order"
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
                    No orders recorded yet. Orders placed via Checkout will appear here automatically.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Trajectory Drawer / Modal */}
      {selectedOrder && (
        <div
          onClick={() => setSelectedOrder(null)}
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
                  Order Trajectory Tracker
                </p>
                <h2 className="font-archivo text-xl font-black text-white mt-0.5">
                  {selectedOrder.orderId} · {selectedOrder.customerName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Visual Progress Bar */}
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                  {STAGE_FLOW.map((stage, idx) => {
                    const activeIdx = STAGE_FLOW.findIndex((s) => s.id === selectedOrder.status);
                    const done = selectedOrder.status !== 'cancelled' && idx <= activeIdx;
                    return (
                      <div key={stage.id} className="flex flex-col items-center text-center space-y-1.5">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border ${
                            done
                              ? 'bg-[#2D0891] border-[#7C3AED] text-white'
                              : 'bg-white/5 border-white/15 text-white/40'
                          }`}
                        >
                          {done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                        </div>
                        <span className={`font-mono text-[10px] uppercase ${done ? 'text-white font-bold' : 'text-white/40'}`}>
                          {stage.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                {/* Left: Add Milestone Form */}
                <form
                  onSubmit={handleUpdateTrajectory}
                  className="lg:col-span-6 p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4"
                >
                  <h3 className="font-mono text-xs uppercase tracking-wider text-[#A78BFA] font-bold flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Advance Trajectory Milestone
                  </h3>

                  <div>
                    <label className="block font-mono text-[10px] uppercase text-white/60 mb-1">
                      Stage
                    </label>
                    <select
                      value={nextStage}
                      onChange={(e) => setNextStage(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#1A1715] border border-white/10 text-xs font-mono text-white"
                    >
                      {STAGE_FLOW.map((s) => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-mono text-[10px] uppercase text-white/60 mb-1">
                        Carrier
                      </label>
                      <input
                        type="text"
                        value={carrier}
                        onChange={(e) => setCarrier(e.target.value)}
                        placeholder="UPS / USPS / FedEx"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] uppercase text-white/60 mb-1">
                        Tracking Number
                      </label>
                      <input
                        type="text"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="1Z999AA1012345"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase text-white/60 mb-1">
                      Current Location / Hub
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g., Rochester, NY Distribution Hub"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase text-white/60 mb-1">
                      Trajectory Note
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g., Departed facility toward destination"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isUpdating}
                    className="w-full py-3 rounded-full bg-[#2D0891] hover:bg-[#3D0CB8] text-white font-sans text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                  >
                    {isUpdating ? 'Updating...' : 'Save Trajectory Update'}
                  </button>
                </form>

                {/* Right: Timeline Log & Shipping Info */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 text-xs space-y-1">
                    <p className="font-mono text-[10px] uppercase text-white/50">Destination</p>
                    <p className="font-semibold text-white">{selectedOrder.customerName} · {selectedOrder.email}</p>
                    <p className="text-white/70">{selectedOrder.address}</p>
                    <p className="text-white/50 font-mono text-[11px] pt-1">
                      {selectedOrder.shippingMethod} · Paid ${selectedOrder.total} ({selectedOrder.gateway})
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                    <h3 className="font-mono text-xs uppercase tracking-wider text-[#A78BFA] font-bold flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Trajectory Timeline ({(selectedOrder.trajectory || []).length})
                    </h3>

                    <div className="space-y-4 max-h-60 overflow-y-auto pr-1">
                      {[...(selectedOrder.trajectory || [])].reverse().map((evt, idx) => (
                        <div key={evt.id || idx} className="flex gap-3 items-start">
                          <div className="w-2.5 h-2.5 rounded-full bg-[#7C3AED] mt-1.5 shrink-0" />
                          <div className="flex-1 min-w-0 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-white">{evt.label}</span>
                              <span className="font-mono text-[10px] text-white/45">
                                {new Date(evt.timestamp).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-white/70 mt-0.5">{evt.note}</p>
                            <p className="font-mono text-[10px] text-[#A78BFA] mt-0.5 flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {evt.location}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
