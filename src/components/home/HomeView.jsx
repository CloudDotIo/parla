import { useState } from 'react';
import { Star } from 'lucide-react';
import { DailyPlanCard } from './DailyPlanCard.jsx';
import { ModuleSection } from './ModuleSection.jsx';
import { StateMessage } from '../common/StateMessage.jsx';

function findNextLesson(modules, completedLessons) {
  if (!modules) return null;
  for (const mod of modules) {
    if (mod.variant === 'special') continue;
    for (const lesson of mod.lessons) {
      if (!completedLessons.includes(`${mod.id}_${lesson.id}`)) {
        return { module: mod, lesson };
      }
    }
  }
  return null;
}

export function HomeView({
  language,
  manifest,
  error,
  completedLessons,
  xp,
  streak,
  todayMinutes,
  loadingLesson,
  onStartLesson,
}) {
  const [userExpanded, setUserExpanded] = useState({});

  const nextLessonEntry = findNextLesson(manifest?.modules, completedLessons);
  const defaultOpenModuleId = nextLessonEntry?.module?.id || manifest?.modules?.[0]?.id;

  const isModuleExpanded = (moduleId) => {
    if (moduleId in userExpanded) return userExpanded[moduleId];
    return moduleId === defaultOpenModuleId;
  };

  const toggleModule = (moduleId) => {
    setUserExpanded((prev) => ({
      ...prev,
      [moduleId]: !isModuleExpanded(moduleId),
    }));
  };

  if (error) {
    return (
      <StateMessage
        type="error"
        title="Kursplan konnte nicht geladen werden"
        message={error}
      />
    );
  }

  if (!manifest) {
    return <StateMessage type="loading" message="Lade Kursplan…" />;
  }

  return (
    <div className="view-scroll no-scrollbar animate-enter">
      <header className="home-topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            {language.brandInitial}
          </div>
          <div>
            <div className="brand-title">{language.appName}</div>
            <div className="brand-subtitle">{language.appSubtitle}</div>
          </div>
        </div>

        <div className="xp-pill" title="Gesamt XP">
          <Star size={14} fill="currentColor" />
          <span>{xp} XP</span>
        </div>
      </header>

      <div className="view-stack">
        <DailyPlanCard
          language={language}
          todayMinutes={todayMinutes}
          streak={streak}
          nextLessonEntry={nextLessonEntry}
          onStartNext={onStartLesson}
        />

        {manifest.modules.map((mod) => (
          <ModuleSection
            key={mod.id}
            module={mod}
            isExpanded={isModuleExpanded(mod.id)}
            completedLessons={completedLessons}
            disabled={loadingLesson}
            onToggle={() => toggleModule(mod.id)}
            onStartLesson={onStartLesson}
          />
        ))}
      </div>
    </div>
  );
}
