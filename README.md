# Pokémon LeafGreen · Field Journal

A static, original-sprite LeafGreen tracker by HyeAiden.

## Pages

- **Walkthrough:** 89 areas across Kanto, the Sevii Islands and historical event islands; original step-by-step instructions, field and gift item checklists, encounter methods and rates, trainer parties and optional trainer checkmarks.
- **Bag:** pickups feed a shared inventory, with five pocket sections, one stack per item, per-pocket add slots, searchable purchase entry, editable quantities, a badge case and automatic HM access.
- **Pokémon:** searchable Kanto and National Dex views, shared caught status, complete evolution families arranged in stage columns, FRLG level-up moves, TM/HM compatibility, tutors, egg moves and base stats.
- **Area summary:** visited, complete, unfinished and blocked areas, with the specific ability or story unlock needed to return.

The bundled data contains 386 species, 393 item checklist entries and 537 trainer-team records, including rival variants and Trainer Tower courses. Counts include optional content and alternative choices; they are not claims that all species or alternatives can be obtained in one save.

## Run

The static frontend requires no build or package installation. Sign-in is mandatory and requires the configured Supabase project described below. Serve this directory using any static server, for example:

```sh
python3 -m http.server 8080
```

Then open `http://localhost:8080`. Sign in to reach Continue, New Save and Import. Each account has one database save, shared across configured origins; local caches remain separate.

## Branches and Hostinger

- `main` is reserved for the reviewed, published version.
- `update` contains development changes.
- Production release target: `https://leafgreen.hyeaiden.com/`. Development is reviewed on `update` before promotion to `main`.

After review, merge `update` into `main`. Connect Hostinger’s Git deployment to `https://github.com/hyeaiden/leafgreen-tracker.git`, branch `main`, with the repository root as the website document root. No build command or output subdirectory is needed. The published directory must include `index.html`, `styles.css`, `app.js`, `core.js`, `release.js`, `cloud.js`, `account.js`, `supabase-config.js`, and `data/`. Hash routes work without rewrite rules.

Use the hosting panel’s existing website entry for `leafgreen.hyeaiden.com`; avoid replacing a directory containing another site. Repository connection and the first live deployment remain to be done.

## Progress model

Each account cache (`hyeaiden.leafgreen.progress.v2.user.<user-id>`) and its database save contain a single global caught set keyed by National Dex number. Item and step IDs are stable. Every page reads the same state; caught status applies to repeated encounters everywhere. Catching or evolving one species never automatically marks another evolution caught.

Walkthrough item checkboxes feed the Bag automatically. Quantities can be adjusted for purchases, use, sales and gifts without erasing pickup history. Skipped items add nothing. Key items and HMs are recorded once; TMs are consumable. Rods and key items unlock their matching encounters and tasks. Field abilities require an HM in the Bag and its matching badge; Gym walkthrough tasks or leader checkboxes record badges automatically, and existing badges can be entered in the Bag or journey kit. The player must teach the move to a suitable Pokémon in the game. Unavailable encounters are greyed out below available uncaught species, and blocked item and walkthrough checkboxes are disabled with missing requirements shown. Completed entries remain undoable. Alternate starters need trading. Choice gifts and fossils are identified in their notes; use Skip for an item you leave behind.

An area is marked visited automatically when a walkthrough task, item, catch or trainer checkbox changes, or an item is skipped. It is complete after it is visited and all its steps, items and species are resolved. Skipped items count as resolved; optional trainer battles do not affect completion. A visited area with blocked tasks stays in the revisit list. Unlocking an ability moves tasks into “ready now.” Accessible catches can also resolve a blocked appearance of the same species elsewhere.

Version 1 saves migrate existing pickups and journey-kit equipment into the version 2 Bag and badge model without duplicating items. Saves can be exported and imported, and storage changes sync across open tabs. Imports are validated before a replacement confirmation. Required Supabase accounts support email magic links, Google and GitHub, with private cloud saves and separate account browser caches. See [supabase/SETUP.md](supabase/SETUP.md) for project, database and provider configuration. The configured app supports all three sign-in methods. Google/GitHub sign-in and cloud restore have been verified live; email delivery still needs a real magic-link test.

On sign-in, checking for a save never creates one. Continue loads the database save and is disabled when none exists. New Save requires a character name and starter, then writes the fresh run before opening the journal. Import validates a backup and warns before replacing an existing account save. New Save also warns before overwriting. Character names appear above “LeafGreen Journey”; older backups without a name display “Trainer”. The starter is set during run creation and is no longer editable in Journey kit.

## Data and scope

Game source snapshot: [`pret/pokefirered` at ce6406d8c2eaf46d543c8a2606de0c3cb1951982](https://github.com/pret/pokefirered/tree/ce6406d8c2eaf46d543c8a2606de0c3cb1951982).

- Encounters: `src/data/wild_encounters.json`, LeafGreen slots only; includes floor-level rates and fishing-method splits. Ordinary Altering Cave includes Zubat only.
- Field items and hidden item coordinates: `data/maps/*/map.json`, map scripts and `data/scripts/item_ball_scripts.inc`.
- Trainer teams: `src/data/trainers.h`, `src/data/trainer_parties.h`, map scripts, and `data/scripts/trainers.inc`.
- Trainer Tower: `src/trainer_tower_sets.c`, course ordering and the actual Pokémon selection indices in `src/trainer_tower.c`. Tower levels scale to the player's highest-level party Pokémon.
- Species, move, machine, tutor, egg and evolution data: corresponding files under `src/data/pokemon/`, `src/data/battle_moves.h`, and `include/constants/pokedex.h`.
- Original GBA sprites: `PokeAPI/sprites`, `sprites/pokemon/versions/generation-iii/firered-leafgreen/1.png` through `386.png`, bundled in `data/sprites.js`; no runtime image service.
- Walkthrough prose, gift/trade annotations, route ordering and access rules are curated in `data/guide.js` and `data/supplement.js`.

This targets the original English LeafGreen, not a ROM hack or randomized game. Item checklists cover finite map items and notable gifts, not every repeatable shop purchase, rotating NPC reward or renewable money/coin source. Coordinates refer to the game map's tile grid. The kit models major traversal and story gates; local puzzles, NPC requests, catch-count rewards and payment conditions are explained in the walkthrough and item notes rather than simulated as a complete game engine. Trainer cards use initial fixed parties, relevant story variants, League rematches and tower courses; ordinary VS Seeker rematch progression is not simulated.

National Dex evolution restrictions apply. Pichu appears before Pikachu in the full family. Espeon and Umbreon require evolution in R/S/E; FRLG has no usable time-of-day evolution. Level 1 moves may need the Move Reminder. Historical event islands require the appropriate event tickets. Unown forms and other form variants share a species checkbox.

## Checks

```sh
node tests/checks.js
node tests/cloud-checks.js
node tests/account-checks.js
```

The dependency-free checks verify every area's guide, all 386 PNG signatures and learnsets, LeafGreen trades and encounter data, repeated caught synchronization, Surf/rod blocking, branching families, completion semantics, trainer parties, save validation, and rendering every area and species through the app event harness.

The harness validates generated HTML and app behavior; it does not render CSS or replace browser testing. A browser visual review is still needed before promoting this initial version to `main`.

## Ownership

Independent fan project; not affiliated with Nintendo, Game Freak, Creatures or The Pokémon Company. Pokémon names and artwork belong to their respective owners. Attribution is also available in the app’s Sources & notices dialog.
