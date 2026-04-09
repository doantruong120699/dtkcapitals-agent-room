# MLS Listing Search -- Real API Integration

**Status:** Draft
**Date:** 2026-04-05
**Author:** BA Lead

---

## Problem Statement

The Moso Real Estate platform currently has two MLS search endpoints that both return hardcoded mock data:

1. **`GET /api/v1/mls/search?q=`** (domains/mls) -- free-text search, no auth, 12 hardcoded properties
2. **`GET /api/v1/mls/search`** + **`GET /api/v1/mls/lookup/{mls_number}`** (domains/integrations) -- structured search (city/zip/price), requires auth, 3 hardcoded properties

These two domains overlap in purpose, use different data shapes, and neither connects to a real MLS data source. The `mls_router` is also registered twice in `main.py` (lines 96 and 100).

Agents using the transaction creation wizard see fake listings. They cannot search real MLS data, view listing photos, or get listing agent information -- all of which are critical for creating accurate transactions.

## Solution

Replace all mock MLS data with a live integration to the **MLSListings Web API 2.0** (RESO Web API standard, OData 4.0 protocol). Consolidate the two overlapping MLS domains into a single `domains/mls` module that provides:

- **Quick search** (`?q=`) -- free-text search across address, city, MLS number (used by transaction wizard)
- **Structured search** -- filter by city, zip, price range, status, property type, beds/baths (used for a richer browse experience)
- **Single property lookup** -- fetch full details by MLS number or ListingKeyNumeric
- **Photo retrieval** -- fetch photo/thumbnail URLs from the Media resource

### MLSListings API Details

- **Base URL:** `https://vendordata.api-v2.mlslistings.com/full`
- **Auth:** Static Bearer token (6-month expiry), stored as env var
- **Protocol:** OData 4.0 (`$filter`, `$select`, `$top`, `$skip`, `$orderby`)
- **Resources used:** Property, Media, Member
- **Key fields:** ListingKeyNumeric (primary key), ListingId (MLS number), StandardStatus, ListPrice, City, PostalCode, PropertyType, BedroomsTotal, BathroomsTotalDecimal, LivingArea, StreetNumber/Name/Suffix, ListAgentFirstName/LastName, ListOfficeName
- **Media:** Separate `/Media` resource, filtered by `ResourceRecordKeyNumeric` and `MediaCategory`
- **Status values:** Active, ActiveUnderContract, Canceled, Closed, ComingSoon, Delete, Expired, Hold, Incomplete, Pending, Withdrawn

### Compliance Notes

- Photos must NOT be downloaded and stored locally -- use the Media resource URLs directly (MLSListings tracks views for broker attribution)
- Limit `$select` to 15-20 fields per query (API query string length limit)
- Use `$top` and `$skip` for pagination; default batch size is 50

## Scope

### In Scope

1. **Backend: Consolidated MLS domain** -- single service client that calls the real MLSListings API
2. **Backend: OData query builder** -- construct `$filter`, `$select`, `$top`, `$skip`, `$orderby` queries
3. **Backend: Quick search endpoint** -- `GET /api/v1/mls/search?q=` with real API results
4. **Backend: Structured search endpoint** -- `GET /api/v1/mls/search/advanced` with filter parameters
5. **Backend: Property lookup endpoint** -- `GET /api/v1/mls/property/{listing_key}` for full details
6. **Backend: Photo endpoint** -- `GET /api/v1/mls/property/{listing_key}/photos` returning Media URLs
7. **Backend: Configuration** -- `MLS_API_BASE_URL` and `MLS_API_BEARER_TOKEN` env vars in Settings
8. **Backend: Error handling** -- timeout, rate limiting, token expiry detection, upstream error mapping
9. **Backend: Remove integrations MLS code** -- delete `mls_service.py` MLS parts from integrations domain, remove duplicate router registration
10. **Frontend: Enhanced search results** -- display photos, listing agent, property type in dropdown
11. **Frontend: Updated types** -- add new fields (photos, listingAgent, listingOffice, etc.)
12. **Frontend: Updated API service** -- point to consolidated endpoint, handle new response shape

### Out of Scope

- Caching/local storage of MLS data (future enhancement)
- MLS data synchronization / bulk download
- Open House or PropertyUnit resource integration
- Member or Office standalone search
- Advanced map-based search UI
- MLS provider management page changes (separate feature)

## User Stories

### US-1: Quick MLS Search in Transaction Wizard
**As an** agent creating a new transaction,
**I want to** type an address, city, or MLS number and see real MLS listings from MLSListings,
**so that** I can select the correct property and auto-fill transaction details with accurate data.

**Acceptance criteria:**
- Search returns real results from MLSListings API within 3 seconds
- Results show: address, city/state/zip, price, beds/baths/sqft, property type, status, thumbnail photo
- Selecting a result populates all property fields in the wizard form
- Works with minimum 2 characters input (existing behavior preserved)

### US-2: Structured MLS Search
**As an** agent or transaction coordinator,
**I want to** search MLS listings by specific criteria (city, zip, price range, status, property type),
**so that** I can find properties that match specific deal parameters.

**Acceptance criteria:**
- All filter parameters are optional; at least one must be provided
- Results are paginated (default 20 per page, max 50)
- Results include the same fields as quick search plus listing agent info
- Supports filtering by: city, zip code, min/max price, status, property type, min beds/baths

### US-3: Property Detail with Photos
**As an** agent,
**I want to** view full property details including photos for a specific MLS listing,
**so that** I can verify property information before creating or updating a transaction.

**Acceptance criteria:**
- Lookup by ListingKeyNumeric returns full property details
- Photo URLs are retrieved from the Media resource (not downloaded/stored)
- Response includes listing agent name and office

### US-4: Consolidated MLS Backend
**As a** developer,
**I want** a single MLS domain with one service client,
**so that** MLS logic is not scattered across two domains with different data shapes.

**Acceptance criteria:**
- All MLS endpoints live under `domains/mls/`
- Old `domains/integrations/mls_service.py` MLS functions are removed
- Old `domains/integrations/router.py` MLS routes are removed (escrow routes remain)
- Duplicate `mls_router` registration in `main.py` is fixed
- Bearer token is read from environment variable, not hardcoded

## Affected Users

| Role | Impact |
|------|--------|
| Agent | Primary user -- searches MLS during transaction creation |
| Transaction Coordinator | Uses structured search to find/verify properties |
| Broker | Benefits from accurate MLS data in transactions |
| Admin | Manages MLS API token configuration |

## Risks

| Risk | Mitigation |
|------|------------|
| MLSListings API downtime | Return clear error message; fallback gracefully (empty results, not crash) |
| Token expiry (6-month) | Log warning when API returns 401; admin notification needed (future) |
| Rate limiting by MLSListings | Implement client-side rate limiting; respect server batch size of 50 |
| OData query complexity | Build and test query builder thoroughly; limit field count to 15-20 |
| API response time | Set reasonable timeout (10s); frontend already has loading states |
