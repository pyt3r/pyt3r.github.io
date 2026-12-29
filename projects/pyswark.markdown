---
layout: page
title: pyswark
eyebrow: Project
permalink: /projects/pyswark/
---

pyswark is a swiss-army Python library for serialization, unified I/O, data catalogs, and workflows. It is the toolkit I use to move models and files across local disks, object stores, and notebooks with one API.

## The problem

Everyday Python work often splits into unrelated helpers: one path for JSON dumps, another for reading files, a third for tracking datasets and config. Types get lost on the way out. Paths change when the same artifact moves from a laptop to object storage. Catalogs become ad-hoc folders and naming conventions.

## What it gives you

- **Type-preserving serialization.** Models round-trip with embedded type information, so a dump can be restored without a separate type hint.
- **URI I/O.** `api.read` and `api.write` use one interface for local files, Python objects, and remote URLs.
- **GlueDb catalogs.** Named records point at files, models, and config, addressed by name and URI.
- **Time series.** `DatetimeList` and `TsVector` keep validated datetime indexes and values together, and they serialize with the rest of the library.
- **Workflows.** `StepModel`, `Workflow`, and `Executable` run multi-step computations with explicit inputs and outputs.

## How to start

Install the package, then read and write through the I/O API.

<ol class="how-to">
  <li><code>pip install pyswark</code></li>
</ol>

```python
from pyswark.core.io import api

df = api.read('file:./data.csv')
api.write(df, 'file:./output.csv')
```

The [getting started docs](https://pyswark-lib.readthedocs.io/en/latest/getting_started.html) walk through serialization, GlueDb, time series, and workflows with short examples.

## Links

<ul class="link-row">
  <li><a href="https://github.com/pyt3r/pyswark-lib">GitHub</a></li>
  <li><a href="https://pyswark-lib.readthedocs.io/en/latest/">Read the Docs</a></li>
  <li><a href="https://pypi.org/project/pyswark/">PyPI</a></li>
  <li><a href="{{ '/projects/gluedb/' | relative_url }}">GlueDb</a></li>
  <li><a href="{% post_url 2025-06-04-intro-to-gluedb %}">Intro to GlueDb</a></li>
  <li><a href="{% post_url 2026-02-25-managing-credentials-with-pyswark-sekrets %}">Sekrets</a></li>
  <li><a href="{% post_url 2024-08-15-pydantic-serialization %}">Pydantic serialization</a></li>
</ul>
