import { Home, Compass, Layers, BookMarked, Award } from 'lucide-react';

const ICON_MAP = {
  home: Home,
  guide: Compass,
  decks: Layers,
  dictionary: BookMarked,
  profile: Award,
};

export function BottomNav({ tabs, activeTab, onSelectTab }) {
  return (
    <nav className="bottom-nav" aria-label="Hauptnavigation">
      <div className="bottom-nav__grid">
        {tabs.map((tab) => {
          const IconComponent = ICON_MAP[tab.icon] || Home;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`nav-item ${isActive ? 'is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              <IconComponent size={22} strokeWidth={isActive ? 2.4 : 1.9} />
              <span className="nav-item__label">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
