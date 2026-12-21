import { Link } from 'react-router-dom';
import { LookupBoardForm } from '../components/LookupBoardForm';

export function HomePage() {
  return (
    <section className="hero-grid">
      <div className="hero-copy">
        <div className="hero-eyebrow">Game Jam &amp; Indie Ready</div>
        <h1 className="hero-title">
          Easy to Implement
          <br />
          <span className="hero-title-accent">Scoreboards</span>
        </h1>
        <p className="hero-subtitle">
          Submit high scores with plain HTTP requests. Display them via a hosted web scoreboard,
          JSON, or XML—zero auth boilerplate required.
        </p>

        <div className="feature-pills" aria-label="Key features">
          <span className="feature-pill">Top 100 Auto-Pruned</span>
          <span className="feature-pill">JSON &amp; XML Feeds</span>
          <span className="feature-pill">CORS Enabled</span>
        </div>

        <p className="hero-example-row">
          Want to see how it works?{' '}
          <Link className="inline-link" to="/highscore/example">
            Check out an example scoreboard &rarr;
          </Link>
        </p>
      </div>

      <div className="hero-panel">
        <LookupBoardForm />
      </div>
    </section>
  );
}
