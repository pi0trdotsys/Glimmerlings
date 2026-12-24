<div align="center">

# Glimmerlings

**A small world of digital creatures steered by evolving neural networks, living on your server even when nobody is watching.**

🇬🇧 English · [🇵🇱 Polski](README.pl.md)

[![CI](https://github.com/pi0trdotsys/Glimmerlings/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/Glimmerlings/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/Node.js-5FA04E?logo=nodedotjs&logoColor=white)](backend/package.json)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](docker-compose.yml)
[![License](https://img.shields.io/github/license/pi0trdotsys/Glimmerlings)](LICENSE)

[**Getting started**](#getting-started) · [How it works](#how-it-works) · [Report a problem](https://github.com/pi0trdotsys/Glimmerlings/issues)

</div>

Nobody wrote rules that tell these creatures how to find food. Each one is steered by its own tiny neural network, inherited from its parent with small random changes. Those that eat have offspring, and the rest disappear.

You run the world on your own computer or home server and watch it in a browser. It is an experiment. What evolution has managed so far is described in [Project status](#project-status).

## Screenshots

| ![The live meadow with 19 creatures, the statistics panel with the population graph and the system parameters](docs/screenshot-wide.png) | ![Close-up of the pixel-art creatures; the apple marks a hungry one](docs/screenshot-closeup.png) |
|:---:|:---:|
| The live meadow, statistics and settings of the simulation | Close-up: the apple marks a hungry creature |

## Features

- **Brains instead of rules.** Every move comes out of the creature's own neural network. No behaviour is written by hand.
- **Evolution is the only teacher.** A child gets a copy of its parent's network with small random changes. There is no training and no reward function.
- **A world that does not stop.** The simulation runs on the server, also when nobody has the page open.
- **One world for everyone.** All visitors see the same creatures live. The page only draws what the server sends.
- **Moods at a glance.** An apple marks a hungry creature, a heart one that has just eaten, and sparkles a newborn.
- **Live statistics.** Population, food, energy, age, generations, births and deaths, with a graph of the last 3 minutes or so.
- **Settings in plain view.** The panel on the page reads the real values of the simulation from the server.
- **In Polish and English.** The page follows the language of your browser, and you can switch it at the bottom of the page.
- **Survives restarts.** The creatures and their networks are saved to a database every 30 seconds and when the server shuts down.
- **Optional access from the internet.** Cloudflare Tunnel shows the world to others without opening ports on your router.

## Getting started

### Install

You need Docker with Compose.

```bash
git clone https://github.com/pi0trdotsys/Glimmerlings.git
cd Glimmerlings
cp .env.example .env
```

In `.env` replace `change-me` with your own database password. Use only letters and digits, because the password becomes part of an address. Then start the world:

```bash
docker compose up --build -d backend
```

Open <http://localhost:8080>. The word `backend` at the end matters: without it Compose also starts the Cloudflare Tunnel, which needs a token (see [Access from the internet](#access-from-the-internet)).

### Update

```bash
git pull
docker compose up --build -d backend
```

The creatures stay in the `pgdata` volume. `docker compose down -v` deletes that volume and with it the whole world.

## Access from the internet

1. In the Cloudflare Zero Trust dashboard choose **Networks → Tunnels → Create a tunnel → Docker** and copy the token.
2. Paste it into `.env` as `CLOUDFLARE_TUNNEL_TOKEN`.
3. In the **Public Hostname** settings of the tunnel enter `http://backend:8080`. This is the name of the service from `docker-compose.yml`.
4. Connect your domain to the tunnel in the same dashboard.
5. Run `docker compose up --build -d` on a computer that is always on.

The tunnel only makes outgoing connections, so your router needs no open ports and your home address stays hidden. The cost of the simulation does not depend on the number of viewers. Only the amount of data sent to them grows.

## How it works

```mermaid
flowchart LR
    B["Browsers: draw the world"] <-->|"WebSocket, every step"| N["Node.js server: the whole simulation"]
    N -->|"every 30 seconds"| P[("PostgreSQL: saved creatures")]
    B -.->|"optional, from the internet"| C["Cloudflare Tunnel"]
    C -.-> N
```

The server keeps the world in memory and moves it forward about 8 times per second. In every step each creature looks around, decides, moves, eats and loses a little energy.

| Question | Answer |
|---|---|
| What does a creature sense? | The direction and distance to the nearest food and the nearest neighbour, and its own energy |
| What does it decide? | The direction and speed of its next move |
| What does it inherit? | All 68 numbers of its parent's network. This is its genome |
| How does the genome change? | Each number has a 12% chance of a small random change |
| When does it have a child? | When it has enough energy, at a random moment. A child costs energy and has one parent |
| When does it die? | When its energy runs out |

If fewer than 12 creatures are left, the server adds new ones with random networks, so the world never becomes empty. The upper limit is 150. All values are set in `backend/src/simulation.js` and `backend/src/neuralNet.js`, and the server shows them at `/config`.

## The idea

Glimmerlings is an answer to [*Plaything*](https://en.wikipedia.org/wiki/Plaything_%28Black_Mirror%29), an episode of *Black Mirror* (S07E04). In it a video game from the 1990s turns out to be home to small digital beings that are really alive. Glimmerlings does not claim to be conscious. It borrows one rule from the episode: **nobody writes the behaviour by hand.**

| | Typical simulation | Glimmerlings |
|---|---|---|
| How decisions are made | `if (hungry) moveToward(food)` | by the creature's own neural network |
| What is inherited | a few numbers, such as speed | the whole network |
| What can change over generations | those numbers | the behaviour itself |
| Where it lives | in your browser tab | on a server, also when nobody is watching |

This approach is called neuroevolution. Random changes are the only source of new behaviour, and survival is the only test. Whether any of this counts as "alive" is still an open question.

## Privacy

The page has no accounts, cookies or tracking, and it loads nothing from other servers. If you choose a language, your browser remembers it. There is no sign-in either: anyone who can open the address can watch the world, but cannot change it. If you use Cloudflare Tunnel, the traffic goes through Cloudflare.

## Tech stack

- Node.js with Express, `ws` and `pg` on the server
- HTML and Canvas in the browser, without frameworks and without a build step
- PostgreSQL for the saved state
- Docker Compose, optionally with Cloudflare Tunnel

## Development

| Path | What is inside |
|---|---|
| `backend/src/simulation.js` | the world: creatures, food and settings |
| `backend/src/neuralNet.js` | the neural network and its random changes |
| `backend/src/db.js` | saving and loading the creatures |
| `backend/src/index.js` | the server: page, WebSocket, `/config` and `/health` |
| `frontend/` | the page that draws the world |
| `frontend/i18n.js` | all texts of the page in Polish and English |
| `backend/test/` | tests |

```bash
cd backend
npm install
npm test
```

The database tests run only when `TEST_DATABASE_URL` is set. **They empty the tables, so give them a throwaway database.**

To see the page, start the project with Docker. Outside Docker the server looks for it in `backend/frontend/`, and that folder does not exist in the repository.

## Project status

Stable, with little activity. Known limits:

- Evolution does not get far yet. In three test runs, each lasting 24 hours of world time, the population stayed close to its minimum of 12 and no family line got past generation 9. The probable cause: the networks receive the direction to food as a very small number, so they hardly react to it.
- Food is not saved. After a restart the meadow is empty and fills up again step by step.

Planned: children of two parents, a look inside the network of a clicked creature and, as an option, learning with gradients once evolution stops bringing progress.

## License

[MIT](LICENSE). The creature is a simple pixel drawing made in the code, not a copy of a character from the series.
