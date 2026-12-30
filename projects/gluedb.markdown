---
layout: page
title: GlueDb
eyebrow: Project
permalink: /projects/gluedb/
mermaid: true
---

GlueDb lets you keep the files, settings, and Python objects behind a project in one catalog and reach each one by name. Put a CSV of prices and the window size for an analysis side by side, then load both with the same call. GlueDb ships with [pyswark]({{ '/projects/pyswark/' | relative_url }}), a Python library for serialization, I/O, and workflows.

## The problem

Most projects scatter their inputs. One script hardcodes `data/2025/prices.csv` and the `read_csv` options that parse it. Another repeats both. Settings live in a separate config file or in constants at the top of a notebook. When a file moves, you search every script for the old path.

## The solution

Name each artifact once in a GlueDb catalog. Your code asks for it with `db.extract(name)` and gets back the loaded data, such as a DataFrame or a dict. The whole catalog lives in one file. When a file moves, you update one entry.

## What you can build

- **A configurable analysis.** The sample catalog holds price history for JPM and BAC next to the settings for a moving average. Change the window in the catalog and the same code computes a new average.
- **A shared set of catalogs.** A `Hub` gives each catalog a name, so several scripts can find the same market data and config in one place. `hub.extract(name)` reads a catalog, and `hub.edit(name)` changes it and saves on success.
- **A typed catalog.** Subclass `gluedb.db.Base` and declare which models it accepts. [sekrets]({% post_url 2026-02-25-managing-credentials-with-pyswark-sekrets %}), the credentials manager in pyswark, is built this way. It accepts only secrets and builds one from plain YAML or a dict.

## Architecture

```mermaid
flowchart TB
  code["Your code"]
  db["Db: named records"]
  inline["Inline values<br/>and models"]
  link["IoModel links"]
  data["CSV, JSON,<br/>Parquet, URLs"]
  file["Catalog file<br/>.db, .pjson,<br/>.json, .yaml"]

  code --> db
  db --> inline
  db --> link --> data
  db --> file
```

`Db` holds one record per name. Small values, such as numbers, dicts, and pyswark models, are stored inline. A path or URL becomes an `IoModel`, which records where the data lives and how to read it. The data itself stays where it is. `db.extract(name)` handles both kinds of record. GlueDb picks the catalog format from the file extension.

## Design philosophy

The API is small. `open`, `post`, `put`, `delete`, `extract`, `query`, and `save` cover most of what you do.

A catalog is a local file. There is no server to run. A `.db` file is SQLite and saves each write immediately. A `.pjson` file keeps every record's type and timestamps.

Plain `.json` and `.yaml` are available only when every value survives the round trip. They store a simple mapping of names to values and drop the timestamps. If a value would lose its type there, saving raises an error and points you to `.pjson`.

Databases remain the right tools for joins, aggregation, and many concurrent users. Data-versioning tools such as DVC remain the right choice for tracking the history of large datasets. GlueDb is the smaller loop: name your inputs, load them, and save the catalog.

## From catalog to data

A typical session runs like this:

```mermaid
flowchart TB
  open["Open"]
  add["Add"]
  extract["Extract"]
  query["Query"]
  save["Save"]

  open --> add --> extract --> query --> save
```

1. **Open** a catalog with `Db.open(path)`. A missing file starts an empty catalog.
2. **Add** records with `db.post(value, name=...)`. Use `db.put` to add or replace one.
3. **Extract** data with `db.extract(name)`.
4. **Query** records by name, model type, or date with `db.query(where={...})`.
5. **Save** a flat file with `db.save()`. A `.db` file has already saved each write.

## How to start

You need Python 3.12 or later.

<ol class="how-to">
  <li><code>pip install pyswark</code></li>
</ol>

This example links to price data bundled with pyswark, stores a setting beside it, and computes a moving average:

```python
from pyswark.gluedb.db import Db

with Db.open('sma.yaml') as db:
    db.put('pyswark://data/ohlc-jpm.csv.gz', name='JPM')
    db.put({'window': 60}, name='kwargs')
    db.save()

    print(db.names())
    # ['JPM', 'kwargs']

    prices = db.extract('JPM')
    kwargs = db.extract('kwargs')
    average = prices['Close'].rolling(**kwargs).mean()
```

`pyswark://` points at files that ship inside the package. The example writes `sma.yaml` to the current directory, and you can run it again safely. The [Intro to GlueDb]({% post_url 2025-06-04-intro-to-gluedb %}) post walks through the full sample catalog, queries, and the other file formats.

## Links

<ul class="link-row">
  <li><a href="{{ '/projects/pyswark/' | relative_url }}">pyswark</a></li>
  <li><a href="{% post_url 2025-06-04-intro-to-gluedb %}">Intro to GlueDb</a></li>
  <li><a href="{% post_url 2026-02-25-managing-credentials-with-pyswark-sekrets %}">Sekrets</a></li>
  <li><a href="https://github.com/pyt3r/pyswark-lib/tree/master/pyswark-package/src/pyswark/gluedb">GitHub</a></li>
  <li><a href="https://pyswark-lib.readthedocs.io/en/latest/api/gluedb.html">API docs</a></li>
</ul>
