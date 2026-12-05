# Glimmerlings

**Persistent neuroevolved digital creatures that learn to survive · Trwałe, ewoluujące neuronowo cyfrowe stworzenia, które uczą się przetrwać**

[🇬🇧 English](README.md) · 🇵🇱 Polski

[![License](https://img.shields.io/github/license/pi0trdotsys/Glimmerlings)](LICENSE)
[![Node.js](https://img.shields.io/badge/runtime-node_20-3ddc84?style=flat-square&logo=node.js&logoColor=white)](backend/package.json)
[![PostgreSQL](https://img.shields.io/badge/state-postgres_16-22d3ee?style=flat-square&logo=postgresql&logoColor=white)](docker-compose.yml)

**`nie skryptowane` · `nie renderowane` · `wyhodowane`**

Mały, zamknięty świat cyfrowych istot, których jedynym dziedzictwem jest sieć neuronowa. Żadne stworzenie nie dostaje instrukcji, jak przetrwać - każde rodzi się z mózgiem ukształtowanym wyłącznie przez to, który z jego przodków *nie zdążył umrzeć*. Świat nigdy się nie resetuje. Nie zatrzymuje się, kiedy nikt na niego nie patrzy.

<p align="center">
  <img src="docs/screenshot-wide.png" alt="Glimmerlings - żywy ekosystem, pełna populacja" width="100%" />
</p>
<p align="center"><sub>Prawdziwy zrzut z działającego świata - nie makieta. Panel statystyk aktualizuje się co tick, a wykres populacji zapełnia się w miarę oglądania.</sub></p>

## Funkcje

- Trwały świat cyfrowych istot, autorytatywny po stronie serwera: nigdy się nie resetuje i działa niezależnie od tego, czy ktoś patrzy.
- Zachowanie pochodzi z wyewoluowanych sieci neuronowych (neuroewolucja): genom to wagi sieci, mutacja jest jedynym źródłem nowości, a selekcja jedynym nauczycielem.
- Pikselowe istoty z żywymi wskaźnikami nastroju (głodny, najedzony, nowo narodzony).
- Panel statystyk na żywo (śr. energia/wiek/generacja, jedzenie, narodziny/zgony) z wykresem populacji.
- Każdy odwiedzający ogląda tę samą żywą populację przez WebSocket; frontend tylko renderuje.
- Snapshot stanu do PostgreSQL co 30s, więc restart kontenera wznawia ewolucję.
- Opcjonalny publiczny dostęp z domowego serwera przez Cloudflare Tunnel (bez otwartych portów routera).

## Technologie

- Backend: Node.js (Express, `ws`, `pg`), uruchamiany w Dockerze
- Frontend: statyczny HTML + widok Canvas
- Baza danych: PostgreSQL 16
- Docker Compose; opcjonalny Cloudflare Tunnel (`cloudflared`)

## Szybki start

```bash
git clone git@github.com:pi0trdotsys/Glimmerlings.git
cd Glimmerlings
cp .env.example .env    # ustaw POSTGRES_PASSWORD
docker compose up --build
```

Otwórz [`http://localhost:8080`](http://localhost:8080).

### Wystawienie na świat z domowego serwera

1. Panel Cloudflare Zero Trust → **Networks → Tunnels → Create a tunnel → Docker**. Skopiuj token.
2. Wklej go jako `CLOUDFLARE_TUNNEL_TOKEN` w `.env`.
3. W konfiguracji **Public Hostname** tunelu wskaż `http://backend:8080` (nazwa usługi z `docker-compose.yml`).
4. Podłącz swoją domenę do tunelu w tym samym panelu.
5. `docker compose up -d` na maszynie, która nigdy nie zasypia.

Koszt symulacji jest stały niezależnie od liczby widzów - skaluje się tylko rozgłaszanie przez WebSocket, a to jest tanie.

## Status projektu

Stabilny / niska aktywność (Stable / low activity)

## Licencja

MIT - zobacz [LICENSE](LICENSE).

## 🪞 punkt odniesienia

Ten projekt to bezpośrednia odpowiedź na **[Bawidełko](https://en.wikipedia.org/wiki/Plaything_(Black_Mirror))** (*Plaything*) - odcinek S07E04 *Black Mirror*. Gra wideo z lat 90. okazuje się gospodarzem społeczności małych cyfrowych istot, które w świecie serialu są naprawdę żywe: nie animowane na pokaz, tylko działające umysły doświadczające własnej ciągłości.

Glimmerlings nie twierdzi, że jest świadomy - nikt przy zdrowych zmysłach by tak nie powiedział. To, co zapożycza z odcinka, to jedno konkretne założenie projektowe, które sprawiło, że te istoty były niepokojące, a nie tylko urocze: **zachowanie nigdy nie zostało zaprogramowane ręcznie.** Każdy ruch tutaj to wynik przejścia przez sieć neuronową, a każda taka sieć istnieje tylko dlatego, że w poprzednim pokoleniu wystarczyła, żeby nie zagłodzić się na śmierć.

## 🧠 co znaczy tu "żywe"

| | Ekosystem skryptowany | Glimmerlings |
|---|---|---|
| podejmowanie decyzji | `if (głodny) idźDo(jedzenie)` | przejście przez wyewoluowaną sieć neuronową |
| co jest dziedziczone | kilka liczbowych cech | wagi sieci - cały mózg |
| co poprawia się w kolejnych pokoleniach | wartości cech | samo *zachowanie* |
| gdzie to żyje | Twoja karta przeglądarki | serwer, nieprzerwanie, niezależnie od tego, czy patrzysz |

Żadnego gradientu, żadnej funkcji nagrody, żadnego backpropu - to **neuroewolucja**: genom *jest* wagami sieci, mutacja to jedyne źródło nowości, a dobór naturalny to jedyny nauczyciel. To tani, szybki i uczciwy sposób, żeby "nauczyło się przetrwać" było dosłownym faktem, a nie metaforą.

<p align="center">
  <img src="docs/screenshot-closeup.png" alt="Zbliżenie na pikselowe istoty Glimmerlings szukające jedzenia" width="70%" />
</p>
<p align="center"><sub>Dryf odcienia w jednym, złoto-bursztynowym paśmie gatunkowym · 🍎 znacznik głodu · dekoracyjna warstwa polany.</sub></p>

## 🗺️ architektura

*(diagram - patrz sekcja "🗺️ architecture" w [wersji angielskiej](README.md) - jest czysto techniczny, więc nie tłumaczę go osobno)*

- **`backend/`** - Node.js. Trzyma cały świat w pamięci i tyka co ~120ms: stworzenia wyczuwają otoczenie, decydują (przez swoją sieć), poruszają się, jedzą, głodują, rozmnażają się z zmutowaną kopią genomu. Rozgłasza stan do każdego podłączonego klienta przez WebSocket. Serwuje też `GET /config` - jednorazowy zrzut statycznych parametrów symulacji (kształt sieci, tempo mutacji, progi energii/reprodukcji, rozmiar świata), dzięki czemu panel techniczny na froncie pokazuje realne wartości zamiast ręcznie przepisanej, podatnej na rozjazd kopii.
- **`frontend/`** - statyczny widok Canvas. Tylko renderuje - nigdy nie liczy symulacji. Każdy odwiedzający ogląda tę samą, żywą populację, nie prywatną kopię. Układ jest w pełni płynny: canvas świata zajmuje tyle miejsca, ile zostanie po panelach statystyk/technicznym pod nim - od telefonu po ultrapanoramiczny monitor.
- **PostgreSQL** - pełny snapshot (pozycje, energia, genomy) co 30s, więc restart kontenera wznawia ewolucję zamiast zaczynać ją od nowa.
- **Cloudflare Tunnel** - połączenie wyłącznie wychodzące, dzięki któremu domowy serwer jest publicznie dostępny bez otwierania jakiegokolwiek portu i bez ujawniania domowego adresu IP.

## 🧬 genom, dokładnie

- **wejścia** → kierunek/odległość do najbliższego jedzenia, aktualna energia, kierunek/odległość do najbliższego sąsiada
- **wyjścia** → wektor ruchu
- **genom** → wagi sieci, spłaszczone do jednej tablicy
- **rozmnażanie** → kopia genomu rodzica → mutacja → gotowe (na razie bezpłciowe)
- **selekcja** → genomy, które utrzymują swoje stworzenie najedzone i nieużarte przez nic, dostają szansę na reprodukcję; reszta po prostu przestaje pojawiać się w kolejnym rozgłoszeniu

## 🧭 plan rozwoju

- [x] wyewoluowane mózgi zamiast zaprogramowanego ręcznie zachowania
- [x] trwały świat autorytatywny po stronie serwera
- [x] pikselowe istoty z żywymi wskaźnikami nastroju (🍎 głodny · ❤️ najedzony · ✨ nowo narodzony)
- [ ] krzyżowanie dwojga rodziców, nie tylko mutacja
- [x] panel statystyk na żywo (śr. energia/wiek/generacja, jedzenie, narodziny/zgony) z wykresem populacji
- [ ] kliknięcie w istotę → podgląd jej genomu na żywo
- [ ] opcjonalna ścieżka RL oparta na gradiencie, gdy neuroewolucja osiągnie plateau

---

*Czy cokolwiek z tego liczy się jako "żywe", pozostaje - stosownie - pytaniem otwartym.*
