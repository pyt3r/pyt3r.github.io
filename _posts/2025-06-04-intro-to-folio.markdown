---
layout: post
title:  Intro to Folio
date:   2025-06-04 12:00:00 -0000
tags:   workflow, analytics
redirect_from:
  - /intro-to-gluedb/
---

*Updated December 2026. This project was originally called GlueDb. The post now uses the current API.*

[Folio]({{ '/projects/folio/' | relative_url }}) is a lightweight artifact registry for Python projects. It keeps the data and settings a project depends on in one catalog, and your code reaches each of them by name. I built it for my own analytics work, where keeping track of files and parameters had become a chore.

This post follows one small workflow: computing moving averages of the JPM and BAC share prices. To follow along, run `pip install pyswark` on Python 3.12 or later.

## Table of Contents
1. [The problem](#the-problem)
2. [Create a catalog](#create-a-catalog)
3. [Register data and settings](#register-data-and-settings)
4. [Extract everything through Folio](#extract-everything-through-folio)
5. [Change the settings, keep the code](#change-the-settings-keep-the-code)
6. [Reuse the catalog in another script](#reuse-the-catalog-in-another-script)
7. [How persistence works](#how-persistence-works)
8. [Going further](#going-further)

## The problem

Here is how that analysis usually starts:

```python
import pandas as pd

jpm = pd.read_csv("data/ohlc-jpm.csv.gz", parse_dates=["Date"], index_col="Date")
bac = pd.read_csv("data/ohlc-bac.csv.gz", parse_dates=["Date"], index_col="Date")
window = 60

jpm_average = jpm["Close"].rolling(window).mean()
bac_average = bac["Close"].rolling(window).mean()
```

The paths, the parsing options, and the window are all part of the script. When a second script needs the same prices, it copies those lines. From then on, moving a file or changing the window means finding every copy.

Folio moves that information into a catalog that both scripts share.

## Create a catalog

```python
from pyswark.folio import Folio, IoModel

folio = Folio.open("sma.yaml")
```

`sma.yaml` doesn't exist yet, so this starts an empty catalog. Later, the same call opens the saved one.

## Register data and settings

A catalog holds two kinds of records. Small values, such as settings, are stored inline. Larger data stays in its own file, and the catalog stores a link to it.

That link is an `IoModel`. A bare path isn't enough to load a dataset reliably, because you also need to know its format and how to parse it. An `IoModel` keeps those details together, so no consumer has to repeat them.

```python
for ticker in ["JPM", "BAC"]:
    link = IoModel(
        uri=f"pyswark://data/ohlc-{ticker.lower()}.csv.gz",
        options={"parse_dates": ["Date"]},
    )
    folio.post(link, name=ticker)

folio.post({"window": 60}, name="analysis")
folio.save()
```

`pyswark://` points at sample files that [ship with the package][pyswark-data]. In your own project this would be a path such as `data/prices.csv` or a URL. Folio works out the format from the extension, and CSV files use their first column as the index by default. When you don't need options, passing the path string is enough to create a link.

`post` adds a record and refuses a name that is already taken. `save` writes this file:

```yaml
BAC:
  options:
    parse_dates:
    - Date
  uri: pyswark://data/ohlc-bac.csv.gz
JPM:
  options:
    parse_dates:
    - Date
  uri: pyswark://data/ohlc-jpm.csv.gz
analysis:
  window: 60
```

## Extract everything through Folio

`extract` is the one call consumers need. It returns the settings as a dict and loads each linked file as a DataFrame.

```python
def moving_averages():
    with Folio.open("sma.yaml") as folio:
        window = folio.extract("analysis")["window"]
        return {
            ticker: folio.extract(ticker)["Close"].rolling(window).mean()
            for ticker in ["JPM", "BAC"]
        }


for ticker, average in moving_averages().items():
    print(f"{ticker}: {average.iloc[-1]:.2f}")
# JPM: 113.26
# BAC: 31.44
```

![Line chart of the 60-day moving average of JPM and BAC closing prices][sma-plot]

## Change the settings, keep the code

To try a longer window, edit the catalog. You can change the number in `sma.yaml` by hand or use `put`, which creates a record or replaces an existing one:

```python
folio.put({"window": 120}, name="analysis")
folio.save()

for ticker, average in moving_averages().items():
    print(f"{ticker}: {average.iloc[-1]:.2f}")
# JPM: 107.28
# BAC: 29.51
```

`moving_averages` is untouched. Swapping in a different data file works the same way.

## Reuse the catalog in another script

A reporting script can open the same catalog without importing anything from the analysis. This one asks the catalog which datasets it has. `query` filters records, and filtering on the `IoModel` type returns every link.

```python
# reporting.py
from pyswark.folio import Folio, IoModel

with Folio.open("sma.yaml") as catalog:
    window = catalog.extract("analysis")["window"]
    for record in catalog.query(where={"model": IoModel}, order_by="name"):
        ticker = record.info.name
        close = catalog.extract(ticker)["Close"]
        gap = close.iloc[-1] / close.tail(window).mean() - 1
        print(f"{ticker}: {gap:+.2%} from its {window}-day average")
# BAC: +0.04% from its 120-day average
# JPM: +0.83% from its 120-day average
```

Add another dataset to the catalog and this report picks it up. The [example project][example] in the repository has a runnable version of this pair of scripts.

## How persistence works

The file extension chooses the format:

- `.yaml` and `.json` hold a plain mapping. They are easy to read, edit, and review in version control.
- `.pjson` is typed JSON. It also keeps custom models and the time each record was created and modified.
- `.db` is SQLite. It saves every write immediately.

All of them use the same SQLite engine underneath. The text formats are loaded into memory when opened, so changes reach the file only when you call `save`. Leaving a `with` block closes the catalog and does not save it.

`save` can also copy a catalog into another format:

```python
folio.save("sma.db", overwrite=True)
folio.close()

with Folio.open("sma.db") as catalog:
    catalog.put("daily", name="frequency")  # saved immediately
    catalog.delete("frequency")
```

If a value can't survive in `.json` or `.yaml`, such as a tuple or a custom model, saving raises an error and suggests `.pjson`. Folio won't quietly change your data.

## Going further

### Name records with an enum

String names are easy to mistype and hard to search for. An enum lists the expected names in one place, so your editor can complete and rename them and a linter can flag a member that doesn't exist. Folio uses the member's name, so `Names.analysis` means `"analysis"`.

```python
import enum


class Names(enum.Enum):
    JPM = enum.auto()
    BAC = enum.auto()
    analysis = enum.auto()


folio = Folio.open("sma.yaml")
print(folio.extract(Names.analysis))
# {'window': 120}
```

### Look at a record without loading it

`get_model` returns the stored `IoModel`, and `info` returns a readable summary. Neither reads the data.

```python
print(folio.get_model("JPM").uri)
# pyswark://data/ohlc-jpm.csv.gz

print(folio.info("JPM"))
# Name:      JPM
# Kind:      link
# Type:      IoModel
# URI:       pyswark://data/ohlc-jpm.csv.gz
# Format:    csv.gz
```

### Check inputs before a run

`check` confirms that the records you depend on exist and have the right types. `pin` records a checksum of a linked file, and `verify` raises an error if that file has changed since.

```python
folio.check({"JPM": IoModel, "BAC": IoModel, "analysis": dict})

folio.pin("JPM")
folio.pin("BAC")
folio.save()

folio.verify()
folio.close()
```

These checks help make an analysis reproducible. They record what went in and show that the data is unchanged. You still need to pin your dependencies separately.

### Build on top of it

You can subclass the catalog to accept only certain models, which is how [sekrets]({% post_url 2026-02-25-managing-credentials-with-pyswark-sekrets %}) stores credentials. A `Hub` groups several catalogs under names. The [user guide][guide] covers both.

Thanks for reading.


[pyswark-data]: https://github.com/pyt3r/pyswark-lib/tree/master/pyswark-package/src/pyswark/data
[example]: https://github.com/pyt3r/pyswark-lib/tree/master/examples/folio
[guide]: https://pyswark-lib.readthedocs.io/en/latest/folio.html
[sma-plot]: ../assets/2025-06-04-sma-plot.png
