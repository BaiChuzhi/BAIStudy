#!/usr/bin/env python3
"""Build the bundled CET-4 / CET-6 / IELTS / TOEFL core wordbooks.

Source: ECDICT (https://github.com/skywind3000/ECDICT), MIT licensed.
The raw CSV is a 66 MB development-time input and is deliberately NOT
committed; only the trimmed wordbooks.js that the app reads at runtime is.

Usage:
    python tools/build-wordbooks.py <path-to-ecdict.csv> [--stats]

Selection rules
---------------
* a word must be tagged cet4 / cet6 in ECDICT,
* it must be a single lowercase word with a Chinese translation,
* everyday function words (the, be, of, ...) are skipped: they belong to
  no exam list and would waste the first hundred cards,
* words are ranked by Collins stars, then corpus frequency (COCA `frq`,
  then BNC), so the deck is a "core" list rather than an alphabetical cut;
  the ~1200 most frequent lemmas are skipped entirely, otherwise the
  "top 2000" would just be state / point / system,
* CET-6 cards never repeat a word already shipped in CET-4. CET-6-only
  words come first; the remaining slots go to CET-6-tagged words that
  missed the CET-4 cut (a CET-6 list may include that band, but the two
  decks are never copies of each other).
* IELTS and TOEFL follow the same rule, cumulatively: each deck is the
  exam list minus everything already shipped in the decks before it.  A
  word in two decks would mean two independent SRS states for one word,
  which is a bug in a scheduler, not a feature.

The output is deterministic: same CSV in, same wordbooks.js out.
"""

import csv
import json
import re
import sys
from pathlib import Path

CET4_TARGET = 2000
CET6_TARGET = 3000
# Measured against ECDICT: 4,920 usable IELTS words and 6,911 TOEFL words,
# but most of each already ships in CET-4/6, and the two exam lists overlap
# with each other. After the cumulative exclusion plus the frequency floor
# 1,268 IELTS and 2,782 TOEFL words remain; the targets sit a little under
# that so an ECDICT refresh does not fail the build.
IELTS_TARGET = 1200
TOEFL_TARGET = 2700

# Skip the ~1200 most frequent English lemmas. They are function words and
# everyday basics (state, point, system) that no CET candidate needs a card
# for; without this cut the "most frequent 2000" is just a beginner list.
FREQ_FLOOR = 1200

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "renderer" / "js" / "data" / "wordbooks.js"

# The ~120 words every learner already knows. They carry no study value and
# push real vocabulary out of a 2000-card deck.
BASIC = set(
    """
    a an the and or but if so as than then that this these those there here
    i me my mine you your yours he him his she her hers it its we us our ours
    they them their theirs who whom whose which what when where why how
    be am is are was were been being do does did done doing have has had having
    will would shall should can could may might must ought
    not no nor yes very too also just only even still yet ever never
    of in on at to from by for with without about into over under between
    after before during through across behind beyond above below up down out off
    one two three four five six seven eight nine ten first second last next
    day days year years time times people person man woman men women child children
    thing things way ways part parts place places work works life lives world
    get gets got gotten make makes made take takes took taken give gives gave given
    go goes went gone come comes came become becomes became see sees saw seen
    say says said tell tells told know knows knew known think thinks thought
    want wants wanted need needs needed use uses used find finds found
    put puts look looks looked feel feels felt try tries tried leave leaves left
    call calls called keep keeps kept let lets mean means meant
    more most much many some any all both each every few less least other others
    own same such no nor not only own very
    """.split()
)

# ECDICT columns, kept explicit so a future column reorder fails loudly.
FIELDS = [
    "word",
    "phonetic",
    "definition",
    "translation",
    "pos",
    "collins",
    "oxford",
    "tag",
    "bnc",
    "frq",
    "exchange",
    "detail",
    "audio",
]

CJK = re.compile(r"[\u4e00-\u9fff]")
WORD = re.compile(r"^[a-z][a-z'-]{2,23}$")

# ECDICT's phonetics predate Unicode IPA: Cyrillic schwa, Cyrillic epsilon
# and a bare colon for vowel length. The renderer uses a normal font, so
# translate them into the IPA characters learners expect.
IPA_FIX = str.maketrans({"ә": "ə", "є": "ɛ", ":": "ː"})


def clean_phonetic(raw):
    text = (raw or "").strip().strip("/").translate(IPA_FIX)
    # A leading "." is ECDICT's secondary-stress mark, not punctuation.
    if text.startswith("."):
        text = "ˌ" + text[1:]
    return text


def clean_translation(raw):
    """One readable line per card: primary senses only, no domain noise."""
    text = (raw or "").replace("\\n", "\n").replace("\r", "\n")
    parts = []
    for line in text.split("\n"):
        line = re.sub(r"\s+", " ", line).strip(" ;,，；")
        # `[计]`, `[经]`, `[医]` … are domain glosses, not exam meanings.
        if not line or line.startswith("["):
            continue
        parts.append(line)
        if len(parts) == 2:
            break
    text = "；".join(parts)
    text = re.sub(r"\s*([，,；;])\s*", r"\1", text)
    if len(text) > 80:
        text = text[:79].rstrip("；;,，") + "…"
    return text.strip(" ；;，,")


def as_int(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return 0


def usable(row):
    word = (row.get("word") or "").strip().lower()
    if not WORD.match(word):
        return False
    if word in BASIC:
        return False
    trans = clean_translation(row.get("translation"))
    if not trans or not CJK.search(trans):
        return False
    return True


def rank(row):
    """Lower is better: stars, then how often the word is actually used."""
    collins = as_int(row.get("collins"))
    oxford = 1 if (row.get("oxford") or "").strip() else 0
    frq = as_int(row.get("frq"))
    bnc = as_int(row.get("bnc"))
    return (
        -collins,
        -oxford,
        frq if frq > 0 else 10**9,
        bnc if bnc > 0 else 10**9,
        len(row["word"]),
        row["word"],
    )


def read_source(path):
    rows = []
    seen = set()
    with open(path, "r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        missing = [f for f in FIELDS if f not in (reader.fieldnames or [])]
        if missing:
            raise SystemExit(f"unexpected ECDICT header, missing: {', '.join(missing)}")
        for row in reader:
            word = (row.get("word") or "").strip()
            key = word.lower()
            # Proper nouns (China, English, ...) are not vocabulary cards and
            # must not be lowercased into one.
            if word != key:
                continue
            if key in seen:
                continue
            row["word"] = key
            row["tags"] = set((row.get("tag") or "").split())
            seen.add(key)
            rows.append(row)
    return rows


def pick(rows, tag, limit, exclude, advanced_first=False):
    pool = [
        r
        for r in rows
        if tag in r["tags"]
        and usable(r)
        and r["word"] not in exclude
        and as_int(r.get("frq")) > FREQ_FLOOR
    ]
    if advanced_first:
        # Words that are CET-6 only come first: the deck should not open with
        # leftovers from the CET-4 band.
        pool.sort(key=lambda r: (0 if "cet4" not in r["tags"] else 1, rank(r)))
    else:
        pool.sort(key=rank)
    return pool[:limit]


def card(row):
    return [row["word"], clean_phonetic(row.get("phonetic")), clean_translation(row["translation"])]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    stats_only = "--stats" in sys.argv
    if not args:
        raise SystemExit("usage: python tools/build-wordbooks.py <ecdict.csv> [--stats]")

    rows = read_source(args[0])
    cet4_rows = [r for r in rows if "cet4" in r["tags"] and usable(r)]
    cet6_rows = [r for r in rows if "cet6" in r["tags"] and usable(r)]
    cet6_only = [r for r in cet6_rows if "cet4" not in r["tags"]]
    ielts_rows = [r for r in rows if "ielts" in r["tags"] and usable(r)]
    toefl_rows = [r for r in rows if "toefl" in r["tags"] and usable(r)]

    print(f"source rows       : {len(rows)}")
    print(f"usable CET-4 pool : {len(cet4_rows)}")
    print(f"usable CET-6 pool : {len(cet6_rows)} (advanced only {len(cet6_only)})")
    print(f"usable IELTS pool : {len(ielts_rows)}")
    print(f"usable TOEFL pool : {len(toefl_rows)}")

    if stats_only:
        for label, pool in (
            ("cet4", cet4_rows),
            ("cet6", cet6_rows),
            ("cet6-only", cet6_only),
            ("ielts", ielts_rows),
            ("toefl", toefl_rows),
        ):
            sample = sorted(
                [r for r in pool if as_int(r.get("frq")) > FREQ_FLOOR], key=rank
            )[:12]
            print(f"\n{label} top by rank:")
            for r in sample:
                print(f"  {r['word']:<18} {clean_translation(r['translation'])[:42]}")
        return

    cet4 = pick(rows, "cet4", CET4_TARGET, set())
    used = {r["word"] for r in cet4}
    cet6 = pick(rows, "cet6", CET6_TARGET, used, advanced_first=True)

    # Not enough CET-6 words above the frequency floor: fill from the rest of
    # the CET-6 list, still without repeating a CET-4 card.
    if len(cet6) < CET6_TARGET:
        chosen = {r["word"] for r in cet6} | used
        filler = [r for r in cet6_rows if r["word"] not in chosen]
        filler.sort(key=rank)
        cet6.extend(filler[: CET6_TARGET - len(cet6)])

    used |= {r["word"] for r in cet6}
    ielts = pick(rows, "ielts", IELTS_TARGET, used)
    used |= {r["word"] for r in ielts}
    toefl = pick(rows, "toefl", TOEFL_TARGET, used)

    short = [
        f"{label} {len(picked)}/{target}"
        for label, picked, target in (
            ("CET-4", cet4, CET4_TARGET),
            ("CET-6", cet6, CET6_TARGET),
            ("IELTS", ielts, IELTS_TARGET),
            ("TOEFL", toefl, TOEFL_TARGET),
        )
        if len(picked) < target
    ]
    if short:
        raise SystemExit("not enough usable words: " + ", ".join(short))

    payload = {
        "source": "ECDICT (MIT) — https://github.com/skywind3000/ECDICT",
        "cet4": {"words": [card(r) for r in cet4]},
        "cet6": {"words": [card(r) for r in cet6]},
        "ielts": {"words": [card(r) for r in ielts]},
        "toefl": {"words": [card(r) for r in toefl]},
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    OUT.write_text(
        "/* Generated by tools/build-wordbooks.py — do not edit by hand.\n"
        " * Source: ECDICT (MIT), https://github.com/skywind3000/ECDICT\n"
        " * Format: [word, phonetic, chinese meaning]\n"
        " */\n"
        "window.Wordbooks = " + body + ";\n",
        encoding="utf-8",
        # Never let Windows line endings into the generated file: the same CSV
        # must produce byte-identical output on every machine, and a CRLF copy
        # would show up as a whole-file diff.
        newline="\n",
    )

    print(f"\nwrote {OUT.relative_to(ROOT)}")
    print(f"CET-4 cards: {len(cet4)}")
    print(f"CET-6 cards: {len(cet6)}")
    print(f"IELTS cards: {len(ielts)}")
    print(f"TOEFL cards: {len(toefl)}")
    print(f"size: {OUT.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
