import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { 
  Search, 
  ShoppingCart, 
  Minus, 
  Plus, 
  Trash2, 
  CreditCard,
  History,
  CheckCircle2,
  Printer,
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface Product {
  id: number;
  name: string;
  sku: string;
  price: number;
  stock: number;
  category: string;
  image?: string;
}

export default function POS() {
  const { token } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [taxPercent, setTaxPercent] = useState(8);
  const [lastOrder, setLastOrder] = useState<any>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/inventory', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => {
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return res.json();
    })
    .then(setProducts)
    .catch(err => console.error('Inventory fetch failed:', err));
  }, [token]);

  const addToCart = (product: Product) => {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      setCart(cart.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  const removeFromCart = (id: number) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const updateQuantity = (id: number, delta: number) => {
    setCart(cart.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const discountAmount = subtotal * (discountPercent / 100);
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = taxableAmount * (taxPercent / 100);
  const total = taxableAmount + taxAmount;

  const handleCheckout = async () => {
    setIsLoading(true);
    try {
      const orderData = { 
        items: cart, 
        total,
        subtotal,
        tax: taxAmount,
        discount: discountAmount
      };
      const res = await fetch('/api/pos/checkout', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(orderData),
      });
      if (res.ok) {
        const result = await res.json();
        setLastOrder({ ...result, items: cart });
        setIsSuccess(true);
        setCart([]);
        setDiscountPercent(0);
      } else {
        const errData = await res.json().catch(() => ({}));
        console.error('Checkout failed:', errData);
      }
    } catch (err) {
      console.error('Network or Parse error during checkout:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.sku?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="h-[calc(100vh-160px)] flex gap-6">
      {/* Products Selection */}
      <div className="flex-1 flex flex-col gap-6">
        <div className="flex items-center justify-between">
           <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim" size={14} />
            <input 
              type="text" 
              placeholder="Scan identifier or search resource..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-bg-card border border-border rounded-lg text-xs text-text-main focus:outline-none focus:border-brand transition-all"
            />
          </div>
          <div className="flex gap-2">
            <button className="p-2.5 bg-bg-card border border-border rounded-lg text-text-dim hover:text-white transition-colors">
              <History size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-2">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredProducts.map((p) => (
              <motion.button
                key={p.id}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => addToCart(p)}
                disabled={p.stock <= 0}
                className={cn(
                  "bg-bg-card p-4 rounded-xl border border-border flex flex-col text-left transition-all relative overflow-hidden group",
                  p.stock <= 0 && "opacity-30 grayscale cursor-not-allowed"
                )}
              >
                <div className="w-full aspect-square bg-[#0c0c0e] border border-border rounded-lg mb-3 flex items-center justify-center text-text-dim group-hover:text-brand transition-all overflow-hidden">
                  {p.image ? (
                    <img src={p.image} alt={p.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <ShoppingCart size={32} strokeWidth={1} />
                  )}
                </div>
                <div className="space-y-0.5 min-h-[60px]">
                  <p className="text-[12px] font-bold text-text-main truncate">{p.name}</p>
                  <p className="text-[9px] text-text-dim uppercase font-bold tracking-widest">{p.category || 'General'}</p>
                  <p className="text-[15px] font-black mt-2 text-brand">$ {p.price.toFixed(2)}</p>
                </div>
                {p.stock > 0 && (
                   <div className="mt-2 flex items-center justify-between">
                    <span className="text-[8px] font-bold px-1.5 py-0.5 rounded uppercase bg-bg-active text-text-muted border border-border">
                      {p.stock} AVAI.
                    </span>
                  </div>
                )}
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Cart Sidebar */}
      <div className="w-[360px] flex flex-col bg-bg-card rounded-2xl border border-border shadow-2xl overflow-hidden relative">
        <div className="p-6 border-b border-border bg-bg-active/30">
          <h2 className="text-sm font-bold uppercase tracking-widest text-text-main flex items-center justify-between">
            Cart Manifest 
            <span className="text-[10px] text-brand px-2 py-0.5 bg-brand/10 border border-brand/20 rounded">UNIT: {cart.length.toString().padStart(2, '0')}</span>
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
          <AnimatePresence>
            {cart.map((item) => (
              <motion.div 
                key={item.id}
                layout
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex items-center gap-3 py-3 border-b border-border group"
              >
                <div className="w-10 h-10 bg-bg-active rounded border border-border flex items-center justify-center text-text-dim shrink-0 group-hover:text-brand transition-all overflow-hidden">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <ShoppingCart size={14} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold truncate text-text-main uppercase tracking-tight">{item.name}</p>
                  <p className="text-[10px] text-text-dim font-mono">$ {item.price.toFixed(2)} @ unit</p>
                </div>
                <div className="flex items-center gap-1.5 bg-bg-active p-1 rounded-md border border-border">
                  <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:text-text-main text-text-dim transition-colors"><Minus size={10} /></button>
                  <span className="text-[10px] font-mono font-bold w-4 text-center text-text-main">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:text-text-main text-text-dim transition-colors"><Plus size={10} /></button>
                </div>
                <button onClick={() => removeFromCart(item.id)} className="text-red-500/50 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                  <Trash2 size={12} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
          {cart.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-text-dim opacity-40 py-20 grayscale">
              <ShoppingCart size={48} strokeWidth={1} />
              <p className="text-[10px] mt-4 font-bold uppercase tracking-widest italic">Inventory bypass active</p>
            </div>
          )}
        </div>

        <div className="p-6 bg-[#111113] border-t border-border space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest mb-1 shadow-sm block">Tax (%)</label>
              <input 
                type="number" 
                value={taxPercent}
                onChange={(e) => setTaxPercent(Number(e.target.value))}
                className="w-full bg-bg-main border border-border rounded p-1.5 text-[10px] text-white focus:border-brand outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest mb-1 shadow-sm block">Disc (%)</label>
              <input 
                type="number" 
                value={discountPercent}
                onChange={(e) => setDiscountPercent(Number(e.target.value))}
                className="w-full bg-bg-main border border-border rounded p-1.5 text-[10px] text-white focus:border-brand outline-none"
              />
            </div>
          </div>

          <div className="space-y-1 mb-2">
            <div className="flex justify-between text-[11px] text-text-dim uppercase font-bold tracking-widest">
              <span>Subtotal</span>
              <span className="font-mono text-text-muted">$ {subtotal.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[11px] text-red-500/80 uppercase font-bold tracking-widest">
                <span>Discount</span>
                <span className="font-mono">- $ {discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-[11px] text-text-dim uppercase font-bold tracking-widest">
              <span>Tax ({taxPercent}%)</span>
              <span className="font-mono text-text-muted">$ {taxAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-4 mt-2 border-t border-border">
              <span className="font-bold text-xs uppercase tracking-widest text-text-main">Net Total</span>
              <span className="font-mono font-black text-xl text-brand">$ {total.toFixed(2)}</span>
            </div>
          </div>

          <button 
            onClick={handleCheckout}
            disabled={cart.length === 0 || isLoading}
            className="w-full bg-brand text-white py-4 rounded-xl font-bold uppercase text-xs tracking-widest flex items-center justify-center gap-3 hover:opacity-90 transition-all active:scale-95 disabled:opacity-20 shadow-xl shadow-indigo-500/10"
          >
             {isLoading ? "Synchronizing..." : <><CreditCard size={18} /> Execute Transaction</>}
          </button>
        </div>

        {/* Success Overlay updated to dark */}
        <AnimatePresence>
          {isSuccess && lastOrder && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-bg-main z-50 flex flex-col items-center justify-center p-8 text-center"
            >
              <div className="w-16 h-16 bg-brand/10 text-brand rounded-full flex items-center justify-center mb-6 border border-brand/20 shadow-2xl shadow-brand/10">
                <CheckCircle2 size={32} />
              </div>
              <h3 className="text-xl font-bold mb-2 text-white">Record Verified</h3>
              <p className="text-text-muted text-[11px] mb-8 leading-relaxed uppercase tracking-wider">Transaction complete. Hardware synchronization finalized. Database updated.</p>
              
              <div className="w-full max-w-sm h-64 overflow-y-auto mb-8 bg-white text-black p-6 rounded shadow-inner text-left">
                <div ref={receiptRef} className="receipt-content">
                  <div className="text-center font-mono text-[10px] space-y-1 mb-4">
                    <p className="font-bold text-sm">RETAILPRO POS</p>
                    <p>TRANSACTION RECEIPT</p>
                    <p>Branch Code: #DXB-04</p>
                  </div>
                  <div className="border-t border-b border-gray-300 py-2 my-2 font-mono text-[9px] space-y-0.5">
                    <p>Order ID: #ORD-{lastOrder.id}</p>
                    <p>Operator: {token ? 'Authenticated User' : 'Guest'}</p>
                    <p>Timestamp: {new Date(lastOrder.createdAt).toLocaleString()}</p>
                  </div>
                  <table className="w-full font-mono text-[9px] mb-4">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-1">Item</th>
                        <th className="text-center">Qty</th>
                        <th className="text-right">Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lastOrder.items.map((item: any) => (
                        <tr key={item.id}>
                          <td className="py-1">{item.name}</td>
                          <td className="text-center">{item.quantity}</td>
                          <td className="text-right">${(item.price * item.quantity).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="border-t border-gray-300 pt-2 font-mono text-[9px] space-y-1">
                    <div className="flex justify-between"><span>Subtotal:</span> <span>${(lastOrder.subtotal || 0).toFixed(2)}</span></div>
                    {lastOrder.discount > 0 && (
                      <div className="flex justify-between"><span>Discount:</span> <span>-${(lastOrder.discount || 0).toFixed(2)}</span></div>
                    )}
                    <div className="flex justify-between"><span>Tax:</span> <span>+${(lastOrder.tax || 0).toFixed(2)}</span></div>
                    <div className="flex justify-between font-bold text-sm border-t border-gray-300 pt-2 mt-1">
                      <span>TOTAL:</span> <span>${(lastOrder.total || 0).toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="text-center mt-8 font-mono text-[8px] opacity-60">
                    <p>*** THANK YOU FOR YOUR BUSINESS ***</p>
                  </div>
                </div>
              </div>

              <div className="w-full space-y-3">
                <button 
                  onClick={() => handlePrint()}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-bg-active text-white rounded-lg text-[10px] font-bold uppercase tracking-widest hover:brightness-125 transition-all"
                >
                  <Printer size={16} /> Hard Copy Receipt
                </button>
                <button 
                  onClick={() => {
                    setIsSuccess(false);
                    setLastOrder(null);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-brand text-white rounded-lg text-[10px] font-bold uppercase tracking-widest hover:opacity-90 transition-all"
                >
                  New Transaction
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
