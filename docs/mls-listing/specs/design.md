# MLS Listing Search -- Technical Design

**Status:** Draft
**Date:** 2026-04-05

---

## 1. Architecture Overview

```
Frontend (moso-re-fe)                    Backend (moso-re-be)                    External
========================                 ========================                ========================
                                                                                 
MLSSearchInput ──> useMLSSearch          GET /api/v1/mls/search?q=              
     |                 |                      |                                  
     v                 v                      v                                  
mlsApi.search() ──> apiClient ─────────> MLSRouter ──> MLSService               
mlsApi.searchAdv()                            |              |                   
mlsApi.getProperty()                          v              v                   
mlsApi.getPhotos()                       MLSService ──> MLSListingsClient ─────> vendordata.api-v2
                                              |              |                     .mlslistings.com
                                              v              v                        /full
                                         Response       ODataQueryBuilder
                                         Schemas        (builds $filter,
                                                         $select, etc.)
```

## 2. Backend Design

### 2.1 Configuration (core/config.py)

Add two new settings to the `Settings` class:

```python
# MLSListings API
MLS_API_BASE_URL: str = "https://vendordata.api-v2.mlslistings.com/full"
MLS_API_BEARER_TOKEN: str = ""
MLS_API_TIMEOUT_SECONDS: int = 10
```

Environment variables: `MLS_API_BASE_URL`, `MLS_API_BEARER_TOKEN`, `MLS_API_TIMEOUT_SECONDS`

### 2.2 File Structure (domains/mls/)

```
src/domains/mls/
  __init__.py
  router.py          # FastAPI endpoints (replaces current mock router)
  schemas.py          # Pydantic request/response models (NEW)
  service.py          # Business logic, orchestrates client calls (NEW)
  client.py           # HTTP client for MLSListings API (NEW)
  odata.py            # OData query builder utility (NEW)
  mock_data.py        # DELETE (no longer needed)
```

### 2.3 OData Query Builder (odata.py)

Utility class to construct OData 4.0 query strings for the MLSListings API.

```python
class ODataQueryBuilder:
    """Build OData 4.0 query parameters for MLSListings API."""

    def __init__(self):
        self._filters: list[str] = []
        self._select: list[str] = []
        self._orderby: list[str] = []
        self._top: int | None = None
        self._skip: int | None = None

    def filter_eq(self, field: str, value: str | int) -> "ODataQueryBuilder":
        """Add equality filter. Strings are quoted, ints are not."""

    def filter_contains(self, field: str, value: str) -> "ODataQueryBuilder":
        """Add contains() filter for substring matching."""

    def filter_startswith(self, field: str, value: str) -> "ODataQueryBuilder":
        """Add startswith() filter."""

    def filter_gt(self, field: str, value: int | float) -> "ODataQueryBuilder":
        """Add greater-than filter."""

    def filter_lt(self, field: str, value: int | float) -> "ODataQueryBuilder":
        """Add less-than filter."""

    def filter_ge(self, field: str, value: int | float) -> "ODataQueryBuilder":
        """Add greater-than-or-equal filter."""

    def filter_le(self, field: str, value: int | float) -> "ODataQueryBuilder":
        """Add less-than-or-equal filter."""

    def filter_enum(self, field: str, enum_type: str, value: str) -> "ODataQueryBuilder":
        """Add enum filter: field eq ResourceEnums.EnumType'Value'"""

    def filter_in(self, field: str, values: list[int]) -> "ODataQueryBuilder":
        """Add IN filter: field in (val1, val2, ...). Note: 'in' is case-sensitive."""

    def filter_or(self, *conditions: str) -> "ODataQueryBuilder":
        """Add OR group: (cond1 or cond2 or ...)"""

    def filter_raw(self, expr: str) -> "ODataQueryBuilder":
        """Add a raw filter expression."""

    def select(self, *fields: str) -> "ODataQueryBuilder":
        """Set $select fields."""

    def orderby(self, field: str, desc: bool = False) -> "ODataQueryBuilder":
        """Add $orderby clause."""

    def top(self, n: int) -> "ODataQueryBuilder":
        """Set $top (max results)."""

    def skip(self, n: int) -> "ODataQueryBuilder":
        """Set $skip (offset for pagination)."""

    def build(self) -> dict[str, str]:
        """Return dict of OData query parameters."""
```

### 2.4 MLS API Client (client.py)

HTTP client wrapping `httpx` for async calls to MLSListings.

```python
import httpx
from src.core.config import settings

class MLSListingsClient:
    """HTTP client for the MLSListings Web API 2.0."""

    def __init__(self):
        self._base_url = settings.MLS_API_BASE_URL
        self._token = settings.MLS_API_BEARER_TOKEN
        self._timeout = settings.MLS_API_TIMEOUT_SECONDS

    async def search_properties(self, params: dict[str, str]) -> dict:
        """GET /Property with OData query params."""

    async def get_property(self, listing_key: int) -> dict | None:
        """GET /Property({listing_key})"""

    async def get_media(
        self,
        listing_key: int,
        category: str = "Photo"  # or "Thumbnail"
    ) -> list[dict]:
        """GET /Media?$filter=ResourceRecordKeyNumeric eq {key}
           and MediaCategory eq ResourceEnums.MediaCategory'{category}'
           &$select=MediaURL,Order,MediaKeyNumeric"""

    async def get_member(self, member_key: int) -> dict | None:
        """GET /Member({member_key})"""
```

**HTTP details:**
- Auth header: `Authorization: Bearer {token}`
- Content-Type: `application/json`
- Timeout: 10 seconds (configurable)
- Response format: OData JSON `{"@odata.context": "...", "value": [...]}`
- Error handling: raise `MLSAPIError` on non-200, timeout, connection errors

### 2.5 MLS Schemas (schemas.py)

```python
from pydantic import BaseModel, Field

# ── Request schemas ──

class MLSQuickSearchParams(BaseModel):
    """Query params for quick search."""
    q: str = Field(..., min_length=2, description="Free-text search query")
    limit: int = Field(10, ge=1, le=50, description="Max results")

class MLSAdvancedSearchParams(BaseModel):
    """Query params for structured search."""
    city: str | None = None
    zip_code: str | None = None
    min_price: int | None = None
    max_price: int | None = None
    status: str | None = None  # Active, Pending, etc.
    property_type: str | None = None  # Residential, Condo, etc.
    min_beds: int | None = None
    min_baths: int | None = None
    page: int = Field(1, ge=1)
    page_size: int = Field(20, ge=1, le=50)
    sort_by: str = Field("ListPrice", description="Sort field")
    sort_desc: bool = Field(True, description="Sort descending")

# ── Response schemas ──

class MLSListingAgent(BaseModel):
    """Listing agent info extracted from Property resource."""
    first_name: str | None = None
    last_name: str | None = None
    full_name: str | None = None
    phone: str | None = None
    email: str | None = None
    office_name: str | None = None

class MLSPhoto(BaseModel):
    """A single photo/thumbnail URL from the Media resource."""
    url: str
    order: int | None = None
    media_key: int | None = None

class MLSPropertyResult(BaseModel):
    """A single MLS property listing."""
    listing_key: int                   # ListingKeyNumeric
    mls_number: str                    # ListingId
    address: str                       # Composed: StreetNumber + StreetName + StreetSuffix
    city: str
    state: str                         # StateOrProvince
    zip: str                           # PostalCode
    county: str | None = None
    listing_price: float | None = None # ListPrice
    beds: int | None = None            # BedroomsTotal
    baths: float | None = None         # BathroomsTotalDecimal
    sqft: int | None = None            # LivingArea
    lot_size: float | None = None      # LotSizeAcres or LotSizeSquareFeet
    year_built: int | None = None      # YearBuilt
    property_type: str | None = None   # PropertyType
    property_sub_type: str | None = None # PropertySubType
    status: str | None = None          # StandardStatus
    list_date: str | None = None       # ListingContractDate
    days_on_market: int | None = None  # DaysOnMarket
    listing_agent: MLSListingAgent | None = None
    photos: list[MLSPhoto] = []        # Populated when photos are requested
    thumbnail_url: str | None = None   # First photo URL for quick display
    description: str | None = None     # PublicRemarks

class MLSSearchResponse(BaseModel):
    """Paginated search results."""
    items: list[MLSPropertyResult]
    total: int
    page: int
    page_size: int

class MLSPropertyDetailResponse(BaseModel):
    """Full property detail with photos."""
    property: MLSPropertyResult
    photos: list[MLSPhoto]
```

### 2.6 MLS Service (service.py)

Business logic layer that orchestrates the client and builds queries.

```python
class MLSService:
    """MLS search and lookup business logic."""

    def __init__(self, client: MLSListingsClient | None = None):
        self._client = client or MLSListingsClient()

    # Field selection constants
    PROPERTY_SELECT_FIELDS = [
        "ListingKeyNumeric", "ListingId",
        "StreetNumber", "StreetName", "StreetSuffix",
        "City", "StateOrProvince", "PostalCode", "CountyOrParish",
        "ListPrice", "BedroomsTotal", "BathroomsTotalDecimal",
        "LivingArea", "LotSizeAcres", "YearBuilt",
        "PropertyType", "PropertySubType", "StandardStatus",
        "ListingContractDate", "DaysOnMarket",
        "ListAgentFirstName", "ListAgentLastName",
        "ListAgentDirectPhone", "ListAgentEmail",
        "ListOfficeName", "PublicRemarks",
    ]

    PHOTO_SELECT_FIELDS = [
        "MediaURL", "Order", "MediaKeyNumeric",
    ]

    async def quick_search(self, q: str, limit: int = 10) -> MLSSearchResponse:
        """
        Free-text search: tries MLS number exact match first,
        then falls back to contains() on StreetName and City.

        Logic:
        1. If q looks like an MLS number (starts with 'ML' or is alphanumeric),
           try exact match on ListingId
        2. Build OR filter: contains(StreetName, q) or contains(City, q)
        3. Limit to active-ish statuses by default
        4. Return up to `limit` results
        """

    async def advanced_search(self, params: MLSAdvancedSearchParams) -> MLSSearchResponse:
        """
        Structured search with explicit filter parameters.
        Builds OData $filter from provided params.
        Supports pagination via $top/$skip.
        """

    async def get_property(self, listing_key: int) -> MLSPropertyDetailResponse | None:
        """
        Get full property details by ListingKeyNumeric.
        Also fetches photos from Media resource.
        """

    async def get_photos(self, listing_key: int) -> list[MLSPhoto]:
        """
        Get photo URLs for a property from the Media resource.
        GET /Media?$filter=ResourceRecordKeyNumeric eq {key}
            and MediaCategory eq ResourceEnums.MediaCategory'Photo'
            &$select=MediaURL,Order,MediaKeyNumeric
            &$orderby=Order
        """

    def _map_property(self, raw: dict) -> MLSPropertyResult:
        """Map raw OData Property response to MLSPropertyResult schema."""

    def _compose_address(self, raw: dict) -> str:
        """Compose address from StreetNumber, StreetName, StreetSuffix."""
```

### 2.7 Router (router.py)

```python
router = APIRouter(prefix="/mls", tags=["MLS"])

@router.get("/search")
async def search_mls(
    q: str = Query(..., min_length=2),
    limit: int = Query(10, ge=1, le=50),
):
    """Quick search: free-text across address, city, MLS number.
    No auth required (used by transaction wizard)."""

@router.get("/search/advanced")
async def search_mls_advanced(
    city: str | None = Query(None),
    zip_code: str | None = Query(None),
    min_price: int | None = Query(None),
    max_price: int | None = Query(None),
    status: str | None = Query(None),
    property_type: str | None = Query(None),
    min_beds: int | None = Query(None),
    min_baths: int | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    sort_by: str = Query("ListPrice"),
    sort_desc: bool = Query(True),
    current_user: UserToken = Depends(get_current_user),
):
    """Structured search with filters. Requires auth."""

@router.get("/property/{listing_key}")
async def get_property(
    listing_key: int,
    current_user: UserToken = Depends(get_current_user),
):
    """Get full property details by ListingKeyNumeric. Requires auth."""

@router.get("/property/{listing_key}/photos")
async def get_property_photos(
    listing_key: int,
    current_user: UserToken = Depends(get_current_user),
):
    """Get photo URLs for a property. Requires auth."""
```

### 2.8 Integrations Domain Cleanup

**Remove from `domains/integrations/`:**
- Delete `mls_service.py` entirely
- Remove `MLSSearchRequest` from `schemas.py`
- Remove MLS routes (`/mls/lookup/{mls_number}`, `/mls/search`) from `router.py`
- Remove `MLSService` import from `router.py`

**Fix in `main.py`:**
- Remove duplicate `app.include_router(mls_router, prefix="/api/v1")` on line 100
- Remove comment about mls_router priority (lines 93-95) since integrations MLS routes will be gone

## 3. API Contracts

### 3.1 Quick Search

```
GET /api/v1/mls/search?q=oak+street&limit=10

Response 200:
{
  "payload": {
    "items": [
      {
        "listing_key": 15054784,
        "mls_number": "ML81865046",
        "address": "123 Oak Street",
        "city": "San Jose",
        "state": "CA",
        "zip": "95112",
        "county": "Santa Clara",
        "listing_price": 850000,
        "beds": 3,
        "baths": 2.0,
        "sqft": 1850,
        "lot_size": 0.15,
        "year_built": 1985,
        "property_type": "Residential",
        "property_sub_type": "Single Family Residence",
        "status": "Active",
        "list_date": "2026-01-15",
        "days_on_market": 80,
        "listing_agent": {
          "first_name": "Sarah",
          "last_name": "Thompson",
          "full_name": "Sarah Thompson",
          "phone": "408-555-1234",
          "email": null,
          "office_name": "Pacific Realty"
        },
        "photos": [],
        "thumbnail_url": "https://media.mlslistings.com/...",
        "description": null
      }
    ],
    "total": 1,
    "page": 1,
    "page_size": 10
  },
  "http_code": 200
}
```

### 3.2 Advanced Search

```
GET /api/v1/mls/search/advanced?city=San+Jose&min_price=500000&max_price=1000000&status=Active&page=1&page_size=20

Response 200: (same shape as quick search, with pagination)
```

### 3.3 Property Detail

```
GET /api/v1/mls/property/15054784

Response 200:
{
  "payload": {
    "property": { ... },  // MLSPropertyResult with all fields
    "photos": [
      { "url": "https://media.mlslistings.com/...", "order": 1, "media_key": 12345 },
      { "url": "https://media.mlslistings.com/...", "order": 2, "media_key": 12346 }
    ]
  },
  "http_code": 200
}
```

### 3.4 Property Photos

```
GET /api/v1/mls/property/15054784/photos

Response 200:
{
  "payload": [
    { "url": "https://media.mlslistings.com/...", "order": 1, "media_key": 12345 }
  ],
  "http_code": 200
}
```

### 3.5 Error Responses

```
# MLS API unreachable / timeout
{
  "payload": null,
  "http_code": 502,
  "error": { "messages": ["MLS service is temporarily unavailable"] }
}

# MLS API auth failure (token expired)
{
  "payload": null,
  "http_code": 502,
  "error": { "messages": ["MLS API authentication failed -- token may be expired"] }
}

# No results
{
  "payload": { "items": [], "total": 0, "page": 1, "page_size": 10 },
  "http_code": 200
}
```

## 4. Frontend Design

### 4.1 Updated Types (shared/types/transactions.under-contract.ts)

```typescript
export type MLSSearchResult = {
  listingKey: number          // NEW: ListingKeyNumeric
  mlsNumber: string
  address: string
  city: string
  state: string
  zip: string
  county?: string             // NEW
  yearBuilt?: number
  apn?: string
  listingPrice?: number
  beds?: number
  baths?: number
  sqft?: number
  lotSize?: number            // NEW
  propertyType?: string
  propertySubType?: string    // NEW
  status?: string
  listDate?: string
  daysOnMarket?: number       // NEW
  listingAgent?: {            // NEW
    firstName?: string
    lastName?: string
    fullName?: string
    phone?: string
    email?: string
    officeName?: string
  }
  photos?: MLSPhoto[]         // NEW
  thumbnailUrl?: string       // NEW
  description?: string        // NEW
}

export type MLSPhoto = {      // NEW
  url: string
  order?: number
  mediaKey?: number
}
```

### 4.2 Updated API Service (apis/mls.api.ts)

```typescript
const MLS_BASE = '/api/v1/mls'

export const mlsApi = {
  // Quick search (existing, updated response shape)
  search: (q: string, limit = 10) =>
    apiClient.get<MLSSearchResponse>(MLS_BASE + '/search', { q, limit }),

  // Structured search (NEW)
  searchAdvanced: (params: MLSAdvancedSearchParams) =>
    apiClient.get<MLSSearchResponse>(MLS_BASE + '/search/advanced', params),

  // Property detail (NEW)
  getProperty: (listingKey: number) =>
    apiClient.get<MLSPropertyDetailResponse>(MLS_BASE + `/property/${listingKey}`),

  // Property photos (NEW)
  getPhotos: (listingKey: number) =>
    apiClient.get<MLSPhoto[]>(MLS_BASE + `/property/${listingKey}/photos`),
}
```

### 4.3 Updated Hook (shared/hooks/useMLSSearch.ts)

The existing `useMLSSearch` hook keeps its interface but maps the new response shape:

- Map `listing_key` to `listingKey`
- Map `thumbnail_url` to `thumbnailUrl`
- Map `listing_agent` to `listingAgent`
- Map `property_sub_type` to `propertySubType`
- Handle new fields gracefully (optional, undefined if not present)

### 4.4 Updated MLSSearchInput Component

Enhance the dropdown results to show:
- **Thumbnail image** (if `thumbnailUrl` is present) -- small image on the left
- **Address** (existing, bold)
- **City, State, Zip** (existing, dimmed)
- **MLS number, beds, baths, sqft, price** (existing)
- **Listing agent name** (NEW, if present, dimmed)
- **Status badge** (NEW, colored: green for Active, orange for Pending, etc.)

### 4.5 MLSPropertySearchStep Enhancements

After selecting a property, the selected property card should also show:
- Thumbnail image (if available)
- Listing agent info (if available)
- Property type badge
- Days on market

## 5. Error Handling Strategy

### Backend

| Scenario | Behavior |
|----------|----------|
| MLS_API_BEARER_TOKEN is empty | Raise `HTTPException(503)` with message "MLS integration not configured" |
| MLSListings API returns 401 | Raise `HTTPException(502)` with message about token expiry; log warning |
| MLSListings API returns 4xx | Raise `HTTPException(502)` with mapped error message |
| MLSListings API returns 5xx | Raise `HTTPException(502)` with "MLS service temporarily unavailable" |
| Network timeout | Raise `HTTPException(504)` with timeout message |
| Connection error | Raise `HTTPException(502)` with connectivity message |

### Frontend

- Existing error handling in `useMLSSearch` already shows error messages
- New API methods follow the same `ApiBaseResponse` pattern
- No changes needed to error display logic

## 6. Security Considerations

- The quick search endpoint (`/mls/search?q=`) remains unauthenticated (matches current behavior, used by wizard which already has session auth at page level)
- Advanced search, property detail, and photos endpoints require JWT auth
- The MLS Bearer token is server-side only, never exposed to the frontend
- All MLS API calls go through the backend as a proxy -- frontend never calls MLSListings directly

## 7. Dependencies

- **httpx** -- async HTTP client for Python (add to requirements if not present)
- No new frontend dependencies required
