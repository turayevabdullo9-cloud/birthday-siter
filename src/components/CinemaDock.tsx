import {ChevronDown, ChevronUp, Heart, Images} from 'lucide-react';
import {useState} from 'react';
import type {LocalizedContent} from '../i18n/translations';
import type {SceneId} from '../three/experienceMath';

interface CinemaDockProps {
  activeScene: SceneId;
  progress: number;
  theme: 'light' | 'dark';
  copy: LocalizedContent['cinema'];
  onJumpScene: (id: SceneId) => void;
  onOpenGallery: () => void;
  onSendLove: () => void;
}

/**
 * Quiet, collapsible bottom navigation dock for the continuous 3D world.
 * Uses crisp solid translucent surfaces (no backdrop-filter over WebGL).
 */
export function CinemaDock({
  activeScene,
  progress,
  theme,
  copy,
  onJumpScene,
  onOpenGallery,
  onSendLove,
}: CinemaDockProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`cinema-dock cinema-dock--${theme}${collapsed ? ' is-collapsed' : ''}`}
      aria-label={copy.showDock}
    >
      {collapsed ? (
        <button
          type="button"
          className="cinema-dock__toggle-pill"
          onClick={() => setCollapsed(false)}
          aria-expanded={false}
        >
          <ChevronUp size={14} strokeWidth={1.6} aria-hidden="true" />
          <span>{copy.showDock}</span>
        </button>
      ) : (
        <div className="cinema-dock__bar">
          <div className="cinema-dock__scenes" role="tablist" aria-label={copy.showDock}>
            {copy.scenes.map((scene) => {
              const isActive = activeScene === scene.id;
              return (
                <button
                  key={scene.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`cinema-dock__btn${isActive ? ' is-active' : ''}`}
                  onClick={() => onJumpScene(scene.id)}
                >
                  <span className="cinema-dock__num">{scene.num}</span>
                  <span className="cinema-dock__label">{scene.label}</span>
                </button>
              );
            })}
          </div>

          <span className="cinema-dock__divider" aria-hidden="true" />

          <div className="cinema-dock__progress" aria-hidden="true">
            <span
              className="cinema-dock__progress-fill"
              style={{transform: `scaleX(${progress})`}}
            />
          </div>

          <button
            type="button"
            className="cinema-dock__heart-btn"
            onClick={onSendLove}
            aria-label={copy.sendLove}
            title={copy.sendLove}
          >
            <Heart size={14} strokeWidth={1.6} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="cinema-dock__icon-btn"
            onClick={onOpenGallery}
            aria-label={copy.openGallery}
            title={copy.openGallery}
          >
            <Images size={15} strokeWidth={1.5} aria-hidden="true" />
            <span className="cinema-dock__gallery-label">{copy.openGallery}</span>
          </button>

          <button
            type="button"
            className="cinema-dock__collapse-btn"
            onClick={() => setCollapsed(true)}
            aria-label={copy.hideDock}
            title={copy.hideDock}
          >
            <ChevronDown size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      )}
    </aside>
  );
}
