import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, map } from 'rxjs/operators';

/**
 * RxJS reactive pipeline for debounced autosave events.
 * Mirrors how Canva uses RxJS streams to decouple high-frequency editor
 * interactions from persistence side effects.
 */
export function createAutosaveStream(
  onSave: () => void,
  delayMs = 650,
): { trigger: () => void; dispose: () => void } {
  const subject = new Subject<void>();
  const subscription: Subscription = subject
    .pipe(debounceTime(delayMs))
    .subscribe(() => onSave());

  return {
    trigger: () => subject.next(),
    dispose: () => {
      subscription.unsubscribe();
      subject.complete();
    },
  };
}

/**
 * RxJS reactive stream for debounced search input filtering.
 */
export function createSearchStream(
  onQuery: (normalizedQuery: string) => void,
  delayMs = 140,
): { push: (rawValue: string) => void; dispose: () => void } {
  const subject = new Subject<string>();
  const subscription: Subscription = subject
    .pipe(
      map((value) => value.toLowerCase().trim()),
      debounceTime(delayMs),
      distinctUntilChanged(),
    )
    .subscribe((normalized) => onQuery(normalized));

  return {
    push: (rawValue: string) => subject.next(rawValue),
    dispose: () => {
      subscription.unsubscribe();
      subject.complete();
    },
  };
}
