---
layout: page
title: StratVM
eyebrow: Project
permalink: /projects/stratvm/
redirect_from:
  - /projects/stratum/
  - /projects/stratum
mermaid: true
---

StratVM lets you run your own private cloud. Host the apps you choose, such as notes, photos, and private LLMs, on spare computers at home, a Linux server you rent, or a mix of both. [stratvm](https://github.com/pyt3r/stratvm) is the command-line tool that turns one inventory file into Debian VMs with Docker and Tailscale access.

## The problem

A private server usually starts as a one-off virtual machine, a set of OS packages, a Docker compose file, and a remote-access recipe. The next machine needs a different hypervisor path. Reaching the app often means forwarded ports. Rebuilding the same environment later means reconstructing those steps from memory.

## The solution

Describe the environment once in `vm/inventory.toml`. Then provision, connect, and deploy through a repeatable workflow: create the VM, join the tailnet, and bring the app up.

## What you can build

- **A personal notes server.** The first [stratvm-examples](https://github.com/pyt3r/stratvm-examples) lab boots notes on one VM, with Tailscale and Caddy in front.
- **Other worked labs.** Split notes across VMs, recover from a crash, edit on the host, publish through a private registry, or run a house dashboard and a cold-chain control tower.
- **The same lab on macOS and Linux.** QEMU on macOS and libvirt on Linux boot the same published boxes. Guests are amd64 Debian. They run at full speed on Intel or AMD. On Apple Silicon, QEMU emulates that amd64 guest, so boot and app start are slower. The same box still boots. arm64 boxes are not supported.

## Architecture

```mermaid
flowchart TB
  you["You: CLI, inventory, browser"]
  cli["stratvm"]
  host["Host: Vagrant"]
  qemu["macOS: QEMU"]
  libvirt["Linux: libvirt"]
  guest["Debian guest: Docker, Tailscale, guest config"]
  apps["Apps: Compose, Caddy, optional Komodo"]
  tailnet["Tailscale tailnet"]

  you --> cli --> host
  host --> qemu --> guest
  host --> libvirt --> guest
  guest --> apps
  you --> tailnet --> guest
```

Host commands such as `stratvm create` and `stratvm start` run on the machine that owns the VM and wrap Vagrant. Guest commands such as `stratvm guest update` run inside the VM and manage Docker Compose. You open the app over the Tailscale tailnet. An admin VM with Komodo and a private registry VM are optional.

## Design philosophy

The job is a small local lab: Debian VMs, Docker, Tailscale, and Compose. Inventory is a local file. There is no remote state backend.

One CLI covers host lifecycle and guest config, so a first lab can start from `stratvm setup`, `stratvm init`, and `stratvm create`. Vagrant is the current VM backend. Host commands such as `stratvm create` wrap Vagrant on the machine that owns the VM. Guest commands such as `stratvm guest update` run Compose inside the VM.

Secrets stay in gitignored `secrets/`. Each guest gets its own Tailscale OAuth client, limited to that guest's tag.

Terraform, Ansible, and Nix remain the right tools for cloud fleets, config drift, and package graphs. StratVM is the smaller loop: describe the lab, create it, open the app, tear it down.

## From define to operate

The shared lab workflow is:

```mermaid
flowchart TB
  define["Define"]
  provision["Provision"]
  configure["Configure"]
  deploy["Deploy"]
  operate["Operate"]

  define --> provision --> configure --> deploy --> operate
```

1. **Define** the lab in `vm/inventory.toml`, the guest overlay, and any lab Komodo actions.
2. **Provision** the VM with `stratvm create <vm>`.
3. **Configure** Tailscale, Caddy, and the guest stack from that inventory.
4. **Deploy** the app. A one-VM lab deploys its own stacks when create finishes.
5. **Operate** the guest: `stratvm status`, `stratvm open <vm>`, `stratvm stop` / `stratvm start <vm>`, then `stratvm delete <vm>` when you are done.

## How to start

You need a Tailscale account. On macOS, install the CLI with Homebrew. `pipx install stratvm` and `uv tool install stratvm` are the Python install paths. `stratvm setup` installs Vagrant and the hypervisor tools. `stratvm doctor` checks that they are ready.

<ol class="how-to">
  <li><code>brew install pyt3r/tap/stratvm</code></li>
  <li><code>stratvm setup</code></li>
  <li><code>stratvm doctor</code></li>
  <li><code>stratvm init</code></li>
  <li><code>stratvm create dev</code></li>
</ol>

`stratvm init` writes a starter inventory for a VM named `dev`. Create needs that guest's Tailscale OAuth secret in `secrets/vms/dev/tailscale.env`. Setup does not write that secret. Then `stratvm create dev` builds the VM, installs Docker, and joins the tailnet. `stratvm status` shows the lab after create. `stratvm host create dev` is the same command. The first worked lab in the examples repo boots a personal notes server on one VM.

Auth keys and tokens live in `secrets/`, which is gitignored. Inventory holds names, tags, and non-secret settings, never `TS_AUTHKEY` or `ghcr-token`. Each guest uses its own Tailscale OAuth client, limited to that guest's tag. `stratvm setup` does not write those secrets. `stratvm tailscale-client <vm>` can provision the guest client after the lab exists. `secrets/ghcr-token` is only for private GHCR images.

## Links

<ul class="link-row">
  <li><a href="https://github.com/pyt3r/stratvm">stratvm</a></li>
  <li><a href="https://github.com/pyt3r/stratvm-examples">stratvm-examples</a></li>
  <li><a href="https://pypi.org/project/stratvm/">PyPI stratvm</a></li>
</ul>
