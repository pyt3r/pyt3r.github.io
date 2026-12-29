---
layout: post
title:  Keep Old Pydantic Dumps Loading After a Model Change
date:   2026-12-29 12:00:00 -0000
tags: pydantic, python, serialization, versioning
mermaid: true
---

The [serialization post]({% post_url 2024-08-15-pydantic-serialization %}) stores a class path in `model` so a dump can be loaded later.

That works until the class itself changes.

1. [The Problem](#the-problem)
2. [Keep the Old Model](#keep-the-old-model)
3. [Load and Migrate](#load-and-migrate)

---

### The Problem

Save a `Character`, using the same X-Files example as before:

```python
from pyswark.lib.pydantic import BaseModel

class Character( BaseModel ):
    first: str
    last: str
    role: str

mulder = Character( first='Fox', last='Mulder', role='Special Agent' )
saved = mulder.toJson()
'''
{
  "model": "blog.Character",
  "contents": {
    "first": "Fox",
    "last": "Mulder",
    "role": "Special Agent"
  }
}
'''
```

Unversioned models omit `version` from the dump.

Later, `Character` grows a required `badge` field. The old JSON no longer validates.

```python
class Character( BaseModel ):
    first: str
    last: str
    role: str
    badge: str

Character.fromJson( saved )
# ValidationError: badge — Field required
```

Mutating the class in place breaks every saved copy.

```mermaid
flowchart TB
  saved["Saved JSON"]
  mutate["Edit Character in place"]
  fail["Old dump fails to load"]
  family["Keep Character as v0"]
  v1["Add Character v1"]
  load["fromJson still builds v0"]
  migrate["cloneAsVersionLatest"]

  saved --> mutate --> fail
  saved --> family --> v1 --> load --> migrate
```

---

### Keep the Old Model

Leave the original class alone. Mark it as version 0, and add the new shape as a later implementation.

```python
class Character( BaseModel ):
    __VERSION__ = 0
    first: str
    last: str
    role: str

class CharacterV1( Character ):
    __VERSION__ = 1
    badge: str = 'unassigned'
```

A new implementation can also be a sibling. Siblings need a shared `__MODEL_URI__`, or a common base that sets it.

```python
class CharacterFields( BaseModel ):
    __MODEL_URI__ = 'blog.Character'
    first: str
    last: str
    role: str

class Character( CharacterFields ):
    __VERSION__ = 0

class CharacterV1( CharacterFields ):
    __VERSION__ = 1
    badge: str = 'unassigned'
```

The envelope stays the same. The family URI stays in `model`. The implementation version is stored inside `contents.version`.

```python
mulder = Character( first='Fox', last='Mulder', role='Special Agent', version=0 )
saved = mulder.toJson()
'''
{
  "model": "blog.Character",
  "contents": {
    "version": 0,
    "first": "Fox",
    "last": "Mulder",
    "role": "Special Agent"
  }
}
'''
```

A family writes `version`. After v1 is registered, constructing the anchor without `version=` builds the latest class. Saving the old shape uses `version=0`.

---

### Load and Migrate

`fromJson` reads the family URI and `contents.version`, then rebuilds the matching class.

```mermaid
flowchart TB
  dump["Saved dump"]
  uri["model: family URI"]
  ver["contents.version"]
  impl["Matching class"]
  obj["Loaded object"]

  dump --> uri
  dump --> ver
  uri --> impl
  ver --> impl
  impl --> obj
```

```python
mulder = Character.fromJson( saved )
# Character, version 0
```

A dump with no `version` loads as v0.

To rewrite the old file in the new shape, copy the shared fields onto the latest implementation:

```mermaid
flowchart TB
  v0["v0 object"]
  clone["cloneAsVersionLatest"]
  v1["v1 object"]
  rewrite["toJson rewrite"]

  v0 --> clone --> v1 --> rewrite
```

```python
migrated = mulder.cloneAsVersionLatest()
print( migrated.toJson() )
'''
{
  "model": "blog.Character",
  "contents": {
    "version": 1,
    "first": "Fox",
    "last": "Mulder",
    "role": "Special Agent",
    "badge": "unassigned"
  }
}
'''
```

New required fields need a default, or an explicit fill, for that copy to validate.

The registry and the versioned `BaseModel` live in [pyswark-package/src/pyswark/lib/pydantic/base.py][base-code] and [registry.py][registry-code].

And there you have it. Keep the old model, load by version, and migrate when you are ready to rewrite the file.

Thanks for following along.

[base-code]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark/lib/pydantic/base.py
[registry-code]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark/lib/pydantic/registry.py

