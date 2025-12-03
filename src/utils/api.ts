import { projectId, publicAnonKey } from './supabase/info';
import type { User, Stock, SimulatedPrice, CrisisEvent, Transaction, PortfolioHolding, BehaviorEvent, MarketSnapshot, WeeklySummary } from '../types';

const API_BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-4bd6c977`;

class ApiClient {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${publicAnonKey}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Network error' }));
      throw new Error(error.message || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Auth endpoints
  async signup(username: string, email: string, password: string) {
    return this.request<{ success: boolean; message: string; user?: User }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
  }

  async login(email: string, password: string) {
    return this.request<{ success: boolean; message: string; user?: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  // User endpoints
  async getUser(id: string): Promise<User> {
    return this.request<User>(`/users/${id}`);
  }

  async getAllUsers(): Promise<User[]> {
    return this.request<User[]>('/users');
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    return this.request<User>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  // Stock endpoints
  async getStocks(): Promise<Stock[]> {
    return this.request<Stock[]>('/stocks');
  }

  async updateStocks(stocks: Stock[]): Promise<void> {
    await this.request('/stocks', {
      method: 'PUT',
      body: JSON.stringify(stocks),
    });
  }

  // Snapshot endpoints
  async getSnapshots(): Promise<MarketSnapshot[]> {
    return this.request<MarketSnapshot[]>('/snapshots');
  }

  async createSnapshot(snapshot: MarketSnapshot): Promise<MarketSnapshot> {
    return this.request<MarketSnapshot>('/snapshots', {
      method: 'POST',
      body: JSON.stringify(snapshot),
    });
  }

  async updateSnapshots(snapshots: MarketSnapshot[]): Promise<void> {
    await this.request('/snapshots', {
      method: 'PUT',
      body: JSON.stringify(snapshots),
    });
  }

  // Simulated prices endpoints
  async getPrices(snapshotId: string): Promise<SimulatedPrice[]> {
    return this.request<SimulatedPrice[]>(`/prices/${snapshotId}`);
  }

  async getAllPrices(): Promise<SimulatedPrice[]> {
    return this.request<SimulatedPrice[]>('/prices');
  }

  async savePrices(snapshotId: string, prices: SimulatedPrice[]): Promise<void> {
    await this.request(`/prices/${snapshotId}`, {
      method: 'POST',
      body: JSON.stringify(prices),
    });
  }

  // Crisis events endpoints
  async getCrisisEvents(snapshotId: string): Promise<CrisisEvent[]> {
    return this.request<CrisisEvent[]>(`/crisis-events/${snapshotId}`);
  }

  async getAllCrisisEvents(): Promise<CrisisEvent[]> {
    return this.request<CrisisEvent[]>('/crisis-events');
  }

  async createCrisisEvent(event: CrisisEvent): Promise<CrisisEvent> {
    return this.request<CrisisEvent>('/crisis-events', {
      method: 'POST',
      body: JSON.stringify(event),
    });
  }

  // Transaction endpoints
  async getTransactions(userId: string): Promise<Transaction[]> {
    return this.request<Transaction[]>(`/transactions/${userId}`);
  }

  async getAllTransactions(): Promise<Transaction[]> {
    return this.request<Transaction[]>('/transactions');
  }

  async createTransaction(userId: string, transaction: Transaction): Promise<Transaction> {
    return this.request<Transaction>(`/transactions/${userId}`, {
      method: 'POST',
      body: JSON.stringify(transaction),
    });
  }

  // Portfolio endpoints
  async getPortfolio(userId: string): Promise<PortfolioHolding[]> {
    return this.request<PortfolioHolding[]>(`/portfolio/${userId}`);
  }

  async updatePortfolio(userId: string, portfolio: PortfolioHolding[]): Promise<void> {
    await this.request(`/portfolio/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(portfolio),
    });
  }

  // Behavior events endpoints
  async getBehaviorEvents(): Promise<BehaviorEvent[]> {
    return this.request<BehaviorEvent[]>('/behavior-events');
  }

  async createBehaviorEvent(event: BehaviorEvent): Promise<BehaviorEvent> {
    return this.request<BehaviorEvent>('/behavior-events', {
      method: 'POST',
      body: JSON.stringify(event),
    });
  }

  // Weekly summary endpoints
  async getWeeklySummaries(): Promise<WeeklySummary[]> {
    return this.request<WeeklySummary[]>('/weekly-summaries');
  }

  async createWeeklySummary(summary: WeeklySummary): Promise<WeeklySummary> {
    return this.request<WeeklySummary>('/weekly-summaries', {
      method: 'POST',
      body: JSON.stringify(summary),
    });
  }
}

export const api = new ApiClient();
