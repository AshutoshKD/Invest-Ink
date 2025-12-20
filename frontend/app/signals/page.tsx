'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Target,
  TrendingUp,
  TrendingDown,
  Minus,
  Search,
  RefreshCw,
  Filter,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, SignalBadge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { SignalDisplay } from '@/components/ui/SignalDisplay';
import { formatPercent, cn } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import api from '@/lib/api';

export default function SignalsPage() {
  const { watchlist } = useAppStore();
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'buy' | 'sell' | 'hold'>('all');

  // Fetch signals for user's watchlist (Indian stocks)
  const { data: signals, isLoading, refetch } = useQuery({
    queryKey: ['signals', watchlist],
    queryFn: async () => {
      const results = await Promise.allSettled(
        watchlist.map((symbol) => api.getSignal(symbol))
      );
      return results
        .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
        .map((r) => r.value);
    },
  });

  // Fetch detailed signal for selected symbol
  const { data: detailedSignal } = useQuery({
    queryKey: ['signal', selectedSymbol],
    queryFn: () => api.getSignal(selectedSymbol!),
    enabled: !!selectedSymbol,
  });

  const filteredSignals = signals?.filter((s) => {
    if (filter === 'all') return true;
    const signalType = s.signal.toLowerCase();
    if (filter === 'buy') return signalType.includes('buy');
    if (filter === 'sell') return signalType.includes('sell');
    return signalType.includes('hold') || signalType.includes('neutral');
  });

  const getSignalIcon = (signal: string) => {
    const s = signal.toLowerCase();
    if (s.includes('buy')) return TrendingUp;
    if (s.includes('sell')) return TrendingDown;
    return Minus;
  };

  const formatSymbol = (symbol: string) => symbol.replace('.NS', '').replace('.BO', '');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Target className="w-8 h-8 text-primary" />
            Signal Center
          </h1>
          <p className="text-muted-foreground mt-1">
            AI-generated trading signals for your 🇮🇳 Indian watchlist
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-secondary rounded-lg p-1">
            {(['all', 'buy', 'sell', 'hold'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                  filter === f
                    ? 'bg-primary text-white'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <Button onClick={() => refetch()} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Watchlist Notice */}
      <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">Signals based on your watchlist ({watchlist.length} stocks)</p>
          <p className="text-xs text-muted-foreground">
            Manage your watchlist to get signals for different stocks
          </p>
        </div>
        <Link href="/watchlist">
          <Button variant="outline" size="sm">
            Manage Watchlist
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <Loading text="Generating signals for your watchlist..." className="py-20" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Signal List */}
          <div className="lg:col-span-1 space-y-3">
            <h3 className="text-sm font-medium text-muted-foreground px-1">
              {filteredSignals?.length} Signals
            </h3>
            {filteredSignals?.map((signal, i) => {
              const Icon = getSignalIcon(signal.signal);
              const isSelected = selectedSymbol === signal.symbol;
              const isBuy = signal.signal.toLowerCase().includes('buy');
              const isSell = signal.signal.toLowerCase().includes('sell');

              return (
                <motion.button
                  key={signal.symbol}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => setSelectedSymbol(signal.symbol)}
                  className={cn(
                    'w-full p-4 rounded-xl border text-left transition-all',
                    isSelected
                      ? 'bg-primary/10 border-primary/30 ring-2 ring-primary/20'
                      : 'bg-card border-border hover:border-primary/30'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          'w-10 h-10 rounded-lg flex items-center justify-center',
                          isBuy
                            ? 'bg-success/20'
                            : isSell
                            ? 'bg-danger/20'
                            : 'bg-warning/20'
                        )}
                      >
                        <Icon
                          className={cn(
                            'w-5 h-5',
                            isBuy ? 'text-success' : isSell ? 'text-danger' : 'text-warning'
                          )}
                        />
                      </div>
                      <div>
                        <div className="font-semibold">{formatSymbol(signal.symbol)}</div>
                        <SignalBadge signal={signal.signal} />
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">{signal.confidence.toFixed(0)}%</div>
                      <div className="text-xs text-muted-foreground">confidence</div>
                    </div>
                  </div>
                </motion.button>
              );
            })}
            
            {filteredSignals?.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No signals match the selected filter
              </div>
            )}
          </div>

          {/* Detailed Signal View */}
          <div className="lg:col-span-2">
            {selectedSymbol && detailedSignal ? (
              <div className="space-y-4">
                <SignalDisplay signal={detailedSignal} />
                <div className="flex gap-2">
                  <Link href={`/analyze?symbol=${selectedSymbol}`} className="flex-1">
                    <Button variant="outline" className="w-full">
                      View Full Analysis
                    </Button>
                  </Link>
                  <Link href={`/predict?symbol=${selectedSymbol}`} className="flex-1">
                    <Button variant="outline" className="w-full">
                      View Prediction
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <Card className="h-full min-h-[400px] flex items-center justify-center">
                <CardContent className="text-center text-muted-foreground">
                  <Target className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p>Select a signal from the list to view details</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-success" />
              </div>
              <div>
                <div className="text-2xl font-bold text-success">
                  {signals?.filter((s) => s.signal.toLowerCase().includes('buy')).length || 0}
                </div>
                <div className="text-sm text-muted-foreground">Buy Signals</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-danger/20 flex items-center justify-center">
                <TrendingDown className="w-5 h-5 text-danger" />
              </div>
              <div>
                <div className="text-2xl font-bold text-danger">
                  {signals?.filter((s) => s.signal.toLowerCase().includes('sell')).length || 0}
                </div>
                <div className="text-sm text-muted-foreground">Sell Signals</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning/20 flex items-center justify-center">
                <Minus className="w-5 h-5 text-warning" />
              </div>
              <div>
                <div className="text-2xl font-bold text-warning">
                  {signals?.filter(
                    (s) =>
                      s.signal.toLowerCase().includes('hold') ||
                      s.signal.toLowerCase().includes('neutral')
                  ).length || 0}
                </div>
                <div className="text-sm text-muted-foreground">Hold Signals</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                <Target className="w-5 h-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold">
                  {signals
                    ? (signals.reduce((acc, s) => acc + s.confidence, 0) / signals.length).toFixed(
                        0
                      )
                    : 0}
                  %
                </div>
                <div className="text-sm text-muted-foreground">Avg Confidence</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
