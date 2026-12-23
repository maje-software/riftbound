# Team handoff and decision record

[Development context](../DEVELOPMENT_CONTEXT.md) · 22 December 2026 · Covers the multiplayer main branch through `22c4728`

## Working agreement

Local Codex is the primary development environment. ChatGPT can help with design, technical research, reviews and previews. The development partner also contributes, including rendering work. Divide tasks by scope and access. Chats, local branches and GitHub do not continuously share state. The repository is the shared record.

1. Start with the current request, [AGENTS.md](../AGENTS.md) and the [short index](../DEVELOPMENT_CONTEXT.md). Read the relevant topic and source. Check the working tree, branch and recent local and remote commits. Coordinate overlapping files before editing. Check for work that has yet to reach GitHub when ownership overlaps.
2. Use the latest confirmed instruction for intent. Use the checkout for current behaviour and reproducible evidence for outcomes. When these conflict, record the gap. A more recent experiment cannot silently overrule a product decision. Keep a feature correction scoped to the feature.
3. Preserve pending edits and save compatibility. Make routine decisions independently within the request. Discuss major rewrites, renderer defaults, broad unapproved art changes and changes to gameplay during maintenance first. Do not discard a partner's work to resolve a conflict.
4. For material changes, update the relevant topic with date, status, reason, source or commit, checks and remaining uncertainty. Change the short index only when onboarding or priorities change. Replace stale claims and keep detailed diffs in Git. Use project facts only. Omit personal details, chat exports, save contents and credentials.
5. Preserve unfinished work in an agreed local commit or patch before changing machines. Fetch again before publishing, inspect the staged diff, reconcile new commits and verify remote files afterwards. Never force a shared branch. Only publish a batch explicitly authorised by the owner. A request to hold work for a combined release stays in effect until superseded for that batch. When handing work back, give the branch and commit, changes, checks, open decisions and publication status. This handoff's approval covers documentation only.

### Status vocabulary

| Term | Meaning |
| --- | --- |
| Implemented | Present in the reviewed code. Check the deployed revision separately. |
| Approved | Confirmed direction or scoped request. Implementation and publication need their own evidence. |
| Proposed | Candidate improvement or experiment awaiting a decision. |
| Postponed | Deliberately waiting for a review or dependency. |
| Rejected or superseded | An explicit correction or newer instruction rules out the earlier approach in the stated scope. |
| Unverified | A report, missing source, or result that could not be confirmed. Preserve what would resolve it. |

## Decision history

| Period | What changed and why |
| --- | --- |
| 18–19 December | The Last Ember and early single-player iterations established a classic desktop RPG, original fantasy world, distinct silhouettes and a readable start. The roguelike influence survives in repeatable fights and per-run boons. Campaign progress is persistent. The later multiplayer instruction supersedes solo-only development while retaining solo support. |
| 19–20 December | Repeated feedback raised the bar for real panel structure, memorable items, slower levelling, class-specific combat and denser destinations. The Living World brief extended this to grounded animation, race-sensitive flight, layered routes, regional shores and day/night activity. Examples in a design brief are possibilities until implemented or explicitly selected. |
| 20–21 December | The full 3D work was separated. Main retained 2.5D. The focus moved to readable encounter floors, fatal exposed edges, Hemon's palace and permanent home, ranged-only Ranger equipment and duplicate accessory slots. Later requests refined earlier work, especially the three complete rooms before Hemon and his visible reformation. |
| 21–22 December | The ridge report required real traversal and camera height tracking. The Blood raid clarification limited the plateau exception to Blackwake. `2bd5e46` addressed elevation, jumps, the entrance and auroras. `32fc3ec` replaced the small approach with a monumental causeway. Weapon poses proceeded separately from the held item study. |
| 22 December | `37dd016` consolidated weapon work, review fixes, compatibility and release checks. The earlier review named local revisions `c75cf61` and `032f304`. They were unavailable for an exact comparison after the workspace changed. Use the published implementation for continuity. `a5db4c9` made incremental performance and state changes. `5455bac` improved shores, `236236a` introduced shared context and `1bc4cc9` / `22c4728` addressed terrain loading. See [engineering evidence](engineering.md). |
| 23 December | The owner had every source file reviewed one by one and asked for all findings to be fixed. The outcome, what was left and what was not tested are in [engineering evidence](engineering.md#file-by-file-review-23-december). |

The original implementation and review were separate passes. Avoid reapplying a historical patch or treating the old review's open issues as a fresh defect list. Names such as First Light, Nightgate, Moonglass, Chasms and Highcliff identify stages of work. Old launchers, character rosters, city names, build flags and version strings may have changed.

## How to deliver work

- **Engineering.** Prefer meaningful improvements over line counts. Preserve game feel, balance, saves, assets and networking unless the task calls for a change. Verify dynamic references, release packaging and offline usage before deleting apparently unused files. Keep code review findings concrete and distinguish observed defects from plausible risks.
- **Testing.** Start with the smallest relevant check from [TESTING.md](../TESTING.md). A single focused reproduction and verification can suffice. Expand for a distinct risk, such as an old visitor save, remote perspective, a regression, variable timing or an explicitly requested balance trial. Avoid repeating long simulations just for reassurance. Keep existing CI gates. Report any skipped or failing checks. Give time or token figures only when measured.
- **Design review.** A short clip with real gameplay framing is preferred for motion. Show the affected angle, use case and transition. Static mountain alternatives were specifically requested as PNGs first. For large visual rollouts, show representative samples in context and respect requested review points. Identify mockups, controlled captures, exported solo builds, local tests and live multiplayer footage accurately.
- **Communication.** Lead with what changed, what is still open and where to see it. Use a brief status update during long work. If asked whether everything was done, reconcile the list and name gaps. Include a playable link for a published build, or say clearly when work is local. Distinguish GitHub acceptance, Pages deployment and relay deployment.

## Outstanding decisions

| Status | Next useful step |
| --- | --- |
| Implemented · item art | Review the [nine original pieces and six enclosed helmets](direction.md#ui-and-item-art), plus [grips, rider animation and projectile effects](direction.md#motion-light-and-sound). Gather partner feedback before extending it to the catalogue. |
| Approved review only · terrain | Use the [existing inventory](../TERRAIN-ASSETS.md) to decide one asset or location at a time. Avoid blanket flattening. |
| Unresolved · NPCs | Clarify intended faction and finishing behaviour for neutral traffic. [Gameplay](gameplay.md) traces actual target and death rules. |
| Proposed · performance | First profile enemy scans. Then compare renderer paths on hardware. Keep changes incremental and measure crowded co-op separately from empty scenes. |
| Proposed · architecture | Reduce shared implicit state on touched paths. Decide whether independent parties or persistent online worlds are goals before investing in instancing or a server rewrite. |
| Unverified · balance and breadth | Revisit a specific encounter, gear tier, visual repetition or reported bug with a current save and build when relevant. No blanket raid difficulty change or repeat of old percentage buffs is pending. |

## Evidence and access limits

This transfer used the visible project conversation and screenshots, retrievable excerpts from related conversations, available design briefs, the earlier review and benchmark files, repository history, source, tests and release notes. The handoff itself checked documentation and code paths. Historical test results belong to the builds that produced them.

Full transcripts of every earlier and side conversation were unavailable. In particular the PixiJS/WebGL discussion, Blender and Varkhos studies, Rimeplate comparison, earliest prototypes and item review could only be recovered in part. The original 20-note screenshot list and complete image mapping were unavailable. The owner reported a missing picture. Note 13's close-range attack clarification is explicit. Do not reconstruct the rest by guessing. No private partner discussion, unshared local checkout, complete unpublished commit history or final partner sign-off was available. If new evidence arrives, update only the affected decision.

For historical detail use [Wayfinder](../WAYFINDER.md) and [Crossroads](../CROSSROADS.md) for progression and QA, [Living World](../LIVING-WORLD.md) for the earlier visual pass, [Skybreak](../SKYBREAK.md), [Highlands](../HIGHLANDS.md), [Highcliff](../HIGHCLIFF.md) and [Chasms](../CHASMS.md) for terrain, [Wildfire](../WILDFIRE.md) for destruction and [Dominion](../DOMINION.md) for expedition history. Current setup and release instructions live in [README](../README.md) and [DEPLOY](../DEPLOY.md).
