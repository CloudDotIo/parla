import { ChevronDown, ChevronRight } from 'lucide-react';
import { LessonCard } from './LessonCard.jsx';

export function ModuleSection({
  module,
  isExpanded,
  completedLessons,
  lessonCompletions = {},
  disabled,
  onToggle,
  onStartLesson,
}) {
  const isSpecial = module.variant === 'special';
  const totalCount = module.lessons.length;
  const doneCount = module.lessons.filter((l) =>
    completedLessons.includes(`${module.id}_${l.id}`)
  ).length;
  const allDone = totalCount > 0 && doneCount === totalCount;

  return (
    <section className="module-group">
      <button
        type="button"
        onClick={onToggle}
        className="module-header"
        aria-expanded={isExpanded}
      >
        <div className="module-header__left">
          <span
            className={`module-dot ${isExpanded ? 'is-open' : ''} ${isSpecial ? 'is-special' : ''}`}
            aria-hidden="true"
          />
          <div>
            <h2
              className={`module-header__title ${
                isSpecial ? 'module-header__title--special' : ''
              }`}
            >
              {module.title}
            </h2>
            {module.subtitle && <div className="module-header__meta">{module.subtitle}</div>}
          </div>
        </div>

        <div className="module-header__right">
          <span className={`module-count-pill ${allDone ? 'is-done' : ''}`}>
            {doneCount}/{totalCount}
          </span>
          {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
        </div>
      </button>

      {isExpanded && (
        <div className="module-lessons animate-enter">
          {module.lessons.map((lesson, idx) => {
            const uniqueId = `${module.id}_${lesson.id}`;
            const isCompleted = completedLessons.includes(uniqueId);
            const completionCount = lessonCompletions[uniqueId] || (isCompleted ? 1 : 0);
            return (
              <LessonCard
                key={lesson.id}
                lesson={lesson}
                index={idx}
                isCompleted={isCompleted}
                completionCount={completionCount}
                isSpecial={isSpecial}
                disabled={disabled}
                onStart={() => onStartLesson(module, lesson)}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
