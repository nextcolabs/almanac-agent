# Workflow tool integrations

Both talk to Almanac's MCP endpoint (`https://almanac.io/mcp`) with an Almanac key (Settings, Your agents; starts with `alm_`) sent as a bearer token, because workflow tools can't run the browser sign-in.

## n8n: built, not published

`n8n/` is the community node `n8n-nodes-almanac`: Search Docs, Read Doc, Create Doc, Write Doc, Add Comment. `cd integrations/n8n && npm install && npm test` runs 3 tests against a stubbed request (it has not been run against the live endpoint, which needs a key).

To publish: an npm account (the same one that publishes `almanac-agent`), then `npm publish --access public` from `integrations/n8n`. Anyone can then install it in n8n under Settings, Community Nodes, `n8n-nodes-almanac`. Appearing in n8n's own node panel for all cloud users needs n8n's verification review (a PR-style submission via the n8n Creator Portal, with the package published from GitHub Actions with provenance), which comes after the first publish.

## Zapier: scoped, not built

Needs a Zapier account (free) to start. Zapier builds apps with its CLI (`zapier-platform`) or visual builder, as a private integration first. A public listing needs Zapier's review.

- Auth: API key (the `alm_` key). OAuth is not an option: Zapier wants a pre-registered client id and secret, and Almanac's sign-in registers clients on the fly.
- Triggers and actions would each wrap one MCP tool: New Comment or Ask (`pending_asks`), Search Docs, Create Doc, Add Comment.
- Waits on Adam: create the Zapier developer account and run `zapier init`/`zapier login` once. After that the build can be done here.

## Pipedream: built, not published

`pipedream/` is the app `almanac` in Pipedream's registry layout: `almanac.app.mjs` (the key as `$auth.api_key`, one `callTool` method) and three actions, Search Docs, Create Doc, and Update Doc (reads the doc for its base, then writes, so only the change merges). It uses `axios` from `@pipedream/platform`, as Pipedream's registry asks. `cd integrations/pipedream && npm install && npm test` runs 7 tests against a stubbed request (not yet run against the live endpoint, which needs a key).

To publish: Pipedream has to add Almanac as an app first (API key auth, field `api_key`, sent as `Authorization: Bearer`). Its integrations team does that on request at https://pipedream.com/support. Once the app exists, these files go into Pipedream's components repo under `components/almanac/`.

## Make: built, not published

`make/` is a Make custom app, one JSON file per section the way Make exports an app: `base.json` (the key as `Authorization: Bearer`, Almanac's errors as Make errors, the key hidden in logs), the connection `connections/almanac/` (an API Key password field, checked with `list_workspaces`), and three action modules under `modules/`, Search Docs, Create Doc, and Update Doc (reads the doc for its base, then writes, so only the change merges). Each module folder holds its `api`, `expect` (inputs), `parameters`, `interface` (outputs), `samples`, and `metadata`. The requests are the same JSON-RPC calls the Pipedream app makes. `cd integrations/make && npm test` runs 9 tests with no install: every file parses, the sections fit together, and each module, run against stubbed replies with a small stand-in for Make's expression language, sends the same bodies as the Pipedream app. The files also pass the schemas Make's own editor checks against (`references/editor-schemas` in Make's `make-apps-skill`). Not yet run inside Make or against the live endpoint.

To publish: a Make account. Create a new app in Make (Custom apps, Create a new app, name `almanac`, label Almanac), then paste each file into the matching tab: Base, the connection's Communication and Parameters, and for each module its Communication, Static parameters, Mappable parameters, Interface, and Samples. Make's TypeScript SDK can upload the same files with a Make API token instead of pasting. Run each module once in a test scenario with an `alm_` key. A public listing needs Make's app review, requested from the app's page in Make.

Not started: Activepieces.
