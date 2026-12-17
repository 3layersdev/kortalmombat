<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep the fighting experience in a client-only home route; canvas and audio require browser APIs.
- Keep combat rules and roster data in src/game, with menu and progression in FightGame; simulation must use a fixed 60 Hz timestep.
- Use hosted asset pointers for imported sprites, preserve original skins, and identify expanded fighters as skin variants rather than bespoke artwork.
- Resolve exact equal-health rounds as draws without awarding either fighter a point; greater remaining health wins at time-up.
- Apply the no-platform-badge presentation requirement through supported publish settings, never DOM-removal scripts; platform injection cannot be controlled permanently by app code.
- Resolve all portraits and combat poses through the shared sprite registry and shared skin class so selection and gameplay stay visually consistent.
- Visual roster upgrades keep fighter IDs and combat kits intact; variant model and finish assignments stay explicit, and canvas and portrait filters use the same finish definitions to prevent skin drift.
- Generated sprite atlases are sliced into transparent per-pose assets, with explicit pose coverage tests; never silently substitute standing artwork for missing combat poses.
- Mobile scenes use viewport-bounded layouts and explicit roster/move pagination instead of scrolling, keeping every control reachable.
- Render fighter positions with fixed-step interpolation and blend pose transitions; rendering must not alter the 60 Hz combat simulation.
- Keep finisher signatures and cinematic timing in src/game/finishers.ts; victim transforms and canvas effects share the same fixed-step timeline so aftermath completes before match results.
- Keep arena painting selection, decoded image caching and environmental animation in src/game/scenery.ts; warm selected fighter poses before entering combat to avoid missing first-frame artwork.
- Movement keyframes use skin-preserving articulated deformation of the original walk sprite; optional bespoke attack frames are registered per skin, never substituted for other fighters' artwork.
- Live online play (ONLINE CUP matchmaking, private rooms) uses realtime broadcast channels in src/game/netplay.ts; the host runs the 60 Hz simulation and streams snapshots, the guest sends inputs, so both screens show one authoritative fight.
- Fatality gore (effects, body pieces, screen blood) lives in src/game/finisher-effects.ts with deterministic randomness so host and guest draw the same scene.
- Scene music uses only public-domain tracks recorded in src/assets/music/CREDITS.md; sound effects stay synthesized.
- Uppercut, buffering, hit-confirm cancel, chain scaling and escape rules live in src/game/fight-physics.ts as frame-based pure functions with tests, so every input path uses the same combat balance.
