'use client';

import { motion } from 'framer-motion';
import { Target, TrendingUp, TrendingDown, Minus, Shield, AlertTriangle } from 'lucide-react';
import { cn, formatCurrency, formatPercent } from '@/lib/utils';
import { Signal } from '@/lib/api';

interface SignalDisplayProps {
  signal: Signal;
  compact?: boolean;
}

export function SignalDisplay({ signal, compact = false }: SignalDisplayProps) {
  const signalType = signal.signal.toUpperCase();
  const isBuy = signalType.includes('BUY');
  const isSell = signalType.includes('SELL');
  const isStrong = signalType.includes('STRONG');

  const colors = isBuy
    ? { bg: 'from-success/20 to-success/5', border: 'border-success/30', text: 'text-success' }
    : isSell
    ? { bg: 'from-danger/20 to-danger/5', border: 'border-danger/30', text: 'text-danger' }
    : { bg: 'from-warning/20 to-warning/5', border: 'border-warning/30', text: 'text-warning' };

  const Icon = isBuy ? TrendingUp : isSell ? TrendingDown : Minus;

  if (compact) {
    return (
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={cn(
          'flex items-center gap-3 p-4 rounded-xl border bg-gradient-to-r',
          colors.bg,
          colors.border
        )}
      >
        <div className={cn('p-2 rounded-lg', isBuy ? 'bg-success/20' : isSell ? 'bg-danger/20' : 'bg-warning/20')}>
          <Icon className={cn('w-5 h-5', colors.text)} />
        </div>
        <div>
          <div className={cn('text-xl font-bold', colors.text)}>{signal.signal}</div>
          <div className="text-sm text-muted-foreground">
            Confidence: {signal.confidence.toFixed(1)}%
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        'relative overflow-hidden rounded-2xl border p-6 bg-gradient-to-br',
        colors.bg,
        colors.border
      )}
    >
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
        <Icon className="w-full h-full" />
      </div>

      {/* Signal Type */}
      <div className="flex items-center gap-4 mb-6">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
          className={cn(
            'p-4 rounded-xl',
            isBuy ? 'bg-success/20' : isSell ? 'bg-danger/20' : 'bg-warning/20'
          )}
        >
          <Target className={cn('w-8 h-8', colors.text)} />
        </motion.div>
        <div>
          <div className={cn('text-3xl font-bold', colors.text)}>{signal.signal}</div>
          <div className="flex items-center gap-2 mt-1">
            <div className="text-sm text-muted-foreground">Confidence</div>
            <div className="flex-1 h-2 bg-secondary rounded-full w-24 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${signal.confidence}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className={cn('h-full rounded-full', isBuy ? 'bg-success' : isSell ? 'bg-danger' : 'bg-warning')}
              />
            </div>
            <span className="text-sm font-medium">{signal.confidence.toFixed(1)}%</span>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="p-3 rounded-lg bg-card/50">
          <div className="text-xs text-muted-foreground mb-1">Target Price</div>
          <div className="text-lg font-semibold text-success">
            {signal.target_price ? `₹${signal.target_price.toLocaleString('en-IN')}` : 'N/A'}
          </div>
        </div>
        <div className="p-3 rounded-lg bg-card/50">
          <div className="text-xs text-muted-foreground mb-1">Stop Loss</div>
          <div className="text-lg font-semibold text-danger">
            {signal.stop_loss ? `₹${signal.stop_loss.toLocaleString('en-IN')}` : 'N/A'}
          </div>
        </div>
        <div className="p-3 rounded-lg bg-card/50">
          <div className="text-xs text-muted-foreground mb-1">Upside</div>
          <div className="text-lg font-semibold text-success">
            {signal.upside_potential ? formatPercent(signal.upside_potential) : 'N/A'}
          </div>
        </div>
        <div className="p-3 rounded-lg bg-card/50">
          <div className="text-xs text-muted-foreground mb-1">Risk/Reward</div>
          <div className="text-lg font-semibold">
            {signal.risk_reward_ratio ? signal.risk_reward_ratio.toFixed(2) : 'N/A'}
          </div>
        </div>
      </div>

      {/* Reasons */}
      <div className="grid grid-cols-2 gap-4">
        {signal.bullish_reasons.length > 0 && (
          <div>
            <div className="flex items-center gap-2 text-success text-sm font-medium mb-2">
              <TrendingUp className="w-4 h-4" />
              Bullish Factors
            </div>
            <ul className="space-y-1">
              {signal.bullish_reasons.slice(0, 3).map((reason, i) => (
                <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                  <span className="text-success mt-1">•</span>
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        )}
        {signal.bearish_reasons.length > 0 && (
          <div>
            <div className="flex items-center gap-2 text-danger text-sm font-medium mb-2">
              <TrendingDown className="w-4 h-4" />
              Bearish Factors
            </div>
            <ul className="space-y-1">
              {signal.bearish_reasons.slice(0, 3).map((reason, i) => (
                <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                  <span className="text-danger mt-1">•</span>
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Position Size */}
      <div className="mt-4 pt-4 border-t border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Shield className="w-4 h-4" />
          Suggested Position Size
        </div>
        <div className="font-semibold">{signal.position_size_suggestion.toFixed(1)}% of portfolio</div>
      </div>
    </motion.div>
  );
}

