'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Bell, Settings, User, X } from 'lucide-react';

export function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/analyze?symbol=${searchQuery.toUpperCase()}`);
      setSearchQuery('');
      setSearchOpen(false);
    }
  };

  return (
    <header className="fixed top-0 right-0 left-64 h-16 bg-background/80 backdrop-blur-xl border-b border-border z-40">
      <div className="h-full px-6 flex items-center justify-between">
        {/* Search */}
        <div className="flex items-center gap-4">
          <AnimatePresence mode="wait">
            {searchOpen ? (
              <motion.form
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 400, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                onSubmit={handleSearch}
                className="relative"
              >
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search stock symbol (e.g., AAPL, NVDA)"
                  className="w-full h-10 pl-10 pr-10 bg-secondary rounded-lg border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-none text-sm"
                  autoFocus
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.form>
            ) : (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSearchOpen(true)}
                className="flex items-center gap-2 h-10 px-4 bg-secondary rounded-lg border border-border hover:border-primary/50 transition-colors text-sm text-muted-foreground"
              >
                <Search className="w-4 h-4" />
                <span>Search symbol...</span>
                <kbd className="ml-4 px-2 py-0.5 bg-background rounded text-xs">⌘K</kbd>
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {/* Market Status */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-secondary rounded-lg mr-4">
            <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span className="text-xs text-muted-foreground">Market Open</span>
          </div>

          {/* Notifications */}
          <button className="w-10 h-10 rounded-lg bg-secondary hover:bg-accent flex items-center justify-center transition-colors relative">
            <Bell className="w-5 h-5 text-muted-foreground" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary" />
          </button>

          {/* Settings */}
          <button className="w-10 h-10 rounded-lg bg-secondary hover:bg-accent flex items-center justify-center transition-colors">
            <Settings className="w-5 h-5 text-muted-foreground" />
          </button>

          {/* Profile */}
          <button className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center transition-transform hover:scale-105">
            <User className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>
    </header>
  );
}

