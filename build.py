"""Turn the TMDB tables into site/data.js: one weighted list of features per film.

Run: python3 build.py      (standard library only, takes a few seconds)
"""
import csv, json, math, re
from collections import Counter
from pathlib import Path

HERE = Path(__file__).parent
# How much each kind of feature counts. Plot words are many and noisy, so each counts little.
WEIGHT = {"g": 1.6, "k": 1.25, "d": 1.5, "c": 0.75, "o": 0.3}
STOP = set("""a about after again all also an and any are as at back be because become becomes been before being between both but by can
come comes could day do does down each even every film find finds first for from get gets go goes has have he her him himself his how if in
into is it its just life like live lives made make man more most movie must named new no not now of off on one only or other out over own
she should so some story take takes than that the their them themselves then there they this through time to too two under until up upon us
very was way we were what when where which while who whose will with without woman world years year young you your set help tries himself
herself soon begins must during against another where's it's he's she's three four including along based around""".split())


def rows(name):
    csv.field_size_limit(10**8)
    with open(HERE / name, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def stem(word):
    for end in ("ing", "ers", "ies", "ed", "es", "s"):
        if word.endswith(end) and len(word) - len(end) >= 4:
            return word[: -len(end)]
    return word


def features(movie, credit):
    """Yield (kind, name) once for every feature of a film."""
    found = {("g", x["name"]) for x in json.loads(movie["genres"])}
    found |= {("k", x["name"]) for x in json.loads(movie["keywords"])}
    found |= {("d", x["name"]) for x in json.loads(credit["crew"]) if x["job"] == "Director"}
    cast = sorted(json.loads(credit["cast"]), key=lambda x: x["order"])[:5]
    found |= {("c", x["name"]) for x in cast}
    words = re.findall(r"[a-z][a-z']{2,}", movie["overview"].lower())
    found |= {("o", stem(w)) for w in words if w not in STOP}
    return found


def load():
    # Join on the id. Joining on the title mixes up films that share one, such as the two "Batman"s.
    credits = {c["movie_id"]: c for c in rows("tmdb_5000_credits.csv")}
    films = []
    for m in rows("tmdb_5000_movies.csv"):
        votes = int(m["vote_count"])
        if m["id"] in credits and m["overview"].strip() and m["release_date"]:
            films.append({"title": m["title"].strip(), "year": int(m["release_date"][:4]), "lang": m["original_language"],
                          "minutes": round(float(m["runtime"] or 0)), "votes": votes, "score": float(m["vote_average"]),
                          "about": m["overview"].strip(), "features": features(m, credits[m["id"]])})
    return films


def rarity(total, count):
    """Rare features say more, but one minor actor in two films must not outweigh everything else."""
    return math.log(total / (count + 12))


def vectors(films):
    """Give every film a unit vector over the features that at least two films share."""
    seen = Counter(f for film in films for f in film["features"])
    names = sorted((f for f, n in seen.items() if n > 1), key=lambda f: (-seen[f], f))
    index = {f: i for i, f in enumerate(names)}
    out = []
    for film in films:
        v = {index[f]: WEIGHT[f[0]] * rarity(len(films), seen[f]) for f in film["features"] if f in index}
        size = math.sqrt(sum(x * x for x in v.values())) or 1
        out.append({i: x / size for i, x in v.items()})
    return names, out


def main():
    films = load()
    names, vecs = vectors(films)
    # The plain average, not the vote-weighted one: that one is higher, and would flatter films few people rated.
    rated = [f["score"] for f in films if f["votes"] >= 20]
    mean = sum(rated) / len(rated)
    data = {"names": [n if k != "o" else "" for k, n in names], "kinds": "".join(k for k, _ in names), "films": [
        # title, year, language, minutes, votes, rating pulled towards the average when few people voted, plot, features
        [f["title"], f["year"], f["lang"], f["minutes"], f["votes"],
         round((f["score"] * f["votes"] + mean * 200) / (f["votes"] + 200), 2), f["about"],
         [x for i, w in sorted(v.items()) for x in (i, round(w * 1000))]]
        for f, v in zip(films, vecs)]}
    out = HERE / "site" / "data.js"
    out.write_text("window.DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(films)} films, {len(names)} features, {out.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
