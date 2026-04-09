# UI Elements Reference

> Source: https://www.tradingview.com/charting-library-docs/latest/ui_elements/

## Featuresets

Control chart UI and behavior via `enabled_features` and `disabled_features` in Widget Constructor.

```javascript
new widget({
  enabled_features: ["show_spread_operators"],
  disabled_features: ["items_favoriting", "study_templates"]
})
```

### Context Menus (default: ON)
| Flag | Description |
|------|-------------|
| `context_menus` | All right-click menus |
| `legend_context_menu` | Legend right-click menu |
| `pane_context_menu` | Chart area right-click menu |
| `scales_context_menu` | Price/Time Scale right-click menu |

### Header Controls (default: ON)
| Flag | Description |
|------|-------------|
| `header_widget` | Entire header panel |
| `header_chart_type` | Chart type button |
| `header_compare` | Compare symbol button |
| `header_indicators` | Indicators button |
| `header_resolutions` | Resolution selector button |
| `header_screenshot` | Snapshot button |
| `header_settings` | Chart settings button |
| `header_undo_redo` | Undo/Redo buttons |
| `header_saveload` | Save/Load layout buttons |

### Legend Features (default: ON)
| Flag | Description |
|------|-------------|
| `legend_widget` | Entire legend |
| `edit_buttons_in_legend` | Hide/Settings/Remove buttons |
| `delete_button_in_legend` | Remove button |
| `format_button_in_legend` | Settings button |
| `show_hide_button_in_legend` | Visibility toggle |
| `legend_inplace_edit` | In-place resolution editing |
| `hide_resolution_in_legend` | Remove resolution button |
| `legend_last_day_change` | Price change values |
| `display_market_status` | Market status icon |

### Behavioral Controls
| Flag | Default | Description |
|------|---------|-------------|
| `chart_scroll` | ON | Scrolling |
| `chart_zoom` | ON | Zooming |
| `mouse_wheel_scale` | ON | Mouse wheel scaling |
| `use_localstorage_for_settings` | ON | Browser storage for preferences |
| `save_chart_properties_to_local_storage` | ON | Layout persistence |
| `custom_resolutions` | OFF | User-defined timeframes |
| `show_spread_operators` | OFF | Symbol search operators |
| `study_templates` | OFF | Indicator templates button |
| `chart_template_storage` | OFF | Save/load chart templates |

### Display Features (default: OFF)
| Flag | Description |
|------|-------------|
| `show_exchange_logos` | Exchange logos in search |
| `show_symbol_logos` | Symbol logos throughout UI |
| `show_symbol_logo_in_legend` | Symbol logos in legend |
| `display_data_mode` | Data delay indicator |

---

## Toolbar API

### `widget.headerReady()`
Returns a Promise that resolves when the top toolbar is ready. Must be awaited before adding custom elements.

### `widget.createButton(options)`
Creates a button in the **top toolbar only**.

```javascript
widget.headerReady().then(() => {
  // TradingView-styled button (returns button ID string)
  const btnId = widget.createButton({
    align: "right",          // "left" | "right"
    tooltip: "Custom Action",
    useTradingViewStyle: true,
  })

  // Custom HTML button (returns HTMLElement)
  const btnEl = widget.createButton({
    align: "left",
    useTradingViewStyle: false,
  })
  btnEl.innerHTML = '<span>Custom</span>'
  btnEl.addEventListener('click', () => { /* action */ })
})
```

### `widget.createDropdown(options)`
Creates a dropdown in the top toolbar. Returns Promise resolving with API to update options dynamically.

**Note:** Buttons/dropdowns can only be added to the **top toolbar**. Drawing toolbar, widget bar, and timeframe toolbar do not support API insertion.

---

## Legend Customization

### Symbol Logos
1. Enable `show_symbol_logos` and `show_symbol_logo_in_legend` featuresets
2. Set `logo_urls` in `LibrarySymbolInfo` from `resolveSymbol`

### Title Display Source
```javascript
chartApi.applyOverrides({
  "mainSeriesProperties.statusViewStyle.symbolTextSource": "ticker"
  // values: "ticker" | "description" | "long-description"
})
```

### Legend Overrides
```javascript
overrides: {
  "paneProperties.legendProperties.showLastDayChange": true,
  "paneProperties.legendProperties.showSeriesOHLC": true,
  "paneProperties.legendProperties.showStudyTitles": true,
  "paneProperties.legendProperties.showVolume": true,
  "paneProperties.legendProperties.showBackground": true,
}
```

---

## Marks API

### `getMarks(symbolInfo, startDate, endDate, onDataCallback, resolution)`
Called when `supports_marks: true` in datafeed config.

```javascript
// Mark object
{
  id: number,
  time: number,           // Must match exact bar timestamp
  color: string,
  text: string[],         // Array of text lines
  label: string,
  labelFontColor: string,
  minSize: number,        // Minimum size in pixels
}
```
**Limit:** Max 10 marks per bar.

### `getTimescaleMarks(symbolInfo, startDate, endDate, onDataCallback, resolution)`
Marks on the time scale.

```javascript
// TimescaleMark object
{
  id: string | number,
  time: number,
  color: string,
  label: string,
  minSize: number,
  tooltip: string[],    // Array of tooltip text lines
}
```

### `widget.activeChart().clearMarks()`
Remove marks from chart. Optional filter by type (bar or timescale marks).

---

## Drawings API

### Creation Methods
```javascript
const chart = widget.activeChart()

// Single-point drawings (arrows, icons)
chart.createShape(point, options)

// Multi-point drawings (trend lines, rectangles)
chart.createMultipointShape(points, options)

// Buy/sell execution arrows
chart.createExecutionShape(options)

// Fixed position drawings (stay during viewport changes)
chart.createAnchoredShape(options)
```

### Point Types
- `StickedPoint` — Uses OHLC price at a specific bar timestamp
- `PricedPoint` — Combines price with timestamp
- `TimePoint` — Timestamp-based positioning

### Management
```javascript
chart.getShapeById(id)    // Returns ILineDataSourceApi
chart.getAllShapes()       // Lists all drawing IDs
chart.removeEntity(id)    // Remove specific drawing
chart.removeAllShapes()   // Clear all drawings
```

### Z-Order Operations
```javascript
shape.bringToFront()
shape.bringForward()
shape.availableZOrderOperations()
```

### Events
```javascript
widget.subscribe('drawing', (event) => { /* created */ })
widget.subscribe('drawing_event', (event) => { /* action */ })
```

---

## Snapshots

```javascript
// Custom snapshot (returns canvas object)
widget.takeClientScreenshot({ hideStudiesFromLegend: true })

// Config for server-based snapshots
{
  snapshot_url: 'https://yourserver.com/snapshot',  // POST endpoint
  enabled_features: ['snapshot_trading_drawings'],  // Include orders in snapshots
  disabled_features: ['header_screenshot'],          // Hide snapshot button
}
```

---

## Context Menu

### In Widget Constructor
```javascript
{
  context_menu: {
    items_processor: (items, params) => { return modifiedItems },
    renderer_factory: (params) => { /* custom renderer */ }
  }
}
```

### After Initialization
```javascript
widget.onChartReady(() => {
  widget.onContextMenu((unixtime, price) => {
    return [
      { position: "top", text: "Custom Item", click: () => { /* action */ } },
      { position: "bottom", text: "-" },  // separator
    ]
  })
})
```

Prefix item text with `-` (e.g., `"-Paste"`) to **remove** existing menu items.

---

## Watermark API

```javascript
widget.onChartReady(() => {
  const watermarkApi = widget.watermark()

  // Color
  watermarkApi.color().setValue("rgba(0, 150, 0, 0.5)")

  // Visibility
  watermarkApi.tickerVisibility().setValue(true)
  watermarkApi.descriptionVisibility().setValue(false)
  watermarkApi.intervalVisibility().setValue(true)

  // Custom content
  watermarkApi.setContentProvider((data) => [
    { text: data.symbol, fontSize: 36, lineHeight: 36, vertOffset: 0 }
  ])
})

// Hide completely via override
overrides: {
  "symbolWatermarkProperties.color": "rgba(0, 0, 0, 0)"
}
```

---

## Price Scale Customization

```javascript
const chart = widget.activeChart()
const priceScale = chart.getPanes()[0].getMainSourcePriceScale()

priceScale.setAutoScale(true)
priceScale.setVisiblePriceRange({ from: 140, to: 170 })
priceScale.setMode(2)  // 0=normal, 1=log, 2=percent, 3=indexed100
```

### Overrides
```javascript
overrides: {
  "scalesProperties.textColor": "#333",
  "scalesProperties.fontSize": 12,
  "scalesProperties.lineColor": "#aaa",
  "scalesProperties.showSymbolLabels": true,
  "scalesProperties.showStudyLastValue": true,
  "scalesProperties.showSeriesLastValue": true,
}
```

---

## Time Scale Customization

```javascript
const timeScale = widget.activeChart().getTimeScale()

// Set visible range
timeScale.setVisibleRange({
  from: startUnixTimestamp,
  to: endUnixTimestamp,
})

// Set time frame
widget.activeChart().setTimeFrame("1M")
```

### Custom Formatters
```javascript
{
  custom_formatters: {
    dateFormat: "yyyy-MM-dd",
    timeFormat: "HH:mm",
  }
}
```

### Time Frame Buttons
```javascript
{
  time_frames: [
    { text: "1D", resolution: "1D", description: "1 Ngày" },
    { text: "1W", resolution: "1W", description: "1 Tuần" },
    { text: "1M", resolution: "1M", description: "1 Tháng" },
  ]
}
```
