'use client';

import { useSession, signOut } from 'next-auth/react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import {
  User,
  Mail,
  Calendar,
  Briefcase,
  Target,
  TrendingUp,
  Shield,
  LogOut,
  Settings,
  Star,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { useAppStore, formatIndianNumber } from '@/lib/store';
import api from '@/lib/api';

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const { watchlist } = useAppStore();

  // Fetch portfolio data
  const { data: portfolios } = useQuery({
    queryKey: ['portfolios'],
    queryFn: async () => {
      const res = await fetch('/api/portfolio');
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!session,
  });

  const defaultPortfolio = portfolios?.[0];
  const holdingsCount = defaultPortfolio?.holdings?.length || 0;

  // Calculate portfolio value
  const { data: portfolioStats } = useQuery({
    queryKey: ['portfolio-stats', defaultPortfolio?.id],
    queryFn: async () => {
      if (!defaultPortfolio?.holdings?.length) return { value: 0, cost: 0 };
      
      let totalValue = 0;
      let totalCost = 0;

      for (const holding of defaultPortfolio.holdings) {
        try {
          const quote = await api.getQuote(holding.symbol);
          totalValue += Number(holding.quantity) * quote.price;
          totalCost += Number(holding.quantity) * Number(holding.avgCost);
        } catch {
          totalCost += Number(holding.quantity) * Number(holding.avgCost);
        }
      }

      return { value: totalValue, cost: totalCost };
    },
    enabled: !!defaultPortfolio?.holdings?.length,
  });

  if (status === 'loading') {
    return <Loading text="Loading profile..." className="py-20" />;
  }

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <User className="w-16 h-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Sign in to view your profile</h2>
        <p className="text-muted-foreground mb-6">
          Access your portfolio, watchlist, and personalized insights.
        </p>
        <Link href="/login">
          <Button>Sign In</Button>
        </Link>
      </div>
    );
  }

  const totalPnL = (portfolioStats?.value || 0) - (portfolioStats?.cost || 0);
  const totalPnLPercent = portfolioStats?.cost 
    ? ((portfolioStats.value - portfolioStats.cost) / portfolioStats.cost) * 100 
    : 0;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <User className="w-8 h-8 text-primary" />
            Profile
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your account and view your stats
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/settings">
            <Button variant="outline">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </Button>
          </Link>
          <Button variant="danger" onClick={() => signOut({ callbackUrl: '/' })}>
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </div>

      {/* User Info Card */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-6">
            {session.user?.image ? (
              <Image
                src={session.user.image}
                alt={session.user.name || 'User'}
                width={96}
                height={96}
                className="rounded-2xl"
              />
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center">
                <User className="w-12 h-12 text-white" />
              </div>
            )}
            <div className="flex-1">
              <h2 className="text-2xl font-bold">{session.user?.name}</h2>
              <div className="flex items-center gap-2 text-muted-foreground mt-1">
                <Mail className="w-4 h-4" />
                <span>{session.user?.email}</span>
              </div>
              <div className="flex items-center gap-3 mt-3">
                <Badge variant="success">
                  🇮🇳 Indian Market
                </Badge>
                <Badge variant="outline">
                  <Star className="w-3 h-3 mr-1" />
                  Active Investor
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                <Briefcase className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Portfolio Value</p>
                <p className="text-2xl font-bold">
                  {portfolioStats?.value ? formatIndianNumber(portfolioStats.value) : '₹0'}
                </p>
                {totalPnL !== 0 && (
                  <p className={`text-sm ${totalPnL >= 0 ? 'text-success' : 'text-danger'}`}>
                    {totalPnL >= 0 ? '+' : ''}{totalPnLPercent.toFixed(2)}% overall
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-success/20 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Holdings</p>
                <p className="text-2xl font-bold">{holdingsCount}</p>
                <p className="text-sm text-muted-foreground">stocks tracked</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-warning/20 flex items-center justify-center">
                <Target className="w-6 h-6 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Watchlist</p>
                <p className="text-2xl font-bold">{watchlist.length}</p>
                <p className="text-sm text-muted-foreground">stocks monitored</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Links */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/portfolio">
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="p-4 rounded-xl bg-secondary hover:bg-accent transition-colors text-center"
              >
                <Briefcase className="w-6 h-6 mx-auto mb-2 text-primary" />
                <p className="font-medium">My Portfolio</p>
              </motion.div>
            </Link>

            <Link href="/watchlist">
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="p-4 rounded-xl bg-secondary hover:bg-accent transition-colors text-center"
              >
                <Target className="w-6 h-6 mx-auto mb-2 text-warning" />
                <p className="font-medium">Watchlist</p>
              </motion.div>
            </Link>

            <Link href="/signals">
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="p-4 rounded-xl bg-secondary hover:bg-accent transition-colors text-center"
              >
                <TrendingUp className="w-6 h-6 mx-auto mb-2 text-success" />
                <p className="font-medium">Signals</p>
              </motion.div>
            </Link>

            <Link href="/settings">
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="p-4 rounded-xl bg-secondary hover:bg-accent transition-colors text-center"
              >
                <Settings className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
                <p className="font-medium">Settings</p>
              </motion.div>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Account Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Account Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between py-2 border-b border-border">
            <div className="flex items-center gap-3">
              <User className="w-5 h-5 text-muted-foreground" />
              <span>Name</span>
            </div>
            <span className="font-medium">{session.user?.name}</span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-border">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-muted-foreground" />
              <span>Email</span>
            </div>
            <span className="font-medium">{session.user?.email}</span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-border">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-muted-foreground" />
              <span>Authentication</span>
            </div>
            <Badge variant="success">Google Account</Badge>
          </div>

          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-muted-foreground" />
              <span>Account Status</span>
            </div>
            <Badge variant="success">Active</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

