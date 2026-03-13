# Feature Research

**Domain:** Prompt launcher browser extensions for ChatGPT / Gemini / Claude  
**Researched:** 2026-03-13  
**Confidence:** MEDIUM-HIGH

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Fast launch + one-click injection into active chat input | Core category promise is “faster prompting with less typing” | MEDIUM | Needs stable input detection + insertion fallback per target site |
| Trigger/shortcut invocation (`/trigger`, hotkey, or quick menu) | Users expect muscle-memory access, not manual copy/paste | MEDIUM | Requires command handling, focus management, and key-collision fallback |
| Personal prompt library CRUD | Competing tools all support save/edit/reuse workflows | MEDIUM | Requires local schema, migrations, and reliable edit flows |
| Prompt search + lightweight organization (packs/folders/tags/favorites) | Prompt count grows quickly; retrieval speed becomes mandatory | MEDIUM | Keep information architecture simple to avoid management overhead |
| Basic template variables/placeholders | Reusable prompts usually need contextual inputs | MEDIUM | Placeholder rendering + validation before injection |
| Multi-site support (at least 2-3 mainstream LLM sites) | Users switch between models; single-site tools feel limiting | HIGH | Needs adapter layer for ChatGPT / Gemini / Claude DOM differences |
| Import/export backup and restore | Users expect prompt ownership and migration safety | LOW | JSON/CSV backup with schema version field |
| Trigger/alias conflict detection with clear resolution | As libraries grow, name collisions become inevitable | MEDIUM | MVP should prompt user to rename; avoid complex hidden priority logic |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required in every product, but strategically valuable.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| `Official` + `My Copy` dual-version model with non-overwrite guarantee | Solves core trust problem: users can adopt official improvements without losing personal optimizations | HIGH | Data model + UX rules must hard-enforce ownership boundaries |
| Auto-create `My Copy` on first edit or first trigger change | Removes asset-protection friction; users don’t need to understand versioning first | MEDIUM | Strong alignment with “1-minute first success” onboarding |
| `Pack × Level` curation (`Understand/Design/Diagnose/Refine` × `Lite/Full/Pro`) | Faster selection than giant prompt catalogs; lower cognitive load | MEDIUM | Requires disciplined content governance and anti-overlap rules |
| Local-first, no-account MVP posture | Reduces setup friction and privacy concerns vs account-gated competitors | MEDIUM | Pair with explicit backup/export to maintain user trust |
| Cross-site behavioral consistency contracts | Same trigger should feel the same across ChatGPT/Gemini/Claude | HIGH | Requires adapter test matrix and graceful fallback strategy |
| Bilingual parity by shared prompt `id` (`zh-CN` + `en`) | Improves adoption for target users without exploding localization complexity | MEDIUM | Keep language set intentionally narrow at launch |
| Official prompt quality gate (high-frequency, non-overlap, maintainable) | Competes on quality/reliability instead of raw prompt count | MEDIUM | Requires content review workflow, not only engineering |

### Anti-Features (Commonly Requested, Often Problematic)

Features that appear attractive but undermine the product strategy in this milestone.

| Feature | Why Requested | Complexity (If Built) | Why Problematic | Alternative |
|---------|---------------|------------------------|-----------------|-------------|
| Full team workspace + accounts + cloud sync in P0 | “Looks more professional” and matches enterprise tools | HIGH | Expands scope into platform product; increases auth/privacy/compliance burden | Stay local-first in P0; revisit optional sync after PMF signals |
| Advanced variable engine (conditionals, loops, nested forms) | Power users ask for “full template automation” | HIGH | High cognitive load and brittle UX for mainstream users | Keep simple placeholders only (`{{variable}}`) |
| Complex version graph (branching/history tree/diff UI) | Feels “powerful” for prompt editing | HIGH | Heavy UX + data complexity, slows core launcher loop | Keep only `Official` vs `My Copy` in P0 |
| Automatic overwrite of user prompts from official updates | Convenience for maintainers | MEDIUM | Violates user asset ownership; destroys trust | Never auto-overwrite `My Copy`; allow explicit reset/migrate action |
| Aggressive multi-site expansion beyond core 3 | “More logos” appears like faster growth | HIGH | Adapter maintenance explodes; core quality drops | Stabilize ChatGPT/Gemini/Claude first |
| In-extension public marketplace/feed mechanics | Can drive growth and social sharing | HIGH | Adds moderation/spam/abuse burden; distracts from fast launch goal | Curated official packs + lightweight import/export |

## Feature Dependencies

```
[Prompt Schema v1 (id/pack/level/lang/trigger/version/...)]
    ├──requires──> [Prompt Library CRUD]
    │                 ├──requires──> [Search + Filters]
    │                 └──requires──> [Import/Export Backup]
    ├──requires──> [Pack × Level Selector]
    └──requires──> [Official/My Copy Versioning]
                          └──requires──> [Auto-create My Copy on first edit/trigger change]

[Site Adapter Layer (ChatGPT/Gemini/Claude)]
    └──requires──> [Injection Engine]
                         └──requires──> [Trigger/Shortcut Launcher]
                                              └──requires──> [Trigger Conflict Detection]

[Quality Gate for Official Prompts] ──enhances──> [Pack × Level Selector]
[Cloud/Team Platform Features] ──conflicts──> [Local-first Minimal Launcher UX]
```

### Dependency Notes

- **Schema v1 requires all core features:** Prompt metadata powers search, launch, backup, and versioning consistently.
- **Versioning requires auto-`My Copy`:** Ownership guarantees are only reliable if copy creation is automatic, not optional.
- **Adapter layer requires injection engine abstraction:** Site-specific DOM logic must be isolated from shared launch logic.
- **Launcher requires conflict detection:** Trigger speed breaks down without deterministic conflict handling.
- **Quality gate enhances pack selector:** Curated packs only stay useful if prompt overlap and quality drift are controlled.
- **Cloud/team conflicts with local-first MVP:** Identity, permissions, and sync complexity directly compete with launch focus.

## MVP Definition

### Launch With (v1)

Minimum viable product — enough to validate the concept with target users.

- [ ] ChatGPT / Gemini / Claude trigger-to-injection flow — core “fast launch” promise
- [ ] 4 fixed Packs with at least one usable `Lite` prompt each — low-cognitive entry point
- [ ] `Official` read-only + automatic `My Copy` generation — asset ownership protection
- [ ] Trigger + alias management with conflict prompt-to-rename — minimal complexity control
- [ ] Lightweight asset page (preview/edit/default version switch) — complete personal workflow
- [ ] Import/export personal backup — ownership and recovery safety
- [ ] `zh-CN` + `en` prompt support — launch language scope with controlled maintenance

### Add After Validation (v1.x)

Features to add once core loop is stable and repeatedly used.

- [ ] Expand `Full` coverage per pack — when `Lite` usage shows recurring depth gaps
- [ ] Limited `Pro` prompts for verified high-complexity tasks — only after real demand evidence
- [ ] Better search/favorites/recents heuristics — when library size starts slowing retrieval
- [ ] Stronger fallback/retry behavior per site adapter — when production edge cases are observed

### Future Consideration (v2+)

Features to defer until product-market fit and operational capacity are clear.

- [ ] Optional account/cloud sync layer — only after local-first retention proves value
- [ ] Team sharing/permissions — only after solo workflow is consistently successful
- [ ] Public/community prompt ecosystem — only with moderation and quality governance capacity
- [ ] Advanced template logic beyond placeholders — only if mainstream users demand it

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Multi-site injection (ChatGPT/Gemini/Claude) | HIGH | HIGH | P1 |
| Trigger/shortcut launcher | HIGH | MEDIUM | P1 |
| Prompt library CRUD | HIGH | MEDIUM | P1 |
| `Official` + `My Copy` ownership model | HIGH | HIGH | P1 |
| Auto-create `My Copy` on first edit/change | HIGH | MEDIUM | P1 |
| Trigger conflict detection + rename prompts | HIGH | MEDIUM | P1 |
| Import/export backups | HIGH | LOW | P1 |
| Pack × Level selector | HIGH | MEDIUM | P1 |
| Placeholder variables | MEDIUM | MEDIUM | P2 |
| Enhanced search/favorites/recents | MEDIUM | MEDIUM | P2 |
| Official prompt quality gate workflow | MEDIUM | MEDIUM | P2 |
| Cloud sync + team collaboration | LOW (for P0 users) | HIGH | P3 |

**Priority key:**
- P1: Must have for launch
- P2: Should have, add when possible
- P3: Nice to have, future consideration

## Competitor Feature Analysis

| Feature | Competitor A (AIPRM) | Competitor B (XXL Prompt Manager / AI Prompt Genius) | Our Approach |
|---------|-----------------------|-------------------------------------------------------|--------------|
| Prompt library scale | Large public library (thousands of prompts) + private/team options | Strong personal library management focus | Keep catalog intentionally small, curated, high-frequency |
| Prompt organization/search | Advanced search, lists, filters | Folders, sorting, quick search | Pack-first IA + lightweight search to reduce cognitive load |
| Prompt variables | Rich variable support (including dropdown-style inputs) | Basic placeholder variables | Keep simple placeholders in P0; avoid complex template engine |
| Collaboration/cloud | Account-centric; team features and paid plans | Local-first personal library (browser storage) | Local-first MVP + explicit backup/export, defer team/cloud |
| Multi-site model support | Productized for ChatGPT and Claude variants | Supports multiple LLM sites for template reuse | Focus only on ChatGPT/Gemini/Claude with reliability first |
| User asset ownership semantics | Public/private/forking model | Personal ownership in local storage | Differentiate with strict `Official` vs `My Copy` non-overwrite policy |

## Quality Gate Check

- [x] Categories are clear (`Table Stakes` vs `Differentiators` vs `Anti-Features`)
- [x] Complexity noted for each feature (including anti-features as “if built” complexity)
- [x] Dependencies between features identified (requires/enhances/conflicts map + notes)

## Sources

- Chrome Web Store: `AIPRM for ChatGPT` (overview, features, update recency, user scale) — https://chromewebstore.google.com/detail/aiprm-for-chatgpt/ojnbohmppadfgpejeebfnmnknjdlckgj
- Chrome Web Store: `AIPRM for Claude` (cross-model productization) — https://chromewebstore.google.com/detail/aiprm-for-claude/iknoeobkamkodhjpieieelgaechlkeaj
- AIPRM official feature pages (feature taxonomy and positioning) — https://www.aiprm.com/features/
- Chrome Web Store: `AI Prompt Genius` (prompt library, search, tags/folders, variables, shortcut, import/export, sync claims) — https://chromewebstore.google.com/detail/ai-prompt-genius/jjdnakkfjnnbbckhifcfchagnpofjffo
- AI Prompt Genius open-source repo (product scope confirmation) — https://github.com/AI-Prompt-Genius/AI-Prompt-Genius
- Chrome Web Store: `WebChatGPT` (prompt library + own prompt manager + web-enriched prompts) — https://chromewebstore.google.com/detail/webchatgpt-prompt-library/lpfemeioodjbpieminkklglpmhlngfcn
- Chrome Web Store: `PromptStorm` (cross-site crafted prompts positioning) — https://chromewebstore.google.com/detail/promptstorm-chatgpt-gemin/gkcdaooannhlioejchebhpkllbcackig
- Chrome Web Store: `Superpower ChatGPT` (prompt manager + slash/shortcut style workflows in broader suite) — https://chromewebstore.google.com/detail/superpower-chatgpt/amhmeenmapldpjdedekalnfifgnpfnkc
- Chrome Web Store: `XXL Prompt Manager` (local-first, folders, variables, import/export, shortcuts) — https://chromewebstore.google.com/detail/xxl-prompt-manager-for-ch/fpgdhccnlfjokogfeacdpaepkebekmih

---
*Feature research for: Prompt launcher browser extensions*
*Researched: 2026-03-13*
