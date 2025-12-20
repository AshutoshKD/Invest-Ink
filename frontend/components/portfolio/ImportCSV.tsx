'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileSpreadsheet, X, Check, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

interface ImportCSVProps {
  portfolioId: string;
  onSuccess: () => void;
  onClose: () => void;
}

export function ImportCSV({ portfolioId, onSuccess, onClose }: ImportCSVProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState<'groww' | 'zerodha'>('groww');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    imported?: number;
    total?: number;
    errors?: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile?.type === 'text/csv' || droppedFile?.name.endsWith('.csv')) {
      setFile(droppedFile);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('portfolioId', portfolioId);
      formData.append('source', source);

      const response = await fetch('/api/portfolio/import', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setResult({
          success: true,
          imported: data.imported,
          total: data.total,
          errors: data.errors,
        });
        setTimeout(() => {
          onSuccess();
        }, 2000);
      } else {
        setResult({
          success: false,
          errors: [data.error || 'Import failed'],
        });
      }
    } catch (error) {
      setResult({
        success: false,
        errors: ['Network error. Please try again.'],
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-card rounded-2xl border border-border p-6 w-full max-w-md"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Import Holdings</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-secondary rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Source Selection */}
        <div className="mb-4">
          <label className="text-sm text-muted-foreground mb-2 block">
            Import from
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => setSource('groww')}
              className={cn(
                'flex-1 p-3 rounded-lg border text-sm font-medium transition-all',
                source === 'groww'
                  ? 'bg-primary/10 border-primary text-primary'
                  : 'border-border hover:border-primary/50'
              )}
            >
              📈 Groww
            </button>
            <button
              onClick={() => setSource('zerodha')}
              className={cn(
                'flex-1 p-3 rounded-lg border text-sm font-medium transition-all',
                source === 'zerodha'
                  ? 'bg-primary/10 border-primary text-primary'
                  : 'border-border hover:border-primary/50'
              )}
            >
              🦋 Zerodha
            </button>
          </div>
        </div>

        {/* Drop Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all',
            isDragging
              ? 'border-primary bg-primary/5'
              : file
              ? 'border-success bg-success/5'
              : 'border-border hover:border-primary/50'
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileSelect}
            className="hidden"
          />

          {file ? (
            <div className="flex flex-col items-center">
              <FileSpreadsheet className="w-12 h-12 text-success mb-3" />
              <p className="font-medium">{file.name}</p>
              <p className="text-sm text-muted-foreground mt-1">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <Upload className="w-12 h-12 text-muted-foreground mb-3" />
              <p className="font-medium">Drop CSV file here</p>
              <p className="text-sm text-muted-foreground mt-1">
                or click to browse
              </p>
            </div>
          )}
        </div>

        {/* Format Help */}
        <div className="mt-4 p-3 bg-secondary/50 rounded-lg">
          <p className="text-xs text-muted-foreground">
            <strong>Expected format:</strong><br />
            {source === 'groww' 
              ? 'Symbol, Quantity, Buy Price, Buy Date'
              : 'Symbol, Quantity, Avg. cost, Exchange'}
          </p>
        </div>

        {/* Result */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className={cn(
                'mt-4 p-4 rounded-lg flex items-start gap-3',
                result.success ? 'bg-success/10' : 'bg-danger/10'
              )}
            >
              {result.success ? (
                <>
                  <Check className="w-5 h-5 text-success flex-shrink-0" />
                  <div>
                    <p className="font-medium text-success">Import Successful!</p>
                    <p className="text-sm text-muted-foreground">
                      Imported {result.imported} of {result.total} holdings
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <AlertCircle className="w-5 h-5 text-danger flex-shrink-0" />
                  <div>
                    <p className="font-medium text-danger">Import Failed</p>
                    <p className="text-sm text-muted-foreground">
                      {result.errors?.[0]}
                    </p>
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Actions */}
        <div className="flex gap-3 mt-6">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="flex-1"
            onClick={handleImport}
            disabled={!file || loading}
            loading={loading}
          >
            Import Holdings
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

