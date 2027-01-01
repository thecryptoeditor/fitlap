import { useParams } from 'react-router';
import { errorMessage } from '../../api/client';
import { CATEGORY_META, ExerciseIllustration } from '../../components/exercise';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { Badge, Button, ButtonLink, Card, Chip, difficultyTone, ErrorState, IconButton, LoadingState, Screen } from '../../components/ui';
import { useExercise, useToggleFavourite } from '../../hooks/useExercises';
import { useStartWorkout } from '../../hooks/useStartWorkout';
import { formatClock, label } from '../../utils/format';

export function ExerciseDetail() {
  const { id = '' } = useParams();
  const toast = useToast();
  const q = useExercise(id);
  const fav = useToggleFavourite();
  const start = useStartWorkout();

  if (q.isLoading) return <LoadingState />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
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

  const stats = [
    { icon: 'layers' as const, label: 'Sets', value: String(ex.recommendedSets) },
    { icon: 'repeat' as const, label: ex.type === 'cardio' ? 'Duration' : 'Reps', value: ex.recommendedReps },
    { icon: 'stopwatch' as const, label: 'Rest', value: ex.restSeconds ? formatClock(ex.restSeconds) : '—' },
  ];
  const toggleFav = () =>
    fav.mutate(
      { id: ex.id, isFavourite: !ex.isFavourite },
      { onSuccess: () => toast(ex.isFavourite ? 'Removed from favourites' : 'Added to favourites'), onError: (e) => toast(errorMessage(e), 'error') },
    );

  return (
    <Screen back={{ to: '/app/library', label: 'Exercises' }}>
      <div className="detail">
        <div className="detail__media">
          <ExerciseIllustration category={ex.category} imageUrl={ex.imageUrl} size="100%" radius={24} style={{ aspectRatio: '16 / 10' }} />
        </div>
        <div className="stack detail__intro">
          <div className="badges">
            <Badge label={CATEGORY_META[ex.category].label} tone="primary" />
            <Badge label={label(ex.difficulty)} tone={difficultyTone(ex.difficulty)} />
            <Badge label={label(ex.type)} tone="accent" />
            {ex.isCustom && <Badge label="Custom" tone="info" />}
          </div>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <h1 className="t-title1">{ex.name}</h1>
            <IconButton icon={ex.isFavourite ? 'heartFill' : 'heart'} label={ex.isFavourite ? 'Remove from favourites' : 'Add to favourites'} tone="soft" size={40} className={ex.isFavourite ? 'c-danger' : undefined} onClick={toggleFav} />
          </div>
          {ex.description && <p className="t-callout c2">{ex.description}</p>}
          <div className="detail__stats">
            {stats.map((x) => (
              <Card key={x.label} className="detail__stat">
                <Icon name={x.icon} size={20} strokeWidth={2} className="c-primary" />
                <span className="t-headline w8 clip">{x.value}</span>
                <span className="t-caption c2">{x.label}</span>
              </Card>
            ))}
          </div>
          <Button block icon="playFill" loading={start.isPending} onClick={startWith}>
            Train this now
          </Button>
        </div>
      </div>

      <div className="split">
        <div className="stack stack--lg">
          <Card className="stack">
            <h2 className="t-headline">Muscles worked</h2>
            <div className="row" style={{ gap: 8 }}>
              <Icon name="target" size={18} strokeWidth={2} className="c-primary" />
              <span className="t-subhead w7">{ex.primaryMuscle}</span>
              <span className="t-caption c3">Primary</span>
            </div>
            {ex.secondaryMuscles.length > 0 && (
              <div className="chip-wrap">
                {ex.secondaryMuscles.map((m) => (
                  <Chip key={m} label={m} size="sm" />
                ))}
              </div>
            )}
            <hr className="divider" />
            <h2 className="t-headline">Equipment</h2>
            <div className="chip-wrap">
              {ex.equipment.map((e) => (
                <Chip key={e} label={label(e)} size="sm" icon={e === 'none' ? 'body' : 'dumbbell'} />
              ))}
            </div>
          </Card>
          {ex.tips.length > 0 && (
            <Card className="stack tips-card">
              <div className="row" style={{ gap: 8 }}>
                <Icon name="sparkles" size={18} strokeWidth={2} className="c-warning" />
                <h2 className="t-headline">Tips</h2>
              </div>
              {ex.tips.map((t, i) => (
                <p key={i} className="t-subhead c2">
                  • {t}
                </p>
              ))}
            </Card>
          )}
        </div>
        <div className="stack stack--lg">
          {ex.instructions.length > 0 && (
            <Card className="stack" style={{ gap: 14 }}>
              <h2 className="t-headline">How to do it</h2>
              {ex.instructions.map((step, i) => (
                <div key={i} className="step">
                  <span className="step__num">{i + 1}</span>
                  <span className="t-callout">{step}</span>
                </div>
              ))}
            </Card>
          )}
          {ex.videoUrl && (
            <a className="button button--secondary button--md button--block" href={ex.videoUrl} target="_blank" rel="noreferrer">
              <Icon name="playFill" size={18} /> Watch demonstration
            </a>
          )}
          <ButtonLink to={`/app/progress/exercise/${ex.id}`} variant="secondary" size="md" icon="trendUp" block>
            Your progress
          </ButtonLink>
        </div>
      </div>
    </Screen>
  );
}
