"""
Invest-Ink Main Entry Point.

This module provides the main entry point for running the application.
"""

import logging
import sys

from rich.console import Console
from rich.panel import Panel

from invest_ink import __version__
from invest_ink.config import settings

console = Console()

# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.log_level),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)


def print_banner():
    """Print the application banner."""
    banner = """
    ██╗███╗   ██╗██╗   ██╗███████╗███████╗████████╗   ██╗███╗   ██╗██╗  ██╗
    ██║████╗  ██║██║   ██║██╔════╝██╔════╝╚══██╔══╝   ██║████╗  ██║██║ ██╔╝
    ██║██╔██╗ ██║██║   ██║█████╗  ███████╗   ██║█████╗██║██╔██╗ ██║█████╔╝ 
    ██║██║╚██╗██║╚██╗ ██╔╝██╔══╝  ╚════██║   ██║╚════╝██║██║╚██╗██║██╔═██╗ 
    ██║██║ ╚████║ ╚████╔╝ ███████╗███████║   ██║      ██║██║ ╚████║██║  ██╗
    ╚═╝╚═╝  ╚═══╝  ╚═══╝  ╚══════╝╚══════╝   ╚═╝      ╚═╝╚═╝  ╚═══╝╚═╝  ╚═╝
    """
    console.print(f"[bold blue]{banner}[/bold blue]")
    console.print(f"[dim]Production-grade Investment Analysis Platform v{__version__}[/dim]\n")


def main():
    """Main entry point."""
    print_banner()
    
    # Check for command line arguments
    if len(sys.argv) > 1:
        command = sys.argv[1].lower()
        
        if command == "api":
            # Start API server
            console.print("[green]Starting API server...[/green]")
            from invest_ink.api.main import run_server
            run_server()
        
        elif command == "cli":
            # Run CLI
            from invest_ink.cli import app
            app()
        
        else:
            # Default to CLI
            from invest_ink.cli import app
            app()
    else:
        # Show help
        console.print(Panel(
            """
[bold]Usage:[/bold]

  [cyan]invest-ink[/cyan] [command] [options]

[bold]Commands:[/bold]

  [green]quote[/green] <symbol>      Get real-time stock quote
  [green]analyze[/green] <symbol>    Analyze a stock (technical, fundamental, sentiment)
  [green]signal[/green] <symbol>     Generate trading signal
  [green]predict[/green] <symbol>    Predict future price
  [green]risk[/green] <symbol>       Assess risk
  [green]scan[/green]               Scan market for opportunities
  [green]portfolio[/green]          Manage portfolios
  [green]starter[/green]            View starter portfolios
  [green]api[/green]                Start the REST API server

[bold]Examples:[/bold]

  invest-ink quote AAPL
  invest-ink signal NVDA
  invest-ink scan --type momentum
  invest-ink api

[bold]Documentation:[/bold]

  https://github.com/yourusername/invest-ink
            """,
            title="🚀 Invest-Ink",
            subtitle="Investment Analysis Platform",
        ))


if __name__ == "__main__":
    main()

