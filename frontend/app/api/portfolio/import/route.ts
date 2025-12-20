import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// Groww CSV columns: Stock Symbol, Quantity, Buy Price, Buy Date
// Zerodha CSV columns: Symbol, Quantity, Avg. cost, Exchange
interface ParsedRow {
  symbol: string;
  quantity: number;
  avgCost: number;
  purchaseDate?: string;
}

function parseGrowwCSV(csvData: string): ParsedRow[] {
  const lines = csvData.split('\n');
  const rows: ParsedRow[] = [];
  
  // Skip header
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const columns = line.split(',').map(col => col.trim().replace(/"/g, ''));
    
    if (columns.length >= 3) {
      const symbol = columns[0];
      const quantity = parseFloat(columns[1]);
      const avgCost = parseFloat(columns[2]);
      const purchaseDate = columns[3] || undefined;
      
      if (symbol && !isNaN(quantity) && !isNaN(avgCost)) {
        // Add .NS suffix for NSE stocks if not present
        const formattedSymbol = symbol.includes('.') ? symbol : `${symbol}.NS`;
        rows.push({
          symbol: formattedSymbol,
          quantity,
          avgCost,
          purchaseDate,
        });
      }
    }
  }
  
  return rows;
}

function parseZerodhaCSV(csvData: string): ParsedRow[] {
  const lines = csvData.split('\n');
  const rows: ParsedRow[] = [];
  
  // Skip header
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const columns = line.split(',').map(col => col.trim().replace(/"/g, ''));
    
    if (columns.length >= 3) {
      const symbol = columns[0];
      const quantity = parseFloat(columns[1]);
      const avgCost = parseFloat(columns[2]);
      const exchange = columns[3]?.toUpperCase() || 'NSE';
      
      if (symbol && !isNaN(quantity) && !isNaN(avgCost)) {
        const suffix = exchange === 'BSE' ? '.BO' : '.NS';
        const formattedSymbol = symbol.includes('.') ? symbol : `${symbol}${suffix}`;
        rows.push({
          symbol: formattedSymbol,
          quantity,
          avgCost,
        });
      }
    }
  }
  
  return rows;
}

// POST /api/portfolio/import - Import holdings from CSV
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const portfolioId = formData.get('portfolioId') as string;
    const source = formData.get('source') as string || 'groww';

    if (!file || !portfolioId) {
      return NextResponse.json(
        { error: 'File and portfolioId are required' },
        { status: 400 }
      );
    }

    // Verify portfolio ownership
    const portfolio = await prisma.portfolio.findFirst({
      where: {
        id: portfolioId,
        userId: session.user.id,
      },
    });

    if (!portfolio) {
      return NextResponse.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    // Read and parse CSV
    const csvData = await file.text();
    let parsedRows: ParsedRow[];

    if (source === 'zerodha') {
      parsedRows = parseZerodhaCSV(csvData);
    } else {
      parsedRows = parseGrowwCSV(csvData);
    }

    if (parsedRows.length === 0) {
      return NextResponse.json(
        { error: 'No valid rows found in CSV' },
        { status: 400 }
      );
    }

    // Create import record
    const csvImport = await prisma.csvImport.create({
      data: {
        userId: session.user.id,
        portfolioId,
        filename: file.name,
        source,
        status: 'processing',
      },
    });

    // Import holdings
    let importedCount = 0;
    const errors: string[] = [];

    for (const row of parsedRows) {
      try {
        // Check if holding already exists
        const existingHolding = await prisma.holding.findFirst({
          where: {
            portfolioId,
            symbol: row.symbol,
          },
        });

        if (existingHolding) {
          // Update existing holding
          const totalQuantity = Number(existingHolding.quantity) + row.quantity;
          const newAvgCost =
            (Number(existingHolding.quantity) * Number(existingHolding.avgCost) +
              row.quantity * row.avgCost) /
            totalQuantity;

          await prisma.holding.update({
            where: { id: existingHolding.id },
            data: {
              quantity: totalQuantity,
              avgCost: newAvgCost,
            },
          });
        } else {
          // Create new holding
          await prisma.holding.create({
            data: {
              portfolioId,
              symbol: row.symbol,
              quantity: row.quantity,
              avgCost: row.avgCost,
              purchaseDate: row.purchaseDate ? new Date(row.purchaseDate) : null,
            },
          });
        }

        importedCount++;
      } catch (err) {
        errors.push(`Failed to import ${row.symbol}: ${err}`);
      }
    }

    // Update import record with appropriate status
    // - 'completed': all records imported successfully
    // - 'completed_with_errors': some records failed but at least one succeeded
    // - 'failed': no records were imported
    const importStatus = 
      importedCount === 0 && errors.length > 0
        ? 'failed'
        : errors.length > 0
          ? 'completed_with_errors'
          : 'completed';

    await prisma.csvImport.update({
      where: { id: csvImport.id },
      data: {
        status: importStatus,
        recordsImported: importedCount,
        errorMessage: errors.length > 0 ? errors.join('; ') : null,
        completedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      imported: importedCount,
      total: parsedRows.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('Error importing CSV:', error);
    return NextResponse.json({ error: 'Failed to import CSV' }, { status: 500 });
  }
}

