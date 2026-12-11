# Planner

A school planner for Red/Black day schedules: periods, assignment presets, events, a dashboard and a filterable list of all work. Works on PC and phone, and can be added to a phone's home screen.

## Run it on your PC
Double-click `index.html`. It opens in your browser in **local mode** (saved in that browser only).

## Sync between devices
1. Paste your Firebase web config into `js/firebase-config.js` (replace `null` with the config object).
2. Publish `firestore.rules` as the Firestore rules.
3. Push to GitHub and turn on GitHub Pages (Settings → Pages → Deploy from branch → `main` / root).

## On your phone (Samsung)
Open the GitHub Pages link in Chrome → ⋮ menu → **Add to Home screen** → Install.

## Tips
- Press **N** on PC to add an assignment.
- Tap a progress pill to move it along: Unstarted → Queued → Doing → Finished.
- Drag rows in All work (sorted by priority) to change priority.
- Add a "No school" event and the Red/Black days skip that day.
