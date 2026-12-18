import { ActivatedRoute } from '@angular/router';

export function explorerGame(route: ActivatedRoute): string {
  let current: ActivatedRoute | null = route;

  while (current) {
    const game = current.snapshot.data['game'];

    if (typeof game === 'string' && game.length > 0) {
      return game;
    }

    current = current.parent;
  }

  return 'ark-evolved';
}
