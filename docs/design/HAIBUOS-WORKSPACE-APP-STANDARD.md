# HaibuOS — Workspace OS app standard v1

## Scope and adoption
Use the existing shared primitives before creating a page-local replacement. This PR introduces the common contract for OSAppWindow, Dialog, centered and legacy EntityDrawer, Agenda editor, decision dialogs, notifications and shared master-detail controls. It does not certify every route or rewrite existing business logic.

## App families
| App | Layout | Local work surface |
|---|---|---|
| Tareas | Inbox / worklist | Centered EntityDrawer |
| Aprobaciones | Inbox / worklist | Decision detail, confirmation |
| Mensajes | Conversation | Conversation detail / utility |
| Agenda | Planner | Form editor and date/time popovers |
| Directorio | Master/detail | Contact detail |
| Ventas, CRM | Master/detail | Record detail and form |
| Compras, Inventario | Master/detail | Request/product detail and form |
| POS | Transaction workspace | Checkout and confirmation |
| Proyectos, Producción, Taller | Worklist/planner | Record detail and form |
| Finanzas, Facturación | Master/detail / table | Transaction forms and decisions |
| RRHH | Master/detail | Employee detail and forms |
| Reportes, Marketing | Dashboard / list | Filters and record detail |
| Administración, Configuración | Settings / master-detail | Forms and confirmations |
| Notificaciones | Utility | Notification center |

## Shared components and visual roles
- OSAppWindow owns application title, icon and Back / Open windows / Close (approved target; migration pending). Do not duplicate OS chrome.
- OSWorkspaceControls: shared search, filter rail and split. Use local search/filter/sort only where supported; do not introduce inactive controls.
- UXFoundation: PageHeader, FilterBar, EntityDrawer, FormSection, StickyFormActions, EmptyState, PageSkeleton, InlineErrorState.
- Dialog: general forms; Agenda uses specialized editor and pickers with the same contract.
- StatusNotifications: system feedback and confirm/prompt. Never use native browser confirm for new flows.
- Use data-ws-window-kind (application, form, detail, utility, decision), data-ws-region (header, body, footer), data-ws-close where relevant.
- Use --ws-* semantic roles defined in workspace-hybrid-global.css; do not make module accents the primary business-action color. Preserve existing accessible status semantics.
- Header and footer stay fixed within the surface; only the body scrolls. Close/cancel must be reachable, including on narrow windows. Preserve draft/dirty-state policies and pending operation locks.
- Responsive by available app width; single-column phone, 44px touch actions, keyboard/scroll/focus, safe-area insets, dark and forced colors.
- Foldables: only split when measured viewport segments or explicit confirmed crease configuration allow it; keep controls clear of the crease; otherwise use a single pane. Do not infer hinge from aspect ratio.
- Demo local retains interactive interface with clearly simulated data; never call real business endpoints from an offline-only session.

## Official application icon style — Symbian Anna inspired (mandatory)
The approved HaibuOS application icon identity is inspired by Nokia Symbian Anna, using original artwork rather than copying third-party assets.
- Rounded-square silhouette between square and circular: shared 64 × 64 SVG viewBox, 62 × 62 background at (1,1), corner radius 20.
- Colorful, recognizable backgrounds with a smooth matte vertical gradient. No corner shine, specular highlights, glossy overlays, decorative rim strokes or heavy three-dimensional effects.
- Simple white monochrome pictograms, centered with consistent optical weight and generous internal spacing; recognizable at dock and window-title sizes.
- Preserve each approved application color and symbol. POS: blue cash register. Operations: orange gear with circular arrows.
- Reuse `apps/web/src/layout/os/OSSystemAppIcon.jsx` for application identities in Desktop OS, Pocket OS, Hub OS, dock, launcher and window chrome; register artwork and color pairs for new applications instead of duplicating the icon component.
- This rule concerns application identity icons, not every functional control: keep existing accessible action/navigation icons and semantic status indicators where appropriate.
- Validate small and large sizes, light/dark surfaces and consistent silhouettes; preserve the existing icon-catalog regression tests.
- Do not introduce another app icon style without explicit design approval.

## Official internal app navigation — App Navigation Rail (mandatory)
The left icon rail approved in Mensajes is the reference for the internal navigation of all primary HaibuOS applications. It is distinct from the global dock and application launcher.
- Every primary app with multiple destinations or views must expose its authorized internal navigation through a compact vertical rail on the leading edge of the desktop window. Single-view apps must not invent destinations or display an empty rail; document the exception.
- Desktop baseline: 52 CSS px rail width (allow 56 px for touch), 20–24 px monochrome functional glyphs, 44 × 44 px targets, consistent 8 px spacing, subtle neutral surface and separator. Keep the active item visually distinct using shared semantic selection tokens, not color alone.
- Keep the rail stable when changing sections. Use optional accessible labels/tooltips and keyboard navigation; use aria-current for routes and aria-pressed for view filters, not both indiscriminately. Preserve visible focus, route authorization and tenant scoping.
- An optional second panel holds contextual lists, filters or section choices; the main panel holds the working content. Avoid duplicating the same navigation in breadcrumbs, pills and rail when unnecessary. Existing actions remain discoverable during migration.
- On narrow windows, phones and passport-like displays, collapse the rail into an accessible local navigation drawer or compact switcher (not a second system dock). The app's destinations remain reachable, including while viewing detail. Adapt to available window width, not only device width.
- On unfolded devices use only verified viewport segments or configured crease geometry; keep rail, targets and key content entirely within usable segments. If safe segmentation is not possible, use a single-pane layout.
- Subwindows such as forms, confirmations and simple detail dialogs inherit the parent app context and do not duplicate the rail. Full work subwindows reuse it only when they have independent section navigation.
- Reuse one shared AppNavigationRail primitive in future implementation; Mensajes is the visual reference, not a reason to copy its local CSS into each module. Keep Symbian-inspired colorful icons for application identity, monochrome glyphs for internal navigation.
- Migration: Mensajes (reference), Tareas/Aprobaciones/Agenda/Directorio, Ventas/Compras/Inventario/CRM/POS, then the remaining application families. Use only existing reachable routes and functional views. Validate desktop, snap, narrow window, mobile, foldable, dark mode and keyboard behavior before certifying each module.


## Single source of internal navigation (mandatory)
- AppNavigationRail is the sole visible control for primary app sections. Do not render a second sidebar, tab strip or button group with the same destinations simultaneously.
- Keep contextual panels for distinct content: conversations, records, mini-calendar, read-only summaries, search and genuinely different filters.
- Place view counts in the shared rail. Use a compact rail on narrow windows; a fold-specific fallback replaces, never duplicates, the rail when needed.
- Remove breadcrumb bars and duplicate section selectors from application windows. The OS title bar identifies the app, AppNavigationRail owns internal navigation, and the dock/launcher own switching between apps. Forms and detail dialogs inherit their parent's navigation.
- Verify view switching, counts, active states and responsive reachability before certification.

## App navigation rollout coverage
Implementation coverage is not browser certification.
- OSAppSurface route rail: Sales, Procurement, Inventory, CRM, Finance, HR, Reports.
- Local rail: Agenda, Messenger, Tasks, Approvals, POS, Projects, Production, Marketing, Fiscal, Settings, Flow, MasterData, IntegrationHub, DataHub, AdministrativeCenter, DemoCompanyWorkspace.
- Notification center: utility exception. Keep compact All / Unread filters and explicit close; no redundant desktop rail.
- Directory: placeholder awaiting a tenant-authorized service. No fictional navigation until real destinations exist.
- Demo company portfolio: single list with creation action and search/filter; no redundant rail. Its company workspace has a rail for summary, customization and return to portfolio.
- Generic application fallback and single-view pages: no invented routes. Preserve existing guards and module licenses.
- Review all secondary pages separately, including nested forms, responsive navigation, dark theme and actual fold geometry. Do not claim all apps are certified until browser and connected-data checks pass.

## Migration sequence
P0: shared primitives and dialog contract (this PR), then visual checks for Tasks, Agenda, Approvals and Messenger.
P1: Sales, Procurement and Inventory: consolidate master/detail, action bars, forms and states; verify all routes.
P2: CRM, Projects, Production, Workshop, POS, Finance, Fiscal, HR, Marketing, Reports, Administration, Settings and Directory: inventory every route, adopt shared primitives, retain authorization and business flows.
P3: remove obsolete CSS only after comparing before/after screenshots and functional coverage.

## Definition of done per route/subwindow
- Desktop floating, snapped and maximized; mobile 320/360/390/430; tablet and segmented/fold-safe states.
- Light, dark, keyboard navigation, visible focus, zoom/text scaling, reduced motion, contrast.
- No horizontal overflow except intentionally scrollable tables; body scrolls without moving actions; no hinge overlap.
- Loading, empty, error, retry, permission denial and relevant mutations tested in demo and connected environments.
- No cross-company state leaks; no fake success or controls.
- Browser screenshots, CI and per-route PASS evidence required. Shared contract alone is not certification.

## Workspace zone spacing (mandatory)
- Desktop: 16px gutter between app navigation and content, 20px between contextual and working panels; independent surfaces with 12px radius and contextual padding of 18px where appropriate. Messenger may use a balanced 18px gutter on both sides.
- Narrow windows: compact 8px navigation gap and 12px contextual gap; preserve single-column transitions and all actions. Never replace the measured physical hinge gap with decorative spacing.
- Use the shared --ws-rail-gap, --ws-context-gap, --ws-compact-gap, --ws-zone-radius and --ws-zone-padding tokens. Avoid nested borders that visually fuse the zones.

## Window chrome — no breadcrumb bars (mandatory)
Application windows have a single system title bar followed directly by the approved navigation rail and content zones. Do not add area/app/section breadcrumbs, duplicate section selectors or a second app-switching header. Retain business-specific contextual actions, existing route guards and accessible section names. This rule does not remove global OS navigation or record-specific back actions.

## Pocket OS dock artwork
The five global mobile shortcuts (Inicio, Buscar, Apps, Asistente, Perfil) use the same matte Symbian Anna inspired SVG renderer as application identities, with their own utility artwork rather than new licensed app identities. Preserve the five existing actions, Apps centered, visible labels, touch targets of at least 44px and bottom safe-area clearance. Default artwork is 28px, with Apps at 30px; compact heights use 22–24px. Keep internal app navigation glyphs monochrome.

## Window geometry v2 — all application families
- Use the existing OSAppWindow and OSAppSurface in both staged desktop windows and Pocket OS. The title bar remains neutral dark, with the original matte icon at 28px, minimum height 48px, and desktop controls 46px wide with at least 44px touch height. Preserve the desktop window manager and migrate visible controls to the universal window navigation contract below.
- Floating and snapped windows use 18px radius; maximized desktop windows and full-width Pocket OS windows retain their edge-to-edge presentation.
- Window canvas and frame use --ws-window-canvas and --ws-window-frame; text uses --ws-ink. Avoid hardcoded light backgrounds in shared window chrome. Keep approved panel gutters and the single navigation rail without breadcrumbs.
- Shared form, centered detail, legacy drawer and calendar editor use the same --ws-subwindow-header-y, --ws-subwindow-body-y and --ws-subwindow-footer-y roles; keep existing modal sizes, focus handling, safe areas, actions and scroll owners. Compact/short windows can reduce vertical padding.
- Confirmation panels share semantic surfaces and control radii without removing severity cues or changing their meaning.
- Route audit measures header count, height, artwork dimensions, title contrast and control containment. Browser and device results are required before claiming complete coverage; module-specific panels, local dialogs and physical hinge behavior still require separate review.


## P0 runtime stability and recovery (mandatory)
- Validate direct and lazy route loading, hashed asset availability and MIME, shell revalidation, SPA fallback and service worker cache versioning on every release. Never cache HTML as JavaScript or CSS, or cache tenant/API data in the public shell.
- Test stale tabs across releases, missing chunks, offline/reconnect and rendering failures in desktop and mobile. Preserve session, preferences and unsaved work; automatic reload requires verified safe state and a bounded per-version guard. Manual recovery must be explicit and scoped to HaibuOS public caches.
- Keep other apps usable when possible; show accessible HaibuOS error messages with non-sensitive diagnostic codes. Do not expose raw exception details in production UI.
- Incident /produccion: dynamic import failure reported 2026-11-30. Root cause and production recovery remain unverified until browser/network and deployment evidence passes. Prioritize P0 over cosmetic changes; no production deploy or cache purge without approval.


## Visual integrity — zero unintended overlap (mandatory)
- Record cards, rows, tables and dialogs must reserve independent layout space for labels, values, status badges and actions. Use intrinsic heights, wrapping and min-width:0; never position business data over other content.
- Adapt to the actual local panel width, including split and snapped desktop windows, rather than viewport alone. Stack price and metadata when space is insufficient; preserve readable content and accessible controls.
- Test long names, SKU, currency, badges, 200% zoom and 320/360/390/430px mobile widths plus narrow desktop panels. Verify bounding-box containment and nonintersection of independent content regions, and capture visual evidence before PASS.
- Regression reference: /inventario/productos, ProductCatalogOSWorkspace, 2026-11-30. Do not certify the fix until browser QA passes.

## Universal window navigation — approved target (mandatory)
- Desktop OS, Pocket OS and Hub OS use the same ordered title-bar actions: Back (left arrow), Open windows (vertical bars), Close (X). Replace visible minimize/maximize controls; do not duplicate chrome.
- Back (left arrow) returns directly to the HaibuOS home screen using SHOW_DESKTOP, without minimizing, closing or changing the current application's route. Keep all registered windows available for switching. Preserve mounted state where supported; Pocket OS must preserve unsaved work before enabling this action. Back is available even on an application's first view. Record-specific navigation remains inside the app.
- Open windows displays the actual window-manager state, with app identity, title, active state and accessible switching and individual close. Preserve mounted state where safe; never fabricate previews or expose another tenant's content. Close all must honor dirty-state and pending-operation guards.
- Close targets the current window or subwindow only. Preserve unsaved work confirmations, focus restoration and pending-operation locks. Subwindows inherit the contract without duplicating parent chrome.
- Desktop retains maximize/restore by title-bar double click, dragging, snapping and resizing where supported, plus dock switching. Preserve keyboard alternatives. Pocket OS uses available width and safe areas; verified fold segments only. Controls remain reachable at 320/360/390/430px and narrow desktop widths, with 44px targets.
- Regression coverage: home return without minimizing or closing, restoration of the same route and state, switching between multiple windows, closing individual/all windows with dirty forms, keyboard/focus, desktop geometry, mobile overflow, tenant switch and nested dialogs. Do not certify implementation until CI and browser evidence pass.
- Migration status: approved design contract only; implementation and regression tests pending. Existing P0 runtime/security work remains tracked.

## Pocket OS contextual bottom navigation
Mobile app sections use an integrated edge-to-edge bottom navigation bar, not the system dock. Preserve existing authorized destinations, centered glyphs and labels, red count badges, active top indicator and 44px touch targets. Desktop retains its rail. Target at most five visible options with an accessible More overflow; initial rollout uses horizontal overflow until More is implemented. Validate direct rail consumers, independent scrolling, safe areas, keyboard, fold segments and both themes before certification.

## Global window rollout — mandatory for every screen
All existing and new routes, nested forms, details, settings and utilities must adopt the shared window contract. Audit each actual route and local overlay; do not add duplicate system controls to modal subwindows. Shared Drawer and inventory ProductFormDialog are the next migration targets; their browser certification is pending. Preserve existing handlers and authorization. Record route-level evidence before declaring full coverage.

## Universal viewport window lifecycle
All viewport widths share the mounted window registry and close guards. At 761–1180 CSS pixels use the single-foreground stage, preserving tablet navigation rather than forcing the phone launcher. At 1181+ retain desktop floating/snap; at 760 and below retain Pocket. These thresholds describe available geometry, not device brands. Verify live resize across boundaries, 320–1920 widths, portrait/landscape, short windows, zoom and reported fold segments before certification.

## Contextual icon semantics
Use explicit route-to-icon mappings for route-owned rails; local view rails retain their own semantic icons. Do not use repeated generic document glyphs for unrelated financial or HR actions. Use consistent 22px monochrome glyphs and accessible labels; app launcher artwork remains unchanged. Wide contextual rails stretch with the workspace. Audit local views and all viewport sizes separately.

## Matte window chrome
Application titlebars must be opaque solid graphite (system Canvas in forced colors), with no gradients, gloss, inset shadows, blur or decorative pseudo-elements at any viewport or window state. Preserve external window elevation and accessible focus indicators. Verify computed styles and screenshots in floating, snapped and maximized windows.

## Shared interior rollout
Use the shared application surface and KPI primitives for consistent intrinsic geometry, compact metric cards, wrapping toolbars and local responsive grids. Keep desktop widgets unchanged. Mark module-specific toolbars and grids explicitly; do not globally restyle arbitrary business forms or tables. Verify each route and local overlay before certification, including 320px, split windows, zoom and fold segments. Preserve matte titlebars and semantic contextual navigation.

## Consolidated interior sweep
Shared module headers, toolbars, table frames and record dialogs follow local window width. Module-specific containment supplements shared primitives; existing transactions and routes remain unchanged. Directory remains a utility placeholder until an authorized service is available. This sweep is not visual or functional certification; test each route, local overlay, theme, narrow window and physical fold separately.

## Universal Window Design System — interior standard
Application surfaces share 20px outer gutter (12px compact), 16px content gap (12px Pocket), 16px panel padding (12px Pocket), 12px panel radius, 8px control radius and 44px shared search/action targets. Preserve 16px rail gap and 20px contextual gap, with compact exceptions. Light canvas #f3f4f6, frame #ffffff, ink #17191d, line #e5e7eb; dark canvas #17191d, frame #22252b, ink #f5f7fa, line #363b44. Use existing semantic theme tokens for focus, status and selection; no hardcoded status overrides. Shared tables use 44px header and 52px nominal rows with intrinsic expansion. Preserve specialized edge-to-edge Agenda and Messenger layouts. Compose actual data by app: dashboard/records, master-detail, kanban, calendar, chat, POS catalog/cart, or settings. No invented data or duplicate navigation. Global system menu remains separate from matte application titlebars. Local custom views and portal dialogs require migration and visual QA; shared token adoption is not full certification.

## Universal subwindow interior
RecordModal, ModalSection, ModalInfoGrid, ModalFormSection, Dialog and Drawer share matte semantic surfaces, 20px desktop record gutter / 12px mobile, 16px section padding / 12px mobile, 12px section radius, 8px field and close radius, and 44px footer actions. Preserve actual title, status, metadata, optional tabs, independently scrolling body and reachable footer. Labels use 12px and values 14px in record grids; wrap long data, collapse to one column on narrow panels. No decorative gradients or nested elevation; retain external overlay elevation and semantic warnings. Custom overlays and EntityDrawer compatibility bridge require separate audit; preserve focus, Escape, close guards, safe areas and actual data. Browser certification pending.

## Modal focus mode
Full-screen portal overlays for shared Dialog, Drawer, RecordModal and purchase request editor hide global system bar, app titlebar and dock while mounted. Preserve underlying geometry and application state; restore chrome automatically when the last marked overlay unmounts. Keep the subwindow's own title and close action. Audit remaining local overlays, focus containment, nested dialogs, mobile safe areas and fold geometry before certification.

## Native application content density
Use compact 16–18px toolbar titles, no repeated route eyebrows or breadcrumbs inside application windows. Remove redundant introductory copy and navigation only after verifying it adds no unique information or action. Prefer flat list/detail panes, separators, compact summaries and structured fields over nested decorative cards. Preserve actionable guidance, actual metrics, status, search, filters, permissions and business operations. Purchase requests is the first reference implementation; both shared PageHeader variants adopt compact typography. Custom app layouts require explicit migration and browser verification; do not claim universal completion from shared CSS alone.

## Native desktop home
Widget-first desktop, compact greeting and tenant/demo identity, no decorative eyebrow or repeated widget title. One wallpaper customization action, compact flat metrics, 12px widget gaps and radii, intrinsic content height. Compact/medium/expanded widths remain user-controlled; preserve DOM order and keyboard reorder. Reserve scroll clearance for the dock; do not modify global bar, dock or Pocket home. True masonry packing and browser geometry verification remain follow-up work.

### Measured desktop widget packing
Use intrinsic widget heights measured by ResizeObserver, 4px row tracks and at least 12px vertical clearance. Keep sparse placement to preserve forward reading order; mixed widths may leave unavoidable gaps. Single-column and unsupported-browser fallback use normal grid. Preserve widget order, sizing, keyboard controls and dock clearance. Browser geometry and contrast verification required.

### Native record workspace migration
Sales documents, inventory balances and product catalog adopt flat list/detail panes, compact metrics where present, 18px toolbar headings, separators and 8px action corners. Preserve selection, bulk actions, valuation, document totals and all existing handlers. Shared ModuleHeader follows the same compact title rule. This is a CSS migration, not a full copy audit or browser certification. Remaining custom applications and production validation are pending.

### Native module density — procurement, finance, CRM and HR
Compact local headers and direct KPI strips in purchase orders, goods receipts, payable/receivable accounts, treasury, fiscal, CRM, HR and employee documents styles. Keep functional guidance and KPI help; do not remove fiscal disclosures or actions. Supplier view and custom desktop/mobile components require explicit audit. CSS coverage does not establish rendered adoption, accessibility or functional certification.

### Native operational workspace migration
Projects, Production, Marketing, POS and Reports adopt compact local header and KPI hierarchy while preserving specialized boards, catalog/cart and charts. Settings uses compact category context and flat preference rows. AutomotiveWorkshopDemo retains explicit offline simulated-data disclosure and local-only operations; this is not a production workshop module. Visual, responsive, build and functional verification remain pending.


### Productivity and communication density
Compact calendar statistics without suppressing alert emphasis; preserve event geometry. Messenger live/demo uses flat conversation rows and 44px controls. Tasks retain selected filters; approvals retain decisions and status. Directory remains explicitly unavailable until its authorized data service exists. Notification center remains a system utility, not an application window. Browser and functional QA pending.


## Pocket OS — Anna 2026 visual direction (approved v1)

Pocket OS evolves the approved Symbian Anna inspiration into a 2026 mobile workspace: matte HaibuOS artwork, direct navigation, compact rows, deep navy surfaces in dark mode, clear blue selection states and a readable light counterpart. This is a mobile presentation contract, not a new business application or a replacement for Desktop OS.

- Home remains a widget dashboard; no full app grid. Keep personalization and real data.
- The phone app drawer is a searchable, categorized vertical list with official icons, text and existing directional affordances. Preserve entitlement checks, favorites, recents and native dialog behavior.
- Retain exactly five existing dock actions and Apps in position three. Explicit fullscreen, modal and keyboard behavior retain their established contracts; do not replace working actions with conceptual mockup labels.
- App headers, contextual navigation, cards, lists, dialogs and notifications should adopt the same visual language in subsequent scoped changes. Do not duplicate OS chrome or the local rail. Red/white notification counts remain unchanged.
- Preserve light/dark, high contrast, focus, touch targets, safe areas and measured fold clearance. Unreported folds use the existing fallback. Tablets and wider foldable layouts must be validated separately, not assumed from a phone mockup.
- V1 initial implementation: mobile drawer list and palette, dock color treatment (max-width 760px). Home/app interiors and full visual/functional verification remain pending.


## Shell scroll containment — mandatory across Desktop, Pocket and Hub OS
- Regression 2026-12-03: Pocket home Demo Local screenshot shows header/search covering upper widgets, dock covering lower content, critical-stock label overflow and excessive card radii. Root cause and fix remain unverified.
- Reserve actual layout space for persistent chrome and safe-area insets; the scroll owner must expose the first and last widget and focused controls without obstruction. Compact demo identity without removing actions or simulated-data disclosure. Use intrinsic widget height, min-width:0, wrapping and shared moderate radii; do not clip business labels or values.
- Verify independent content bounding boxes and hit targets against visible scroll bounds at start/end and after keyboard focus. Intentional modal overlays are exempt only while focus and dismissal remain accessible. Test 320/360/390/430 CSS px, landscape, 200% zoom, narrow/split desktop, tablet/passport and verified fold segments, both themes. Record screenshots, viewport, route, scroll state and actual versus simulated device. No PASS if content is obscured, clipped or inaccessible.
- Coverage: Pocket home pending; Desktop home and Hub shell pending; inventory catalog remains pending. This documentation does not implement or certify a fix. P0 runtime and security retain precedence.

## Native Web App Experience — contextual action bar (approved)
Preserve existing matte title bar, official icons, navigation rail, contextual pane and work area. Each app uses its real primary action and live contextual summary in OSAppActionBar, without duplicate actions, fabricated connectivity, counts or timestamps. Desktop horizontal summary/action; Pocket stacked full-width 44px action above contextual navigation. Reserve actual layout space, not fixed overlays; independently scroll content and keep header/action accessible. Respect permissions, pending operations, safe areas, themes, fold segments and modal isolation. Hide when no useful action or status exists. First reference Tasks uses actual refresh handler and counts because the current inbox has no standalone task creation API. Creation, board and agenda are conceptual until backed by real functionality. Migrate all modules with explicit browser and functional evidence; initial component does not certify fixed placement or universal adoption.
