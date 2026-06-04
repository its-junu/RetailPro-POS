import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { 
  Plus, 
  Search, 
  Filter, 
  Edit2, 
  Trash2, 
  AlertCircle,
  X,
  Loader2,
  Package
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function Inventory() {
  const { token } = useAuth();
  const [products, setProducts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [productToDelete, setProductToDelete] = useState<any>(null);

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/inventory', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setProducts(await res.json());
      } else {
        const errData = await res.json().catch(() => ({}));
        console.error('Failed to fetch inventory:', errData);
      }
    } catch (err) {
      console.error('Inventory communication error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!productToDelete) return;
    const res = await fetch(`/api/inventory/${productToDelete.id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      setProductToDelete(null);
      fetchProducts();
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [token]);

  useEffect(() => {
    if (editingProduct) {
      setImagePreview(editingProduct.image || null);
    } else {
      setImagePreview(null);
    }
  }, [editingProduct]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || 
                         p.sku?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ['All', ...new Set(products.map(p => p.category || 'General'))];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());
    
    const body = {
      ...data,
      price: parseFloat(data.price as string),
      cost: parseFloat(data.cost as string),
      stock: parseInt(data.stock as string),
      alertThreshold: parseInt(data.alertThreshold as string),
      image: imagePreview
    };

    const method = editingProduct ? 'PUT' : 'POST';
    const url = editingProduct ? `/api/inventory/${editingProduct.id}` : '/api/inventory';

    const res = await fetch(url, {
      method,
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body),
    });

    if (res.ok) {
      setIsModalOpen(false);
      setEditingProduct(null);
      fetchProducts();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text-main uppercase tracking-wider">Inventory Protocol</h1>
          <p className="text-text-dim text-xs">Real-time stock reconciliation and procurement.</p>
        </div>
        <button 
          onClick={() => { setEditingProduct(null); setIsModalOpen(true); }}
          className="flex items-center justify-center gap-2 px-6 py-2 bg-brand text-white rounded-lg font-semibold text-xs tracking-widest uppercase hover:opacity-90 transition-all active:scale-95 shadow-lg shadow-indigo-500/20"
        >
          <Plus size={14} /> New Entry
        </button>
      </div>

      <div className="bg-bg-card rounded-xl border border-border shadow-2xl overflow-hidden flex flex-col">
        {/* Filters */}
        <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim" size={14} />
            <input 
              type="text" 
              placeholder="Search resource ID or identifier..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-bg-main border border-border rounded-md text-xs text-text-main focus:outline-none focus:border-brand transition-all"
            />
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
             <select 
               value={selectedCategory}
               onChange={(e) => setSelectedCategory(e.target.value)}
               className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-2 bg-bg-active text-text-muted rounded-md text-[10px] font-bold uppercase tracking-wider hover:text-white transition-colors border border-border focus:outline-none"
             >
               {categories.map(cat => (
                 <option key={cat} value={cat}>{cat}</option>
               ))}
             </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-bg-active/30">
              <tr>
                <th className="px-6 py-3 text-[10px] font-bold text-text-dim uppercase tracking-widest">Resource</th>
                <th className="px-6 py-3 text-[10px] font-bold text-text-dim uppercase tracking-widest">Classification</th>
                <th className="px-6 py-3 text-[10px] font-bold text-text-dim uppercase tracking-widest text-right">Value (USD)</th>
                <th className="px-6 py-3 text-[10px] font-bold text-text-dim uppercase tracking-widest text-center">Velocity</th>
                <th className="px-6 py-3 text-[10px] font-bold text-text-dim uppercase tracking-widest text-center">Status</th>
                <th className="px-6 py-3 text-[10px] font-bold text-text-dim uppercase tracking-widest text-right">Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <AnimatePresence>
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-20 text-center text-text-dim uppercase text-[10px] font-bold tracking-widest">
                      <Loader2 className="animate-spin mx-auto mb-2 text-brand" />
                      Syncing database...
                    </td>
                  </tr>
                ) : filteredProducts.map((p) => {
                  const isLowStock = p.stock <= p.alertThreshold;
                  return (
                    <motion.tr 
                      key={p.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="group hover:bg-bg-active/30 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded bg-bg-active flex items-center justify-center text-text-dim group-hover:text-brand transition-all overflow-hidden border border-border shadow-inner">
                             {p.image ? (
                               <img src={p.image} alt={p.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                             ) : (
                               <Package size={16} />
                             )}
                          </div>
                          <div>
                            <p className="text-[13px] font-bold text-text-main">{p.name}</p>
                            <p className="text-[10px] text-brand font-mono tracking-tighter uppercase">{p.sku || 'N/A'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[11px] font-semibold text-text-muted">
                        <span className="px-2 py-0.5 border border-border rounded uppercase">{p.category || 'Default'}</span>
                      </td>
                      <td className="px-6 py-4 text-right font-mono text-[13px] text-text-main">
                        $ {p.price.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={cn(
                          "font-mono text-[13px]",
                          isLowStock ? "text-orange-500 font-bold" : "text-text-main"
                        )}>
                          {p.stock.toString().padStart(3, '0')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {isLowStock ? (
                          <span className="px-2 py-0.5 rounded bg-red-950/30 text-red-500 text-[9px] font-bold uppercase tracking-widest border border-red-500/20">Critical Alert</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-green-950/30 text-green-500 text-[9px] font-bold uppercase tracking-widest border border-green-500/20">Optimal</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button 
                            onClick={() => { setEditingProduct(p); setIsModalOpen(true); }}
                            className="p-1.5 text-text-dim hover:text-white transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button 
                            onClick={() => setProductToDelete(p)}
                            className="p-1.5 text-text-dim hover:text-red-500 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {productToDelete && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-bg-card border border-border rounded-xl p-8 max-w-sm w-full text-center shadow-2xl"
            >
              <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-500/20">
                <Trash2 size={24} />
              </div>
              <h3 className="text-lg font-bold text-text-main uppercase tracking-wider mb-2">Confirm Destruction</h3>
              <p className="text-text-dim text-xs mb-8 leading-relaxed">Are you absolutely certain you want to purge <span className="text-text-main font-bold">{productToDelete.name}</span> from the central database? This action is irreversible.</p>
              
              <div className="flex gap-3">
                <button 
                  onClick={() => setProductToDelete(null)}
                  className="flex-1 py-3 bg-bg-active text-text-dim rounded-lg font-bold uppercase text-[10px] tracking-widest hover:text-text-main transition-all border border-border outline-none"
                >
                  Abort
                </button>
                <button 
                  onClick={handleDelete}
                  className="flex-1 py-3 bg-red-600 text-white rounded-lg font-bold uppercase text-[10px] tracking-widest hover:bg-red-700 transition-all shadow-lg shadow-red-600/20"
                >
                  Purge Data
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-bg-card rounded-xl w-full max-w-xl border border-border shadow-2xl relative"
          >
            <div className="p-6 border-b border-border flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-widest text-text-main">{editingProduct ? 'Configuration' : 'New Entry'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-text-dim hover:text-white transition-colors"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
              {/* Image Upload Area */}
              <div className="flex justify-center">
                <div className="relative group">
                  <div className="w-32 h-32 rounded-xl bg-bg-main border-2 border-dashed border-border flex flex-col items-center justify-center overflow-hidden transition-all group-hover:border-brand cursor-pointer">
                    {imagePreview ? (
                      <img src={imagePreview} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <>
                        <Plus className="text-text-dim mb-1" size={24} />
                        <span className="text-[10px] font-bold text-text-dim uppercase tracking-tighter">Add Photo</span>
                      </>
                    )}
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleImageChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </div>
                  {imagePreview && (
                    <button 
                      type="button" 
                      onClick={() => setImagePreview(null)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg hover:bg-red-600 transition-colors"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="col-span-2">
                   <label className="text-[10px] font-bold uppercase text-text-dim tracking-widest mb-2 block">Descriptor</label>
                   <input name="name" defaultValue={editingProduct?.name} required className="w-full px-4 py-2.5 bg-bg-main border border-border rounded-md text-sm text-text-main focus:outline-none focus:border-brand" />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-text-dim tracking-widest mb-2 block">SKU / ID</label>
                  <input name="sku" defaultValue={editingProduct?.sku} className="w-full px-4 py-2.5 bg-bg-main border border-border rounded-md text-sm text-text-main focus:outline-none focus:border-brand" />
                </div>
                <div>
                   <label className="text-[10px] font-bold uppercase text-text-dim tracking-widest mb-2 block">Category</label>
                   <input name="category" defaultValue={editingProduct?.category} className="w-full px-4 py-2.5 bg-bg-main border border-border rounded-md text-sm text-text-main focus:outline-none focus:border-brand" />
                </div>
                <div>
                   <label className="text-[10px] font-bold uppercase text-text-dim tracking-widest mb-2 block">Retail Price ($)</label>
                   <input name="price" type="number" step="0.01" defaultValue={editingProduct?.price || 0} required className="w-full px-4 py-2.5 bg-bg-main border border-border rounded-md text-sm text-text-main focus:outline-none focus:border-brand" />
                </div>
                <div>
                   <label className="text-[10px] font-bold uppercase text-text-dim tracking-widest mb-2 block">Item Cost ($)</label>
                   <input name="cost" type="number" step="0.01" defaultValue={editingProduct?.cost || 0} className="w-full px-4 py-2.5 bg-bg-main border border-border rounded-md text-sm text-text-main focus:outline-none focus:border-brand" />
                </div>
                <div>
                   <label className="text-[10px] font-bold uppercase text-text-dim tracking-widest mb-2 block">Operational Quantity</label>
                   <input name="stock" type="number" defaultValue={editingProduct?.stock || 0} className="w-full px-4 py-2.5 bg-bg-main border border-border rounded-md text-sm text-text-main focus:outline-none focus:border-brand" />
                </div>
                <div>
                   <label className="text-[10px] font-bold uppercase text-text-dim tracking-widest mb-2 block">Alert Threshold</label>
                   <input name="alertThreshold" type="number" defaultValue={editingProduct?.alertThreshold || 10} className="w-full px-4 py-2.5 bg-bg-main border border-border rounded-md text-sm text-text-main focus:outline-none focus:border-brand" />
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="submit" className="flex-1 py-3 bg-brand text-white rounded-lg font-bold uppercase text-xs tracking-widest hover:opacity-90 transition-all shadow-lg shadow-indigo-500/20">Submit Data</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
