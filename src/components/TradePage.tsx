import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Badge } from './ui/badge';
import { storage } from '../utils/storage';
import { simulationEngine } from '../utils/simulation';
import { tradingEngine } from '../utils/trading';
import { useAuth } from '../contexts/AuthContext';
import { Stock } from '../types';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

export function TradePage() {
  const { user, refreshUser } = useAuth();
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
  const [tradeType, setTradeType] = useState<'buy' | 'sell'>('buy');
  const [quantity, setQuantity] = useState('1');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [trading, setTrading] = useState(false);
  const [stockData, setStockData] = useState<Record<string, { price: number, change: number, holding: number }>>({});

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    try {
      setLoading(true);
      const stocksData = await storage.getStocks();
      setStocks(stocksData);

      const snapshot = await storage.getActiveSnapshot();
      const data: Record<string, { price: number, change: number, holding: number }> = {};
      
      for (const stock of stocksData) {
        const price = await simulationEngine.getCurrentPrice(stock.id);
        let change = 0;
        
        if (snapshot) {
          const history = await simulationEngine.getPriceHistory(stock.id, snapshot.id);
          if (history.length >= 2) {
            const currentPrice = history[history.length - 1].price;
            const previousPrice = history[history.length - 2]?.price || history[0].price;
            change = ((currentPrice - previousPrice) / previousPrice) * 100;
          }
        }

        let holding = 0;
        if (user) {
          const portfolio = await storage.getPortfolio(user.id);
          const portfolioHolding = portfolio.find(h => h.stockId === stock.id);
          holding = portfolioHolding?.quantity || 0;
        }

        data[stock.id] = { price, change, holding };
      }

      setStockData(data);
    } catch (error) {
      console.error('Error loading trade data:', error);
      toast.error('Failed to load market data');
    } finally {
      setLoading(false);
    }
  };

  const openTradeDialog = (stock: Stock, type: 'buy' | 'sell') => {
    setSelectedStock(stock);
    setTradeType(type);
    setQuantity('1');
    setIsDialogOpen(true);
  };

  const executeTrade = async () => {
    if (!selectedStock || !user) return;

    const qty = parseInt(quantity);
    if (isNaN(qty) || qty <= 0) {
      toast.error('Please enter a valid quantity');
      return;
    }

    try {
      setTrading(true);
      const result = tradeType === 'buy' 
        ? await tradingEngine.executeBuy(user.id, selectedStock.id, qty)
        : await tradingEngine.executeSell(user.id, selectedStock.id, qty);

      if (result.success) {
        toast.success(result.message);
        setIsDialogOpen(false);
        
        // Refresh user and data
        await refreshUser();
        await loadData();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Trade error:', error);
      toast.error('Trade failed. Please try again.');
    } finally {
      setTrading(false);
    }
  };

  const getTotalCost = () => {
    if (!selectedStock) return 0;
    const qty = parseInt(quantity) || 0;
    return (stockData[selectedStock.id]?.price || 0) * qty;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading market data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Stock Trading</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4">Ticker</th>
                  <th className="text-left py-3 px-4">Company</th>
                  <th className="text-right py-3 px-4">Price</th>
                  <th className="text-right py-3 px-4">Change</th>
                  <th className="text-right py-3 px-4">Your Holdings</th>
                  <th className="text-right py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {stocks.map(stock => {
                  const price = stockData[stock.id]?.price || 0;
                  const change = stockData[stock.id]?.change || 0;
                  const holding = stockData[stock.id]?.holding || 0;

                  return (
                    <tr key={stock.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4">{stock.ticker}</td>
                      <td className="py-3 px-4">
                        <div>
                          <p>{stock.name}</p>
                          <Badge variant="outline" className="text-xs">{stock.sector}</Badge>
                        </div>
                      </td>
                      <td className="text-right py-3 px-4">₹{price.toFixed(2)}</td>
                      <td className="text-right py-3 px-4">
                        <span className={change >= 0 ? 'text-green-600' : 'text-red-600'}>
                          {change >= 0 ? (
                            <TrendingUp className="inline size-4 mr-1" />
                          ) : (
                            <TrendingDown className="inline size-4 mr-1" />
                          )}
                          {change.toFixed(2)}%
                        </span>
                      </td>
                      <td className="text-right py-3 px-4">{holding}</td>
                      <td className="text-right py-3 px-4">
                        <div className="flex gap-2 justify-end">
                          <Button
                            size="sm"
                            onClick={() => openTradeDialog(stock, 'buy')}
                          >
                            Buy
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openTradeDialog(stock, 'sell')}
                            disabled={holding === 0}
                          >
                            Sell
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Trade Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {tradeType === 'buy' ? 'Buy' : 'Sell'} {selectedStock?.ticker}
            </DialogTitle>
            <DialogDescription>
              {selectedStock?.name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-600">Quantity</label>
              <Input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                min="1"
                disabled={trading}
              />
            </div>

            <div className="bg-gray-50 p-4 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Price per share</span>
                <span>₹{selectedStock ? (stockData[selectedStock.id]?.price || 0).toFixed(2) : 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Quantity</span>
                <span>{quantity}</span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span>Total</span>
                <span className="text-lg">₹{getTotalCost().toFixed(2)}</span>
              </div>
              {user && (
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Your balance</span>
                  <span>₹{user.balance.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsDialogOpen(false)}
              disabled={trading}
            >
              Cancel
            </Button>
            <Button 
              onClick={executeTrade}
              disabled={trading}
            >
              {trading ? 'Processing...' : `${tradeType === 'buy' ? 'Buy' : 'Sell'} Shares`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
