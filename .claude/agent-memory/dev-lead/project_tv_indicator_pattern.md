---
name: project-tv-indicator-pattern
description: Established pattern for porting Pine Script indicators to TradingView Charting Library TypeScript custom studies in tdk-capital-fe
metadata:
  type: project
---

The tdk-capital-fe repo has one indicator already ported:
- Pine Script reference: `tdk-capital-fe/src/components/TVChartContainer/indicators/custom_indicator` (EMA20 + 4.5% buffer)
- TypeScript custom study: `tdk-capital-fe/src/components/TVChartContainer/customStudies/ema20Buffer.ts`
- Registration: `tdk-capital-fe/src/components/TVChartContainer/TradingViewChart.tsx`

**Pattern for new indicators:**
1. Create `customStudies/<name>.ts` exporting a `<NAME>_NAME` constant and `create<Name>Study(PineJS)` factory
2. Add to `custom_indicators_getter` in TradingViewChart.tsx (Promise.resolve array)
3. Optionally auto-apply in `onChartReady` via `chart.createStudy(NAME, false, false)`

**Key API facts:**
- PineJS does NOT support `box.new()` or arbitrary drawing — use `plots` + `filledAreas` instead
- State across bars: `this._context.new_var()` in `this.init`
- Reading inputs: `this._input(0)`, `this._input(1)`, etc. (positional)
- Available functions: `PineJS.Std.high/low/close/open/atr/ema/highest/lowest`
- Cast `metainfo.plots`, `defaults`, `styles`, `inputs` as `never` to satisfy type system

**Why:** Established in the first SMC LuxAlgo Zones porting task (tdk-12a1c7, 2026-05-24).
**How to apply:** All future indicator port tasks should follow this exact pattern.
