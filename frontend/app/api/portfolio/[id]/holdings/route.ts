import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

interface RouteParams {
  params: { id: string };
}

// GET /api/portfolio/[id]/holdings - Get portfolio holdings
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = params;
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const portfolio = await prisma.portfolio.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
      include: {
        holdings: {
          orderBy: { symbol: 'asc' },
        },
      },
    });

    if (!portfolio) {
      return NextResponse.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    return NextResponse.json(portfolio.holdings);
  } catch (error) {
    console.error('Error fetching holdings:', error);
    return NextResponse.json({ error: 'Failed to fetch holdings' }, { status: 500 });
  }
}

// POST /api/portfolio/[id]/holdings - Add new holding
export async function POST(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = params;
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { symbol, quantity, avgCost, purchaseDate, notes } = body;

    if (!symbol || !quantity || !avgCost) {
      return NextResponse.json(
        { error: 'Symbol, quantity, and avgCost are required' },
        { status: 400 }
      );
    }

    // Verify portfolio ownership
    const portfolio = await prisma.portfolio.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!portfolio) {
      return NextResponse.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    // Check if holding already exists
    const existingHolding = await prisma.holding.findFirst({
      where: {
        portfolioId: id,
        symbol: symbol.toUpperCase(),
      },
    });

    if (existingHolding) {
      // Update existing holding (average cost calculation)
      const totalQuantity = Number(existingHolding.quantity) + Number(quantity);
      const newAvgCost =
        (Number(existingHolding.quantity) * Number(existingHolding.avgCost) +
          Number(quantity) * Number(avgCost)) /
        totalQuantity;

      const updated = await prisma.holding.update({
        where: { id: existingHolding.id },
        data: {
          quantity: totalQuantity,
          avgCost: newAvgCost,
        },
      });

      // Create transaction record
      await prisma.transaction.create({
        data: {
          portfolioId: id,
          holdingId: updated.id,
          symbol: symbol.toUpperCase(),
          transactionType: 'BUY',
          quantity: Number(quantity),
          price: Number(avgCost),
          transactionDate: purchaseDate ? new Date(purchaseDate) : new Date(),
          notes,
        },
      });

      return NextResponse.json(updated);
    }

    // Create new holding
    const holding = await prisma.holding.create({
      data: {
        portfolioId: id,
        symbol: symbol.toUpperCase(),
        quantity: Number(quantity),
        avgCost: Number(avgCost),
        purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
        notes,
      },
    });

    // Create transaction record
    await prisma.transaction.create({
      data: {
        portfolioId: id,
        holdingId: holding.id,
        symbol: symbol.toUpperCase(),
        transactionType: 'BUY',
        quantity: Number(quantity),
        price: Number(avgCost),
        transactionDate: purchaseDate ? new Date(purchaseDate) : new Date(),
        notes,
      },
    });

    return NextResponse.json(holding);
  } catch (error) {
    console.error('Error adding holding:', error);
    return NextResponse.json({ error: 'Failed to add holding' }, { status: 500 });
  }
}

// DELETE /api/portfolio/[id]/holdings?holdingId=xxx - Delete a holding
export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = params;
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get holdingId from query params
    const { searchParams } = new URL(request.url);
    const holdingId = searchParams.get('holdingId');

    if (!holdingId) {
      return NextResponse.json(
        { error: 'holdingId query parameter is required' },
        { status: 400 }
      );
    }

    // Verify portfolio ownership
    const portfolio = await prisma.portfolio.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!portfolio) {
      return NextResponse.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    // Verify holding belongs to this portfolio
    const holding = await prisma.holding.findFirst({
      where: {
        id: holdingId,
        portfolioId: id,
      },
    });

    if (!holding) {
      return NextResponse.json({ error: 'Holding not found' }, { status: 404 });
    }

    // Delete associated transactions first (foreign key constraint)
    await prisma.transaction.deleteMany({
      where: { holdingId },
    });

    // Delete the holding
    await prisma.holding.delete({
      where: { id: holdingId },
    });

    return NextResponse.json({ success: true, deleted: holdingId });
  } catch (error) {
    console.error('Error deleting holding:', error);
    return NextResponse.json({ error: 'Failed to delete holding' }, { status: 500 });
  }
}

