import { memo, type CSSProperties } from 'react';
import { Link } from 'react-router';
import type { ExerciseCategory, ExerciseSummary } from '../api/types';
import { label } from '../utils/format';
import { Icon, type IconName } from './Icon';
import { Badge, difficultyTone } from './ui';

/** Same labels, icons and gradients as the iPhone app. */
export const CATEGORY_META: Record<ExerciseCategory, { label: string; icon: IconName; gradient: [string, string] }> = {
  chest: { label: 'Chest', icon: 'catChest', gradient: ['#FF7A45', '#FF3D54'] },
  back: { label: 'Back', icon: 'catBack', gradient: ['#4F7BFF', '#6A4CFF'] },
  shoulders: { label: 'Shoulders', icon: 'catShoulders', gradient: ['#00B4D8', '#0077B6'] },
  biceps: { label: 'Biceps', icon: 'catBiceps', gradient: ['#FF9F1C', '#FF6B00'] },
  triceps: { label: 'Triceps', icon: 'catTriceps', gradient: ['#F15BB5', '#9B5DE5'] },
  legs: { label: 'Legs', icon: 'catLegs', gradient: ['#2EC4B6', '#118AB2'] },
  abs: { label: 'Abs', icon: 'catAbs', gradient: ['#FFC300', '#FF8C00'] },
  cardio: { label: 'Cardio', icon: 'catCardio', gradient: ['#FF4D6D', '#C9184A'] },
  full_body: { label: 'Full Body', icon: 'body', gradient: ['#7C7CFF', '#3A0CA3'] },
};

export const categoryIcon = (c: ExerciseCategory | null | undefined): IconName => (c ? CATEGORY_META[c].icon : 'dumbbell');

const gradient = (c: ExerciseCategory) => `linear-gradient(135deg, ${CATEGORY_META[c].gradient[0]}, ${CATEGORY_META[c].gradient[1]})`;

/**
 * Exercise artwork: the image when there is one, otherwise the category gradient with two soft circles
 * and the category icon, so every exercise has a consistent picture.
 */
export function ExerciseIllustration({ category, imageUrl, size = 56, radius = 16, style }: { category: ExerciseCategory; imageUrl?: string | null; size?: number | '100%'; radius?: number; style?: CSSProperties }) {
  const box: CSSProperties = { width: size, height: size === '100%' ? '100%' : size, borderRadius: radius, ...style };
  if (imageUrl) return <img src={imageUrl} alt="" className="illus" style={{ ...box, objectFit: 'cover' }} />;
  const px = typeof size === 'number' ? size : 220;
  return (
    <span className="illus" style={{ ...box, background: gradient(category) }} aria-hidden>
      <svg className="illus__rings" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        <circle cx="88" cy="12" r="30" fill="#fff" fillOpacity="0.12" />
        <circle cx="8" cy="96" r="22" fill="#fff" fillOpacity="0.1" />
      </svg>
      <Icon name={CATEGORY_META[category].icon} size={Math.round(px * 0.48)} strokeWidth={typeof size === 'number' && size < 48 ? 2 : 1.6} />
    </span>
  );
}

export function CategoryTile({ category, count, selected, onClick }: { category: ExerciseCategory; count?: number; selected?: boolean; onClick: () => void }) {
  const meta = CATEGORY_META[category];
  return (
    <button type="button" className="cat-tile" aria-pressed={!!selected} onClick={onClick} style={{ background: gradient(category) }} aria-label={`${meta.label}, ${count ?? 0} exercises`}>
      <Icon name={meta.icon} size={26} strokeWidth={1.8} />
      <span>
        <span className="t-subhead w7">{meta.label}</span>
        {count != null && <span className="t-caption cat-tile__count">{count} exercises</span>}
      </span>
    </button>
  );
}

/** Row card used in the library and pickers. */
export const ExerciseCard = memo(function ExerciseCard({ exercise, onToggleFavourite }: { exercise: ExerciseSummary; onToggleFavourite?: () => void }) {
  const equipment = exercise.equipment.filter((e) => e !== 'none').map(label).join(', ') || 'Bodyweight';
  return (
    <div className="ex-card">
      <Link to={`/app/library/${exercise.id}`} className="ex-card__link" aria-label={exercise.name}>
        <ExerciseIllustration category={exercise.category} imageUrl={exercise.imageUrl} size={60} radius={14} />
        <span className="ex-card__body">
          <span className="t-headline clip">{exercise.name}</span>
          <span className="t-footnote c2 clip">
            {exercise.primaryMuscle} · {equipment}
          </span>
          <span className="badges">
            <Badge label={label(exercise.difficulty)} tone={difficultyTone(exercise.difficulty)} />
            {exercise.isCustom && <Badge label="Custom" tone="accent" />}
          </span>
        </span>
      </Link>
      {onToggleFavourite && (
        <button type="button" className={`fav${exercise.isFavourite ? ' is-on' : ''}`} onClick={onToggleFavourite} aria-pressed={exercise.isFavourite} aria-label={exercise.isFavourite ? 'Remove from favourites' : 'Add to favourites'}>
          <Icon name={exercise.isFavourite ? 'heartFill' : 'heart'} size={22} strokeWidth={1.9} />
        </button>
      )}
    </div>
  );
});
