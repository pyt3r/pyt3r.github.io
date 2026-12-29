---
layout: page
title: GlueDb
eyebrow: Project
permalink: /projects/gluedb/
---

GlueDb is a named catalog of heterogeneous artifacts: files, models, config, and serialized objects, addressed by name and URI. It sits on [pyswark]({{ '/projects/pyswark/' | relative_url }}) so analytics workflows can keep mixed data in one place.

## The problem

Analytics work piles up files, models, and parameters that belong together but live in different formats. Tracking them by folder and filename breaks as soon as an artifact moves, or when the same catalog needs to be queried instead of opened by hand.

## What it gives you

- **Named records.** Each artifact has a unique name. You list names with `getNames`, fetch a record with `get`, and pull the artifact with `extract`.
- **Access by name or query.** Records can be loaded by name, or converted with `asSQLModel` and filtered with a SQLModel query.
- **Persist with write or connect.** Save a catalog with `api.write`, or open it with `Db.connect` and `persist=True` so changes write back on a successful exit.
- **Same I/O as the rest of pyswark.** A catalog is read and written through `pyswark.core.io.api`, including the `pyswark:/` alias used in the intro examples.

## How to start

Install pyswark, then create a small catalog, persist it, and read a record back by name.

<ol class="how-to">
  <li><code>pip install pyswark</code></li>
</ol>

```python
from pyswark.gluedb.db import Db
from pyswark.core.models import collection
from pyswark.core.io.api import write

db = Db()
db.post('file:./ohlc-jpm.csv.gz', name='JPM')
db.post(collection.Dict({ "window": 60 }), name='kwargs')
write(db, 'file:./sma-example.pjson')
```

```python
from pyswark.core.io import api

db = api.read('file:./sma-example.pjson')
print(db.getNames())
# ['JPM', 'kwargs']

kwargs = db.extract('kwargs')
```

To update a catalog in place:

```python
from pyswark.gluedb.db import Db
from pyswark.core.models import collection

with Db.connect('file:./sma-example.pjson', persist=True) as db:
    db.post(collection.Dict({ "window": 120 }), name='kwargs_120')
```

The [Intro to GlueDb]({% post_url 2025-06-04-intro-to-gluedb %}) post walks through the sample catalog, SQLModel queries, and a moving-average example.

## Links

<ul class="link-row">
  <li><a href="{{ '/projects/pyswark/' | relative_url }}">pyswark</a></li>
  <li><a href="{% post_url 2025-06-04-intro-to-gluedb %}">Intro to GlueDb</a></li>
  <li><a href="{% post_url 2026-02-25-managing-credentials-with-pyswark-sekrets %}">Sekrets</a></li>
</ul>
