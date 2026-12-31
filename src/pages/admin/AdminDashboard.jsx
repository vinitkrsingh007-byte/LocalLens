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
      subtitle="Platform moderation & live metrics"
      headerRight={
        <button
          type="button"
          onClick={fetchData}
          className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.06] text-slate-300"
          aria-label="Refresh admin data"
        >
          <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
        </button>
      }
    >
      {loadError && (
        <div className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading metrics...</div>
      ) : (
        <div className="space-y-5">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-white/[0.08] bg-[#15151E] p-4">
              <Users className="h-4 w-4 text-violet-400" />
              <p className="mt-2 font-display text-2xl font-extrabold text-white">
                {stats.totalCustomers}
              </p>
              <p className="text-[11px] text-slate-400">Customers</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#15151E] p-4">
              <Store className="h-4 w-4 text-violet-300" />
              <p className="mt-2 font-display text-2xl font-extrabold text-white">
                {stats.totalSellers}
              </p>
              <p className="text-[11px] text-slate-400">Shops</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#15151E] p-4">
              <MessageSquare className="h-4 w-4 text-amber-400" />
              <p className="mt-2 font-display text-2xl font-extrabold text-white">
                {stats.totalEnquiries}
              </p>
              <p className="text-[11px] text-slate-400">Enquiries</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#15151E] p-4">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <p className="mt-2 font-display text-2xl font-extrabold text-white">
                {stats.confirmationRate}
              </p>
              <p className="text-[11px] text-slate-400">YES Rate</p>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#15151E] px-3 py-2">
              <Search className="h-4 w-4 shrink-0 text-violet-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search shops..."
                className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[
                { id: 'all', label: 'All' },
                { id: 'review', label: 'Awaiting' },
                { id: 'active', label: 'Confirmed' },
                { id: 'suspended', label: 'Paused' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStatusFilter(t.id)}
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1 text-[11px] font-bold',
                    statusFilter === t.id
                      ? 'bg-violet-500 text-white'
                      : 'border border-white/10 bg-[#15151E] text-slate-400'
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Seller Shop Cards */}
          <div className="space-y-2.5">
            {filteredSellers.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#15151E] p-6 text-center text-xs text-slate-400">
                No shops match this filter.
              </div>
            ) : (
              filteredSellers.map((s) => (
                <div
                  key={s.id}
                  className="rounded-2xl border border-white/[0.08] bg-[#15151E] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-white">
                        {s.shopName}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {s.owner} · {s.city} · {s.type}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold',
                        s.status === 'active'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : s.status === 'review'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-white/10 text-slate-400'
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
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2 text-xs font-bold text-rose-300 disabled:opacity-50"
                      >
                        <PauseCircle className="h-3.5 w-3.5" />
                        Pause Shop
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={updatingId === s.id}
                        onClick={() => handleStatusChange(s, 'active')}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2 text-xs font-extrabold text-slate-950 disabled:opacity-50"
                      >
                        {s.status === 'review' ? (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        ) : (
                          <PlayCircle className="h-3.5 w-3.5" />
                        )}
                        {s.status === 'review' ? 'Approve Shop' : 'Reactivate'}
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
              <h2 className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-500">
                Recent Activity
              </h2>
              <div className="space-y-2">
                {activity.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2 rounded-2xl border border-white/[0.06] bg-[#15151E] px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-white">{item.title}</p>
                      <p className="truncate text-[11px] text-slate-400">{item.detail}</p>
                    </div>
                    <span className="shrink-0 text-[10px] text-slate-500">
                      {formatRelativeTime(item.minutesAgo)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </AppShell>
  );
}
