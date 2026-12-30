---
layout: post
title:  A Simple Trick to (De)serialize Any Pydantic Model
date:   2024-08-15 12:00:00 -0000
tags: pydantic, python, serialization, typing
mermaid: true
---
> **Note:**  
> A version of this post was also published on [LevelUpCoding][level-up-coding].

<br>

`Pydantic` provides methods to serialize its model objects and to deserialize them again when the model class is known.

But what if a developer needs to deserialize the serialized form of a model object without knowing which class it came from?

1. [Without The Trick](#without-the-trick)
2. [With The Trick](#with-the-trick)
3. [One More Example](#one-more-example)

--- 

### Without the Trick

First, let’s see how a developer might do so using native `pydantic`:

( *excerpted from [pyswark-package/src/pyswark/examples/ser_des.py][example-code]* )

```python
# from: pyswark.examples.ser_des

import json
from pydantic import BaseModel


class Character( BaseModel ):
    first: str
    last: str
    role: str

    def printInfo( self ):
        print( f"{ self.first } { self.last } plays the role of { self.role }." )


mulder = Character( first='Fox', last='Mulder', role='Special Agent' )
mulder.printInfo()
# prints: Fox Mulder plays the role of Special Agent.

# == Step 1 ==
mulder_model_dump = mulder.model_dump()
# {'first': 'Fox', 'last': 'Mulder', 'role': 'Special Agent'}

# == Step 2 ==
mulder_json_dump = json.dumps( mulder_model_dump )
# '{"first": "Fox", "last": "Mulder", "role": "Special Agent"}'

# == Step 3 ==
mulder_model_dump = json.loads( mulder_json_dump )
# {'first': 'Fox', 'last': 'Mulder', 'role': 'Special Agent'}

# == Step 4 ==
mulder = Character( **mulder_model_dump )
mulder.printInfo()
# prints: Fox Mulder plays the role of Special Agent.
```

The process of serializing and deserializing `mulder` can be generalized into the following four steps.

```mermaid
flowchart LR
  subgraph ser["Serialization"]
    model["Pydantic Model Object"]
    dump["Python Dictionary"]
    json["JSON String"]
    model -->|"1 model_dump"| dump
    dump -->|"2 json.dumps"| json
  end
  subgraph de["Deserialization"]
    json2["JSON String"]
    loaded["Python Dictionary"]
    model2["Pydantic Model Object"]
    json2 -->|"3 json.loads"| loaded
    loaded -->|"4 Model(**dict)"| model2
  end
```

Seems fine, *right*?

Well, not exactly.

Upon closer inspection, **Step 4** proves to be inconvenient and problematic.

For instance, if a developer blindly encounters a serialized form of `mulder`, how would they know how to instantiate it?

In other words, only a developer with prior knowledge of the serialized data would understand that they need to import 
the `Character` class in order to instantiate the `mulder` object.

--- 

### With The Trick

Let’s revisit the previous example with a small adjustment.

This time, before serialization, we’ll embed a line of metadata into the json dump, as follows:

```python
# from: pyswark.examples.ser_des

from pyswark.lib.pydantic import ser_des


mulder = Character( first='Fox', last='Mulder', role='Special Agent' )

# == Step 1 ==
mulder_json_dump = ser_des.toJson( mulder, indent=2 )
'''
{
  "model": "pyswark.examples.ser_des.Character",
  "contents": {
    "first": "Fox",
    "last": "Mulder",
    "role": "Special Agent"
  }
}
'''

# == Step 2 ==
mulder = ser_des.fromJson( mulder_json_dump )
mulder.printInfo()
# prints: Fox Mulder plays the role of Special Agent.
```

By embedding the `model` metadata, the developer no longer needs to be aware of the model class associated with the serialized data.

In turn, the trick — implemented under [pyswark-package/src/pyswark/lib/pydantic/ser_des.py][impl-code] — 
is to manage this association by dynamically importing the `model` class with [`pyswark.lib.locate`][locate-code] and validating its serialized `contents` during deserialization.

Because `fromJson` imports whatever module `model` names, only load serialized data from sources you trust.

The resulting (de)serialization process takes two calls.

```mermaid
flowchart LR
  subgraph ser["Serialization"]
    model["Pydantic Model Object"]
    json["JSON String"]
    model -->|"1 ser_des.toJson"| json
  end
  subgraph de["Deserialization"]
    json2["JSON String"]
    model2["Pydantic Model Object"]
    json2 -->|"2 ser_des.fromJson"| model2
  end
```

Native `pydantic` can also do this in two calls, with `model_dump_json()` and `model_validate_json()`. The real gain here is that the code loading the data does not need to know the class.

--- 

### One More Example

To demonstrate that the trick truly works for any model, let’s look at one more example:

```python
# from: pyswark.examples.ser_des

from typing import List
from pydantic import Field


class TvShow( BaseModel ):
    title: str
    genre: str
    seasons: int
    characters: List[ Character ] = Field( default_factory=list )

    def printInfo( self ):
        print( f"{ self.title } is of the { self.genre } genre with a total of { self.seasons } seasons." )
        if self.characters:
            print( "The show features the following characters:" )
            for character in self.characters:
                character.printInfo()


mulder = Character( first='Fox', last='Mulder', role='Special Agent' )
scully = Character( first='Dana', last='Scully', role='Special Agent & Forensic Pathologist' )

xFiles = TvShow( title='The X-Files', genre='Science Fiction', seasons=11, characters=[ mulder ] )
xFiles.characters.append( scully )

xFiles.printInfo()
# prints:
#    The X-Files is of the Science Fiction genre with a total of 11 seasons.
#    The show features the following characters:
#    Fox Mulder plays the role of Special Agent.
#    Dana Scully plays the role of Special Agent & Forensic Pathologist.

# == Step 1 ==
xFiles_json_dump = ser_des.toJson( xFiles, indent=2 )
'''
{
  "model": "pyswark.examples.ser_des.TvShow",
  "contents": {
    "title": "The X-Files",
    "genre": "Science Fiction",
    "seasons": 11,
    "characters": [
      {
        "first": "Fox",
        "last": "Mulder",
        "role": "Special Agent"
      },
      {
        "first": "Dana",
        "last": "Scully",
        "role": "Special Agent & Forensic Pathologist"
      }
    ]
  }
}
'''

# == Step 2 ==
xFiles = ser_des.fromJson( xFiles_json_dump )
xFiles.printInfo()
# prints:
#    The X-Files is of the Science Fiction genre with a total of 11 seasons.
#    The show features the following characters:
#    Fox Mulder plays the role of Special Agent.
#    Dana Scully plays the role of Special Agent & Forensic Pathologist.
```

In this example, what’s especially elegant is that the developer only needs to include the top-level `model`— in this case, 
`TvShow` — and `pydantic` natively takes care of the lower-level models, `mulder` and `scully`…

Versioned model families keep the same envelope. The family URI stays in `model`, and the selected implementation version is stored inside `contents.version`. On load, the registry resolves that version to the matching class. [An Approach for Versioning Pydantic Models]({% post_url 2026-12-29-pydantic-model-versioning %}) walks through that.
And there you have it! A simple trick to streamline your `pydantic` (de)serialization process.

Thanks for following along.

[level-up-coding]: https://levelup.gitconnected.com/a-simple-trick-to-de-serialize-any-pydantic-model-565abd0dc12f
[example-code]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark/examples/ser_des.py
[impl-code]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark/lib/pydantic/ser_des.py
[locate-code]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark/lib/locate.py
