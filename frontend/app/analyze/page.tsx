'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Search,
  TrendingUp,
  TrendingDown,
  Activity,
  BarChart3,
  FileText,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { StockPrice } from '@/components/ui/StockPrice';
import { SignalDisplay } from '@/components/ui/SignalDisplay';
import { formatPercent, cn } from '@/lib/utils';
import { formatPrice } from '@/lib/store';
import api from '@/lib/api';

type TabType = 'signal' | 'technical' | 'fundamental' | 'sentiment';

// Default Indian stock
const DEFAULT_SYMBOL = 'RELIANCE.NS';

export default function AnalyzePage() {
  const searchParams = useSearchParams();
  const urlSymbol = searchParams.get('symbol');
  
  const [symbol, setSymbol] = useState(urlSymbol || DEFAULT_SYMBOL);
  const [searchInput, setSearchInput] = useState(urlSymbol?.replace('.NS', '').replace('.BO', '') || 'RELIANCE');
  const [activeTab, setActiveTab] = useState<TabType>('signal');

  useEffect(() => {
    if (urlSymbol) {
      setSymbol(urlSymbol);
      setSearchInput(urlSymbol.replace('.NS', '').replace('.BO', ''));
    }
  }, [urlSymbol]);

  // Fetch quote
  const { data: quote, isLoading: quoteLoading, refetch: refetchQuote } = useQuery({
    queryKey: ['quote', symbol],
    queryFn: () => api.getQuote(symbol),
    enabled: !!symbol,
  });

  // Fetch signal
  const { data: signal, isLoading: signalLoading } = useQuery({
    queryKey: ['signal', symbol],
    queryFn: () => api.getSignal(symbol),
    enabled: !!symbol && activeTab === 'signal',
  });

  // Fetch technical analysis
  const { data: technical, isLoading: technicalLoading } = useQuery({
    queryKey: ['technical', symbol],
    queryFn: () => api.getTechnicalAnalysis(symbol),
    enabled: !!symbol && activeTab === 'technical',
  });

  // Fetch fundamental analysis
  const { data: fundamental, isLoading: fundamentalLoading } = useQuery({
    queryKey: ['fundamental', symbol],
    queryFn: () => api.getFundamentalAnalysis(symbol),
    enabled: !!symbol && activeTab === 'fundamental',
  });

  // Fetch sentiment
  const { data: sentiment, isLoading: sentimentLoading } = useQuery({
    queryKey: ['sentiment', symbol],
    queryFn: () => api.getSentimentAnalysis(symbol),
    enabled: !!symbol && activeTab === 'sentiment',
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      let newSymbol = searchInput.toUpperCase();
      // Add .NS suffix for NSE stocks if not present
      if (!newSymbol.includes('.')) {
        newSymbol = `${newSymbol}.NS`;
      }
      setSymbol(newSymbol);
    }
  };

  const tabs = [
    { id: 'signal' as TabType, label: 'Signal', icon: TrendingUp },
    { id: 'technical' as TabType, label: 'Technical', icon: BarChart3 },
    { id: 'fundamental' as TabType, label: 'Fundamental', icon: FileText },
    { id: 'sentiment' as TabType, label: 'Sentiment', icon: MessageSquare },
  ];

  const displaySymbol = symbol.replace('.NS', '').replace('.BO', '');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Stock Analyzer</h1>
          <p className="text-muted-foreground mt-1">
            Comprehensive analysis with AI-powered signals for NSE/BSE stocks
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
              placeholder="e.g., RELIANCE, TCS, INFY"
              className="w-48 h-10 pl-10 pr-4 bg-secondary rounded-lg border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-none text-sm"
            />
          </div>
          <Button type="submit">Analyze</Button>
        </form>
      </div>

      {/* Stock Header */}
      {quote && (
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary/20 to-blue-600/20 flex items-center justify-center text-2xl font-bold text-primary">
                  {displaySymbol.slice(0, 2)}
                </div>
                <div>
                  <h2 className="text-2xl font-bold">{displaySymbol}</h2>
                  <p className="text-muted-foreground">{quote.name}</p>
                </div>
              </div>
              <StockPrice
                price={quote.price}
                change={quote.change}
                changePercent={quote.change_percent}
                size="lg"
                currency="₹"
              />
              <Button variant="outline" size="sm" onClick={() => refetchQuote()}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>

            <div className="grid grid-cols-4 gap-4 mt-6 pt-6 border-t border-border">
              <div>
                <p className="text-sm text-muted-foreground">Volume</p>
                <p className="text-lg font-semibold">{quote.volume?.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Market Cap</p>
                <p className="text-lg font-semibold">
                  {quote.market_cap ? `₹${(quote.market_cap / 1e7).toFixed(2)} Cr` : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">P/E Ratio</p>
                <p className="text-lg font-semibold">
                  {quote.pe_ratio?.toFixed(2) || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Exchange</p>
                <p className="text-lg font-semibold">
                  {symbol.includes('.BO') ? 'BSE' : 'NSE'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border pb-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all',
              activeTab === tab.id
                ? 'bg-primary text-white'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {activeTab === 'signal' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {signalLoading ? (
              <Loading text="Generating signal..." className="col-span-2 py-20" />
            ) : signal ? (
              <>
                <SignalDisplay signal={signal} />
                <Card>
                  <CardHeader>
                    <CardTitle>Component Scores</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Technical (40%)</span>
                          <span className="font-medium">{signal.composite_score.toFixed(1)}</span>
                        </div>
                        <div className="h-2 bg-secondary rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all"
                            style={{ width: `${Math.max(0, Math.min(100, signal.confidence))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <div className="col-span-2 text-center py-20 text-muted-foreground">
                Enter a symbol to get trading signals
              </div>
            )}
          </div>
        )}

        {activeTab === 'technical' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {technicalLoading ? (
              <Loading text="Running technical analysis..." className="col-span-3 py-20" />
            ) : technical ? (
              <>
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle>Technical Indicators</CardTitle>
                    <Badge variant={technical.recommendation.includes('BUY') ? 'success' : technical.recommendation.includes('SELL') ? 'danger' : 'warning'}>
                      {technical.recommendation}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-secondary/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">Trend</p>
                        <p className="text-xl font-bold capitalize">{technical.trend.replace('_', ' ')}</p>
                      </div>
                      <div className="p-4 bg-secondary/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">Score</p>
                        <p className="text-xl font-bold">{technical.overall_score.toFixed(1)}</p>
                      </div>
                      <div className="p-4 bg-secondary/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">Confidence</p>
                        <p className="text-xl font-bold">{technical.confidence.toFixed(1)}%</p>
                      </div>
                      <div className="p-4 bg-secondary/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">Trend Strength</p>
                        <p className="text-xl font-bold">{technical.trend_strength.toFixed(1)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Key Levels</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Support</p>
                      {technical.support_levels.map((level, i) => (
                        <div key={i} className="flex justify-between py-1">
                          <span className="text-success">S{i + 1}</span>
                          <span className="font-mono">₹{level.toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Resistance</p>
                      {technical.resistance_levels.map((level, i) => (
                        <div key={i} className="flex justify-between py-1">
                          <span className="text-danger">R{i + 1}</span>
                          <span className="font-mono">₹{level.toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <div className="col-span-3 text-center py-20 text-muted-foreground">
                No technical data available
              </div>
            )}
          </div>
        )}

        {activeTab === 'fundamental' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {fundamentalLoading ? (
              <Loading text="Running fundamental analysis..." className="col-span-2 py-20" />
            ) : fundamental ? (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle>Ratings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-secondary/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">Valuation</p>
                        <p className="text-xl font-bold capitalize">{fundamental.valuation_rating.replace('_', ' ')}</p>
                      </div>
                      <div className="p-4 bg-secondary/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">Quality</p>
                        <p className="text-xl font-bold capitalize">{fundamental.quality_rating.replace('_', ' ')}</p>
                      </div>
                      <div className="p-4 bg-secondary/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">Financial Health</p>
                        <p className="text-xl font-bold capitalize">{fundamental.financial_health_rating.replace('_', ' ')}</p>
                      </div>
                      <div className="p-4 bg-secondary/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">Overall Score</p>
                        <p className="text-xl font-bold">{fundamental.overall_score.toFixed(1)}</p>
                      </div>
                    </div>
                    {fundamental.fair_value_estimate && (
                      <div className="mt-4 p-4 bg-primary/10 rounded-lg border border-primary/20">
                        <p className="text-sm text-muted-foreground">Fair Value Estimate</p>
                        <p className="text-2xl font-bold text-primary">
                          ₹{fundamental.fair_value_estimate.toLocaleString('en-IN')}
                        </p>
                        {fundamental.upside_potential && (
                          <p className={cn('text-sm', fundamental.upside_potential > 0 ? 'text-success' : 'text-danger')}>
                            {formatPercent(fundamental.upside_potential)} potential
                          </p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Strengths & Weaknesses</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm text-success font-medium mb-2">Strengths</p>
                      <ul className="space-y-1">
                        {fundamental.strengths.map((s, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                            <span className="text-success">✓</span> {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-sm text-danger font-medium mb-2">Weaknesses</p>
                      <ul className="space-y-1">
                        {fundamental.weaknesses.map((w, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                            <span className="text-danger">✗</span> {w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <div className="col-span-2 text-center py-20 text-muted-foreground">
                No fundamental data available
              </div>
            )}
          </div>
        )}

        {activeTab === 'sentiment' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {sentimentLoading ? (
              <Loading text="Analyzing sentiment..." className="col-span-2 py-20" />
            ) : sentiment ? (
              <>
                <Card glow={sentiment.overall_score > 20 ? 'success' : sentiment.overall_score < -20 ? 'danger' : undefined}>
                  <CardHeader>
                    <CardTitle>Market Sentiment</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-6">
                      <div className={cn(
                        'text-5xl font-bold mb-2',
                        sentiment.overall_score > 20 ? 'text-success' : sentiment.overall_score < -20 ? 'text-danger' : 'text-warning'
                      )}>
                        {sentiment.overall_sentiment?.toUpperCase().replace('_', ' ')}
                      </div>
                      <div className="text-2xl font-semibold">
                        Score: {sentiment.overall_score?.toFixed(1)}
                      </div>
                      <div className="text-muted-foreground mt-2">
                        Confidence: {sentiment.confidence?.toFixed(1)}%
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Sentiment Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-4 bg-secondary/50 rounded-lg">
                      <p className="text-sm text-muted-foreground">News Sentiment</p>
                      <p className="text-xl font-bold">{sentiment.news_sentiment?.toFixed(1)}</p>
                    </div>
                    <div className="p-4 bg-secondary/50 rounded-lg">
                      <p className="text-sm text-muted-foreground">Market Sentiment</p>
                      <p className="text-xl font-bold">{sentiment.market_sentiment?.toFixed(1)}</p>
                    </div>
                    <div className="p-4 bg-secondary/50 rounded-lg">
                      <p className="text-sm text-muted-foreground">Trend</p>
                      <p className="text-xl font-bold capitalize">{sentiment.sentiment_trend}</p>
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <div className="col-span-2 text-center py-20 text-muted-foreground">
                No sentiment data available
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
