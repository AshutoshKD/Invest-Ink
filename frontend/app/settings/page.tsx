'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { motion } from 'framer-motion';
import {
  Settings,
  Bell,
  Shield,
  Palette,
  Database,
  Save,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const { data: session } = useSession();
  const [saved, setSaved] = useState(false);
  
  // Settings state
  const [settings, setSettings] = useState({
    // Display
    currency: 'INR',
    numberFormat: 'indian', // indian (lakhs/crores) or international
    
    // Notifications
    priceAlerts: true,
    signalAlerts: true,
    portfolioAlerts: true,
    emailNotifications: false,
    
    // Analysis
    defaultHorizon: 30,
    riskTolerance: 'moderate',
    
    // Data
    autoRefresh: true,
    refreshInterval: 60,
  });

  const handleSave = () => {
    // In a real app, save to backend
    localStorage.setItem('invest-ink-settings', JSON.stringify(settings));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const updateSetting = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Settings className="w-8 h-8 text-primary" />
            Settings
          </h1>
          <p className="text-muted-foreground mt-1">
            Customize your Invest-Ink experience
          </p>
        </div>
        <Button onClick={handleSave}>
          {saved ? (
            <>
              <Check className="w-4 h-4 mr-2" />
              Saved!
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>

      {/* Display Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="w-5 h-5" />
            Display Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Currency Display</p>
              <p className="text-sm text-muted-foreground">
                Currency symbol for prices
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="success">₹ INR</Badge>
              <span className="text-sm text-muted-foreground">Indian Rupee</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Number Format</p>
              <p className="text-sm text-muted-foreground">
                How large numbers are displayed
              </p>
            </div>
            <select
              value={settings.numberFormat}
              onChange={(e) => updateSetting('numberFormat', e.target.value)}
              className="h-10 px-3 bg-secondary rounded-lg border border-border text-sm"
            >
              <option value="indian">Indian (Lakhs, Crores)</option>
              <option value="international">International (M, B)</option>
            </select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Market</p>
              <p className="text-sm text-muted-foreground">
                Active market for analysis
              </p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500/10 to-green-500/10 rounded-lg border border-orange-500/20">
              <span className="text-lg">🇮🇳</span>
              <span className="font-medium">Indian Market (NSE/BSE)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {[
            { key: 'priceAlerts', label: 'Price Alerts', desc: 'Get notified when stocks hit your target prices' },
            { key: 'signalAlerts', label: 'Signal Alerts', desc: 'Notifications for new buy/sell signals' },
            { key: 'portfolioAlerts', label: 'Portfolio Alerts', desc: 'Updates on portfolio performance' },
            { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive alerts via email' },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium">{label}</p>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </div>
              <button
                onClick={() => updateSetting(key, !settings[key as keyof typeof settings])}
                className={cn(
                  'w-12 h-6 rounded-full transition-colors relative',
                  settings[key as keyof typeof settings] ? 'bg-primary' : 'bg-secondary'
                )}
              >
                <motion.div
                  animate={{
                    x: settings[key as keyof typeof settings] ? 24 : 2,
                  }}
                  className="absolute top-1 w-4 h-4 rounded-full bg-white shadow"
                />
              </button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Analysis Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Analysis Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Default Prediction Horizon</p>
              <p className="text-sm text-muted-foreground">
                Default days for price predictions
              </p>
            </div>
            <select
              value={settings.defaultHorizon}
              onChange={(e) => updateSetting('defaultHorizon', Number(e.target.value))}
              className="h-10 px-3 bg-secondary rounded-lg border border-border text-sm"
            >
              <option value={7}>7 days</option>
              <option value={14}>14 days</option>
              <option value={30}>30 days</option>
              <option value={60}>60 days</option>
              <option value={90}>90 days</option>
            </select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Risk Tolerance</p>
              <p className="text-sm text-muted-foreground">
                Your investment risk preference
              </p>
            </div>
            <div className="flex gap-2">
              {['conservative', 'moderate', 'aggressive'].map((level) => (
                <button
                  key={level}
                  onClick={() => updateSetting('riskTolerance', level)}
                  className={cn(
                    'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                    settings.riskTolerance === level
                      ? level === 'conservative'
                        ? 'bg-success/20 text-success border border-success/30'
                        : level === 'moderate'
                        ? 'bg-warning/20 text-warning border border-warning/30'
                        : 'bg-danger/20 text-danger border border-danger/30'
                      : 'bg-secondary text-muted-foreground hover:text-foreground'
                  )}
                >
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5" />
            Data & Refresh
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Auto Refresh</p>
              <p className="text-sm text-muted-foreground">
                Automatically refresh stock data
              </p>
            </div>
            <button
              onClick={() => updateSetting('autoRefresh', !settings.autoRefresh)}
              className={cn(
                'w-12 h-6 rounded-full transition-colors relative',
                settings.autoRefresh ? 'bg-primary' : 'bg-secondary'
              )}
            >
              <motion.div
                animate={{
                  x: settings.autoRefresh ? 24 : 2,
                }}
                className="absolute top-1 w-4 h-4 rounded-full bg-white shadow"
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Refresh Interval</p>
              <p className="text-sm text-muted-foreground">
                How often to refresh data (in seconds)
              </p>
            </div>
            <select
              value={settings.refreshInterval}
              onChange={(e) => updateSetting('refreshInterval', Number(e.target.value))}
              className="h-10 px-3 bg-secondary rounded-lg border border-border text-sm"
              disabled={!settings.autoRefresh}
            >
              <option value={30}>30 seconds</option>
              <option value={60}>1 minute</option>
              <option value={120}>2 minutes</option>
              <option value={300}>5 minutes</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Data Source Info */}
      <Card className="border-warning/30 bg-warning/5">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-warning">Data Source Information</p>
              <p className="text-sm text-muted-foreground mt-1">
                Stock data is fetched from Yahoo Finance. Data may be delayed by 15-20 minutes.
                This platform is for educational purposes only and should not be considered financial advice.
                Always do your own research before making investment decisions.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

