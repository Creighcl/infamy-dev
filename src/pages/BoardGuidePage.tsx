import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getDisplayOrigin, sanitizeBoardId } from '../lib/board';

interface EndpointItem {
  title: string;
  method: string;
  description: string;
  pathPrefix: string;
  pathSuffix?: string;
  openHref?: string;
}

export function BoardGuidePage() {
  const { id: rawId } = useParams();
  const id = sanitizeBoardId(rawId);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!id) {
    return (
      <section className="state-card">
        <h1 className="state-title">Invalid Scoreboard Key</h1>
        <p className="state-description">
          Board keys may only contain letters, numbers, hyphens, and underscores.
        </p>
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
      </section>
    );
  }

  const origin = getDisplayOrigin();

  const readEndpoints: EndpointItem[] = [
    {
      title: 'Web Scoreboard',
      method: 'WEB',
      description: 'Shareable hosted leaderboard view for players.',
      pathPrefix: '/highscore/web?id=',
      openHref: `/highscore/web?id=${encodeURIComponent(id)}`,
    },
    {
      title: 'JSON Feed (Top 100)',
      method: 'GET',
      description: 'Ranked JSON array sorted from highest to lowest score.',
      pathPrefix: '/highscore/json?id=',
      openHref: `/highscore/json?id=${encodeURIComponent(id)}`,
    },
    {
      title: 'XML Feed (Top 100)',
      method: 'GET',
      description: 'XML document with player, score, and rank attributes.',
      pathPrefix: '/highscore/xml?id=',
      openHref: `/highscore/xml?id=${encodeURIComponent(id)}`,
    },
  ];

  const writeEndpoints: EndpointItem[] = [
    {
      title: 'Add a Score',
      method: 'GET / POST',
      description: "Saves Mario's score of 100 (only updates if higher than existing).",
      pathPrefix: '/highscore/add?id=',
      pathSuffix: '&name=Mario&score=100',
    },
    {
      title: 'Remove a Player',
      method: 'GET / POST',
      description: 'Deletes a single player entry from this board.',
      pathPrefix: '/highscore/remove?id=',
      pathSuffix: '&name=Mario',
    },
    {
      title: 'Reset Scoreboard',
      method: 'GET / POST',
      description: 'Clears all scores currently stored on this board.',
      pathPrefix: '/highscore/reset?id=',
    },
  ];

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => {
        setCopiedId((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const renderEndpointCard = (endpoint: EndpointItem) => {
    const fullUrl = `${origin}${endpoint.pathPrefix}${id}${endpoint.pathSuffix ?? ''}`;
    const isCopied = copiedId === endpoint.title;

    return (
      <article key={endpoint.title} className="endpoint-card">
        <div className="endpoint-header">
          <div className="endpoint-title-group">
            <span className={`method-badge method-${endpoint.method === 'WEB' ? 'web' : endpoint.method.includes('POST') ? 'write' : 'read'}`}>
              {endpoint.method}
            </span>
            <h3 className="endpoint-title">{endpoint.title}</h3>
          </div>

          <div className="endpoint-actions">
            {endpoint.openHref && (
              <a
                href={endpoint.openHref}
                target="_blank"
                rel="noopener noreferrer"
                className="chip-btn"
              >
                Open &#8599;
              </a>
            )}
            <button
              type="button"
              className="chip-btn"
              onClick={() => handleCopy(endpoint.title, fullUrl)}
            >
              {isCopied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        <p className="endpoint-description">{endpoint.description}</p>

        <code className="endpoint-url">
          <span className="url-origin">{origin}</span>
          <span>{endpoint.pathPrefix}</span>
          <span className="id-highlight">{id}</span>
          {endpoint.pathSuffix && <span className="url-params">{endpoint.pathSuffix}</span>}
        </code>
      </article>
    );
  };

  return (
    <section className="board-guide">
      <div className="guide-header">
        <div>
          <p className="guide-eyebrow">Scoreboard API Reference</p>
          <h1 className="guide-title">
            Board <span className="id-highlight">{id}</span>
          </h1>
        </div>

        <div className="guide-header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => handleCopy('board-key', id)}
          >
            {copiedId === 'board-key' ? 'Key Copied!' : 'Copy Key'}
          </button>
          <Link to={`/highscore/web?id=${encodeURIComponent(id)}`} className="btn btn-primary">
            View Live Scoreboard
          </Link>
        </div>
      </div>

      <div className="endpoints-grid">
        <div className="endpoint-column">
          <h2 className="column-heading">Read &amp; Display</h2>
          {readEndpoints.map(renderEndpointCard)}
        </div>
        <div className="endpoint-column">
          <h2 className="column-heading">Write &amp; Manage</h2>
          {writeEndpoints.map(renderEndpointCard)}
        </div>
      </div>
    </section>
  );
}
