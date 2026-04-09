# Widget Constructor Reference

> Source: https://www.tradingview.com/charting-library-docs/latest/configuration/Widget-Constructor

## Required Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `container` | `string \| HTMLElement` | DOM element or element ID for the chart iframe |
| `symbol` | `string` | Initial symbol (e.g., `"VIC"`, `"VNM"`) |
| `interval` | `ResolutionString` | Default chart interval (e.g., `"1D"`, `"60"`, `"1W"`, `"1M"`) |
| `library_path` | `string` | Path to static library files (e.g., `"/trading-view/charting_library/"`) |
| `datafeed` | `IExternalDatafeed` | UDF instance or custom datafeed implementation |

## Chart Configuration

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `locale` | `LanguageCode` | `"en"` | UI language. Vietnamese: `"vi"` |
| `timezone` | `Timezone` | browser | IANA timezone (e.g., `"Asia/Ho_Chi_Minh"`) |
| `theme` | `"light" \| "dark"` | `"light"` | Color scheme |
| `time_frames` | `TimeFrameItem[]` | — | Timeframe toolbar buttons |
| `time_frame` | `TimeFrame` | — | Default selected timeframe |

## Sizing & Layout

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `width` | `number \| string` | — | Widget width (pixels or percentage) |
| `height` | `number \| string` | — | Widget height (pixels or percentage) |
| `autosize` | `boolean` | `false` | Fill container and resize automatically |
| `fullscreen` | `boolean` | `false` | Expand to viewport |

## Storage & Persistence

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `charts_storage_url` | `string` | — | Backend URL for chart save/load REST API |
| `charts_storage_api_version` | `"1.0" \| "1.1"` | `"1.0"` | API version (`"1.1"` required for Study Templates) |
| `client_id` | `string` | — | Client identifier for chart persistence (e.g., `"dtkcapitals.com"`) |
| `user_id` | `string` | — | Per-user chart storage identifier |
| `auto_save_delay` | `number` | — | Seconds to throttle `onAutoSaveNeeded` calls |
| `save_load_adapter` | `IExternalSaveLoadAdapter` | — | Custom adapter (alternative to REST API) |

## Styling & Appearance

| Parameter | Type | Description |
|-----------|------|-------------|
| `toolbar_bg` | `string` | Toolbar background color (hex or RGB) |
| `custom_css_url` | `string` | Path to custom CSS stylesheet |
| `custom_font_family` | `string` | Font family for chart, timescale, and price scale |
| `custom_formatters` | `CustomFormatters` | Custom price/date/time formatters |
| `numeric_formatting` | `object` | Number formatting (e.g., `{ decimal_sign: "," }`) |
| `overrides` | `object` | Override chart default colors/styles |
| `studies_overrides` | `object` | Override indicator defaults |
| `custom_themes` | `object` | Override theme palette colors |
| `settings_overrides` | `object` | Override saved settings |

## Feature Flags

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `enabled_features` | `string[]` | `[]` | Feature flags to enable |
| `disabled_features` | `string[]` | `[]` | Feature flags to disable |
| `study_count_limit` | `number` | — | Max concurrent studies |
| `studies_access` | `object` | — | Available indicators spec |
| `drawings_access` | `object` | — | Available drawing tools spec |

## Advanced

| Parameter | Type | Description |
|-----------|------|-------------|
| `custom_indicators_getter` | `function` | Returns `Promise<CustomIndicator[]>` for custom studies |
| `context_menu` | `ContextMenuOptions` | Override context menu behavior |
| `snapshot_url` | `string` | Server endpoint for POST chart snapshots |
| `favorites` | `object` | Default favorite symbols/intervals |
| `compare_symbols` | `CompareSymbol[]` | Predefined symbols for Compare window |
| `additional_symbol_info_fields` | `AdditionalSymbolInfoField[]` | Custom fields in Security Info dialog |
| `debug` | `boolean` | Verbose console logs |
| `settings_adapter` | `object` | Custom adapter for user settings persistence |

## Project Example (Vietnam stocks)

```typescript
const widgetOptions: Partial<ChartingLibraryWidgetOptions> = {
  // Required
  container: chartContainerRef.current,
  symbol: 'VIC',
  interval: '1D' as ResolutionString,
  library_path: '/trading-view/charting_library/',
  datafeed: new (window as any).Datafeeds.UDFCompatibleDatafeed(
    `${BASE_URL}/api/datafeed/chart`,
    undefined,   // updateFrequency ms, undefined = default 10s
  ),
  // Display
  locale: 'vi' as LanguageCode,
  timezone: 'Asia/Ho_Chi_Minh' as Timezone,
  autosize: true,
  fullscreen: false,
  client_id: 'dtkcapitals.com',
  // Features
  disabled_features: ['study_templates', 'symbol_info_price_source'],
  enabled_features: ['header_resolutions'],
  // Timeframes
  time_frames: [
    { text: '1D', resolution: '1D' as ResolutionString, description: '1 Ngày' },
    { text: '1W', resolution: '1W' as ResolutionString, description: '1 Tuần' },
    { text: '1M', resolution: '1M' as ResolutionString, description: '1 Tháng' },
  ],
}

const tvWidget = new widget(widgetOptions as ChartingLibraryWidgetOptions)
// ALWAYS call tvWidget.remove() in useEffect cleanup
```

## Dark Mode Integration

```typescript
import { useTheme } from 'next-themes'

const { resolvedTheme } = useTheme()

// In widgetOptions:
theme: resolvedTheme === 'dark' ? 'dark' : 'light',
```
