# 📊 Invest-Ink: Complete Feature Guide

> A comprehensive overview of everything Invest-Ink can do for your investment analysis.

---

## 🎯 What is Invest-Ink?

Invest-Ink is a **production-grade investment analysis platform** that combines:
- 📈 Technical Analysis (20+ indicators)
- 💰 Fundamental Analysis (valuation, quality, health metrics)
- 🤖 Machine Learning Predictions (ensemble models)
- 📰 Sentiment Analysis (news & market mood)
- ⚠️ Risk Assessment (VaR, volatility, drawdown)
- 🎯 Trading Signals (BUY/SELL/HOLD with confidence)
- 📂 Portfolio Management (tracking & optimization)

---

## 🔧 Backend Features (Python CLI & API)

### 1. 📈 Real-Time Stock Quotes

**Get live stock data including:**
- Current price & daily change
- Volume & market cap
- P/E ratio & 52-week range
- Company name & sector

```bash
invest-ink quote AAPL
```

**Example Output:**
```
╭─────────────────────────────────────╮
│           AAPL - Apple Inc          │
├─────────────────────────────────────┤
│ Price:        $273.67               │
│ Change:       +$1.48 (+0.54%)       │
│ Volume:       111,198,501           │
│ Market Cap:   $4.06T                │
│ P/E Ratio:    36.64                 │
│ 52W Range:    $169.21 - $288.62     │
╰─────────────────────────────────────╯
```

---

### 2. 📊 Technical Analysis

**20+ Technical Indicators:**

| Category | Indicators |
|----------|------------|
| **Momentum** | RSI (14), Stochastic, Williams %R, ROC, MFI |
| **Trend** | MACD, ADX, EMA Crossovers, Parabolic SAR |
| **Volatility** | Bollinger Bands, ATR, Keltner Channels |
| **Volume** | OBV, Volume SMA, Accumulation/Distribution |
| **Price** | Support/Resistance levels, Price channels |

**What You Get:**
- Overall trend direction (uptrend/downtrend/sideways)
- Trend strength score (0-100)
- BUY/SELL/HOLD recommendation
- Support & resistance price levels
- Individual indicator signals

```bash
invest-ink analyze AAPL --type technical
```

**Example Output:**
```
╭─ Technical Analysis: AAPL ──────────────────────╮
│                                                  │
│ Trend:           STRONG UPTREND                 │
│ Trend Strength:  78.5                           │
│ Overall Score:   13.2                           │
│ Recommendation:  BUY                            │
│                                                  │
│ ━━━ Indicators ━━━                              │
│ RSI (14):        49.02  →  NEUTRAL              │
│ MACD:            1.02   →  BEARISH              │
│ Stochastic:      31.01  →  NEUTRAL              │
│ EMA Cross:       1.02   →  BULLISH              │
│ ADX:             23.91  →  NEUTRAL              │
│ Bollinger:       Middle →  NEUTRAL              │
│                                                  │
│ ━━━ Key Levels ━━━                              │
│ Support:    $265.50, $258.20, $251.00           │
│ Resistance: $280.00, $288.62, $295.00           │
╰──────────────────────────────────────────────────╯
```

---

### 3. 💰 Fundamental Analysis

**Metrics Analyzed:**

| Category | Metrics |
|----------|---------|
| **Valuation** | P/E, Forward P/E, PEG, P/B, P/S, EV/EBITDA |
| **Profitability** | ROE, ROA, Profit Margin, Operating Margin |
| **Growth** | Revenue Growth, EPS Growth, Earnings Trend |
| **Financial Health** | Debt/Equity, Current Ratio, Quick Ratio |
| **Dividends** | Dividend Yield, Payout Ratio |

**What You Get:**
- Valuation rating (undervalued/fair/overvalued)
- Quality rating (excellent/good/average/poor)
- Financial health rating
- Fair value estimate
- Upside/downside potential
- Key strengths & weaknesses

```bash
invest-ink analyze AAPL --type fundamental
```

**Example Output:**
```
╭─ Fundamental Analysis: AAPL ────────────────────╮
│                                                  │
│ Valuation:       OVERVALUED (P/E: 36.6)         │
│ Quality:         EXCELLENT                       │
│ Financial Health: STRONG                         │
│ Overall Score:    72.5                           │
│                                                  │
│ Fair Value:      $245.00                         │
│ Current Price:   $273.67                         │
│ Upside:          -10.5% (overpriced)            │
│                                                  │
│ ━━━ Strengths ━━━                               │
│ ✓ Excellent profit margins (26.4%)              │
│ ✓ Strong free cash flow                         │
│ ✓ Low debt levels                               │
│ ✓ Consistent dividend growth                    │
│                                                  │
│ ━━━ Weaknesses ━━━                              │
│ ✗ High P/E vs sector average                    │
│ ✗ Slowing revenue growth                        │
╰──────────────────────────────────────────────────╯
```

---

### 4. 📰 Sentiment Analysis

**Data Sources:**
- News headlines (via NewsAPI)
- Market sentiment (VIX-based)
- Social media trends (future)

**What You Get:**
- Overall sentiment score (-100 to +100)
- News sentiment breakdown
- Market fear/greed indicator
- Sentiment trend (improving/stable/declining)

```bash
invest-ink analyze AAPL --type sentiment
```

**Example Output:**
```
╭─ Sentiment Analysis: AAPL ──────────────────────╮
│                                                  │
│ Overall Sentiment:  BULLISH                      │
│ Sentiment Score:    +42.5                        │
│ Confidence:         68.0%                        │
│                                                  │
│ News Sentiment:     +38.2 (15 articles)         │
│ Market Sentiment:   +51.0 (Low VIX)             │
│ Trend:              IMPROVING                    │
│                                                  │
│ Recent Headlines:                                │
│ • "Apple beats earnings expectations" (+0.8)    │
│ • "New iPhone sales strong in Asia" (+0.6)      │
│ • "Supply chain concerns ease" (+0.4)           │
╰──────────────────────────────────────────────────╯
```

---

### 5. 🎯 Trading Signals

**Signal Generation Process:**
1. Technical Analysis (40% weight)
2. Fundamental Analysis (25% weight)
3. ML Prediction (20% weight)
4. Sentiment Analysis (15% weight)

**Signal Types:**
| Signal | Meaning |
|--------|---------|
| **STRONG_BUY** | High confidence buying opportunity |
| **BUY** | Favorable conditions for buying |
| **HOLD** | Maintain current position |
| **SELL** | Consider reducing position |
| **STRONG_SELL** | High confidence selling signal |

**What You Get:**
- Signal type with confidence %
- Target price & stop loss
- Risk/reward ratio
- Position size suggestion
- Bullish & bearish factors

```bash
invest-ink signal NVDA
```

**Example Output:**
```
╭─ Trading Signal: NVDA ──────────────────────────╮
│                                                  │
│ ██████████████████████████████                  │
│           🎯 BUY SIGNAL                         │
│         Confidence: 60.6%                        │
│ ██████████████████████████████                  │
│                                                  │
│ Current Price:    $180.99                        │
│ Target Price:     $252.27 (+39.4%)              │
│ Stop Loss:        $175.32 (-3.1%)               │
│ Risk/Reward:      12.57                          │
│                                                  │
│ Position Size:    4.5% of portfolio             │
│                                                  │
│ ━━━ Bullish Factors ━━━                         │
│ ✓ Strong uptrend in place                       │
│ ✓ Excellent profit margins                      │
│ ✓ ML predicts +44.9% return                     │
│ ✓ Positive news sentiment                       │
│                                                  │
│ ━━━ Bearish Factors ━━━                         │
│ ✗ Overvalued vs sector (high P/E)              │
│ ✗ Very high P/B ratio                           │
╰──────────────────────────────────────────────────╯
```

---

### 6. 🔮 ML Price Predictions

**Models Used:**
| Model | Type | Purpose |
|-------|------|---------|
| **Random Forest** | Ensemble | Captures non-linear patterns |
| **XGBoost** | Gradient Boosting | High accuracy on tabular data |
| **Gradient Boosting** | Ensemble | Robust predictions |
| **Ridge Regression** | Linear | Baseline stable predictions |
| **Prophet** | Time Series | Trend & seasonality |

**Features Used for Prediction:**
- Price & volume history
- Technical indicators (RSI, MACD, etc.)
- Moving averages (SMA, EMA)
- Volatility metrics
- Momentum indicators

**What You Get:**
- Predicted price (7-90 days)
- Confidence interval (price range)
- Model agreement score
- Volatility forecast
- Individual model predictions

```bash
invest-ink predict TSLA --days 30
```

**Example Output:**
```
╭─ Price Prediction: TSLA (30 days) ──────────────╮
│                                                  │
│ Current Price:    $248.50                        │
│ Predicted Price:  $267.30                        │
│ Predicted Change: +7.6%                          │
│ Direction:        UP                             │
│                                                  │
│ Price Range:      $215.00 - $320.00              │
│ Confidence:       42.5%                          │
│ Model Agreement:  75.0%                          │
│ Volatility:       38.2%                          │
│                                                  │
│ ━━━ Model Breakdown ━━━                         │
│ Prophet:          +0.0% (conf: 0%)              │
│ Random Forest:    +8.2% (conf: 52%)             │
│ XGBoost:          +6.8% (conf: 48%)             │
│ Gradient Boost:   +12.1% (conf: 51%)            │
│                                                  │
│ ⚠️ Predictions are estimates, not guarantees    │
╰──────────────────────────────────────────────────╯
```

---

### 7. ⚠️ Risk Assessment

**Risk Metrics Calculated:**

| Metric | What It Measures |
|--------|------------------|
| **Volatility (30d/90d)** | Price fluctuation annualized |
| **Beta** | Market correlation (1.0 = market) |
| **VaR (95%/99%)** | Maximum daily loss probability |
| **Max Drawdown** | Worst peak-to-trough decline |
| **Sharpe Ratio** | Risk-adjusted return |
| **Sortino Ratio** | Downside risk-adjusted return |

**Risk Levels:**
| Level | Score | Meaning |
|-------|-------|---------|
| Very Low | 0-20 | Safe, low volatility |
| Low | 20-40 | Below average risk |
| Moderate | 40-60 | Average market risk |
| High | 60-80 | Above average risk |
| Very High | 80-100 | Speculative, high volatility |

```bash
invest-ink risk META
```

**Example Output:**
```
╭─ Risk Assessment: META ─────────────────────────╮
│                                                  │
│         ┌─────────────────┐                     │
│         │   MODERATE      │                     │
│         │   Risk Score: 55│                     │
│         └─────────────────┘                     │
│                                                  │
│ ━━━ Risk Metrics ━━━                            │
│ Volatility (30d):   32.5%                       │
│ Volatility (90d):   28.1%                       │
│ Beta:               1.35                         │
│ Max Drawdown (1Y):  -45.2%                      │
│ VaR (95% daily):    3.2%                        │
│ VaR (99% daily):    4.8%                        │
│ Sharpe Ratio:       0.82                         │
│ Sortino Ratio:      1.15                         │
│                                                  │
│ Suitable for: moderate, aggressive investors    │
│                                                  │
│ ━━━ Warnings ━━━                                │
│ ⚠️ High beta - moves more than market           │
│ ⚠️ Large historical drawdowns                   │
│ ⚠️ Tail risk detected (kurtosis: 5.2)          │
│                                                  │
│ ━━━ Recommendations ━━━                         │
│ • Consider position sizing < 5% of portfolio    │
│ • Use stop-loss orders                          │
│ • Diversify with low-beta assets                │
╰──────────────────────────────────────────────────╯
```

---

### 8. 🔍 Market Scanner

**Scan Types Available:**

| Scan | What It Finds |
|------|---------------|
| **Momentum** | Stocks with strong upward price momentum |
| **Value** | Undervalued stocks (low P/E, P/B) |
| **Oversold** | RSI < 30, potential bounce candidates |
| **Overbought** | RSI > 70, potential pullback candidates |
| **Dividend** | High dividend yield stocks |
| **Quality** | High ROE, strong margins |
| **Breakout** | Stocks breaking resistance levels |

**Default Stock Universe:**
- Major indices (S&P 500, NASDAQ 100)
- 26 high-liquidity stocks

```bash
invest-ink scan --type momentum --max 10
```

**Example Output:**
```
╭─ Market Scanner: Momentum ──────────────────────╮
│ Scanned: 26 stocks | Found: 10 matches          │
├──────────────────────────────────────────────────┤
│ Symbol │ Name              │ Price   │ Change   │
├────────┼───────────────────┼─────────┼──────────┤
│ NVDA   │ NVIDIA Corp       │ $180.99 │ +3.9%    │
│ META   │ Meta Platforms    │ $512.30 │ +2.1%    │
│ AAPL   │ Apple Inc         │ $273.67 │ +0.5%    │
│ MSFT   │ Microsoft         │ $378.50 │ +1.2%    │
│ GOOGL  │ Alphabet Inc      │ $141.80 │ +0.8%    │
│ AMZN   │ Amazon.com        │ $178.25 │ +1.5%    │
│ TSLA   │ Tesla Inc         │ $248.50 │ -0.3%    │
│ AMD    │ Advanced Micro    │ $124.30 │ +2.8%    │
│ CRM    │ Salesforce        │ $265.40 │ +1.1%    │
│ ADBE   │ Adobe Inc         │ $485.20 │ +0.9%    │
╰──────────────────────────────────────────────────╯
```

---

### 9. 📂 Portfolio Management

**Features:**
- Create multiple portfolios
- Add/remove positions
- Track cost basis & P&L
- View allocation breakdown
- Get rebalancing suggestions

**Commands:**
```bash
# List portfolios
invest-ink portfolio list

# Create portfolio
invest-ink portfolio create -n "My Portfolio"

# Add position (buy 10 shares at $150)
invest-ink portfolio add -n "My Portfolio" -s AAPL -q 10 -p 150

# View portfolio
invest-ink portfolio show -n "My Portfolio"

# Sell position
invest-ink portfolio sell -n "My Portfolio" -s AAPL -q 5 -p 175
```

**Example Portfolio View:**
```
╭─ Portfolio: My Portfolio ───────────────────────╮
│                                                  │
│ Total Value:    $127,450.32                     │
│ Cash Balance:   $15,000.00                      │
│ Daily P&L:      +$2,341.50 (+1.87%)             │
│ Total Return:   +$27,450.32 (+27.45%)           │
│                                                  │
├──────────────────────────────────────────────────┤
│ Symbol │ Qty │ Avg Cost │ Current │ P&L        │
├────────┼─────┼──────────┼─────────┼────────────┤
│ AAPL   │ 50  │ $150.25  │ $173.67 │ +$1,171.00│
│ NVDA   │ 30  │ $420.50  │ $487.99 │ +$2,024.70│
│ MSFT   │ 25  │ $310.00  │ $378.50 │ +$1,712.50│
│ GOOGL  │ 40  │ $125.00  │ $141.80 │ +$672.00  │
╰──────────────────────────────────────────────────╯
```

---

### 10. 🚀 Starter Portfolios

**Pre-built Portfolios:**

| Portfolio | Risk | Expected Return | Volatility |
|-----------|------|-----------------|------------|
| **Conservative** | Low | 6% | 8% |
| **Moderate** | Medium | 9% | 15% |
| **Aggressive** | High | 12% | 22% |

```bash
invest-ink starter --risk moderate
```

**Example Output:**
```
╭─ Starter Portfolio: Moderate ───────────────────╮
│                                                  │
│ A balanced portfolio for moderate risk          │
│ tolerance with growth potential.                │
│                                                  │
│ ━━━ Allocation ━━━                              │
│ VTI   │ Total US Stock     │ 40%               │
│ VXUS  │ International      │ 20%               │
│ BND   │ Total Bond         │ 25%               │
│ VNQ   │ Real Estate        │ 10%               │
│ GLD   │ Gold               │ 5%                │
│                                                  │
│ ━━━ Expected Performance ━━━                    │
│ Annual Return:   9.0%                           │
│ Volatility:      15.0%                          │
│ Sharpe Ratio:    0.53                           │
│ Min Investment:  $5,000                         │
│                                                  │
│ ━━━ Why This Works ━━━                          │
│ ✓ Diversified across asset classes             │
│ ✓ Bonds provide stability                       │
│ ✓ Real estate adds inflation hedge             │
│ ✓ Gold provides crisis protection              │
╰──────────────────────────────────────────────────╯
```

---

### 11. 🌐 REST API

**All features available via HTTP API:**

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/quote/{symbol}` | GET | Stock quote |
| `/analyze/technical/{symbol}` | GET | Technical analysis |
| `/analyze/fundamental/{symbol}` | GET | Fundamental analysis |
| `/analyze/sentiment/{symbol}` | GET | Sentiment analysis |
| `/signal/{symbol}` | GET | Trading signal |
| `/predict/{symbol}` | GET | Price prediction |
| `/risk/{symbol}` | GET | Risk assessment |
| `/scan` | GET | Market scanner |
| `/optimize` | POST | Portfolio optimization |
| `/starter-portfolios` | GET | Starter portfolios |

**Start the API:**
```bash
uvicorn invest_ink.api.main:app --host 0.0.0.0 --port 8000
```

**API Documentation:**
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

---

## 🎨 Frontend Features (Next.js Dashboard)

### Dashboard
- Portfolio value with daily P&L
- Watchlist with real-time quotes
- Top scanner picks
- Quick action buttons

### Stock Analyzer
- Symbol search
- Interactive price charts
- 4 analysis tabs (Signal, Technical, Fundamental, Sentiment)
- Support/Resistance levels

### Signal Center
- All signals in one view
- Filter by BUY/SELL/HOLD
- Detailed signal breakdown
- Confidence meters

### Prediction Lab
- Price prediction visualization
- Confidence intervals
- Model comparison
- Volatility forecast

### Risk Center
- Interactive risk gauge
- VaR/Beta/Sharpe metrics
- Risk warnings
- Recommendations

### Market Scanner
- 4 scan types
- Live results table
- Quick analyze buttons
- Sortable columns

### Portfolio Manager
- Positions table with P&L
- Allocation pie charts
- Sector breakdown
- Transaction history

### Starter Portfolios
- 3 pre-built portfolios
- Visual comparison
- One-click creation
- Performance metrics

---

## 📊 Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│                        DATA SOURCES                          │
├─────────────────────────────────────────────────────────────┤
│  Yahoo Finance  │  News API  │  Alpha Vantage  │  Polygon   │
└────────┬────────┴─────┬──────┴───────┬─────────┴─────┬──────┘
         │              │              │               │
         ▼              ▼              ▼               ▼
┌─────────────────────────────────────────────────────────────┐
│                      DATA FETCHER                            │
│              (Unified data layer with caching)               │
└────────────────────────────┬────────────────────────────────┘
                             │
         ┌───────────────────┼───────────────────┐
         ▼                   ▼                   ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│   TECHNICAL     │ │  FUNDAMENTAL    │ │   SENTIMENT     │
│   ANALYZER      │ │   ANALYZER      │ │   ANALYZER      │
│  (20+ indicators)│ │ (10+ metrics)   │ │  (NLP scoring)  │
└────────┬────────┘ └────────┬────────┘ └────────┬────────┘
         │                   │                   │
         └───────────────────┼───────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                    ML PREDICTION ENGINE                      │
│        (Ensemble: RF, XGBoost, GradientBoost, Ridge)        │
└────────────────────────────┬────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                    SIGNAL GENERATOR                          │
│     (Weighted combination: Tech 40%, Fund 25%, ML 20%,      │
│                     Sentiment 15%)                           │
└────────────────────────────┬────────────────────────────────┘
                             │
              ┌──────────────┼──────────────┐
              ▼              ▼              ▼
       ┌──────────┐   ┌──────────┐   ┌──────────┐
       │   CLI    │   │   API    │   │ Frontend │
       │ (Typer)  │   │(FastAPI) │   │(Next.js) │
       └──────────┘   └──────────┘   └──────────┘
```

---

## ⚠️ Important Disclaimers

1. **Not Financial Advice** - This is for educational purposes only
2. **No Guarantees** - Past performance doesn't predict future results
3. **ML Limitations** - Models can't predict black swan events
4. **Data Delays** - Free APIs may have 15-min delays
5. **Your Responsibility** - Always do your own research

---

## 🔮 Future Roadmap

- [ ] Real-time WebSocket updates
- [ ] Options analysis
- [ ] Cryptocurrency support
- [ ] Social sentiment (Twitter/Reddit)
- [ ] Backtesting engine
- [ ] Alert notifications
- [ ] Mobile app
- [ ] Paper trading mode

---

**Made with ❤️ by Invest-Ink Team**

