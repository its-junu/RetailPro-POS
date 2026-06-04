import React, { useState, useEffect } from 'react';
import { BookOpen, TrendingUp, TrendingDown, Filter, Plus, Calendar, DollarSign, Tag, Loader2, Download, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { format, isWithinInterval, startOfDay, endOfDay } from 'date-fns';

export default function Ledger() {
  const { token } = useAuth();
  const [entries, setEntries] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Filters
  const [showFilters, setShowFilters] = useState(false);
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterEmployee, setFilterEmployee] = useState('All');

  const fetchEntries = async () => {
    setIsLoading(true);
    const res = await fetch('/api/ledger', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    setEntries(data);
    setIsLoading(false);
  };

  const fetchEmployees = async () => {
    const res = await fetch('/api/employees/list', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      setEmployees(await res.json());
    }
  };

  useEffect(() => {
    fetchEntries();
    fetchEmployees();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());
    
    const body = {
      ...data,
      amount: parseFloat(data.amount as string),
      date: new Date()
    };

    const res = await fetch('/api/ledger', {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body),
    });

    if (res.ok) {
      setIsModalOpen(false);
      fetchEntries();
    }
  };

  const categories = ['All', ...new Set(entries.map(e => e.category))];

  const filteredEntries = entries.filter(entry => {
    const entryDate = new Date(entry.date);
    const matchesDate = (!dateStart || entryDate >= startOfDay(new Date(dateStart))) && 
                      (!dateEnd || entryDate <= endOfDay(new Date(dateEnd)));
    const matchesCategory = filterCategory === 'All' || entry.category === filterCategory;
    const matchesEmployee = filterEmployee === 'All' || entry.userId === parseInt(filterEmployee);
    
    return matchesDate && matchesCategory && matchesEmployee;
  });

  const totalIncome = filteredEntries.filter(e => e.type === 'Income').reduce((sum, e) => sum + e.amount, 0);
  const totalExpense = filteredEntries.filter(e => e.type === 'Expense').reduce((sum, e) => sum + e.amount, 0);

  const exportToCSV = () => {
    const headers = ['Date', 'Type', 'Category', 'Note', 'Amount', 'Employee'];
    const rows = filteredEntries.map(e => [
      format(new Date(e.date), 'yyyy-MM-dd HH:mm'),
      e.type,
      e.category,
      e.note,
      e.amount,
      employees.find(emp => emp.id === e.userId)?.name || 'Unknown'
    ]);

    const csvContent = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger_export_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text-main uppercase tracking-wider">Financial Repository</h1>
          <p className="text-text-dim text-xs">Real-time ledger and transaction reconciliation.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 border rounded-lg font-bold text-xs tracking-widest uppercase transition-all",
              showFilters ? "bg-brand text-white border-brand shadow-lg shadow-brand/20" : "bg-bg-active text-text-dim border-border hover:text-text-main hover:border-text-dim/30"
            )}
          >
            <Filter size={14} /> {showFilters ? 'Hide' : 'Filter'}
          </button>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-6 py-2 bg-brand text-white rounded-lg font-bold text-xs tracking-widest uppercase hover:opacity-90 shadow-lg shadow-indigo-500/10 active:scale-95 transition-all"
          >
            <Plus size={14} /> New Record
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showFilters && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-bg-card p-6 rounded-xl border border-border grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest mb-1.5 block">Range Start</label>
                <input 
                  type="date" 
                  value={dateStart}
                  onChange={(e) => setDateStart(e.target.value)}
                  className="w-full bg-bg-main border border-border rounded-md px-3 py-2 text-xs text-white focus:border-brand outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest mb-1.5 block">Range End</label>
                <input 
                  type="date" 
                  value={dateEnd}
                  onChange={(e) => setDateEnd(e.target.value)}
                  className="w-full bg-bg-main border border-border rounded-md px-3 py-2 text-xs text-white focus:border-brand outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest mb-1.5 block">Classification</label>
                <select 
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full bg-bg-main border border-border rounded-md px-3 py-2 text-xs text-white focus:border-brand outline-none"
                >
                  {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest mb-1.5 block">Associate</label>
                <select 
                  value={filterEmployee}
                  onChange={(e) => setFilterEmployee(e.target.value)}
                  className="w-full bg-bg-main border border-border rounded-md px-3 py-2 text-xs text-white focus:border-brand outline-none"
                >
                  <option value="All">All Personnel</option>
                  {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
                </select>
              </div>
              <div className="md:col-span-4 flex justify-end gap-2 pt-2">
                <button 
                  onClick={() => {
                    setDateStart(''); setDateEnd(''); setFilterCategory('All'); setFilterEmployee('All');
                  }}
                  className="text-[10px] font-bold text-text-dim uppercase tracking-widest hover:text-white flex items-center gap-1"
                >
                  <X size={12} /> Clear Filter State
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-bg-card p-6 rounded-2xl border border-border shadow-lg flex items-center justify-between group overflow-hidden relative">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full -mr-12 -mt-12 transition-transform group-hover:scale-110" />
          <div className="relative z-10">
            <p className="text-[10px] font-bold text-text-dim uppercase tracking-widest mb-1.5 opacity-50">Filtered Yield</p>
            <p className="text-3xl font-black text-emerald-500 tracking-tighter">$ {totalIncome.toLocaleString()}</p>
          </div>
          <div className="relative z-10 w-12 h-12 bg-emerald-500/10 text-emerald-500 rounded-xl flex items-center justify-center border border-emerald-500/20">
            <TrendingUp size={24} />
          </div>
        </div>
        <div className="bg-bg-card p-6 rounded-2xl border border-border shadow-lg flex items-center justify-between group overflow-hidden relative">
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full -mr-12 -mt-12 transition-transform group-hover:scale-110" />
          <div className="relative z-10">
            <p className="text-[10px] font-bold text-text-dim uppercase tracking-widest mb-1.5 opacity-50">Filtered Burn</p>
            <p className="text-3xl font-black text-red-500 tracking-tighter">$ {totalExpense.toLocaleString()}</p>
          </div>
          <div className="relative z-10 w-12 h-12 bg-red-500/10 text-red-500 rounded-xl flex items-center justify-center border border-red-500/20">
            <TrendingDown size={24} />
          </div>
        </div>
      </div>

      <div className="bg-bg-card rounded-xl border border-border overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-bg-active/30">
           <h2 className="text-[11px] font-bold text-text-main uppercase tracking-widest">Transaction Log</h2>
           <div className="flex gap-2">
             <button 
               onClick={exportToCSV}
               className="text-[10px] text-text-dim hover:text-white uppercase font-bold tracking-widest transition-colors flex items-center gap-2"
              >
               <Download size={12} /> Data Export (CSV)
             </button>
           </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border">
                <th className="px-6 py-3 text-[9px] font-bold text-text-dim uppercase tracking-widest">Temporal Point</th>
                <th className="px-6 py-3 text-[9px] font-bold text-text-dim uppercase tracking-widest">Personnel</th>
                <th className="px-6 py-3 text-[9px] font-bold text-text-dim uppercase tracking-widest">Classification</th>
                <th className="px-6 py-3 text-[9px] font-bold text-text-dim uppercase tracking-widest">Descriptor</th>
                <th className="px-6 py-3 text-[9px] font-bold text-text-dim uppercase tracking-widest text-right">Value (USD)</th>
                <th className="px-6 py-3 text-[9px] font-bold text-text-dim uppercase tracking-widest text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
               {isLoading ? (
                <tr>
                   <td colSpan={6} className="px-6 py-20 text-center text-text-dim uppercase text-[10px] font-bold tracking-widest">
                     <Loader2 className="animate-spin mx-auto mb-2 text-brand" />
                     Reading database sectors...
                   </td>
                </tr>
               ) : filteredEntries.map(entry => (
                 <motion.tr 
                   initial={{ opacity: 0 }} 
                   animate={{ opacity: 1 }} 
                   key={entry.id} 
                   className="hover:bg-bg-active/20 transition-colors group"
                 >
                   <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-text-muted">
                        <Calendar size={12} className="text-brand opacity-50" />
                        <span className="text-[11px] font-mono">{format(new Date(entry.date), 'MMM dd, yyyy')}</span>
                      </div>
                   </td>
                   <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-text-dim">
                        <UserIcon size={12} className="opacity-50" />
                        <span className="text-[10px] font-bold uppercase tracking-tight">
                          {employees.find(emp => emp.id === entry.userId)?.name || 'Unknown'}
                        </span>
                      </div>
                   </td>
                   <td className="px-6 py-4">
                      <span className="px-2 py-0.5 bg-bg-active border border-border text-[9px] font-bold text-text-muted rounded-full uppercase tracking-tighter">
                        {entry.category}
                      </span>
                   </td>
                   <td className="px-6 py-4 text-[12px] text-text-main font-semibold group-hover:text-white transition-colors">{entry.note}</td>
                   <td className="px-6 py-4 text-right">
                      <span className={cn(
                        "text-[14px] font-mono font-bold",
                        entry.type === 'Income' ? "text-emerald-500" : "text-red-500"
                       )}>
                        {entry.type === 'Income' ? '+' : '-'} {entry.amount.toLocaleString()}
                      </span>
                   </td>
                   <td className="px-6 py-4 text-center">
                      <div className={cn(
                        "w-2 h-2 rounded-full mx-auto shadow-lg",
                        entry.type === 'Income' ? "bg-emerald-500 shadow-emerald-500/20" : "bg-red-500 shadow-red-500/20"
                      )} />
                   </td>
                 </motion.tr>
               ))}
               {!isLoading && filteredEntries.length === 0 && (
                 <tr>
                    <td colSpan={6} className="px-6 py-20 text-center text-text-dim text-xs italic opacity-40 grayscale uppercase tracking-widest">
                       <BookOpen size={48} strokeWidth={1} className="mx-auto mb-4" />
                       No historical records detected
                    </td>
                 </tr>
               )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-bg-card border border-border rounded-xl w-full max-w-md shadow-2xl overflow-hidden"
          >
             <div className="p-6 border-b border-border flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-widest text-text-main">Manual Record Entry</h2>
                <button onClick={() => setIsModalOpen(false)} className="text-text-dim hover:text-white"><X size={18} /></button>
             </div>
             <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div>
                  <label className="text-[9px] font-bold text-text-dim uppercase tracking-widest mb-2 block opacity-50">Operation Type</label>
                  <select name="type" className="w-full bg-bg-main border border-border rounded-md px-4 py-2.5 text-xs text-text-main focus:border-brand">
                    <option value="Income">Asset Yield (Income)</option>
                    <option value="Expense">Resource Burn (Expense)</option>
                  </select>
                </div>
                <div>
                   <label className="text-[9px] font-bold text-text-dim uppercase tracking-widest mb-2 block opacity-50">Amount (USD)</label>
                   <div className="relative">
                     <DollarSign size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim" />
                     <input name="amount" type="number" step="0.01" required className="w-full bg-bg-main border border-border rounded-md pl-9 pr-4 py-2.5 text-xs text-text-main focus:border-brand focus:outline-none" />
                   </div>
                </div>
                <div>
                   <label className="text-[9px] font-bold text-text-dim uppercase tracking-widest mb-2 block opacity-50">Classification</label>
                   <div className="relative">
                     <Tag size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim" />
                     <input name="category" placeholder="e.g. Procurement, Logistics" className="w-full bg-bg-main border border-border rounded-md pl-9 pr-4 py-2.5 text-xs text-text-main focus:border-brand focus:outline-none" />
                   </div>
                </div>
                <div>
                  <label className="text-[9px] font-bold text-text-dim uppercase tracking-widest mb-2 block opacity-50">Descriptor</label>
                  <textarea name="note" rows={2} className="w-full bg-bg-main border border-border rounded-md px-4 py-2.5 text-xs text-text-main focus:border-brand focus:outline-none" placeholder="Operational details..."></textarea>
                </div>
                <button type="submit" className="w-full py-3 bg-brand text-white rounded-lg font-bold uppercase text-[10px] tracking-widest hover:opacity-90 shadow-xl shadow-brand/20">Commit Entry</button>
             </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
