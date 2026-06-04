import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Plus, Users, Shield, Mail, CheckCircle, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function Employees() {
  const { token, user: currentUser } = useAuth();
  const [employees, setEmployees] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployees = async () => {
    try {
      const res = await fetch('/api/employees', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setEmployees(await res.json());
      } else {
        const errData = await res.json().catch(() => ({}));
        console.error('Failed to fetch personnel:', errData);
      }
    } catch (err) {
      console.error('Human resource retrieval failed:', err);
    }
  };

  useEffect(() => {
    if (token) fetchEmployees();
  }, [token]);

  const handleDelete = async (id: number) => {
    if (id === currentUser?.id) return alert("Cannot terminate own session.");
    if (!window.confirm('Are you sure you want to revoke access for this personnel?')) return;
    
    const res = await fetch(`/api/employees/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (res.ok) {
      fetchEmployees();
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    
    const formData = new FormData(e.currentTarget);
    const selectedModules = Array.from(formData.getAll('modules'));
    
    const data = {
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password'),
      role: formData.get('role'),
      moduleAccess: selectedModules
    };

    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      if (res.ok) {
        setIsModalOpen(false);
        fetchEmployees();
      } else {
        const errData = await res.json().catch(() => ({ error: 'Provisioning failed' }));
        setError(errData.error || 'Provisioning failed');
      }
    } catch (err) {
      setError('Communication break with central server');
      console.error('Provisioning network error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (currentUser?.role !== 'Admin') return (
    <div className="flex flex-col items-center justify-center p-20 text-center">
      <Shield size={64} className="text-text-muted mb-4 opacity-50" />
      <h2 className="text-xl font-bold text-text-main uppercase tracking-widest">Protocol Restriction</h2>
      <p className="text-text-dim text-xs mt-2 uppercase tracking-widest">Security clearance level insufficient for personnel administration.</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text-main uppercase tracking-wider">Operational Staff</h1>
          <p className="text-text-dim text-xs">Human resource oversight and credential management.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-6 py-2 bg-brand text-white rounded-lg font-bold text-xs tracking-widest uppercase hover:opacity-90 shadow-lg shadow-indigo-500/10 active:scale-95 transition-all"
        >
          <Plus size={14} /> Provision
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {employees.map(emp => (
          <motion.div 
            key={emp.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-bg-card p-6 rounded-xl border border-border shadow-black/20 shadow-lg flex flex-col group"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-bg-active rounded-full flex items-center justify-center font-black text-lg text-brand border border-border group-hover:border-brand/40 transition-colors">
                {emp.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-text-main truncate text-sm">{emp.name}</h3>
                <div className="flex items-center gap-1 text-text-dim text-[10px] uppercase font-bold tracking-widest">
                  <Shield size={10} className={cn(emp.role === 'Admin' ? "text-red-500" : "text-brand")} /> {emp.role}
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-border mt-auto">
              <div>
                 <p className="text-[9px] font-bold text-text-dim uppercase tracking-widest mb-1.5 opacity-50">Communication Identifier</p>
                 <div className="flex items-center gap-2 text-[12px] text-text-muted font-mono leading-none">
                  <Mail size={12} className="opacity-30" /> {emp.email}
                 </div>
              </div>
              <div>
                <p className="text-[9px] font-bold text-text-dim uppercase tracking-widest mb-2 opacity-50">Authorized Subsystems</p>
                <div className="flex flex-wrap gap-1">
                  {(() => {
                    try {
                      return JSON.parse(emp.moduleAccess).map((m: string) => (
                        <span key={m} className="px-2 py-0.5 bg-bg-active text-[9px] font-bold text-text-muted rounded-sm border border-border uppercase tracking-tighter">
                          {m}
                        </span>
                      ));
                    } catch(e) {
                      return <span className="text-[9px] opacity-30 italic">No access data</span>;
                    }
                  })()}
                </div>
              </div>
            </div>
            
            <div className="mt-8 flex gap-2">
              <button className="flex-1 py-2 text-[10px] font-bold uppercase tracking-widest bg-bg-active text-text-main border border-border rounded-lg hover:text-text-main hover:bg-bg-active/80 transition-colors">Credential Audit</button>
              <button 
                onClick={() => handleDelete(emp.id)}
                className="p-2 text-red-500/40 hover:text-red-500 transition-colors"
                title="Revoke Permission"
              >
                <XCircle size={16} />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Provisioning Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-bg-card border border-border rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-border flex items-center justify-between bg-bg-active/30">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-widest text-text-main mb-1">Human Asset Provisioning</h2>
                  <p className="text-[9px] text-text-dim uppercase tracking-tighter">Initialize new personnel credentials</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="text-text-dim hover:text-white transition-colors"><XCircle size={20} /></button>
              </div>

              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest block opacity-50">Legal Moniker</label>
                    <input name="name" required placeholder="Asset name" className="w-full bg-bg-main border border-border rounded-lg px-4 py-3 text-xs text-text-main focus:border-brand outline-none" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest block opacity-50">Protocol Identifier (Email)</label>
                    <input name="email" type="email" required placeholder="asset@retailpro.com" className="w-full bg-bg-main border border-border rounded-lg px-4 py-3 text-xs text-text-main focus:border-brand outline-none" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest block opacity-50">Access Key (Password)</label>
                    <input name="password" type="password" required placeholder="••••••••" className="w-full bg-bg-main border border-border rounded-lg px-4 py-3 text-xs text-text-main focus:border-brand outline-none" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest block opacity-50">Assigned Role</label>
                    <select name="role" required className="w-full bg-bg-main border border-border rounded-lg px-4 py-3 text-xs text-text-main focus:border-brand outline-none">
                      <option value="Salesperson">Salesperson</option>
                      <option value="Accountant">Accountant</option>
                      <option value="Admin">Administrator</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest block opacity-50">Subsystem Authorizations</label>
                  <div className="grid grid-cols-3 gap-3">
                    {['dashboard', 'pos', 'inventory', 'ledger', 'employees', 'notes'].map(mod => (
                      <label key={mod} className="flex items-center gap-3 p-3 bg-bg-main border border-border rounded-lg cursor-pointer hover:border-brand/40 transition-colors">
                        <input type="checkbox" name="modules" value={mod} defaultChecked={['dashboard', 'pos'].includes(mod)} className="w-4 h-4 rounded border-border accent-brand" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-text-dim">{mod}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {error && <p className="text-red-500 text-[10px] font-bold uppercase text-center bg-red-500/10 py-2 rounded-lg">{error}</p>}

                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="w-full py-4 bg-brand text-white rounded-xl font-bold uppercase text-[11px] tracking-widest hover:opacity-90 shadow-xl shadow-brand/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <CheckCircle className="animate-pulse" /> : <Shield size={14} />} Provision Credentials
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

