'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface RiskGaugeProps {
  score: number; // 0-100
  level: string;
  size?: 'sm' | 'md' | 'lg';
}

export function RiskGauge({ score, level, size = 'md' }: RiskGaugeProps) {
  const normalizedScore = Math.min(100, Math.max(0, score));
  const angle = (normalizedScore / 100) * 180 - 90; // -90 to 90 degrees

  const colors = {
    very_low: { color: '#22c55e', label: 'Very Low' },
    low: { color: '#84cc16', label: 'Low' },
    moderate: { color: '#f59e0b', label: 'Moderate' },
    high: { color: '#f97316', label: 'High' },
    very_high: { color: '#ef4444', label: 'Very High' },
  };

  const levelConfig = colors[level.toLowerCase() as keyof typeof colors] || colors.moderate;

  const sizes = {
    sm: { width: 120, strokeWidth: 8, fontSize: 'text-lg' },
    md: { width: 180, strokeWidth: 12, fontSize: 'text-2xl' },
    lg: { width: 240, strokeWidth: 16, fontSize: 'text-4xl' },
  };

  const { width, strokeWidth, fontSize } = sizes[size];
  const radius = (width - strokeWidth) / 2;
  const circumference = Math.PI * radius;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width, height: width / 2 + 20 }}>
        <svg width={width} height={width / 2 + 20} className="overflow-visible">
          {/* Background arc */}
          <path
            d={`M ${strokeWidth / 2} ${width / 2} A ${radius} ${radius} 0 0 1 ${width - strokeWidth / 2} ${width / 2}`}
            fill="none"
            stroke="#27272a"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          
          {/* Colored arc */}
          <motion.path
            d={`M ${strokeWidth / 2} ${width / 2} A ${radius} ${radius} 0 0 1 ${width - strokeWidth / 2} ${width / 2}`}
            fill="none"
            stroke={levelConfig.color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: normalizedScore / 100 }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            style={{
              filter: `drop-shadow(0 0 8px ${levelConfig.color}50)`,
            }}
          />
          
          {/* Needle */}
          <motion.g
            initial={{ rotate: -90 }}
            animate={{ rotate: angle }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            style={{ transformOrigin: `${width / 2}px ${width / 2}px` }}
          >
            <line
              x1={width / 2}
              y1={width / 2}
              x2={width / 2}
              y2={strokeWidth + 10}
              stroke="#fafafa"
              strokeWidth={3}
              strokeLinecap="round"
            />
            <circle cx={width / 2} cy={width / 2} r={8} fill="#fafafa" />
          </motion.g>
        </svg>

        {/* Score display */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className={cn(fontSize, 'font-bold')}
            style={{ color: levelConfig.color }}
          >
            {normalizedScore.toFixed(0)}
          </motion.div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-2 px-3 py-1 rounded-full text-sm font-medium"
        style={{
          backgroundColor: `${levelConfig.color}20`,
          color: levelConfig.color,
        }}
      >
        {levelConfig.label} Risk
      </motion.div>
    </div>
  );
}

interface MetricBarProps {
  label: string;
  value: number;
  max?: number;
  format?: (v: number) => string;
  color?: 'success' | 'danger' | 'warning' | 'primary';
}

export function MetricBar({ label, value, max = 100, format, color = 'primary' }: MetricBarProps) {
  const percentage = Math.min(100, (value / max) * 100);
  
  const colors = {
    success: 'bg-success',
    danger: 'bg-danger',
    warning: 'bg-warning',
    primary: 'bg-primary',
  };

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{format ? format(value) : value}</span>
      </div>
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className={cn('h-full rounded-full', colors[color])}
        />
      </div>
    </div>
  );
}

