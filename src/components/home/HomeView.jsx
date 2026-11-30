import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { DailyPlanCard } from './DailyPlanCard.jsx';
import { DailyQuestsCard } from './DailyQuestsCard.jsx';
import { ModuleSection } from './ModuleSection.jsx';
import { RankBadge } from '../common/RankBadge.jsx';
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
  lessonCompletions,
  levelInfo,
  rankInfo,
  elo,
  streak,
  streakBonus,
  todayMinutes,
  dailyQuests,
  loadingLesson,
  darkMode,
  onToggleDarkMode,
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
            <div className="brand-subtitle">Level {levelInfo.level} · {language.appSubtitle}</div>
          </div>
        </div>

        <div className="home-topbar__actions">
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="theme-toggle-btn"
            aria-label={darkMode ? 'Helles Design aktivieren' : 'Dunkles Design aktivieren'}
            title={darkMode ? 'Helles Design' : 'Dunkles Design'}
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <RankBadge rank={rankInfo.current} />
        </div>
      </header>

      <div className="view-stack">
        <DailyPlanCard
          language={language}
          todayMinutes={todayMinutes}
          streak={streak}
          streakBonus={streakBonus}
          elo={elo}
          rankInfo={rankInfo}
          nextLessonEntry={nextLessonEntry}
          onStartNext={onStartLesson}
        />

        <DailyQuestsCard quests={dailyQuests} />

        {manifest.modules.map((mod) => (
          <ModuleSection
            key={mod.id}
            module={mod}
            isExpanded={isModuleExpanded(mod.id)}
            completedLessons={completedLessons}
            lessonCompletions={lessonCompletions}
            disabled={loadingLesson}
            onToggle={() => toggleModule(mod.id)}
            onStartLesson={onStartLesson}
          />
        ))}
      </div>
    </div>
  );
}
