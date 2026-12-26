import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Users,
  Store,
  MessageSquare,
  CheckCircle2,
  Search,
  Activity,
  ShieldCheck,
  PauseCircle,
  PlayCircle,
  RefreshCw,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import LoadingState from '../../components/LoadingState';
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
      setLoadError(err?.message || 'Unable to load admin data from Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredSellers = useMemo(() => {
    return sellers.filter((seller) => {
      if (statusFilter !== 'all' && seller.status !== statusFilter) return false;
      if (
        searchTerm.trim() &&
        !`${seller.shopName} ${seller.owner} ${seller.city} ${seller.type}`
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
        title: 'Seller status updated',
        description:
          nextStatus === 'active'
            ? `${seller.shopName} is now Active and visible to customers.`
            : `${seller.shopName} has been paused.`,
        tone: nextStatus === 'active' ? 'success' : 'info',
      });
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err?.message || 'Could not update shop status.',
        tone: 'error',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Admin Dashboard"
      subtitle="Live platform overview, recent activity, and seller management"
      actions={
        <div className="ml-auto">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="btn-secondary py-2 text-xs"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Refresh
          </button>
        </div>
      }
    >
      {loadError && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </div>
      )}

      {loading ? (
        <LoadingState
          title="Loading platform overview..."
          description="Fetching live counts and seller records from Supabase."
        />
      ) : (
        <>
          {/* Platform Metrics */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Customers"
              value={stats.totalCustomers.toLocaleString()}
              sublabel="registered accounts"
              icon={Users}
              accent="brand"
            />
            <StatCard
              label="Total Shops"
              value={stats.totalSellers}
              trend={`${sellers.filter((s) => s.status === 'review').length} pending`}
              trendTone="neutral"
              sublabel="retail & wholesale"
              icon={Store}
              accent="slate"
            />
            <StatCard
              label="Total Enquiries"
              value={stats.totalEnquiries.toLocaleString()}
              sublabel="all-time requests"
              icon={MessageSquare}
              accent="amber"
            />
            <StatCard
              label="Confirmation Rate"
              value={stats.confirmationRate}
              sublabel="YES of total replies"
              icon={CheckCircle2}
              accent="emerald"
            />
          </section>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Seller Management */}
            <section className="card overflow-hidden lg:col-span-8">
              <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Seller Management</h2>
                  <p className="text-xs text-slate-500">
                    Approve onboarding requests and manage verified local storefronts
                  </p>
                </div>
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search shops..."
                    className="input-field py-2 pl-9 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-3">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'active', label: 'Active' },
                  { id: 'review', label: 'Pending Review' },
                  { id: 'suspended', label: 'Paused' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                      statusFilter === tab.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredSellers.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={Store}
                    title={
                      sellers.length === 0
                        ? 'No seller shops registered yet'
                        : 'No sellers match this filter'
                    }
                    description={
                      sellers.length === 0
                        ? 'Shops appear here automatically when sellers sign up.'
                        : 'Adjust the status tab or search term.'
                    }
                    actionLabel={sellers.length === 0 ? 'Refresh' : 'Reset Filters'}
                    onAction={() => {
                      if (sellers.length === 0) {
                        fetchData();
                      } else {
                        setStatusFilter('all');
                        setSearchTerm('');
                      }
                    }}
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        <th className="px-5 py-3">Shop &amp; Owner</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Enquiries</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSellers.map((seller) => (
                        <tr key={seller.id} className="transition-colors hover:bg-slate-50/70">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-slate-900">{seller.shopName}</p>
                            <p className="text-xs text-slate-500">
                              {seller.owner} · {seller.city}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={seller.type} showDot={false} />
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-slate-800">{seller.enquiries}</p>
                            <p className="text-xs text-slate-400">{seller.responseRate}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={seller.status} />
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {seller.status === 'review' ? (
                              <button
                                type="button"
                                disabled={updatingId === seller.id}
                                onClick={() => handleStatusChange(seller, 'active')}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Approve
                              </button>
                            ) : seller.status === 'active' ? (
                              <button
                                type="button"
                                disabled={updatingId === seller.id}
                                onClick={() => handleStatusChange(seller, 'suspended')}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                              >
                                <PauseCircle className="h-3.5 w-3.5" />
                                Pause
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={updatingId === seller.id}
                                onClick={() => handleStatusChange(seller, 'active')}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
                              >
                                <PlayCircle className="h-3.5 w-3.5" />
                                Reactivate
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Recent Activity Feed */}
            <aside className="card p-5 lg:col-span-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">Recent Activity</h2>
                <Activity className="h-4 w-4 text-brand-500" />
              </div>
              <p className="mt-0.5 text-xs text-slate-500">Latest live platform events</p>

              {activity.length === 0 ? (
                <p className="mt-5 text-xs text-slate-400">
                  No recent activity yet. Shop signups and enquiries will appear here.
                </p>
              ) : (
                <ol className="mt-5 space-y-4">
                  {activity.map((item) => (
                    <li key={item.id} className="relative pl-6">
                      <span
                        className={cn(
                          'absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white',
                          item.type === 'enquiry'
                            ? 'bg-emerald-500'
                            : item.type === 'seller'
                              ? 'bg-brand-500'
                              : 'bg-amber-500'
                        )}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {formatRelativeTime(item.minutesAgo)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{item.detail}</p>
                    </li>
                  ))}
                </ol>
              )}
            </aside>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
