---
layout: post
title:  A Simple Trick to (De)serialize Any Pydantic Model
date:   2024-08-15 12:00:00 -0000
tags: pydantic, python, serializaton, typing
mermaid: true
---
> **Note:**  
> A version of this post was also published on [LevelUpCoding][level-up-coding].

<br>

`Pydantic` provides serialization methods to export its model objects.

But what if a developer needs to import, or deserialize, the serialized form of a model object?

1. [Without The Trick](#without-any-tricks)
2. [With The Trick](#with-the-trick)
3. [One More Example](#one-more-example)

--- 

### Without the Trick

First, let’s see how a developer might do so using native `pydantic`:

( *excerpted from [pyswark-package/src/pyswark/examples/ser_des.py][example-code]* )

```python
mulder = Character( first='Fox', last='Mulder', role='Special Agent' )

# Step 1
mulder_model_dump = mulder.model_dump()
# {'first': 'Fox', 'last': 'Mulder', 'role': 'Special Agent'}

# Step 2
mulder_json_dump = json.dumps( mulder_model_dump )
# '{"first": "Fox", "last": "Mulder", "role": "Special Agent"}'

# Step 3
mulder_model_dump = json.loads( mulder_json_dump )
# {'first': 'Fox', 'last': 'Mulder', 'role': 'Special Agent'}

# Step 4
mulder = Character( **mulder_model_dump )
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

mulder = ser_des.fromJson( mulder_json_dump )
```

By embedding the `model` metadata, the developer no longer needs to be aware of the model class associated with the serialized data.

In turn, the trick — implemented under [pyswark-package/src/pyswark/lib/pydantic/ser_des.py][impl-code] — 
is to manage this association by dynamically importing the `model` class with [`pyswark.lib.locate`][locate-code] and validating its serialized `contents` during deserialization.

The resulting (de)serialization process reduces from four steps to just two.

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

Versioned model families keep the same envelope. The family URI stays in `model`, and the selected implementation version is stored inside `contents.version`. On load, the registry resolves that version to the matching class. [Keep Old Pydantic Dumps Loading After a Model Change]({% post_url 2026-12-29-pydantic-model-versioning %}) walks through that.

--- 

### One More Example

To demonstrate that the trick truly works for any model, let’s look at one more example:

```python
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

xFiles = ser_des.fromJson( xFiles_json_dump )
```

In this example, what’s especially elegant is that the developer only needs to include the top-level `model`— in this case, 
`TvShow` — and `pydantic` natively takes care of the lower-level models, `mulder` and `scully`…

And there you have it! A simple trick to streamline your `pydantic` (de)serialization process.

Thanks for following along.

[level-up-coding]: https://levelup.gitconnected.com/a-simple-trick-to-de-serialize-any-pydantic-model-565abd0dc12f
[example-code]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark/examples/ser_des.py
[impl-code]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark/lib/pydantic/ser_des.py
[locate-code]: https://github.com/pyt3r/pyswark-lib/blob/master/pyswark-package/src/pyswark/lib/locate.py
