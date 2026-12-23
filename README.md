# Movie recommender

Put films you like on a cinema marquee and get twelve more, each with the reason it was picked.

![The page with Inception on the marquee](docs/page.png)

Open `site/index.html` in a browser. Nothing to install, no account, and it works offline.

- Add up to six films. The picks follow all of them together.
- "Not for me" removes a film and moves away from others like it.
- Narrow by year, language, or how many people have seen it. "Films few people saw" is good for finding something new.

## How it works

`build.py` reads the two TMDB tables and describes each film by its director, five main actors, themes, genres and plot words. Rare features count more, up to a limit, so one shared minor actor cannot outweigh the story. `site/recommend.js` compares those descriptions in the browser and prefers well-rated films when two match equally.

There are no viewer ratings behind it, so it finds films that are alike, not films that similar people enjoyed.

```sh
python3 build.py    # rebuild site/data.js, standard library only
node --test         # check the recommendations, filters and search
```

`movie-recommender.ipynb` is the first exploration of the data. It needs numpy and pandas.

## Data

The TMDB 5000 dataset: 4,803 films up to early 2017, of which 4,798 have a plot and a date. This project uses TMDB data but is not endorsed or certified by TMDB. League Gothic and Barlow are under the SIL Open Font License.
