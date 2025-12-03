import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { storage } from '../utils/storage';
import { useAuth } from '../contexts/AuthContext';
import { Transaction, Stock } from '../types';

export function HistoryPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stocks, setStocks] = useState<Record<string, Stock>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const [allTransactions, stocksData] = await Promise.all([
        storage.getTransactions(),
        storage.getStocks(),
      ]);

      const userTransactions = allTransactions
        .filter(t => t.userId === user.id)
        .sort((a, b) => b.timestamp - a.timestamp);

      setTransactions(userTransactions);

      // Create stocks lookup
      const stocksMap: Record<string, Stock> = {};
      stocksData.forEach(s => stocksMap[s.id] = s);
      setStocks(stocksMap);
    } catch (error) {
      console.error('Error loading transaction history:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading transaction history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No transactions yet</p>
              <p className="text-sm">Your trading history will appear here</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4">Date & Time</th>
                    <th className="text-left py-3 px-4">Stock</th>
                    <th className="text-center py-3 px-4">Action</th>
                    <th className="text-right py-3 px-4">Quantity</th>
                    <th className="text-right py-3 px-4">Price</th>
                    <th className="text-right py-3 px-4">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(tx => {
                    const stock = stocks[tx.stockId];
                    if (!stock) return null;

                    const total = tx.price * tx.quantity;
                    const date = new Date(tx.timestamp);

                    return (
                      <tr key={tx.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-4">
                          <div>
                            <p className="text-sm">{date.toLocaleDateString()}</p>
                            <p className="text-xs text-gray-500">{date.toLocaleTimeString()}</p>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div>
                            <p>{stock.ticker}</p>
                            <p className="text-xs text-gray-500">{stock.name}</p>
                          </div>
                        </td>
                        <td className="text-center py-3 px-4">
                          <Badge variant={tx.action === 'buy' ? 'default' : 'secondary'}>
                            {tx.action.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="text-right py-3 px-4">{tx.quantity}</td>
                        <td className="text-right py-3 px-4">₹{tx.price.toFixed(2)}</td>
                        <td className="text-right py-3 px-4">
                          <span className={tx.action === 'buy' ? 'text-red-600' : 'text-green-600'}>
                            {tx.action === 'buy' ? '-' : '+'}₹{total.toFixed(2)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
