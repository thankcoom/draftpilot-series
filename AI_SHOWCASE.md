# One champion, two jobs, one bad draft

[Try the draft](https://thankcoom.github.io/draftpilot-series/) · [Watch the walkthrough](https://youtu.be/Jck2Pmoag0E) · [Read the inspection results](#what-pycharm-caught)

A coach has one pick left in Game 4. Vale works at support. Vale can also play top. If we spend Vale now, what happens when the opponent bans Flint in Game 5?

| Last pick in Game 4 | Targeted bans needed to break coverage | After banning Flint |
| --- | ---: | --- |
| Vale | 1 | Nobody remains for top. |
| Amber | 2 | Vale moves to top. Oak, Muse, Jet and Brook fill the other four roles. |

These are fictional practice games. In **Series replay**, leave **Amber** selected, click **Compare in Draft lab**, then ban **Flint**. Select **Undo** to inspect the two starting positions.

## What PyCharm caught

The role pools depend on knowing which games came first. When Codex helped write the importer, we wanted a second look at the code that orders those games. We ran **JetBrains PyCharm Community 2025.1.6.2** from the command line on an isolated copy of [ingest.py](ingest.py), using [DraftPilot.xml](DraftPilot.xml).

| Inspection | Decision | Check |
| --- | --- | --- |
| [One shadowed name](evidence/PyShadowingNamesInspection.xml) | The sort callback reused the outer name `g`. We named its argument `game`. | The callback now reads `lambda game: game["date"]`. |
| [Two type warnings](evidence/PyTypeCheckerInspection.xml) | Both pointed at date lookups. We gave the archive a `TypedDict` with separate `games` and `sha256` fields. | The declared return type now separates the list of games from the checksum string. |

We checked the normalized JSON before and after the change. The two local files matched byte for byte. That protected the input to the draft analysis. We kept the original match data local. The second inspection produced a [spelling report](evidence/after/SpellCheckingInspection.xml) and no further reports for those two inspections. The background SDK startup logged warnings. The inspection covered the importer only.

## How we checked the AI-assisted draft logic

Louis wanted a coaching desk that could turn opponent history into a draft decision. Codex helped build the importer, search, interface and tests. The tool had to handle a subtle trap. If both top and jungle list only Flex, each role has an option. One team cannot start Flex in both roles.

We asked a separate AI reviewer to check the claim with a different method. The [production search](coverage.mjs) assigns champions to roles. The [audit](lineup-audit.test.mjs) writes out all 48 combinations in a tiny ten-champion example and keeps the 40 with five distinct names. It then tries all 1,024 possible sets of unavailable champions.

- Counting each role separately suggests **297** sets leave a playable lineup.
- Only **270** actually do. The shortcut misses **27** conflicts.
- The production matcher agreed with enumeration on every set. The audit also checked every minimum ban count and the specific bans returned.

That gave us two different checks. PyCharm helped clarify what came out of the importer. The synthetic audit checked whether the coach could actually field the lineup. The 27 conflicts belong to this fixture alone.

## Replay the check

From a clean checkout with Node.js 22, run the following against the included synthetic data.

```sh
node --test demo.test.mjs lineup-audit.test.mjs
```

The [scenario test](demo.test.mjs) runs the Vale and Amber comparison at each of three evidence thresholds. The minimum counts stay at one and two. The result tells the coach which role is exposed under those assumptions. It cannot predict who wins.

**Tool disclosure.** Louis set the product direction. Codex assisted with implementation, data preparation, testing and this account. PyCharm supplied static inspection findings. We did not use Air or Junie. We have no coach study or measured time savings to report.
