'use client';

import { motion } from 'framer-motion';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';

export function MarketSelector() {
  const { market, setMarket } = useAppStore();

  return (
    <div className="flex items-center bg-secondary rounded-lg p-1">
      <button
        onClick={() => setMarket('IN')}
        className={cn(
          'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
          market === 'IN'
            ? 'bg-primary text-white'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <span>🇮🇳</span>
        <span>India</span>
      </button>
      <button
        onClick={() => setMarket('US')}
        className={cn(
          'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
          market === 'US'
            ? 'bg-primary text-white'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <span>🇺🇸</span>
        <span>US</span>
      </button>
    </div>
  );
}

