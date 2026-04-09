# Custom Studies (Custom Indicators) Reference

> Source: https://www.tradingview.com/charting-library-docs/latest/custom_studies/

## CustomIndicator Interface

```typescript
interface CustomIndicator {
  readonly name: string;          // Unique internal identifier (not shown in UI)
  readonly metainfo: StudyMetaInfo;  // Configuration: inputs, plots, defaults
  readonly constructor: function; // ES5 constructor with init() and main()
}
```

## Registration

```javascript
// In Widget Constructor:
{
  custom_indicators_getter: function(PineJS) {
    return Promise.resolve([
      { name, metainfo, constructor },
      // ...more indicators
    ])
  }
}
```

---

## RawStudyMetaInfo Structure

```javascript
{
  _metainfoVersion: 53,         // Always specify for compatibility
  id: "MyIndicator@tv-basicstudies-1",  // format: "<Name>@tv-basicstudies-1"
  description: "My Indicator",  // Shown in Indicators dialog and Object Tree
  shortDescription: "MyInd",   // Shown in Legend, Settings dialog, Price Scale

  is_price_study: true,        // true = overlay on main series; false = separate pane
  is_hidden_study: false,      // Hide from Indicators dialog
  linkedToSeries: false,       // Use same price scale as main series

  format: {
    type: "price",             // "price" | "volume" | "percent"
    precision: 2,              // decimal places
  },

  inputs: [],                  // User-configurable inputs
  plots: [],                   // Visual elements (lines, colorers, etc.)
  ohlcPlots: [],               // OHLC components
  palettes: {},                // Color schemes for colorers
  bands: [],                   // Fixed horizontal lines
  filledAreas: [],             // Color regions between plots/bands

  defaults: {
    plotProperties: {},        // Default colors/styles for each plot
    inputs: {},                // Default input values
    styles: {},                // Default style properties
  },
  styles: {},                  // Plot settings users cannot change in UI
}
```

### Inputs

```javascript
inputs: [
  { id: "length", name: "Length", type: "integer", defval: 14, min: 1, max: 500 },
  { id: "source", name: "Source", type: "source", defval: "close" },
  { id: "mult", name: "Multiplier", type: "float", defval: 2.0, min: 0.1, step: 0.1 },
  { id: "show", name: "Show", type: "bool", defval: true },
  { id: "text", name: "Label", type: "text", defval: "Signal" },
]
```

---

## StudyPlotType Values

| Type | Value | Description |
|------|-------|-------------|
| Line | `"line"` | Standard line (10 visual styles) |
| Arrows | `"arrows"` | Directional up/down indicators |
| BarColorer | `"bar_colorer"` | Colors bars from palette |
| BgColorer | `"bg_colorer"` | Colors chart background |
| Chars | `"chars"` | Text characters on chart |
| Colorer | `"colorer"` | Links palette to another plot |
| Shapes | `"shapes"` | Geometric symbols (arrows, circles, diamonds, flags, triangles, labels) |
| OhlcColorer | `"ohlc_colorer"` | Colors OHLC bars/candles |
| OhlcOpen/High/Low/Close | `"ohlc_open"` etc. | OHLC components |
| CandleBorderColorer | `"border_colorer"` | Candlestick borders |
| CandleWickColorer | `"wick_colorer"` | Candlestick wicks |
| UpColorer | `"up_colorer"` | Colors up movements |
| DownColorer | `"down_colorer"` | Colors down movements |

## LineStudyPlotStyle Values

| Style | Value | Description |
|-------|-------|-------------|
| Line | 0 | Standard line |
| Histogram | 1 | Histogram |
| Cross | 3 | Cross marks |
| Area | 4 | Filled area |
| Columns | 5 | Column bars |
| Circles | 6 | Circles |
| LineWithBreaks | 7 | Line with gaps |
| AreaWithBreaks | 8 | Area with gaps |
| StepLine | 9 | Step line |
| StepLineWithDiamonds | 10 | Step + diamonds |
| StepLineWithBreaks | 11 | Step with gaps |

---

## Constructor Pattern

```javascript
constructor: function() {
  // Optional: called once before main to collect variable info
  this.init = function(ctx, inputCallback) {
    // Initialize symbols, vars
  }

  // Required: called on each bar
  this.main = function(ctx, inputCallback) {
    // inputCallback(index) returns input value
    const length = inputCallback(0)  // first input

    // Return array matching plots order
    return [value1, value2, ...]
    // Use NaN to hide a value on specific bars
  }
}
```

---

## IContext Interface

```javascript
ctx.symbol            // ISymbolInstrument - current symbol

// New context for secondary symbol
const altCtx = ctx.new_ctx()
const sym = ctx.new_sym("AAPL", "1D")  // (tickerid, period, currencyCode?, unitId?)

// Switch between symbols (0 = main series)
ctx.select_sym(0)
ctx.select_sym(1)

// In-memory storage
const myVar = ctx.new_var(initialValue)         // limited depth
const myVar2 = ctx.new_unlimited_var(initialValue)  // unlimited depth

// Performance: tell library how many extra historical bars to fetch
ctx.setMinimumAdditionalDepth(100)
```

---

## PineJS.Std Functions

### OHLCV (require context)
```javascript
PineJS.Std.open(ctx)
PineJS.Std.high(ctx)
PineJS.Std.low(ctx)
PineJS.Std.close(ctx)
PineJS.Std.volume(ctx)
PineJS.Std.hl2(ctx)    // (high + low) / 2
PineJS.Std.hlc3(ctx)   // (high + low + close) / 3
PineJS.Std.ohlc4(ctx)  // (open + high + low + close) / 4
```

### Moving Averages (require context)
```javascript
PineJS.Std.sma(source, length, ctx)
PineJS.Std.ema(source, length, ctx)
PineJS.Std.rma(source, length, ctx)   // RSI MA (alpha = 1/length)
PineJS.Std.wma(source, length, ctx)
PineJS.Std.vwma(source, length, ctx)
PineJS.Std.alma(source, length, offset, sigma)
```

### Technical Indicators
```javascript
PineJS.Std.rsi(upper, lower)                              // RSI
PineJS.Std.atr(length, ctx)                               // Average True Range
PineJS.Std.stoch(source, high, low, length, ctx)          // Stochastic
PineJS.Std.dmi(diLength, adxSmoothingLength, ctx)         // Returns [+DI, -DI, DX, ADX, ADXR]
PineJS.Std.accdist(ctx)                                   // Accumulation/distribution
```

### Math
```javascript
PineJS.Std.abs(x)
PineJS.Std.sqrt(x)
PineJS.Std.pow(base, exp)
PineJS.Std.log(x)
PineJS.Std.log10(x)
PineJS.Std.ceil(x)
PineJS.Std.floor(x)
PineJS.Std.round(x)
PineJS.Std.sign(x)
PineJS.Std.max(x1, x2, ...)   // up to 10 args
PineJS.Std.min(x1, x2, ...)
PineJS.Std.avg(x1, x2, ...)
```

### Series Operations
```javascript
PineJS.Std.na(x)                    // test for NaN
PineJS.Std.nz(x, y)                 // replace NaN with 0 or y
PineJS.Std.change(source)           // x - x[1]
PineJS.Std.roc(source, length)      // rate of change
PineJS.Std.rising(series, length)   // true if rising for n bars
PineJS.Std.falling(series, length)
PineJS.Std.highest(source, length, ctx)
PineJS.Std.lowest(source, length, ctx)
PineJS.Std.sum(source, length, ctx)
PineJS.Std.cum(x, ctx)              // cumulative sum
PineJS.Std.stdev(source, length, ctx)
PineJS.Std.variance(source, length, ctx)
PineJS.Std.correlation(source_a, source_b, length, ctx)
PineJS.Std.linreg(source, length, offset)
PineJS.Std.cross(x, y, ctx)        // detect crossover
```

### Time/Date (require context)
```javascript
PineJS.Std.year(ctx)
PineJS.Std.month(ctx)
PineJS.Std.dayofmonth(ctx)
PineJS.Std.dayofweek(ctx)    // 1=Sun, 2=Mon, ..., 7=Sat
PineJS.Std.hour(ctx)
PineJS.Std.minute(ctx)
PineJS.Std.period(ctx)       // resolution string: "60", "D", "W"
PineJS.Std.tickerid(ctx)
```

### Resolution Checks
```javascript
PineJS.Std.isdwm()       // daily/weekly/monthly
PineJS.Std.isintraday()
PineJS.Std.isdaily()
PineJS.Std.isweekly()
PineJS.Std.ismonthly()
```

---

## Complete Examples

### Example 1: Simple Line Indicator
```javascript
{
  name: "custom-sma",
  metainfo: {
    _metainfoVersion: 53,
    id: "custom-sma@tv-basicstudies-1",
    description: "Custom SMA",
    shortDescription: "SMA",
    is_price_study: true,
    inputs: [
      { id: "length", name: "Length", type: "integer", defval: 20 },
    ],
    plots: [
      { id: "plot", type: "line" },
    ],
    defaults: {
      styles: { plot: { linestyle: 0, linewidth: 2, color: "#2196F3" } },
      inputs: { length: 20 },
    },
    styles: { plot: { title: "SMA", histogramBase: 0 } },
    format: { type: "price", precision: 2 },
  },
  constructor: function() {
    this.main = function(ctx, input) {
      const length = input(0)
      const close = PineJS.Std.close(ctx)
      return [PineJS.Std.sma(close, length, ctx)]
    }
  }
}
```

### Example 2: Bar Colorer (up/down)
```javascript
{
  name: "bar-color",
  metainfo: {
    _metainfoVersion: 53,
    id: "bar-color@tv-basicstudies-1",
    description: "Bar Color",
    shortDescription: "BarColor",
    is_price_study: true,
    plots: [
      { id: "colorPlot", type: "bar_colorer", palette: "barPalette" },
    ],
    palettes: {
      barPalette: {
        colors: [
          { name: "Up" },
          { name: "Down" },
        ]
      }
    },
    defaults: {
      palettes: {
        barPalette: {
          colors: [
            { color: "#26a69a", width: 1, style: 0 },
            { color: "#ef5350", width: 1, style: 0 },
          ]
        }
      }
    },
    inputs: [],
  },
  constructor: function() {
    this.main = function(ctx) {
      const o = PineJS.Std.open(ctx)
      const c = PineJS.Std.close(ctx)
      return [c >= o ? 0 : 1]  // 0=up color, 1=down color
    }
  }
}
```

### Example 3: Shapes (Mark Mondays)
```javascript
{
  name: "monday-marker",
  metainfo: {
    _metainfoVersion: 53,
    id: "monday-marker@tv-basicstudies-1",
    description: "Monday Marker",
    shortDescription: "Mon",
    is_price_study: true,
    plots: [
      { id: "shapes", type: "shapes", plottype: "shape_circle" },
    ],
    defaults: {
      styles: { shapes: { color: "#FF9800", textColor: "#FF9800", visible: true } },
    },
    styles: { shapes: { title: "Monday", location: "AboveBar" } },
    inputs: [],
  },
  constructor: function() {
    this.main = function(ctx) {
      const dow = PineJS.Std.dayofweek(ctx)
      return [dow === 2 ? 1 : NaN]  // 2=Monday
    }
  }
}
```

### Example 4: Multi-Symbol Data
```javascript
{
  name: "multi-symbol",
  metainfo: {
    _metainfoVersion: 53,
    id: "multi-symbol@tv-basicstudies-1",
    description: "Compare VIC vs VNM",
    shortDescription: "Compare",
    is_price_study: false,
    plots: [
      { id: "plot", type: "line" },
    ],
    defaults: {
      styles: { plot: { color: "#9c27b0", linewidth: 1 } },
    },
    inputs: [],
  },
  constructor: function() {
    this.init = function(ctx) {
      this._sym = ctx.new_sym("VNM", "1D")
    }
    this.main = function(ctx) {
      ctx.select_sym(1)
      const altClose = PineJS.Std.close(ctx)
      ctx.select_sym(0)
      const mainClose = PineJS.Std.close(ctx)
      return [altClose - mainClose]
    }
  }
}
```
