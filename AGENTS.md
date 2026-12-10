# 精品之城 maintenance

- Preserve the public Site identity in `.openai/hosting.json` and its existing audience.
- Publish each completed, validated update to the public URL, `https://shopping.ldomyon69.chatgpt.site`. The user requested the `shopping` URL label on 2026-10-12 and wants every update available on mobile and desktop without a separate publishing confirmation. Keep the same Site project ID; do not stop after local edits or a source push.
- Keep the page title `精品之城` and the product-link brand `Domyon · 好物引力`.
- Edit `catalog/index.template.html` and the stable application assets in `dist/`; run `npm run build` to generate the entry and fingerprinted assets, then `npm test` before packaging.
- Follow the Sites skill for source synchronization, packaging, publication and deployment verification. Report the actual publication result and any browser verification limit.
- Retain source dates and evidence. Do not invent product quality ratings, prices, purchase links, or physical testing claims.

- The supplied V6 HTML establishes an independent entrance: first load shows a centred search gate, not the storefront. The entrance settings allow 500–3000 ms in 100 ms increments, default 1500 ms, saved in the browser. Timer, canvas and progress use a single duration snapshot per passage. Cards open local product details; evidence websites open directly from details.
- Keep the draggable companion outside the shopping scene and visible only on the outer entrance. Do not put the passage button or companion back into the storefront.
- Keep all products consistently free of image previews and generic image placeholders. The latest request restores original products with historical numeric CNY reference prices: label them historical, preserve the original date, and never claim current verification or a matching SKU. Documented products still require sourced CNY prices within 30 days and matching product identity; unknown prices remain hidden. Cards show reference price/date and open local details; official links are optional evidence inside details, never the primary card action. Keep archived records without displaying or deleting them.
- Keep implementation descriptions out of visible UI: no transition-duration marketing captions, effect explanations or pet-drag instruction captions. The user-requested functional duration label and slider values are allowed. Preserve useful action labels, accessibility labels and product evidence.
- Use dark navy or light steel-blue Domyon themes with one blue accent, readable 18 px desktop / 16 px phone titles and prominent reference prices. Phones from 320 px upward show two card columns, collapsed optional filters and cumulative load-more when eligible inventory exceeds 24. Keep saved explicit theme preferences. Avoid multicolored card badges and headline background rectangles.
- Category counts and enabled taxonomy options must match the result of clicking them under the current search/scope/budget/scene. Hide empty navigation categories; home channel links start a fresh category browse.
- Editable Figma design: https://www.figma.com/design/S0oE0Xi71chU7RpN5MK78h . Preserve the PC and Mobile component families and five screens per device when updating.
- Keep the entrance passage full-screen with an unobstructed vanishing point, faint deep-space nebulae, layered stars and shared vector category icons travelling through it. The latest request removes aurora curtains from both entrance and passage. Put functional controls near the lower edge. No duration or effect-explanation captions inside the passage.
- Detail views use a price summary plus overview, full specifications, package/use information and price evidence sections. Preserve factual model, configuration, currency, source and date boundaries; do not fill gaps with invented claims.
- Keep the Big Dipper's seven-star bowl and handle, and Aries' principal-star arc, as subtle connected sky elements on the outer entrance and passage only. Use responsive placements away from the central gate. Preserve each outline as a group while drifting or zooming; avoid explanatory labels or a ram illustration.

- Generic discovery (phone dock / companion) and the shopping brand return the complete eligible catalog. Only explicitly labelled curated scopes apply the documented-only filter. Keep navigation active state aligned with the displayed scope.
- Planet goods recommendations must carry a verified source date and recommended purchase platforms from `catalog/planet-goods.json`: body/skincare prefers JD then Taobao; clothing/wearables prefers Pinduoduo then Taobao; electronics/electrical components prefers Pinduoduo then JD. Never invent prices, store links, ratings or physical testing claims; mark unverified SKU matches explicitly.

## Update requested 2026-10-14
- Keep the whole eligible catalog. The default browser view sorts <=100 CNY upper-bound prices before the 100–120 band and the rest; evidence tiers remain intact inside each band. Historical entries are browsing references, not verified quality recommendations.
- Hard natural-language budget caps and the 100-yuan quick channel use the full price range upper bound, never its midpoint. The explicitly labelled upgrade channel allows only currently sourced documented 100–300 CNY records with an evidence-backed conditional purchase reason.
- Keep `catalog/purchase-evidence.json` authoritative for specific purchase reasons. Preserve quote/source dates; only update prices for actually revisited source pages.
- Daylight is a distinct warm-paper and ice-blue layout with small peach accents, rounded actions and playful celestial ornaments. Respect locally saved custom theme colors. Dark mode retains navy star fields. The latest request supersedes the previous light steel-blue-only restriction.
- Ambient sky and a drifting nebula curtain now remain in the shopping scene; retain the entrance-only constellation charts and companion. Do not restore green aurora curtains.
- Category navigation is a focus-contained drawer on every viewport. Keep search always visible with an explicit submit button and keyboard-operable suggestions.
- My Planet settings are browser-local: nickname, budget, interests, scene, theme color, star density, motion preferences and recent views. Keep generic discovery complete; restrict only explicit personal discovery.
- Internal browser QA is unavailable in this environment because control-browser is absent. Follow Sites guidance; do not start an improvised preview/browser.

## Night and passage update 2026-10-14 (version 18)
- The latest user direction supersedes the prior blue-only night palette: use a dark galactic cyberpunk theme with readable icy cyan / lavender highlights, restrained neon edges and optional crimson nebula energy.
- `dist/cyber.css` scopes the new interface to night. Preserve the established daylight layout and saved day/night, accent, budget, interest and motion preferences.
- The passage is a decorative black-hole approach that crossfades into a curved, helical wormhole mesh, using `dist/wormhole-core.mjs`. It is not a physical simulation; do not claim scientific rendering accuracy.
- Preserve passage duration, skip/cancel controls, navigation and source/price integrity. Snapshot duration once per passage; resize or visibility changes must never reset it.
- My Planet's `cosmicTone` preference allows `galaxy` (default) and `crimson`. Old saved preferences without that key migrate to galaxy. The user's ambiguous word “流血” is represented as an optional dark-red cosmic mood, alongside the retained stars and meteors.
- Motion-disabled and Canvas-unavailable passages keep a calm CSS black-hole silhouette and working controls. Stop drawing during background visibility and resume the same passage without adding concurrent frames.

## Catalogue and galactic update 2026-10-14 (version 19)
- `catalog/additions-*.json` holds this release's 154 independently sourced model additions. Preserve all old records; the 1000 visible count contains 840 historical pending records and 160 records with recent sourced prices. Never call the full 1000 quality-verified.
- `catalog/brand-picks.json` is the scoped comparison manifest; the UI uses four brands and six purpose-specific picks, not universal quality rankings. Only same-brand, same-category documented items with current CNY prices are eligible. Expired comparisons disappear. All other brands remain searchable without invented winners.
- Canonical brand aliases in `dist/brand-keys.mjs` join historical and current brand names. Keep brand browse, chips and category counts aligned.
- Preserve segmented wormhole energy arcs, orbital dust and an unobstructed black-hole core. The shopping galaxy is softly drifting; occasional meteors are separated by roughly12–20 seconds. Keep reduced-motion and disabled-effects behavior intact.
- Figma remains blocked by the Starter MCP quota; `design/figma-state-v19.json` accurately records no changes. Do not claim the external file was updated unless an actual subsequent tool run succeeds.

## Navigation update requested 2026-10-14 (version 20)
- The screenshot's category icons and budget shortcuts belong in the left sidebar, with one set of controls. Keep category counts tied to the current scope, query, budget and scenario. The all-goods budget shortcut resets stale restrictions.
- Keep the shopping search header fixed at the viewport top, with space reserved so it cannot cover content. Preserve the separate entrance search gate.
- After three seconds without clicking or keyboard interaction, close the open sidebar. Keep a visible desktop edge control and the mobile header/menu controls for reopening. Desktop navigation does not block the search or main content; mobile navigation retains modal focus containment.
- Clear the sidebar timeout when returning to the entrance or explicitly closing navigation; maintain only one timeout. Restore focus on idle closure only when focus was inside navigation.
- Every completed update must be deployed to the existing public URL. This was explicitly reiterated by the user.
- BrowserAct was explicitly selected and CLI1.4.2 installed; both core and main skill requests fail with error230305 (command daemon startup timed out). No real browser QA was completed and no substitute browser was started. Do not claim visual browser verification.

## GitHub synchronization requested 2026-10-15
- The authenticated GitHub owner is Domyon-L; the selected public source repository is Domyon-L/My-shopping, default branch main. The user explicitly requests syncing each completed update there as well as publishing the existing public Site.
- Read the current GitHub branch head/tree before syncing; preserve the repository's independent history and existing archives. Apply an ordinary child commit with an expected-head lease; never force-push or use a Site credential on GitHub.
- Update archives/shopping_latest_source.zip and its SHA256 manifest from the same validated source files when syncing a complete release. Exclude Git metadata, dependency caches and archives/ itself from the source ZIP.
- Rebuild content-addressed assets before packaging and check their hashes. A truncated generated app asset was found on resume and repaired by the normal build; stable dist/app.mjs was intact.

## Sidebar, daily taxonomy and passage update 2026-10-15 (version 21)
- This latest user request supersedes version 20's visible desktop edge control and click-only idle rule. On desktop, keep navigation open indefinitely while the pointer is anywhere inside the sidebar, a pointer is held, or keyboard focus is within navigation. Repeated outside clicks reset the idle timer. Start the three-second idle period only when those protections are absent.
- Closed desktop navigation must disappear completely, including its category icon/handle. An invisible 14px left-edge hover target restores it without moving focus. Do not bring back a visible desktop classification toggle. Preserve explicit menus on phone/coarse-pointer devices and mobile modal focus containment.
- Desktop category/budget selections keep navigation open while the user remains in its region. Explicit close, Escape and return-to-entrance still work; maintain one timeout and clean it up on leaving the shopping scene.
- The authoritative daily-use taxonomy is `catalog/taxonomy-proposal-v21.json`: 12 primary types, 244 exact old type/group/category mappings and identity-checked product exceptions. The build derives `dist/taxonomy-core.mjs` and `catalog/categories.json`. Fail on unmapped records instead of silently hiding them.
- The 12 routes are 清洁纸品、家居日用、餐厨水具、个护美妆、服饰鞋包、学习办公、数码家电、运动户外、食品饮品、出行工具、玩具文娱、健康用品. This is editorial grouping informed by public consumption/product classifications, not an official twelve-category standard or a user survey. Preserve each item's old type as `legacy_type`, searchable for continuity.
- Keep old saved interests as `legacy_interests`, migrate them once to schema_version 21, and preserve other personal settings. Newly saved daily-use interests must not expand again on reload.
- This release reclassifies 1016 records without changing other product fields; 1000 remain visible with the existing 840 historical / 160 recently sourced distinction. Preserve `catalog/taxonomy-integrity-v21.json` as the baseline comparison, and never treat classification as price or quality verification.
- Keep the decorative black-hole core unobstructed, front/back brightness in the tilted accretion disk, an independent lens arc and the curved off-axis wormhole with bounded helical rails and travelling wall lights. Preserve duration snapshots, controls, reduced motion and resize/visibility behavior. Do not claim physical accuracy.
- Version 21 has 72 passing Node/jsdom checks. BrowserAct CLI1.4.3 core-skill acquisition again failed with error230305 (daemon startup timeout); no page or screenshot was obtained. Do not claim real browser visual QA. This release did not update the external Figma file.

## Full-width shopping and search update 2026-10-15 (version 22)
- Latest user direction removes the shopping content's centered maximum width and outer main padding in every state. The workspace uses the full available viewport width and at least the viewport height below the fixed header. Only an open desktop sidebar reserves its actual width. Keep inner control/card padding and mobile two-column readability.
- Keep the search header fixed. The filter panel now stays in document flow (position:relative, top:auto), with no rounded outer frame, so it cannot cover product cards while scrolling. Empty results span the complete product grid.
- `dist/search-core.mjs` is the common query vocabulary, Chinese word segmentation, budget parser and relevance matcher. Entry, header, facets and suggestion results share `filterCatalog`. Pants/裤子 are outer trousers (32 currently listed); specific terms such as 短裤 must not expand to every kind of trousers. Unknown meaningful words stay mandatory.
- Top header queries and suggestion selections start a new global search, clearing stale brand/type/group/category/scene/scope/budget/price-kind/personal-only restrictions. Explicit filters applied after searching still work and category counts reflect them. Do not silently retain a previous empty favorites or documented-only scope.
- Respect compositionstart/compositionend and isComposing: never replace the input during Chinese IME composition. Suggestions and results use the same eligibility, hard price upper-bound rules and relevant vocabulary. Preserve explicit price sorting; the default query order is relevance, with previous price/evidence rules breaking relevance ties. Search relevance is not a quality score.
- Product archives, prices, evidence dates and review status are unchanged in this release. No new products or physical tests were added. Preserve documented versus historical distinctions; never invent verified trousers to satisfy search.
- Version 22 adds eight search/layout checks, for 80 total. The two supplied screenshots were inspected. No supported control-browser is available in this managed environment; do not claim post-change rendered browser or real-device verification. Prior BrowserAct failure was not retried. Publish to the existing Site and sync the same source and ZIP to the authorized GitHub repository.

## Repository housekeeping 2026-10-15
- Added an MIT license (`LICENSE`, Copyright (c) 2026 Domyon-L); the repository previously had none. Keep the license file when syncing.
- Renamed the CI workflow file from `.github/workflows/webpack.yml` to `.github/workflows/checks.yml`. The workflow name "Catalog and interaction checks" and all steps are unchanged.
- Removed the outdated root deployment archives `site-deploy.tar.gz` and `site-v8.tar.gz` from the working tree; both remain recoverable from Git history. Do not re-add them and do not treat them as current releases.
- These housekeeping decisions supersede the earlier "preserve existing archives" wording for those two root files. Continue to preserve `archives/` snapshots and the repository history.

## Starry passage made watchable 2026-12-10 (user-directed)
- The user asked for the entrance starry passage to be the kind you can enjoy watching. The passage is now more vivid: longer warp-star streaks, a denser star field in the tunnel (640 desktop / 320 phone), a brighter black-hole halo, a more visible Milky Way band on the entrance gate, and more frequent, longer shooting stars there. Entry timing is unchanged (default 1.5 s passage, auto-advance kept, skip always available); only the visuals are richer.

## No product images requested 2026-12-10 (user-directed, supersedes the 2026-12-10 photo rule above)
- The user said all products should show no images ("全部商品都不需要展示图"). Product cards and planet-goods cards render no product photos at all; every card uses the same imageless layout. The `image_source` records remain in the catalog data as source evidence but are never rendered. Do not re-add card photos or image fallbacks unless the user asks.

## Redesign requested 2026-12-10 (user-directed, supersedes the conflicting rules above)
- The user asked for a proper shopping site with free rein on details, keeping the starry entrance. Two earlier rules are superseded by that direction: product cards DO show real merchant photos from `image_source` (only genuine photos, never placeholders or generic images; cards without a photo keep their existing look), and a visible labelled top-bar 分类 dropdown exists alongside the sidebar drawer (v21's "do not bring back a visible desktop classification toggle" referred to the sidebar edge handle, not this dropdown).
- Premium finish: one restrained champagne-gold accent for primary actions and prices, Songti serif display type, refined cards with hover lift; system fonts only, no remote font or CDN dependency. The light/day theme keeps the same gold.
- The starry entrance is kept and now auto-advances on first visit after the channel duration; returning visitors go straight to the shop. The entry confirm dialog is pre-existing passage machinery, left as is.
- `og:image` uses the PNG brand card when `dist/og-image.png` is present and falls back to the SVG mark when it is absent (the PNG cannot travel through the text-only sync); the Open Graph test accepts either fingerprinted asset. The first screen now leads with the 百元有据好物 product row directly under the header.
