# Sport Lab

Sport Lab by superuser1 is a self-hosted fitness journal for logging gym workouts and tracking your progress over time. It runs in a browser on desktop and mobile, with an optional read-only Garmin Connect integration.

[Download the latest release](https://github.com/superuserrrr/sport-lab/releases/latest) · [Installation and updates](docs/installation.md) · [Garmin Connect setup](docs/garmin-connect.md)

![Sport Lab dashboard with gym totals, weekly volume and activity charts](docs/screenshots/dashboard.png)

## What you can track

- **Strength training.** Build and reorder routines, log completed sets with load and repetitions, and see your previous sets and personal best when you start an exercise.
- **Progression.** Review weekly training volume, session counts, personal records, and the share of completed sets assigned to each primary muscle group.
- **Exercise library.** Browse 69 illustrated exercises for machines, barbells, dumbbells, kettlebells, and bodyweight training.
- **Offline workouts.** With secure access, log sessions on your phone and sync them when your server is reachable again.
- **Garmin Connect.** View the sleep, recovery, body measurements, and activities available through your Garmin Connect Personal API Key. The workout journal works independently of Garmin.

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

Sport Lab is used on a **Synology DS224+** with Container Manager. The prebuilt ZIP may also work on other **x86-64** Synology NAS models that support Container Manager. Download it, extract the image TAR, and import that file in **Container Manager → Image**. Set up the Compose project under **Project**. [Download the DSM package](https://github.com/superuserrrr/sport-lab/releases/latest) · [Synology instructions](docs/installation.md#synology-container-manager)

## Screenshots

These screenshots come from the demo and use fictional data. The current app interface is in Spanish.

| Mobile workout logging | Sleep Lab |
| --- | --- |
| <img src="docs/screenshots/mobile-workout.png" alt="Mobile workout form with previous sets, load, repetitions, and a personal best" width="300"> | <img src="docs/screenshots/mobile-sleep.png" alt="Sleep Lab on mobile showing sample sleep duration, stages, and a seven-day trend" width="300"> |

![Exercise library with illustrated machines, equipment filters, and strength records](docs/screenshots/exercise-library.png)

The main navigation uses **Resumen** for the dashboard, **Gimnasio** for routines and workout history, **Biblioteca** for the exercise library, and **Progresión** for charts and personal records. Open **Configuración** for settings, backup, and the optional Garmin Connect integration.

## Your data

Sport Lab is designed for a trusted single-user installation. Use a private network or an authenticated HTTPS proxy for access from other devices. The app keeps the training diary in SQLite on your server and provides JSON export and restore in **Configuración** (*Settings*).

Garmin Connect is optional. Your own API key is entered on your own installation and stored server-side. The demo, screenshots, and release archives contain only the app and fictional examples. [Garmin Connect data and privacy](docs/garmin-connect.md)

## Development

The server uses Node.js 24 and built-in SQLite. The front end is HTML, CSS, and JavaScript. For browser tests, use Chromium at `/usr/bin/chromium`, set `CHROMIUM_PATH` to a Chromium executable, or run `npx playwright-core install chromium` after the dependency install.

Start the demo server in another terminal before running the browser tests.

```sh
npm ci
npm run check
npm test
```

Run `npm run test:nas` against a separate test installation to exercise diary persistence, JSON backup, and offline sync. The test target defaults to `http://127.0.0.1:3180`. Set `SPORTLAB_NAS_URL` to override it.

## License

The project is available under the [MIT License](LICENSE). Inter and JetBrains Mono are distributed under their respective SIL Open Font Licenses included in [the assets directory](public/assets/). Garmin Connect is an optional integration for this independent project.
