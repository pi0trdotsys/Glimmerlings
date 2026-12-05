# Glimmerlings

**Persistent neuroevolved digital creatures that learn to survive · Trwałe, ewoluujące neuronowo cyfrowe stworzenia, które uczą się przetrwać**

🇬🇧 English · [🇵🇱 Polski](README.pl.md)

[![License](https://img.shields.io/github/license/pi0trdotsys/Glimmerlings)](LICENSE)
[![Node.js](https://img.shields.io/badge/runtime-node_20-3ddc84?style=flat-square&logo=node.js&logoColor=white)](backend/package.json)
[![PostgreSQL](https://img.shields.io/badge/state-postgres_16-22d3ee?style=flat-square&logo=postgresql&logoColor=white)](docker-compose.yml)

**`not scripted` · `not rendered` · `grown`**

A small, closed world of digital creatures whose only inheritance is a neural network. No creature is told how to survive - each one is born with a brain shaped entirely by which of its ancestors *managed not to die*. The world never resets. It doesn't pause when no one is looking at it.

<p align="center">
  <img src="docs/screenshot-wide.png" alt="Glimmerlings - the live ecosystem, full population view" width="100%" />
</p>
<p align="center"><sub>A live capture of the actual running world - not a mockup. The stats panel updates every tick; the population graph fills in as you watch.</sub></p>

## Features

- A persistent, server-authoritative world of digital creatures: it never resets and keeps running whether or not anyone is watching.
- Behaviour comes from evolved neural networks (neuroevolution): the genome is the network's weights, mutation is the only source of novelty, selection is the only teacher.
- Pixel-art creatures with live mood indicators (hungry, just fed, newborn).
- Live stats panel (avg energy/age/generation, food, births/deaths) with a population sparkline.
- Every visitor watches the same live population over WebSocket; the frontend only renders.
- State snapshot to PostgreSQL every 30s, so a container restart resumes evolution.
- Optional public access from a home server through a Cloudflare Tunnel (no open router ports).

## Tech stack

- Backend: Node.js (Express, `ws`, `pg`), run in Docker
- Frontend: static HTML + Canvas viewer
- Database: PostgreSQL 16
- Docker Compose; optional Cloudflare Tunnel (`cloudflared`)

## Getting started

```bash
git clone git@github.com:pi0trdotsys/Glimmerlings.git
cd Glimmerlings
cp .env.example .env    # set POSTGRES_PASSWORD
docker compose up --build
```

Open [`http://localhost:8080`](http://localhost:8080).

### Going public from a home server

1. Cloudflare Zero Trust dashboard → **Networks → Tunnels → Create a tunnel → Docker**. Copy the token.
2. Paste it as `CLOUDFLARE_TUNNEL_TOKEN` in `.env`.
3. In the tunnel's **Public Hostname** config, point it at `http://backend:8080` (the service name from `docker-compose.yml`).
4. Attach your domain to the tunnel from the same dashboard.
5. `docker compose up -d` on the box that never sleeps.

Simulation cost stays flat regardless of viewer count - only the WebSocket broadcast scales with audience, and that's cheap.

## Project status

Stable / low activity

## License

MIT - see [LICENSE](LICENSE).

## 🪞 the reference point

This project is a direct answer to **[Plaything](https://en.wikipedia.org/wiki/Plaything_(Black_Mirror))** - *Black Mirror* S07E04. In it, a 1990s video game turns out to host a society of small digital beings that are, within the fiction, actually alive: not animated, not simulated for show, but running minds that experience their own continuity.

Glimmerlings doesn't claim sentience - nobody sane would. What it borrows from the episode is the one design constraint that made those creatures unsettling instead of cute: **behavior that was never hand-authored.** Every movement here is the output of a neural network forward-pass, and every network exists only because it was good enough, in a prior generation, to not starve.

## 🧠 what "alive" means here

| | Scripted ecosystem | Glimmerlings |
|---|---|---|
| decision making | `if (hungry) moveToward(food)` | forward-pass through an evolved neural net |
| what's inherited | a few numeric traits | the network's weights - the whole brain |
| what improves across generations | trait values | the *behavior itself* |
| where it lives | your browser tab | a server, continuously, whether you're watching or not |

No gradient descent, no reward function, no backprop - this is **neuroevolution**: the genome *is* the network's weights, mutation is the only source of novelty, and natural selection is the only teacher. It's a cheap, fast, honest way to make "learned to survive" literally true rather than a metaphor.

<p align="center">
  <img src="docs/screenshot-closeup.png" alt="Close-up of pixel-art Glimmerlings foraging on the meadow" width="70%" />
</p>
<p align="center"><sub>Hue drift within one gold-amber species range · 🍎 hunger marker · the decorative meadow layer.</sub></p>

## 🗺️ architecture

<svg viewBox="0 0 760 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Glimmerlings system architecture diagram">
  <rect x="0" y="0" width="760" height="400" rx="14" fill="#05070a" stroke="#16241c" stroke-width="1"/>
  <text x="24" y="32" style="font-family:'Courier New',monospace;font-size:13px;letter-spacing:2px;fill:#3ddc84;">// SYSTEM ARCHITECTURE</text>

  <text x="420" y="72" text-anchor="middle" style="font-size:22px;">🧠</text>
  <text x="460" y="72" text-anchor="middle" style="font-size:22px;">🧠</text>
  <text x="500" y="72" text-anchor="middle" style="font-size:22px;">🧠</text>
  <text x="460" y="94" text-anchor="middle" style="font-family:'Courier New',monospace;font-size:11px;fill:#9fb8ac;">every visitor's browser</text>

  <line x1="460" y1="100" x2="460" y2="148" stroke="#3ddc84" stroke-width="1.5"/>
  <polygon points="453,140 467,140 460,150" fill="#3ddc84"/>
  <text x="468" y="128" style="font-family:'Courier New',monospace;font-size:10px;fill:#3ddc84;">ws://</text>

  <rect x="30" y="150" width="210" height="90" rx="10" fill="#0d1410" stroke="#f59e0b" stroke-width="1.5"/>
  <text x="50" y="178" style="font-family:'Courier New',monospace;font-size:14px;fill:#eafff0;">🌐 Cloudflare Tunnel</text>
  <text x="50" y="198" style="font-family:'Courier New',monospace;font-size:11px;fill:#9fb8ac;">no open router ports</text>
  <text x="50" y="214" style="font-family:'Courier New',monospace;font-size:11px;fill:#9fb8ac;">home IP stays hidden</text>

  <line x1="240" y1="195" x2="298" y2="195" stroke="#f59e0b" stroke-width="1.5"/>
  <polygon points="288,188 288,202 300,195" fill="#f59e0b"/>
  <text x="245" y="185" style="font-family:'Courier New',monospace;font-size:10px;fill:#f59e0b;">public ingress</text>

  <rect x="300" y="150" width="230" height="90" rx="10" fill="#0d1410" stroke="#3ddc84" stroke-width="1.5"/>
  <text x="320" y="178" style="font-family:'Courier New',monospace;font-size:14px;fill:#eafff0;">⚙️ Node.js engine</text>
  <text x="320" y="198" style="font-family:'Courier New',monospace;font-size:11px;fill:#9fb8ac;">world tick · neuroevolution</text>
  <text x="320" y="214" style="font-family:'Courier New',monospace;font-size:11px;fill:#9fb8ac;">WebSocket broadcast</text>

  <line x1="415" y1="240" x2="415" y2="278" stroke="#22d3ee" stroke-width="1.5"/>
  <polygon points="408,270 422,270 415,280" fill="#22d3ee"/>
  <text x="425" y="264" style="font-family:'Courier New',monospace;font-size:10px;fill:#22d3ee;">snapshot</text>

  <rect x="300" y="280" width="230" height="80" rx="10" fill="#0d1410" stroke="#22d3ee" stroke-width="1.5"/>
  <text x="320" y="306" style="font-family:'Courier New',monospace;font-size:14px;fill:#eafff0;">🗄️ PostgreSQL</text>
  <text x="320" y="324" style="font-family:'Courier New',monospace;font-size:11px;fill:#9fb8ac;">genomes · population · every 30s</text>

  <text x="24" y="384" style="font-family:'Courier New',monospace;font-size:11px;fill:#5b6d64;">one persistent world · zero resets · alive whether anyone is watching or not</text>
</svg>

- **`backend/`** - Node.js. Holds the entire world in memory and ticks it every ~120ms: creatures sense, decide (via their network), move, eat, starve, reproduce with a mutated copy of their genome. Broadcasts state to every connected client over WebSocket. Also serves `GET /config` - a one-time snapshot of the static simulation constants (network shape, mutation rate, energy/reproduction thresholds, world size), so the frontend's technical panel reads real values instead of a hand-copied, driftable duplicate.
- **`frontend/`** - static Canvas viewer. Renders only - it never simulates. Every visitor watches the same live population, not a private copy. Layout is fully fluid: the world canvas claims whatever space is left after the stats/technical panels below it, on anything from a phone to an ultrawide monitor.
- **PostgreSQL** - a full snapshot (positions, energy, genomes) every 30s, so a container restart resumes evolution instead of restarting it.
- **Cloudflare Tunnel** - the outbound-only path that makes a home server publicly reachable without opening a single port or leaking the home IP.

## 🧬 the genome, precisely

- **inputs** → direction/distance to nearest food, current energy, direction/distance to nearest neighbor
- **outputs** → movement vector
- **genome** → the network's weights, flattened into one array
- **reproduction** → copy parent genome → mutate → done (asexual, for now)
- **selection** → genomes that keep their creature fed and un-eaten-by-nothing get to reproduce; the rest simply stop appearing in the next broadcast

## 🧭 roadmap

- [x] neuroevolved brains replacing hand-coded behavior
- [x] persistent, server-authoritative world
- [x] pixel-art creatures with live mood indicators (🍎 hungry · ❤️ just fed · ✨ newborn)
- [ ] two-parent crossover, not just mutation
- [x] a live stats panel (avg energy/age/generation, food, births/deaths) with a population sparkline
- [ ] click a creature → inspect its genome live
- [ ] optional gradient-based RL path once neuroevolution plateaus

---

*Whether any of this counts as "alive" is, appropriately, still an open question.*
