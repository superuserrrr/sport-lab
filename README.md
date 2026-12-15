# Sport Lab

Sport Lab by superuser1 is a self-hosted fitness journal for logging gym workouts and tracking strength, sleep, and recovery. It runs in a browser on desktop and mobile, with an optional read-only Garmin Connect integration.

**Sport Lab is completely free and open source.** You can use, modify, and share it under the [MIT License](LICENSE). The app interface is in **Spanish**.

[Download the latest release](https://github.com/superuserrrr/sport-lab/releases/latest) · [Installation and updates](docs/installation.md) · [Garmin Connect setup](docs/garmin-connect.md)

![Sport Lab dashboard with gym totals, weekly training volume, and recovery metrics](docs/screenshots/dashboard.png)

## What you can track

- **Strength training.** Build and reorder routines, log completed sets, and see your previous sets and all-time best when you start an exercise. Swap, skip, or add exercises during a workout. The calendar and gym history show the strength sessions recorded in Sport Lab.
- **Progression.** Review weekly training volume, session counts, personal records, and the share of completed sets assigned to each primary muscle group.
- **Monthly strength.** In **Progresión → Mes a mes** (*Progression → Month by month*), compare your best estimated one-rep max for each exercise with the previous month. The overall percentage is the median change across exercises with comparable sets in both months. The current month is compared through the same day of the previous month.
- **Exercise library.** Browse 69 illustrated exercises for machines, barbells, dumbbells, kettlebells, and bodyweight training.
- **Offline workouts.** With secure access, log sessions on your phone and sync them when your server is reachable again. If a tunnel sign-in expires, use **Volver a conectar** (*Reconnect*) on the dashboard.
- **Garmin Connect.** View sleep, recovery, and weight with your Garmin Connect Personal API Key. Settings shows the time of the last successful fetch and the NAS can encrypt the stored key. The gym diary works independently.
- **Interactive charts.** Hover, tap, or use the keyboard to read the date and recorded value. Weight and recovery use all measurements in the selected period to draw a smoothed trend.

The monthly estimate uses the Epley formula on loaded sets of one to ten reps. Going from 60 kg × 8 to 60 kg × 10 raises the estimated one-rep max from 76 to 80 kg, about **5.3%**. The comparison also shows both sets and the session count for context. [Release history](CHANGELOG.md)

## Get started

### Try the demo

Install Node.js 24, then clone the repository or extract its source ZIP.

```sh
git clone https://github.com/superuserrrr/sport-lab.git
cd sport-lab
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The demo uses fictional training and wellness data and saves your trial workouts in the current browser.

### Install with Docker

From the source folder, run this command with Docker Engine and Docker Compose available.

```sh
docker compose -p sportlab up --build -d
```

Open [http://127.0.0.1:3180](http://127.0.0.1:3180) on the Docker host. Your sessions and routines are stored in the `sportlab_diario` volume. The included port mapping is local to the host. [Install, secure access, update, and back up your diary](docs/installation.md)

### Install on Synology

Sport Lab is used on a **Synology DS224+** with Container Manager. The prebuilt ZIP may also work on other **x86-64** Synology NAS models that support Container Manager. Download it, extract the image TAR, and import that file in **Container Manager → Image**. Set up the Compose project under **Project**. To update an existing installation, change the image tag in the same project and retain the `diario:/data` mount. [Download the DSM package](https://github.com/superuserrrr/sport-lab/releases/latest) · [Synology instructions](docs/installation.md#synology-container-manager)

## Screenshots

These screenshots come from the demo and use fictional data.

![Monthly strength comparison with estimated one-rep max changes and the sets used for each exercise](docs/screenshots/monthly-strength.png)

| Mobile workout logging | Sleep Lab |
| --- | --- |
| <img src="docs/screenshots/mobile-workout.png" alt="Mobile workout form with previous sets, load, repetitions, and a personal best" width="300"> | <img src="docs/screenshots/mobile-sleep.png" alt="Sleep Lab on mobile showing sample sleep duration, stages, and a seven-day trend" width="300"> |

![Exercise library with illustrated machines, equipment filters, and strength records](docs/screenshots/exercise-library.png)

The main navigation uses **Resumen** for the dashboard, **Gimnasio** for routines and workout history, **Biblioteca** for the exercise library, **Progresión** for strength trends and records, and **Calendario** for daily strength sessions. Open **Configuración** for settings, backup, and the optional Garmin Connect integration.

## Your data

Sport Lab is designed for a trusted single-user installation. Use a private network or an authenticated HTTPS proxy for access from other devices. The app keeps the training diary in SQLite on your server and provides JSON export and restore in **Configuración** (*Settings*).

Garmin Connect is optional. Your own API key is entered on your own installation and stored server-side. The demo, screenshots, and release archives contain only the app and fictional examples. [Garmin Connect data and privacy](docs/garmin-connect.md)

## Development

The server requires Node.js 24 or later and uses built-in SQLite. The front end is HTML, CSS, and JavaScript. For browser tests, use Chromium at `/usr/bin/chromium`, set `CHROMIUM_PATH` to a Chromium executable, or run `npx playwright-core install chromium` after the dependency install.

Start the demo server in another terminal before running the browser tests.

```sh
npm ci
npm run check
npm test
```

Run `npm run test:nas` against a separate test installation to exercise diary persistence, JSON backup, and offline sync. The test target defaults to `http://127.0.0.1:3180`. Set `SPORTLAB_NAS_URL` to override it.

## Font licenses

Inter and JetBrains Mono are distributed under their respective SIL Open Font Licenses included in [the assets directory](public/assets/).

---

*created by superuser1 con amor*
