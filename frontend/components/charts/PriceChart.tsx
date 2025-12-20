'use client';

import { useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { motion } from 'framer-motion';
import { formatCurrency } from '@/lib/utils';

interface PriceChartProps {
  data: { date: string; price: number }[];
  height?: number;
  showGrid?: boolean;
  prediction?: {
    price: number;
    lower: number;
    upper: number;
  };
}

export function PriceChart({ data, height = 300, showGrid = true, prediction }: PriceChartProps) {
  const { minPrice, maxPrice, isPositive } = useMemo(() => {
    if (data.length === 0) return { minPrice: 0, maxPrice: 0, isPositive: true };
    
    const prices = data.map((d) => d.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const first = prices[0];
    const last = prices[prices.length - 1];
    
    return {
      minPrice: min * 0.995,
      maxPrice: max * 1.005,
      isPositive: last >= first,
    };
  }, [data]);

  const gradientColor = isPositive ? '#22c55e' : '#ef4444';

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-xl">
          <p className="text-xs text-muted-foreground mb-1">{label}</p>
          <p className="text-lg font-bold">{formatCurrency(payload[0].value)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full"
      style={{ height }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={gradientColor} stopOpacity={0.3} />
              <stop offset="100%" stopColor={gradientColor} stopOpacity={0} />
            </linearGradient>
          </defs>
          
          {showGrid && (
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#27272a"
              vertical={false}
            />
          )}
          
          <XAxis
            dataKey="date"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#71717a', fontSize: 12 }}
            dy={10}
          />
          
          <YAxis
            domain={[minPrice, maxPrice]}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#71717a', fontSize: 12 }}
            tickFormatter={(value) => formatCurrency(value)}
            dx={-10}
            width={80}
          />
          
          <Tooltip content={<CustomTooltip />} />
          
          {prediction && (
            <>
              <ReferenceLine
                y={prediction.price}
                stroke="#3b82f6"
                strokeDasharray="5 5"
                label={{
                  value: `Target: ${formatCurrency(prediction.price)}`,
                  fill: '#3b82f6',
                  fontSize: 12,
                }}
              />
            </>
          )}
          
          <Area
            type="monotone"
            dataKey="price"
            stroke={gradientColor}
            strokeWidth={2}
            fill="url(#priceGradient)"
            animationDuration={1500}
          />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
}

export function Sparkline({ data, width = 100, height = 30 }: SparklineProps) {
  if (data.length < 2) return null;

  const isPositive = data[data.length - 1] >= data[0];
  const color = isPositive ? '#22c55e' : '#ef4444';
  
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  
  const points = data
    .map((value, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((value - min) / range) * height;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

