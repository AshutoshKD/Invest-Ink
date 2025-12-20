"""
Portfolio Manager.

Handles portfolio CRUD operations, transaction tracking,
and portfolio analysis.
"""

import json
import logging
from datetime import datetime
from pathlib import Path
from typing import Any

from invest_ink.config import settings
from invest_ink.data.fetcher import data_fetcher
from invest_ink.portfolio.models import (
    Portfolio,
    Position,
    Transaction,
    PositionType,
    AssetClass,
    PortfolioAnalysis,
    RiskMetrics,
    StarterPortfolio,
)

logger = logging.getLogger(__name__)


class PortfolioManager:
    """
    Manages portfolios including creation, modification, and analysis.
    """

    # Starter portfolio templates - Indian Market (NSE/BSE)
    STARTER_PORTFOLIOS = {
        "conservative": StarterPortfolio(
            name="Conservative Income",
            description="Low-risk portfolio focused on stability and dividends",
            risk_level="conservative",
            allocation={
                "HDFCBANK.NS": 20.0,   # HDFC Bank - Banking
                "TCS.NS": 15.0,        # TCS - IT Services
                "HINDUNILVR.NS": 15.0, # HUL - FMCG
                "ITC.NS": 15.0,        # ITC - FMCG/Dividend
                "NESTLEIND.NS": 10.0,  # Nestle - FMCG
                "POWERGRID.NS": 10.0,  # Power Grid - Utilities
                "NIFTYBEES.NS": 10.0,  # Nifty ETF
                "CASH": 5.0,           # Cash reserve
            },
            expected_return=10.0,
            expected_volatility=12.0,
            expected_sharpe=0.55,
            sectors={
                "Banking": 20.0,
                "IT Services": 15.0,
                "FMCG": 40.0,
                "Utilities": 10.0,
                "Index ETF": 10.0,
                "Cash": 5.0,
            },
            rationale=[
                "Focus on blue-chip dividend-paying stocks",
                "20% in stable banking sector",
                "40% in defensive FMCG for stability",
                "15% IT for consistent growth",
                "10% utilities for dividend income",
                "Nifty ETF for broad market exposure",
            ],
            min_investment=100000.0,  # ₹1 Lakh minimum
        ),
        "moderate": StarterPortfolio(
            name="Balanced Growth",
            description="Balanced portfolio for moderate risk tolerance",
            risk_level="moderate",
            allocation={
                "RELIANCE.NS": 15.0,   # Reliance - Conglomerate
                "HDFCBANK.NS": 12.0,   # HDFC Bank - Banking
                "INFY.NS": 12.0,       # Infosys - IT
                "TCS.NS": 10.0,        # TCS - IT
                "ICICIBANK.NS": 10.0,  # ICICI Bank - Banking
                "BHARTIARTL.NS": 8.0,  # Airtel - Telecom
                "TITAN.NS": 8.0,       # Titan - Consumer
                "LT.NS": 8.0,          # L&T - Infrastructure
                "SBIN.NS": 7.0,        # SBI - Banking
                "BAJFINANCE.NS": 5.0,  # Bajaj Finance - NBFC
                "NIFTYBEES.NS": 5.0,   # Nifty ETF
            },
            expected_return=14.0,
            expected_volatility=18.0,
            expected_sharpe=0.58,
            sectors={
                "Conglomerate": 15.0,
                "Banking/Finance": 34.0,
                "IT Services": 22.0,
                "Telecom": 8.0,
                "Consumer": 8.0,
                "Infrastructure": 8.0,
                "Index ETF": 5.0,
            },
            rationale=[
                "Diversified across sectors for balance",
                "Strong banking exposure (34%) for India growth",
                "22% IT for global competitiveness",
                "Reliance for conglomerate diversification",
                "Infrastructure play via L&T",
                "Consumer discretionary via Titan",
            ],
            min_investment=100000.0,  # ₹1 Lakh minimum
        ),
        "aggressive": StarterPortfolio(
            name="Growth Focused",
            description="Higher risk portfolio for maximum growth",
            risk_level="aggressive",
            allocation={
                "RELIANCE.NS": 12.0,    # Reliance
                "INFY.NS": 10.0,        # Infosys
                "HDFCBANK.NS": 10.0,    # HDFC Bank
                "TATAMOTORS.NS": 8.0,   # Tata Motors - Auto
                "BAJFINANCE.NS": 8.0,   # Bajaj Finance
                "ADANIENT.NS": 7.0,     # Adani Enterprises
                "ZOMATO.NS": 6.0,       # Zomato - Tech
                "IRCTC.NS": 6.0,        # IRCTC
                "TATASTEEL.NS": 6.0,    # Tata Steel
                "TITAN.NS": 6.0,        # Titan
                "LT.NS": 6.0,           # L&T
                "SUNPHARMA.NS": 5.0,    # Sun Pharma
                "DMART.NS": 5.0,        # DMart
                "MARUTI.NS": 5.0,       # Maruti
            },
            expected_return=18.0,
            expected_volatility=25.0,
            expected_sharpe=0.52,
            sectors={
                "Conglomerate": 19.0,
                "Banking/Finance": 18.0,
                "IT Services": 10.0,
                "Auto": 13.0,
                "Metals": 6.0,
                "Tech/Platform": 6.0,
                "Consumer": 11.0,
                "Infrastructure": 6.0,
                "Pharma": 5.0,
                "Retail": 5.0,
            },
            rationale=[
                "High growth potential across sectors",
                "Exposure to new-age tech (Zomato)",
                "Auto sector for EV transition",
                "Infrastructure for govt capex",
                "Broader diversification for risk management",
                "Higher volatility for potential returns",
            ],
            min_investment=200000.0,  # ₹2 Lakh minimum
        ),
    }

    def __init__(self, storage_path: Path | None = None):
        self.storage_path = storage_path or settings.data_dir / "portfolios"
        self.storage_path.mkdir(parents=True, exist_ok=True)
        self._portfolios: dict[str, Portfolio] = {}
        self._load_portfolios()

    def _load_portfolios(self):
        """Load portfolios from storage."""
        for file in self.storage_path.glob("*.json"):
            try:
                with open(file) as f:
                    data = json.load(f)
                portfolio = self._dict_to_portfolio(data)
                self._portfolios[portfolio.name] = portfolio
            except Exception as e:
                logger.error(f"Error loading portfolio {file}: {e}")

    def _save_portfolio(self, portfolio: Portfolio):
        """Save portfolio to storage."""
        file_path = self.storage_path / f"{portfolio.name.lower().replace(' ', '_')}.json"
        with open(file_path, "w") as f:
            json.dump(self._portfolio_to_dict(portfolio), f, indent=2, default=str)

    def _portfolio_to_dict(self, portfolio: Portfolio) -> dict[str, Any]:
        """Convert portfolio to dictionary."""
        return {
            "name": portfolio.name,
            "cash_balance": portfolio.cash_balance,
            "positions": [
                {
                    "symbol": p.symbol,
                    "quantity": p.quantity,
                    "average_cost": p.average_cost,
                    "current_price": p.current_price,
                    "position_type": p.position_type.value,
                    "asset_class": p.asset_class.value,
                    "sector": p.sector,
                }
                for p in portfolio.positions
            ],
            "transactions": [
                {
                    "symbol": t.symbol,
                    "transaction_type": t.transaction_type,
                    "quantity": t.quantity,
                    "price": t.price,
                    "date": t.date.isoformat(),
                    "fees": t.fees,
                    "notes": t.notes,
                }
                for t in portfolio.transactions
            ],
            "created_at": portfolio.created_at.isoformat(),
            "updated_at": portfolio.updated_at.isoformat(),
        }

    def _dict_to_portfolio(self, data: dict[str, Any]) -> Portfolio:
        """Convert dictionary to portfolio."""
        positions = [
            Position(
                symbol=p["symbol"],
                quantity=p["quantity"],
                average_cost=p["average_cost"],
                current_price=p.get("current_price", 0),
                position_type=PositionType(p.get("position_type", "long")),
                asset_class=AssetClass(p.get("asset_class", "equity")),
                sector=p.get("sector"),
            )
            for p in data.get("positions", [])
        ]
        
        transactions = [
            Transaction(
                symbol=t["symbol"],
                transaction_type=t["transaction_type"],
                quantity=t["quantity"],
                price=t["price"],
                date=datetime.fromisoformat(t["date"]),
                fees=t.get("fees", 0),
                notes=t.get("notes"),
            )
            for t in data.get("transactions", [])
        ]
        
        return Portfolio(
            name=data["name"],
            positions=positions,
            cash_balance=data.get("cash_balance", 0),
            transactions=transactions,
            created_at=datetime.fromisoformat(data.get("created_at", datetime.now().isoformat())),
            updated_at=datetime.fromisoformat(data.get("updated_at", datetime.now().isoformat())),
        )

    def create_portfolio(self, name: str, initial_cash: float = 0) -> Portfolio:
        """Create a new portfolio."""
        if name in self._portfolios:
            raise ValueError(f"Portfolio '{name}' already exists")
        
        portfolio = Portfolio(name=name, cash_balance=initial_cash)
        self._portfolios[name] = portfolio
        self._save_portfolio(portfolio)
        logger.info(f"Created portfolio: {name}")
        return portfolio

    def get_portfolio(self, name: str) -> Portfolio | None:
        """Get portfolio by name."""
        return self._portfolios.get(name)

    def list_portfolios(self) -> list[str]:
        """List all portfolio names."""
        return list(self._portfolios.keys())

    def delete_portfolio(self, name: str):
        """Delete a portfolio."""
        if name not in self._portfolios:
            raise ValueError(f"Portfolio '{name}' not found")
        
        del self._portfolios[name]
        file_path = self.storage_path / f"{name.lower().replace(' ', '_')}.json"
        if file_path.exists():
            file_path.unlink()
        logger.info(f"Deleted portfolio: {name}")

    def add_position(
        self,
        portfolio_name: str,
        symbol: str,
        quantity: float,
        price: float,
        fees: float = 0,
    ) -> Position:
        """Add or update a position in portfolio."""
        portfolio = self._portfolios.get(portfolio_name)
        if not portfolio:
            raise ValueError(f"Portfolio '{portfolio_name}' not found")
        
        symbol = symbol.upper()
        existing = portfolio.get_position(symbol)
        
        if existing:
            # Update existing position (average cost)
            total_quantity = existing.quantity + quantity
            total_cost = (existing.quantity * existing.average_cost) + (quantity * price)
            existing.quantity = total_quantity
            existing.average_cost = total_cost / total_quantity
        else:
            # Create new position
            # Get sector info
            try:
                fundamentals = data_fetcher.get_fundamentals(symbol)
                sector = fundamentals.sector
            except Exception:
                sector = None
            
            position = Position(
                symbol=symbol,
                quantity=quantity,
                average_cost=price,
                current_price=price,
                sector=sector,
            )
            portfolio.positions.append(position)
            existing = position
        
        # Record transaction
        transaction = Transaction(
            symbol=symbol,
            transaction_type="buy",
            quantity=quantity,
            price=price,
            date=datetime.now(),
            fees=fees,
        )
        portfolio.transactions.append(transaction)
        
        # Deduct from cash
        cost = (quantity * price) + fees
        portfolio.cash_balance = max(0, portfolio.cash_balance - cost)
        
        portfolio.updated_at = datetime.now()
        self._save_portfolio(portfolio)
        
        logger.info(f"Added position: {quantity} {symbol} @ ${price}")
        return existing

    def sell_position(
        self,
        portfolio_name: str,
        symbol: str,
        quantity: float,
        price: float,
        fees: float = 0,
    ) -> float:
        """Sell from a position. Returns realized P&L."""
        portfolio = self._portfolios.get(portfolio_name)
        if not portfolio:
            raise ValueError(f"Portfolio '{portfolio_name}' not found")
        
        symbol = symbol.upper()
        position = portfolio.get_position(symbol)
        
        if not position:
            raise ValueError(f"No position in {symbol}")
        
        if quantity > position.quantity:
            raise ValueError(f"Cannot sell {quantity}, only have {position.quantity}")
        
        # Calculate realized P&L
        cost_basis = quantity * position.average_cost
        proceeds = quantity * price
        realized_pnl = proceeds - cost_basis - fees
        
        # Update position
        position.quantity -= quantity
        if position.quantity == 0:
            portfolio.positions.remove(position)
        
        # Record transaction
        transaction = Transaction(
            symbol=symbol,
            transaction_type="sell",
            quantity=quantity,
            price=price,
            date=datetime.now(),
            fees=fees,
            notes=f"Realized P&L: ${realized_pnl:.2f}",
        )
        portfolio.transactions.append(transaction)
        
        # Add to cash
        portfolio.cash_balance += proceeds - fees
        
        portfolio.updated_at = datetime.now()
        self._save_portfolio(portfolio)
        
        logger.info(f"Sold position: {quantity} {symbol} @ ${price}, P&L: ${realized_pnl:.2f}")
        return realized_pnl

    def update_prices(self, portfolio_name: str):
        """Update current prices for all positions."""
        portfolio = self._portfolios.get(portfolio_name)
        if not portfolio:
            raise ValueError(f"Portfolio '{portfolio_name}' not found")
        
        symbols = [p.symbol for p in portfolio.positions]
        quotes = data_fetcher.get_multiple_quotes(symbols)
        
        for position in portfolio.positions:
            if position.symbol in quotes:
                position.current_price = quotes[position.symbol].price
        
        portfolio.updated_at = datetime.now()
        self._save_portfolio(portfolio)
        logger.info(f"Updated prices for {len(quotes)} positions")

    def get_starter_portfolio(self, risk_level: str) -> StarterPortfolio:
        """Get a starter portfolio template."""
        if risk_level not in self.STARTER_PORTFOLIOS:
            raise ValueError(f"Unknown risk level: {risk_level}")
        return self.STARTER_PORTFOLIOS[risk_level]

    def create_from_starter(
        self,
        portfolio_name: str,
        risk_level: str,
        initial_investment: float,
    ) -> Portfolio:
        """Create a portfolio from a starter template."""
        starter = self.get_starter_portfolio(risk_level)
        
        if initial_investment < starter.min_investment:
            logger.warning(
                f"Investment ${initial_investment} below recommended ${starter.min_investment}"
            )
        
        # Create portfolio
        portfolio = self.create_portfolio(portfolio_name, initial_cash=initial_investment)
        
        # Get current prices and allocate
        for symbol, target_pct in starter.allocation.items():
            if symbol == "CASH":
                continue
            
            target_value = initial_investment * (target_pct / 100)
            
            try:
                quote = data_fetcher.get_quote(symbol)
                price = quote.price
                quantity = int(target_value / price)  # Round down to whole shares
                
                if quantity > 0:
                    self.add_position(portfolio_name, symbol, quantity, price)
            except Exception as e:
                logger.error(f"Failed to add {symbol}: {e}")
        
        return self._portfolios[portfolio_name]

    def analyze_portfolio(self, portfolio_name: str) -> PortfolioAnalysis:
        """Perform comprehensive portfolio analysis."""
        portfolio = self._portfolios.get(portfolio_name)
        if not portfolio:
            raise ValueError(f"Portfolio '{portfolio_name}' not found")
        
        # Update prices first
        self.update_prices(portfolio_name)
        
        # Calculate allocations
        allocation_by_symbol = portfolio.get_allocation()
        allocation_by_sector = portfolio.get_sector_allocation()
        
        # Asset class allocation
        allocation_by_asset_class: dict[str, float] = {}
        total = portfolio.total_value
        for pos in portfolio.positions:
            ac = pos.asset_class.value
            allocation_by_asset_class[ac] = allocation_by_asset_class.get(ac, 0) + (pos.market_value / total * 100)
        
        # Risk metrics (simplified)
        risk_metrics = self._calculate_risk_metrics(portfolio)
        
        # Diversification score
        diversification_score = self._calculate_diversification_score(portfolio)
        concentration_risk = self._calculate_concentration_risk(allocation_by_symbol)
        sector_diversification = self._calculate_sector_diversification(allocation_by_sector)
        
        # Identify over/underweight positions
        overweight = [s for s, pct in allocation_by_symbol.items() if pct > 25]
        underweight = []  # Would need target allocation to determine
        
        # Rebalance suggestions
        rebalance = self._generate_rebalance_suggestions(allocation_by_symbol)
        
        # Overall score
        overall_score = (
            diversification_score * 0.3 +
            (100 - concentration_risk) * 0.3 +
            sector_diversification * 0.2 +
            min(100, risk_metrics.sharpe_ratio * 50) * 0.2
        )
        
        return PortfolioAnalysis(
            portfolio=portfolio,
            total_return=portfolio.total_pnl,
            total_return_pct=portfolio.total_pnl_pct,
            daily_return=0,  # Would need historical data
            annualized_return=0,  # Would need historical data
            risk_metrics=risk_metrics,
            diversification_score=diversification_score,
            concentration_risk=concentration_risk,
            sector_diversification=sector_diversification,
            allocation_by_symbol=allocation_by_symbol,
            allocation_by_sector=allocation_by_sector,
            allocation_by_asset_class=allocation_by_asset_class,
            overweight_positions=overweight,
            underweight_positions=underweight,
            rebalance_suggestions=rebalance,
            overall_score=overall_score,
        )

    def _calculate_risk_metrics(self, portfolio: Portfolio) -> RiskMetrics:
        """Calculate portfolio risk metrics."""
        # Simplified calculation - full implementation would use historical returns
        import numpy as np
        
        # Get historical data for each position
        returns_data = []
        weights = []
        
        total_value = portfolio.total_value
        
        for pos in portfolio.positions:
            try:
                df = data_fetcher.get_dataframe(pos.symbol, period="1y")
                returns = df["close"].pct_change().dropna()
                returns_data.append(returns)
                weights.append(pos.market_value / total_value)
            except Exception:
                continue
        
        if not returns_data:
            return RiskMetrics(
                volatility=0, beta=1, sharpe_ratio=0, sortino_ratio=0,
                max_drawdown=0, var_95=0, cvar_95=0, correlation_to_market=0
            )
        
        # Align returns
        min_len = min(len(r) for r in returns_data)
        returns_data = [r.iloc[-min_len:].values for r in returns_data]
        weights = np.array(weights[:len(returns_data)])
        weights = weights / weights.sum()  # Normalize
        
        # Portfolio returns
        portfolio_returns = np.sum([w * r for w, r in zip(weights, returns_data)], axis=0)
        
        # Volatility (annualized)
        volatility = np.std(portfolio_returns) * np.sqrt(252)
        
        # Sharpe ratio (assuming 5% risk-free rate)
        mean_return = np.mean(portfolio_returns) * 252
        sharpe = (mean_return - 0.05) / volatility if volatility > 0 else 0
        
        # Sortino ratio
        downside_returns = portfolio_returns[portfolio_returns < 0]
        downside_std = np.std(downside_returns) * np.sqrt(252) if len(downside_returns) > 0 else volatility
        sortino = (mean_return - 0.05) / downside_std if downside_std > 0 else 0
        
        # Max drawdown
        cumulative = np.cumprod(1 + portfolio_returns)
        running_max = np.maximum.accumulate(cumulative)
        drawdown = (cumulative - running_max) / running_max
        max_drawdown = abs(np.min(drawdown))
        
        # VaR and CVaR (95%)
        var_95 = np.percentile(portfolio_returns, 5)
        cvar_95 = np.mean(portfolio_returns[portfolio_returns <= var_95])
        
        return RiskMetrics(
            volatility=round(volatility * 100, 2),
            beta=1.0,  # Simplified
            sharpe_ratio=round(sharpe, 2),
            sortino_ratio=round(sortino, 2),
            max_drawdown=round(max_drawdown * 100, 2),
            var_95=round(var_95 * 100, 2),
            cvar_95=round(cvar_95 * 100, 2),
            correlation_to_market=0.8,  # Simplified
        )

    def _calculate_diversification_score(self, portfolio: Portfolio) -> float:
        """Calculate diversification score (0-100)."""
        n_positions = len(portfolio.positions)
        n_sectors = len(set(p.sector for p in portfolio.positions if p.sector))
        
        # Base score from number of positions
        position_score = min(40, n_positions * 4)
        
        # Sector score
        sector_score = min(40, n_sectors * 8)
        
        # Cash buffer score
        cash_pct = (portfolio.cash_balance / portfolio.total_value * 100) if portfolio.total_value > 0 else 0
        cash_score = min(20, cash_pct * 2) if cash_pct < 20 else max(0, 20 - (cash_pct - 20))
        
        return position_score + sector_score + cash_score

    def _calculate_concentration_risk(self, allocation: dict[str, float]) -> float:
        """Calculate Herfindahl-Hirschman Index for concentration."""
        if not allocation:
            return 100
        
        # HHI = sum of squared market shares
        hhi = sum((pct / 100) ** 2 for pct in allocation.values())
        
        # Normalize to 0-100 (0 = perfectly diversified, 100 = single holding)
        return hhi * 100

    def _calculate_sector_diversification(self, sector_allocation: dict[str, float]) -> float:
        """Calculate sector diversification score."""
        if not sector_allocation:
            return 0
        
        n_sectors = len(sector_allocation)
        
        # Ideal is equal weight across many sectors
        ideal_weight = 100 / n_sectors if n_sectors > 0 else 100
        
        # Calculate deviation from ideal
        deviation = sum(abs(pct - ideal_weight) for pct in sector_allocation.values())
        max_deviation = 200  # Maximum possible deviation
        
        score = max(0, 100 - (deviation / max_deviation * 100))
        return score

    def _generate_rebalance_suggestions(
        self, allocation: dict[str, float]
    ) -> list[dict[str, Any]]:
        """Generate rebalancing suggestions."""
        suggestions = []
        
        # Target: no position > 20%
        max_weight = 20.0
        
        for symbol, pct in allocation.items():
            if pct > max_weight and symbol != "CASH":
                excess = pct - max_weight
                suggestions.append({
                    "action": "reduce",
                    "symbol": symbol,
                    "current_weight": round(pct, 1),
                    "target_weight": max_weight,
                    "reason": f"Position exceeds {max_weight}% threshold",
                })
        
        return suggestions


# Global instance
portfolio_manager = PortfolioManager()

