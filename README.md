# Matchup Lab

Matchup Lab is a baseball scouting interface for exploring historical MLB batter-versus-pitcher batted-ball results. It turns a local CSV dataset into searchable player matchups, outcome frequencies, contact metrics, and video clips.

## What it shows

- Search and select a hitter, then choose a pitcher with a recorded matchup.
- Compare the most frequent recorded outcome and its share of the matchup sample.
- Review average exit velocity, launch angle, hit distance, and exit direction.
- Watch an available clip associated with the matchup.
- Use the responsive interface on desktop and mobile.

The included file contains 7,917 batted-ball records dated April 1-14, 2018. Outcome shares and averages describe only the records available in that sample; they are not forecasts or full plate-appearance probabilities.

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
