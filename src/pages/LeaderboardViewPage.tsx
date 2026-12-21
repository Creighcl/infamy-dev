import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { type RankedScore, formatScore, sanitizeBoardId } from '../lib/board';

export function LeaderboardViewPage() {
  const [searchParams] = useSearchParams();
  const id = sanitizeBoardId(searchParams.get('id'));

  const [scores, setScores] = useState<RankedScore[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const handleRefresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    if (!id) {
      return;
    }

    const controller = new AbortController();
    setScores(null);
    setError(null);

    fetch(`/highscore/json?id=${encodeURIComponent(id)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          const message = (await res.text()) || `Request failed (${res.status})`;
          throw new Error(message);
        }
        return res.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error('Unexpected scoreboard response format.');
        }
        setScores(data as RankedScore[]);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setError(err instanceof Error ? err.message : 'Unable to load scoreboard.');
      });

    return () => controller.abort();
  }, [id, refreshTick]);

  if (!id) {
    return (
      <section className="state-card">
        <h1 className="state-title">No Scoreboard Specified</h1>
        <p className="state-description">
          Include a valid <code>?id=your-key</code> query parameter in the URL to view a
          leaderboard.
        </p>
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
      </section>
    );
  }

  return (
    <section className="leaderboard-page">
      <div className="leaderboard-topbar">
        <div>
          <p className="guide-eyebrow">High Scores</p>
          <h1 className="leaderboard-title">
            <span className="id-highlight">{id}</span>
          </h1>
        </div>

        <div className="leaderboard-controls">
          <button type="button" className="chip-btn" onClick={handleRefresh}>
            Refresh
          </button>
          <a
            href={`/highscore/json?id=${encodeURIComponent(id)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="chip-btn"
          >
            JSON
          </a>
          <a
            href={`/highscore/xml?id=${encodeURIComponent(id)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="chip-btn"
          >
            XML
          </a>
          <Link to={`/highscore/${encodeURIComponent(id)}`} className="chip-btn">
            API Guide
          </Link>
        </div>
      </div>

      {error && (
        <div className="state-card" role="alert">
          <h2 className="state-title">Could not load scores</h2>
          <p className="state-description">{error}</p>
          <button type="button" className="btn btn-primary" onClick={handleRefresh}>
            Try Again
          </button>
        </div>
      )}

      {!error && scores === null && <LoadingSpinner />}

      {!error && scores !== null && scores.length === 0 && (
        <div className="state-card">
          <h2 className="state-title">No Scores Submitted Yet</h2>
          <p className="state-description">
            This leaderboard is empty. Send your first score using the HTTP API to claim the #1
            spot.
          </p>
          <Link to={`/highscore/${encodeURIComponent(id)}`} className="btn btn-primary">
            View Integration URLs
          </Link>
        </div>
      )}

      {!error && scores !== null && scores.length > 0 && (
        <div className="leaderboard-content">
          <div className="champion-banner" aria-label="First place leader">
            <div className="champion-rank">#{scores[0].rank}</div>
            <div className="champion-name">{scores[0].name}</div>
            <div className="champion-score">{formatScore(scores[0].score)}</div>
          </div>

          {scores.length > 1 && (
            <div className="table-card">
              <table className="score-table">
                <thead>
                  <tr>
                    <th scope="col" className="col-rank">
                      Rank
                    </th>
                    <th scope="col" className="col-name">
                      Player
                    </th>
                    <th scope="col" className="col-score">
                      Score
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {scores.slice(1).map((entry) => (
                    <tr key={entry.name}>
                      <td className="col-rank">
                        <span
                          className={`rank-pill ${entry.rank === 2 ? 'rank-silver' : entry.rank === 3 ? 'rank-bronze' : ''}`}
                        >
                          #{entry.rank}
                        </span>
                      </td>
                      <td className="col-name">{entry.name}</td>
                      <td className="col-score">{formatScore(entry.score)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
