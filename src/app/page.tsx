'use client';

import { useEffect, useMemo, useState } from 'react';
import useFetch from '@/hooks/useFetch';
import type { RowData } from '../../public/data/types';

const BARREL_BANDS: Array<[number, number, number]> = [
  [98, 26, 30], [99, 25, 31], [100, 24, 33], [101, 23, 35], [102, 22, 37],
  [103, 21, 39], [104, 20, 41], [105, 19, 43], [106, 18, 45], [107, 17, 46],
  [108, 16, 47], [109, 15, 48], [110, 14, 49], [111, 13, 49], [112, 12, 50],
  [113, 11, 50], [114, 10, 50], [115, 9, 50], [116, 8, 50],
];

const formatName = (name: string) => {
  const [last, first] = name.split(',').map((part) => part.trim());
  return first ? `${first} ${last}` : name;
};

const formatNumber = (value: number | null, digits = 1) =>
  value === null || !Number.isFinite(value) ? '—' : value.toFixed(digits);

const validNumber = (value: number | null): value is number => typeof value === 'number' && Number.isFinite(value);

function isBarrel(exitSpeed: number, launchAngle: number) {
  const speed = Math.min(116, Math.floor(exitSpeed));
  const band = BARREL_BANDS.find(([threshold]) => threshold === speed);
  return Boolean(band && launchAngle >= band[1] && launchAngle <= band[2]);
}

function wilsonInterval(successes: number, attempts: number) {
  if (!attempts) return null;
  const z = 1.96;
  const p = successes / attempts;
  const denominator = 1 + (z * z) / attempts;
  const center = (p + (z * z) / (2 * attempts)) / denominator;
  const margin = (z * Math.sqrt((p * (1 - p)) / attempts + (z * z) / (4 * attempts * attempts))) / denominator;
  return { low: Math.max(0, center - margin), high: Math.min(1, center + margin) };
}

function Icon({ name, size = 18 }: { name: 'search' | 'chevron' | 'baseball' | 'play' | 'arrow' | 'close'; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const };
  if (name === 'search') return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
  if (name === 'chevron') return <svg {...common}><path d="m7 10 5 5 5-5" /></svg>;
  if (name === 'play') return <svg {...common} fill="currentColor" stroke="none"><path d="M8 5.8c0-.8.9-1.3 1.6-.9l9.2 5.2a1 1 0 0 1 0 1.8l-9.2 5.2c-.7.4-1.6-.1-1.6-.9V5.8Z" /></svg>;
  if (name === 'arrow') return <svg {...common}><path d="M7 17 17 7M7 7h10v10" /></svg>;
  if (name === 'close') return <svg {...common}><path d="m18 6-12 12M6 6l12 12" /></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M7.5 8.5c1 .4 1.5 1.5 1.5 3.5s-.5 3.1-1.5 3.5M16.5 8.5c-1 .4-1.5 1.5-1.5 3.5s.5 3.1 1.5 3.5" /><path d="m8 7 2 2m6-2-2 2m-6 6 2 2m6-2-2 2" /></svg>;
}

function SprayChart({ rows }: { rows: RowData[] }) {
  const points = rows.filter((row) => validNumber(row.EXIT_DIRECTION) && validNumber(row.HIT_DISTANCE));
  const coordinates = points.map((row, index) => {
    const angle = (row.EXIT_DIRECTION as number) * Math.PI / 180;
    const distance = Math.max(0, Math.min(400, row.HIT_DISTANCE as number));
    const radius = distance / 400 * 138;
    return { row, x: 160 + Math.sin(angle) * radius, y: 181 - Math.cos(angle) * radius, index };
  });
  const colorFor = (outcome: string) => /single|double|triple|home run/i.test(outcome) ? '#31866a' : /out/i.test(outcome) ? '#718397' : '#c68a45';

  return <div className="spray-chart-wrap">
    <svg className="spray-chart" viewBox="0 0 320 205" role="img" aria-label={`Estimated spray chart for ${points.length} batted-ball records`}>
      <path className="spray-outfield" d="M22 181 Q160 -22 298 181 Z" />
      <path className="spray-arc" d="M54 181 Q160 37 266 181" />
      <path className="spray-arc" d="M86 181 Q160 86 234 181" />
      <path className="spray-arc" d="M118 181 Q160 135 202 181" />
      <path className="spray-line" d="M160 181 22 181 M160 181 298 181" />
      <path className="spray-infield" d="m160 160 21 21-21 21-21-21 21-21Z" />
      <path className="spray-line" d="M22 181 139 202 M298 181 181 202" />
      {coordinates.map(({ row, x, y, index }) => <circle key={`${row.GAME_DATE}-${row.BATTER_ID}-${row.PITCHER_ID}-${index}`} cx={x} cy={y} r="4.2" fill={colorFor(row.PLAY_OUTCOME)} className="spray-point">
        <title>{`${row.PLAY_OUTCOME || 'Unclassified'} · ${formatNumber(row.EXIT_SPEED)} mph · ${formatNumber(row.HIT_DISTANCE, 0)} ft · ${row.GAME_DATE}`}</title>
      </circle>)}
      <text x="20" y="197">LEFT FIELD*</text><text x="264" y="197">RIGHT FIELD*</text>
    </svg>
    <div className="spray-legend"><span><i className="legend-hit" /> Hit</span><span><i className="legend-out" /> Out</span><span><i className="legend-other" /> Other</span><small>{points.length} plotted</small></div>
  </div>;
}

export default function Page() {
  const { fetchCsvData } = useFetch();
  const [data, setData] = useState<RowData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedBatter, setSelectedBatter] = useState<string | null>(null);
  const [selectedPitcher, setSelectedPitcher] = useState<string | null>(null);
  const [clipOutcome, setClipOutcome] = useState('all');
  const [clipSort, setClipSort] = useState<'hardest' | 'newest'>('hardest');
  const [selectedClipUrl, setSelectedClipUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchCsvData('/data/BattedBallData.csv', (rows) => {
      if (active) setData(rows);
    }).then(() => {
      if (active) setLoading(false);
    }).catch((error: unknown) => {
      if (!active) return;
      setLoadError(error instanceof Error ? error.message : 'The matchup data could not be loaded.');
      setLoading(false);
    });
    return () => { active = false; };
  }, [fetchCsvData]);

  const batters = useMemo(() => Array.from(new Set(data.map((row) => row.BATTER).filter(Boolean))).sort((a, b) => a.localeCompare(b)), [data]);
  const filteredBatters = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return normalizedQuery ? batters.filter((name) => formatName(name).toLocaleLowerCase().includes(normalizedQuery)) : batters;
  }, [batters, query]);
  const batterRows = useMemo(() => selectedBatter ? data.filter((row) => row.BATTER === selectedBatter) : [], [data, selectedBatter]);
  const pitchers = useMemo(() => Array.from(new Set(batterRows.map((row) => row.PITCHER).filter(Boolean))).sort((a, b) => a.localeCompare(b)), [batterRows]);
  const matchupRows = useMemo(() => selectedPitcher ? batterRows.filter((row) => row.PITCHER === selectedPitcher) : [], [batterRows, selectedPitcher]);

  const summary = useMemo(() => {
    if (!matchupRows.length) return null;
    const outcomes = new Map<string, number>();
    for (const row of matchupRows) {
      const outcome = row.PLAY_OUTCOME || 'Unclassified';
      outcomes.set(outcome, (outcomes.get(outcome) ?? 0) + 1);
    }
    const distribution = Array.from(outcomes, ([label, count]) => ({ label, count, percent: count / matchupRows.length * 100 }))
      .sort((a, b) => b.count - a.count);
    const average = (key: 'LAUNCH_ANGLE' | 'EXIT_SPEED' | 'EXIT_DIRECTION' | 'HIT_DISTANCE') => {
      const values = matchupRows.map((row) => row[key]).filter(validNumber);
      return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    };
    const velocityRows = matchupRows.filter((row) => validNumber(row.EXIT_SPEED));
    const angleRows = matchupRows.filter((row) => validNumber(row.LAUNCH_ANGLE));
    const barrelRows = matchupRows.filter((row) => validNumber(row.EXIT_SPEED) && validNumber(row.LAUNCH_ANGLE));
    const dates = matchupRows.map((row) => new Date(row.GAME_DATE)).filter((date) => !Number.isNaN(date.getTime())).sort((a, b) => a.getTime() - b.getTime());
    const topOutcomeInterval = wilsonInterval(distribution[0].count, matchupRows.length);
    return {
      distribution,
      averages: { angle: average('LAUNCH_ANGLE'), speed: average('EXIT_SPEED'), direction: average('EXIT_DIRECTION'), distance: average('HIT_DISTANCE') },
      contact: {
        hardHit: velocityRows.filter((row) => (row.EXIT_SPEED as number) >= 95).length,
        hardHitTotal: velocityRows.length,
        sweetSpot: angleRows.filter((row) => (row.LAUNCH_ANGLE as number) >= 8 && (row.LAUNCH_ANGLE as number) <= 32).length,
        sweetSpotTotal: angleRows.length,
        barrels: barrelRows.filter((row) => isBarrel(row.EXIT_SPEED as number, row.LAUNCH_ANGLE as number)).length,
        barrelTotal: barrelRows.length,
      },
      dates,
      topOutcomeInterval,
    };
  }, [matchupRows]);

  const clipOutcomeOptions = useMemo(() => Array.from(new Set(matchupRows.filter((row) => row.VIDEO_LINK).map((row) => row.PLAY_OUTCOME || 'Unclassified'))).sort(), [matchupRows]);
  const clips = useMemo(() => {
    const filtered = matchupRows.filter((row) => row.VIDEO_LINK && (clipOutcome === 'all' || (row.PLAY_OUTCOME || 'Unclassified') === clipOutcome));
    return [...filtered].sort((a, b) => clipSort === 'hardest'
      ? (b.EXIT_SPEED ?? -Infinity) - (a.EXIT_SPEED ?? -Infinity)
      : new Date(b.GAME_DATE).getTime() - new Date(a.GAME_DATE).getTime());
  }, [clipOutcome, clipSort, matchupRows]);
  const selectedClip = clips.find((clip) => clip.VIDEO_LINK === selectedClipUrl) ?? clips[0] ?? null;

  const chooseBatter = (batter: string) => {
    setSelectedBatter(batter);
    setSelectedPitcher(null);
    setClipOutcome('all');
    setSelectedClipUrl(null);
  };

  const reliability = summary
    ? summary.distribution.length && matchupRows.length < 10 ? 'Very small sample'
      : matchupRows.length < 30 ? 'Small sample'
        : matchupRows.length < 50 ? 'Limited sample' : 'Larger sample'
    : '';

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Matchup Lab home">
          <span className="brand-mark"><Icon name="baseball" size={21} /></span>
          <span className="brand-name">MATCHUP<span>LAB</span></span>
        </a>
        <div className="topbar-context"><span className="live-dot" /> MLB BATTED BALL DATA <span className="context-divider">/</span> MATCHUP EXPLORER</div>
        <div className="topbar-right"><span className="season-chip">APR 2018 SAMPLE</span><span className="topbar-label">SCOUTING TOOL</span></div>
      </header>

      <div className="workspace" id="home">
        <aside className="batter-rail" aria-label="Batter selection">
          <div className="rail-heading">
            <div><div className="eyebrow">PLAYER POOL</div><h2>Hitters</h2></div>
            {!loading && <span className="count-pill">{filteredBatters.length.toLocaleString()}</span>}
          </div>
          <label className="search-box">
            <Icon name="search" size={17} />
            <input aria-label="Search hitters" placeholder="Search hitters" value={query} onChange={(event) => setQuery(event.target.value)} />
            {query && <button className="clear-search" onClick={() => setQuery('')} aria-label="Clear search"><Icon name="close" size={15} /></button>}
          </label>
          <div className="rail-label"><span>BATTER</span><span>SELECT</span></div>
          <div className="batter-list" role="listbox" aria-label="Choose a batter" aria-busy={loading}>
            {loading && <div className="rail-message">Loading player pool<span className="loading-dots">...</span></div>}
            {!loading && !loadError && filteredBatters.map((batter) => {
              const active = selectedBatter === batter;
              return <button key={batter} role="option" aria-selected={active} className={`batter-option${active ? ' is-active' : ''}`} onClick={() => chooseBatter(batter)}>
                <span className="player-avatar">{formatName(batter).split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>
                <span className="player-name">{formatName(batter)}</span><span className="option-arrow">›</span>
              </button>;
            })}
            {!loading && !loadError && filteredBatters.length === 0 && <div className="rail-message">No hitters match “{query}”.</div>}
            {loadError && <div className="rail-message error-message">Player data unavailable.</div>}
          </div>
          <div className="rail-footer"><span className="data-indicator" /> HISTORICAL MLB DATASET</div>
        </aside>

        <section className="main-panel" aria-label="Matchup analysis">
          <div className="page-heading">
            <div><div className="eyebrow">SCOUTING &amp; PERFORMANCE</div><h1>Matchup <span>Explorer</span></h1><p>Explore historical outcomes and contact quality, one batted-ball event at a time.</p></div>
            <div className="dataset-badge"><span className="badge-icon"><Icon name="baseball" size={18} /></span><span><b>MLB</b><small>HISTORICAL FEED</small></span></div>
          </div>

          {loadError ? <div className="error-card"><div className="error-symbol">!</div><div><h2>We couldn’t load the matchup data</h2><p>{loadError} Refresh the page to try again.</p></div></div> : <>
            <div className="matchup-card">
              <div className="matchup-card-top"><span className="eyebrow">HEAD-TO-HEAD</span><span className="sample-tag"><span className="data-indicator" /> HISTORICAL SAMPLE</span></div>
              <div className="duel-row">
                <div className={`duel-player${selectedBatter ? ' has-player' : ''}`}>
                  <span className="duel-avatar batter-avatar">{selectedBatter ? formatName(selectedBatter).split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase() : 'B'}</span>
                  <div className="duel-info"><span className="eyebrow">BATTER</span><strong>{selectedBatter ? formatName(selectedBatter) : 'Choose a hitter'}</strong><small>{selectedBatter ? 'OFFENSIVE PLAYER' : 'Select from the player pool'}</small></div>
                </div>
                <div className="versus"><span>VS</span><i /></div>
                <div className={`duel-player${selectedPitcher ? ' has-player' : ''}`}>
                  <span className="duel-avatar pitcher-avatar">{selectedPitcher ? formatName(selectedPitcher).split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase() : 'P'}</span>
                  <div className="duel-info"><span className="eyebrow">PITCHER</span>
                    {selectedBatter ? <div className="pitcher-select-wrap"><select aria-label="Select opposing pitcher" value={selectedPitcher ?? ''} onChange={(event) => { setSelectedPitcher(event.target.value || null); setClipOutcome('all'); setSelectedClipUrl(null); }}><option value="">Choose a pitcher</option>{pitchers.map((pitcher) => <option value={pitcher} key={pitcher}>{formatName(pitcher)}</option>)}</select><Icon name="chevron" size={18} /></div> : <strong className="placeholder-name">Select a batter first</strong>}
                    <small>{selectedPitcher ? 'OPPOSING PITCHER' : 'CHOOSE MATCHUP'}</small>
                  </div>
                </div>
              </div>
              <div className="matchup-card-bottom"><span>Recorded batted-ball events in this dataset</span><strong>{matchupRows.length.toLocaleString()} <small>RECORDS</small></strong></div>
            </div>

            {!selectedBatter && <div className="empty-state"><div className="empty-icon"><Icon name="baseball" size={30} /></div><div className="eyebrow">YOUR NEXT SCOUTING LOOK</div><h2>Start with a hitter</h2><p>Choose a batter from the player pool to see available pitcher matchups, historical results, and contact metrics.</p><div className="empty-steps"><span><b>01</b> Select hitter</span><i /><span><b>02</b> Choose pitcher</span><i /><span><b>03</b> Review the data</span></div></div>}
            {selectedBatter && !selectedPitcher && <div className="prompt-card"><span className="prompt-icon"><Icon name="chevron" /></span><div><h2>Choose a pitcher to build the matchup</h2><p>{pitchers.length.toLocaleString()} historical pitcher{pitchers.length === 1 ? '' : 's'} available against {formatName(selectedBatter)}.</p></div></div>}
            {selectedPitcher && summary && <div className="results-area">
              <div className="section-title"><div><div className="eyebrow">MATCHUP REPORT</div><h2>Performance snapshot</h2></div><span className="sample-size">{matchupRows.length} BATTED-BALL RECORDS</span></div>
              <div className="sample-notice">
                <span className="sample-notice-icon">i</span>
                <div><strong>{reliability} · {matchupRows.length} recorded batted-ball events</strong><span>{summary.dates.length ? `Sample dates: ${summary.dates[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}–${summary.dates[summary.dates.length - 1].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}. ` : ''}These are batted-ball results, not all plate appearances; use as historical context, not a standalone forecast.</span></div>
              </div>
              <div className="metrics-grid">
                <article className="metric-card outcome-card"><div className="metric-top"><span>MOST FREQUENT OUTCOME</span><span className="metric-mark"><Icon name="baseball" size={17} /></span></div><strong className="outcome-value">{summary.distribution[0].label}</strong><div className="metric-foot"><b>{summary.distribution[0].percent.toFixed(1)}%</b><span>of recorded outcomes</span></div>{summary.topOutcomeInterval && <div className="outcome-confidence">Approx. 95% interval: {Math.round(summary.topOutcomeInterval.low * 100)}–{Math.round(summary.topOutcomeInterval.high * 100)}%</div>}<div className="outcome-meter"><span style={{ width: `${summary.distribution[0].percent}%` }} /></div></article>
                <article className="metric-card"><div className="metric-top"><span>AVG. EXIT VELOCITY</span><span className="metric-unit">MPH</span></div><strong className="metric-value">{formatNumber(summary.averages.speed)}</strong><div className="metric-foot"><span>Available batted-ball records</span></div></article>
                <article className="metric-card"><div className="metric-top"><span>AVG. LAUNCH ANGLE</span><span className="metric-unit">DEG</span></div><strong className="metric-value">{formatNumber(summary.averages.angle)}</strong><div className="metric-foot"><span>Angle off the bat</span></div></article>
                <article className="metric-card"><div className="metric-top"><span>AVG. HIT DISTANCE</span><span className="metric-unit">FT</span></div><strong className="metric-value">{formatNumber(summary.averages.distance)}</strong><div className="metric-foot"><span>Recorded projected distance</span></div></article>
              </div>

              <div className="quality-card">
                <div className="report-header"><div><div className="eyebrow">CONTACT QUALITY</div><h3>How the ball came off the bat</h3></div><span className="quality-scope">MATCHUP SAMPLE</span></div>
                <div className="quality-metrics">
                  <div className="quality-metric"><div><strong>{summary.contact.hardHitTotal ? `${(summary.contact.hardHit / summary.contact.hardHitTotal * 100).toFixed(1)}%` : '—'}</strong><span>Hard-hit rate</span></div><small>{summary.contact.hardHit}/{summary.contact.hardHitTotal} records at 95+ mph</small><div className="quality-track"><i style={{ width: `${summary.contact.hardHitTotal ? summary.contact.hardHit / summary.contact.hardHitTotal * 100 : 0}%` }} /></div></div>
                  <div className="quality-metric"><div><strong>{summary.contact.sweetSpotTotal ? `${(summary.contact.sweetSpot / summary.contact.sweetSpotTotal * 100).toFixed(1)}%` : '—'}</strong><span>Sweet-spot rate</span></div><small>{summary.contact.sweetSpot}/{summary.contact.sweetSpotTotal} records at 8–32°</small><div className="quality-track"><i style={{ width: `${summary.contact.sweetSpotTotal ? summary.contact.sweetSpot / summary.contact.sweetSpotTotal * 100 : 0}%` }} /></div></div>
                  <div className="quality-metric"><div><strong>{summary.contact.barrelTotal ? `${(summary.contact.barrels / summary.contact.barrelTotal * 100).toFixed(1)}%` : '—'}</strong><span>Barrel rate</span></div><small>{summary.contact.barrels}/{summary.contact.barrelTotal} eligible EV/LA records</small><div className="quality-track"><i style={{ width: `${summary.contact.barrelTotal ? summary.contact.barrels / summary.contact.barrelTotal * 100 : 0}%` }} /></div></div>
                  <div className="quality-metric direction-metric"><div><strong>{formatNumber(summary.averages.direction)}°</strong><span>Avg. exit direction</span></div><small>Mean of {matchupRows.filter((row) => validNumber(row.EXIT_DIRECTION)).length} records</small></div>
                </div>
                <p className="metric-definition">Hard-hit uses 95+ mph; sweet spot uses 8–32° launch angle. Barrel classification uses Statcast exit-velocity/launch-angle bands. Each rate uses only records with the required measurements.</p>
              </div>

              <div className="report-grid feature-grid">
                <article className="report-card spray-card"><div className="report-header"><div><div className="eyebrow">CONTACT DIRECTION</div><h3>Spray &amp; distance</h3></div><span className="report-subtitle">ESTIMATED FROM DIRECTION + DISTANCE</span></div><SprayChart rows={matchupRows} /><p className="chart-note">*Pull/opposite sides are illustrative: batter handedness and exact hit coordinates are not included in this file.</p></article>
                <article className="report-card outcome-breakdown"><div className="report-header"><div><div className="eyebrow">AT THE PLATE</div><h3>Outcome breakdown</h3></div><span className="report-subtitle">SHARE OF RECORDED OUTCOMES</span></div><div className="outcome-list">{summary.distribution.slice(0, 5).map((item, index) => <div className="outcome-row" key={item.label}><div className="outcome-row-title"><span className={`rank rank-${index + 1}`}>{String(index + 1).padStart(2, '0')}</span><b>{item.label}</b><span className="outcome-count">{item.count} REC</span><strong>{item.percent.toFixed(1)}%</strong></div><div className="bar-track"><span className={`bar-fill bar-${index + 1}`} style={{ width: `${item.percent}%` }} /></div></div>)}</div></article>
              </div>

              <article className="video-card review-card">
                <div className="video-head"><div><div className="eyebrow">ON-FIELD REVIEW</div><h3>Matchup video queue</h3><p className="video-description">Review available clips and jump to the contact event you want to study.</p></div><span className="clip-count">{clips.length} CLIPS</span></div>
                <div className="clip-controls">
                  <label>OUTCOME<select value={clipOutcome} onChange={(event) => { setClipOutcome(event.target.value); setSelectedClipUrl(null); }}><option value="all">All outcomes</option>{clipOutcomeOptions.map((outcome) => <option key={outcome} value={outcome}>{outcome}</option>)}</select></label>
                  <label>SORT BY<select value={clipSort} onChange={(event) => { setClipSort(event.target.value as 'hardest' | 'newest'); setSelectedClipUrl(null); }}><option value="hardest">Hardest contact</option><option value="newest">Most recent</option></select></label>
                </div>
                {selectedClip ? <div className="review-layout">
                  <div className="video-frame"><video key={selectedClip.VIDEO_LINK} controls preload="metadata" playsInline onError={(event) => { event.currentTarget.style.display = 'none'; }}><source src={selectedClip.VIDEO_LINK} type="video/mp4" />Your browser does not support the video tag.</video><a className="video-fallback" href={selectedClip.VIDEO_LINK} target="_blank" rel="noreferrer"><span><Icon name="play" size={22} /></span><b>Open the matchup clip</b><small>Video unavailable? Open it in a new tab.</small></a></div>
                  <div className="clip-list" aria-label="Available matchup clips">{clips.map((clip, index) => <button type="button" key={`${clip.VIDEO_LINK}-${index}`} className={`clip-row${selectedClip.VIDEO_LINK === clip.VIDEO_LINK ? ' is-selected' : ''}`} onClick={() => setSelectedClipUrl(clip.VIDEO_LINK)}><span className="clip-play"><Icon name="play" size={13} /></span><span className="clip-detail"><strong>{clip.PLAY_OUTCOME || 'Unclassified'}</strong><small>{clip.GAME_DATE} · {validNumber(clip.EXIT_SPEED) ? `${clip.EXIT_SPEED.toFixed(1)} mph` : 'EV n/a'} · {validNumber(clip.LAUNCH_ANGLE) ? `${clip.LAUNCH_ANGLE.toFixed(1)}°` : 'LA n/a'}</small></span><span className="clip-rank">{String(index + 1).padStart(2, '0')}</span></button>)}</div>
                </div> : <div className="no-clips">No video clips match this filter.</div>}
              </article>
              <p className="data-footnote">Outcome frequencies and contact rates describe this historical sample. The 95% Wilson interval for the leading outcome is approximate; because it is selected as the most frequent result, it may be optimistic, especially with a small sample.</p>
            </div>}
            {selectedPitcher && !summary && <div className="prompt-card"><span className="prompt-icon">!</span><div><h2>No recorded batted-ball events found</h2><p>Try another batter and pitcher combination.</p></div></div>}
          </>}
          <footer className="page-footer"><span>MATCHUP LAB <i /> BASEBALL ANALYTICS</span><span>DATA-LED SCOUTING</span></footer>
        </section>
      </div>
    </main>
  );
}
