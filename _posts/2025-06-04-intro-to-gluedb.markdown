---
layout: post
title:  Intro to GlueDb
date:   2025-06-04 12:00:00 -0000
tags:   workflow, analytics
---

## Table of Contents
1. [Accessing Data Artifacts](#accessing-data-artifacts)
2. [Managing Data Artifacts](#managing-data-artifacts)
3. [Use Cases](#use-cases)
4. [Final Thoughts](#final-thoughts)

## Intro

GlueDb is a database interface for accessing and managing heterogeneous collections of data artifacts, whether they’re built-in Python types, custom classes, or serialized objects.

I originally developed GlueDb to support my own analytics workflows, where keeping track of files, models, and configuration data quickly became unmanageable. But its utility extends far beyond analytics, offering a flexible system for any project that requires structured access to diverse data.


## Accessing Data Artifacts

Let's walk through an example using a GlueDb instance:

```python
from pyswark.core import io

db = io.read( 'pyswark://data/sma-example.pjson' )

```

> **Note:**  
> In the URI above, the **pyswark://** protocol is an alias to the [pyswark-lib/pyswark-package/src/pyswark][pyswark-lib-pyswark] path  
> When unpacked, the full URI points to [pyswark-lib/pyswark-package/src/pyswark/data/sma-example.pjson][sma-example-gluedb]


### Access By Name

With the instance loaded, we can view the names tagged to each record.  

GlueDb ensures that names in each instance are unique.

```python
print( db.names() )
# ['JPM', 'BAC', 'kwargs']
```

We can get the model for a data artifact based on its name:

```python
model = db.get_model( 'JPM' )
print( type( model ))
# <class 'pyswark.gluedb.models.iomodel.IoModel'>

print( model.model_dump_json( indent=2 ))
```

Which outputs:

```json
{
  "uri": "pyswark:/data/ohlc-jpm.csv.gz"
}
```

This model is a link to a compressed CSV file. The sample catalog was saved with the older `pyswark:/` spelling, which GlueDb still reads.

We can then read the final data artifact from the model:

```python
JPM = model.read()
print( JPM.head(2) )
```

Which outputs:
```text
             Open   High    Low  ...  Adj. Low  Adj. Close  Adj. Volume
Date                             ...
1983-12-30  44.00  44.50  43.50  ...  3.039391    3.074327     211500.0
1984-01-03  43.94  44.25  43.62  ...  3.047776    3.074327     385501.5

[2 rows x 12 columns]
```

You can also extract the artifact in one call:

```python
JPM = db.extract( "JPM" ) # via string

Enum = db.enum
JPM  = db.extract( Enum.JPM ) # via enum
```

### Access by Query

GlueDb can also find records with `query`, which filters on a record's name, model type, or the dates it was created and modified:

```python
recordsBefore2026 = db.query( where={'created_before': '2026-01-01'} )
recordsAfter2026  = db.query( where={'created_after': '2026-01-01'} )

print([ r.info.name for r in recordsBefore2026 ])
# ['JPM', 'BAC']

print([ r.info.name for r in recordsAfter2026 ])
# ['kwargs']
```

## Managing Data Artifacts

REST-like operations are used to manage the GlueDb instance:

* `post`
* `put`
* `delete`

For example, here's how I used these operations to create and export the `sma-example` database:

```python
from pyswark.gluedb.db import Db

db = Db()
db.post( 'pyswark://data/ohlc-jpm.csv.gz', name=Enum.JPM )
db.post( 'pyswark://data/ohlc-bac.csv.gz', name='BAC' )
db.post( 60, name='window' )
db.post( { "window": 30 }, name='kwargs' )
db.put( { "window": 60 }, name='kwargs' ) # update the existing record
db.delete( 'window' )
```

GlueDb turns a `Path`, a dict with a `uri` key, or a string it recognizes as a readable location (such as a URL or a filename ending in `.csv`) into a link, and stores other plain values inline.

We can then save the catalog to a file:

```python
db.save( 'sma-example.pjson' )
```

### Persisting with Db.open

`Db.open()` opens a catalog from a file, or starts an empty one when the file is missing. It also works as a context manager, which closes the catalog when the `with` block ends. A flat file such as `.pjson` is loaded into memory, and `db.save()` writes your changes back:

```python
from pyswark.gluedb.db import Db

# Open an existing catalog and save changes back to it
with Db.open( 'sma-example.pjson' ) as db:
    db.post( { "window": 120 }, name='kwargs_120' )
    db.save() # writes to sma-example.pjson

# Verify the change persisted
with Db.open( 'sma-example.pjson' ) as db:
    print( db.names() )
    # ['JPM', 'BAC', 'kwargs', 'kwargs_120']
```

A `.db` file is a SQLite database, and it saves each write immediately:

```python
with Db.open( 'sma-example.db' ) as db:
    db.post( { "window": 60 }, name='kwargs' )

with Db.open( 'sma-example.db' ) as db:
    print( db.names() )
    # ['kwargs']
```

This is especially useful for workflows where the catalog is both read and updated in place, without having to call `db.save()`.

`Db.open()` also accepts `.json` and `.yaml` files, which hold a plain mapping of names to values. Like `.pjson`, they are written by `db.save()`.


## Use Cases

GlueDb was originally built to support analytics workflows by acting as a lightweight configuration layer for data artifacts, like in the following example:

```python
from pyswark.core import io

db = io.read( 'pyswark://data/sma-example.pjson' )

# extract the data
Enum   = db.enum
JPM    = db.extract( Enum.JPM )
BAC    = db.extract( Enum.BAC )
kwargs = db.extract( Enum.kwargs )

# Calculate the simple moving average (SMA)
JPM_SMA = JPM.rolling( **kwargs ).mean()
BAC_SMA = BAC.rolling( **kwargs ).mean()
```

![sma-plot]

This pattern keeps the code clean, decoupled, and easily configurable. Swapping in new data or parameters doesn’t require digging through logic.  It’s just a matter of updating the GlueDb instance.

### Additional Use Cases

GlueDb’s flexibility makes it a good fit for a range of domains beyond analytics:

* **Data Migrations**

  Consolidate local files and objects into portable formats or move them seamlessly to cloud storage.

* **Machine Learning**

  Keep track of datasets, model versions, and parameters across training runs and experiments.

* **Reproducible Research**

  Name and reference datasets consistently to support transparency and replicability in published work.

## Final Thoughts

GlueDb is ideal for developers, ML practitioners, and data wranglers who want a minimal but powerful system for storing, querying, and managing structured data artifacts.

Thanks for reading.


[pyswark-lib-pyswark]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark
[sma-example-gluedb]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark/data/sma-example.pjson
[sma-plot]: ../assets/2025-06-04-sma-plot.png
