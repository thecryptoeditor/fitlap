import type { ExerciseCategory } from '../api/types';

export const CATEGORY_CODE: Record<ExerciseCategory, string> = {
  chest: 'CH',
  back: 'BK',
  shoulders: 'SH',
  biceps: 'BI',
  triceps: 'TR',
  legs: 'LG',
  abs: 'AB',
  cardio: 'CA',
  full_body: 'FB',
};

/** Two-letter category code in a box: the library's visual shorthand. */
export function CategoryCode({ category, size = 44 }: { category: ExerciseCategory | null; size?: number }) {
  return (
    <span className="cat-code" style={{ ['--size' as string]: `${size}px` }} aria-hidden>
      {category ? CATEGORY_CODE[category] : '··'}
    </span>
  );
}
