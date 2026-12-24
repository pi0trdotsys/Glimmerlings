<div align="center">

# Glimmerlings

**Mały świat cyfrowych stworzeń, którymi kierują ewoluujące sieci neuronowe. Żyje na Twoim serwerze, nawet gdy nikt nie patrzy.**

[🇬🇧 English](README.md) · 🇵🇱 Polski

[![CI](https://github.com/pi0trdotsys/Glimmerlings/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/Glimmerlings/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/Node.js-5FA04E?logo=nodedotjs&logoColor=white)](backend/package.json)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](docker-compose.yml)
[![Licencja](https://img.shields.io/github/license/pi0trdotsys/Glimmerlings)](LICENSE)

[**Jak zacząć**](#jak-zacząć) · [Jak to działa](#jak-to-działa) · [Zgłoś problem](https://github.com/pi0trdotsys/Glimmerlings/issues)

</div>

Nikt nie napisał tym stworzeniom reguł, jak szukać jedzenia. Każdym kieruje jego własna, malutka sieć neuronowa, odziedziczona po rodzicu z drobnymi losowymi zmianami. Te, które jedzą, mają potomstwo, a reszta znika.

Świat uruchamiasz na własnym komputerze lub domowym serwerze i oglądasz go w przeglądarce. To eksperyment. Ile ewolucja osiągnęła do tej pory, opisuje [Status projektu](#status-projektu).

## Zrzuty ekranu

| ![Łąka na żywo ze stworzeniami, panel statystyk z wykresem populacji i parametry systemu](docs/screenshot-wide.pl.png) | ![Zbliżenie na pikselowe stworzenia; jabłko oznacza głodne](docs/screenshot-closeup.png) |
|:---:|:---:|
| Łąka na żywo, statystyki i ustawienia symulacji | Zbliżenie: jabłko oznacza głodne stworzenie |

## Funkcje

- **Mózgi zamiast reguł.** Każdy ruch wynika z własnej sieci neuronowej stworzenia. Żadne zachowanie nie jest zapisane ręcznie.
- **Jedynym nauczycielem jest ewolucja.** Dziecko dostaje kopię sieci rodzica z drobnymi losowymi zmianami. Nie ma treningu ani funkcji nagrody.
- **Świat, który się nie zatrzymuje.** Symulacja działa na serwerze także wtedy, gdy nikt nie ma otwartej strony.
- **Jeden świat dla wszystkich.** Każdy widzi na żywo te same stworzenia. Strona tylko rysuje to, co przyśle serwer.
- **Nastrój na pierwszy rzut oka.** Jabłko oznacza głodne stworzenie, serce takie, które właśnie zjadło, a iskierki nowo narodzone.
- **Statystyki na żywo.** Populacja, jedzenie, energia, wiek, pokolenia, narodziny i śmierci, z wykresem z ostatnich mniej więcej 3 minut.
- **Ustawienia na widoku.** Panel na stronie czyta z serwera prawdziwe wartości symulacji.
- **Po polsku i po angielsku.** Strona używa języka przeglądarki, a zmienisz go na dole strony.
- **Przetrwa restart.** Stworzenia i ich sieci zapisują się w bazie danych co 30 sekund i przy zamykaniu serwera.
- **Opcjonalny dostęp z internetu.** Cloudflare Tunnel pokaże świat innym bez otwierania portów na routerze.

## Jak zacząć

### Instalacja

Potrzebujesz Dockera z Compose.

```bash
git clone https://github.com/pi0trdotsys/Glimmerlings.git
cd Glimmerlings
cp .env.example .env
```

W `.env` zamień `change-me` na własne hasło do bazy danych. Użyj samych liter i cyfr, bo hasło staje się częścią adresu. Potem uruchom świat:

```bash
docker compose up --build -d backend
```

Otwórz <http://localhost:8080>. Słowo `backend` na końcu jest ważne: bez niego Compose uruchomi też Cloudflare Tunnel, który wymaga tokenu (zobacz [Dostęp z internetu](#dostęp-z-internetu)).

### Aktualizacja

```bash
git pull
docker compose up --build -d backend
```

Stworzenia zostają w wolumenie `pgdata`. Polecenie `docker compose down -v` usuwa ten wolumen, a z nim cały świat.

## Dostęp z internetu

1. W panelu Cloudflare Zero Trust wybierz **Networks → Tunnels → Create a tunnel → Docker** i skopiuj token.
2. Wklej go do `.env` jako `CLOUDFLARE_TUNNEL_TOKEN`.
3. W ustawieniach **Public Hostname** tunelu wpisz `http://backend:8080`. To nazwa usługi z `docker-compose.yml`.
4. W tym samym panelu podłącz do tunelu swoją domenę.
5. Uruchom `docker compose up --build -d` na komputerze, który jest zawsze włączony.

Tunel nawiązuje tylko połączenia wychodzące, więc router nie potrzebuje otwartych portów, a Twój domowy adres pozostaje ukryty. Koszt symulacji nie zależy od liczby widzów. Rośnie tylko ilość wysyłanych do nich danych.

## Jak to działa

```mermaid
flowchart LR
    B["Przeglądarki: rysują świat"] <-->|"WebSocket, w każdym kroku"| N["Serwer Node.js: cała symulacja"]
    N -->|"co 30 sekund"| P[("PostgreSQL: zapisane stworzenia")]
    B -.->|"opcjonalnie, z internetu"| C["Cloudflare Tunnel"]
    C -.-> N
```

Serwer trzyma świat w pamięci i przesuwa go o krok około 8 razy na sekundę. W każdym kroku każde stworzenie rozgląda się, decyduje, rusza się, je i traci trochę energii.

| Pytanie | Odpowiedź |
|---|---|
| Co czuje stworzenie? | Kierunek i odległość do najbliższego jedzenia i najbliższego sąsiada oraz własną energię |
| O czym decyduje? | O kierunku i prędkości następnego ruchu |
| Co dziedziczy? | Wszystkie 68 liczb sieci rodzica. To jego genom |
| Jak zmienia się genom? | Każda liczba ma 12% szans na drobną losową zmianę |
| Kiedy ma dziecko? | Gdy ma dość energii, w losowym momencie. Dziecko kosztuje energię i ma jednego rodzica |
| Kiedy umiera? | Gdy skończy mu się energia |

Gdy zostaje mniej niż 12 stworzeń, serwer dodaje nowe z losowymi sieciami, więc świat nigdy nie pustoszeje. Górny limit to 150. Wszystkie wartości są w `backend/src/simulation.js` i `backend/src/neuralNet.js`, a serwer pokazuje je pod adresem `/config`.

## Pomysł

Glimmerlings to odpowiedź na [„Bawidełko”](https://en.wikipedia.org/wiki/Plaything_%28Black_Mirror%29) (*Plaything*), odcinek serialu *Black Mirror* (S07E04). Gra wideo z lat 90. okazuje się w nim domem małych cyfrowych istot, które naprawdę żyją. Glimmerlings nie twierdzi, że jest świadome. Bierze z odcinka jedną zasadę: **nikt nie zapisuje zachowania ręcznie.**

| | Typowa symulacja | Glimmerlings |
|---|---|---|
| Jak zapadają decyzje | `if (głodny) idźDo(jedzenie)` | podejmuje je własna sieć neuronowa stworzenia |
| Co jest dziedziczone | kilka liczb, na przykład prędkość | cała sieć |
| Co może się zmieniać z pokolenia na pokolenie | te liczby | samo zachowanie |
| Gdzie to żyje | w karcie przeglądarki | na serwerze, także gdy nikt nie patrzy |

Takie podejście nazywa się neuroewolucją. Losowe zmiany są jedynym źródłem nowych zachowań, a przetrwanie jedynym sprawdzianem. Czy cokolwiek z tego można nazwać życiem, pozostaje pytaniem otwartym.

## Prywatność

Strona nie ma kont, ciasteczek ani śledzenia i nie wczytuje niczego z innych serwerów. Jeśli wybierzesz język, zapamięta go Twoja przeglądarka. Nie ma też logowania: każdy, kto może otworzyć adres, może oglądać świat, ale nie może go zmienić. Jeśli używasz Cloudflare Tunnel, ruch przechodzi przez Cloudflare.

## Technologie

- Node.js z Express, `ws` i `pg` na serwerze
- HTML i Canvas w przeglądarce, bez frameworków i bez budowania
- PostgreSQL na zapisany stan
- Docker Compose, opcjonalnie z Cloudflare Tunnel

## Dla deweloperów

| Ścieżka | Co tam jest |
|---|---|
| `backend/src/simulation.js` | świat: stworzenia, jedzenie i ustawienia |
| `backend/src/neuralNet.js` | sieć neuronowa i jej losowe zmiany |
| `backend/src/db.js` | zapis i wczytywanie stworzeń |
| `backend/src/index.js` | serwer: strona, WebSocket, `/config` i `/health` |
| `frontend/` | strona, która rysuje świat |
| `frontend/i18n.js` | wszystkie teksty strony po polsku i angielsku |
| `backend/test/` | testy |

```bash
cd backend
npm install
npm test
```

Testy bazy danych działają tylko wtedy, gdy ustawisz `TEST_DATABASE_URL`. **Opróżniają tabele, więc podaj im bazę do wyrzucenia.**

Żeby zobaczyć stronę, uruchom projekt w Dockerze. Poza Dockerem serwer szuka jej w `backend/frontend/`, a takiego katalogu w repozytorium nie ma.

## Status projektu

Projekt stabilny, rzadko zmieniany. Znane ograniczenia:

- Ewolucja na razie osiąga niewiele. W trzech próbach, po 24 godziny czasu świata każda, populacja trzymała się blisko minimum, czyli 12, a żadna linia nie wyszła poza 9. pokolenie. Prawdopodobna przyczyna: sieci dostają kierunek do jedzenia jako bardzo małą liczbę, więc prawie na niego nie reagują.
- Jedzenie nie jest zapisywane. Po restarcie łąka jest pusta i zapełnia się krok po kroku.

W planach: dzieci dwojga rodziców, podgląd sieci klikniętego stworzenia oraz, opcjonalnie, uczenie gradientowe, gdy ewolucja przestanie przynosić postępy.

## Licencja

[MIT](LICENSE). Stworzenie to prosty rysunek z pikseli zapisany w kodzie, a nie kopia postaci z serialu.
