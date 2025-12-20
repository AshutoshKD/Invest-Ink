'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Briefcase,
  Plus,
  TrendingUp,
  TrendingDown,
  PieChart,
  BarChart2,
  DollarSign,
  Percent,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency, formatPercent, cn } from '@/lib/utils';

// Mock portfolio data
const mockPortfolio = {
  name: 'My Portfolio',
  totalValue: 127450.32,
  cashBalance: 15000,
  dailyChange: 2341.5,
  dailyChangePercent: 1.87,
  totalReturn: 27450.32,
  totalReturnPercent: 27.45,
  positions: [
    { symbol: 'AAPL', name: 'Apple Inc', quantity: 50, avgCost: 150.25, currentPrice: 173.67, value: 8683.5, change: 2.5 },
    { symbol: 'NVDA', name: 'NVIDIA Corp', quantity: 30, avgCost: 420.50, currentPrice: 487.99, value: 14639.7, change: 3.8 },
    { symbol: 'MSFT', name: 'Microsoft', quantity: 25, avgCost: 310.00, currentPrice: 378.50, value: 9462.5, change: -0.5 },
    { symbol: 'GOOGL', name: 'Alphabet Inc', quantity: 40, avgCost: 125.00, currentPrice: 141.80, value: 5672, change: 1.2 },
    { symbol: 'TSLA', name: 'Tesla Inc', quantity: 20, avgCost: 200.00, currentPrice: 248.50, value: 4970, change: -1.8 },
  ],
};

export default function PortfolioPage() {
  const [activeTab, setActiveTab] = useState<'positions' | 'performance'>('positions');

  const isPositiveDay = mockPortfolio.dailyChange >= 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Briefcase className="w-8 h-8 text-primary" />
            Portfolio Manager
          </h1>
          <p className="text-muted-foreground mt-1">
            Track and manage your investment portfolio
          </p>
        </div>

        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Add Position
        </Button>
      </div>

      {/* Portfolio Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="md:col-span-2" glow={isPositiveDay ? 'success' : 'danger'}>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Portfolio Value</p>
                <motion.h2
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-4xl font-bold"
                >
                  {formatCurrency(mockPortfolio.totalValue)}
                </motion.h2>
                <div
                  className={cn(
                    'flex items-center gap-2 mt-2',
                    isPositiveDay ? 'text-success' : 'text-danger'
                  )}
                >
                  {isPositiveDay ? (
                    <TrendingUp className="w-5 h-5" />
                  ) : (
                    <TrendingDown className="w-5 h-5" />
                  )}
                  <span className="text-lg font-semibold">
                    {formatCurrency(Math.abs(mockPortfolio.dailyChange))} (
                    {formatPercent(mockPortfolio.dailyChangePercent)})
                  </span>
                  <span className="text-sm text-muted-foreground">today</span>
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
              <p className="text-sm text-muted-foreground">Total Return</p>
              <Percent className="w-5 h-5 text-success" />
            </div>
            <div className="text-3xl font-bold text-success">
              {formatPercent(mockPortfolio.totalReturnPercent)}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {formatCurrency(mockPortfolio.totalReturn)} profit
            </p>
          </CardContent>
        </Card>

        <Card hover>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-muted-foreground">Cash Balance</p>
              <DollarSign className="w-5 h-5 text-primary" />
            </div>
            <div className="text-3xl font-bold">{formatCurrency(mockPortfolio.cashBalance)}</div>
            <p className="text-sm text-muted-foreground mt-1">
              {((mockPortfolio.cashBalance / mockPortfolio.totalValue) * 100).toFixed(1)}% of portfolio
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

      {/* Positions Table */}
      {activeTab === 'positions' && (
        <Card>
          <CardContent className="pt-6">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                      Symbol
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                      Quantity
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                      Avg Cost
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                      Current
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                      Value
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                      Day Change
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                      P&L
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {mockPortfolio.positions.map((position, i) => {
                    const pnl = (position.currentPrice - position.avgCost) * position.quantity;
                    const pnlPercent = ((position.currentPrice - position.avgCost) / position.avgCost) * 100;
                    return (
                      <motion.tr
                        key={position.symbol}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="border-b border-border/50 hover:bg-secondary/30 transition-colors"
                      >
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                              {position.symbol.slice(0, 2)}
                            </div>
                            <div>
                              <div className="font-semibold">{position.symbol}</div>
                              <div className="text-xs text-muted-foreground">{position.name}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-right font-mono">{position.quantity}</td>
                        <td className="py-4 px-4 text-right font-mono">
                          {formatCurrency(position.avgCost)}
                        </td>
                        <td className="py-4 px-4 text-right font-mono font-semibold">
                          {formatCurrency(position.currentPrice)}
                        </td>
                        <td className="py-4 px-4 text-right font-mono font-semibold">
                          {formatCurrency(position.value)}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <span
                            className={cn(
                              'font-medium',
                              position.change >= 0 ? 'text-success' : 'text-danger'
                            )}
                          >
                            {formatPercent(position.change)}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div
                            className={cn('font-semibold', pnl >= 0 ? 'text-success' : 'text-danger')}
                          >
                            {formatCurrency(pnl)}
                          </div>
                          <div
                            className={cn('text-xs', pnl >= 0 ? 'text-success' : 'text-danger')}
                          >
                            {formatPercent(pnlPercent)}
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Allocation View */}
      {activeTab === 'performance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Asset Allocation</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {mockPortfolio.positions.map((position, i) => {
                  const allocation = (position.value / mockPortfolio.totalValue) * 100;
                  const colors = ['bg-primary', 'bg-success', 'bg-purple-500', 'bg-warning', 'bg-danger'];
                  return (
                    <motion.div
                      key={position.symbol}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium">{position.symbol}</span>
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
                <div className="pt-4 mt-4 border-t border-border">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">Cash</span>
                    <span>
                      {((mockPortfolio.cashBalance / mockPortfolio.totalValue) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-3 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-muted-foreground rounded-full"
                      style={{
                        width: `${(mockPortfolio.cashBalance / mockPortfolio.totalValue) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sector Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { sector: 'Technology', allocation: 65, color: 'bg-primary' },
                  { sector: 'Consumer', allocation: 15, color: 'bg-success' },
                  { sector: 'Automotive', allocation: 8, color: 'bg-warning' },
                  { sector: 'Cash', allocation: 12, color: 'bg-muted-foreground' },
                ].map((item, i) => (
                  <motion.div
                    key={item.sector}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{item.sector}</span>
                      <span>{item.allocation}%</span>
                    </div>
                    <div className="h-3 bg-secondary rounded-full overflow-hidden">
                      <div
                        className={cn('h-full rounded-full', item.color)}
                        style={{ width: `${item.allocation}%` }}
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

