import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Users,
  Store,
  MessageSquare,
  CheckCircle2,
  Search,
  ShieldCheck,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { adminService } from '../../services/discoveryService';
import { useToast } from '../../hooks/useToast';
import { formatRelativeTime, cn } from '../../utils/formatters';

export default function AdminDashboard() {
  const { showToast } = useToast();

  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalSellers: 0,
    totalEnquiries: 0,
    confirmationRate: '—',
  });
  const [sellers, setSellers] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [nextStats, nextShops, nextActivity] = await Promise.all([
        adminService.getDashboardStats(),
        adminService.listAllShops(),
        adminService.listRecentActivity(6),
      ]);
      setStats(nextStats);
      setSellers(nextShops);
      setActivity(nextActivity);
    } catch (err) {
      setLoadError(err?.message || 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredSellers = useMemo(() => {
    return sellers.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (
        searchTerm.trim() &&
        !`${s.shopName} ${s.owner} ${s.city} ${s.type}`
          .toLowerCase()
          .includes(searchTerm.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [sellers, statusFilter, searchTerm]);

  const handleStatusChange = async (seller, nextStatus) => {
    try {
      setUpdatingId(seller.id);
      const verified = nextStatus === 'active' ? true : seller.verified;
      await adminService.updateShopStatus(seller.id, { status: nextStatus, verified });
      setSellers((prev) =>
        prev.map((item) =>
          item.id === seller.id ? { ...item, status: nextStatus, verified } : item
        )
      );
      showToast({
        title: 'Status updated',
        description:
          nextStatus === 'active'
            ? `${seller.shopName} is now Active on the map.`
            : `${seller.shopName} paused.`,
        tone: nextStatus === 'active' ? 'success' : 'info',
      });
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err?.message || 'Could not update shop.',
        tone: 'error',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AppShell
      role="admin"
      title="Admin Console"
      subtitle="Moderation & live metrics"
      headerRight={
        <button
          type="button"
          onClick={fetchData}
          className="grid size-11 place-items-center rounded-full bg-white/10 active:bg-white/20"
          aria-label="Refresh admin data"
        >
          <RefreshCw size={18} className={cn(loading && 'animate-spin')} />
        </button>
      }
    >
      <div className="px-4 py-4">
        {loadError && (
          <div className="mb-4 rounded-2xl bg-rose-50 p-4 text-center">
            <AlertCircle size={28} className="mx-auto text-rose-600" />
            <p className="mt-1.5 text-sm font-semibold text-charcoal">{loadError}</p>
            <button
              type="button"
              onClick={fetchData}
              className="mt-3 h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-3" aria-busy="true">
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="app-shimmer h-24 rounded-2xl border border-gray-200" />
              ))}
            </div>
            <div className="app-shimmer h-28 rounded-2xl border border-gray-200" />
          </div>
        ) : (
          <div className="space-y-5">
            {/* KPIs */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-gray-200 bg-white p-4">
                <Users size={18} className="text-brand-600" />
                <p className="mt-2 font-display text-2xl font-extrabold text-charcoal">
                  {stats.totalCustomers}
                </p>
                <p className="text-xs text-muted">Customers</p>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-white p-4">
                <Store size={18} className="text-brand-600" />
                <p className="mt-2 font-display text-2xl font-extrabold text-charcoal">
                  {stats.totalSellers}
                </p>
                <p className="text-xs text-muted">Shops</p>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-white p-4">
                <MessageSquare size={18} className="text-amber-600" />
                <p className="mt-2 font-display text-2xl font-extrabold text-charcoal">
                  {stats.totalEnquiries}
                </p>
                <p className="text-xs text-muted">Enquiries</p>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-white p-4">
                <CheckCircle2 size={18} className="text-emerald-600" />
                <p className="mt-2 font-display text-2xl font-extrabold text-charcoal">
                  {stats.confirmationRate}
                </p>
                <p className="text-xs text-muted">YES rate</p>
              </div>
            </div>

            {/* Search & Filter */}
            <div className="space-y-2.5">
              <div className="flex h-12 items-center gap-2 rounded-xl border border-gray-200 bg-ivory px-3 focus-within:border-brand-600 focus-within:bg-white">
                <Search size={18} className="shrink-0 text-muted" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search shops..."
                  className="w-full bg-transparent text-base text-charcoal outline-none placeholder:text-muted"
                />
              </div>
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'review', label: 'Pending' },
                  { id: 'active', label: 'Active' },
                  { id: 'suspended', label: 'Paused' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStatusFilter(t.id)}
                    className={cn(
                      'h-10 shrink-0 rounded-full px-4 text-xs font-semibold',
                      statusFilter === t.id
                        ? 'bg-brand-600 text-white'
                        : 'border border-gray-200 bg-ivory text-charcoal'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Shop Cards */}
            <div className="space-y-3">
              {filteredSellers.length === 0 ? (
                <div className="rounded-2xl bg-ivory p-6 text-center text-sm text-muted">
                  No shops match this filter.
                </div>
              ) : (
                filteredSellers.map((s) => (
                  <div key={s.id} className="rounded-2xl border border-gray-200 bg-white p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-charcoal">
                          {s.shopName}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {s.owner} · {s.city} · {s.type}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          s.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : s.status === 'review'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-gray-100 text-muted'
                        )}
                      >
                        {s.status === 'active'
                          ? 'Active'
                          : s.status === 'review'
                            ? 'Pending'
                            : 'Paused'}
                      </span>
                    </div>

                    <div className="mt-3 flex gap-2">
                      {s.status === 'active' ? (
                        <button
                          type="button"
                          disabled={updatingId === s.id}
                          onClick={() => handleStatusChange(s, 'suspended')}
                          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 disabled:opacity-50"
                        >
                          <PauseCircle size={16} />
                          Pause shop
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={updatingId === s.id}
                          onClick={() => handleStatusChange(s, 'active')}
                          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 text-xs font-semibold text-limeaccent-300 disabled:opacity-50"
                        >
                          {s.status === 'review' ? (
                            <ShieldCheck size={16} />
                          ) : (
                            <PlayCircle size={16} />
                          )}
                          {s.status === 'review' ? 'Approve shop' : 'Reactivate'}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Activity */}
            {activity.length > 0 && (
              <section>
                <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
                  Recent activity
                </h2>
                <div className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                  {activity.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-2 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-charcoal">{item.title}</p>
                        <p className="truncate text-muted">{item.detail}</p>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted">
                        {formatRelativeTime(item.minutesAgo)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
