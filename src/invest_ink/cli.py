"""
Invest-Ink Command Line Interface.

Provides easy access to all investment analysis features from the terminal.
"""

import json
import sys
from typing import Optional

import typer
from rich.console import Console
from rich.table import Table
from rich.panel import Panel
from rich.progress import Progress, SpinnerColumn, TextColumn
from rich import print as rprint

from invest_ink import __version__
from invest_ink.data.fetcher import data_fetcher
from invest_ink.analysis.technical import technical_analyzer
from invest_ink.analysis.fundamental import fundamental_analyzer
from invest_ink.analysis.sentiment import sentiment_analyzer
from invest_ink.prediction.engine import prediction_engine
from invest_ink.signals.generator import signal_generator, SignalType
from invest_ink.risk.assessment import risk_assessor
from invest_ink.scanner.market import market_scanner, ScanCriteria, ScanType
from invest_ink.portfolio.manager import portfolio_manager

app = typer.Typer(
    name="invest-ink",
    help="🚀 Invest-Ink: Production-grade Investment Analysis Platform",
    add_completion=False,
)
console = Console()


def print_disclaimer():
    """Print investment disclaimer."""
    console.print(
        Panel(
            "[yellow]DISCLAIMER: This tool is for informational purposes only. "
            "It does not constitute financial advice. Trading involves substantial "
            "risk of loss. Past performance does not guarantee future results. "
            "Always do your own research and consult with a qualified financial advisor.[/yellow]",
            title="⚠️ Important",
            border_style="yellow",
        )
    )


@app.command()
def version():
    """Show version information."""
    console.print(f"[bold blue]Invest-Ink[/bold blue] v{__version__}")


@app.command()
def quote(symbol: str):
    """Get real-time quote for a stock."""
    with Progress(
        SpinnerColumn(),
        TextColumn("[progress.description]{task.description}"),
        console=console,
    ) as progress:
        progress.add_task(f"Fetching quote for {symbol}...", total=None)
        try:
            q = data_fetcher.get_quote(symbol)
        except Exception as e:
            console.print(f"[red]Error: {e}[/red]")
            raise typer.Exit(1)
    
    change_color = "green" if q.change >= 0 else "red"
    
    # Detect Indian stock (NSE/BSE)
    is_indian = symbol.upper().endswith(".NS") or symbol.upper().endswith(".BO")
    currency = "₹" if is_indian else "$"
    market_flag = "🇮🇳" if is_indian else "🇺🇸"
    
    table = Table(title=f"{market_flag} {q.symbol} - {q.name or 'N/A'}")
    table.add_column("Metric", style="cyan")
    table.add_column("Value", style="white")
    
    table.add_row("Price", f"{currency}{q.price:,.2f}")
    table.add_row("Change", f"[{change_color}]{q.change:+.2f} ({q.change_percent:+.2f}%)[/{change_color}]")
    table.add_row("Volume", f"{q.volume:,}")
    table.add_row("Market Cap", f"{currency}{q.market_cap:,.0f}" if q.market_cap else "N/A")
    table.add_row("P/E Ratio", f"{q.pe_ratio:.2f}" if q.pe_ratio else "N/A")
    table.add_row("52W High", f"{currency}{q.fifty_two_week_high:,.2f}" if q.fifty_two_week_high else "N/A")
    table.add_row("52W Low", f"{currency}{q.fifty_two_week_low:,.2f}" if q.fifty_two_week_low else "N/A")
    
    console.print(table)


@app.command()
def analyze(
    symbol: str,
    analysis_type: str = typer.Option("all", "--type", "-t", help="Type: technical, fundamental, sentiment, all"),
):
    """Analyze a stock with technical, fundamental, or sentiment analysis."""
    symbol = symbol.upper()
    
    with Progress(
        SpinnerColumn(),
        TextColumn("[progress.description]{task.description}"),
        console=console,
    ) as progress:
        if analysis_type in ["all", "technical"]:
            task = progress.add_task("Running technical analysis...", total=None)
            try:
                df = data_fetcher.get_dataframe(symbol, period="2y")
                tech = technical_analyzer.analyze(df)
                tech.symbol = symbol
                progress.update(task, completed=True)
                
                table = Table(title=f"📊 Technical Analysis: {symbol}")
                table.add_column("Indicator", style="cyan")
                table.add_column("Signal", style="white")
                table.add_column("Score", style="white")
                
                for ind in tech.indicators[:8]:
                    signal_color = "green" if ind.signal == "bullish" else "red" if ind.signal == "bearish" else "yellow"
                    table.add_row(ind.name, f"[{signal_color}]{ind.signal.upper()}[/{signal_color}]", f"{ind.value:.2f}")
                
                console.print(table)
                
                rec_color = "green" if "BUY" in tech.recommendation else "red" if "SELL" in tech.recommendation else "yellow"
                console.print(f"\n[bold]Trend:[/bold] {tech.trend.value}")
                console.print(f"[bold]Score:[/bold] {tech.overall_score:.1f} / Confidence: {tech.confidence:.1f}%")
                console.print(f"[bold]Recommendation:[/bold] [{rec_color}]{tech.recommendation}[/{rec_color}]")
                
            except Exception as e:
                console.print(f"[red]Technical analysis error: {e}[/red]")
        
        if analysis_type in ["all", "fundamental"]:
            task = progress.add_task("Running fundamental analysis...", total=None)
            try:
                fundamentals = data_fetcher.get_fundamentals(symbol)
                fund = fundamental_analyzer.analyze(fundamentals)
                progress.update(task, completed=True)
                
                console.print(f"\n[bold cyan]💰 Fundamental Analysis: {symbol}[/bold cyan]")
                console.print(f"Valuation: {fund.valuation_rating.value}")
                console.print(f"Quality: {fund.quality_rating.value}")
                console.print(f"Financial Health: {fund.financial_health_rating.value}")
                console.print(f"Overall Score: {fund.overall_score:.1f}")
                
                if fund.fair_value_estimate:
                    console.print(f"Fair Value Estimate: ${fund.fair_value_estimate:.2f}")
                    if fund.upside_potential:
                        color = "green" if fund.upside_potential > 0 else "red"
                        console.print(f"Upside Potential: [{color}]{fund.upside_potential:+.1f}%[/{color}]")
                
            except Exception as e:
                console.print(f"[red]Fundamental analysis error: {e}[/red]")
        
        if analysis_type in ["all", "sentiment"]:
            task = progress.add_task("Running sentiment analysis...", total=None)
            try:
                sent = sentiment_analyzer.analyze(symbol)
                progress.update(task, completed=True)
                
                sent_color = "green" if sent.overall_score > 20 else "red" if sent.overall_score < -20 else "yellow"
                console.print(f"\n[bold cyan]📰 Sentiment Analysis: {symbol}[/bold cyan]")
                console.print(f"Sentiment: [{sent_color}]{sent.overall_sentiment.value}[/{sent_color}]")
                console.print(f"Score: {sent.overall_score:.1f}")
                console.print(f"Trend: {sent.sentiment_trend}")
                
            except Exception as e:
                console.print(f"[red]Sentiment analysis error: {e}[/red]")
    
    print_disclaimer()


@app.command()
def signal(symbol: str):
    """Generate trading signal for a stock."""
    symbol = symbol.upper()
    
    with Progress(
        SpinnerColumn(),
        TextColumn("[progress.description]{task.description}"),
        console=console,
    ) as progress:
        progress.add_task(f"Generating signal for {symbol}...", total=None)
        try:
            sig = signal_generator.generate_signal(symbol, include_details=False)
        except Exception as e:
            console.print(f"[red]Error: {e}[/red]")
            raise typer.Exit(1)
    
    # Signal color
    if sig.signal in [SignalType.STRONG_BUY, SignalType.BUY]:
        signal_color = "green"
    elif sig.signal in [SignalType.STRONG_SELL, SignalType.SELL]:
        signal_color = "red"
    else:
        signal_color = "yellow"
    
    console.print(Panel(
        f"[bold {signal_color}]{sig.signal.value}[/bold {signal_color}]",
        title=f"🎯 Signal: {symbol}",
        subtitle=f"Confidence: {sig.confidence:.1f}%",
    ))
    
    table = Table()
    table.add_column("Metric", style="cyan")
    table.add_column("Value", style="white")
    
    table.add_row("Current Price", f"${sig.current_price:,.2f}")
    table.add_row("Target Price", f"${sig.target_price:,.2f}" if sig.target_price else "N/A")
    table.add_row("Stop Loss", f"${sig.stop_loss:,.2f}" if sig.stop_loss else "N/A")
    table.add_row("Upside", f"{sig.upside_potential:+.1f}%" if sig.upside_potential else "N/A")
    table.add_row("Downside Risk", f"{sig.downside_risk:.1f}%" if sig.downside_risk else "N/A")
    table.add_row("Risk/Reward", f"{sig.risk_reward_ratio:.2f}" if sig.risk_reward_ratio else "N/A")
    table.add_row("Position Size", f"{sig.position_size_suggestion:.1f}%")
    table.add_row("Composite Score", f"{sig.composite_score:.1f}")
    
    console.print(table)
    
    # Bullish reasons
    if sig.bullish_reasons:
        console.print("\n[bold green]Bullish Factors:[/bold green]")
        for reason in sig.bullish_reasons[:4]:
            console.print(f"  • {reason}")
    
    # Bearish reasons
    if sig.bearish_reasons:
        console.print("\n[bold red]Bearish Factors:[/bold red]")
        for reason in sig.bearish_reasons[:4]:
            console.print(f"  • {reason}")
    
    print_disclaimer()


@app.command()
def predict(
    symbol: str,
    days: int = typer.Option(30, "--days", "-d", help="Prediction horizon in days"),
):
    """Predict future price movement for a stock."""
    symbol = symbol.upper()
    
    with Progress(
        SpinnerColumn(),
        TextColumn("[progress.description]{task.description}"),
        console=console,
    ) as progress:
        progress.add_task(f"Generating {days}-day prediction for {symbol}...", total=None)
        try:
            df = data_fetcher.get_dataframe(symbol, period="2y")
            pred = prediction_engine.predict(df, symbol, horizon_days=days, include_daily=False)
        except Exception as e:
            console.print(f"[red]Error: {e}[/red]")
            raise typer.Exit(1)
    
    change_color = "green" if pred.predicted_change_pct > 0 else "red"
    
    console.print(Panel(
        f"[bold {change_color}]{pred.predicted_change_pct:+.2f}%[/bold {change_color}]",
        title=f"🔮 {days}-Day Prediction: {symbol}",
        subtitle=f"Direction: {pred.predicted_direction.value}",
    ))
    
    table = Table()
    table.add_column("Metric", style="cyan")
    table.add_column("Value", style="white")
    
    table.add_row("Current Price", f"${pred.current_price:,.2f}")
    table.add_row("Predicted Price", f"${pred.predicted_price:,.2f}")
    table.add_row("Price Range", f"${pred.price_lower_bound:,.2f} - ${pred.price_upper_bound:,.2f}")
    table.add_row("Confidence", f"{pred.confidence:.1f}%")
    table.add_row("Model Agreement", f"{pred.model_agreement:.1f}%")
    table.add_row("Volatility Forecast", f"{pred.volatility_forecast:.1f}%")
    
    console.print(table)
    
    # Model breakdown
    console.print("\n[bold]Model Predictions:[/bold]")
    for mp in pred.model_predictions:
        color = "green" if mp.predicted_change_pct > 0 else "red"
        console.print(f"  • {mp.model_name}: [{color}]{mp.predicted_change_pct:+.1f}%[/{color}] (conf: {mp.confidence:.0f}%)")
    
    print_disclaimer()


@app.command()
def risk(symbol: str):
    """Assess risk for a stock."""
    symbol = symbol.upper()
    
    with Progress(
        SpinnerColumn(),
        TextColumn("[progress.description]{task.description}"),
        console=console,
    ) as progress:
        progress.add_task(f"Assessing risk for {symbol}...", total=None)
        try:
            assessment = risk_assessor.assess(symbol)
        except Exception as e:
            console.print(f"[red]Error: {e}[/red]")
            raise typer.Exit(1)
    
    # Risk color
    if assessment.overall_risk_level.value in ["very_low", "low"]:
        risk_color = "green"
    elif assessment.overall_risk_level.value == "moderate":
        risk_color = "yellow"
    else:
        risk_color = "red"
    
    console.print(Panel(
        f"[bold {risk_color}]{assessment.overall_risk_level.value.upper()}[/bold {risk_color}]",
        title=f"⚠️ Risk Assessment: {symbol}",
        subtitle=f"Score: {assessment.overall_risk_score:.1f}/100",
    ))
    
    table = Table()
    table.add_column("Metric", style="cyan")
    table.add_column("Value", style="white")
    
    table.add_row("Volatility (30d)", f"{assessment.volatility_30d:.1f}%")
    table.add_row("Beta", f"{assessment.beta:.2f}")
    table.add_row("Max Drawdown (1Y)", f"{assessment.max_drawdown_1y:.1f}%")
    table.add_row("Sharpe Ratio", f"{assessment.sharpe_ratio:.2f}")
    table.add_row("VaR (95% daily)", f"{assessment.var_95_daily:.2f}%")
    table.add_row("Suitable For", ", ".join(assessment.suitable_for) if assessment.suitable_for else "Aggressive only")
    
    console.print(table)
    
    if assessment.warnings:
        console.print("\n[bold red]Warnings:[/bold red]")
        for warning in assessment.warnings:
            console.print(f"  {warning}")
    
    if assessment.recommendations:
        console.print("\n[bold blue]Recommendations:[/bold blue]")
        for rec in assessment.recommendations:
            console.print(f"  • {rec}")


@app.command()
def scan(
    scan_type: str = typer.Option("momentum", "--type", "-t", help="Scan type: momentum, value, oversold, dividend"),
    max_results: int = typer.Option(10, "--max", "-m", help="Maximum results"),
    market: str = typer.Option("US", "--market", help="Market: US or IN (India - NSE/BSE)"),
):
    """Scan market for opportunities. Use --market IN for Indian stocks (NSE/BSE)."""
    try:
        st = ScanType(scan_type)
    except ValueError:
        console.print(f"[red]Invalid scan type: {scan_type}[/red]")
        console.print(f"Valid types: {', '.join(t.value for t in ScanType)}")
        raise typer.Exit(1)
    
    # Import scanner with market selection
    from invest_ink.scanner.market import MarketScanner
    scanner = MarketScanner(market=market)
    
    market_name = "🇮🇳 India (NSE)" if market.upper() == "IN" else "🇺🇸 US"
    
    with Progress(
        SpinnerColumn(),
        TextColumn("[progress.description]{task.description}"),
        console=console,
    ) as progress:
        progress.add_task(f"Running {scan_type} scan on {market_name}...", total=None)
        criteria = ScanCriteria(scan_type=st, max_results=max_results)
        summary = scanner.scan(criteria)
    
    console.print(f"\n[bold]🔍 {scan_type.upper()} Scan Results ({market_name})[/bold]")
    console.print(f"Scanned: {summary.total_scanned} | Matches: {summary.matches_found}")
    
    if summary.results:
        table = Table()
        table.add_column("Symbol", style="cyan")
        table.add_column("Name", style="white")
        table.add_column("Price", style="white")
        table.add_column("Change", style="white")
        table.add_column("Score", style="white")
        table.add_column("Signal", style="white")
        
        currency = "₹" if market.upper() == "IN" else "$"
        for r in summary.results:
            change_color = "green" if r.change_pct >= 0 else "red"
            signal_color = "green" if "BUY" in r.signal else "red" if "SELL" in r.signal else "yellow"
            
            table.add_row(
                r.symbol,
                (r.name or "N/A")[:20],
                f"{currency}{r.price:,.2f}",
                f"[{change_color}]{r.change_pct:+.1f}%[/{change_color}]",
                f"{r.overall_score:.1f}",
                f"[{signal_color}]{r.signal}[/{signal_color}]",
            )
        
        console.print(table)
    else:
        console.print("[yellow]No matches found[/yellow]")
    
    print_disclaimer()


@app.command()
def portfolio(
    action: str = typer.Argument("list", help="Action: list, create, show, add, sell"),
    name: Optional[str] = typer.Option(None, "--name", "-n", help="Portfolio name"),
    symbol: Optional[str] = typer.Option(None, "--symbol", "-s", help="Stock symbol"),
    quantity: Optional[float] = typer.Option(None, "--quantity", "-q", help="Quantity"),
    price: Optional[float] = typer.Option(None, "--price", "-p", help="Price"),
):
    """Manage your portfolios."""
    if action == "list":
        portfolios = portfolio_manager.list_portfolios()
        if portfolios:
            console.print("[bold]Your Portfolios:[/bold]")
            for p in portfolios:
                console.print(f"  • {p}")
        else:
            console.print("[yellow]No portfolios found. Create one with: invest-ink portfolio create -n 'My Portfolio'[/yellow]")
    
    elif action == "create":
        if not name:
            console.print("[red]Please provide a name with --name[/red]")
            raise typer.Exit(1)
        try:
            portfolio_manager.create_portfolio(name)
            console.print(f"[green]Created portfolio: {name}[/green]")
        except ValueError as e:
            console.print(f"[red]{e}[/red]")
    
    elif action == "show":
        if not name:
            console.print("[red]Please provide a portfolio name with --name[/red]")
            raise typer.Exit(1)
        
        p = portfolio_manager.get_portfolio(name)
        if not p:
            console.print(f"[red]Portfolio '{name}' not found[/red]")
            raise typer.Exit(1)
        
        portfolio_manager.update_prices(name)
        
        console.print(f"\n[bold]📊 Portfolio: {p.name}[/bold]")
        console.print(f"Total Value: ${p.total_value:,.2f}")
        console.print(f"Cash: ${p.cash_balance:,.2f}")
        
        pnl_color = "green" if p.total_pnl >= 0 else "red"
        console.print(f"Total P&L: [{pnl_color}]${p.total_pnl:,.2f} ({p.total_pnl_pct:+.2f}%)[/{pnl_color}]")
        
        if p.positions:
            table = Table()
            table.add_column("Symbol", style="cyan")
            table.add_column("Qty", style="white")
            table.add_column("Avg Cost", style="white")
            table.add_column("Current", style="white")
            table.add_column("Value", style="white")
            table.add_column("P&L", style="white")
            
            for pos in p.positions:
                pnl_color = "green" if pos.unrealized_pnl >= 0 else "red"
                table.add_row(
                    pos.symbol,
                    f"{pos.quantity:.2f}",
                    f"${pos.average_cost:.2f}",
                    f"${pos.current_price:.2f}",
                    f"${pos.market_value:,.2f}",
                    f"[{pnl_color}]${pos.unrealized_pnl:,.2f}[/{pnl_color}]",
                )
            
            console.print(table)
    
    elif action == "add":
        if not all([name, symbol, quantity, price]):
            console.print("[red]Please provide --name, --symbol, --quantity, and --price[/red]")
            raise typer.Exit(1)
        
        try:
            portfolio_manager.add_position(name, symbol, quantity, price)
            console.print(f"[green]Added {quantity} {symbol} @ ${price} to {name}[/green]")
        except ValueError as e:
            console.print(f"[red]{e}[/red]")
    
    elif action == "sell":
        if not all([name, symbol, quantity, price]):
            console.print("[red]Please provide --name, --symbol, --quantity, and --price[/red]")
            raise typer.Exit(1)
        
        try:
            pnl = portfolio_manager.sell_position(name, symbol, quantity, price)
            pnl_color = "green" if pnl >= 0 else "red"
            console.print(f"[{pnl_color}]Sold {quantity} {symbol} @ ${price}. Realized P&L: ${pnl:,.2f}[/{pnl_color}]")
        except ValueError as e:
            console.print(f"[red]{e}[/red]")


@app.command()
def starter(
    risk_level: str = typer.Option("moderate", "--risk", "-r", help="Risk level: conservative, moderate, aggressive"),
):
    """Show starter portfolio recommendations."""
    try:
        starter = portfolio_manager.get_starter_portfolio(risk_level)
    except ValueError:
        console.print(f"[red]Invalid risk level. Use: conservative, moderate, aggressive[/red]")
        raise typer.Exit(1)
    
    console.print(Panel(
        f"[bold]{starter.description}[/bold]",
        title=f"🚀 {starter.name}",
        subtitle=f"Risk Level: {starter.risk_level}",
    ))
    
    table = Table()
    table.add_column("Symbol", style="cyan")
    table.add_column("Allocation", style="white")
    
    for symbol, pct in starter.allocation.items():
        table.add_row(symbol, f"{pct:.1f}%")
    
    console.print(table)
    
    console.print(f"\n[bold]Expected Returns:[/bold]")
    console.print(f"  • Annual Return: {starter.expected_return:.1f}%")
    console.print(f"  • Volatility: {starter.expected_volatility:.1f}%")
    console.print(f"  • Sharpe Ratio: {starter.expected_sharpe:.2f}")
    console.print(f"  • Min Investment: ${starter.min_investment:,.0f}")
    
    console.print(f"\n[bold]Rationale:[/bold]")
    for r in starter.rationale:
        console.print(f"  • {r}")
    
    print_disclaimer()


def main():
    """Main entry point."""
    app()


if __name__ == "__main__":
    main()

