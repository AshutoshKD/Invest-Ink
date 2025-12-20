"""
Portfolio data models.
"""

from dataclasses import dataclass, field
from datetime import datetime, date
from enum import Enum
from typing import Any


class PositionType(Enum):
    """Type of position."""
    LONG = "long"
    SHORT = "short"


class AssetClass(Enum):
    """Asset class categories."""
    EQUITY = "equity"
    FIXED_INCOME = "fixed_income"
    COMMODITY = "commodity"
    CRYPTO = "crypto"
    CASH = "cash"
    OTHER = "other"


@dataclass
class Position:
    """Individual position in portfolio."""
    symbol: str
    quantity: float
    average_cost: float
    current_price: float = 0.0
    position_type: PositionType = PositionType.LONG
    asset_class: AssetClass = AssetClass.EQUITY
    sector: str | None = None
    
    # Calculated fields
    @property
    def market_value(self) -> float:
        """Current market value of position."""
        return self.quantity * self.current_price
    
    @property
    def cost_basis(self) -> float:
        """Total cost basis."""
        return self.quantity * self.average_cost
    
    @property
    def unrealized_pnl(self) -> float:
        """Unrealized profit/loss."""
        return self.market_value - self.cost_basis
    
    @property
    def unrealized_pnl_pct(self) -> float:
        """Unrealized P&L percentage."""
        if self.cost_basis == 0:
            return 0.0
        return (self.unrealized_pnl / self.cost_basis) * 100


@dataclass
class Transaction:
    """Record of a transaction."""
    symbol: str
    transaction_type: str  # "buy", "sell"
    quantity: float
    price: float
    date: datetime
    fees: float = 0.0
    notes: str | None = None


@dataclass
class Portfolio:
    """Complete portfolio."""
    name: str
    positions: list[Position] = field(default_factory=list)
    cash_balance: float = 0.0
    transactions: list[Transaction] = field(default_factory=list)
    created_at: datetime = field(default_factory=datetime.now)
    updated_at: datetime = field(default_factory=datetime.now)
    
    @property
    def total_value(self) -> float:
        """Total portfolio value including cash."""
        return sum(p.market_value for p in self.positions) + self.cash_balance
    
    @property
    def total_cost(self) -> float:
        """Total cost basis."""
        return sum(p.cost_basis for p in self.positions) + self.cash_balance
    
    @property
    def total_pnl(self) -> float:
        """Total unrealized P&L."""
        return sum(p.unrealized_pnl for p in self.positions)
    
    @property
    def total_pnl_pct(self) -> float:
        """Total P&L percentage."""
        invested = self.total_cost - self.cash_balance
        if invested == 0:
            return 0.0
        return (self.total_pnl / invested) * 100
    
    def get_position(self, symbol: str) -> Position | None:
        """Get position by symbol."""
        for pos in self.positions:
            if pos.symbol.upper() == symbol.upper():
                return pos
        return None
    
    def get_allocation(self) -> dict[str, float]:
        """Get allocation percentages by symbol."""
        total = self.total_value
        if total == 0:
            return {}
        
        allocation = {}
        for pos in self.positions:
            allocation[pos.symbol] = (pos.market_value / total) * 100
        
        if self.cash_balance > 0:
            allocation["CASH"] = (self.cash_balance / total) * 100
        
        return allocation
    
    def get_sector_allocation(self) -> dict[str, float]:
        """Get allocation percentages by sector."""
        total = self.total_value
        if total == 0:
            return {}
        
        sectors: dict[str, float] = {}
        for pos in self.positions:
            sector = pos.sector or "Unknown"
            sectors[sector] = sectors.get(sector, 0) + pos.market_value
        
        return {k: (v / total) * 100 for k, v in sectors.items()}


@dataclass
class RiskMetrics:
    """Portfolio risk metrics."""
    volatility: float  # Annualized volatility
    beta: float  # Market beta
    sharpe_ratio: float
    sortino_ratio: float
    max_drawdown: float
    var_95: float  # Value at Risk (95%)
    cvar_95: float  # Conditional VaR (95%)
    correlation_to_market: float


@dataclass
class PortfolioAnalysis:
    """Complete portfolio analysis."""
    portfolio: Portfolio
    
    # Performance metrics
    total_return: float
    total_return_pct: float
    daily_return: float
    annualized_return: float
    
    # Risk metrics
    risk_metrics: RiskMetrics
    
    # Diversification
    diversification_score: float  # 0-100
    concentration_risk: float  # HHI-based
    sector_diversification: float
    
    # Allocation analysis
    allocation_by_symbol: dict[str, float]
    allocation_by_sector: dict[str, float]
    allocation_by_asset_class: dict[str, float]
    
    # Recommendations
    overweight_positions: list[str]
    underweight_positions: list[str]
    rebalance_suggestions: list[dict[str, Any]]
    
    # Score
    overall_score: float  # 0-100
    
    generated_at: datetime = field(default_factory=datetime.now)


@dataclass
class OptimizationResult:
    """Result of portfolio optimization."""
    original_allocation: dict[str, float]
    optimized_allocation: dict[str, float]
    
    # Expected metrics
    expected_return: float
    expected_volatility: float
    expected_sharpe: float
    
    # Improvement
    return_improvement: float
    risk_reduction: float
    sharpe_improvement: float
    
    # Trades needed
    trades_needed: list[dict[str, Any]]
    estimated_trading_cost: float
    
    # Constraints applied
    constraints_used: list[str]


@dataclass
class StarterPortfolio:
    """Suggested starter portfolio for new users."""
    name: str
    description: str
    risk_level: str  # "conservative", "moderate", "aggressive"
    
    allocation: dict[str, float]  # symbol -> percentage
    expected_return: float
    expected_volatility: float
    expected_sharpe: float
    
    sectors: dict[str, float]
    rationale: list[str]
    
    min_investment: float = 1000.0

