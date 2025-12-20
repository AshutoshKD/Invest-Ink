'use client';

import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn, formatCurrency, formatPercent } from '@/lib/utils';

interface StockPriceProps {
  price: number;
  change?: number;
  changePercent?: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showIcon?: boolean;
  currency?: string;
}

export function StockPrice({
  price,
  change = 0,
  changePercent = 0,
  size = 'md',
  showIcon = true,
  currency = '₹',
}: StockPriceProps) {
  const isPositive = change >= 0;
  const isNeutral = change === 0;

  const sizes = {
    sm: {
      price: 'text-lg font-semibold',
      change: 'text-xs',
      icon: 'w-3 h-3',
    },
    md: {
      price: 'text-2xl font-bold',
      change: 'text-sm',
      icon: 'w-4 h-4',
    },
    lg: {
      price: 'text-3xl font-bold',
      change: 'text-base',
      icon: 'w-5 h-5',
    },
    xl: {
      price: 'text-4xl font-bold',
      change: 'text-lg',
      icon: 'w-6 h-6',
    },
  };

  const Icon = isNeutral ? Minus : isPositive ? TrendingUp : TrendingDown;

  const formatWithCurrency = (value: number) => {
    return `${currency}${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="flex flex-col">
      <motion.span
        key={price}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(sizes[size].price, 'text-foreground')}
      >
        {formatWithCurrency(price)}
      </motion.span>
      <div
        className={cn(
          'flex items-center gap-1 mt-1',
          sizes[size].change,
          isPositive ? 'text-success' : isNeutral ? 'text-muted-foreground' : 'text-danger'
        )}
      >
        {showIcon && <Icon className={sizes[size].icon} />}
        <span>{formatWithCurrency(Math.abs(change))}</span>
        <span>({formatPercent(changePercent)})</span>
      </div>
    </div>
  );
}

interface MiniQuoteProps {
  symbol: string;
  name?: string;
  price: number;
  changePercent: number;
  currency?: string;
}

export function MiniQuote({ symbol, name, price, changePercent, currency = '$' }: MiniQuoteProps) {
  const isPositive = changePercent >= 0;
  const displaySymbol = symbol.replace('.NS', '').replace('.BO', '');

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={cn(
        'p-4 rounded-lg border transition-colors cursor-pointer',
        isPositive
          ? 'bg-success/5 border-success/20 hover:border-success/40'
          : 'bg-danger/5 border-danger/20 hover:border-danger/40'
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold text-foreground">{displaySymbol}</span>
        <span className={cn('text-sm font-medium', isPositive ? 'text-success' : 'text-danger')}>
          {formatPercent(changePercent)}
        </span>
      </div>
      <div className="text-lg font-bold text-foreground">{currency}{price.toLocaleString()}</div>
      {name && (
        <div className="text-xs text-muted-foreground truncate mt-1">{name}</div>
      )}
    </motion.div>
  );
}

