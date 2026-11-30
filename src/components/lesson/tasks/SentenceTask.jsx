import { AudioButton } from '../../common/AudioButton.jsx';

export function SentenceTask({
  task,
  selectedBlockIndices,
  selectedBlocks,
  feedback,
  speak,
  onSelectBlock,
  onRemoveBlock,
}) {
  const bank = task._shuffledBlocks || task.blocks || [];
  const isCorrect = feedback?.status === 'correct';

  return (
    <div className="task-container animate-enter">
      <div className="task-kicker">Baue den Satz zusammen</div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
        <h2 className="task-prompt">{task.prompt}</h2>
        {task.contextHint && (
          <span className="dialogue-context">{task.contextHint}</span>
        )}
        {task.listenPrompt && task.audioText && (
          <AudioButton text={task.audioText} speak={speak} label="Satz anhören" />
        )}
      </div>

      <div
        className={`answer-tray ${isCorrect ? 'answer-tray--correct' : ''}`}
        aria-label="Deine Antwort"
      >
        {selectedBlocks.length === 0 ? (
          <span className="answer-tray__placeholder">Tippe auf die Wörter unten…</span>
        ) : (
          selectedBlocks.map((word, answerIdx) => (
            <button
              key={`${word}_${answerIdx}`}
              type="button"
              disabled={feedback !== null}
              onClick={() => onRemoveBlock(answerIdx)}
              style={isCorrect ? { '--wave-delay': `${answerIdx * 45}ms` } : undefined}
              className={`word-tile ${
                isCorrect ? 'word-tile--wave' : 'word-tile--selected animate-pop'
              }`}
            >
              {word}
            </button>
          ))
        )}
      </div>

      <div className="word-bank" aria-label="Wortbausteine">
        {bank.map((word, bankIdx) => {
          const isUsed = selectedBlockIndices.includes(bankIdx);
          return (
            <button
              key={`${word}_${bankIdx}`}
              type="button"
              disabled={isUsed || feedback !== null}
              onClick={() => onSelectBlock(bankIdx)}
              className={`word-tile ${isUsed ? 'word-tile--used' : ''}`}
              aria-hidden={isUsed}
            >
              {word}
            </button>
          );
        })}
      </div>
    </div>
  );
}
