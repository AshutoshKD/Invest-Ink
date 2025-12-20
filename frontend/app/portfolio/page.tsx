'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase,
  Plus,
  TrendingUp,
  TrendingDown,
  PieChart,
  BarChart2,
  DollarSign,
  Percent,
  Upload,
  X,
  Trash2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/ui/Loading';
import { ImportCSV } from '@/components/portfolio/ImportCSV';
import { cn } from '@/lib/utils';
import { formatIndianNumber } from '@/lib/store';
import api from '@/lib/api';

interface Holding {
  id: string;
  symbol: string;
  quantity: number;
  avgCost: number;
  currentPrice?: number;
  value?: number;
  pnl?: number;
  pnlPercent?: number;
  dayChange?: number;
}

interface Portfolio {
  id: string;
  name: string;
  market: string;
  holdings: Holding[];
}

export default function PortfolioPage() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  
  const [activeTab, setActiveTab] = useState<'positions' | 'performance'>('positions');
  const [showAddHolding, setShowAddHolding] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [newHolding, setNewHolding] = useState({
    symbol: '',
    quantity: '',
    avgCost: '',
  });

  // Fetch portfolios
  const { data: portfolios, isLoading: portfoliosLoading } = useQuery({
    queryKey: ['portfolios'],
    queryFn: async () => {
      const res = await fetch('/api/portfolio');
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json();
    },
    enabled: !!session,
  });

  const defaultPortfolio = portfolios?.[0];

  // Fetch current prices for holdings
  const { data: holdingsWithPrices, isLoading: pricesLoading } = useQuery({
    queryKey: ['holdings-prices', defaultPortfolio?.id],
    queryFn: async () => {
      if (!defaultPortfolio?.holdings?.length) return [];
      
      const holdingsWithCurrentPrices = await Promise.all(
        defaultPortfolio.holdings.map(async (holding: any) => {
          try {
            const quote = await api.getQuote(holding.symbol);
            const currentPrice = quote.price;
            const value = Number(holding.quantity) * currentPrice;
            const cost = Number(holding.quantity) * Number(holding.avgCost);
            const pnl = value - cost;
            const pnlPercent = ((value - cost) / cost) * 100;
            
            return {
              ...holding,
              currentPrice,
              value,
              pnl,
              pnlPercent,
              dayChange: quote.change_percent,
            };
          } catch {
            return {
              ...holding,
              currentPrice: Number(holding.avgCost),
              value: Number(holding.quantity) * Number(holding.avgCost),
              pnl: 0,
              pnlPercent: 0,
              dayChange: 0,
            };
          }
        })
      );
      
      return holdingsWithCurrentPrices;
    },
    enabled: !!defaultPortfolio?.holdings?.length,
    refetchInterval: 60000,
  });

  // Add holding mutation
  const addHoldingMutation = useMutation({
    mutationFn: async (data: { symbol: string; quantity: number; avgCost: number }) => {
      const res = await fetch(`/api/portfolio/${defaultPortfolio.id}/holdings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to add holding');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolios'] });
      setShowAddHolding(false);
      setNewHolding({ symbol: '', quantity: '', avgCost: '' });
    },
  });

  // Delete holding mutation
  const deleteHoldingMutation = useMutation({
    mutationFn: async (holdingId: string) => {
      const res = await fetch(`/api/portfolio/${defaultPortfolio.id}/holdings?holdingId=${holdingId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete holding');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolios'] });
    },
  });

  const handleAddHolding = () => {
    if (!newHolding.symbol || !newHolding.quantity || !newHolding.avgCost) return;
    
    let symbol = newHolding.symbol.toUpperCase();
    // Always add .NS suffix for Indian stocks if not present
    if (!symbol.includes('.')) {
      symbol = `${symbol}.NS`;
    }
    
    addHoldingMutation.mutate({
      symbol,
      quantity: parseFloat(newHolding.quantity),
      avgCost: parseFloat(newHolding.avgCost),
    });
  };

  // Calculate totals
  const holdings = holdingsWithPrices || defaultPortfolio?.holdings || [];
  const totalValue = holdings.reduce((sum: number, h: any) => sum + (h.value || 0), 0);
  const totalPnL = holdings.reduce((sum: number, h: any) => sum + (h.pnl || 0), 0);
  const totalCost = holdings.reduce(
    (sum: number, h: any) => sum + Number(h.quantity) * Number(h.avgCost),
    0
  );
  const totalPnLPercent = totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0;

  const formatSymbol = (symbol: string) => symbol.replace('.NS', '').replace('.BO', '');

  // Not logged in
  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Briefcase className="w-16 h-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Sign in to view your portfolio</h2>
        <p className="text-muted-foreground mb-6">
          Track your NSE/BSE investments, import from Groww, and get personalized insights.
        </p>
        <Button onClick={() => window.location.href = '/login'}>
          Sign In
        </Button>
      </div>
    );
  }

  if (portfoliosLoading) {
    return <Loading text="Loading your portfolio..." className="py-20" />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Briefcase className="w-8 h-8 text-primary" />
            {defaultPortfolio?.name || 'My Portfolio'}
          </h1>
          <p className="text-muted-foreground mt-1">
            🇮🇳 Track and manage your NSE/BSE investments
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowImport(true)}>
            <Upload className="w-4 h-4 mr-2" />
            Import CSV
          </Button>
          <Button onClick={() => setShowAddHolding(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Holding
          </Button>
        </div>
      </div>

      {/* Portfolio Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="md:col-span-2" glow={totalPnL >= 0 ? 'success' : 'danger'}>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Portfolio Value</p>
                <motion.h2
                  key={totalValue}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-4xl font-bold"
                >
                  {formatIndianNumber(totalValue)}
                </motion.h2>
                <div
                  className={cn(
                    'flex items-center gap-2 mt-2',
                    totalPnL >= 0 ? 'text-success' : 'text-danger'
                  )}
                >
                  {totalPnL >= 0 ? (
                    <TrendingUp className="w-5 h-5" />
                  ) : (
                    <TrendingDown className="w-5 h-5" />
                  )}
                  <span className="text-lg font-semibold">
                    {formatIndianNumber(Math.abs(totalPnL))} ({totalPnLPercent >= 0 ? '+' : ''}{totalPnLPercent.toFixed(2)}%)
                  </span>
                  <span className="text-sm text-muted-foreground">total P&L</span>
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-xl">
                <DollarSign className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-muted-foreground">Holdings</p>
              <BarChart2 className="w-5 h-5 text-primary" />
            </div>
            <div className="text-3xl font-bold">{holdings.length}</div>
            <p className="text-sm text-muted-foreground mt-1">
              stocks in portfolio
            </p>
          </CardContent>
        </Card>

        <Card hover>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-muted-foreground">Invested</p>
              <Percent className="w-5 h-5 text-warning" />
            </div>
            <div className="text-3xl font-bold">{formatIndianNumber(totalCost)}</div>
            <p className="text-sm text-muted-foreground mt-1">
              total investment
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border pb-4">
        <button
          onClick={() => setActiveTab('positions')}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all',
            activeTab === 'positions'
              ? 'bg-primary text-white'
              : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
          )}
        >
          <BarChart2 className="w-4 h-4" />
          Positions
        </button>
        <button
          onClick={() => setActiveTab('performance')}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all',
            activeTab === 'performance'
              ? 'bg-primary text-white'
              : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
          )}
        >
          <PieChart className="w-4 h-4" />
          Allocation
        </button>
      </div>

      {/* Holdings Table */}
      {activeTab === 'positions' && (
        <Card>
          <CardContent className="pt-6">
            {holdings.length === 0 ? (
              <div className="text-center py-12">
                <Briefcase className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No holdings yet</h3>
                <p className="text-muted-foreground mb-4">
                  Add your first holding or import from Groww/Zerodha
                </p>
                <div className="flex gap-2 justify-center">
                  <Button variant="outline" onClick={() => setShowImport(true)}>
                    <Upload className="w-4 h-4 mr-2" />
                    Import CSV
                  </Button>
                  <Button onClick={() => setShowAddHolding(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Manually
                  </Button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Symbol</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Qty</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Avg Cost</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Current</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Value</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">P&L</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {holdings.map((holding: any, i: number) => (
                      <motion.tr
                        key={holding.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="border-b border-border/50 hover:bg-secondary/30 transition-colors"
                      >
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                              {formatSymbol(holding.symbol).slice(0, 2)}
                            </div>
                            <span className="font-semibold">
                              {formatSymbol(holding.symbol)}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-right font-mono">
                          {Number(holding.quantity).toFixed(0)}
                        </td>
                        <td className="py-4 px-4 text-right font-mono">
                          ₹{Number(holding.avgCost).toFixed(2)}
                        </td>
                        <td className="py-4 px-4 text-right font-mono font-semibold">
                          ₹{(holding.currentPrice || 0).toFixed(2)}
                        </td>
                        <td className="py-4 px-4 text-right font-mono font-semibold">
                          ₹{(holding.value || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className={cn('font-semibold', (holding.pnl || 0) >= 0 ? 'text-success' : 'text-danger')}>
                            ₹{Math.abs(holding.pnl || 0).toFixed(0)}
                          </div>
                          <div className={cn('text-xs', (holding.pnlPercent || 0) >= 0 ? 'text-success' : 'text-danger')}>
                            {(holding.pnlPercent || 0) >= 0 ? '+' : ''}{(holding.pnlPercent || 0).toFixed(2)}%
                          </div>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteHoldingMutation.mutate(holding.id)}
                            className="text-danger hover:text-danger hover:bg-danger/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Allocation View */}
      {activeTab === 'performance' && holdings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Asset Allocation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {holdings.map((holding: any, i: number) => {
                const allocation = totalValue > 0 ? ((holding.value || 0) / totalValue) * 100 : 0;
                const colors = ['bg-primary', 'bg-success', 'bg-purple-500', 'bg-warning', 'bg-danger', 'bg-blue-500', 'bg-pink-500'];
                return (
                  <motion.div
                    key={holding.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">
                        {formatSymbol(holding.symbol)}
                      </span>
                      <span>{allocation.toFixed(1)}%</span>
                    </div>
                    <div className="h-3 bg-secondary rounded-full overflow-hidden">
                      <div
                        className={cn('h-full rounded-full transition-all', colors[i % colors.length])}
                        style={{ width: `${allocation}%` }}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Holding Modal */}
      <AnimatePresence>
        {showAddHolding && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card rounded-2xl border border-border p-6 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Add Holding</h2>
                <button
                  onClick={() => setShowAddHolding(false)}
                  className="p-2 hover:bg-secondary rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">
                    Stock Symbol
                  </label>
                  <input
                    type="text"
                    value={newHolding.symbol}
                    onChange={(e) => setNewHolding({ ...newHolding, symbol: e.target.value.toUpperCase() })}
                    placeholder="e.g., RELIANCE, TCS, INFY"
                    className="w-full h-10 px-3 bg-secondary rounded-lg border border-border focus:border-primary outline-none"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    .NS suffix will be added automatically for NSE stocks
                  </p>
                </div>

                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">
                    Quantity
                  </label>
                  <input
                    type="number"
                    value={newHolding.quantity}
                    onChange={(e) => setNewHolding({ ...newHolding, quantity: e.target.value })}
                    placeholder="Number of shares"
                    className="w-full h-10 px-3 bg-secondary rounded-lg border border-border focus:border-primary outline-none"
                  />
                </div>

                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">
                    Average Cost (₹)
                  </label>
                  <input
                    type="number"
                    value={newHolding.avgCost}
                    onChange={(e) => setNewHolding({ ...newHolding, avgCost: e.target.value })}
                    placeholder="Average buy price in ₹"
                    className="w-full h-10 px-3 bg-secondary rounded-lg border border-border focus:border-primary outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={() => setShowAddHolding(false)}>
                  Cancel
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleAddHolding}
                  loading={addHoldingMutation.isPending}
                >
                  Add Holding
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Import CSV Modal */}
      <AnimatePresence>
        {showImport && defaultPortfolio && (
          <ImportCSV
            portfolioId={defaultPortfolio.id}
            onSuccess={() => {
              setShowImport(false);
              queryClient.invalidateQueries({ queryKey: ['portfolios'] });
            }}
            onClose={() => setShowImport(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
