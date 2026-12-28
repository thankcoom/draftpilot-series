"""Run locally with a lawfully obtained Oracle's Elixir annual match CSV."""

import csv, json, hashlib, sys
from pathlib import Path
from collections import defaultdict
from typing import Any, TypedDict


class Archive(TypedDict):
    games: list[dict[str, Any]]
    sha256: str


ROLES = ["top", "jng", "mid", "bot", "sup"]


def prepare(source: Path) -> Archive:
    if not __debug__:
        raise RuntimeError("Run without -O to enforce data checks")
    grouped = defaultdict(list)
    with source.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            if row["league"] == "LCS" and row["year"] == "2026":
                grouped[row["gameid"]].append(row)
    games = []
    for key, rows in grouped.items():
        assert (
            key
            and len(rows) == 12
            and all(r["datacompleteness"] == "complete" for r in rows)
        ), key
        r = rows[0]
        g = dict(
            id=key,
            date=r["date"],
            patch=r["patch"],
            split=r["split"],
            game=int(r["game"]),
            teams=[],
        )
        for side in ["Blue", "Red"]:
            crew = {p["position"]: p for p in rows if p["side"] == side}
            assert set(crew) == set(ROLES + ["team"]), key
            t = crew["team"]
            picks = [t["pick" + str(i)] for i in range(1, 6)]
            bans = [t["ban" + str(i)] for i in range(1, 6)]
            byrole = [crew[j]["champion"] for j in ROLES]
            assert sorted(picks) == sorted(byrole) and all(picks), key
            g["teams"].append(
                dict(
                    name=t["teamname"],
                    side=side,
                    first=int(t["firstPick"]),
                    win=int(t["result"]),
                    picks=picks,
                    bans=bans,
                    roles=byrole,
                    players=[crew[j]["playername"] for j in ROLES],
                )
            )
        for field in ["win", "first"]:
            assert sum(t[field] for t in g["teams"]) == 1, key
        assert len({p for t in g["teams"] for p in t["picks"]}) == 10, key
        games.append(g)
    assert games
    games.sort(key=lambda game: game["date"])
    series = {}
    for g in games:
        pair = tuple(sorted(t["name"] for t in g["teams"]))
        if g["game"] == 1:
            series[pair] = []
        prev = series[pair]
        assert len(prev) == g["game"] - 1, (g["id"], pair, g["date"])
        g["prior"] = prev.copy()
        prev.append(g["id"])
    return Archive(games=games, sha256=hashlib.sha256(source.read_bytes()).hexdigest())


if __name__ == "__main__":
    result = prepare(Path(sys.argv[1]))
    out = Path("local")
    out.mkdir(exist_ok=True)
    (out / "games.json").write_text(json.dumps(result, separators=(",", ":")))
    print(
        result["sha256"],
        len(result["games"]),
        result["games"][0]["date"],
        result["games"][-1]["date"],
    )
