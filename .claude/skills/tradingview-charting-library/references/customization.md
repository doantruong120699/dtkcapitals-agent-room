# Customization Reference

> Source: https://www.tradingview.com/charting-library-docs/latest/customization/

## Customization Precedence (highest → lowest)

1. **`applyOverrides()`** — Runtime override, highest priority
2. **`load()`** — Restores chart state from saved object
3. **`saved_data`** — Preserved chart content in widget config
4. **`settings_overrides`** — Overrides from custom settings adapter or localStorage
5. **`settings_adapter`** — Custom adapter for persisting user settings
6. **`localStorage`** — Browser native storage (disable with `use_localstorage_for_settings`)
7. **`overrides`** — Default values at initialization
8. **`custom_themes`** — Theme palette colors, lowest priority

**If a customization isn't taking effect**, it's likely being overridden by a higher-precedence approach (especially user-saved settings in localStorage).

---

## Chart Overrides (`overrides` / `applyOverrides`)

### Pane Properties
```javascript
overrides: {
  // Background
  "paneProperties.backgroundType": "solid",  // "solid" | "gradient"
  "paneProperties.background": "#ffffff",
  "paneProperties.backgroundGradientStartColor": "#f0f4ff",
  "paneProperties.backgroundGradientEndColor": "#ffffff",

  // Grid
  "paneProperties.vertGridProperties.color": "#e0e0e0",
  "paneProperties.vertGridProperties.style": 0,  // 0=solid, 1=dotted
  "paneProperties.horzGridProperties.color": "#e0e0e0",
  "paneProperties.horzGridProperties.style": 0,

  // Crosshair
  "paneProperties.crossHairProperties.color": "#000000",
  "paneProperties.crossHairProperties.style": 2,
  "paneProperties.crossHairProperties.width": 1,
  "paneProperties.crossHairProperties.transparency": 50,

  // Legend
  "paneProperties.legendProperties.showLastDayChange": true,
  "paneProperties.legendProperties.showStudyTitles": true,
  "paneProperties.legendProperties.showStudyValues": true,
  "paneProperties.legendProperties.showSeriesTitle": true,
  "paneProperties.legendProperties.showSeriesOHLC": true,
  "paneProperties.legendProperties.showBarChange": true,
  "paneProperties.legendProperties.showVolume": false,
  "paneProperties.legendProperties.showBackground": true,
  "paneProperties.legendProperties.backgroundTransparency": 50,

  // Separator
  "paneProperties.separatorColor": "#e0e0e0",
  "paneProperties.topMargin": 10,     // percentage
  "paneProperties.bottomMargin": 8,
}
```

### Scales Properties
```javascript
overrides: {
  "scalesProperties.lineColor": "#aaa",
  "scalesProperties.textColor": "#333",
  "scalesProperties.fontSize": 11,
  "scalesProperties.axisHighlightColor": "#0066cc",

  // Labels
  "scalesProperties.showSeriesLastValue": true,
  "scalesProperties.showStudyLastValue": true,
  "scalesProperties.showSymbolLabels": true,
  "scalesProperties.showStudyPlotLabels": true,
  "scalesProperties.showBidAskLabels": false,
  "scalesProperties.showPrePostMarketPriceLabel": false,

  // Crosshair labels
  "scalesProperties.showPriceScaleCrosshairLabel": true,
  "scalesProperties.showTimeScaleCrosshairLabel": true,
  "scalesProperties.crosshairLabelBgColorLight": "#f0f0f0",
  "scalesProperties.crosshairLabelBgColorDark": "#333",
}
```

### Main Series Properties
```javascript
overrides: {
  // Price axis mode
  "mainSeriesProperties.priceAxisProperties.percentage": false,
  "mainSeriesProperties.priceAxisProperties.indexedTo100": false,
  "mainSeriesProperties.priceAxisProperties.log": false,
  "mainSeriesProperties.priceAxisProperties.isInverted": false,

  // Chart type (0=bars, 1=candles, 2=line, 3=area, 9=HeikinAshi, etc.)
  "mainSeriesProperties.style": 1,

  // Candle style
  "mainSeriesProperties.candleStyle.upColor": "#26a69a",
  "mainSeriesProperties.candleStyle.downColor": "#ef5350",
  "mainSeriesProperties.candleStyle.drawWick": true,
  "mainSeriesProperties.candleStyle.drawBorder": true,
  "mainSeriesProperties.candleStyle.borderColor": "#378658",
  "mainSeriesProperties.candleStyle.borderUpColor": "#26a69a",
  "mainSeriesProperties.candleStyle.borderDownColor": "#ef5350",
  "mainSeriesProperties.candleStyle.wickUpColor": "#26a69a",
  "mainSeriesProperties.candleStyle.wickDownColor": "#ef5350",

  // Price line
  "mainSeriesProperties.showPriceLine": true,
  "mainSeriesProperties.priceLineWidth": 1,
  "mainSeriesProperties.priceLineColor": "#0066cc",

  // Countdown (requires getServerTime in datafeed)
  "mainSeriesProperties.showCountdown": false,

  // Session
  "mainSeriesProperties.sessionId": "regular",  // "regular" | "extended"

  // Status display
  "mainSeriesProperties.statusViewStyle.showExchange": true,
  "mainSeriesProperties.statusViewStyle.showInterval": true,
  "mainSeriesProperties.statusViewStyle.symbolTextSource": "ticker",

  // Watermark
  "symbolWatermarkProperties.color": "rgba(0, 0, 0, 0)",  // hide watermark
}
```

### Runtime Override
```javascript
// Apply without page reload
widget.activeChart().applyOverrides({
  "paneProperties.background": "#1a1a2e",
  "mainSeriesProperties.candleStyle.upColor": "#00c851",
})
```

---

## Drawing Overrides

```javascript
overrides: {
  // Horizontal line
  "linetoolhorzline.linecolor": "rgba(48, 164, 22, 0.8)",
  "linetoolhorzline.linestyle": 0,  // 0=solid, 1=dotted, 2=dashed
  "linetoolhorzline.linewidth": 1,

  // Trend line
  "linetooltrendline.linecolor": "#0066cc",
  "linetooltrendline.linewidth": 2,
  "linetooltrendline.linestyle": 0,
}
```

Modify existing drawings via `ILineDataSourceApi.setProperties()`.

---

## Indicator Overrides (`studies_overrides` / `applyStudiesOverrides`)

```javascript
studies_overrides: {
  // Format: "indicator_name.plot_name.property"
  "bollinger bands.median.color": "#33FF88",
  "bollinger bands.upper.linewidth": 2,
  "bollinger bands.lower.linewidth": 2,

  "moving average.length": 20,
  "volume.volume.color.0": "#26a69a",  // up volume color
  "volume.volume.color.1": "#ef5350",  // down volume color
}

// Apply to future indicators
widget.applyStudiesOverrides({
  "moving average.length": 5,
})

// Apply to single indicator at creation
widget.activeChart().createStudy("Moving Average", false, false,
  { length: 20 },
  { "Plot.color": "rgb(150, 95, 196)" }
)
```

**Property path formats:**
- Input: `"indicator_name.input_name"` — e.g., `"volume.volume ma.visible"`
- Plot: `"indicator_name.plot_name.property"` — e.g., `"bollinger bands.median.linewidth"`
- Color: `"indicator_name.plot_name.color[.index]"` — e.g., `"volume.volume.color.1"`
- Precision: `"indicator_name.precision"` — e.g., `"average true range.precision": 4`
- Ambiguous: Use colon — `"short:input": 12`, `"short:plot.color": "#ff0000"`

---

## Custom Themes API

The library supports **only light and dark** themes (no new themes). Override the default 7-color palette.

```javascript
{
  custom_themes: {
    light: {
      color1: ["#e3f2fd", "#bbdefb", ..., "#0d47a1"],  // 19 shades blue→dark
      color2: ["#fafafa", "#f5f5f5", ..., "#212121"],  // grey
      color3: ["#ffebee", "#ffcdd2", ..., "#b71c1c"],  // red
      color4: ["#e8f5e9", "#c8e6c9", ..., "#1b5e20"],  // green
      color5: ["#fff3e0", "#ffe0b2", ..., "#e65100"],  // orange
      color6: ["#f3e5f5", "#e1bee7", ..., "#4a148c"],  // purple
      color7: ["#fffde7", "#fff9c4", ..., "#f57f17"],  // yellow
      white: "#ffffff",
      black: "#000000",
    },
    dark: {
      // same structure
    }
  }
}

// Runtime theme changes
const customThemesApi = await widget.customThemes()
customThemesApi.applyCustomThemes({ light: {...}, dark: {...} })
customThemesApi.resetCustomThemes()
```

**Palette limitations:** Cannot modify blue/red in Account Manager, green/orange/blue in Market Status, or green in Details.

---

## Localization

```javascript
{ locale: 'vi' }  // Vietnamese
```

**Supported locales:** `ar`, `ca`, `zh`, `zh_TW`, `en`, `fr`, `de`, `he_IL`, `id`, `it`, `ja`, `ko`, `ms`, `pl`, `pt`, `ru`, `es`, `sv`, `th`, `tr`, `vi`

**Custom translations:**
```javascript
{
  custom_translate_function: (phrase) => {
    const translations = { "Indicators": "Chỉ số" }
    return translations[phrase] || phrase
  }
}
```

RTL alignment is fully supported for Arabic and Hebrew (affects UI but not chart drawing direction).
