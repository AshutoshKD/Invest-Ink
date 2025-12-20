'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Rocket,
  Shield,
  TrendingUp,
  Zap,
  Check,
  Activity,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { formatIndianNumber } from '@/lib/store';
import { formatPercent, cn } from '@/lib/utils';
import api from '@/lib/api';

const riskIcons = {
  conservative: Shield,
  moderate: Activity,
  aggressive: Zap,
};

const riskColors = {
  conservative: {
    bg: 'from-green-500/10 to-emerald-500/10',
    border: 'border-green-500/30',
    icon: 'text-green-500',
    badge: 'success' as const,
  },
  moderate: {
    bg: 'from-yellow-500/10 to-orange-500/10',
    border: 'border-yellow-500/30',
    icon: 'text-yellow-500',
    badge: 'warning' as const,
  },
  aggressive: {
    bg: 'from-red-500/10 to-pink-500/10',
    border: 'border-red-500/30',
    icon: 'text-red-500',
    badge: 'danger' as const,
  },
};

export default function StarterPage() {
  const { data: portfolios, isLoading } = useQuery({
    queryKey: ['starter-portfolios'],
    queryFn: () => api.getStarterPortfolios(),
  });

  const formatSymbol = (symbol: string) => symbol.replace('.NS', '').replace('.BO', '');

  if (isLoading) {
    return <Loading text="Loading starter portfolios..." className="py-20" />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Rocket className="w-8 h-8 text-primary" />
            Starter Portfolios
          </h1>
          <p className="text-muted-foreground mt-1">
            Pre-built 🇮🇳 NSE/BSE portfolios optimized for different risk profiles
          </p>
        </div>
      </div>

      {/* Portfolio Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {portfolios &&
          Object.entries(portfolios).map(([key, portfolio], index) => {
            const riskLevel = key as keyof typeof riskColors;
            const colors = riskColors[riskLevel] || riskColors.moderate;
            const Icon = riskIcons[riskLevel] || Activity;

            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card
                  className={cn('h-full bg-gradient-to-br', colors.bg, colors.border)}
                  hover
                >
                  <CardContent className="pt-6">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'w-12 h-12 rounded-xl flex items-center justify-center',
                            `bg-${riskLevel === 'conservative' ? 'green' : riskLevel === 'moderate' ? 'yellow' : 'red'}-500/20`
                          )}
                        >
                          <Icon className={cn('w-6 h-6', colors.icon)} />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold">{portfolio.name}</h3>
                          <Badge variant={colors.badge} size="sm">
                            {key.charAt(0).toUpperCase() + key.slice(1)}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground mb-6">{portfolio.description}</p>

                    {/* Metrics */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="p-3 bg-card/50 rounded-lg">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                          <TrendingUp className="w-3 h-3" />
                          Expected Return
                        </div>
                        <div className="text-lg font-bold text-success">
                          {formatPercent(portfolio.expected_return)}
                        </div>
                      </div>
                      <div className="p-3 bg-card/50 rounded-lg">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                          <Activity className="w-3 h-3" />
                          Volatility
                        </div>
                        <div className="text-lg font-bold">
                          {portfolio.expected_volatility.toFixed(1)}%
                        </div>
                      </div>
                      <div className="p-3 bg-card/50 rounded-lg">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                          Sharpe Ratio
                        </div>
                        <div className="text-lg font-bold">{portfolio.expected_sharpe.toFixed(2)}</div>
                      </div>
                      <div className="p-3 bg-card/50 rounded-lg">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                          Min Investment
                        </div>
                        <div className="text-lg font-bold">
                          {formatIndianNumber(portfolio.min_investment)}
                        </div>
                      </div>
                    </div>

                    {/* Allocation */}
                    <div className="mb-6">
                      <h4 className="text-sm font-medium mb-3">Allocation</h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {Object.entries(portfolio.allocation)
                          .filter(([symbol]) => symbol !== 'CASH')
                          .sort(([, a], [, b]) => b - a)
                          .slice(0, 8)
                          .map(([symbol, allocation]) => (
                            <div key={symbol} className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                                  {formatSymbol(symbol).slice(0, 2)}
                                </div>
                                <span>{formatSymbol(symbol)}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="w-16 h-1.5 bg-secondary rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-primary rounded-full"
                                    style={{ width: `${allocation}%` }}
                                  />
                                </div>
                                <span className="text-muted-foreground w-10 text-right">
                                  {allocation.toFixed(0)}%
                                </span>
                              </div>
                            </div>
                          ))}
                        {Object.keys(portfolio.allocation).length > 8 && (
                          <p className="text-xs text-muted-foreground text-center py-1">
                            +{Object.keys(portfolio.allocation).length - 8} more stocks
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Rationale */}
                    <div className="mb-6">
                      <h4 className="text-sm font-medium mb-2">Why This Works</h4>
                      <ul className="space-y-1">
                        {portfolio.rationale.slice(0, 3).map((reason, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2 text-xs text-muted-foreground"
                          >
                            <Check className="w-3 h-3 text-success mt-0.5 flex-shrink-0" />
                            {reason}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Button className="w-full" variant={key === 'moderate' ? 'default' : 'secondary'}>
                      Create This Portfolio
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
      </div>

      {/* Comparison Table */}
      <Card>
        <CardHeader>
          <CardTitle>Portfolio Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Metric
                  </th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-green-500">
                    Conservative
                  </th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-yellow-500">
                    Moderate
                  </th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-red-500">
                    Aggressive
                  </th>
                </tr>
              </thead>
              <tbody>
                {portfolios && (
                  <>
                    <tr className="border-b border-border/50">
                      <td className="py-3 px-4 text-sm">Expected Return</td>
                      {['conservative', 'moderate', 'aggressive'].map((key) => (
                        <td key={key} className="py-3 px-4 text-center font-semibold text-success">
                          {formatPercent(
                            portfolios[key as keyof typeof portfolios]?.expected_return || 0
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b border-border/50">
                      <td className="py-3 px-4 text-sm">Volatility</td>
                      {['conservative', 'moderate', 'aggressive'].map((key) => (
                        <td key={key} className="py-3 px-4 text-center font-semibold">
                          {(
                            portfolios[key as keyof typeof portfolios]?.expected_volatility || 0
                          ).toFixed(1)}
                          %
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b border-border/50">
                      <td className="py-3 px-4 text-sm">Sharpe Ratio</td>
                      {['conservative', 'moderate', 'aggressive'].map((key) => (
                        <td key={key} className="py-3 px-4 text-center font-semibold">
                          {(
                            portfolios[key as keyof typeof portfolios]?.expected_sharpe || 0
                          ).toFixed(2)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-4 text-sm">Min Investment</td>
                      {['conservative', 'moderate', 'aggressive'].map((key) => (
                        <td key={key} className="py-3 px-4 text-center font-semibold">
                          {formatIndianNumber(
                            portfolios[key as keyof typeof portfolios]?.min_investment || 0
                          )}
                        </td>
                      ))}
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Disclaimer */}
      <Card className="border-warning/30 bg-warning/5">
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">
            <strong className="text-warning">Disclaimer:</strong> These portfolios are for educational
            purposes only and do not constitute financial advice. Past performance is not indicative
            of future results. Please consult a SEBI-registered financial advisor before making
            investment decisions. All investments are subject to market risk.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
