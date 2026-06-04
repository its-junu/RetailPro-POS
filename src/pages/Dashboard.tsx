import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { 
  TrendingUp, 
  Package, 
  AlertTriangle, 
  DollarSign,
  Users,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  ResponsiveContainer 
} from 'recharts';
import { motion } from 'motion/react';

export default function Dashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    fetch('/api/dashboard/stats', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => {
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return res.json();
    })
    .then(setStats)
    .catch(err => console.error('Stats fetch failed:', err));
  }, [token]);

  if (!stats) return <div className="animate-pulse space-y-6">
    <div className="grid grid-cols-4 gap-4">
      {[1,2,3,4].map(i => <div key={i} className="h-32 bg-bg-card border border-border rounded-xl"></div>)}
    </div>
    <div className="h-96 bg-bg-card border border-border rounded-xl"></div>
  </div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text-main">Market Intelligence</h1>
          <p className="text-text-dim text-xs">Real-time performance metrics and system logs.</p>
        </div>
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-brand text-white rounded-lg text-xs font-semibold hover:opacity-90 active:scale-95 transition-all">Launch POS</button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Daily Revenue" value={`$${stats.sales.toLocaleString()}`} icon={DollarSign} delta="+12.4% vs yesterday" positive />
        <KPICard title="Stock Alerts" value={`${stats.lowStock} Items`} icon={AlertTriangle} delta="Action required" positive={false} isAlert={stats.lowStock > 0} />
        <KPICard title="Active Staff" value="04 Staff" icon={Users} delta="On premise" isNeutral />
        <KPICard title="Monthly Profit" value={`$${stats.profit.toLocaleString()}`} icon={TrendingUp} delta="+2.1% this month" positive />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Sales Chart */}
        <div className="lg:col-span-2 bg-bg-card p-6 rounded-xl border border-border">
          <div className="flex items-center justify-between mb-8">
            <h2 className="font-semibold text-sm text-text-main">Daily Revenue Flow</h2>
            <div className="text-[10px] text-text-dim font-bold uppercase tracking-widest">{stats.chartData?.[0]?.date} - {stats.chartData?.slice(-1)[0]?.date}</div>
          </div>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.chartData}>
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" strokeOpacity={0.5} />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 9, fill: '#71717a'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 9, fill: '#71717a'}} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff', fontSize: '10px' }}
                />
                <Area type="monotone" dataKey="income" name="Market Yield" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#colorIncome)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense vs Income Bar Chart */}
        <div className="lg:col-span-2 bg-bg-card p-6 rounded-xl border border-border">
          <div className="flex items-center justify-between mb-8">
            <h2 className="font-semibold text-sm text-text-main">Income vs Burn</h2>
            <div className="text-[10px] text-text-dim font-bold uppercase tracking-widest">Financial Contrast</div>
          </div>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.chartData.slice(-7)}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" strokeOpacity={0.5} />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 9, fill: '#71717a'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 9, fill: '#71717a'}} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: '8px' }}
                  itemStyle={{ fontSize: '10px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '9px', paddingTop: '10px' }} />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Products Pie Chart */}
        <div className="lg:col-span-2 bg-bg-card p-6 rounded-xl border border-border">
          <h2 className="font-semibold text-sm text-text-main mb-8">Inventory Dominance</h2>
          <div className="h-[250px] flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.topProducts}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.topProducts.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][index % 5]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff', fontSize: '10px' }}
                />
                <Legend verticalAlign="middle" align="right" layout="vertical" iconType="circle" wrapperStyle={{ fontSize: '10px', color: '#fff' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sidebar Widget - Activity */}
        <div className="bg-bg-card p-5 rounded-xl border border-border">
          <h2 className="font-bold text-xs text-text-main uppercase tracking-wider mb-4">Neural Reminders</h2>
          <div className="space-y-4">
            <div className="text-[11px] space-y-3">
               {stats.reminders && stats.reminders.length > 0 ? stats.reminders.map((note: any) => (
                 <div key={note.id} className="flex gap-2 text-text-muted border-l-2 border-brand pl-3 py-1">
                   <div>
                     <p className="text-text-main font-medium line-clamp-2">{note.content}</p>
                     <p className="text-[9px] opacity-50 uppercase tracking-tighter mt-1">Due: {new Date(note.reminderDate).toLocaleDateString()}</p>
                   </div>
                 </div>
               )) : (
                 <div className="flex gap-2 text-text-dim/40 italic">
                   <p>No upcoming schedules</p>
                 </div>
               )}
            </div>
            <a href="/notes" className="block w-full mt-6 py-2.5 bg-bg-active text-text-main text-center rounded-lg text-[11px] font-bold uppercase tracking-widest hover:bg-bg-active/80 transition-colors">
              Manage Archive
            </a>
          </div>
        </div>

        {/* Transactions Table Section */}
        <div className="lg:col-span-4 bg-bg-card rounded-xl border border-border overflow-hidden mt-2">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between">
             <h2 className="font-semibold text-sm text-text-main">Recent Transactions</h2>
             <button className="text-[11px] text-brand font-bold uppercase tracking-widest">View All</button>
          </div>
          <table className="w-full text-left">
            <thead className="bg-bg-active/30">
              <tr>
                <th className="px-6 py-3 text-[10px] text-text-dim uppercase font-bold tracking-wider">Invoice ID</th>
                <th className="px-6 py-3 text-[10px] text-text-dim uppercase font-bold tracking-wider">Customer</th>
                <th className="px-6 py-3 text-[10px] text-text-dim uppercase font-bold tracking-wider">Amount</th>
                <th className="px-6 py-3 text-[10px] text-text-dim uppercase font-bold tracking-wider">Method</th>
                <th className="px-6 py-3 text-[10px] text-text-dim uppercase font-bold tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {stats.rawLedger?.filter((t: any) => t.type === 'Income').slice(0, 5).map((t: any) => (
                <tr key={t.id} className="hover:bg-bg-active/50 transition-colors">
                  <td className="px-6 py-4 font-mono text-[13px] text-brand tracking-tighter">#POS-{t.id.toString().padStart(5, '0')}</td>
                  <td className="px-6 py-4 text-[13px] text-text-main">{t.category || 'Direct Sale'}</td>
                  <td className="px-6 py-4 text-[13px] text-text-main font-semibold">${t.amount.toLocaleString()}</td>
                  <td className="px-6 py-4 text-[13px] text-text-muted">{new Date(t.date).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-0.5 rounded bg-green-500/10 text-green-500 text-[10px] font-bold uppercase tracking-wider">Verified</span>
                  </td>
                </tr>
              ))}
              {!stats.rawLedger?.filter((t: any) => t.type === 'Income').length && (
                <tr>
                   <td colSpan={5} className="px-6 py-10 text-center text-text-dim text-sm italic">No records found for current shift</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function KPICard({ title, value, icon: Icon, delta, positive = true, isAlert = false, isNeutral = false }: any) {
  return (
    <motion.div 
      whileHover={{ y: -2 }}
      className={cn(
        "bg-bg-card p-5 rounded-xl border flex flex-col justify-between shadow-lg",
        isAlert ? "border-red-500/20 shadow-red-500/5" : "border-border shadow-black/20"
      )}
    >
      <div className="flex flex-col gap-1">
        <p className="text-[11px] font-bold text-text-dim uppercase tracking-wider mb-2">{title}</p>
        <p className={cn(
          "text-2xl font-bold tracking-tight", 
          isAlert ? "text-yellow-500" : "text-text-main"
        )}>{value}</p>
      </div>
      <div className={cn(
        "mt-4 text-[10px] font-bold",
        isNeutral ? "text-text-dim" : (positive ? "text-emerald-500" : "text-orange-500")
      )}>
        {delta}
      </div>
    </motion.div>
  );
}

// Helper
function cn(...inputs: any) {
  return inputs.filter(Boolean).join(' ');
}
