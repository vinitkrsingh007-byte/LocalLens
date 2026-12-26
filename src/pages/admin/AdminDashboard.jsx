import { useState, useMemo } from 'react';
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
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { SAMPLE_ADMIN_STATS, SAMPLE_ADMIN_ACTIVITY } from '../../data/mockData';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../utils/formatters';

export default function AdminDashboard() {
  const { adminSellers, updateAdminSellerStatus } = useLocalLens();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredSellers = useMemo(() => {
    return adminSellers.filter((seller) => {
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
  }, [adminSellers, statusFilter, searchTerm]);

  const handleStatusChange = (seller, nextStatus) => {
    updateAdminSellerStatus(seller.id, nextStatus);
    const messages = {
      active: `${seller.shopName} marked Active in UI preview.`,
      suspended: `${seller.shopName} paused in UI preview.`,
    };
    showToast({
      title: 'Seller status updated',
      description: messages[nextStatus] || `Updated to ${nextStatus}.`,
      tone: nextStatus === 'active' ? 'success' : 'info',
    });
  };

  return (
    <DashboardLayout
      role="admin"
      title="Admin Dashboard"
      subtitle="Platform overview, recent activity, and seller management"
    >
      {/* Platform Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Customers"
          value={SAMPLE_ADMIN_STATS.totalCustomers.toLocaleString()}
          trend="+8.4%"
          trendTone="positive"
          sublabel="sample 30d"
          icon={Users}
          accent="brand"
        />
        <StatCard
          label="Total Sellers"
          value={SAMPLE_ADMIN_STATS.totalSellers}
          trend={`${adminSellers.filter((s) => s.status === 'review').length} pending`}
          trendTone="neutral"
          sublabel="retail & wholesale"
          icon={Store}
          accent="slate"
        />
        <StatCard
          label="Total Enquiries"
          value={SAMPLE_ADMIN_STATS.totalEnquiries.toLocaleString()}
          trend="+14.2%"
          trendTone="positive"
          sublabel="sample total"
          icon={MessageSquare}
          accent="amber"
        />
        <StatCard
          label="Confirmation Rate"
          value={SAMPLE_ADMIN_STATS.confirmationRate}
          sublabel="YES / NO responses"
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
                Review onboarding requests and manage verified local storefronts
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
                title="No sellers match this filter"
                description="Adjust the status tab or search term."
                actionLabel="Reset Filters"
                onAction={() => {
                  setStatusFilter('all');
                  setSearchTerm('');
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
                        <p className="text-xs text-slate-400">{seller.responseRate} reply</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={seller.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {seller.status === 'review' ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(seller, 'active')}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Approve
                          </button>
                        ) : seller.status === 'active' ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(seller, 'suspended')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                          >
                            <PauseCircle className="h-3.5 w-3.5" />
                            Pause
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(seller, 'active')}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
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
          <p className="mt-0.5 text-xs text-slate-500">Latest platform events (sample feed)</p>

          <ol className="mt-5 space-y-4">
            {SAMPLE_ADMIN_ACTIVITY.map((item) => (
              <li key={item.id} className="relative pl-6">
                <span
                  className={cn(
                    'absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white',
                    item.type === 'enquiry'
                      ? 'bg-emerald-500'
                      : item.type === 'seller'
                        ? 'bg-brand-500'
                        : item.type === 'customer'
                          ? 'bg-slate-900'
                          : 'bg-amber-500'
                  )}
                />
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                  <span className="shrink-0 text-[11px] text-slate-400">{item.time}</span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{item.detail}</p>
              </li>
            ))}
          </ol>

          <div className="mt-6 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs text-slate-600">
            <strong className="font-semibold text-slate-800">Phase 2 readiness:</strong> Replace{' '}
            <code className="rounded bg-white px-1 py-0.5 text-[11px] text-brand-700">
              src/data/mockData.js
            </code>{' '}
            with Supabase queries for live metrics and moderation.
          </div>
        </aside>
      </div>
    </DashboardLayout>
  );
}
