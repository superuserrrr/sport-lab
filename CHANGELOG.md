# Changelog

## v0.4.16

- **Month by month** compares estimated strength for the same exercises in consecutive months. It shows the two sets behind each comparison, their percentage change, and the median change across comparable exercises.
- Weight and recovery charts draw smoothed trends from all measurements, with original values available by mouse, touch, or keyboard.
- Garmin requests run in groups of up to three. Settings shows the last successful fetch, and optional AES-256-GCM encryption protects the saved key on the server.
- The package requires Node.js 24 or later. Chart styles are compatible with a Content Security Policy restricted to styles served by Sport Lab.

## v0.4.15

- The dashboard, calendar, and gym history focus on strength sessions. Garmin supplies sleep, recovery, and weight.
- Charts use smoother curves, lighter strokes, and date and value labels on hover, tap, or focus.

## v0.4.14

- Replace an exercise in place, remove it, or add another during a workout. The rest of the session is retained, and removing completed sets requires confirmation.
- Training volume is displayed as the sum of kilograms × repetitions across completed sets, with thin spaces as thousands separators.

## v0.4.13

- **Reconnect** on the dashboard helps restore access to the NAS when a tunnel sign-in expires while the cached diary is still available.

## v0.4.12

- First public GitHub release of Sport Lab, with English installation and Garmin Connect documentation and demo screenshots.
- The dashboard plots weekly training volume and session counts across the gym diary and shows set distribution by primary muscle group.
- Workout forms show the heaviest recorded set and its repetitions alongside previous-session entries.
- Includes Docker Compose installation, a prebuilt x86-64 Synology package, and JSON diary backup and restore.
