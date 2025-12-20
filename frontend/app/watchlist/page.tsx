'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import {
  Star,
  Plus,
  Trash2,
  TrendingUp,
  TrendingDown,
  Search,
  RefreshCw,
  X,
  AlertCircle,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, SignalBadge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { cn } from '@/lib/utils';
import { useAppStore, formatPrice } from '@/lib/store';
import api from '@/lib/api';

// Popular Indian stocks to suggest
const POPULAR_STOCKS = [
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries' },
  { symbol: 'TCS.NS', name: 'Tata Consultancy Services' },
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank' },
  { symbol: 'INFY.NS', name: 'Infosys' },
  { symbol: 'ICICIBANK.NS', name: 'ICICI Bank' },
  { symbol: 'HINDUNILVR.NS', name: 'Hindustan Unilever' },
  { symbol: 'SBIN.NS', name: 'State Bank of India' },
  { symbol: 'BHARTIARTL.NS', name: 'Bharti Airtel' },
  { symbol: 'ITC.NS', name: 'ITC Limited' },
  { symbol: 'KOTAKBANK.NS', name: 'Kotak Mahindra Bank' },
  { symbol: 'LT.NS', name: 'Larsen & Toubro' },
  { symbol: 'AXISBANK.NS', name: 'Axis Bank' },
  { symbol: 'WIPRO.NS', name: 'Wipro' },
  { symbol: 'ASIANPAINT.NS', name: 'Asian Paints' },
  { symbol: 'MARUTI.NS', name: 'Maruti Suzuki' },
  { symbol: 'TATASTEEL.NS', name: 'Tata Steel' },
  { symbol: 'SUNPHARMA.NS', name: 'Sun Pharmaceutical' },
  { symbol: 'TITAN.NS', name: 'Titan Company' },
  { symbol: 'BAJFINANCE.NS', name: 'Bajaj Finance' },
  { symbol: 'NESTLEIND.NS', name: 'Nestle India' },
];

export default function WatchlistPage() {
  const { watchlist, addToWatchlist, removeFromWatchlist } = useAppStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [addError, setAddError] = useState('');

  // Fetch quotes for watchlist
  const { data: quotes, isLoading, refetch } = useQuery({
    queryKey: ['watchlist-quotes', watchlist],
    queryFn: async () => {
      const results = await Promise.allSettled(
        watchlist.map((symbol) => api.getQuote(symbol))
      );
      return results
        .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
        .map((r) => r.value);
    },
    refetchInterval: 60000,
  });

  // Fetch signals for watchlist
  const { data: signals } = useQuery({
    queryKey: ['watchlist-signals', watchlist],
    queryFn: async () => {
      const results = await Promise.allSettled(
        watchlist.map((symbol) => api.getSignal(symbol))
      );
      const signalMap: Record<string, string> = {};
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') {
          signalMap[watchlist[i]] = r.value.signal;
        }
      });
      return signalMap;
    },
    staleTime: 5 * 60 * 1000,
  });

  const handleAddStock = async () => {
    if (!searchInput.trim()) return;
    
    let symbol = searchInput.toUpperCase();
    if (!symbol.includes('.')) {
      symbol = `${symbol}.NS`;
    }

    if (watchlist.includes(symbol)) {
      setAddError('Stock already in watchlist');
      return;
    }

    // Verify stock exists
    try {
      await api.getQuote(symbol);
      addToWatchlist(symbol);
      setSearchInput('');
      setShowAddModal(false);
      setAddError('');
      refetch();
    } catch {
      setAddError('Stock not found. Please check the symbol.');
    }
  };

  const handleQuickAdd = (symbol: string) => {
    if (!watchlist.includes(symbol)) {
      addToWatchlist(symbol);
      refetch();
    }
  };

  const handleRemove = (symbol: string) => {
    removeFromWatchlist(symbol);
  };

  const formatSymbol = (symbol: string) => symbol.replace('.NS', '').replace('.BO', '');

  const suggestedStocks = POPULAR_STOCKS.filter(
    (s) => !watchlist.includes(s.symbol)
  ).slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Star className="w-8 h-8 text-warning" />
            Watchlist
          </h1>
          <p className="text-muted-foreground mt-1">
            Track your favorite 🇮🇳 NSE/BSE stocks
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => setShowAddModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Stock
          </Button>
        </div>
      </div>

      {/* Quick Add Suggestions */}
      {suggestedStocks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Quick Add Popular Stocks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {suggestedStocks.map((stock) => (
                <motion.button
                  key={stock.symbol}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleQuickAdd(stock.symbol)}
                  className="px-3 py-1.5 bg-secondary rounded-lg text-sm hover:bg-accent transition-colors flex items-center gap-2"
                >
                  <Plus className="w-3 h-3" />
                  {formatSymbol(stock.symbol)}
                </motion.button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Watchlist Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Your Watchlist
            <Badge variant="outline">{watchlist.length} stocks</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Loading text="Loading watchlist..." className="py-12" />
          ) : quotes?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Symbol</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Name</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Price</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Change</th>
                    <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Signal</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {quotes.map((quote, i) => (
                    <motion.tr
                      key={quote.symbol}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="border-b border-border/50 hover:bg-secondary/30 transition-colors"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center text-warning font-bold">
                            {formatSymbol(quote.symbol).slice(0, 2)}
                          </div>
                          <span className="font-semibold">{formatSymbol(quote.symbol)}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-muted-foreground">
                        {quote.name?.slice(0, 25) || '-'}
                      </td>
                      <td className="py-4 px-4 text-right font-mono font-semibold">
                        ₹{quote.price?.toLocaleString('en-IN')}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className={cn(
                          'flex items-center justify-end gap-1',
                          quote.change_percent >= 0 ? 'text-success' : 'text-danger'
                        )}>
                          {quote.change_percent >= 0 ? (
                            <TrendingUp className="w-4 h-4" />
                          ) : (
                            <TrendingDown className="w-4 h-4" />
                          )}
                          <span className="font-medium">
                            {quote.change_percent >= 0 ? '+' : ''}{quote.change_percent?.toFixed(2)}%
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-center">
                        {signals?.[quote.symbol] ? (
                          <SignalBadge signal={signals[quote.symbol]} />
                        ) : (
                          <Badge variant="outline">--</Badge>
                        )}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/analyze?symbol=${quote.symbol}`}>
                            <Button variant="outline" size="sm">
                              Analyze
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemove(quote.symbol)}
                            className="text-danger hover:text-danger hover:bg-danger/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Star className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Your watchlist is empty</h3>
              <p className="text-muted-foreground mb-4">
                Add stocks to track their performance and get signals
              </p>
              <Button onClick={() => setShowAddModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Stock
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Stock Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card rounded-2xl border border-border p-6 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Add Stock to Watchlist</h2>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setAddError('');
                    setSearchInput('');
                  }}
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
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => {
                        setSearchInput(e.target.value.toUpperCase());
                        setAddError('');
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddStock()}
                      placeholder="e.g., RELIANCE, TCS, INFY"
                      className="w-full h-10 pl-10 pr-4 bg-secondary rounded-lg border border-border focus:border-primary outline-none"
                      autoFocus
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    .NS suffix will be added automatically for NSE stocks
                  </p>
                </div>

                {addError && (
                  <div className="flex items-center gap-2 p-3 bg-danger/10 border border-danger/20 rounded-lg text-sm text-danger">
                    <AlertCircle className="w-4 h-4" />
                    {addError}
                  </div>
                )}

                {/* Quick suggestions in modal */}
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Popular stocks:</p>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR_STOCKS.filter((s) => !watchlist.includes(s.symbol))
                      .slice(0, 8)
                      .map((stock) => (
                        <button
                          key={stock.symbol}
                          onClick={() => setSearchInput(formatSymbol(stock.symbol))}
                          className="px-2 py-1 bg-secondary rounded text-xs hover:bg-accent transition-colors"
                        >
                          {formatSymbol(stock.symbol)}
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowAddModal(false);
                    setAddError('');
                    setSearchInput('');
                  }}
                >
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleAddStock}>
                  Add to Watchlist
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

