import { api } from './api';
import { User, Stock, SimulatedPrice, CrisisEvent, Transaction, PortfolioHolding, BehaviorEvent, MarketSnapshot, WeeklySummary } from '../types';

export const storage = {
  // Users
  async getUsers(): Promise<User[]> {
    try {
      return await api.getAllUsers();
    } catch (error) {
      console.error('Error fetching users:', error);
      return [];
    }
  },

  async addUser(user: User): Promise<void> {
    // Users are added via signup endpoint
    console.warn('Use signup endpoint to add users');
  },

  async getUserById(id: string): Promise<User | undefined> {
    try {
      return await api.getUser(id);
    } catch (error) {
      console.error('Error fetching user by ID:', error);
      return undefined;
    }
  },

  async updateUser(user: User): Promise<void> {
    try {
      await api.updateUser(user.id, user);
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  },

  // Stocks
  async getStocks(): Promise<Stock[]> {
    try {
      return await api.getStocks();
    } catch (error) {
      console.error('Error fetching stocks:', error);
      return [];
    }
  },

  async saveStocks(stocks: Stock[]): Promise<void> {
    try {
      await api.updateStocks(stocks);
    } catch (error) {
      console.error('Error saving stocks:', error);
      throw error;
    }
  },

  // Market Snapshots
  async getSnapshots(): Promise<MarketSnapshot[]> {
    try {
      return await api.getSnapshots();
    } catch (error) {
      console.error('Error fetching snapshots:', error);
      return [];
    }
  },

  async saveSnapshots(snapshots: MarketSnapshot[]): Promise<void> {
    try {
      await api.updateSnapshots(snapshots);
    } catch (error) {
      console.error('Error saving snapshots:', error);
      throw error;
    }
  },

  async getActiveSnapshot(): Promise<MarketSnapshot | null> {
    try {
      const snapshots = await api.getSnapshots();
      return snapshots.find(s => s.isActive) || null;
    } catch (error) {
      console.error('Error fetching active snapshot:', error);
      return null;
    }
  },

  // Simulated Prices
  async getSimulatedPrices(): Promise<SimulatedPrice[]> {
    try {
      return await api.getAllPrices();
    } catch (error) {
      console.error('Error fetching simulated prices:', error);
      return [];
    }
  },

  async saveSimulatedPrices(prices: SimulatedPrice[]): Promise<void> {
    try {
      // Group prices by snapshotId
      const pricesBySnapshot = prices.reduce((acc, price) => {
        if (!acc[price.snapshotId]) {
          acc[price.snapshotId] = [];
        }
        acc[price.snapshotId].push(price);
        return acc;
      }, {} as Record<string, SimulatedPrice[]>);

      // Save each snapshot's prices
      for (const [snapshotId, snapshotPrices] of Object.entries(pricesBySnapshot)) {
        await api.savePrices(snapshotId, snapshotPrices);
      }
    } catch (error) {
      console.error('Error saving simulated prices:', error);
      throw error;
    }
  },

  // Crisis Events
  async getCrisisEvents(): Promise<CrisisEvent[]> {
    try {
      return await api.getAllCrisisEvents();
    } catch (error) {
      console.error('Error fetching crisis events:', error);
      return [];
    }
  },

  async saveCrisisEvents(events: CrisisEvent[]): Promise<void> {
    // Events are added individually via addCrisisEvent
    console.warn('Use addCrisisEvent to add crisis events');
  },

  async addCrisisEvent(event: CrisisEvent): Promise<void> {
    try {
      await api.createCrisisEvent(event);
    } catch (error) {
      console.error('Error adding crisis event:', error);
      throw error;
    }
  },

  // Transactions
  async getTransactions(): Promise<Transaction[]> {
    try {
      return await api.getAllTransactions();
    } catch (error) {
      console.error('Error fetching transactions:', error);
      return [];
    }
  },

  async saveTransactions(transactions: Transaction[]): Promise<void> {
    // Transactions are added individually via addTransaction
    console.warn('Use addTransaction to add transactions');
  },

  async addTransaction(transaction: Transaction): Promise<void> {
    try {
      await api.createTransaction(transaction.userId, transaction);
    } catch (error) {
      console.error('Error adding transaction:', error);
      throw error;
    }
  },

  // Portfolios
  async getPortfolio(userId: string): Promise<PortfolioHolding[]> {
    try {
      return await api.getPortfolio(userId);
    } catch (error) {
      console.error('Error fetching portfolio:', error);
      return [];
    }
  },

  async savePortfolio(userId: string, portfolio: PortfolioHolding[]): Promise<void> {
    try {
      await api.updatePortfolio(userId, portfolio);
    } catch (error) {
      console.error('Error saving portfolio:', error);
      throw error;
    }
  },

  // Behavior Events
  async getBehaviorEvents(): Promise<BehaviorEvent[]> {
    try {
      return await api.getBehaviorEvents();
    } catch (error) {
      console.error('Error fetching behavior events:', error);
      return [];
    }
  },

  async saveBehaviorEvents(events: BehaviorEvent[]): Promise<void> {
    // Events are added individually via addBehaviorEvent
    console.warn('Use addBehaviorEvent to add behavior events');
  },

  async addBehaviorEvent(event: BehaviorEvent): Promise<void> {
    try {
      await api.createBehaviorEvent(event);
    } catch (error) {
      console.error('Error adding behavior event:', error);
      throw error;
    }
  },

  // Weekly Summaries
  async getWeeklySummaries(): Promise<WeeklySummary[]> {
    try {
      return await api.getWeeklySummaries();
    } catch (error) {
      console.error('Error fetching weekly summaries:', error);
      return [];
    }
  },

  async saveWeeklySummaries(summaries: WeeklySummary[]): Promise<void> {
    // Summaries are added individually via addWeeklySummary
    console.warn('Use addWeeklySummary to add weekly summaries');
  },

  async addWeeklySummary(summary: WeeklySummary): Promise<void> {
    try {
      await api.createWeeklySummary(summary);
    } catch (error) {
      console.error('Error adding weekly summary:', error);
      throw error;
    }
  },

  // Current User Session (keep in localStorage for session management)
  getCurrentUser(): User | null {
    const data = localStorage.getItem('currentUser');
    return data ? JSON.parse(data) : null;
  },

  setCurrentUser(user: User | null): void {
    if (user) {
      localStorage.setItem('currentUser', JSON.stringify(user));
    } else {
      localStorage.removeItem('currentUser');
    }
  },

  // Clear all data (for logout)
  clearAll(): void {
    localStorage.clear();
  },
};
