import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Helper function to generate unique IDs
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// Initialize default stocks data
const DEFAULT_STOCKS = [
  { id: '1', ticker: 'RELIANCE', name: 'Reliance Industries Ltd', sector: 'Energy', basePrice: 2450.50 },
  { id: '2', ticker: 'TCS', name: 'Tata Consultancy Services', sector: 'IT', basePrice: 3650.75 },
  { id: '3', ticker: 'HDFCBANK', name: 'HDFC Bank Ltd', sector: 'Banking', basePrice: 1580.25 },
  { id: '4', ticker: 'INFY', name: 'Infosys Ltd', sector: 'IT', basePrice: 1450.80 },
  { id: '5', ticker: 'ICICIBANK', name: 'ICICI Bank Ltd', sector: 'Banking', basePrice: 950.60 },
  { id: '6', ticker: 'HINDUNILVR', name: 'Hindustan Unilever Ltd', sector: 'FMCG', basePrice: 2380.90 },
  { id: '7', ticker: 'BHARTIARTL', name: 'Bharti Airtel Ltd', sector: 'Telecom', basePrice: 880.45 },
  { id: '8', ticker: 'ITC', name: 'ITC Ltd', sector: 'FMCG', basePrice: 420.35 },
  { id: '9', ticker: 'SBIN', name: 'State Bank of India', sector: 'Banking', basePrice: 580.70 },
  { id: '10', ticker: 'WIPRO', name: 'Wipro Ltd', sector: 'IT', basePrice: 425.15 },
  { id: '11', ticker: 'LT', name: 'Larsen & Toubro Ltd', sector: 'Infrastructure', basePrice: 3250.40 },
  { id: '12', ticker: 'MARUTI', name: 'Maruti Suzuki India Ltd', sector: 'Automobile', basePrice: 10500.25 },
];

// Initialize default admin user
const initializeDefaults = async () => {
  try {
    // Check if admin exists
    const adminExists = await kv.get('user:admin-1');
    if (!adminExists) {
      const adminUser = {
        id: 'admin-1',
        username: 'admin',
        email: 'admin@market.com',
        password: 'admin123',
        role: 'admin',
        riskIndex: 0,
        balance: 1000000,
      };
      await kv.set('user:admin-1', adminUser);
      await kv.set('user_email:admin@market.com', 'admin-1');
    }

    // Check if stocks exist
    const stocksExist = await kv.get('stocks');
    if (!stocksExist) {
      await kv.set('stocks', DEFAULT_STOCKS);
    }

    // Initialize empty arrays if they don't exist
    const snapshots = await kv.get('snapshots');
    if (!snapshots) {
      await kv.set('snapshots', []);
    }

    const behaviorEvents = await kv.get('behaviorEvents');
    if (!behaviorEvents) {
      await kv.set('behaviorEvents', []);
    }

    const weeklySummaries = await kv.get('weeklySummaries');
    if (!weeklySummaries) {
      await kv.set('weeklySummaries', []);
    }

    console.log('Default data initialized successfully');
  } catch (error) {
    console.error('Error initializing defaults:', error);
  }
};

// Initialize on startup
initializeDefaults();

// Health check endpoint
app.get("/make-server-4bd6c977/health", (c) => {
  return c.json({ status: "ok" });
});

// ============= AUTH ENDPOINTS =============

// Signup
app.post("/make-server-4bd6c977/auth/signup", async (c) => {
  try {
    const { username, email, password } = await c.req.json();

    // Check if email exists
    const existingUserId = await kv.get(`user_email:${email}`);
    if (existingUserId) {
      return c.json({ success: false, message: 'Email already exists' }, 400);
    }

    // Get all users with username (using prefix search)
    const allUserKeys = await kv.getByPrefix('user:');
    const usernameExists = allUserKeys.some(user => user.username === username);
    if (usernameExists) {
      return c.json({ success: false, message: 'Username already exists' }, 400);
    }

    const newUser = {
      id: `user-${generateId()}`,
      username,
      email,
      password,
      role: 'user',
      riskIndex: 0,
      balance: 100000,
    };

    await kv.set(`user:${newUser.id}`, newUser);
    await kv.set(`user_email:${email}`, newUser.id);

    // Initialize empty portfolio
    await kv.set(`portfolio:${newUser.id}`, []);
    await kv.set(`transactions:${newUser.id}`, []);

    return c.json({ success: true, message: 'Signup successful', user: newUser });
  } catch (error) {
    console.error('Signup error:', error);
    return c.json({ success: false, message: 'Server error during signup' }, 500);
  }
});

// Login
app.post("/make-server-4bd6c977/auth/login", async (c) => {
  try {
    const { email, password } = await c.req.json();

    const userId = await kv.get(`user_email:${email}`);
    if (!userId) {
      return c.json({ success: false, message: 'Invalid credentials' }, 401);
    }

    const user = await kv.get(`user:${userId}`);
    if (!user || user.password !== password) {
      return c.json({ success: false, message: 'Invalid credentials' }, 401);
    }

    return c.json({ success: true, message: 'Login successful', user });
  } catch (error) {
    console.error('Login error:', error);
    return c.json({ success: false, message: 'Server error during login' }, 500);
  }
});

// Get user by ID
app.get("/make-server-4bd6c977/users/:id", async (c) => {
  try {
    const id = c.req.param('id');
    const user = await kv.get(`user:${id}`);
    
    if (!user) {
      return c.json({ error: 'User not found' }, 404);
    }

    return c.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    return c.json({ error: 'Server error fetching user' }, 500);
  }
});

// Update user
app.put("/make-server-4bd6c977/users/:id", async (c) => {
  try {
    const id = c.req.param('id');
    const updates = await c.req.json();

    const existingUser = await kv.get(`user:${id}`);
    if (!existingUser) {
      return c.json({ error: 'User not found' }, 404);
    }

    const updatedUser = { ...existingUser, ...updates, id }; // Ensure ID doesn't change
    await kv.set(`user:${id}`, updatedUser);

    return c.json(updatedUser);
  } catch (error) {
    console.error('Update user error:', error);
    return c.json({ error: 'Server error updating user' }, 500);
  }
});

// Get all users (admin only, for weekly reports)
app.get("/make-server-4bd6c977/users", async (c) => {
  try {
    const users = await kv.getByPrefix('user:');
    return c.json(users);
  } catch (error) {
    console.error('Get all users error:', error);
    return c.json({ error: 'Server error fetching users' }, 500);
  }
});

// ============= STOCK ENDPOINTS =============

app.get("/make-server-4bd6c977/stocks", async (c) => {
  try {
    const stocks = await kv.get('stocks') || DEFAULT_STOCKS;
    return c.json(stocks);
  } catch (error) {
    console.error('Get stocks error:', error);
    return c.json({ error: 'Server error fetching stocks' }, 500);
  }
});

app.put("/make-server-4bd6c977/stocks", async (c) => {
  try {
    const stocks = await c.req.json();
    await kv.set('stocks', stocks);
    return c.json({ success: true });
  } catch (error) {
    console.error('Update stocks error:', error);
    return c.json({ error: 'Server error updating stocks' }, 500);
  }
});

// ============= MARKET SNAPSHOT ENDPOINTS =============

app.get("/make-server-4bd6c977/snapshots", async (c) => {
  try {
    const snapshots = await kv.get('snapshots') || [];
    return c.json(snapshots);
  } catch (error) {
    console.error('Get snapshots error:', error);
    return c.json({ error: 'Server error fetching snapshots' }, 500);
  }
});

app.post("/make-server-4bd6c977/snapshots", async (c) => {
  try {
    const newSnapshot = await c.req.json();
    const snapshots = await kv.get('snapshots') || [];
    snapshots.push(newSnapshot);
    await kv.set('snapshots', snapshots);
    return c.json(newSnapshot);
  } catch (error) {
    console.error('Create snapshot error:', error);
    return c.json({ error: 'Server error creating snapshot' }, 500);
  }
});

app.put("/make-server-4bd6c977/snapshots", async (c) => {
  try {
    const snapshots = await c.req.json();
    await kv.set('snapshots', snapshots);
    return c.json({ success: true });
  } catch (error) {
    console.error('Update snapshots error:', error);
    return c.json({ error: 'Server error updating snapshots' }, 500);
  }
});

// ============= SIMULATED PRICES ENDPOINTS =============

app.get("/make-server-4bd6c977/prices/:snapshotId", async (c) => {
  try {
    const snapshotId = c.req.param('snapshotId');
    const prices = await kv.get(`prices:${snapshotId}`) || [];
    return c.json(prices);
  } catch (error) {
    console.error('Get prices error:', error);
    return c.json({ error: 'Server error fetching prices' }, 500);
  }
});

app.get("/make-server-4bd6c977/prices", async (c) => {
  try {
    // Get all price keys
    const allPrices = await kv.getByPrefix('prices:');
    // Flatten the array since each key stores an array of prices
    const flattenedPrices = allPrices.flat();
    return c.json(flattenedPrices);
  } catch (error) {
    console.error('Get all prices error:', error);
    return c.json({ error: 'Server error fetching all prices' }, 500);
  }
});

app.post("/make-server-4bd6c977/prices/:snapshotId", async (c) => {
  try {
    const snapshotId = c.req.param('snapshotId');
    const prices = await c.req.json();
    await kv.set(`prices:${snapshotId}`, prices);
    return c.json({ success: true });
  } catch (error) {
    console.error('Save prices error:', error);
    return c.json({ error: 'Server error saving prices' }, 500);
  }
});

// ============= CRISIS EVENTS ENDPOINTS =============

app.get("/make-server-4bd6c977/crisis-events/:snapshotId", async (c) => {
  try {
    const snapshotId = c.req.param('snapshotId');
    const events = await kv.get(`crisisEvents:${snapshotId}`) || [];
    return c.json(events);
  } catch (error) {
    console.error('Get crisis events error:', error);
    return c.json({ error: 'Server error fetching crisis events' }, 500);
  }
});

app.get("/make-server-4bd6c977/crisis-events", async (c) => {
  try {
    // Get all crisis events across all snapshots
    const allEvents = await kv.getByPrefix('crisisEvents:');
    const flattenedEvents = allEvents.flat();
    return c.json(flattenedEvents);
  } catch (error) {
    console.error('Get all crisis events error:', error);
    return c.json({ error: 'Server error fetching all crisis events' }, 500);
  }
});

app.post("/make-server-4bd6c977/crisis-events", async (c) => {
  try {
    const event = await c.req.json();
    const snapshotId = event.snapshotId;
    const events = await kv.get(`crisisEvents:${snapshotId}`) || [];
    events.push(event);
    await kv.set(`crisisEvents:${snapshotId}`, events);
    return c.json(event);
  } catch (error) {
    console.error('Create crisis event error:', error);
    return c.json({ error: 'Server error creating crisis event' }, 500);
  }
});

// ============= TRANSACTION ENDPOINTS =============

app.get("/make-server-4bd6c977/transactions/:userId", async (c) => {
  try {
    const userId = c.req.param('userId');
    const transactions = await kv.get(`transactions:${userId}`) || [];
    return c.json(transactions);
  } catch (error) {
    console.error('Get transactions error:', error);
    return c.json({ error: 'Server error fetching transactions' }, 500);
  }
});

app.get("/make-server-4bd6c977/transactions", async (c) => {
  try {
    // Get all transactions across all users
    const allTransactions = await kv.getByPrefix('transactions:');
    const flattenedTransactions = allTransactions.flat();
    return c.json(flattenedTransactions);
  } catch (error) {
    console.error('Get all transactions error:', error);
    return c.json({ error: 'Server error fetching all transactions' }, 500);
  }
});

app.post("/make-server-4bd6c977/transactions/:userId", async (c) => {
  try {
    const userId = c.req.param('userId');
    const transaction = await c.req.json();
    const transactions = await kv.get(`transactions:${userId}`) || [];
    transactions.push(transaction);
    await kv.set(`transactions:${userId}`, transactions);
    return c.json(transaction);
  } catch (error) {
    console.error('Create transaction error:', error);
    return c.json({ error: 'Server error creating transaction' }, 500);
  }
});

// ============= PORTFOLIO ENDPOINTS =============

app.get("/make-server-4bd6c977/portfolio/:userId", async (c) => {
  try {
    const userId = c.req.param('userId');
    const portfolio = await kv.get(`portfolio:${userId}`) || [];
    return c.json(portfolio);
  } catch (error) {
    console.error('Get portfolio error:', error);
    return c.json({ error: 'Server error fetching portfolio' }, 500);
  }
});

app.put("/make-server-4bd6c977/portfolio/:userId", async (c) => {
  try {
    const userId = c.req.param('userId');
    const portfolio = await c.req.json();
    await kv.set(`portfolio:${userId}`, portfolio);
    return c.json({ success: true });
  } catch (error) {
    console.error('Update portfolio error:', error);
    return c.json({ error: 'Server error updating portfolio' }, 500);
  }
});

// ============= BEHAVIOR EVENTS ENDPOINTS =============

app.get("/make-server-4bd6c977/behavior-events", async (c) => {
  try {
    const events = await kv.get('behaviorEvents') || [];
    return c.json(events);
  } catch (error) {
    console.error('Get behavior events error:', error);
    return c.json({ error: 'Server error fetching behavior events' }, 500);
  }
});

app.post("/make-server-4bd6c977/behavior-events", async (c) => {
  try {
    const event = await c.req.json();
    const events = await kv.get('behaviorEvents') || [];
    events.push(event);
    await kv.set('behaviorEvents', events);
    return c.json(event);
  } catch (error) {
    console.error('Create behavior event error:', error);
    return c.json({ error: 'Server error creating behavior event' }, 500);
  }
});

// ============= WEEKLY SUMMARY ENDPOINTS =============

app.get("/make-server-4bd6c977/weekly-summaries", async (c) => {
  try {
    const summaries = await kv.get('weeklySummaries') || [];
    return c.json(summaries);
  } catch (error) {
    console.error('Get weekly summaries error:', error);
    return c.json({ error: 'Server error fetching weekly summaries' }, 500);
  }
});

app.post("/make-server-4bd6c977/weekly-summaries", async (c) => {
  try {
    const summary = await c.req.json();
    const summaries = await kv.get('weeklySummaries') || [];
    summaries.push(summary);
    await kv.set('weeklySummaries', summaries);
    return c.json(summary);
  } catch (error) {
    console.error('Create weekly summary error:', error);
    return c.json({ error: 'Server error creating weekly summary' }, 500);
  }
});

Deno.serve(app.fetch);
