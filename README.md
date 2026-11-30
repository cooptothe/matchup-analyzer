# Matchup Lab

Matchup Lab is a baseball scouting interface for exploring historical MLB batter-versus-pitcher batted-ball results. It turns a local CSV dataset into searchable player matchups, outcome frequencies, contact metrics, and video clips.

## What it shows

- Search and select a hitter, then choose a pitcher with a recorded matchup.
- Compare the most frequent recorded outcome and its share of the matchup sample.
- Review hard-hit, sweet-spot, and barrel rates alongside average exit velocity, launch angle, distance, and direction.
- Explore an estimated spray-and-distance chart built from exit direction and projected hit distance.
- Filter and sort a matchup video queue by outcome, contact speed, or date.
- See matchup sample size, sample dates, a small-sample qualifier, and an approximate interval for the most frequent outcome.
- Use the responsive interface on desktop and mobile.

The included file contains 7,917 batted-ball records dated April 1-14, 2018. Outcome shares and contact rates describe only the records available in a selected batter-pitcher sample; they are not forecasts or full plate-appearance probabilities. The spray chart is an estimate because the file does not include exact hit coordinates or batter handedness. Barrel classifications are derived from exit velocity and launch angle.

## Built with

- Next.js App Router and React
- TypeScript
- PapaParse for CSV parsing
- Tailwind CSS 4 and custom responsive styles

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app loads `public/data/BattedBallData.csv` in the browser.

To use another dataset, replace that file and keep the column names defined in `public/data/types.ts`.

## Production build

```bash
npm run build
npm start
```

## Live demo

[matchup-analyzer.vercel.app](https://matchup-analyzer.vercel.app)
