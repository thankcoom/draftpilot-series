# DraftPilot | Save Game Five

[Open the interactive demo](https://thankcoom.github.io/draftpilot-series/) · Cloud9 x JetBrains, Category 2

**Can an apparently safe support pick leave top lane exposed?** Open Series replay. Keep Amber as the alternative to Vale and choose Compare in Draft lab. Ban Flint. The Vale branch loses top coverage. The Amber branch keeps Vale available for top and can still fill all five roles. Undo the ban to see how many targeted removals each plan survives.

This browser-only practice desk uses invented teams and 16 fictional games. Filter opening picks by draft availability, inspect prior games and export a scouting note. The series lab accepts your own role pools and a 39-pick draft via Edit series. The lab can share a scenario via the URL fragment. Only share drafts you are comfortable disclosing.

## Reproduce

Open index.html directly, or serve this folder as a static site. Node 22 needs no packages.

    node demo.mjs
    node --test *.test.mjs

The optional local pipeline accepts a user-supplied 2026 Oracle’s Elixir CSV. Run python3 ingest.py path/to/file.csv then node coach-build.mjs to create coach.html. See [data publisher](https://oracleselixir.com/tools/downloads) for terms. Keep that output local. Archive-specific regression checks target one November snapshot. The public exercise runs independently of that dataset.

## What the test measures

Form a bipartite graph from roles to observed champions. Remove both teams' prior picks. For each possible final pick, search for a distinct assignment for every role. For each of the 31 nonempty role subsets, count distinct remaining options minus required roles. The smallest slack plus one, floored at zero, is the minimum number of targeted bans needed to break coverage. This models role availability only. It ignores pick sequencing in the next game, player form and lane matchups. No win probabilities are inferred.

[JetBrains PyCharm inspections and AI use](AI_SHOWCASE.md) · MIT applies to the original code. No affiliation or endorsement by Riot Games.
