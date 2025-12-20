# 🚀 Invest-Ink

**Production-grade Investment Analysis Platform**

A comprehensive Python application for investment analysis, portfolio optimization, and trading signals. Combines technical analysis, fundamental analysis, ML-based predictions, and risk assessment for maximum accuracy.

> 📖 **[See Complete Feature Guide →](docs/FEATURES.md)** - Detailed documentation with examples

> ⚠️ **DISCLAIMER**: This software is for educational and informational purposes only. It does not constitute financial advice. Trading involves substantial risk of loss. Past performance does not guarantee future results. Always do your own research and consult with a qualified financial advisor.

---

## ✨ Features

### 📊 Technical Analysis
- **20+ indicators**: RSI, MACD, Stochastic, Bollinger Bands, ADX, CCI, Williams %R, and more
- **Trend detection**: Identifies uptrends, downtrends, and consolidation patterns
- **Support/Resistance**: Automatic identification of key price levels
- **Weighted scoring**: Each indicator contributes to an overall score based on historical reliability

### 💰 Fundamental Analysis
- **Valuation metrics**: P/E, PEG, P/B, P/S ratios with sector-adjusted benchmarks
- **Quality assessment**: ROE, ROA, profit margins, operating efficiency
- **Financial health**: Debt ratios, liquidity metrics, free cash flow analysis
- **Growth analysis**: Revenue and earnings growth tracking

### 🔮 ML Predictions
- **Ensemble models**: Combines Random Forest, XGBoost, Gradient Boosting, and Ridge Regression
- **Time series forecasting**: 30-day price predictions with confidence intervals
- **Cross-validation**: Uses time-series split for accurate out-of-sample testing
- **Multiple timeframes**: Short, medium, and long-term predictions

### 📰 Sentiment Analysis
- **News sentiment**: VADER-based NLP analysis of news headlines
- **Market sentiment**: VIX-based fear/greed indicators
- **Trend tracking**: Monitors sentiment changes over time

### ⚠️ Risk Assessment
- **Volatility metrics**: 30-day and 90-day annualized volatility
- **Value at Risk (VaR)**: 95% and 99% daily VaR calculations
- **Beta analysis**: Market correlation and systematic risk
- **Drawdown analysis**: Maximum historical drawdown tracking
- **Sharpe & Sortino**: Risk-adjusted return metrics

### 🎯 Trading Signals
- **Composite signals**: Combines all analyses into actionable signals
- **Confidence scoring**: Each signal includes a confidence percentage
- **Price targets**: Automated target price and stop-loss calculations
- **Risk/Reward ratios**: Position sizing suggestions based on risk profile

### 📈 Portfolio Management
- **Portfolio tracking**: Track positions, P&L, and allocations
- **Portfolio optimization**: Mean-variance optimization (Markowitz)
- **Starter portfolios**: Pre-built portfolios for different risk levels
- **Rebalancing suggestions**: Automatic identification of overweight positions

### 🔍 Market Scanner
- **Momentum scans**: Find stocks with strong price momentum
- **Value scans**: Identify undervalued opportunities
- **Oversold scans**: Technical bounce candidates
- **Dividend scans**: High-yield opportunities

---

## 🛠️ Installation

### Prerequisites
- Python 3.11 or higher
- pip or conda

### Quick Start

```bash
# Clone the repository
git clone https://github.com/yourusername/invest-ink.git
cd invest-ink

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Install the package
pip install -e .

# Copy environment file
cp .env.example .env
```

### Optional API Keys

For enhanced features, add these to your `.env` file:
- `NEWS_API_KEY`: For news sentiment analysis (free at newsapi.org)
- `ALPHA_VANTAGE_API_KEY`: Additional data source
- `POLYGON_API_KEY`: Real-time data

### Frontend Setup (Next.js Dashboard)

```bash
# Navigate to frontend directory
cd frontend

# Install Node.js dependencies
npm install

# Copy environment file
cp .env.local.example .env.local

# Start development server
npm run dev
```

The frontend will be available at `http://localhost:3000`

> **Note:** Make sure the backend API is running on port 8000 before starting the frontend.

---

## 🚀 Usage

### Quick Reference

| Command | Description | Example |
|---------|-------------|---------|
| `quote` | Get real-time stock price & stats | `invest-ink quote AAPL` |
| `analyze` | Technical/Fundamental/Sentiment analysis | `invest-ink analyze AAPL --type technical` |
| `signal` | Generate BUY/SELL/HOLD trading signal | `invest-ink signal NVDA` |
| `predict` | ML-based price prediction (30 days) | `invest-ink predict TSLA --days 30` |
| `risk` | Risk assessment (VaR, volatility, beta) | `invest-ink risk META` |
| `scan` | Scan market for opportunities | `invest-ink scan --type momentum` |
| `portfolio` | Manage portfolios & positions | `invest-ink portfolio show -n "My Portfolio"` |
| `starter` | View starter portfolio templates | `invest-ink starter --risk moderate` |

---

### Command Line Interface

#### 📈 `quote` - Get Real-Time Stock Quote

```bash
invest-ink quote AAPL
```

**Output:**
| Metric | Value |
|--------|-------|
| Price | $273.67 |
| Change | +1.48 (+0.54%) |
| Volume | 111,198,501 |
| Market Cap | $4.06T |
| P/E Ratio | 36.64 |
| 52W High/Low | $288.62 / $169.21 |

---

#### 📊 `analyze` - Comprehensive Stock Analysis

```bash
# Full analysis (technical + fundamental + sentiment)
invest-ink analyze AAPL

# Technical analysis only (RSI, MACD, Bollinger, etc.)
invest-ink analyze AAPL --type technical

# Fundamental analysis only (P/E, ROE, margins, etc.)
invest-ink analyze AAPL --type fundamental

# Sentiment analysis only (news sentiment, market mood)
invest-ink analyze AAPL --type sentiment
```

**Technical Output:**
| Indicator | Signal | Value |
|-----------|--------|-------|
| RSI (14) | NEUTRAL | 49.02 |
| MACD | BEARISH | 1.02 |
| Stochastic | NEUTRAL | 31.01 |
| EMA Crossover | BULLISH | 1.02 |
| ADX | NEUTRAL | 23.91 |

**Result:** Trend: `strong_uptrend`, Score: `13.2`, Recommendation: `BUY`

---

#### 🎯 `signal` - Generate Trading Signal

```bash
invest-ink signal NVDA
```

**Output:**
| Metric | Value |
|--------|-------|
| Signal | **BUY** |
| Confidence | 60.6% |
| Current Price | $180.99 |
| Target Price | $252.27 |
| Stop Loss | $175.32 |
| Upside Potential | +39.4% |
| Risk/Reward | 12.57 |
| Position Size | 4.5% of portfolio |

**Bullish Factors:**
- 📈 Strong uptrend in place
- 💰 Excellent profit margins
- 🤖 ML predicts +44.9% return

**Bearish Factors:**
- ⚠️ Overvalued vs sector (P/E)
- ⚠️ Very high P/B ratio

---

#### 🔮 `predict` - ML Price Prediction

```bash
# 30-day prediction (default)
invest-ink predict AAPL

# Custom horizon
invest-ink predict TSLA --days 60
```

**Output:**
| Metric | Value |
|--------|-------|
| Current Price | $273.67 |
| Predicted Price | $261.10 |
| Predicted Change | -4.07% |
| Price Range | $204.82 - $323.10 |
| Confidence | 37.9% |
| Model Agreement | 75.0% |
| Volatility Forecast | 13.6% |

**Model Breakdown:**
- Prophet: +0.0% (conf: 0%)
- Random Forest: +0.7% (conf: 52%)
- XGBoost: -0.5% (conf: 48%)
- Gradient Boosting: -12.2% (conf: 51%)

---

#### ⚠️ `risk` - Risk Assessment

```bash
invest-ink risk AAPL
```

**Output:**
| Metric | Value |
|--------|-------|
| Risk Level | **MODERATE** |
| Risk Score | 55.8/100 |
| Volatility (30d) | 15.3% |
| Beta | 1.17 |
| Max Drawdown (1Y) | 33.4% |
| Sharpe Ratio | 0.59 |
| VaR (95% daily) | 2.70% |
| Suitable For | moderate, aggressive |

**Warnings:**
- ⚠️ Large historical drawdowns
- 🔴 Tail risk detected (kurtosis: 13.50)

---

#### 🔍 `scan` - Market Scanner

```bash
# Find momentum stocks
invest-ink scan --type momentum --max 10

# Find undervalued stocks
invest-ink scan --type value --max 5

# Find oversold bounces
invest-ink scan --type oversold

# Find dividend stocks
invest-ink scan --type dividend
```

**Scan Types:**
| Type | What It Finds |
|------|---------------|
| `momentum` | Stocks with strong price momentum and uptrends |
| `value` | Undervalued stocks based on P/E, P/B, fundamentals |
| `oversold` | Technically oversold stocks (RSI < 30) |
| `overbought` | Overbought stocks for potential exits |
| `dividend` | High dividend yield opportunities |
| `quality` | High-quality businesses (strong ROE, margins) |
| `breakout` | Stocks breaking resistance levels |

**Example Output:**
| Symbol | Name | Price | Change | Score | Signal |
|--------|------|-------|--------|-------|--------|
| JNJ | Johnson & Johnson | $206.37 | -0.9% | 27.9 | WATCH |
| JPM | JP Morgan Chase | $317.21 | +1.3% | 26.8 | WATCH |
| NVDA | NVIDIA Corporation | $180.99 | +3.9% | 13.2 | WATCH |

---

#### 📂 `portfolio` - Portfolio Management

```bash
# List all portfolios
invest-ink portfolio list

# Create a new portfolio
invest-ink portfolio create -n "My Portfolio"

# View portfolio details
invest-ink portfolio show -n "My Portfolio"

# Add a position (buy 10 shares of AAPL at $150)
invest-ink portfolio add -n "My Portfolio" -s AAPL -q 10 -p 150

# Sell a position (sell 5 shares at $160)
invest-ink portfolio sell -n "My Portfolio" -s AAPL -q 5 -p 160
```

**Portfolio View Output:**
```
📊 Portfolio: My Portfolio
Total Value: $15,000.00
Cash: $3,500.00
Total P&L: +$1,200.00 (+8.7%)

┏━━━━━━━━┳━━━━━┳━━━━━━━━━━┳━━━━━━━━━┳━━━━━━━━━━┳━━━━━━━━━━━┓
┃ Symbol ┃ Qty ┃ Avg Cost ┃ Current ┃ Value    ┃ P&L       ┃
┡━━━━━━━━╇━━━━━╇━━━━━━━━━━╇━━━━━━━━━╇━━━━━━━━━━╇━━━━━━━━━━━┩
│ AAPL   │ 10  │ $150.00  │ $273.67 │ $2,736.70│ +$1,236.70│
│ NVDA   │ 20  │ $120.00  │ $180.99 │ $3,619.80│ +$1,219.80│
└────────┴─────┴──────────┴─────────┴──────────┴───────────┘
```

---

#### 🚀 `starter` - Starter Portfolio Templates

```bash
# Conservative (low risk, bonds heavy)
invest-ink starter --risk conservative

# Moderate (balanced stocks/bonds)
invest-ink starter --risk moderate

# Aggressive (growth focused)
invest-ink starter --risk aggressive
```

**Aggressive Portfolio Example:**
| Symbol | Allocation | Description |
|--------|------------|-------------|
| VTI | 35% | Total US Stock Market |
| QQQ | 25% | Nasdaq 100 (Tech) |
| VXUS | 15% | International Stocks |
| VGT | 10% | Technology Sector |
| ARKK | 10% | Innovation ETF |
| VNQ | 5% | Real Estate |

**Expected Returns:**
- Annual Return: 12.0%
- Volatility: 22.0%
- Sharpe Ratio: 0.48
- Min Investment: $10,000

---

#### ℹ️ `version` - Show Version

```bash
invest-ink version
# Output: Invest-Ink v1.0.0
```

### REST API

Start the API server:

```bash
# Using uvicorn directly
uvicorn invest_ink.api.main:app --host 0.0.0.0 --port 8000

# Or using the module
python -m invest_ink.api.main
```

API endpoints:

```
GET /health                     - Health check
GET /quote/{symbol}             - Get stock quote
GET /analyze/technical/{symbol} - Technical analysis
GET /analyze/fundamental/{symbol} - Fundamental analysis
GET /analyze/sentiment/{symbol} - Sentiment analysis
GET /signal/{symbol}            - Trading signal
GET /predict/{symbol}           - Price prediction
GET /risk/{symbol}              - Risk assessment
GET /scan                       - Market scanner
POST /optimize                  - Portfolio optimization
GET /starter-portfolios         - Get starter portfolios
```

API documentation available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Python API

```python
from invest_ink.data.fetcher import data_fetcher
from invest_ink.signals.generator import signal_generator
from invest_ink.prediction.engine import prediction_engine
from invest_ink.risk.assessment import risk_assessor

# Get a quote
quote = data_fetcher.get_quote("AAPL")
print(f"AAPL: ${quote.price}")

# Generate a trading signal
signal = signal_generator.generate_signal("NVDA")
print(f"Signal: {signal.signal.value}")
print(f"Confidence: {signal.confidence}%")
print(f"Target: ${signal.target_price}")

# Get price prediction
df = data_fetcher.get_dataframe("TSLA", period="2y")
prediction = prediction_engine.predict(df, "TSLA", horizon_days=30)
print(f"Predicted price: ${prediction.predicted_price}")
print(f"Predicted change: {prediction.predicted_change_pct}%")

# Assess risk
risk = risk_assessor.assess("META")
print(f"Risk level: {risk.overall_risk_level.value}")
print(f"Volatility: {risk.volatility_30d}%")
```

---

## 📁 Project Structure

```
invest-ink/
├── src/
│   └── invest_ink/
│       ├── __init__.py
│       ├── config.py           # Configuration management
│       ├── cli.py              # Command line interface
│       ├── data/               # Data fetching layer
│       │   ├── fetcher.py      # Multi-source data fetcher
│       │   └── models.py       # Data models
│       ├── analysis/           # Analysis modules
│       │   ├── technical.py    # Technical analysis
│       │   ├── fundamental.py  # Fundamental analysis
│       │   └── sentiment.py    # Sentiment analysis
│       ├── prediction/         # ML predictions
│       │   ├── engine.py       # Ensemble prediction engine
│       │   └── models.py       # Prediction models
│       ├── portfolio/          # Portfolio management
│       │   ├── manager.py      # Portfolio CRUD
│       │   ├── optimizer.py    # MPT optimization
│       │   └── models.py       # Portfolio models
│       ├── signals/            # Signal generation
│       │   └── generator.py    # Trading signals
│       ├── risk/               # Risk assessment
│       │   └── assessment.py   # Risk metrics
│       ├── scanner/            # Market scanner
│       │   └── market.py       # Opportunity scanner
│       ├── storage/            # Database
│       │   └── database.py     # SQLite/PostgreSQL
│       └── api/                # REST API
│           └── main.py         # FastAPI application
├── data/                       # Data storage
├── tests/                      # Test suite
├── requirements.txt
├── pyproject.toml
└── README.md
```

---

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | Database connection string | `sqlite:///./data/invest_ink.db` |
| `NEWS_API_KEY` | News API key for sentiment | None |
| `DEBUG` | Debug mode | `false` |
| `LOG_LEVEL` | Logging level | `INFO` |
| `DEFAULT_RISK_FREE_RATE` | Risk-free rate for Sharpe | `0.05` |
| `MAX_POSITION_SIZE` | Max position as % of portfolio | `0.25` |
| `PREDICTION_HORIZON_DAYS` | Default prediction horizon | `30` |

---

## 📊 How It Works

### Signal Generation Pipeline

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Technical  │     │ Fundamental  │     │  Sentiment   │
│   Analysis   │     │  Analysis    │     │  Analysis    │
│    (40%)     │     │    (25%)     │     │    (15%)     │
└──────┬───────┘     └──────┬───────┘     └──────┬───────┘
       │                    │                    │
       └────────────────────┼────────────────────┘
                           │
                    ┌──────┴───────┐
                    │   ML Model   │
                    │  Prediction  │
                    │    (20%)     │
                    └──────┬───────┘
                           │
                    ┌──────┴───────┐
                    │   Ensemble   │
                    │   Combiner   │
                    └──────┬───────┘
                           │
                    ┌──────┴───────┐
                    │   Trading    │
                    │   Signal     │
                    └──────────────┘
```

### Accuracy Considerations

1. **No model can accurately predict stock prices** - This tool provides analysis and statistical forecasts, not guarantees
2. **Historical patterns may not repeat** - Past performance is not indicative of future results
3. **Multiple timeframes matter** - Short-term noise vs long-term trends
4. **External factors** - News, geopolitics, and black swan events cannot be predicted

---

## 🧪 Testing

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=invest_ink

# Run specific test file
pytest tests/test_technical.py
```

---

## 🚀 Deployment

### Docker

```dockerfile
FROM python:3.11-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
RUN pip install -e .

EXPOSE 8000
CMD ["uvicorn", "invest_ink.api.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Production Considerations

1. **Database**: Switch from SQLite to PostgreSQL
2. **Caching**: Add Redis for API response caching
3. **Rate Limiting**: Implement API rate limits
4. **Authentication**: Add API key authentication
5. **Monitoring**: Add logging and metrics
6. **Scaling**: Use async operations and connection pooling

---

## 📜 License

MIT License - see [LICENSE](LICENSE) for details.

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## ⚠️ Important Disclaimers

1. **Not Financial Advice**: This software is for educational and informational purposes only
2. **Risk Warning**: Trading stocks involves substantial risk of loss
3. **No Guarantees**: Past performance does not guarantee future results
4. **Professional Advice**: Always consult with a qualified financial advisor
5. **Your Responsibility**: You are solely responsible for your investment decisions

---

## 🙏 Acknowledgments

- [yfinance](https://github.com/ranaroussi/yfinance) - Yahoo Finance data
- [ta](https://github.com/bukosabino/ta) - Technical analysis library
- [scikit-learn](https://scikit-learn.org/) - Machine learning
- [FastAPI](https://fastapi.tiangolo.com/) - API framework
- [Rich](https://github.com/Textualize/rich) - Beautiful CLI output

