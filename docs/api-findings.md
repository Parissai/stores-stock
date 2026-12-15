# API findings

I probed the Surelock API directly with `curl` (14–15 December 2026) and compared the responses with the
documentation. Probe rows created along the way were soft deleted, so they remain as inactive records, as
the API has no hard delete.

"Docs" means the wiki, "observed" means a real response.

## Authentication and transport

| Probe                     | Observed                                                                              | App handling                                                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| No `Authorization` header | 401 `{"error":"Login key required"}`                                                  | Inline "credentials rejected" message on the list page, and a generic error screen on product pages                                            |
| Response headers          | `access-control-allow-origin: *`                                                      | A browser could call the API directly, but that would expose the key, so every call is made server-side (Server Components and Server Actions) |
| Error body shape          | `{"error":"<message>"}`, except invalid JSON, which returns plain text `Invalid JSON` | `extractMessage` handles both JSON and plain-text bodies                                                                                       |

## Reading products

| Probe                                | Observed                                                                                    | App handling                                                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `GET /api/products` on a new account | 200 `[]`                                                                                    | Empty state with a prompt to add a product                                                                       |
| `is_active` default                  | Only active products. `false` returns inactive only, `both` returns all                     | Status filter (Active / Inactive / All) in the URL, default Active                                               |
| No single-product endpoint           | Docs only describe the filtered list                                                        | `getProduct` queries `?id=N&is_active=both`, so inactive products are still viewable                             |
| Search `name=`                       | Case-insensitive partial match, as documented                                               | Server-side search, debounced in the UI                                                                          |
| Search with `%` or `_`               | Treated as wildcards: `%` and `_` matched every product, including names containing neither | Results are re-filtered locally for a literal, case-insensitive substring match                                  |
| Bad `is_active` value                | 400 `is_active must be 'true', 'false', or 'both'`                                          | Status is whitelisted before it is sent                                                                          |
| Bad `price` filter (`abc`)           | 400 `price: Invalid filter value: abc`                                                      | The app doesn't use the price filter. `price=N` means "greater than or equal", so it's no use for exact matching |
| Bad `id` filter (`abc`)              | 400 `id must be a positive integer`                                                         | `getProduct` rejects non-positive and non-integer ids before calling the API                                     |
| Pagination                           | Not documented and not observed. My account only held a handful of rows                     | Not handled (see README assumptions)                                                                             |

## Creating products

| Probe                                          | Observed                                                                            | App handling                                                                                                                       |
| ---------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| POST with only `name`                          | **201**, stored with `price: null`, `quantity: 0`                                   | The brief says name and price are required, but the API doesn't enforce it. The form and the Server Action both do                 |
| POST with only `price`                         | **201**, stored with `name: null`                                                   | Same as above. The list tolerates existing incomplete rows ("Unnamed product", "Price not set", a "Missing …" badge)               |
| POST `{}`                                      | 400 `At least one updatable product field is required` (the wording suggests PATCH) | Validated client-side first, so this message is never shown to users                                                               |
| POST blank name                                | 400 `name must be a non-empty string`                                               | Same                                                                                                                               |
| POST negative price with a fractional quantity | 400, reports only `price`                                                           | The form reports every problem at once                                                                                             |
| POST fractional or negative quantity           | 400 `quantity must be a non-negative integer`                                       | Same                                                                                                                               |
| POST price as a string (`"1.50"`)              | 400 `price must be a finite non-negative number`                                    | The form converts the text to a number only after checking its format                                                              |
| POST `image_urls` as a string                  | 400 `image_urls must be an array of strings`                                        | Image links are split by line into an array                                                                                        |
| POST invalid JSON                              | 400 plain text `Invalid JSON`                                                       | The app always sends valid JSON                                                                                                    |
| POST batch with one invalid item               | 400, and **nothing was created** (ids continued without a gap)                      | The app creates one product at a time                                                                                              |
| Default `quantity`                             | `0` when omitted                                                                    | The form defaults to 0                                                                                                             |
| Image URLs                                     | Only checked to be strings. `javascript:` and malformed URLs would be stored        | Only http(s) links are valid in the form, and only http(s) links are rendered as clickable. Anything else is shown as flagged text |

## Updating products

| Probe                                        | Observed                                                                                                                                                                 | App handling                                                                                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| PATCH with a valid `quantity`                | 200, `updated_at` changes                                                                                                                                                | "Recently updated" sort uses `updated_at`                                                                                          |
| PATCH with only unknown fields, or no fields | 400 `At least one updatable product field is required`                                                                                                                   | `updateProduct` refuses an empty patch before calling the API                                                                      |
| PATCH fractional quantity                    | 400 `quantity must be a non-negative integer`                                                                                                                            | Validated client-side first                                                                                                        |
| PATCH unknown id                             | **200 `[]`**, not a 404                                                                                                                                                  | An empty result is treated as "not found" (404 `ApiError`)                                                                         |
| PATCH `image_urls`                           | 200, and the list is **replaced**, not appended. Sending one URL to a product that already had links left only that URL. Sending an empty array (`[]`) clears all images | The edit form sends the complete list of links, so links can be removed, and clearing the image box and saving removes every image |
| PATCH `is_active: true`                      | 200, restores a soft-deleted product                                                                                                                                     | Restore button on the detail page of inactive products                                                                             |
| Concurrent edits                             | No versioning or ETag                                                                                                                                                    | Last write wins (see README)                                                                                                       |

## Soft delete

| Probe                                                     | Observed                                                                                                           | App handling                                                                                                                  |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| DELETE `[id]`                                             | 200, returns the product with `is_active: false`                                                                   | Detail page shows the Inactive badge and a Restore button                                                                     |
| DELETE with a bare id (`28`)                              | Also works                                                                                                         | The app always sends an array                                                                                                 |
| DELETE the same id twice                                  | 200 both times, and `updated_at` **changes each time**                                                             | Delete is only offered for active products                                                                                    |
| DELETE unknown id                                         | **200 `[]`**, not a 404                                                                                            | Treated as "not found"                                                                                                        |
| DELETE batch of real and unknown ids (`[30, 31, 999999]`) | 200, returns only the two real products. The unknown id is skipped silently and both got an identical `updated_at` | One request per batch. The action counts the products returned as inactive and reports "Deleted N of M" if some weren't found |
| DELETE `[]`                                               | 400 `At least one product ID is required`                                                                          | `parseIds` rejects an empty selection before any request                                                                      |
| DELETE `["x"]`                                            | 400 `All IDs must be positive integers`                                                                            | `parseIds` rejects non-integer ids. The batch is also capped at 100 server-side                                               |
| Inactive products                                         | Excluded from the default list, still readable by id                                                               | "Inactive" and "All" status filters, plus restore                                                                             |

## Not tested

- Behaviour with a large number of products (pagination or result limits)
- Rate limiting
- Very long names or very large prices and quantities (the form caps names at 200 characters and numbers at 9 digits as a precaution)
- Backslashes and other special characters in search terms beyond `%` and `_`
