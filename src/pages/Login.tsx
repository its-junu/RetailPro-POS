import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { motion } from 'motion/react';
import { ShoppingBag, ArrowRight, Loader2, Sun, Moon } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

export default function Login() {
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      login(data.token, data.user);
      navigate('/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-main px-4 relative transition-colors duration-300">
      <div className="absolute top-8 right-8">
        <button 
          onClick={toggleTheme}
          className="p-3 text-text-muted hover:text-text-main bg-bg-card border border-border rounded-full transition-all shadow-xl"
        >
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-bg-card rounded-2xl shadow-2xl p-10 border border-border"
      >
        <div className="flex flex-col items-center mb-10">
          <div className="w-12 h-12 bg-brand text-white rounded-xl flex items-center justify-center mb-4 shadow-xl shadow-brand/20 font-bold italic text-xl">
            A
          </div>
          <h1 className="text-xl font-bold tracking-tight text-text-main uppercase tracking-widest">Access Protocol</h1>
          <p className="text-text-dim text-[10px] mt-1 font-bold uppercase tracking-widest">Authentication Required</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-500/10 text-red-500 p-3 rounded-md text-xs border border-red-500/20 font-semibold text-center">
              {error}
            </div>
          )}
          
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-text-dim mb-2 ml-1">
              Operator Identifier
            </label>
            <input 
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-bg-main border border-border rounded-lg text-sm text-text-main focus:outline-none focus:border-brand transition-all"
              placeholder="operator@system.io"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-text-dim mb-2 ml-1">
              Secure Cipher
            </label>
            <input 
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-bg-main border border-border rounded-lg text-sm text-text-main focus:outline-none focus:border-brand transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          <button 
            type="submit"
            disabled={isLoading}
            className="w-full bg-brand text-white py-4 rounded-xl font-bold uppercase text-xs tracking-widest flex items-center justify-center gap-2 hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-50 shadow-xl shadow-brand/20"
          >
            {isLoading ? <Loader2 className="animate-spin" size={18} /> : (
              <>
                Execute Login <ArrowRight size={14} />
              </>
            )}
          </button>
        </form>

        <div className="mt-10 pt-6 border-t border-border text-center">
          <p className="text-[10px] font-bold text-text-dim uppercase tracking-widest">
            Demo Credentials: <span className="text-brand">admin@retailpro.com / admin123</span>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
