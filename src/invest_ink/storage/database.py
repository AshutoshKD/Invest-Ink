"""
Database module for persistent storage.

Uses SQLite for development and can be upgraded to PostgreSQL for production.
"""

import logging
from datetime import datetime
from pathlib import Path
from typing import Any

from sqlalchemy import (
    create_engine,
    Column,
    Integer,
    String,
    Float,
    DateTime,
    Boolean,
    JSON,
    ForeignKey,
    Text,
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship, Session

from invest_ink.config import settings

logger = logging.getLogger(__name__)

Base = declarative_base()


# Database Models
class PortfolioModel(Base):
    """Portfolio database model."""
    __tablename__ = "portfolios"
    
    id = Column(Integer, primary_key=True)
    name = Column(String(100), unique=True, nullable=False)
    cash_balance = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    positions = relationship("PositionModel", back_populates="portfolio", cascade="all, delete-orphan")
    transactions = relationship("TransactionModel", back_populates="portfolio", cascade="all, delete-orphan")


class PositionModel(Base):
    """Position database model."""
    __tablename__ = "positions"
    
    id = Column(Integer, primary_key=True)
    portfolio_id = Column(Integer, ForeignKey("portfolios.id"), nullable=False)
    symbol = Column(String(20), nullable=False)
    quantity = Column(Float, nullable=False)
    average_cost = Column(Float, nullable=False)
    current_price = Column(Float, default=0.0)
    position_type = Column(String(20), default="long")
    asset_class = Column(String(20), default="equity")
    sector = Column(String(50))
    
    portfolio = relationship("PortfolioModel", back_populates="positions")


class TransactionModel(Base):
    """Transaction database model."""
    __tablename__ = "transactions"
    
    id = Column(Integer, primary_key=True)
    portfolio_id = Column(Integer, ForeignKey("portfolios.id"), nullable=False)
    symbol = Column(String(20), nullable=False)
    transaction_type = Column(String(10), nullable=False)  # buy, sell
    quantity = Column(Float, nullable=False)
    price = Column(Float, nullable=False)
    fees = Column(Float, default=0.0)
    date = Column(DateTime, default=datetime.utcnow)
    notes = Column(Text)
    
    portfolio = relationship("PortfolioModel", back_populates="transactions")


class WatchlistModel(Base):
    """Watchlist database model."""
    __tablename__ = "watchlists"
    
    id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False)
    symbols = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class AlertModel(Base):
    """Price alert database model."""
    __tablename__ = "alerts"
    
    id = Column(Integer, primary_key=True)
    symbol = Column(String(20), nullable=False)
    alert_type = Column(String(20), nullable=False)  # price_above, price_below, etc.
    target_value = Column(Float, nullable=False)
    is_active = Column(Boolean, default=True)
    triggered_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)


class SignalHistoryModel(Base):
    """Signal history database model."""
    __tablename__ = "signal_history"
    
    id = Column(Integer, primary_key=True)
    symbol = Column(String(20), nullable=False)
    signal = Column(String(20), nullable=False)
    confidence = Column(Float)
    composite_score = Column(Float)
    target_price = Column(Float)
    current_price = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)


class Database:
    """Database manager."""
    
    def __init__(self, url: str | None = None):
        self.url = url or settings.database_url
        
        # Ensure data directory exists for SQLite
        if self.url.startswith("sqlite"):
            db_path = Path(self.url.replace("sqlite:///", ""))
            db_path.parent.mkdir(parents=True, exist_ok=True)
        
        self.engine = create_engine(self.url, echo=settings.debug)
        self.SessionLocal = sessionmaker(bind=self.engine)
        
        # Create tables
        Base.metadata.create_all(self.engine)
        logger.info(f"Database initialized: {self.url}")
    
    def get_session(self) -> Session:
        """Get a new database session."""
        return self.SessionLocal()
    
    def close(self):
        """Close database connection."""
        self.engine.dispose()
    
    # Portfolio operations
    def create_portfolio(self, name: str, cash_balance: float = 0.0) -> PortfolioModel:
        """Create a new portfolio."""
        with self.get_session() as session:
            portfolio = PortfolioModel(name=name, cash_balance=cash_balance)
            session.add(portfolio)
            session.commit()
            session.refresh(portfolio)
            return portfolio
    
    def get_portfolio(self, name: str) -> PortfolioModel | None:
        """Get portfolio by name."""
        with self.get_session() as session:
            return session.query(PortfolioModel).filter(PortfolioModel.name == name).first()
    
    def list_portfolios(self) -> list[PortfolioModel]:
        """List all portfolios."""
        with self.get_session() as session:
            return session.query(PortfolioModel).all()
    
    def delete_portfolio(self, name: str):
        """Delete a portfolio."""
        with self.get_session() as session:
            portfolio = session.query(PortfolioModel).filter(PortfolioModel.name == name).first()
            if portfolio:
                session.delete(portfolio)
                session.commit()
    
    # Watchlist operations
    def create_watchlist(self, name: str, symbols: list[str] | None = None) -> WatchlistModel:
        """Create a new watchlist."""
        with self.get_session() as session:
            watchlist = WatchlistModel(name=name, symbols=symbols or [])
            session.add(watchlist)
            session.commit()
            session.refresh(watchlist)
            return watchlist
    
    def get_watchlist(self, name: str) -> WatchlistModel | None:
        """Get watchlist by name."""
        with self.get_session() as session:
            return session.query(WatchlistModel).filter(WatchlistModel.name == name).first()
    
    def add_to_watchlist(self, name: str, symbol: str):
        """Add symbol to watchlist."""
        with self.get_session() as session:
            watchlist = session.query(WatchlistModel).filter(WatchlistModel.name == name).first()
            if watchlist and symbol not in watchlist.symbols:
                watchlist.symbols = watchlist.symbols + [symbol]
                session.commit()
    
    def remove_from_watchlist(self, name: str, symbol: str):
        """Remove symbol from watchlist."""
        with self.get_session() as session:
            watchlist = session.query(WatchlistModel).filter(WatchlistModel.name == name).first()
            if watchlist and symbol in watchlist.symbols:
                watchlist.symbols = [s for s in watchlist.symbols if s != symbol]
                session.commit()
    
    # Alert operations
    def create_alert(
        self, symbol: str, alert_type: str, target_value: float
    ) -> AlertModel:
        """Create a price alert."""
        with self.get_session() as session:
            alert = AlertModel(
                symbol=symbol.upper(),
                alert_type=alert_type,
                target_value=target_value,
            )
            session.add(alert)
            session.commit()
            session.refresh(alert)
            return alert
    
    def get_active_alerts(self) -> list[AlertModel]:
        """Get all active alerts."""
        with self.get_session() as session:
            return session.query(AlertModel).filter(AlertModel.is_active == True).all()
    
    def trigger_alert(self, alert_id: int):
        """Mark alert as triggered."""
        with self.get_session() as session:
            alert = session.query(AlertModel).filter(AlertModel.id == alert_id).first()
            if alert:
                alert.is_active = False
                alert.triggered_at = datetime.utcnow()
                session.commit()
    
    # Signal history operations
    def save_signal(
        self,
        symbol: str,
        signal: str,
        confidence: float,
        composite_score: float,
        target_price: float | None,
        current_price: float,
    ) -> SignalHistoryModel:
        """Save signal to history."""
        with self.get_session() as session:
            signal_record = SignalHistoryModel(
                symbol=symbol.upper(),
                signal=signal,
                confidence=confidence,
                composite_score=composite_score,
                target_price=target_price,
                current_price=current_price,
            )
            session.add(signal_record)
            session.commit()
            session.refresh(signal_record)
            return signal_record
    
    def get_signal_history(self, symbol: str, limit: int = 10) -> list[SignalHistoryModel]:
        """Get signal history for a symbol."""
        with self.get_session() as session:
            return (
                session.query(SignalHistoryModel)
                .filter(SignalHistoryModel.symbol == symbol.upper())
                .order_by(SignalHistoryModel.created_at.desc())
                .limit(limit)
                .all()
            )


# Global database instance
_db: Database | None = None


def get_db() -> Database:
    """Get or create database instance."""
    global _db
    if _db is None:
        _db = Database()
    return _db

