import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { sequelize, User, Product, Order, Ledger, Note } from './src/lib/database';
import { Op } from 'sequelize';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';
const PORT = 3000;

async function startServer() {
  console.log('[SYSTEM] Initializing Express...');
  const app = express();
  app.use((req, res, next) => {
    console.log(`[REQUEST] ${req.method} ${req.url}`);
    next();
  });
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // 1. Listen immediately to satisfy readiness checks
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SYSTEM] Server listening on 0.0.0.0:${PORT}`);
  });

  // 2. Database Initialization (Background)
  (async () => {
    try {
      console.log('[DATABASE] Starting schema sync (alter: true)...');
      await sequelize.sync({ alter: true });
      
      const adminCount = await User.count({ where: { role: 'Admin' } });
      if (adminCount === 0) {
        const hashedPassword = await bcrypt.hash('admin123', 10);
        await User.create({
          email: 'admin@retailpro.com',
          password: hashedPassword,
          role: 'Admin',
          name: 'Super Admin',
          moduleAccess: JSON.stringify(['dashboard', 'pos', 'inventory', 'ledger', 'employees', 'notes'])
        });
        console.log('[DATABASE] Ready. Admin: admin@retailpro.com / admin123');
      } else {
        console.log('[DATABASE] Schema synced and verified.');
      }
    } catch (err) {
      console.error('[DATABASE] Critical sync error:', err);
    }
  })();

  // 3. API Routes
  const authenticate = (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Missing authorization' });
    const token = authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Malformed token' });
    try {
      req.user = jwt.verify(token, JWT_SECRET);
      next();
    } catch (err) {
      res.status(403).json({ error: 'Invalid token' });
    }
  };

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ where: { email } });
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '24h' });
      res.json({ token, user: { id: user.id, name: user.name, role: user.role, moduleAccess: JSON.parse(user.moduleAccess) } });
    } catch (err) {
      res.status(500).json({ error: 'Login failure' });
    }
  });

  app.get('/api/inventory', authenticate, async (req, res) => {
    try {
      res.json(await Product.findAll());
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch inventory' });
    }
  });
  app.post('/api/inventory', authenticate, async (req, res) => {
    try {
      res.status(201).json(await Product.create(req.body));
    } catch (err) {
      res.status(500).json({ error: 'Failed to create product' });
    }
  });
  app.put('/api/inventory/:id', authenticate, async (req, res) => {
    try {
      const p = await Product.findByPk(req.params.id);
      if (!p) return res.status(404).json({ error: 'Not found' });
      await p.update(req.body);
      res.json(p);
    } catch (err) {
      res.status(500).json({ error: 'Failed to update product' });
    }
  });
  app.delete('/api/inventory/:id', authenticate, async (req, res) => {
    try {
      const p = await Product.findByPk(req.params.id);
      if (p) await p.destroy();
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete product' });
    }
  });

  app.post('/api/pos/checkout', authenticate, async (req: any, res) => {
    try {
      const { items, total, subtotal, tax, discount } = req.body;
      const order = await Order.create({ 
        userId: req.user.id, 
        total, 
        subtotal: subtotal || total,
        tax: tax || 0,
        discount: discount || 0,
        items: JSON.stringify(items) 
      });

      for (const item of items) {
        const p = await Product.findByPk(item.id);
        if (p) await p.update({ stock: Math.max(0, p.stock - item.quantity) });
      }

      await Ledger.create({ 
        userId: req.user.id,
        amount: total, 
        type: 'Income', 
        category: 'Sales', 
        note: `Order #${order.id}`, 
        date: new Date() 
      });

      res.status(201).json(order);
    } catch (err) {
      console.error('[POS] Checkout error:', err);
      res.status(500).json({ error: 'Checkout failed', details: err instanceof Error ? err.message : String(err) });
    }
  });

  app.get('/api/dashboard/stats', authenticate, async (req: any, res) => {
    try {
      const sales = await Order.sum('total') || 0;
      const expenses = await Ledger.sum('amount', { where: { type: 'Expense' } }) || 0;
      const itemsCount = await Product.count();
      const lowStock = await Product.count({ where: { stock: { [Op.lte]: sequelize.Sequelize.col('alertThreshold') } } });
      
      // Aggregation for the last 7 days
      const range = 14; // Look back 14 days for more trend data
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - range);
      startDate.setHours(0, 0, 0, 0);

      const recentLedger = await Ledger.findAll({
        where: { date: { [Op.gte]: startDate } },
        order: [['date', 'ASC']]
      });

      // Initialize daily map
      const dailyStats: Record<string, { date: string, income: number, expense: number }> = {};
      for (let i = 0; i <= range; i++) {
        const d = new Date();
        d.setDate(d.getDate() - (range - i));
        const dateStr = d.toISOString().split('T')[0];
        const label = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
        dailyStats[dateStr] = { date: label, income: 0, expense: 0 };
      }

      recentLedger.forEach(entry => {
        const dateStr = new Date(entry.date).toISOString().split('T')[0];
        if (dailyStats[dateStr]) {
          if (entry.type === 'Income') dailyStats[dateStr].income += entry.amount;
          else dailyStats[dateStr].expense += entry.amount;
        }
      });

      const chartData = Object.values(dailyStats);

      // Top Products for Pie Chart
      const recentOrders = await Order.findAll({
        where: { createdAt: { [Op.gte]: startDate } },
        limit: 100,
        order: [['createdAt', 'DESC']]
      });

      const productVolume: Record<string, number> = {};
      recentOrders.forEach(order => {
        try {
          const items = JSON.parse(order.items);
          items.forEach((item: any) => {
            productVolume[item.name] = (productVolume[item.name] || 0) + item.quantity;
          });
        } catch (e) {}
      });

      const topProducts = Object.entries(productVolume)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, value]) => ({ name, value }));

      const upcomingReminders = await Note.findAll({
        where: { 
          userId: req.user.id,
          reminderDate: { [Op.ne]: null },
          isCompleted: false
        },
        order: [['reminderDate', 'ASC']],
        limit: 5
      });

      res.json({ 
        sales, 
        expenses, 
        profit: sales - expenses, 
        itemsCount, 
        lowStock, 
        chartData, 
        topProducts,
        rawLedger: recentLedger.slice(-10).reverse(), // For the "Recent Transactions" table
        reminders: upcomingReminders 
      });
    } catch (err) {
      console.error('[DASHBOARD] Stats calculation failure:', err);
      res.status(500).json({ error: 'Failed to calculate stats', details: err instanceof Error ? err.message : String(err) });
    }
  });

  app.get('/api/ledger', authenticate, async (req, res) => {
    try {
      res.json(await Ledger.findAll({ order: [['date', 'DESC']] }));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch ledger' });
    }
  });
  app.post('/api/ledger', authenticate, async (req: any, res) => {
    try {
      res.status(201).json(await Ledger.create({ ...req.body, userId: req.user.id }));
    } catch (err) {
      res.status(500).json({ error: 'Failed to record ledger entry' });
    }
  });

  app.get('/api/notes', authenticate, async (req: any, res) => {
    try {
      res.json(await Note.findAll({ where: { userId: req.user.id }, order: [['updatedAt', 'DESC']] }));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch notes' });
    }
  });
  app.post('/api/notes', authenticate, async (req: any, res) => {
    try {
      res.status(201).json(await Note.create({ ...req.body, userId: req.user.id }));
    } catch (err) {
      res.status(500).json({ error: 'Failed to create note' });
    }
  });
  app.delete('/api/notes/:id', authenticate, async (req: any, res) => {
    try {
      const n = await Note.findOne({ where: { id: req.params.id, userId: req.user.id } });
      if (n) await n.destroy();
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete note' });
    }
  });

  app.get('/api/employees/list', authenticate, async (req, res) => {
    res.json(await User.findAll({ attributes: ['id', 'name'] }));
  });

  app.get('/api/employees', authenticate, async (req: any, res) => {
    try {
      if (req.user.role !== 'Admin') return res.status(403).send();
      res.json(await User.findAll({ attributes: { exclude: ['password'] } }));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch employees' });
    }
  });

  app.post('/api/employees', authenticate, async (req: any, res) => {
    try {
      if (req.user.role !== 'Admin') return res.status(403).send();
      const hashedPassword = await bcrypt.hash(req.body.password, 10);
      const user = await User.create({ 
        ...req.body, 
        password: hashedPassword, 
        moduleAccess: JSON.stringify(req.body.moduleAccess) 
      });
      res.status(201).json(user);
    } catch (err) {
      res.status(500).json({ error: 'Failed to create employee' });
    }
  });

  app.delete('/api/employees/:id', authenticate, async (req: any, res) => {
    try {
      if (req.user.role !== 'Admin') return res.status(403).send();
      if (parseInt(req.params.id) === req.user.id) return res.status(400).json({ error: 'Cannot delete self' });
      const user = await User.findByPk(req.params.id);
      if (user) await user.destroy();
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete employee' });
    }
  });

  // 4. Vite / Static UI
  if (process.env.NODE_ENV !== 'production') {
    console.log('[SYSTEM] Initializing Vite...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  // 5. Build/Startup Status
  console.log('[SYSTEM] Initializing background tasks...');
}

startServer().catch(err => console.error('[SYSTEM] Fatal Error:', err));
