'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  ScanLine,
  TrendingUp,
  DollarSign,
  Activity,
  Zap,
  Filter,
  ArrowUpDown,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, SignalBadge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { formatPercent, cn } from '@/lib/utils';
import api from '@/lib/api';

const scanTypes = [
  { id: 'momentum', label: 'Momentum', icon: Zap, description: 'Strong upward price momentum' },
  { id: 'value', label: 'Value', icon: DollarSign, description: 'Undervalued opportunities' },
  { id: 'oversold', label: 'Oversold', icon: TrendingUp, description: 'Technical bounce candidates' },
  { id: 'quality', label: 'Quality', icon: Activity, description: 'High-quality businesses' },
];

export default function ScannerPage() {
  const [selectedType, setSelectedType] = useState('momentum');
  const [maxResults, setMaxResults] = useState(10);

  const { data: scanResults, isLoading, refetch } = useQuery({
    queryKey: ['scan', selectedType, maxResults],
    queryFn: () => api.scan(selectedType, maxResults),
  });

  const formatSymbol = (symbol: string) => symbol.replace('.NS', '').replace('.BO', '');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <ScanLine className="w-8 h-8 text-primary" />
            🇮🇳 Market Scanner
          </h1>
          <p className="text-muted-foreground mt-1">
            Find NSE/BSE trading opportunities matching your strategy
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={maxResults}
            onChange={(e) => setMaxResults(Number(e.target.value))}
            className="h-10 px-3 bg-secondary rounded-lg border border-border text-sm"
          >
            <option value={5}>5 results</option>
            <option value={10}>10 results</option>
            <option value={20}>20 results</option>
            <option value={50}>50 results</option>
          </select>
          <Button onClick={() => refetch()} loading={isLoading}>
            <ScanLine className="w-4 h-4 mr-2" />
            Scan Now
          </Button>
        </div>
      </div>

      {/* Scan Types */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {scanTypes.map((type) => (
          <motion.button
            key={type.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setSelectedType(type.id)}
            className={cn(
              'p-4 rounded-xl border text-left transition-all',
              selectedType === type.id
                ? 'bg-primary/10 border-primary/30 ring-2 ring-primary/20'
                : 'bg-card border-border hover:border-primary/30'
            )}
          >
            <div className="flex items-center gap-3 mb-2">
              <div
                className={cn(
                  'w-10 h-10 rounded-lg flex items-center justify-center',
                  selectedType === type.id ? 'bg-primary/20' : 'bg-secondary'
                )}
              >
                <type.icon
                  className={cn(
                    'w-5 h-5',
                    selectedType === type.id ? 'text-primary' : 'text-muted-foreground'
                  )}
                />
              </div>
              <span className="font-semibold">{type.label}</span>
            </div>
            <p className="text-xs text-muted-foreground">{type.description}</p>
          </motion.button>
        ))}
      </div>

      {/* Results */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Scan Results
            {scanResults && (
              <Badge variant="outline" className="ml-2">
                {scanResults.matches_found} matches
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Loading text={`Scanning Indian market for ${selectedType} stocks...`} className="py-20" />
          ) : scanResults?.results.length ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                      Symbol
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                      Name
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                      <div className="flex items-center justify-end gap-1">
                        Price <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                      Change
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                      Score
                    </th>
                    <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">
                      Signal
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {scanResults.results.map((result, i) => (
                    <motion.tr
                      key={result.symbol}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="border-b border-border/50 hover:bg-secondary/30 transition-colors"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                            {formatSymbol(result.symbol).slice(0, 2)}
                          </div>
                          <span className="font-semibold">{formatSymbol(result.symbol)}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-muted-foreground">
                        {result.name?.slice(0, 25) || '-'}
                      </td>
                      <td className="py-4 px-4 text-right font-mono font-semibold">
                        ₹{result.price.toLocaleString('en-IN')}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <span
                          className={cn(
                            'font-medium',
                            result.change_pct >= 0 ? 'text-success' : 'text-danger'
                          )}
                        >
                          {formatPercent(result.change_pct)}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right font-semibold">
                        {result.overall_score.toFixed(1)}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <SignalBadge signal={result.signal} />
                      </td>
                      <td className="py-4 px-4 text-right">
                        <Link href={`/analyze?symbol=${result.symbol}`}>
                          <Button variant="outline" size="sm">
                            Analyze
                          </Button>
                        </Link>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-20 text-muted-foreground">
              No stocks found matching the criteria. Try a different scan type.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
