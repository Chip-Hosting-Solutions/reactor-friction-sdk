# Friction Detection Suite (Web SDK)

> An Adobe Tags (Launch) extension by **[Chip Hosting Solutions](https://chip-hosting.com)**

Detect user-experience friction signals — rage clicks, dead clicks, form abandonment, slow interactions, JavaScript errors, network failures, and more — and forward them through the **Adobe Experience Platform Web SDK** (alloy).

Drop-in compatible with existing Adobe Analytics report suites via XDM mapping, or write to a custom XDM field group for native AEP usage.

## Why this extension

Adobe Analytics' "Low Traffic" bucket silently swallows high-cardinality eVar values, which is exactly what naive friction tracking produces. This extension is built around that constraint:

- **Stable element selectors** — prefers `data-track-id` / `aria-label` / `[name]` / stable `id` over framework-generated classes (`_ngcontent-c134`, `mat-input-1234`, Ionic `hydrated`) and state classes (`is-active`, `has-error`, `ng-touched`)
- **URL normalization** — network errors and page paths normalize numeric IDs to `:id`, UUIDs to `:uuid`, hex hashes to `:hash`
- **Per-(type, element) session dedupe** — the same friction type on the same element is suppressed for a configurable window (default 5 minutes)
- **Bucketed durations** — slow-interaction events bucket by duration ranges, not exact ms
- **Hard rate limit** — global cap on events per minute prevents beacon floods

The result: your eVars stay populated with a small set of meaningful values that actually show up in reports.

## Events

| Event | Detects | Sub-types |
|-------|---------|-----------|
| **Click Friction** | Frustrating click patterns | Rage Click, Dead Click |
| **Form Friction** | Form usability issues | Form Abandonment, Input Retry, Validation Error |
| **Error Friction** | Technical errors impacting UX | JavaScript Error, Network Error, Error Displayed |
| **Navigation Friction** | Navigation and performance issues | Back Button Frustration, Scroll Without Action, Slow Interaction |

Each event can detect a specific sub-type or "Any" to capture all friction signals in that category.

### Friction Types Explained

**Click Friction**
- **Rage Click** — User clicks the same element 3+ times rapidly (configurable threshold)
- **Dead Click** — User clicks a non-interactive element that appears clickable

**Form Friction**
- **Form Abandonment** — User starts a form but navigates away without submitting
- **Input Retry** — User clears a populated form field and re-enters content
- **Validation Error** — Form validation failures (HTML5 native and framework-based class observers)

**Error Friction**
- **JavaScript Error** — Uncaught exceptions and unhandled promise rejections
- **Network Error** — Failed (4xx/5xx) or slow `fetch` requests
- **Error Displayed** — Error UI elements appear in the DOM

**Navigation Friction**
- **Back Button Frustration** — User navigates back rapidly within a configured window
- **Scroll Without Action** — User scrolls past the depth threshold without engaging any CTA
- **Slow Interaction** — Long tasks (configurable threshold) or poor INP scores

## Actions

| Action | Description |
|--------|-------------|
| **Initialize Friction Tracking** | Initialize the detection core with extension settings |
| **Send to Adobe Web SDK** | Forward the friction event through alloy via `sendEvent` |

### Send to Adobe Web SDK — payload modes

**Adobe Analytics via XDM (default)** — maps the friction event into the standard XDM analytics field paths so the Edge Network forwards it to whatever Adobe Analytics report suites are configured on your datastream:

```js
// Slot numbers come from the extension configuration.
// event1, eVar1 to eVar5 and prop1 below are examples only.
xdm._experience.analytics.events.event1.value = 1;
xdm._experience.analytics.customDimensions.eVars = {
  eVar1: <type>, eVar2: <element>, eVar3: <detail>,
  eVar4: <section>, eVar5: <severity>
};
xdm._experience.analytics.customDimensions.props = {
  prop1: "<type>|<element>"   // capped at 100 chars
};
```

This is a drop-in replacement for AppMeasurement / Analytics-classic friction tracking — your existing eVar / event / prop reports keep working without any changes.

**Custom XDM field group** — writes a friction sub-object at a configurable XDM path (default `_friction`):

```js
xdm._friction = {
  type, element, detail, severity, section, platform, timestamp
};
```

Use this if you have a custom AEP schema with a friction field group.

## Data Elements

| Data Element | Returns |
|--------------|---------|
| **Friction Type** | rage-click, dead-click, etc. |
| **Friction Element** | Stable, normalized selector for the element involved |
| **Friction Detail** | Contextual detail message |
| **Friction Severity** | low / medium / high / critical |
| **Friction Page Section** | header, main, footer, etc. |
| **Friction Event Number** | Configured Analytics event number |

## Installation

### From the Adobe Tags marketplace
Search for "Friction Detection Suite (Web SDK)" in the Adobe Tags extension catalog and install it on your property.

### Local development
```bash
npm install
npm run sandbox    # Local Reactor sandbox
npm run package    # Create .zip for upload
npm run validate   # Verify extension manifest
```

## Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| Debug | `false` | Enable console logging |
| Rage Click Threshold | `3` | Clicks within window to trigger rage click |
| Rage Click Window | `2000` ms | Time window for rage detection |
| Scroll Depth Threshold | `75` % | "Deep scroll" cutoff |
| Back Button Window | `10000` ms | Window for back-button frustration |
| Slow Network Threshold | `5000` ms | Slow-request cutoff |
| Long Task Threshold | `500` ms | Long task cutoff |
| INP Threshold | `300` ms | Slow-interaction INP cutoff |
| Max Events Per Minute | `30` | Hard rate limit |
| Session Dedupe Window | `300000` ms | Per-(type, element) suppression window (set to `0` to disable) |
| Error UI Selectors | `.error-message, .alert-danger, ...` | CSS selectors for visible error UI |
| CTA Selectors | `.btn-primary, .btn-secondary, ion-button, ...` | CSS selectors monitored for rage/dead clicks on important buttons |
| Dead-click Ignore Selectors | `ion-input, ion-select, ...` | CSS selectors excluded from dead-click detection (helpful for Ionic/Capacitor) |
| Alloy Instance Name | `alloy` | Global function for the configured Adobe Experience Platform Web SDK instance |
| Payload Mode | `analytics` | `analytics` (AA-via-XDM) or `xdm` (custom field group) |
| XDM Path | `_friction` | Path under `xdm` for custom XDM mode |
| Analytics Event Number | `1` | Maps to `_experience.analytics.events.event{N}` |
| Analytics eVar Start | `1` | Starting eVar; 5 consecutive eVars are populated |
| Analytics Prop Number | `1` | Prop number for friction pathing |

## Compatibility

- **Required:** Adobe Experience Platform Web SDK extension installed and configured in the same Tags property
- **Frameworks:** Designed to be safe for Angular, React, Vue, Ionic / Capacitor, and other SPA frameworks
  - Passive `PerformanceObserver` (no `fetch`/XHR prototype mutation outside the network-error handler)
  - Stable selector resolution avoids framework-generated class noise
  - All operations wrapped in error boundaries
  - Built-in rate limiting prevents beacon floods

## Example Rule Setup

1. **Event:** Click Friction (sub-type: Any)
2. **Action:** Send to Adobe Web SDK (payload mode: Adobe Analytics via XDM)
3. Save and publish

This captures all click-based friction (rage clicks + dead clicks) and forwards them to the Web SDK, which routes through Edge to your configured Analytics report suites.

## License

[MIT](LICENSE) © Chip Hosting Solutions

## Support

Issues and feature requests: [GitHub Issues](https://github.com/Chip-Hosting-Solutions/reactor-friction-sdk/issues)

For commercial support, training, or custom Adobe Tags work, visit [chip-hosting.com](https://chip-hosting.com).
