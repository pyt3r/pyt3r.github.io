---
layout: page
title: Projects
eyebrow: Work
permalink: /projects/
---

<div class="project-grid">
  <article class="project-card">
    <h2><a href="{{ '/projects/stratvm/' | relative_url }}">StratVM</a></h2>
    <p>Run your own private cloud. Host the apps you choose, such as notes, photos, and private LLMs, on spare computers at home, a Linux server you rent, or a mix of both. Describe the environment once, then provision and deploy it with stratvm.</p>
    <ul class="link-row">
      <li><a href="{{ '/projects/stratvm/' | relative_url }}">Product page</a></li>
      <li><a href="https://github.com/pyt3r/stratvm">stratvm</a></li>
      <li><a href="https://github.com/pyt3r/stratvm-examples">Examples</a></li>
    </ul>
  </article>

  <article class="project-card">
    <h2><a href="{{ '/projects/pyswark/' | relative_url }}">pyswark</a></h2>
    <p>A swiss-army Python library for serialization, unified I/O, data catalogs, and workflows. Use it to move models and files across local disks, object stores, and notebooks with one API.</p>
    <ul class="link-row">
      <li><a href="{{ '/projects/pyswark/' | relative_url }}">Product page</a></li>
      <li><a href="https://github.com/pyt3r/pyswark-lib">GitHub</a></li>
      <li><a href="https://pyswark-lib.readthedocs.io/en/latest/">Docs</a></li>
      <li><a href="https://pypi.org/project/pyswark/">PyPI</a></li>
    </ul>
    <p>Related posts:
      <a href="{% post_url 2025-06-04-intro-to-gluedb %}">Intro to GlueDb</a>,
      <a href="{% post_url 2026-02-25-managing-credentials-with-pyswark-sekrets %}">Sekrets</a>,
      <a href="{% post_url 2024-08-15-pydantic-serialization %}">Pydantic serialization</a>,
      <a href="{% post_url 2026-12-29-pydantic-model-versioning %}">Pydantic model versioning</a>.
    </p>
  </article>

  <article class="project-card">
    <h2><a href="{{ '/projects/gluedb/' | relative_url }}">GlueDb</a></h2>
    <p>Keep the files, settings, and Python objects behind a project in one catalog and reach each one by name. Put a CSV of prices and the window size for an analysis side by side, then load both with the same call. GlueDb ships with pyswark.</p>
    <ul class="link-row">
      <li><a href="{{ '/projects/gluedb/' | relative_url }}">Product page</a></li>
      <li><a href="{% post_url 2025-06-04-intro-to-gluedb %}">Intro to GlueDb</a></li>
    </ul>
  </article>

  <article class="project-card">
    <h2>Springboard</h2>
    <p>Coursework and a capstone from a 4-month Machine Learning for Engineers program. Mini projects cover exploration, classical models, deep learning, and deployment. The capstone predicts next-day Bitcoin price direction with time-aware validation.</p>
    <ul class="link-row">
      <li><a href="https://github.com/pyt3r/springboard-package">GitHub</a></li>
    </ul>
  </article>
</div>
