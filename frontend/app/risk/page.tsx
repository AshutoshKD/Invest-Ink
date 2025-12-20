'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Shield,
  Search,
  Activity,
  TrendingDown,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { RiskGauge, MetricBar } from '@/components/ui/RiskGauge';
import { formatPercent, cn } from '@/lib/utils';
import api from '@/lib/api';

// Default Indian stock
const DEFAULT_SYMBOL = 'RELIANCE.NS';

export default function RiskPage() {
  const [symbol, setSymbol] = useState(DEFAULT_SYMBOL);
  const [searchInput, setSearchInput] = useState('RELIANCE');

  const { data: risk, isLoading } = useQuery({
    queryKey: ['risk', symbol],
    queryFn: () => api.getRiskAssessment(symbol),
    enabled: !!symbol,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      let newSymbol = searchInput.toUpperCase();
      if (!newSymbol.includes('.')) {
        newSymbol = `${newSymbol}.NS`;
      }
      setSymbol(newSymbol);
    }
  };

  const displaySymbol = symbol.replace('.NS', '').replace('.BO', '');

  const getRiskColor = (level: string) => {
    const l = level.toLowerCase();
    if (l === 'very_low' || l === 'low') return 'success';
    if (l === 'moderate') return 'warning';
    return 'danger';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Shield className="w-8 h-8 text-warning" />
            Risk Center
          </h1>
          <p className="text-muted-foreground mt-1">
            Comprehensive risk analysis for NSE/BSE stocks
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
              placeholder="e.g., RELIANCE, TCS"
              className="w-48 h-10 pl-10 pr-4 bg-secondary rounded-lg border border-border focus:border-primary outline-none text-sm"
            />
          </div>
          <Button type="submit">Assess Risk</Button>
        </form>
      </div>

      {isLoading ? (
        <Loading text="Analyzing risk metrics..." className="py-20" />
      ) : risk ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Risk Gauge */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-center">{displaySymbol} Risk</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center pb-8">
              <RiskGauge
                score={risk.overall_risk_score}
                level={risk.overall_risk_level}
                size="lg"
              />
              <div className="mt-6 text-center">
                <p className="text-sm text-muted-foreground mb-2">Suitable for investors:</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {risk.suitable_for.map((profile) => (
                    <Badge key={profile} variant="outline">
                      {profile}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Risk Metrics */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Risk Metrics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-6">
                  <MetricBar
                    label="Volatility (30d)"
                    value={risk.volatility_30d}
                    max={50}
                    format={(v) => `${v.toFixed(1)}%`}
                    color={risk.volatility_30d < 20 ? 'success' : risk.volatility_30d < 35 ? 'warning' : 'danger'}
                  />
                  <MetricBar
                    label="Beta"
                    value={risk.beta}
                    max={2}
                    format={(v) => v.toFixed(2)}
                    color={risk.beta < 0.8 ? 'success' : risk.beta < 1.2 ? 'warning' : 'danger'}
                  />
                  <MetricBar
                    label="Max Drawdown (1Y)"
                    value={Math.abs(risk.max_drawdown_1y)}
                    max={50}
                    format={(v) => `${v.toFixed(1)}%`}
                    color={Math.abs(risk.max_drawdown_1y) < 15 ? 'success' : Math.abs(risk.max_drawdown_1y) < 30 ? 'warning' : 'danger'}
                  />
                </div>
                <div className="space-y-6">
                  <MetricBar
                    label="VaR (95% Daily)"
                    value={risk.var_95_daily}
                    max={10}
                    format={(v) => `${v.toFixed(2)}%`}
                    color={risk.var_95_daily < 2 ? 'success' : risk.var_95_daily < 4 ? 'warning' : 'danger'}
                  />
                  <MetricBar
                    label="Sharpe Ratio"
                    value={Math.max(0, risk.sharpe_ratio + 1)}
                    max={3}
                    format={() => risk.sharpe_ratio.toFixed(2)}
                    color={risk.sharpe_ratio > 1 ? 'success' : risk.sharpe_ratio > 0 ? 'warning' : 'danger'}
                  />
                  <div className="p-4 bg-secondary/50 rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">Risk Score</p>
                    <p className="text-2xl font-bold">{risk.overall_risk_score.toFixed(0)}/100</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Warnings */}
          {risk.warnings.length > 0 && (
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-warning">
                  <AlertTriangle className="w-5 h-5" />
                  Risk Warnings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {risk.warnings.map((warning, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="flex items-start gap-3 p-3 bg-warning/10 border border-warning/20 rounded-lg"
                    >
                      <AlertCircle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{warning}</span>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recommendations */}
          {risk.recommendations.length > 0 && (
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-success">
                  <CheckCircle className="w-5 h-5" />
                  Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {risk.recommendations.map((rec, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="flex items-start gap-2 text-sm"
                    >
                      <span className="text-success">✓</span>
                      {rec}
                    </motion.li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Risk Explanation */}
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Understanding Risk Metrics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-4 bg-secondary/30 rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-primary" />
                    Volatility
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Measures price fluctuation. Higher volatility = more risk but also more potential reward.
                  </p>
                </div>
                <div className="p-4 bg-secondary/30 rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-danger" />
                    VaR (Value at Risk)
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Maximum expected loss in a single day with 95% confidence. 2.5% VaR means you could lose up to 2.5% in a bad day.
                  </p>
                </div>
                <div className="p-4 bg-secondary/30 rounded-lg">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-success" />
                    Sharpe Ratio
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Risk-adjusted return. Higher is better. Above 1.0 is good, above 2.0 is excellent.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="py-20 text-center text-muted-foreground">
            Enter an NSE/BSE stock symbol to analyze its risk profile
          </CardContent>
        </Card>
      )}
    </div>
  );
}
