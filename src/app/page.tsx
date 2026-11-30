'use client';

import { useEffect, useMemo, useState } from 'react';
import useFetch from '@/hooks/useFetch';
import type { RowData } from '../../public/data/types';

const formatName = (name: string) => {
  const [last, first] = name.split(',').map((part) => part.trim());
  return first ? `${first} ${last}` : name;
};

const formatNumber = (value: number | null, digits = 1) =>
  value === null || !Number.isFinite(value) ? '—' : value.toFixed(digits);

function Icon({ name, size = 18 }: { name: 'search' | 'chevron' | 'baseball' | 'play' | 'arrow' | 'close'; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const };
  if (name === 'search') return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
  if (name === 'chevron') return <svg {...common}><path d="m7 10 5 5 5-5" /></svg>;
  if (name === 'play') return <svg {...common} fill="currentColor" stroke="none"><path d="M8 5.8c0-.8.9-1.3 1.6-.9l9.2 5.2a1 1 0 0 1 0 1.8l-9.2 5.2c-.7.4-1.6-.1-1.6-.9V5.8Z" /></svg>;
  if (name === 'arrow') return <svg {...common}><path d="M7 17 17 7M7 7h10v10" /></svg>;
  if (name === 'close') return <svg {...common}><path d="m18 6-12 12M6 6l12 12" /></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M7.5 8.5c1 .4 1.5 1.5 1.5 3.5s-.5 3.1-1.5 3.5M16.5 8.5c-1 .4-1.5 1.5-1.5 3.5s.5 3.1 1.5 3.5" /><path d="m8 7 2 2m6-2-2 2m-6 6 2 2m6-2-2 2" /></svg>;
}

export default function Page() {
  const { fetchCsvData } = useFetch();
  const [data, setData] = useState<RowData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedBatter, setSelectedBatter] = useState<string | null>(null);
  const [selectedPitcher, setSelectedPitcher] = useState<string | null>(null);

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
    for (const row of matchupRows) outcomes.set(row.PLAY_OUTCOME || 'Unclassified', (outcomes.get(row.PLAY_OUTCOME || 'Unclassified') ?? 0) + 1);
    const distribution = Array.from(outcomes, ([label, count]) => ({ label, count, percent: count / matchupRows.length * 100 })).sort((a, b) => b.count - a.count);
    const average = (key: 'LAUNCH_ANGLE' | 'EXIT_SPEED' | 'EXIT_DIRECTION' | 'HIT_DISTANCE') => {
      const values = matchupRows.map((row) => row[key]).filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
      return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    };
    const clipRow = matchupRows.find((row) => row.PLAY_OUTCOME === distribution[0].label && row.VIDEO_LINK) ?? matchupRows.find((row) => row.VIDEO_LINK);
    return { distribution, averages: { angle: average('LAUNCH_ANGLE'), speed: average('EXIT_SPEED'), direction: average('EXIT_DIRECTION'), distance: average('HIT_DISTANCE') }, video: clipRow?.VIDEO_LINK ?? null };
  }, [matchupRows]);

  const chooseBatter = (batter: string) => {
    setSelectedBatter(batter);
    setSelectedPitcher(null);
  };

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
                <span className="player-name">{formatName(batter)}</span>
                <span className="option-arrow">›</span>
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
                    {selectedBatter ? <div className="pitcher-select-wrap"><select aria-label="Select opposing pitcher" value={selectedPitcher ?? ''} onChange={(event) => setSelectedPitcher(event.target.value || null)}><option value="">Choose a pitcher</option>{pitchers.map((pitcher) => <option value={pitcher} key={pitcher}>{formatName(pitcher)}</option>)}</select><Icon name="chevron" size={18} /></div> : <strong className="placeholder-name">Select a batter first</strong>}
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
              <div className="metrics-grid">
                <article className="metric-card outcome-card"><div className="metric-top"><span>MOST FREQUENT OUTCOME</span><span className="metric-mark"><Icon name="baseball" size={17} /></span></div><strong className="outcome-value">{summary.distribution[0].label}</strong><div className="metric-foot"><b>{summary.distribution[0].percent.toFixed(1)}%</b><span>of recorded outcomes</span></div><div className="outcome-meter"><span style={{ width: `${summary.distribution[0].percent}%` }} /></div></article>
                <article className="metric-card"><div className="metric-top"><span>AVG. EXIT VELOCITY</span><span className="metric-unit">MPH</span></div><strong className="metric-value">{formatNumber(summary.averages.speed)}</strong><div className="metric-foot"><span>Across available batted-ball records</span></div></article>
                <article className="metric-card"><div className="metric-top"><span>AVG. LAUNCH ANGLE</span><span className="metric-unit">DEG</span></div><strong className="metric-value">{formatNumber(summary.averages.angle)}</strong><div className="metric-foot"><span>Angle off the bat</span></div></article>
                <article className="metric-card"><div className="metric-top"><span>AVG. HIT DISTANCE</span><span className="metric-unit">FT</span></div><strong className="metric-value">{formatNumber(summary.averages.distance)}</strong><div className="metric-foot"><span>Recorded carry distance</span></div></article>
              </div>
              <div className="report-grid">
                <article className="report-card outcome-breakdown"><div className="report-header"><div><div className="eyebrow">AT THE PLATE</div><h3>Outcome breakdown</h3></div><span className="report-subtitle">SHARE OF RECORDED OUTCOMES</span></div><div className="outcome-list">{summary.distribution.slice(0, 5).map((item, index) => <div className="outcome-row" key={item.label}><div className="outcome-row-title"><span className={`rank rank-${index + 1}`}>{String(index + 1).padStart(2, '0')}</span><b>{item.label}</b><span className="outcome-count">{item.count} REC</span><strong>{item.percent.toFixed(1)}%</strong></div><div className="bar-track"><span className={`bar-fill bar-${index + 1}`} style={{ width: `${item.percent}%` }} /></div></div>)}</div></article>
                <article className="report-card contact-card"><div className="report-header"><div><div className="eyebrow">CONTACT PROFILE</div><h3>Quality of contact</h3></div><span className="contact-symbol"><Icon name="arrow" size={19} /></span></div><div className="contact-stat"><span>EXIT DIRECTION</span><strong>{formatNumber(summary.averages.direction)}<small>&deg;</small></strong><p>Average horizontal angle of batted balls</p></div><div className="contact-note"><span className="note-dot" /> Aggregated across all recorded balls in play</div></article>
              </div>
              {summary.video && <article className="video-card"><div className="video-head"><div><div className="eyebrow">ON-FIELD CLIP</div><h3>Watch a recorded matchup</h3></div><a href={summary.video} target="_blank" rel="noreferrer" className="external-link">OPEN CLIP <Icon name="arrow" size={15} /></a></div><div className="video-frame"><video key={summary.video} controls preload="metadata" playsInline><source src={summary.video} type="video/mp4" />Your browser does not support the video tag.</video><a className="video-fallback" href={summary.video} target="_blank" rel="noreferrer"><span><Icon name="play" size={22} /></span><b>Open the matchup clip</b><small>Video opens in a new tab</small></a></div></article>}
              <p className="data-footnote">Outcome frequency describes this historical sample and is not a prediction. Averages use available recorded values.</p>
            </div>}
            {selectedPitcher && !summary && <div className="prompt-card"><span className="prompt-icon">!</span><div><h2>No recorded batted-ball events found</h2><p>Try another batter and pitcher combination.</p></div></div>}
          </>}
          <footer className="page-footer"><span>MATCHUP LAB <i /> BASEBALL ANALYTICS</span><span>DATA-LED SCOUTING</span></footer>
        </section>
      </div>
    </main>
  );
}
