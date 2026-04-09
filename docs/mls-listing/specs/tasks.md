# MLS Listing Search -- Implementation Tasks

**Status:** Draft
**Date:** 2026-04-05

---

## Task Order

Tasks are ordered by dependency: database/config first, then backend domain logic, then API endpoints, then frontend. Each task lists its dependencies explicitly.

---

## TASK-1: Add MLS API configuration to backend Settings

**Type:** Backend
**Depends on:** None
**Estimated effort:** Small

**Description:**
Add MLSListings API configuration fields to `src/core/config.py` Settings class.

**Implementation:**
- Add `MLS_API_BASE_URL: str = "https://vendordata.api-v2.mlslistings.com/full"` to Settings
- Add `MLS_API_BEARER_TOKEN: str = ""` to Settings
- Add `MLS_API_TIMEOUT_SECONDS: int = 10` to Settings
- Add `httpx` to `requirements.txt` / `pyproject.toml` dependencies (if not already present)

**Acceptance criteria:**
- [ ] Settings class has all three new MLS fields with sensible defaults
- [ ] `.env.example` includes the new env vars with comments
- [ ] `httpx` is listed as a dependency
- [ ] Application starts without error when `MLS_API_BEARER_TOKEN` is empty

---

## TASK-2: Create OData query builder utility

**Type:** Backend
**Depends on:** None
**Estimated effort:** Medium

**Description:**
Create `src/domains/mls/odata.py` with the `ODataQueryBuilder` class that constructs OData 4.0 query parameters.

**Implementation:**
- Implement all methods from design.md section 2.3
- Handle string quoting (single quotes for OData string values)
- Handle enum values: `ResourceEnums.EnumType'Value'`
- Handle the `in` operator (case-sensitive lowercase)
- Handle `contains()`, `startswith()`, `endswith()` functions
- Build final query dict with keys: `$filter`, `$select`, `$top`, `$skip`, `$orderby`
- Only include keys that have values

**Acceptance criteria:**
- [ ] `filter_eq("City", "San Jose")` produces `$filter=City eq 'San Jose'`
- [ ] `filter_eq("ListPrice", 500000)` produces `$filter=ListPrice eq 500000` (no quotes for int)
- [ ] `filter_enum("StandardStatus", "StandardStatus", "Active")` produces `$filter=StandardStatus eq ResourceEnums.StandardStatus'Active'`
- [ ] `filter_contains("StreetName", "Oak")` produces `$filter=contains(StreetName, 'Oak')`
- [ ] `filter_in("ListingKeyNumeric", [100, 200])` produces `$filter=ListingKeyNumeric in (100, 200)`
- [ ] Multiple filters are joined with ` and `
- [ ] `select("Field1", "Field2")` produces `$select=Field1,Field2`
- [ ] `top(10).skip(20)` produces `$top=10&$skip=20`
- [ ] `orderby("ListPrice", desc=True)` produces `$orderby=ListPrice desc`
- [ ] `build()` returns only keys with values (no empty `$filter` etc.)
- [ ] Unit tests cover all methods and edge cases

---

## TASK-3: Create MLS API HTTP client

**Type:** Backend
**Depends on:** TASK-1, TASK-2
**Estimated effort:** Medium

**Description:**
Create `src/domains/mls/client.py` with the `MLSListingsClient` class that makes HTTP requests to the MLSListings API.

**Implementation:**
- Use `httpx.AsyncClient` for async HTTP calls
- Set `Authorization: Bearer {token}` header on all requests
- Set configurable timeout from settings
- Parse OData JSON response format: extract `value` array from `{"@odata.context": "...", "value": [...]}`
- Handle `@odata.count` for total count when `$count=true`
- Create custom `MLSAPIError` exception class for API errors
- Map HTTP errors: 401 -> token expired, 4xx -> client error, 5xx -> server error, timeout -> gateway timeout
- Log all API calls at DEBUG level; log errors at ERROR level

**Methods:**
- `search_properties(params: dict) -> dict` -- GET `/Property` with query params
- `get_property(listing_key: int) -> dict | None` -- GET `/Property({listing_key})`
- `get_media(listing_key: int, category: str) -> list[dict]` -- GET `/Media` with filters
- Internal `_request(method, path, params) -> dict` -- shared request handler

**Acceptance criteria:**
- [ ] Bearer token is read from settings, not hardcoded
- [ ] Requests include `Authorization` header
- [ ] Timeout is configurable and defaults to 10 seconds
- [ ] OData response `value` array is correctly extracted
- [ ] `MLSAPIError` is raised for non-200 responses with descriptive messages
- [ ] 401 response produces a message about token expiry
- [ ] Network timeout produces a clear timeout message
- [ ] Connection errors produce a clear connectivity message
- [ ] Raises `HTTPException(503)` if `MLS_API_BEARER_TOKEN` is empty

---

## TASK-4: Create MLS Pydantic schemas

**Type:** Backend
**Depends on:** None
**Estimated effort:** Small

**Description:**
Create `src/domains/mls/schemas.py` with request and response Pydantic models as specified in design.md section 2.5.

**Implementation:**
- `MLSQuickSearchParams` -- q, limit
- `MLSAdvancedSearchParams` -- city, zip_code, min_price, max_price, status, property_type, min_beds, min_baths, page, page_size, sort_by, sort_desc
- `MLSListingAgent` -- first_name, last_name, full_name, phone, email, office_name
- `MLSPhoto` -- url, order, media_key
- `MLSPropertyResult` -- all property fields including listing_agent, photos, thumbnail_url
- `MLSSearchResponse` -- items, total, page, page_size
- `MLSPropertyDetailResponse` -- property, photos

**Acceptance criteria:**
- [ ] All schemas from design.md section 2.5 are implemented
- [ ] All fields have correct types and defaults
- [ ] Optional fields default to None
- [ ] photos field defaults to empty list
- [ ] Schemas can be serialized to JSON without error

---

## TASK-5: Create MLS service with search and lookup logic

**Type:** Backend
**Depends on:** TASK-2, TASK-3, TASK-4
**Estimated effort:** Large

**Description:**
Create `src/domains/mls/service.py` with the `MLSService` class that implements search and lookup business logic.

**Implementation:**

**quick_search(q, limit):**
1. If `q` matches MLS number pattern (starts with "ML" or all-alphanumeric-dash), try `filter_eq("ListingId", q)` first
2. If no exact match or `q` is a general text, build OR filter: `contains(StreetName, q) or contains(City, q)`
3. Always include status filter: `StandardStatus` in (Active, ActiveUnderContract, Pending, ComingSoon)
4. Apply `$select` with `PROPERTY_SELECT_FIELDS`
5. Apply `$top=limit`
6. Order by `ListPrice desc`
7. For each result, fetch first thumbnail (single Media query with `$top=1` and category='Thumbnail')
8. Map raw OData response to `MLSPropertyResult` list

**advanced_search(params):**
1. Build `$filter` from all non-None params:
   - city -> `contains(City, value)`
   - zip_code -> `PostalCode eq value`
   - min_price -> `ListPrice ge value`
   - max_price -> `ListPrice le value`
   - status -> `StandardStatus eq ResourceEnums.StandardStatus'value'`
   - property_type -> `PropertyType eq ResourceEnums.PropertyType'value'`
   - min_beds -> `BedroomsTotal ge value`
   - min_baths -> `BathroomsTotalDecimal ge value`
2. Apply pagination: `$top=page_size`, `$skip=(page-1)*page_size`
3. Apply `$orderby` from sort_by/sort_desc
4. Include `$count=true` for total count
5. Fetch first thumbnail for each result
6. Return `MLSSearchResponse`

**get_property(listing_key):**
1. GET `/Property({listing_key})` with `$select` fields
2. If not found, return None
3. Fetch all photos from Media resource
4. Map to `MLSPropertyDetailResponse`

**get_photos(listing_key):**
1. GET `/Media?$filter=ResourceRecordKeyNumeric eq {key} and MediaCategory eq ResourceEnums.MediaCategory'Photo'&$select=MediaURL,Order,MediaKeyNumeric&$orderby=Order`
2. Map to list of `MLSPhoto`

**_map_property(raw):**
- Compose address from StreetNumber + StreetName + StreetSuffix
- Map all OData field names to schema field names
- Extract listing agent info from ListAgent* fields

**Acceptance criteria:**
- [ ] quick_search returns real results from MLSListings API
- [ ] quick_search handles MLS number exact match
- [ ] quick_search handles free-text address/city search
- [ ] quick_search limits results to active-ish statuses
- [ ] advanced_search applies all provided filters correctly
- [ ] advanced_search paginates correctly
- [ ] get_property returns full details with photos
- [ ] get_photos returns ordered photo URLs
- [ ] Address composition handles missing street components gracefully
- [ ] Listing agent fields are mapped correctly
- [ ] Empty/null OData fields are mapped to None

---

## TASK-6: Replace MLS router with real API endpoints

**Type:** Backend
**Depends on:** TASK-5
**Estimated effort:** Medium

**Description:**
Rewrite `src/domains/mls/router.py` to use the real `MLSService` instead of mock data. Add new endpoints.

**Implementation:**
- `GET /mls/search` -- keep `?q=` param (backward compatible), add optional `limit` param. No auth. Calls `MLSService.quick_search()`
- `GET /mls/search/advanced` -- structured params. Requires auth. Calls `MLSService.advanced_search()`
- `GET /mls/property/{listing_key}` -- requires auth. Calls `MLSService.get_property()`
- `GET /mls/property/{listing_key}/photos` -- requires auth. Calls `MLSService.get_photos()`
- Wrap all service calls in try/except for `MLSAPIError`, mapping to appropriate HTTP responses
- Delete `mock_data.py`

**Acceptance criteria:**
- [ ] `GET /mls/search?q=oak` returns real MLS data
- [ ] `GET /mls/search?q=ML81865046` returns exact MLS number match
- [ ] `GET /mls/search/advanced?city=San+Jose&min_price=500000` returns filtered results
- [ ] `GET /mls/property/15054784` returns full details with photos
- [ ] `GET /mls/property/15054784/photos` returns photo URLs
- [ ] Quick search endpoint does NOT require auth (backward compatible)
- [ ] Advanced search, property detail, and photos require auth
- [ ] MLS API errors return 502/503/504 with clear messages
- [ ] `mock_data.py` is deleted

---

## TASK-7: Clean up integrations domain and fix main.py

**Type:** Backend
**Depends on:** TASK-6
**Estimated effort:** Small

**Description:**
Remove MLS-related code from the integrations domain and fix the duplicate router registration in main.py.

**Implementation:**

**domains/integrations/mls_service.py:**
- Delete this file entirely

**domains/integrations/router.py:**
- Remove `from src.domains.integrations.mls_service import MLSService`
- Remove `mls_lookup()` route
- Remove `mls_search()` route
- Keep all escrow routes unchanged

**domains/integrations/schemas.py:**
- Remove `MLSSearchRequest` class
- Keep `EscrowUpdateRequest` unchanged

**main.py:**
- Remove duplicate `app.include_router(mls_router, prefix="/api/v1")` (line 100)
- Remove priority comment (lines 93-95)
- Keep single `app.include_router(mls_router, prefix="/api/v1")` (line 96)

**Acceptance criteria:**
- [ ] `mls_service.py` is deleted from integrations domain
- [ ] MLS routes removed from integrations router
- [ ] `MLSSearchRequest` removed from integrations schemas
- [ ] Escrow routes in integrations are unaffected
- [ ] `main.py` has exactly one mls_router registration
- [ ] No import errors at startup
- [ ] Existing tests that reference integrations MLS endpoints are updated or removed

---

## TASK-8: Update frontend types for enhanced MLS data

**Type:** Frontend
**Depends on:** TASK-4 (schemas finalized)
**Estimated effort:** Small

**Description:**
Update TypeScript types to match the new backend response schema.

**Implementation:**

**shared/types/transactions.under-contract.ts:**
- Add `listingKey: number` to `MLSSearchResult`
- Add `county?: string`
- Add `lotSize?: number`
- Add `propertySubType?: string`
- Add `daysOnMarket?: number`
- Add `listingAgent?: MLSListingAgent`
- Add `photos?: MLSPhoto[]`
- Add `thumbnailUrl?: string`
- Add `description?: string`
- Add `MLSPhoto` type: `{ url: string; order?: number; mediaKey?: number }`
- Add `MLSListingAgent` type: `{ firstName?: string; lastName?: string; fullName?: string; phone?: string; email?: string; officeName?: string }`

**apis/mls.api.ts:**
- Update `MLSPropertyRaw` to include new fields from backend (snake_case)
- Add `listing_key`, `county`, `lot_size`, `property_sub_type`, `days_on_market`, `listing_agent`, `photos`, `thumbnail_url`, `description`
- Update `mapMLSResultToType` to map all new fields
- Add `MLSAdvancedSearchParams` type
- Add `MLSPropertyDetailRaw` type
- Add `searchAdvanced()`, `getProperty()`, `getPhotos()` to `mlsApi`

**Acceptance criteria:**
- [ ] All new fields from backend schemas are represented in TypeScript types
- [ ] `mapMLSResultToType` correctly maps all snake_case to camelCase
- [ ] New API methods match the backend endpoint contracts
- [ ] Existing type usage in wizard components is not broken (new fields are optional)
- [ ] TypeScript compiles without errors

---

## TASK-9: Update useMLSSearch hooks for new response shape

**Type:** Frontend
**Depends on:** TASK-8
**Estimated effort:** Small

**Description:**
Update both `useMLSSearch` hook implementations to handle the new response shape and map new fields.

**Implementation:**

**hooks/useMLSSearch.ts (transaction wizard hook):**
- Update `mapRawToMLSSearchResult` to map new fields: `listingKey`, `thumbnailUrl`, `listingAgent`, etc.
- Keep `mapMLSResultToFormFields` unchanged (wizard form fields stay the same)
- Response shape changes from `response.payload.results` to `response.payload.items` (match new backend)

**shared/hooks/useMLSSearch.ts (shared hook):**
- Update response parsing: `data.payload.items` instead of `data.payload.results`
- The `mapMLSResultToType` function (from mls.api.ts) handles field mapping

**Acceptance criteria:**
- [ ] Quick search returns results with new fields populated
- [ ] Thumbnail URLs are available in search results
- [ ] Listing agent info is available in search results
- [ ] Backward compatible: components that only use existing fields still work
- [ ] Both hooks compile and function correctly

---

## TASK-10: Enhance MLSSearchInput with photos and agent info

**Type:** Frontend
**Depends on:** TASK-9
**Estimated effort:** Medium

**Description:**
Update the `MLSSearchInput` dropdown to display richer information including thumbnails and listing agent.

**Implementation:**
- Add thumbnail image on the left side of each result row (48x48, rounded, with fallback icon)
- Show status badge with color coding (green=Active, orange=Pending, blue=ComingSoon, gray=other)
- Show listing agent name below the address line (if available)
- Keep existing info: address, city/state/zip, MLS number, beds, baths, sqft, price
- Use Mantine `Image` with fallback, `Badge` for status, `Group` for layout

**Acceptance criteria:**
- [ ] Thumbnail image displays for results that have `thumbnailUrl`
- [ ] Fallback icon displays when no thumbnail is available
- [ ] Status badge shows with appropriate color
- [ ] Listing agent name shows when available
- [ ] Layout is clean and doesn't feel cramped
- [ ] Performance is acceptable (no layout shift from image loading)
- [ ] Existing test coverage is updated

---

## TASK-11: Enhance MLSPropertySearchStep selected card

**Type:** Frontend
**Depends on:** TASK-9
**Estimated effort:** Small

**Description:**
Enhance the selected property card in the wizard to show additional information from the real API.

**Implementation:**
- Show thumbnail image in the selected property card (if available)
- Show listing agent name and office
- Show property type and sub-type badges
- Show days on market
- Keep existing info: address, city/state/zip, price, beds/baths/sqft, MLS number

**Acceptance criteria:**
- [ ] Selected property card shows thumbnail when available
- [ ] Listing agent info displays below address
- [ ] Property type badge shows
- [ ] Days on market displays
- [ ] Card layout remains clean and organized
- [ ] Existing tests updated

---

## TASK-12: Backend unit tests

**Type:** Backend / Testing
**Depends on:** TASK-6, TASK-7
**Estimated effort:** Medium

**Description:**
Write unit tests for the new MLS domain.

**Implementation:**
- Test `ODataQueryBuilder` -- all filter types, select, orderby, top, skip, build
- Test `MLSService._map_property()` -- mapping raw OData to schema
- Test `MLSService._compose_address()` -- various combinations of street components
- Test `MLSService.quick_search()` -- mock client, verify query building
- Test `MLSService.advanced_search()` -- mock client, verify filter building
- Test router error handling -- mock service errors, verify HTTP responses
- Test that integrations domain no longer has MLS routes
- Use `pytest` with `unittest.mock` / `pytest-mock` for mocking the HTTP client

**Acceptance criteria:**
- [ ] OData builder has 100% method coverage
- [ ] Service mapping logic is tested with realistic OData responses
- [ ] Router error handling is tested for all error scenarios
- [ ] All tests pass

---

## TASK-13: Frontend test updates

**Type:** Frontend / Testing
**Depends on:** TASK-10, TASK-11
**Estimated effort:** Small

**Description:**
Update existing frontend tests and add new ones for enhanced MLS components.

**Implementation:**
- Update `MLSSearchInput.test.tsx` -- test thumbnail rendering, status badge, agent info
- Update `MLSPropertySearchStep.test.tsx` -- test enhanced selected card
- Update `useMLSSearch.test.ts` -- test new response shape mapping
- Update `mls.api.test.ts` -- test new API methods and type mapping
- Mock API responses with the new schema shape

**Acceptance criteria:**
- [ ] All existing tests pass with updated mocks
- [ ] New UI elements (thumbnail, badge, agent) are tested
- [ ] API service tests cover new methods
- [ ] Hook tests verify new field mapping

---

## Dependency Graph

```
TASK-1 (config) ──────────────────┐
                                  v
TASK-2 (odata builder) ─────> TASK-3 (HTTP client) ──> TASK-5 (service) ──> TASK-6 (router) ──> TASK-7 (cleanup)
                                                                                                     |
TASK-4 (schemas) ───────────────────────────────────────┘                                            |
     |                                                                                                |
     v                                                                                                v
TASK-8 (FE types) ──> TASK-9 (FE hooks) ──> TASK-10 (search input) ──> TASK-13 (FE tests)    TASK-12 (BE tests)
                                       └──> TASK-11 (selected card) ──┘
```

## Parallel Execution Plan

**Wave 1** (no dependencies):
- TASK-1: Config
- TASK-2: OData builder
- TASK-4: Schemas

**Wave 2** (depends on Wave 1):
- TASK-3: HTTP client (needs TASK-1 + TASK-2)
- TASK-8: FE types (needs TASK-4)

**Wave 3** (depends on Wave 2):
- TASK-5: Service (needs TASK-2 + TASK-3 + TASK-4)
- TASK-9: FE hooks (needs TASK-8)

**Wave 4** (depends on Wave 3):
- TASK-6: Router (needs TASK-5)
- TASK-10: Search input (needs TASK-9)
- TASK-11: Selected card (needs TASK-9)

**Wave 5** (depends on Wave 4):
- TASK-7: Cleanup (needs TASK-6)
- TASK-12: BE tests (needs TASK-6 + TASK-7)
- TASK-13: FE tests (needs TASK-10 + TASK-11)
