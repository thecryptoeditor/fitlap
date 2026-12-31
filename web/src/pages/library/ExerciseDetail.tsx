import { useParams } from 'react-router';
import { errorMessage } from '../../api/client';
import { CategoryCode } from '../../components/exercise';
import { useToast } from '../../components/Toast';
import { Button, ButtonLink, ErrorState, Loading, PageHead, Stat } from '../../components/ui';
import { useExercise, useToggleFavourite } from '../../hooks/useExercises';
import { useStartWorkout } from '../../hooks/useStartWorkout';
import { formatClock, label } from '../../utils/format';

export function ExerciseDetail() {
  const { id = '' } = useParams();
  const toast = useToast();
  const q = useExercise(id);
  const fav = useToggleFavourite();
  const start = useStartWorkout();

  if (q.isLoading) return <Loading />;
  if (!q.data)
    return (
      <div className="page">
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      </div>
    );
  const ex = q.data;

  const startWith = () =>
    start.start({
      name: ex.name,
      exercises: [
        {
          exercise: ex.id,
          notes: '',
          sets: Array.from({ length: Math.max(1, Math.min(ex.recommendedSets, 10)) }, () => ({
            reps: ex.type === 'cardio' ? null : parseInt(ex.recommendedReps, 10) || null,
            weightKg: null,
            durationSeconds: null,
            distanceKm: null,
            restSeconds: ex.restSeconds,
            completed: false,
          })),
        },
      ],
    });

  return (
    <div className="page">
      <PageHead
        back={{ to: '/app/library', label: 'Library' }}
        kicker={`${label(ex.category)} · ${label(ex.type)}`}
        title={ex.name}
        actions={
          <>
            <Button
              icon="heart"
              variant={ex.isFavourite ? 'primary' : 'default'}
              onClick={() => fav.mutate({ id: ex.id, isFavourite: !ex.isFavourite }, { onError: (e) => toast(errorMessage(e), 'error') })}
            >
              {ex.isFavourite ? 'Favourite' : 'Add to favourites'}
            </Button>
            <ButtonLink to={`/app/progress/exercise/${ex.id}`} icon="chart">
              Your progress
            </ButtonLink>
            <Button variant="primary" icon="play" loading={start.isPending} onClick={startWith}>
              Train this now
            </Button>
          </>
        }
      />

      <section className="sheet cols-4">
        <div className="cell">
          <Stat label="Sets" value={ex.recommendedSets} />
        </div>
        <div className="cell">
          <Stat label="Reps" value={ex.recommendedReps} />
        </div>
        <div className="cell">
          <Stat label="Rest" value={formatClock(ex.restSeconds)} />
        </div>
        <div className="cell">
          <Stat label="Level" value={<span style={{ fontSize: '0.7em' }}>{label(ex.difficulty)}</span>} />
        </div>
      </section>

      <section className="sheet cols-3">
        <div className="cell span-2">
          <span className="label">
            <span className="signal">01 / </span>How to do it
          </span>
          <p style={{ fontSize: 18, color: 'var(--ink-2)', maxWidth: '62ch' }}>{ex.description}</p>
          <ol className="steps">
            {ex.instructions.map((step, i) => (
              <li key={i}>
                <span className="num signal">{String(i + 1).padStart(2, '0')}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="cell">
          <div className="cell__head">
            <span className="label">
              <span className="signal">02 / </span>Muscles
            </span>
            <CategoryCode category={ex.category} />
          </div>
          <div style={{ display: 'grid', gap: 4 }}>
            <span className="label">Primary</span>
            <span style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.03em' }}>{ex.primaryMuscle}</span>
          </div>
          {ex.secondaryMuscles.length > 0 && (
            <div style={{ display: 'grid', gap: 8 }}>
              <span className="label">Also works</span>
              <div className="chips">
                {ex.secondaryMuscles.map((m) => (
                  <span key={m} className="tag">
                    {m}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div style={{ display: 'grid', gap: 8 }}>
            <span className="label">Equipment</span>
            <div className="chips">
              {ex.equipment.map((e) => (
                <span key={e} className="tag">
                  {label(e)}
                </span>
              ))}
            </div>
          </div>
          {ex.videoUrl && (
            <a className="btn btn--sm" href={ex.videoUrl} target="_blank" rel="noreferrer">
              Watch a demo
            </a>
          )}
        </div>
        {ex.tips.length > 0 && (
          <div className="cell span-all">
            <span className="label">
              <span className="signal">03 / </span>Tips
            </span>
            <ul className="tips">
              {ex.tips.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
