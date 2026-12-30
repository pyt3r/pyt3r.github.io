---
layout: post
title:  An Approach for Versioning Pydantic Models
date:   2026-12-29 12:00:00 -0000
tags: pydantic, python, serialization, versioning
mermaid: true
---

The [serialization post]({% post_url 2024-08-15-pydantic-serialization %}) stores a class path in `model` so a dump can be loaded later.

This post looks at what to do when that class has to change and the old version still needs to work.

1. [The Problem](#the-problem)
2. [A Family of Versions](#a-family-of-versions)
3. [Changing the Shape](#changing-the-shape)
4. [Creating and Loading](#creating-and-loading)
5. [Moving Between Versions](#moving-between-versions)
6. [Tradeoffs](#tradeoffs)

---

### The Problem

Saved models, and the code that uses them, often outlive the class that wrote them.

Many changes can be made in place. A new field can take a default, a renamed field can accept its old name through an alias, and a one-off upgrade on load can rewrite older data into the current shape. If everything should move to the new version, start there.

Versioning earns its cost when old and new have to coexist:

- Saved objects should keep the behavior they were created with.
- Existing callers may still depend on the old fields.

In pyswark workflows, for example, `Step.modelVersion` pins a step to one implementation of its model. A workflow saved with version 0 keeps running that implementation after version 1 is added.

---

### A Family of Versions

The idea is to keep each version as its own class and group those classes into a family.

The examples below live in a module named `blog.py`. Mark the original `Character` as version 0, then add a subclass that changes how `label()` behaves.

```python
from pyswark.lib.pydantic import BaseModel

class Character( BaseModel ):
    __VERSION__ = 0
    first: str
    last: str
    role: str

    def label( self ):
        return f'{ self.first } { self.last }'

class CharacterV1( Character ):
    __VERSION__ = 1

    def label( self ):
        return f'{ self.last }, { self.first }'
```

Each class registers itself when it is defined. The registry maps a stable family name and a version number to a class. Here the family name is the path of the version 0 class, which is called the anchor.

```python
Character.getVersions()
# {0: 'blog.Character', 1: 'blog.CharacterV1'}
```

The envelope keeps its usual layout. `model` holds the family name, and `contents.version` records which class to use.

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

---

### Changing the Shape

Now suppose a character can have several roles. A subclass would inherit `role`, so version 2 is a sibling that replaces `role: str` with `roles: list[str]`.

```python
class CharacterV2( BaseModel ):
    __MODEL_URI__ = 'blog.Character'
    __VERSION__ = 2
    first: str
    last: str
    roles: list[str]

    def label( self ):
        return f'{ self.last }, { self.first }'
```

`__MODEL_URI__` puts the sibling in the same family. Reusing `blog.Character` means earlier dumps still resolve to that family.

---

### Creating and Loading

Calling `Character(...)` builds the latest version. Pass `version=n` to pin a specific one.

```python
scully = Character( first='Dana', last='Scully', roles=[ 'Special Agent', 'Doctor' ])
type( scully ).__name__
# 'CharacterV2'

skinner = Character( first='Walter', last='Skinner', role='Assistant Director', version=1 )
type( skinner ).__name__
# 'CharacterV1'
```

`fromJson` looks up the family and the saved version, so an object comes back as the class that wrote it.

```mermaid
flowchart TB
  dump["Saved dump"]
  uri["model: blog.Character"]
  ver["contents.version: 0"]
  registry["Registry lookup"]
  obj["Character, version 0"]

  dump --> uri
  dump --> ver
  uri --> registry
  ver --> registry
  registry --> obj
```

```python
restored = Character.fromJson( saved )
type( restored ).__name__
# 'Character'
restored.label()
# 'Fox Mulder'
```

A dump saved before the family existed has no `version` and loads as version 0. An unknown version is rejected.

```python
legacy = '{"model": "blog.Character", "contents": {"first": "Fox", "last": "Mulder", "role": "Special Agent"}}'
Character.fromJson( legacy ).version
# 0

Character.fromDict({ 'model': 'blog.Character', 'contents': { 'version': 9 }})
# ValueError: Unknown version 9 for versioned model 'blog.Character'
```

The same lookup applies to nested fields. A field typed as `Character` accepts any version in the family, and each one keeps its own fields when saved.

```python
class TvShow( BaseModel ):
    title: str
    characters: list[Character]

show = TvShow( title='The X-Files', characters=[ mulder, skinner, scully ])
show = TvShow.fromJson( show.toJson() )

[ type( c ).__name__ for c in show.characters ]
# ['Character', 'CharacterV1', 'CharacterV2']
[ c.label() for c in show.characters ]
# ['Fox Mulder', 'Skinner, Walter', 'Scully, Dana']
```

---

### Moving Between Versions

When two versions share their fields, `cloneAsVersion` copies them into the target class.

```python
mulderV1 = mulder.cloneAsVersion( 1 )
mulderV1.label()
# 'Mulder, Fox'
```

`cloneAsVersion` copies fields as they are, so it cannot turn `role` into `roles`. For a change in shape, write a small function that maps the fields explicitly.

```python
def toV2( character ):
    return CharacterV2(
        first=character.first,
        last=character.last,
        roles=[ character.role ],
    )

toV2( mulder ).toJson()
'''
{
  "model": "blog.Character",
  "contents": {
    "version": 2,
    "first": "Fox",
    "last": "Mulder",
    "roles": [
      "Special Agent"
    ]
  }
}
'''
```

---

### Tradeoffs

- Every old class has to be maintained for as long as something may load it.
- Callers that read fields directly must handle each shape. Shared methods such as `label()` keep that code simpler. A sibling is also not an instance of the anchor, so `isinstance(scully, Character)` is `False`.
- The modules that define a family must be imported. `fromJson` imports the module named in `model`. If `__MODEL_URI__` is not an importable path, or a later version lives in a separate module, import those modules first.
- `fromJson` imports whatever module the envelope names, so only load envelopes from sources you trust.

The implementation lives in [base.py][base-code], [registry.py][registry-code], and [ser_des.py][ser-des-code].

And there you have it. Keep each version in its own class, load by version, and convert when you choose to.

Thanks for following along.

[base-code]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark/lib/pydantic/base.py
[registry-code]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark/lib/pydantic/registry.py
[ser-des-code]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark/lib/pydantic/ser_des.py
