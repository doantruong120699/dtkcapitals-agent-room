# Connecting Data / Datafeed API Reference

> Source: https://www.tradingview.com/charting-library-docs/latest/connecting_data/

## Datafeed API Methods

### Required Methods

#### `onReady(callback)`
Initializes chart with datafeed configuration. Call `callback` with `DatafeedConfiguration`:
```javascript
{
  supports_search: true,
  supports_group_request: false,
  supports_marks: true,
  supports_timescale_marks: true,
  supports_time: true,
  exchanges: [{ value, name, desc }],
  symbols_types: [{ name, value }],
  supported_resolutions: ['1D', '1W', '1M'],
}
```

#### `searchSymbols(userInput, exchange, symbolType, onResultReadyCallback)`
Returns array of `SearchSymbolResultItem`:
```javascript
{ symbol, description, exchange, ticker, type }
```

#### `resolveSymbol(symbolName, onSymbolResolvedCallback, onResolveErrorCallback, extension)`
Returns `LibrarySymbolInfo` (see Symbol Info section).

#### `getBars(symbolInfo, resolution, periodParams, onHistoryCallback, onErrorCallback)`
`periodParams`: `{ from, to, countBack }` — all Unix timestamps in **seconds**.

**CRITICAL rules:**
- Bars MUST be in ascending chronological order
- Return minimum 2 bars
- `countBack` takes priority over `from`
- Set `noData: true` in callback when no older data exists
- Call `onHistoryCallback(bars, { noData: false })` or `onHistoryCallback([], { noData: true })`

#### `subscribeBars(symbolInfo, resolution, onRealtimeCallback, subscriberUID)`
Enable real-time updates. Cannot update historical bars — only current/new bars.

#### `unsubscribeBars(listenerGuid)`
Stop real-time updates.

### Additional Methods

| Method | Signature | Purpose |
|--------|-----------|---------|
| `getMarks` | `(symbolInfo, startDate, endDate, onDataCallback, resolution)` | Annotations on bars (max 10 per bar) |
| `getTimescaleMarks` | `(symbolInfo, startDate, endDate, onDataCallback, resolution)` | Marks on time scale |
| `getServerTime` | `(ServerTimeCallback)` | Unix timestamp for countdown; call callback once |
| `getQuotes` | `(symbols, onDataCallback, onErrorCallback)` | Quote data for Watchlist/Details |
| `subscribeQuotes` | `(symbols, fastSymbols, onRealtimeCallback, listenerGUID)` | Real-time quote updates |
| `unsubscribeQuotes` | `(listenerGUID)` | Stop quote updates |
| `subscribeDepth` | `(symbol)` | Level 2 DOM data (returns subscriberUID) |
| `unsubscribeDepth` | `(subscriberUID)` | Stop DOM data |

## UDF (Universal Data Format) Protocol

The UDF adapter polls these HTTP endpoints at the `datafeedURL` base path:

### Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/config` | Datafeed configuration |
| `GET` | `/search?query=&type=&exchange=&limit=` | Symbol search |
| `GET` | `/symbols?symbol=` | Resolve symbol info |
| `GET` | `/history?symbol=&resolution=&from=&to=&countback=` | OHLCV price data |
| `GET` | `/time` | Server Unix timestamp |
| `GET` | `/marks?symbol=&from=&to=&resolution=` | Bar marks |
| `GET` | `/timescale_marks?symbol=&from=&to=&resolution=` | Timescale marks |
| `GET` | `/quotes?symbols=` | Quote data |

**In this project:** base URL is `/api/datafeed/chart`

### `/history` Response Format
```json
{
  "s": "ok",
  "t": [1700000000],
  "o": [24500],
  "h": [25000],
  "l": [24000],
  "c": [24800],
  "v": [1500000],
  "nextTime": 1699913600
}
```
- `s`: `"ok"` | `"no_data"` | `"error"`
- `nextTime`: only when `s="no_data"` — hint to nearest available bar in past (REQUIRED to prevent infinite retries)
- Timestamps in **seconds** (UDF adapter converts to ms for Datafeed API)

### `/config` Response Format
```json
{
  "supports_search": true,
  "supports_group_request": false,
  "supported_resolutions": ["1D", "1W", "1M"],
  "supports_marks": false,
  "supports_timescale_marks": false
}
```

## LibrarySymbolInfo Properties

```javascript
{
  // Required
  ticker: "VIC",
  name: "VIC",
  description: "Vingroup JSC",
  type: "stock",
  exchange: "HOSE",
  listed_exchange: "HOSE",
  session: "0900-1500",
  timezone: "Asia/Ho_Chi_Minh",
  minmov: 1,
  pricescale: 1,             // VND: no decimals
  supported_resolutions: ["1D", "2D", "3D", "1W", "2W", "3W", "1M"],

  // Optional
  has_intraday: true,
  has_daily: true,
  has_weekly_and_monthly: true,
  visible_plots_set: "ohlcv",
  volume_precision: 0,
  data_status: "streaming",  // or "endofday"
  currency_code: "VND",

  // Logos (requires show_symbol_logos featureset)
  logo_urls: ["https://..."],
}
```

**Vietnam stock specifics:**
- `pricescale: 1`, `minmov: 1` — VND prices have no decimals
- `session: "0900-1500"` — VSE session UTC+7, lunch break not modeled
- `timezone: "Asia/Ho_Chi_Minh"`

## Trading Session Format

### Standard formats
```
0900-1500          # 9:00 AM to 3:00 PM (end is non-inclusive)
24x7               # Continuous 24/7
0900-1200,1300-1500  # Morning + afternoon with lunch break
```

### Day-specific sessions
```
0900-1500:23456    # Monday–Friday (1=Sun, 2=Mon, ..., 7=Sat)
0900-1400:2        # Monday only
```

### Overnight sessions
```
1600-0930          # 4 PM to 9:30 AM next day
1700F-2200         # 5 PM previous day to 10 PM today
```

### Timestamps
- **DWM bars** (Daily/Weekly/Monthly): 00:00:00 UTC
- **Intraday bars**: Beginning of bar aligned to exchange session
- UDF returns seconds; Datafeed API uses milliseconds (UDF adapter converts automatically)

## Quote Data Fields

```javascript
{
  ch: number,           // Change
  chp: number,          // Change percent
  lp: number,           // Last price
  ask: number,
  bid: number,
  spread: number,
  open_price: number,
  high_price: number,
  low_price: number,
  prev_close_price: number,
  volume: number,
}
```
