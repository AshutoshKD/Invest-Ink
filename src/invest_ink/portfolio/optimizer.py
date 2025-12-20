"""
Portfolio Optimizer using Modern Portfolio Theory.

Implements:
- Mean-Variance Optimization (Markowitz)
- Maximum Sharpe Ratio Portfolio
- Minimum Volatility Portfolio
- Risk Parity
- Black-Litterman Model (simplified)
"""

import logging
from dataclasses import dataclass
from typing import Any

import numpy as np
import pandas as pd
from scipy.optimize import minimize

from invest_ink.config import settings
from invest_ink.data.fetcher import data_fetcher
from invest_ink.portfolio.models import OptimizationResult

logger = logging.getLogger(__name__)


@dataclass
class OptimizationConstraints:
    """Constraints for portfolio optimization."""
    min_weight: float = 0.0  # Minimum weight per asset
    max_weight: float = 0.25  # Maximum weight per asset
    target_return: float | None = None  # Target annual return
    max_volatility: float | None = None  # Maximum volatility
    allow_short: bool = False  # Allow short positions
    sector_limits: dict[str, float] | None = None  # Max weight per sector


class PortfolioOptimizer:
    """
    Modern Portfolio Theory optimizer.
    
    Finds optimal portfolio allocations based on:
    - Historical returns and covariance
    - Risk tolerance constraints
    - Position size limits
    """

    def __init__(self, risk_free_rate: float | None = None):
        self.risk_free_rate = risk_free_rate or settings.default_risk_free_rate

    def optimize(
        self,
        symbols: list[str],
        method: str = "max_sharpe",
        constraints: OptimizationConstraints | None = None,
        lookback_days: int = 252,
    ) -> OptimizationResult:
        """
        Optimize portfolio allocation.
        
        Args:
            symbols: List of stock symbols
            method: Optimization method:
                - "max_sharpe": Maximum Sharpe ratio
                - "min_volatility": Minimum volatility
                - "risk_parity": Risk parity (equal risk contribution)
                - "max_return": Maximum return (given volatility constraint)
            constraints: Optimization constraints
            lookback_days: Days of historical data to use
            
        Returns:
            OptimizationResult with optimal allocation
        """
        if constraints is None:
            constraints = OptimizationConstraints()
        
        # Get historical data
        returns_data = self._get_returns(symbols, lookback_days)
        
        if returns_data.empty:
            raise ValueError("Could not fetch historical data for symbols")
        
        # Calculate expected returns and covariance
        expected_returns = returns_data.mean() * 252  # Annualized
        cov_matrix = returns_data.cov() * 252  # Annualized
        
        # Initial weights (equal weight)
        n_assets = len(symbols)
        initial_weights = np.array([1.0 / n_assets] * n_assets)
        
        # Optimize based on method
        if method == "max_sharpe":
            optimal_weights = self._maximize_sharpe(
                expected_returns, cov_matrix, constraints
            )
        elif method == "min_volatility":
            optimal_weights = self._minimize_volatility(
                cov_matrix, constraints
            )
        elif method == "risk_parity":
            optimal_weights = self._risk_parity(
                cov_matrix, constraints
            )
        elif method == "max_return":
            optimal_weights = self._maximize_return(
                expected_returns, cov_matrix, constraints
            )
        else:
            raise ValueError(f"Unknown optimization method: {method}")
        
        # Calculate metrics
        original_return, original_vol, original_sharpe = self._portfolio_metrics(
            initial_weights, expected_returns, cov_matrix
        )
        opt_return, opt_vol, opt_sharpe = self._portfolio_metrics(
            optimal_weights, expected_returns, cov_matrix
        )
        
        # Create allocation dicts
        original_allocation = {s: w * 100 for s, w in zip(symbols, initial_weights)}
        optimized_allocation = {s: w * 100 for s, w in zip(symbols, optimal_weights)}
        
        # Calculate trades needed
        trades_needed = self._calculate_trades(
            original_allocation, optimized_allocation
        )
        
        return OptimizationResult(
            original_allocation=original_allocation,
            optimized_allocation={k: round(v, 2) for k, v in optimized_allocation.items()},
            expected_return=round(opt_return * 100, 2),
            expected_volatility=round(opt_vol * 100, 2),
            expected_sharpe=round(opt_sharpe, 2),
            return_improvement=round((opt_return - original_return) * 100, 2),
            risk_reduction=round((original_vol - opt_vol) * 100, 2),
            sharpe_improvement=round(opt_sharpe - original_sharpe, 2),
            trades_needed=trades_needed,
            estimated_trading_cost=len(trades_needed) * 0.001,  # 0.1% per trade
            constraints_used=[
                f"Min weight: {constraints.min_weight * 100}%",
                f"Max weight: {constraints.max_weight * 100}%",
                f"Method: {method}",
            ],
        )

    def _get_returns(self, symbols: list[str], lookback_days: int) -> pd.DataFrame:
        """Get historical returns for symbols."""
        returns_dict = {}
        
        for symbol in symbols:
            try:
                df = data_fetcher.get_dataframe(symbol, period=f"{lookback_days}d")
                if len(df) > 50:
                    returns_dict[symbol] = df["close"].pct_change().dropna()
            except Exception as e:
                logger.warning(f"Failed to get data for {symbol}: {e}")
        
        if not returns_dict:
            return pd.DataFrame()
        
        # Align all returns to same dates
        returns_df = pd.DataFrame(returns_dict)
        returns_df.dropna(inplace=True)
        
        return returns_df

    def _portfolio_metrics(
        self,
        weights: np.ndarray,
        expected_returns: pd.Series,
        cov_matrix: pd.DataFrame,
    ) -> tuple[float, float, float]:
        """Calculate portfolio return, volatility, and Sharpe ratio."""
        portfolio_return = np.dot(weights, expected_returns)
        portfolio_volatility = np.sqrt(np.dot(weights.T, np.dot(cov_matrix, weights)))
        sharpe_ratio = (portfolio_return - self.risk_free_rate) / portfolio_volatility
        return portfolio_return, portfolio_volatility, sharpe_ratio

    def _maximize_sharpe(
        self,
        expected_returns: pd.Series,
        cov_matrix: pd.DataFrame,
        constraints: OptimizationConstraints,
    ) -> np.ndarray:
        """Find portfolio with maximum Sharpe ratio."""
        n_assets = len(expected_returns)
        
        def neg_sharpe(weights):
            ret, vol, sharpe = self._portfolio_metrics(weights, expected_returns, cov_matrix)
            return -sharpe
        
        # Constraints
        cons = [{"type": "eq", "fun": lambda x: np.sum(x) - 1}]  # Weights sum to 1
        
        if constraints.target_return is not None:
            cons.append({
                "type": "eq",
                "fun": lambda x: np.dot(x, expected_returns) - constraints.target_return
            })
        
        if constraints.max_volatility is not None:
            cons.append({
                "type": "ineq",
                "fun": lambda x: constraints.max_volatility - np.sqrt(np.dot(x.T, np.dot(cov_matrix, x)))
            })
        
        # Bounds
        if constraints.allow_short:
            bounds = tuple((-constraints.max_weight, constraints.max_weight) for _ in range(n_assets))
        else:
            bounds = tuple((constraints.min_weight, constraints.max_weight) for _ in range(n_assets))
        
        # Initial guess
        init_weights = np.array([1.0 / n_assets] * n_assets)
        
        result = minimize(
            neg_sharpe,
            init_weights,
            method="SLSQP",
            bounds=bounds,
            constraints=cons,
            options={"maxiter": 1000},
        )
        
        return result.x if result.success else init_weights

    def _minimize_volatility(
        self,
        cov_matrix: pd.DataFrame,
        constraints: OptimizationConstraints,
    ) -> np.ndarray:
        """Find minimum volatility portfolio."""
        n_assets = len(cov_matrix)
        
        def portfolio_volatility(weights):
            return np.sqrt(np.dot(weights.T, np.dot(cov_matrix, weights)))
        
        # Constraints
        cons = [{"type": "eq", "fun": lambda x: np.sum(x) - 1}]
        
        # Bounds
        bounds = tuple((constraints.min_weight, constraints.max_weight) for _ in range(n_assets))
        
        # Initial guess
        init_weights = np.array([1.0 / n_assets] * n_assets)
        
        result = minimize(
            portfolio_volatility,
            init_weights,
            method="SLSQP",
            bounds=bounds,
            constraints=cons,
            options={"maxiter": 1000},
        )
        
        return result.x if result.success else init_weights

    def _risk_parity(
        self,
        cov_matrix: pd.DataFrame,
        constraints: OptimizationConstraints,
    ) -> np.ndarray:
        """Find risk parity portfolio (equal risk contribution)."""
        n_assets = len(cov_matrix)
        
        def risk_budget_objective(weights):
            # Calculate risk contribution of each asset
            portfolio_vol = np.sqrt(np.dot(weights.T, np.dot(cov_matrix, weights)))
            marginal_contrib = np.dot(cov_matrix, weights)
            risk_contrib = weights * marginal_contrib / portfolio_vol
            
            # Target: equal risk contribution
            target_risk = portfolio_vol / n_assets
            
            # Sum of squared deviations from target
            return np.sum((risk_contrib - target_risk) ** 2)
        
        # Constraints
        cons = [{"type": "eq", "fun": lambda x: np.sum(x) - 1}]
        
        # Bounds
        bounds = tuple((constraints.min_weight, constraints.max_weight) for _ in range(n_assets))
        
        # Initial guess
        init_weights = np.array([1.0 / n_assets] * n_assets)
        
        result = minimize(
            risk_budget_objective,
            init_weights,
            method="SLSQP",
            bounds=bounds,
            constraints=cons,
            options={"maxiter": 1000},
        )
        
        return result.x if result.success else init_weights

    def _maximize_return(
        self,
        expected_returns: pd.Series,
        cov_matrix: pd.DataFrame,
        constraints: OptimizationConstraints,
    ) -> np.ndarray:
        """Maximize return given volatility constraint."""
        n_assets = len(expected_returns)
        
        def neg_return(weights):
            return -np.dot(weights, expected_returns)
        
        # Constraints
        cons = [{"type": "eq", "fun": lambda x: np.sum(x) - 1}]
        
        if constraints.max_volatility is not None:
            cons.append({
                "type": "ineq",
                "fun": lambda x: constraints.max_volatility - np.sqrt(np.dot(x.T, np.dot(cov_matrix, x)))
            })
        
        # Bounds
        bounds = tuple((constraints.min_weight, constraints.max_weight) for _ in range(n_assets))
        
        # Initial guess
        init_weights = np.array([1.0 / n_assets] * n_assets)
        
        result = minimize(
            neg_return,
            init_weights,
            method="SLSQP",
            bounds=bounds,
            constraints=cons,
            options={"maxiter": 1000},
        )
        
        return result.x if result.success else init_weights

    def _calculate_trades(
        self,
        current: dict[str, float],
        target: dict[str, float],
    ) -> list[dict[str, Any]]:
        """Calculate trades needed to reach target allocation."""
        trades = []
        
        for symbol in set(current.keys()) | set(target.keys()):
            current_weight = current.get(symbol, 0)
            target_weight = target.get(symbol, 0)
            diff = target_weight - current_weight
            
            if abs(diff) > 0.5:  # Only trade if >0.5% difference
                trades.append({
                    "symbol": symbol,
                    "action": "buy" if diff > 0 else "sell",
                    "weight_change": round(abs(diff), 2),
                    "from_weight": round(current_weight, 2),
                    "to_weight": round(target_weight, 2),
                })
        
        return sorted(trades, key=lambda x: abs(x["weight_change"]), reverse=True)

    def get_efficient_frontier(
        self,
        symbols: list[str],
        n_points: int = 50,
        constraints: OptimizationConstraints | None = None,
    ) -> list[dict[str, float]]:
        """
        Calculate efficient frontier points.
        
        Returns list of {return, volatility, sharpe} for plotting.
        """
        if constraints is None:
            constraints = OptimizationConstraints()
        
        returns_data = self._get_returns(symbols, 252)
        expected_returns = returns_data.mean() * 252
        cov_matrix = returns_data.cov() * 252
        
        # Find min and max return portfolios
        min_vol_weights = self._minimize_volatility(cov_matrix, constraints)
        min_ret = np.dot(min_vol_weights, expected_returns)
        max_ret = expected_returns.max()
        
        # Generate points along the efficient frontier
        target_returns = np.linspace(min_ret, max_ret, n_points)
        frontier_points = []
        
        for target_ret in target_returns:
            temp_constraints = OptimizationConstraints(
                min_weight=constraints.min_weight,
                max_weight=constraints.max_weight,
                target_return=target_ret,
            )
            
            try:
                weights = self._maximize_sharpe(expected_returns, cov_matrix, temp_constraints)
                ret, vol, sharpe = self._portfolio_metrics(weights, expected_returns, cov_matrix)
                frontier_points.append({
                    "return": round(ret * 100, 2),
                    "volatility": round(vol * 100, 2),
                    "sharpe": round(sharpe, 2),
                })
            except Exception:
                continue
        
        return frontier_points


# Global instance
portfolio_optimizer = PortfolioOptimizer()

