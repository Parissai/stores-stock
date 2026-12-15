# Stores Stock

A simple stock management app for the Stores department, built on the Surelock REST API.

**Stack:** Next.js (App Router), TypeScript (strict), Tailwind CSS, Zod, Vitest, pnpm.

## Features

- View active products, with search by name, a status filter (active / inactive / all) and sorting
- Product details with an image gallery and the raw image links
- Create products (name and price required)
- Edit products, including stock quantity
- Soft delete, one product or many at once (up to 100), with a confirmation dialog, plus restore
- Clear states for loading, empty results and API errors
- Responsive layout for phone, tablet and desktop

## Getting started

Requires Node 20+ and pnpm (`corepack enable` picks the version pinned in `package.json`).

```bash
git clone https://github.com/Parissai/stores-stock
cd stores-stock
pnpm install
cp .env.example .env.local   # then add your Login Key
pnpm dev                     # http://localhost:3000
```

| Variable         | Description                                                                       |
| ---------------- | --------------------------------------------------------------------------------- |
| `STORES_API_KEY` | Your Surelock Login Key. Server-side only, so never prefix it with `NEXT_PUBLIC_` |
| `STORES_API_URL` | API base URL (`https://surelock.vercel.app`)                                      |

Other scripts:

```bash
pnpm test            # unit tests (Vitest)
pnpm lint            # ESLint
pnpm typecheck       # next typegen && tsc --noEmit
pnpm format:check    # Prettier
pnpm build           # production build
```

CI runs formatting, lint, typecheck, tests and the build on every push.

## Architecture

```
src/
  app/                  routes (list, detail, new, edit) and server actions (actions.ts)
  components/           UI: cards, list with selection, form, gallery, delete/restore buttons
  lib/
    stores/             API layer
      client.ts           typed fetch wrapper and product functions (server-only)
      schemas.ts          Zod schemas: lenient for responses, strict for user input
      errors.ts           ApiError and user-facing error messages
      queries.ts          per-request cached product loader
    products.ts         sorting, filtering, stock levels, missing-field detection
    selection.ts        multi-select rules and id validation
    form.ts             form parsing and validation, with field-level errors
    images.ts           safe URL handling
    format.ts           price and date formatting
docs/
  api-findings.md       what I observed when probing the API
```

Key decisions:

- **The Login Key never reaches the browser.** The API sends `access-control-allow-origin: *`, so a browser could call it directly, but that would expose the key. All calls happen in Server Components and Server Actions.
- **Pure logic is kept out of components.** Validation, sorting, filtering and selection rules are plain TypeScript with unit tests.
- **Server Actions re-validate everything.** They are public endpoints, so client-side checks are a convenience, not a security boundary.
- **Responses are parsed with Zod.** An unexpected API shape becomes a clear error instead of a broken page. The response schema is lenient (it must be able to display bad data) and the input schema is strict.
- **Search, status and sort live in the URL** (`/?q=bolt&status=both&sort=name`), so views are shareable and survive a refresh.
- **Product details stream behind Suspense**, so the page shell appears immediately while the product loads.

## API findings

I tested the API directly with `curl` and compared it with the docs. The full log is in [`docs/api-findings.md`](docs/api-findings.md). The findings that shaped the design:

| Finding                                                                                                                 | How the app handles it                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| The API accepts a POST with only a `name` or only a `price` (201, other field `null`), although the brief requires both | The form and the Server Action require both. The list tolerates existing incomplete rows ("Unnamed product", "Price not set", "Missing price") |
| Search treats `%` and `_` as wildcards                                                                                  | Results are re-filtered locally for a literal, case-insensitive match                                                                          |
| PATCH or DELETE on an unknown id returns `200 []`, not a 404                                                            | An empty result is treated as "not found"                                                                                                      |
| Validation errors come one field at a time, and some messages are misleading                                            | The form validates first and reports every problem at once                                                                                     |
| DELETE is idempotent but bumps `updated_at` each time                                                                   | Delete is only offered for active products                                                                                                     |
| PATCH with nothing to update returns 400                                                                                | Empty patches are blocked client-side                                                                                                          |
| A batch POST with one invalid item creates nothing                                                                      | The app creates one product at a time                                                                                                          |
| Batch DELETE skips unknown ids silently and still deletes the real ones                                                 | One request per batch. The app reports "Deleted N of M" if some weren't found                                                                  |
| `image_urls` is only checked to be an array of strings                                                                  | Only http(s) links are valid in the form and clickable on screen. Anything else is shown as flagged text, never as a link                      |
| PATCH `image_urls` replaces the whole list rather than appending, and an empty array clears all images                  | The edit form sends the complete list, so links can be added, edited and removed, and an empty image box clears them all                       |     |
| No single-product endpoint                                                                                              | The detail page filters the list by id, including inactive products                                                                            |

## Assumptions and trade-offs

- **Currency is GBP.** The API doesn't specify one. It's a single constant in `src/lib/format.ts`.
- **Prices take up to two decimal places** and quantities are whole numbers of 0 or more. A stored price with more decimals has to be rounded before the product can be edited.
- **Low stock means 5 or fewer.** The threshold is a constant in `src/lib/products.ts`.
- **No pagination.** The docs describe none, and my account only held a handful of rows. If the API paginated silently, a large catalogue would be truncated.
- **There is no hard delete**, so test products remain in the account as inactive records.
- **Concurrent edits are last-write-wins.** The API has no versioning or ETags, so conflicts can't be detected.
- **A missing product returns HTTP 200 with the "Product not found" page.** The detail page streams behind a Suspense boundary, so the status code is sent before the lookup completes. Users see the correct page.
- **Multi-select applies only to what's on screen.** If a search or filter hides a selected product, it's dropped from the selection rather than deleted unseen.
- **Images use plain `<img>` tags**, not `next/image`, because the API allows images from any host. A broken image falls back to a placeholder.
- **Tests cover logic and the API client** (validation, parsing, sorting, selection, error mapping with mocked `fetch`). There are no browser end-to-end tests, and the live API is never called in CI.

## With more time

- Bulk restore and bulk edit, using the API's batch support for PATCH
- Playwright end-to-end tests against a mocked API
- Server-side pagination, if the API adds it
- Optimistic updates for quantity changes
- A stock-level filter (out of stock, low stock)
