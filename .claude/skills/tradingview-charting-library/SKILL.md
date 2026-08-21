---
name: tradingview-charting-library
description: Use when implementing, configuring, or debugging the TradingView Advanced Charts (Charting Library) widget in Next.js, building UDF datafeed endpoints in Django/DRF, wiring chart symbols/history/search, or adding features like themes, timeframes, and real-time updates.
---

# TradingView Charting Library

## Overview

The TradingView **Advanced Charts** (Charting Library) is a self-hosted financial charting widget. It requires a **datafeed** — either a UDF-compatible HTTP server or a custom Datafeed API implementation — to supply symbol info and OHLCV price history.

**This project's setup:**
- Frontend: `tdk-capital-fe/src/components/TVChartContainer/TradingViewChart.tsx`
- Static files: `tdk-capital-fe/public/trading-view/charting_library/` + `datafeeds/`
- Backend UDF: `tdk-capital-be/datafeed/` (Django DRF, mounted at `/api/datafeed/chart/`)

---

## Architecture: UDF vs Custom Datafeed

| | UDF Adapter | Custom Datafeed API |
|---|---|---|
| **How** | HTTP polling REST endpoints | Implement JS interface directly |
| **Real-time** | Polling only (default 10s) | WebSocket-capable |
| **Complexity** | Low — backend returns JSON | Higher — implement 6 methods |
| **Use when** | Simple REST backend | Need WebSocket real-time or custom logic |

**This project uses UDF** — the `Datafeeds.UDFCompatibleDatafeed` JS class polls the Django backend.

---

## Frontend: Next.js Widget Setup

### File location
`src/components/TVChartContainer/TradingViewChart.tsx`

### Pattern (current project)

```tsx
'use client'
import { useEffect, useRef, useState } from 'react'
import { widget, ChartingLibraryWidgetOptions, ResolutionString, Timezone, LanguageCode } from '@/public/trading-view/charting_library/charting_library'
import Script from 'next/script'

const BASE_URL = process.env.NEXT_PUBLIC_API_REMOTE_ENDPOINT || 'http://localhost:8000'

export const TradingViewChart = ({ symbol }: { symbol: string }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const [isScriptReady, setIsScriptReady] = useState(false)

  useEffect(() => {
    if (!isScriptReady || !chartContainerRef.current) return

    const widgetOptions: Partial<ChartingLibraryWidgetOptions> = {
      // REQUIRED
      container: chartContainerRef.current,
      symbol,
      interval: '1D' as ResolutionString,
      library_path: '/trading-view/charting_library/',
      datafeed: new (window as any).Datafeeds.UDFCompatibleDatafeed(
        `${BASE_URL}/api/datafeed/chart`,  // ← UDF base URL (no trailing slash)
        undefined,                          // ← updateFrequency (ms), undefined = default 10s
      ),
      // Display
      locale: 'vi' as LanguageCode,        // 'en', 'vi', etc.
      timezone: 'Asia/Ho_Chi_Minh' as Timezone,
      autosize: true,
      fullscreen: false,
      client_id: 'dtkcapitals.com',
      // Features
      disabled_features: ['study_templates', 'symbol_info_price_source'],
      enabled_features: ['header_resolutions'],
      // Time frames toolbar buttons
      time_frames: [
        { text: '1D', resolution: '1D' as ResolutionString, description: '1 Ngày' },
        { text: '1W', resolution: '1W' as ResolutionString, description: '1 Tuần' },
        { text: '1M', resolution: '1M' as ResolutionString, description: '1 Tháng' },
      ],
    }

    const tvWidget = new widget(widgetOptions as ChartingLibraryWidgetOptions)

    return () => {
      tvWidget.remove()  // ← CRITICAL: cleanup on unmount/symbol change
    }
  }, [isScriptReady, symbol])  // ← re-runs when symbol changes

  return (
    <>
      {/* Load UDF bundle BEFORE charting_library standalone — lazyOnload = after hydration */}
      <Script
        src="/trading-view/datafeeds/udf/dist/bundle.js"
        strategy="lazyOnload"
        onReady={() => setIsScriptReady(true)}
      />
      {isScriptReady && <div ref={chartContainerRef} className="h-full w-full" />}
    </>
  )
}
```

### Usage — always lazy-load the component

```tsx
// In any page or section:
import dynamic from 'next/dynamic'

const TradingViewChart = dynamic(
  () => import('@components/TVChartContainer/TradingViewChart').then(m => ({ default: m.TradingViewChart })),
  { ssr: false, loading: () => <div className="h-[500px] animate-pulse bg-gray-100 dark:bg-gray-800" /> }
)

// Then:
<TradingViewChart symbol="VIC" />
```

---

## Key Widget Options

### Required
| Option | Type | Note |
|--------|------|------|
| `container` | `HTMLElement \| string` | Ref to div or element ID |
| `symbol` | `string` | Initial symbol (e.g., `"VIC"`, `"VNM"`) |
| `interval` | `ResolutionString` | e.g., `"1D"`, `"60"`, `"1W"` |
| `library_path` | `string` | Path to static library files, e.g., `"/trading-view/charting_library/"` |
| `datafeed` | `IExternalDatafeed` | UDF instance or custom implementation |

### Common Optional
| Option | Type | Default | Purpose |
|--------|------|---------|---------|
| `locale` | `string` | `"en"` | UI language: `"vi"` for Vietnamese |
| `timezone` | `string` | browser | IANA timezone: `"Asia/Ho_Chi_Minh"` |
| `theme` | `"light" \| "dark"` | `"light"` | Chart color scheme |
| `autosize` | `boolean` | `false` | Fill container, resize automatically |
| `fullscreen` | `boolean` | `false` | Expand to viewport |
| `client_id` | `string` | — | Your domain — required for chart save/load |
| `user_id` | `string` | — | Per-user chart persistence |
| `disabled_features` | `string[]` | `[]` | Feature flags to turn off |
| `enabled_features` | `string[]` | `[]` | Feature flags to turn on |
| `overrides` | `object` | `{}` | Override chart colors/styles |
| `time_frames` | `TimeFrameItem[]` | — | Timeframe buttons in toolbar |
| `debug` | `boolean` | `false` | Verbose console logs |

### Dark mode with `theme`
```tsx
// Sync with app's dark mode toggle:
import { useTheme } from 'next-themes'

const { resolvedTheme } = useTheme()
// ...in widgetOptions:
theme: resolvedTheme === 'dark' ? 'dark' : 'light',
```

---

## Backend: UDF Endpoints (Django/DRF)

The UDF adapter expects these endpoints at the `datafeedURL` base path:

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/config` | Datafeed config (supported resolutions, features) |
| `GET` | `/search?query=&type=&exchange=&limit=` | Symbol search |
| `GET` | `/symbols?symbol=` | Resolve symbol info |
| `GET` | `/history?symbol=&resolution=&from=&to=&countback=` | OHLCV price data |
| `GET` | `/time` | Server Unix timestamp (optional) |

**In this project** the UDF base URL is `/api/datafeed/chart`, so endpoints are:
- `/api/datafeed/chart/search` — `SearchSymbolsAPIView`
- `/api/datafeed/chart/symbols` — `DetailSymbolAPIView`
- `/api/datafeed/chart/history` — `HistoricalPriceAPIView`

### `/history` Response Format

```python
# HistoricalPriceResponse (Pydantic model in this project)
{
  "s": "ok",          # "ok" | "no_data" | "error"
  "t": [1700000000],  # Unix timestamps in SECONDS
  "o": [24500],
  "h": [25000],
  "l": [24000],
  "c": [24800],
  "v": [1500000],
  "nextTime": 1699913600  # Only when s="no_data" — hint to next available bar
}
```

### `/symbols` Response Format

```python
# DetailSymbolResponseSerializer in this project
{
  "ticker": "VIC",
  "name": "VIC",
  "description": "Vingroup JSC",
  "type": "stock",
  "exchange": "HOSE",
  "listed_exchange": "HOSE",
  "session": "0900-1500",        # Vietnam trading session
  "timezone": "Asia/Ho_Chi_Minh",
  "minmov": 1,
  "pricescale": 1,               # VND prices = no decimals needed
  "has_intraday": True,
  "has_daily": True,
  "visible_plots_set": "ohlcv",
  "supported_resolutions": ["1D", "2D", "3D", "1W", "2W", "3W", "1M"],
  "data_status": "streaming"
}
```

### `/search` Response Format

```python
# SearchSymbolsResponseSerializer in this project
[
  {
    "symbol": "VIC",
    "ticker": "VIC",
    "description": "Vingroup JSC",
    "exchange": "HOSE",
    "type": "stock"
  }
]
```

### `countback` vs `from` (CRITICAL)

Always handle `countback` and prioritize it over `from`. `countback` is a number of **bars**, NOT calendar days — never convert it with `timedelta(days=countback)`. Weekends/holidays mean N days contain fewer than N bars; returning fewer bars than requested makes TradingView mark the whole requested range as loaded, leaving **permanent mid-chart gaps**.

```python
# HistoricalPriceService._get_stock_history() — correct pattern
if countback is not None and countback > 0:
    queryset = list(
        StockPriceHistory.objects.filter(query)
        .order_by("-trading_date")
        .values_list("trading_date", "open", "high", "low", "close", "volume")[:countback]
    )
    queryset.reverse()  # TV requires ascending order
elif from_timestamp:
    query &= Q(trading_date__gte=timestamp_to_date(from_timestamp))
```

### Adding a new asset type to `/history`

The project routes to different data sources by `type` param:

```python
class HistoricalPriceService:
    def get_historical_prices(self, type, ticker, from_ts, to_ts, resolution, countback):
        if type == "gold":
            return self._get_gold_history(ticker, from_ts, to_ts)
        elif type == "index":
            return self._get_index_history(ticker, from_ts, to_ts)
        else:
            return self._get_stock_history(ticker, from_ts, to_ts, resolution, countback)
```

---

## Common Mistakes

| Mistake | Fix |
|---------|-----|
| Widget not mounting | Ensure `container` ref is not null before calling `new widget()`. Check `if (!chartContainerRef.current) return`. |
| "Cannot read property of undefined" on `window.Datafeeds` | UDF bundle not loaded yet. Gate widget init behind `isScriptReady` state. |
| Chart not cleaning up | Always call `tvWidget.remove()` in `useEffect` cleanup. Not doing this causes memory leaks and duplicate charts. |
| SSR errors with `widget` import | The library is client-only. Always use `'use client'` and wrap usage page with `dynamic(..., { ssr: false })`. |
| Symbol changes don't update chart | Include `symbol` in the `useEffect` dependency array. The cleanup + re-init pattern handles symbol switching. |
| `countback` ignored in backend | TradingView sends `countback` with higher priority than `from`. Backend MUST check it first. |
| `nextTime` missing on empty response | When `s: "no_data"`, return `nextTime` pointing to the closest available bar in the past — otherwise TV will retry infinitely. |
| Bar timestamps in milliseconds from backend | TradingView UDF expects **seconds**. Frontend Datafeed API (`getBars`) expects **milliseconds**. UDF adapter converts automatically — keep backend returning seconds. |
| Bars not in ascending order | Sort queryset by `trading_date` ascending. TV will error silently if bars are out of order. |
| `pricescale` wrong for VND | VND prices (e.g., 24,500) have no decimal. Use `pricescale: 1` and `minmov: 1`. |

---

## Quick Reference: Vietnamese Stock Market Config

```python
# symbols endpoint — Vietnam-specific defaults
session = "0900-1500"          # VSE session (UTC+7), lunch break not modeled
timezone = "Asia/Ho_Chi_Minh"
supported_resolutions = ["1D", "2D", "3D", "1W", "2W", "3W", "1M"]
pricescale = 1                 # VND, no decimals
minmov = 1
data_status = "streaming"      # or "endofday" for EOD-only data
```

```tsx
// Widget — Vietnam-specific defaults
locale: 'vi'
timezone: 'Asia/Ho_Chi_Minh'
time_frames: [
  { text: '1D', resolution: '1D', description: '1 Ngày' },
  { text: '2D', resolution: '2D', description: '2 Ngày' },
  { text: '1W', resolution: '1W', description: '1 Tuần' },
  { text: '1M', resolution: '1M', description: '1 Tháng' },
]
```

---

## Deep Reference Files

More detailed API references are in `references/`:

| File | Contents |
|------|----------|
| [`widget-constructor.md`](references/widget-constructor.md) | All 50+ `ChartingLibraryWidgetOptions` properties with types, defaults, examples |
| [`connecting-data.md`](references/connecting-data.md) | Datafeed API methods, UDF endpoints, `LibrarySymbolInfo`, session format, quote data |
| [`ui-elements.md`](references/ui-elements.md) | 150+ featuresets, toolbar API (`createButton`/`createDropdown`), marks, drawings, context menus, watermark, price/time scale |
| [`customization.md`](references/customization.md) | Chart/drawing/indicator overrides, custom themes API, 8-level precedence hierarchy, localization |
| [`saving-loading.md`](references/saving-loading.md) | REST API, `IExternalSaveLoadAdapter`, low-level API (`widget.save`/`widget.load`), featuresets |
| [`custom-studies.md`](references/custom-studies.md) | `CustomIndicator` interface, `StudyPlotType` enum, `PineJS.Std` functions, 4 complete examples |

## Official Docs

- Quick Start: https://www.tradingview.com/charting-library-docs/latest/quick-start
- UDF Endpoints: https://www.tradingview.com/charting-library-docs/latest/connecting-data/UDF
- Widget Options: https://www.tradingview.com/charting-library-docs/latest/api/interfaces/Charting_Library.ChartingLibraryWidgetOptions
- Datafeed API: https://www.tradingview.com/charting-library-docs/latest/connecting_data/datafeed-api/
