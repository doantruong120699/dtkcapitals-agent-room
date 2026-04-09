# Saving and Loading Charts Reference

> Source: https://www.tradingview.com/charting-library-docs/latest/saving_loading/

## Three Approaches

| Approach | Supports | Best For |
|----------|----------|----------|
| REST API | Chart layouts, study templates, drawing templates, drawing tools | Standard server-side storage |
| API Handlers (`IExternalSaveLoadAdapter`) | ALL template types including chart templates | Custom backend logic, authorization |
| Low-level API | Chart layouts and study templates only | Custom UI, no save/load buttons |

---

## Approach 1: REST API

Configure in Widget Constructor:

```javascript
{
  charts_storage_url: 'https://yourdomain.com/storage',
  charts_storage_api_version: '1.1',  // "1.1" required for study templates
  client_id: 'dtkcapitals.com',       // user group identifier (your domain)
  user_id: 'user123',                 // per-user identifier
  auto_save_delay: 5,                 // seconds to throttle auto-save
}
```

**Endpoint pattern:** `{charts_storage_url}/{charts_storage_api_version}/{resource}?client={client_id}&user={user_id}`

### Endpoints

| Resource | GET | POST | DELETE |
|----------|-----|------|--------|
| `/charts` | List all charts | Save chart | — |
| `/charts/{id}` | Get chart content | — | Delete chart |
| `/study_templates` | List templates | Save template | — |
| `/study_templates/{name}` | Get template | — | Delete template |
| `/drawings` | List drawings | Save drawing | — |
| `/drawings/{id}` | Get drawing | — | Delete drawing |
| `/drawing_templates/{tool}` | List templates for tool | Save template | — |
| `/drawing_templates/{tool}/{name}` | Get template | — | Delete template |

**Limitation:** Cannot save chart templates. Use API Handlers for that.

---

## Approach 2: API Handlers (IExternalSaveLoadAdapter)

```javascript
{
  save_load_adapter: {
    // Chart layouts
    saveChart(chartData): Promise<string | number>,          // returns unique ID
    getChartContent(chartId): Promise<string>,
    getAllCharts(): Promise<ChartMetaInfo[]>,                // { id, name, image_url, modified_iso }
    removeChart(id): Promise<void>,

    // Chart templates (only this approach supports them)
    saveChartTemplate(templateData): Promise<void>,
    getChartTemplateContent(templateName): Promise<ChartTemplate>,
    getAllChartTemplates(): Promise<string[]>,
    removeChartTemplate(templateName): Promise<void>,

    // Study (indicator) templates
    saveStudyTemplate(studyData): Promise<void>,            // { name, content }
    getStudyTemplateContent(studyTemplateInfo): Promise<string>,
    getAllStudyTemplates(): Promise<StudyTemplateMetaInfo[]>, // [{ name }]
    removeStudyTemplate(studyTemplateInfo): Promise<void>,  // { name }

    // Drawing templates
    saveDrawingTemplate(toolName, templateData): Promise<void>,
    loadDrawingTemplate(toolName, templateName): Promise<string>,
    getDrawingTemplates(toolName): Promise<string[]>,
    removeDrawingTemplate(toolName, templateName): Promise<void>,

    // Line tools & groups (drawings with grouping)
    loadLineToolsAndGroups(layoutId, chartId, requestType, requestContext): Promise<void>,
  }
}
```

**Implementation pattern (Django backend):**
```python
# Example Django view for chart save/load
class ChartLayoutView(APIView):
    def get(self, request):
        client_id = request.query_params.get('client')
        user_id = request.query_params.get('user')
        charts = ChartLayout.objects.filter(
            client_id=client_id, user_id=user_id
        )
        return SuccessResponse(data=ChartMetaSerializer(charts, many=True).data).to_response()

    def post(self, request):
        layout = ChartLayout.objects.create(
            client_id=request.data['client_id'],
            user_id=request.data['user_id'],
            name=request.data['name'],
            content=request.data['content'],
        )
        return SuccessResponse(data={"id": str(layout.id)}).to_response()
```

---

## Approach 3: Low-Level API

No save/load buttons — full control via JavaScript.

```javascript
// Save current chart layout
widget.save((layout) => {
  localStorage.setItem('myChart', JSON.stringify(layout))
  // or POST to your server
})

// Load a saved layout
const stored = JSON.parse(localStorage.getItem('myChart'))
widget.load(stored)

// Study templates
const chart = widget.activeChart()

// Save current indicators as template
const template = chart.createStudyTemplate({
  saveSymbol: true,    // include ticker in template
  saveInterval: true,  // include timeframe
})

// Apply saved template
chart.applyStudyTemplate(template)
```

**Limitations:** Does NOT support chart templates or drawing templates.

---

## Featuresets

| Featureset | Default | Description |
|------------|---------|-------------|
| `header_saveload` | ON | Show Save/Load buttons in header |
| `study_templates` | OFF | Show indicator template button |
| `chart_template_storage` | OFF | Enable chart template save/load (requires API handlers) |
| `drawing_templates` | ON (Trading Platform only) | Drawing template save/load |

```javascript
{
  enabled_features: ["study_templates", "chart_template_storage"],
  disabled_features: ["header_saveload"],  // hide save/load buttons, use custom UI
}
```

---

## Key Definitions

| Term | What It Contains | NOT Included |
|------|-----------------|--------------|
| **Chart Layout** | Drawings, indicators, chart settings (colors/styles) | Visible time range |
| **Chart Template** | Main series colors (candle/wick/line/background) | Indicators |
| **Study Template** | Applied indicators and their settings | Precision |
| **Drawing Template** | Drawing properties (line style, text, etc.) | Position |

---

## Important Constraints

- `charts_storage_api_version: "1.1"` required for study templates via REST API
- REST API cannot save chart templates — use `save_load_adapter` instead
- Low-level API cannot save chart or drawing templates
- Only `save_load_adapter` supports all template types
- Data is isolated by `client_id` + `user_id` combination
- Do NOT set both `charts_storage_url` AND `save_load_adapter` — pick one approach
