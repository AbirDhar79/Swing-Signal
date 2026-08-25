export function ScoreBar({ score }: { score: number | string | null }) {
  const value = score === null ? 0 : Number(score);
  const tier = value >= 70 ? "high" : value >= 40 ? "mid" : "low";

  return (
    <div className="score-bar">
      <div className="score-bar-track">
        <div className={`score-bar-fill score-bar-fill-${tier}`} style={{ width: `${value}%` }} />
      </div>
      <span className="score-bar-value">{score === null ? "n/a" : `${value}/100`}</span>
    </div>
  );
}
