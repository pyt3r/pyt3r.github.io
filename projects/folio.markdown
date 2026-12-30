---
layout: page
title: Folio
eyebrow: Project
permalink: /projects/folio/
redirect_from:
  - /projects/gluedb/
  - /projects/gluedb
mermaid: true
---

Folio is a lightweight artifact registry for Python projects. It keeps one catalog of the datasets, files, settings, and Python objects a project uses, and every script reaches them by name. You describe each artifact once, and your code asks for `prices` without knowing where the file lives or how to parse it. Folio ships with [pyswark]({{ '/projects/pyswark/' | relative_url }}), a Python library for serialization, I/O, and workflows.

## The problem

A typical analytics project has tidy folders for config, data, notebooks, and source. The knowledge that connects them is scattered through the code. The analysis script knows where the prices are. The reporting script knows too, along with its own copy of the parsing options. Each consumer loads its inputs independently, so moving one file or changing one format can mean editing several of them.

Folio puts that knowledge in a single catalog. Configuration is one kind of entry in it, kept next to the data it applies to.

## Before and after

Without a catalog, each consumer carries the locations and the loading details:

```python
import pandas as pd
import yaml

with open("config/analysis.yaml") as fp:
    settings = yaml.safe_load(fp)

prices = pd.read_csv("data/2025/prices.csv", parse_dates=["Date"], index_col="Date")
average = prices["Close"].rolling(settings["window"]).mean()
```

With Folio, those details move into `inventory.yaml`:

```yaml
prices:
  uri: data/2025/prices.csv
  options:
    parse_dates: [Date]
    index_col: Date
analysis:
  window: 60
```

The consumer only knows the names:

```python
from pyswark.folio import Folio

with Folio.open("inventory.yaml") as folio:
    prices = folio.extract("prices")
    settings = folio.extract("analysis")

average = prices["Close"].rolling(settings["window"]).mean()
```

Any other script can open the same catalog. Moving the file or changing the window is a one-line edit to `inventory.yaml`.

## How it works

```mermaid
flowchart TB
  code["Your code"]
  folio["Folio: named records"]
  inline["Inline values<br/>and models"]
  link["IoModel links"]
  data["CSV, JSON,<br/>Parquet, URLs"]
  file["Catalog file<br/>.db, .pjson,<br/>.json, .yaml"]

  code --> folio
  folio --> inline
  folio --> link --> data
  folio --> file
```

A catalog holds one record per name, and each record is one of two kinds:

- An **inline value** lives in the catalog. Numbers, dicts, lists, and pyswark models are stored this way.
- A **link** is an `IoModel` that records where data lives and how to read it. The data stays in its own file or at its URL.

`extract(name)` returns the usable value for either kind. `get_model(name)` returns the stored definition when you want to inspect a link without loading it. `post`, `put`, `delete`, and `query` manage the records.

The catalog is a local file, with no server to run. Every catalog runs on the same private SQLite store. A `.db` file uses that store directly and saves each write immediately. `.pjson`, `.json`, and `.yaml` are file formats that load into memory and are written by `save()`. Because there is one implementation, writes and queries behave the same everywhere.

`.pjson` keeps every record's type and timestamps. Plain `.json` and `.yaml` are easier to read and review. If a value would lose its type in one of them, saving raises an error and points you to `.pjson`.

## Typed catalogs

Subclass `Base` to turn a catalog into a registry for one domain. You declare which models it accepts, how plain input becomes a model, and which records must exist. Pydantic validates the fields of each model.

```python
from pydantic import Field
from pyswark.folio import Base
from pyswark.lib.pydantic import base


class ModelCard(base.BaseModel):
    family: str
    accuracy: float = Field(ge=0, le=1)


class ModelRegistry(Base):
    allowed_models = ModelCard
    default_model = ModelCard
    required = {"baseline": ModelCard}


registry = ModelRegistry()
registry.post({"family": "linear", "accuracy": 0.91}, name="baseline")
registry.check()
```

Hooks cover custom conversion, naming, and extraction. [sekrets]({% post_url 2026-02-25-managing-credentials-with-pyswark-sekrets %}), the credentials manager in pyswark, is built this way in two lines of configuration.

## Inspection and integrity

- `info(name)` describes a record's kind, type, location, and format without loading the data.
- `check()` confirms that required records exist and have the right types, and reports every problem at once.
- `metadata` on a link holds notes such as the source of a dataset.
- `pin(name)` stores a SHA-256 checksum of a linked file, and `verify()` reports files that changed afterward.

When extraction fails, the error names the record and its location and says what went wrong: a missing file, an unknown format, an invalid record, a missing dependency, or data that could not be decoded.

## Hub

A `Hub` is a catalog of catalogs. It helps when shared data and project settings change at different rates or belong to different people. Each catalog keeps its own file and format.

```python
from pyswark.folio import Folio, Hub

Folio.from_dict({"JPM": "pyswark://data/ohlc-jpm.csv.gz"}).save("market.db", overwrite=True)
Folio.from_dict({"window": 60}).save("settings.yaml", overwrite=True)

with Hub() as hub:
    hub.put("market.db", name="market")
    hub.put("settings.yaml", name="settings")

    prices = hub.extract("market").extract("JPM")

    with hub.edit("settings") as settings:
        settings.put(120, name="window")
```

`hub.extract` returns a catalog for reading and reloads it when its file changes. `hub.edit` saves once when the block succeeds. Several applications can share the same catalog file.

## Limits

Folio is a building block for reproducible work. A catalog records which inputs and settings a run used, and checksums show whether the inputs changed. It does not pin your dependencies or environment.

Databases remain the right tools for joins, aggregation, and many concurrent users. Data-versioning tools such as DVC remain the right choice for tracking the history of datasets.

## How to start

You need Python 3.12 or later.

<ol class="how-to">
  <li><code>pip install pyswark</code></li>
</ol>

This example links to price data bundled with pyswark, stores a setting beside it, and computes a moving average:

```python
from pyswark.folio import Folio

with Folio.open("sma.yaml") as folio:
    folio.put("pyswark://data/ohlc-jpm.csv.gz", name="JPM")
    folio.put({"window": 60}, name="analysis")
    folio.save()

    print(folio.names())
    # ['JPM', 'analysis']

    prices = folio.extract("JPM")
    settings = folio.extract("analysis")
    average = prices["Close"].rolling(settings["window"]).mean()
```

`pyswark://` points at files that ship inside the package. The example writes `sma.yaml` to the current directory, and you can run it again safely. The [Intro to Folio]({% post_url 2025-06-04-intro-to-folio %}) post walks through a complete workflow, and the [example project](https://github.com/pyt3r/pyswark-lib/tree/master/examples/folio) shows two scripts sharing one catalog.

## Links

<ul class="link-row">
  <li><a href="{{ '/projects/pyswark/' | relative_url }}">pyswark</a></li>
  <li><a href="{% post_url 2025-06-04-intro-to-folio %}">Intro to Folio</a></li>
  <li><a href="{% post_url 2026-02-25-managing-credentials-with-pyswark-sekrets %}">Sekrets</a></li>
  <li><a href="https://github.com/pyt3r/pyswark-lib/tree/master/pyswark-package/src/pyswark/folio">GitHub</a></li>
  <li><a href="https://pyswark-lib.readthedocs.io/en/latest/folio.html">User guide</a></li>
  <li><a href="https://pyswark-lib.readthedocs.io/en/latest/api/folio.html">API docs</a></li>
</ul>
