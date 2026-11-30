import { Check, ChevronRight, RefreshCw, Sparkles, Compass } from 'lucide-react';

export function LessonCard({
  lesson,
  index,
  isCompleted,
  completionCount = 0,
  isSpecial,
  disabled,
  onStart,
}) {
  const isBoss = lesson.type === 'boss';

  const cardClass = [
    'lesson-card',
    isCompleted
      ? 'lesson-card--completed'
      : isSpecial
        ? 'lesson-card--special'
        : isBoss
          ? 'lesson-card--boss'
          : '',
  ]
    .filter(Boolean)
    .join(' ');

  const badgeClass = [
    'lesson-badge',
    isCompleted
      ? 'lesson-badge--completed'
      : isSpecial
        ? 'lesson-badge--special'
        : isBoss
          ? 'lesson-badge--boss'
          : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type="button" onClick={onStart} disabled={disabled} className={cardClass}>
      <div className="lesson-card__left">
        <div className={badgeClass}>
          {isCompleted ? (
            <Check size={20} strokeWidth={2.8} />
          ) : isBoss ? (
            <Compass size={20} />
          ) : isSpecial ? (
            <Sparkles size={19} />
          ) : (
            index + 1
          )}
        </div>

        <div className="lesson-body">
          <div className="lesson-row-top">
            <h3 className="lesson-title">{lesson.title}</h3>
            {lesson.tag && (
              <span
                className={`lesson-pill ${
                  isBoss ? 'lesson-pill--boss' : isSpecial ? 'lesson-pill--special' : ''
                }`}
              >
                {lesson.tag}
              </span>
            )}
            <span className="lesson-pill">{lesson.durationMinutes || 10} Min</span>
            {completionCount >= 2 && (
              <span className="lesson-pill">{completionCount}×</span>
            )}
          </div>
          <p className="lesson-desc">{lesson.description}</p>
        </div>
      </div>

      <div className="lesson-card__arrow" aria-hidden="true">
        {isCompleted ? <RefreshCw size={17} /> : <ChevronRight size={19} />}
      </div>
    </button>
  );
}
