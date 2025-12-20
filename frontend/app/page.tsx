'use client';

import { useQuery } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Target,
  AlertTriangle,
  Zap,
  ArrowRight,
  Briefcase,
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge, SignalBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/ui/Loading';
import { MiniQuote } from '@/components/ui/StockPrice';
import { cn } from '@/lib/utils';
import { useAppStore, formatIndianNumber } from '@/lib/store';
import api from '@/lib/api';

export default function Dashboard() {
  const { data: session } = useSession();
  const { watchlist } = useAppStore();

  // Fetch watchlist quotes
  const { data: quotes, isLoading: quotesLoading } = useQuery({
    queryKey: ['quotes', watchlist],
    queryFn: async () => {
      const results = await Promise.allSettled(
        watchlist.slice(0, 5).map((symbol) => api.getQuote(symbol))
      );
      return results
        .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
        .map((r) => r.value);
    },
    refetchInterval: 60000,
  });

  // Fetch scanner results for Indian market
  const { data: scanResults, isLoading: scanLoading } = useQuery({
    queryKey: ['scan', 'momentum'],
    queryFn: () => api.scan('momentum', 5),
  });

  // Fetch user portfolio data
  const { data: portfolios } = useQuery({
    queryKey: ['portfolios'],
    queryFn: async () => {
      const res = await fetch('/api/portfolio');
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!session,
  });

  // Fetch signals for watchlist
  const { data: signals } = useQuery({
    queryKey: ['watchlist-signals', watchlist],
    queryFn: async () => {
      const results = await Promise.allSettled(
        watchlist.slice(0, 10).map((symbol) => api.getSignal(symbol))
      );
      return results
        .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
        .map((r) => r.value);
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 mins
  });

  // Calculate portfolio stats from real data
  const defaultPortfolio = portfolios?.[0];
  const holdings = defaultPortfolio?.holdings || [];
  
  // Calculate real portfolio values
  const { data: holdingsWithPrices } = useQuery({
    queryKey: ['holdings-prices-dashboard', defaultPortfolio?.id],
    queryFn: async () => {
      if (!holdings.length) return [];
      const pricesPromises = holdings.map(async (h: any) => {
        try {
          const quote = await api.getQuote(h.symbol);
          return {
            ...h,
            currentPrice: quote.price,
            value: Number(h.quantity) * quote.price,
            dayChange: quote.change_percent,
          };
        } catch {
          return { ...h, currentPrice: Number(h.avgCost), value: Number(h.quantity) * Number(h.avgCost), dayChange: 0 };
        }
      });
      return Promise.all(pricesPromises);
    },
    enabled: holdings.length > 0,
    staleTime: 60000,
  });

  const portfolioValue = holdingsWithPrices?.reduce((sum: number, h: any) => sum + (h.value || 0), 0) || 0;
  const totalCost = holdings.reduce((sum: number, h: any) => sum + (Number(h.quantity) * Number(h.avgCost)), 0);
  const totalPnL = portfolioValue - totalCost;
  const totalPnLPercent = totalCost > 0 ? ((portfolioValue - totalCost) / totalCost) * 100 : 0;
  const dailyChange = holdingsWithPrices?.reduce((sum: number, h: any) => {
    const dayChangePct = h.dayChange || 0;
    return sum + ((h.value || 0) * dayChangePct / 100);
  }, 0) || 0;
  const dailyChangePercent = portfolioValue > 0 ? (dailyChange / portfolioValue) * 100 : 0;

  // Calculate signal stats from real data
  const buySignals = signals?.filter((s) => s.signal.toLowerCase().includes('buy')).length || 0;
  const sellSignals = signals?.filter((s) => s.signal.toLowerCase().includes('sell')).length || 0;
  const holdSignals = signals?.filter((s) => 
    s.signal.toLowerCase().includes('hold') || s.signal.toLowerCase().includes('neutral')
  ).length || 0;
  const totalSignals = buySignals + sellSignals + holdSignals;

  // Calculate average risk from portfolio (simplified)
  const avgRiskScore = signals?.length 
    ? Math.round(signals.reduce((acc, s) => acc + (100 - s.confidence), 0) / signals.length)
    : 50;

  const getRiskLevel = (score: number) => {
    if (score < 30) return 'Low Risk';
    if (score < 60) return 'Moderate Risk';
    return 'High Risk';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back! Here's your 🇮🇳 Indian market overview.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 bg-success/10 rounded-lg flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span className="text-sm text-success font-medium">Live Data</span>
          </div>
        </div>
      </div>

      {/* Portfolio Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="md:col-span-2" glow={totalPnL >= 0 ? 'success' : 'danger'}>
          <CardContent>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Portfolio Value</p>
                {session && portfolioValue > 0 ? (
                  <>
                    <motion.h2
                      key={portfolioValue}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-4xl font-bold"
                    >
                      {formatIndianNumber(portfolioValue)}
                    </motion.h2>
                    <div
                      className={cn(
                        'flex items-center gap-2 mt-2',
                        dailyChange >= 0 ? 'text-success' : 'text-danger'
                      )}
                    >
                      {dailyChange >= 0 ? (
                        <TrendingUp className="w-5 h-5" />
                      ) : (
                        <TrendingDown className="w-5 h-5" />
                      )}
                      <span className="text-lg font-semibold">
                        {formatIndianNumber(Math.abs(dailyChange))} ({dailyChangePercent >= 0 ? '+' : ''}{dailyChangePercent.toFixed(2)}%)
                      </span>
                      <span className="text-sm text-muted-foreground">today</span>
                    </div>
                  </>
                ) : (
                  <div className="mt-2">
                    <p className="text-2xl font-bold text-muted-foreground">--</p>
                    <Link href={session ? '/portfolio' : '/login'}>
                      <Button variant="outline" size="sm" className="mt-2">
                        <Briefcase className="w-4 h-4 mr-2" />
                        {session ? 'Add Holdings' : 'Sign in to track'}
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
              <div className="p-3 bg-primary/10 rounded-xl">
                <Activity className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover>
          <CardContent>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-muted-foreground">Active Signals</p>
              <Target className="w-5 h-5 text-primary" />
            </div>
            <div className="text-3xl font-bold">{totalSignals || '--'}</div>
            {totalSignals > 0 ? (
              <div className="flex items-center gap-2 mt-2 text-sm">
                <Badge variant="success" size="sm">{buySignals} BUY</Badge>
                <Badge variant="danger" size="sm">{sellSignals} SELL</Badge>
                <Badge variant="warning" size="sm">{holdSignals} HOLD</Badge>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground mt-2">Loading signals...</p>
            )}
          </CardContent>
        </Card>

        <Card hover>
          <CardContent>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-muted-foreground">Risk Score</p>
              <AlertTriangle className="w-5 h-5 text-warning" />
            </div>
            <div className={cn(
              'text-3xl font-bold',
              avgRiskScore < 30 ? 'text-success' : avgRiskScore < 60 ? 'text-warning' : 'text-danger'
            )}>
              {signals?.length ? avgRiskScore : '--'}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              {signals?.length ? getRiskLevel(avgRiskScore) : 'Analyzing...'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Watchlist & Scanner */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Watchlist */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              🇮🇳 Watchlist
            </CardTitle>
            <Link href="/watchlist">
              <Button variant="ghost" size="sm">
                Manage <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {quotesLoading ? (
              <div className="grid grid-cols-2 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 bg-secondary rounded-lg animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {quotes?.slice(0, 4).map((quote) => (
                  <Link key={quote.symbol} href={`/analyze?symbol=${quote.symbol}`}>
                    <MiniQuote
                      symbol={quote.symbol}
                      name={quote.name}
                      price={quote.price}
                      changePercent={quote.change_percent}
                      currency="₹"
                    />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Scanner Results */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5 text-success" />
              Top NSE Momentum
            </CardTitle>
            <Link href="/scanner">
              <Button variant="ghost" size="sm">
                Full Scan <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {scanLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-secondary rounded-lg animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {scanResults?.results?.slice(0, 4).map((result: any, i: number) => (
                  <motion.div
                    key={result.symbol}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <Link href={`/analyze?symbol=${result.symbol}`}>
                      <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                            {result.symbol.replace('.NS', '').replace('.BO', '').slice(0, 2)}
                          </div>
                          <div>
                            <div className="font-semibold">{result.symbol.replace('.NS', '').replace('.BO', '')}</div>
                            <div className="text-xs text-muted-foreground">
                              {result.name?.slice(0, 20)}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">
                            ₹{result.price?.toLocaleString('en-IN')}
                          </div>
                          <div
                            className={cn(
                              'text-sm',
                              result.change_pct >= 0 ? 'text-success' : 'text-danger'
                            )}
                          >
                            {result.change_pct >= 0 ? '+' : ''}{result.change_pct?.toFixed(2)}%
                          </div>
                        </div>
                        <SignalBadge signal={result.signal || 'HOLD'} />
                      </div>
                    </Link>
                  </motion.div>
                )) || (
                  <div className="text-center py-8 text-muted-foreground">
                    No scan results available
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/analyze">
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="p-4 rounded-xl bg-gradient-to-br from-primary/10 to-blue-600/10 border border-primary/20 cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Activity className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-1">Analyze Stock</h3>
                <p className="text-xs text-muted-foreground">
                  NSE/BSE analysis
                </p>
              </motion.div>
            </Link>

            <Link href="/scanner">
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="p-4 rounded-xl bg-gradient-to-br from-success/10 to-green-600/10 border border-success/20 cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-lg bg-success/20 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Target className="w-6 h-6 text-success" />
                </div>
                <h3 className="font-semibold mb-1">Market Scanner</h3>
                <p className="text-xs text-muted-foreground">
                  Find Indian opportunities
                </p>
              </motion.div>
            </Link>

            <Link href="/predict">
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="p-4 rounded-xl bg-gradient-to-br from-purple-500/10 to-purple-600/10 border border-purple-500/20 cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-lg bg-purple-500/20 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <TrendingUp className="w-6 h-6 text-purple-500" />
                </div>
                <h3 className="font-semibold mb-1">Predictions</h3>
                <p className="text-xs text-muted-foreground">
                  ML-powered forecasts
                </p>
              </motion.div>
            </Link>

            <Link href="/portfolio">
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="p-4 rounded-xl bg-gradient-to-br from-warning/10 to-orange-600/10 border border-warning/20 cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-lg bg-warning/20 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Briefcase className="w-6 h-6 text-warning" />
                </div>
                <h3 className="font-semibold mb-1">My Portfolio</h3>
                <p className="text-xs text-muted-foreground">
                  Track & manage holdings
                </p>
              </motion.div>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
