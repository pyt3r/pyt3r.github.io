---
layout: page
title: Stratum
eyebrow: Project
permalink: /projects/stratum/
mermaid: true
---

Stratum is a local-first infrastructure platform for self-hosting, homelabs, and reproducible environments. [vmboot](https://github.com/pyt3r/stratum-vmboot) turns one inventory file into a small lab of Vagrant VMs. Each guest is Debian with Docker. vmboot joins it to a Tailscale tailnet and keeps its containers current.

## The problem

Homelab and self-hosted setups often start as a one-off VM plus a compose file. The next machine needs a different hypervisor recipe. Access depends on forwarded ports. Rebuilding the same environment later means reconstructing steps from memory.

## What it gives you

- **One inventory.** Hosts, VMs, and lab settings live in `vm/inventory.toml`.
- **Same boxes on macOS and Linux.** QEMU on macOS and libvirt on Linux boot the same published boxes. Guests are amd64: full speed on Intel or AMD, slower under emulation elsewhere.
- **Tailscale access.** Guests join the tailnet, so you reach the lab without a pile of one-off port maps.
- **Worked labs.** [stratum-examples](https://github.com/pyt3r/stratum-examples) walks through complete labs, starting with a personal notes server.

On the machine that owns a VM, `vmboot host` wraps Vagrant. Inside the guest, `vmboot guest` runs Docker Compose. An admin VM with Komodo and a private registry VM are optional.

## Architecture

```mermaid
flowchart TB
  host["Host: macOS or Linux"]
  inventory["vm/inventory.toml"]
  cli["vmboot"]
  vagrant["Vagrant"]
  guest["Debian guest with Docker"]
  tailnet["Tailscale tailnet"]
  stack["Guest containers"]

  host --> inventory
  inventory --> cli
  cli --> vagrant
  vagrant --> guest
  cli --> tailnet
  guest --> tailnet
  guest --> stack
```

## From define to operate

The shared lab workflow is:

```mermaid
flowchart LR
  define["Define"]
  provision["Provision"]
  configure["Configure"]
  deploy["Deploy"]
  operate["Operate"]

  define --> provision --> configure --> deploy --> operate
```

1. **Define** the lab in `vm/inventory.toml`, the guest overlay, and any lab Komodo actions.
2. **Provision** the VM with `vmboot host create`.
3. **Configure** Tailscale, Caddy, and the guest stack from that inventory.
4. **Deploy** the app. A one-VM lab deploys its own stacks when create finishes.
5. **Operate** the guest: open the app, stop and start, then delete when you are done.

## How to start

You need Vagrant, Python 3.12 or newer, and a Tailscale account. On macOS, install QEMU and the `vagrant-qemu` plugin. On Linux, install QEMU, libvirt, and the `vagrant-libvirt` plugin.

<ol class="how-to">
  <li><code>pip install vmboot</code></li>
  <li><code>vmboot init</code></li>
  <li><code>vmboot create</code></li>
</ol>

`vmboot init` writes a starter inventory. `vmboot create` then builds the VM, installs Docker, and joins the tailnet. The first worked lab in the examples repo boots a personal notes server on one VM.

## Links

<ul class="link-row">
  <li><a href="https://github.com/pyt3r/stratum-vmboot">stratum-vmboot</a></li>
  <li><a href="https://github.com/pyt3r/stratum-examples">stratum-examples</a></li>
  <li><a href="https://pypi.org/project/vmboot/">PyPI vmboot</a></li>
</ul>
