import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { StickyNote, Plus, Trash2, Clock, Loader2, Save, Bell, Calendar as CalendarIcon, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { format, isAfter, isBefore, addDays } from 'date-fns';

export default function Notes() {
  const { token } = useAuth();
  const [notes, setNotes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newNote, setNewNote] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notifications, setNotifications] = useState<string[]>([]);

  const fetchNotes = async () => {
    setIsLoading(true);
    const res = await fetch('/api/notes', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    setNotes(data);
    setIsLoading(false);
    
    // Check for alerts
    const alerts: string[] = [];
    const now = new Date();
    data.forEach((note: any) => {
      if (note.reminderDate && !note.isCompleted) {
        const rDate = new Date(note.reminderDate);
        if (isBefore(rDate, now)) {
          alerts.push(`Overdue: ${note.content.substring(0, 30)}...`);
        } else if (isBefore(rDate, addDays(now, 1))) {
          alerts.push(`Due soon: ${note.content.substring(0, 30)}...`);
        }
      }
    });
    setNotifications(alerts);
  };

  useEffect(() => {
    fetchNotes();
  }, [token]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    setIsSubmitting(true);
    
    const body: any = { content: newNote };
    if (reminderDate) {
      body.reminderDate = new Date(reminderDate);
    }

    await fetch('/api/notes', {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body),
    });
    setNewNote('');
    setReminderDate('');
    setIsSubmitting(false);
    fetchNotes();
  };

  const deleteNote = async (id: number) => {
    await fetch(`/api/notes/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    fetchNotes();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text-main uppercase tracking-wider mb-1">Neural Archive</h1>
          <p className="text-text-dim text-xs">Persistent operational notes and memory buffers.</p>
        </div>
        <div className="relative">
          <Bell className={cn("text-text-dim", notifications.length > 0 && "text-brand animate-pulse")} size={20} />
          {notifications.length > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
              {notifications.length}
            </span>
          )}
        </div>
      </div>

      <AnimatePresence>
        {notifications.length > 0 && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="space-y-2 overflow-hidden"
          >
            {notifications.map((msg, i) => (
              <div key={i} className="bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-bold uppercase tracking-widest p-3 rounded-lg flex items-center justify-between">
                <span>{msg}</span>
                <button onClick={() => setNotifications(prev => prev.filter((_, idx) => idx !== i))}>
                  <X size={12} />
                </button>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleAddNote} className="bg-bg-card p-6 rounded-2xl border border-border shadow-2xl relative group overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform" />
        <div className="relative z-10 space-y-4">
          <div>
            <label className="text-[10px] font-bold text-text-dim uppercase tracking-widest mb-3 block opacity-50">Initialize New Entry</label>
            <textarea 
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              className="w-full bg-transparent border-0 text-text-main placeholder:text-text-dim/30 resize-none focus:ring-0 text-sm h-32 font-medium"
              placeholder="Capture operational intelligence here..."
            />
          </div>
          
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="text-[9px] font-bold text-text-dim uppercase tracking-widest mb-2 block opacity-50 flex items-center gap-1">
                <CalendarIcon size={10} /> Set Reminder Timeline
              </label>
              <input 
                type="datetime-local"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
                className="w-full bg-bg-main border border-border rounded-md px-4 py-2 text-xs text-text-main focus:border-brand outline-none"
              />
            </div>
            <button 
              type="submit"
              disabled={isSubmitting || !newNote.trim()}
              className="flex items-center gap-2 px-8 py-3 bg-brand text-white rounded-lg font-bold text-[10px] uppercase tracking-widest hover:opacity-90 disabled:opacity-30 shadow-lg shadow-indigo-500/20 active:scale-95 transition-all"
            >
              {isSubmitting ? <Loader2 className="animate-spin" size={14} /> : <><Save size={14} /> Commit Entry</>}
            </button>
          </div>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AnimatePresence mode="popLayout">
          {isLoading ? (
             <div className="col-span-2 py-20 text-center text-text-dim uppercase text-[10px] font-bold tracking-widest opacity-40">
                <Loader2 className="animate-spin mx-auto mb-2 text-brand" />
                Retrieving memory archive...
             </div>
          ) : notes.map((note) => (
            <motion.div 
              key={note.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={cn(
                "bg-bg-card p-6 rounded-xl border border-border group relative hover:border-brand/30 transition-all flex flex-col justify-between",
                note.reminderDate && isBefore(new Date(note.reminderDate), new Date()) && "border-red-500/40 bg-red-500/5"
              )}
            >
              <div className="text-sm font-medium text-text-main line-clamp-6 leading-relaxed mb-6">
                {note.content}
              </div>
              
              {note.reminderDate && (
                <div className="flex items-center gap-2 text-text-dim mb-4 bg-bg-main/50 p-2 rounded border border-border/50">
                  <Clock size={12} className={cn(isBefore(new Date(note.reminderDate), new Date()) ? "text-red-500" : "text-brand")} />
                  <span className="text-[10px] font-bold uppercase tracking-tighter">
                    Reminder: {format(new Date(note.reminderDate), 'MMM dd, HH:mm')}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-border pt-4 mt-auto">
                 <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-brand rounded-full shadow-lg shadow-brand/40" />
                    <span className="text-[9px] font-bold text-text-dim uppercase tracking-wider">
                      Created: {format(new Date(note.createdAt), 'MMM dd, HH:mm')}
                    </span>
                 </div>
                 <button 
                  onClick={() => deleteNote(note.id)}
                  className="p-1.5 text-text-dim hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {!isLoading && notes.length === 0 && (
          <div className="col-span-2 py-20 text-center text-text-dim opacity-30 grayscale leading-relaxed">
            <StickyNote size={64} strokeWidth={1} className="mx-auto mb-6 opacity-20" />
            <p className="text-[10px] font-bold uppercase tracking-widest italic">Memory archive is currently vacant</p>
          </div>
        )}
      </div>
    </div>
  );
}
