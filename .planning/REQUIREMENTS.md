# Requirements: Prompt Launcher

**Defined:** 2026-03-13
**Core Value:** 用户可以在任一目标站点用最低摩擦快速发出高质量起手 Prompt，同时长期保有自己的 Prompt 资产且不被官方自动覆盖。

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Launch & Injection

- [x] **LAUN-01**: User can open launcher via configured trigger or shortcut from ChatGPT, Gemini, and Claude pages
- [x] **LAUN-02**: User can inject a selected prompt into the active input area with one action
- [x] **LAUN-03**: User can get clear feedback when injection fails and retry without losing selected prompt

### Prompt Assets

- [x] **ASST-01**: User can browse official prompts grouped by Pack and Level (`Lite`, `Full`, `Pro`)
- [x] **ASST-02**: User can preview full prompt content before injection
- [x] **ASST-03**: User can create, edit, and delete personal prompt assets in the asset page
- [x] **ASST-04**: User can search personal and official prompts by title, trigger, and tags

### Ownership & Versioning

- [ ] **OWNR-01**: User gets an automatic `My Copy` the first time they edit an official prompt
- [ ] **OWNR-02**: User gets an automatic `My Copy` the first time they modify an official prompt trigger
- [x] **OWNR-03**: User `My Copy` is never overwritten by official updates
- [x] **OWNR-04**: User can set default launch version (`Official` or `My Copy`) per prompt

### Trigger Management

- [ ] **TRIG-01**: User can set one primary trigger per prompt
- [ ] **TRIG-02**: User can set a small alias list per prompt
- [ ] **TRIG-03**: User is blocked from saving conflicting trigger or alias values and shown resolution guidance

### Backup & Recovery

- [ ] **BKUP-01**: User can export personal prompt assets to local backup file with schema version
- [ ] **BKUP-02**: User can import backup file and recover personal prompt assets
- [ ] **BKUP-03**: User gets validation errors for incompatible or malformed backup files before import

### Language Support

- [ ] **LANG-01**: User can use official prompts in `zh-CN`
- [ ] **LANG-02**: User can use official prompts in `en`
- [ ] **LANG-03**: User sees language variants tied to the same prompt identity

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Prompt Depth

- **PDEP-01**: User can access expanded `Full` prompt coverage across all packs
- **PDEP-02**: User can access curated `Pro` prompts for validated advanced scenarios

### Discovery Experience

- **DISC-01**: User can use recents/favorites ranking to retrieve prompts faster
- **DISC-02**: User can use richer filtering heuristics across packs and capability tags

### Collaboration & Cloud

- **CLDY-01**: User can optionally sync personal prompts across devices with account-based cloud storage
- **CLDY-02**: User can share prompt assets with team members using permission controls

### Advanced Templates

- **TMPL-01**: User can compose prompts with advanced conditional and loop template constructs

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Heavy prompt management platform | Conflicts with lightweight launcher positioning for P0/P1 |
| Team workspace and account system in v1 | Adds large auth/compliance scope before core loop is validated |
| Cloud sync in v1 | Increases complexity and risk; local-first with backup is sufficient for initial release |
| Complex variable engine | High cognitive and implementation complexity, not required for initial validation |
| Complex version tree and diff UI | Not needed beyond `Official`/`My Copy` ownership model in v1 |
| Fancy animation-heavy UI | Does not improve core speed/reliability goal |
| Site expansion beyond ChatGPT/Gemini/Claude in v1 | Would dilute stability and hardening effort on core target sites |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| LAUN-01 | P1: Launch & Injection | Mapped |
| LAUN-02 | P1: Launch & Injection | Mapped |
| LAUN-03 | P1: Launch & Injection | Mapped |
| ASST-01 | P2: Prompt Assets | Mapped |
| ASST-02 | P2: Prompt Assets | Mapped |
| ASST-03 | P2: Prompt Assets | Mapped |
| ASST-04 | P2: Prompt Assets | Mapped |
| OWNR-01 | P3: Ownership & Versioning | Mapped |
| OWNR-02 | P3: Ownership & Versioning | Mapped |
| OWNR-03 | P3: Ownership & Versioning | Mapped |
| OWNR-04 | P3: Ownership & Versioning | Mapped |
| TRIG-01 | P4: Trigger Management | Mapped |
| TRIG-02 | P4: Trigger Management | Mapped |
| TRIG-03 | P4: Trigger Management | Mapped |
| BKUP-01 | P5: Backup & Recovery | Mapped |
| BKUP-02 | P5: Backup & Recovery | Mapped |
| BKUP-03 | P5: Backup & Recovery | Mapped |
| LANG-01 | P6: Language Support | Mapped |
| LANG-02 | P6: Language Support | Mapped |
| LANG-03 | P6: Language Support | Mapped |

**Coverage:**
- v1 requirements: 20 total
- Mapped to phases: 20
- Unmapped: 0 ✅
- Duplicate mappings: 0 ✅
- Coverage: 100% ✅

---
*Requirements defined: 2026-03-13*
*Last updated: 2026-03-13 after roadmap mapping*
