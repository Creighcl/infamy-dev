import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateBoardId, sanitizeBoardId } from '../lib/board';

export function LookupBoardForm() {
  const [boardKey, setBoardKey] = useState('');
  const navigate = useNavigate();

  const handleInputChange = (value: string) => {
    setBoardKey(sanitizeBoardId(value));
  };

  const handleGenerateRandom = () => {
    setBoardKey(generateBoardId());
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = sanitizeBoardId(boardKey);
    if (cleaned) {
      navigate(`/highscore/${cleaned}`);
    }
  };

  return (
    <form className="lookup-card" onSubmit={handleSubmit}>
      <div className="lookup-card-header">
        <span className="status-dot" aria-hidden="true" />
        <h2 className="lookup-card-title">Launch a Scoreboard</h2>
      </div>
      <p className="lookup-card-description">
        Pick a unique key for your game or generate a random UUID. Letters, numbers, dashes, and
        underscores only.
      </p>

      <label htmlFor="scoreboard-key-input" className="sr-only">
        Scoreboard key
      </label>
      <div className="input-wrapper">
        <input
          id="scoreboard-key-input"
          className="key-input"
          type="text"
          value={boardKey}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder="your-scoreboard-key"
          autoComplete="off"
          spellCheck={false}
        />
        {boardKey && (
          <button
            type="button"
            className="clear-input-btn"
            onClick={() => setBoardKey('')}
            aria-label="Clear scoreboard key"
          >
            &times;
          </button>
        )}
      </div>

      <div className="lookup-actions">
        <button type="button" className="btn btn-secondary" onClick={handleGenerateRandom}>
          Random Key
        </button>
        <button type="submit" className="btn btn-primary" disabled={!boardKey}>
          Lookup or Create
        </button>
      </div>
    </form>
  );
}
