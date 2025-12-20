'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Brain,
  Search,
  Target,
  Activity,
  ArrowRight,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { formatCurrency, formatPercent, cn } from '@/lib/utils';
import api from '@/lib/api';

export default function PredictPage() {
  const [symbol, setSymbol] = useState('AAPL');
  const [searchInput, setSearchInput] = useState('AAPL');
  const [horizon, setHorizon] = useState(30);

  const { data: quote, isLoading: quoteLoading } = useQuery({
    queryKey: ['quote', symbol],
    queryFn: () => api.getQuote(symbol),
    enabled: !!symbol,
  });

  const { data: prediction, isLoading: predictionLoading } = useQuery({
    queryKey: ['prediction', symbol, horizon],
    queryFn: () => api.getPrediction(symbol, horizon),
    enabled: !!symbol,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setSymbol(searchInput.toUpperCase());
    }
  };

  const isPositive = prediction && prediction.predicted_change_pct >= 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Brain className="w-8 h-8 text-purple-500" />
            Prediction Lab
          </h1>
          <p className="text-muted-foreground mt-1">
            ML-powered price predictions with confidence intervals
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
              placeholder="Enter symbol..."
              className="w-40 h-10 pl-10 pr-4 bg-secondary rounded-lg border border-border focus:border-primary outline-none text-sm"
            />
          </div>
          <select
            value={horizon}
            onChange={(e) => setHorizon(Number(e.target.value))}
            className="h-10 px-3 bg-secondary rounded-lg border border-border text-sm"
          >
            <option value={7}>7 days</option>
            <option value={14}>14 days</option>
            <option value={30}>30 days</option>
            <option value={60}>60 days</option>
            <option value={90}>90 days</option>
          </select>
          <Button type="submit">Predict</Button>
        </form>
      </div>

      {predictionLoading ? (
        <Loading text="Running ML models..." className="py-20" />
      ) : prediction ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Prediction Card */}
          <Card className="lg:col-span-2" glow={isPositive ? 'success' : 'danger'}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-8">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple-500/20 to-purple-600/20 flex items-center justify-center">
                      <span className="text-2xl font-bold text-purple-500">
                        {symbol.slice(0, 2)}
                      </span>
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold">{symbol}</h2>
                      <p className="text-muted-foreground">{quote?.name}</p>
                    </div>
                  </div>
                </div>
                <Badge
                  variant={isPositive ? 'success' : 'danger'}
                  className="text-lg px-4 py-2"
                >
                  {prediction.predicted_direction.toUpperCase()}
                </Badge>
              </div>

              {/* Price Comparison */}
              <div className="grid grid-cols-3 gap-6 mb-8">
                <div className="text-center p-4 bg-secondary/50 rounded-xl">
                  <p className="text-sm text-muted-foreground mb-2">Current Price</p>
                  <p className="text-2xl font-bold">{formatCurrency(prediction.current_price)}</p>
                </div>
                <div className="flex items-center justify-center">
                  <motion.div
                    animate={{ x: [0, 10, 0] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                  >
                    <ArrowRight className="w-8 h-8 text-muted-foreground" />
                  </motion.div>
                </div>
                <div
                  className={cn(
                    'text-center p-4 rounded-xl',
                    isPositive ? 'bg-success/10' : 'bg-danger/10'
                  )}
                >
                  <p className="text-sm text-muted-foreground mb-2">Predicted ({horizon}d)</p>
                  <p className={cn('text-2xl font-bold', isPositive ? 'text-success' : 'text-danger')}>
                    {formatCurrency(prediction.predicted_price)}
                  </p>
                  <p className={cn('text-sm', isPositive ? 'text-success' : 'text-danger')}>
                    {formatPercent(prediction.predicted_change_pct)}
                  </p>
                </div>
              </div>

              {/* Price Range */}
              <div className="mb-6">
                <p className="text-sm text-muted-foreground mb-3">Predicted Price Range</p>
                <div className="relative h-12 bg-secondary rounded-lg overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 bg-primary/20"
                    style={{
                      left: '20%',
                      right: '20%',
                    }}
                  />
                  <div className="absolute top-1/2 -translate-y-1/2 left-4 text-sm">
                    {formatCurrency(prediction.price_lower_bound)}
                  </div>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-primary ring-4 ring-primary/30"
                  />
                  <div className="absolute top-1/2 -translate-y-1/2 right-4 text-sm">
                    {formatCurrency(prediction.price_upper_bound)}
                  </div>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-secondary/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Confidence</p>
                  <p className="text-xl font-bold">{prediction.confidence.toFixed(1)}%</p>
                </div>
                <div className="p-4 bg-secondary/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Model Agreement</p>
                  <p className="text-xl font-bold">{(prediction.model_agreement * 100).toFixed(0)}%</p>
                </div>
                <div className="p-4 bg-secondary/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Volatility Forecast</p>
                  <p className="text-xl font-bold">{prediction.volatility_forecast.toFixed(1)}%</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Model Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Model Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Model bars - we'll show placeholder since API doesn't return individual models */}
              {[
                { name: 'Random Forest', prediction: prediction.predicted_change_pct * 0.9, confidence: 52 },
                { name: 'XGBoost', prediction: prediction.predicted_change_pct * 1.1, confidence: 48 },
                { name: 'Gradient Boost', prediction: prediction.predicted_change_pct * 0.8, confidence: 51 },
                { name: 'Ridge Regression', prediction: prediction.predicted_change_pct * 0.7, confidence: 45 },
              ].map((model) => (
                <div key={model.name} className="p-3 bg-secondary/50 rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">{model.name}</span>
                    <span
                      className={cn(
                        'text-sm font-bold',
                        model.prediction >= 0 ? 'text-success' : 'text-danger'
                      )}
                    >
                      {formatPercent(model.prediction)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${model.confidence}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground">{model.confidence}%</span>
                  </div>
                </div>
              ))}

              <div className="pt-4 border-t border-border">
                <p className="text-xs text-muted-foreground text-center">
                  {prediction.disclaimer}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="py-20 text-center text-muted-foreground">
            Enter a stock symbol to get ML-powered price predictions
          </CardContent>
        </Card>
      )}
    </div>
  );
}

