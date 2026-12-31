# Liftoff

A personal lift log, weekly schedule, strength ranks and camera form checker. It is a static web app with no server, no accounts and no build step.

## Put it on an iPhone

1. Host this folder at any https address. On GitHub: push it to a repository, open Settings, then Pages, choose "Deploy from a branch", pick `main` and `/ (root)`, and save.
2. Open the address in Safari, tap Share, then Add to Home Screen.
3. Open it from the new icon and do the setup there. Safari and the home screen app keep separate data.

The first form check downloads about 23 MB. After that it works offline.

## Your data

Workouts, body stats and ranks live in the browser storage of the phone. Camera frames are analysed on the phone and never saved or uploaded. Use Me, Back up my data to keep a copy.

## Development

`npm start` serves it at http://localhost:8080. `npm test` runs the logic and form tests.
`node tools/build-data.mjs exercises.json` rebuilds the exercise list from free-exercise-db.

## Credits

Exercise data: yuhonas/free-exercise-db (Unlicense). Pose model and runtime: Google MediaPipe (Apache 2.0, licence in `vendor/`). Fonts: Barlow (OFL, licence in `fonts/`).
