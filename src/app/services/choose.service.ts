import { Injectable, computed, inject, signal } from '@angular/core';
import { RECIPES } from '../data/recipes';
import { MAINS, Recipe } from '../models/meal.model';
import { PlanService } from './plan.service';
import { StorageService } from './storage.service';

const CHOOSE_KEY = 'meal-planner-choose';
const OFFERS = 3;
const BALLOT_PER_MAIN = 2;

export const WAYS = ['turns', 'vote', 'list'] as const;
export type Way = (typeof WAYS)[number];

interface Choosing {
  way: Way;
  /** Recipe ids offered to the person whose turn it is. */
  offers: string[];
  /** Recipe ids that have been offered lately, so that others come first. */
  offered: string[];
  /** 0 until the vote starts. */
  voters: number;
  /** Recipe ids everybody votes on, in order. */
  ballot: string[];
  /** One answer per vote: the first voter's whole ballot, then the next voter's. */
  answers: boolean[];
  /** The latest voter who has taken the phone. Votes saved by earlier versions don't have it. */
  ready?: number;
}

/** The latest thing that can be regretted. Not remembered between visits. */
export interface Change {
  /** Translation key under `CHANGE`. */
  what: 'ADDED' | 'REMOVED' | 'NEW_WEEK' | 'ANSWERED' | 'VOTE_CLEARED' | 'UNDONE';
  recipe?: Recipe;
  /** How everything was, unless it can't be undone. */
  before?: { factors: Record<string, number>; started?: number; choosing: Choosing };
}

const NO_VOTE = { voters: 0, ballot: [], answers: [], ready: 1 };
const START: Choosing = { way: 'turns', offers: [], offered: [], ...NO_VOTE };

const byId = new Map(RECIPES.map((r) => [r.id, r]));

function shuffle<T>(items: readonly T[]): T[] {
  return items
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
}

/** Three ways for a family to agree on the recipes of the week. Remembered between visits. */
@Injectable({ providedIn: 'root' })
export class ChooseService {
  private readonly storage = inject(StorageService);
  private readonly plan = inject(PlanService);
  private readonly state = signal<Choosing>(this.load());
  private readonly change = signal<Change | undefined>(undefined);

  readonly lastChange = this.change.asReadonly();
  readonly way = computed(() => this.state().way);
  readonly offers = computed(() => this.state().offers.map((id) => byId.get(id)!));
  readonly voters = computed(() => this.state().voters);
  readonly ballotSize = computed(() => this.state().ballot.length);
  /** What is being voted on now, or nothing when everybody has voted. */
  readonly vote = computed(() => {
    const { voters, ballot, answers } = this.state();
    if (answers.length >= voters * ballot.length) return undefined;
    const index = answers.length % ballot.length;
    return {
      recipe: byId.get(ballot[index])!,
      number: index + 1,
      voter: Math.floor(answers.length / ballot.length) + 1,
    };
  });
  /** The voter who is to have the phone now, until they say that they have it. */
  readonly handover = computed(() => {
    const vote = this.vote();
    return vote && vote.number === 1 && vote.voter > 1 && vote.voter !== this.state().ready
      ? vote.voter
      : undefined;
  });
  /** The recipes voted on, the most wanted first. */
  readonly results = computed(() => {
    const { ballot, answers } = this.state();
    return ballot
      .map((id, index) => ({
        recipe: byId.get(id)!,
        yes: answers.filter((yes, i) => yes && i % ballot.length === index).length,
      }))
      .sort((a, b) => b.yes - a.yes);
  });

  constructor() {
    if (this.offers().length === 0) this.drawOffers();
  }

  show(way: Way): void {
    this.update({ way });
  }

  toggle(recipeId: string): void {
    this.remember(this.plan.isChosen(recipeId) ? 'REMOVED' : 'ADDED', byId.get(recipeId));
    this.plan.toggleRecipe(recipeId);
    if (this.state().offers.includes(recipeId)) this.drawOffers();
  }

  offerOthers(): void {
    this.forgetChange();
    this.drawOffers();
  }

  /** Undoes the last change, but stays on the same screen and way to choose. */
  undo(): void {
    const before = this.change()?.before;
    if (!before) return;
    this.plan.choose(before.factors, before.started);
    this.update({ ...before.choosing, way: this.way() });
    this.change.set({ what: 'UNDONE' });
  }

  /** For when something else has happened, which undoing would also take back. */
  forgetChange(): void {
    this.change.set(undefined);
  }

  seeList(): void {
    this.forgetChange();
    this.plan.show('list');
  }

  leaveList(): void {
    this.forgetChange();
    this.plan.show('pick');
  }

  /** Offers recipes with different main ingredients, those not offered lately first. */
  private drawOffers(): void {
    const { offers, offered } = this.state();
    const open = RECIPES.filter((r) => !this.plan.isChosen(r.id));
    let seen = offered;
    let pool = open.filter((r) => !seen.includes(r.id));
    if (new Set(pool.map((r) => r.main)).size < OFFERS) {
      seen = [];
      pool = open.filter((r) => !offers.includes(r.id));
    }
    const next = this.draw(pool, 1).slice(0, OFFERS);
    this.update({ offers: next, offered: [...seen, ...next] });
  }

  startVote(voters: number): void {
    this.forgetChange();
    const open = RECIPES.filter((r) => !this.plan.isChosen(r.id));
    this.update({ voters, ballot: this.draw(open, BALLOT_PER_MAIN), answers: [], ready: 1 });
  }

  answer(yes: boolean): void {
    // The second press of a double tap can come before the page has changed
    if (!this.vote() || this.handover()) return;
    this.remember('ANSWERED');
    this.update({ answers: [...this.state().answers, yes] });
  }

  /** Nobody can undo the answers of the person before them. */
  takeOver(): void {
    this.forgetChange();
    this.update({ ready: this.handover() });
  }

  clearVote(): void {
    this.remember('VOTE_CLEARED');
    this.update(NO_VOTE);
  }

  startWeek(): void {
    this.remember('NEW_WEEK');
    this.plan.clear();
    this.update({ ...NO_VOTE, offered: [] });
    this.drawOffers();
  }

  /** Ids of random recipes, up to `perMain` for each main ingredient. */
  private draw(pool: Recipe[], perMain: number): string[] {
    const picked = MAINS.flatMap((main) =>
      shuffle(pool.filter((r) => r.main === main)).slice(0, perMain)
    );
    return shuffle(picked).map((r) => r.id);
  }

  private remember(what: Change['what'], recipe?: Recipe): void {
    this.change.set({
      what,
      recipe,
      before: { factors: this.plan.factors(), started: this.plan.started(), choosing: this.state() },
    });
  }

  private update(change: Partial<Choosing>): void {
    this.state.update((state) => ({ ...state, ...change }));
    this.storage.write(CHOOSE_KEY, JSON.stringify(this.state()));
  }

  /** Starts over, except for the way to choose, if anything saved no longer makes sense. */
  private load(): Choosing {
    let saved: Partial<Choosing> | null = null;
    try {
      saved = JSON.parse(this.storage.read(CHOOSE_KEY) ?? 'null');
    } catch {
      // Not ours, or damaged
    }
    const way = WAYS.find((w) => w === saved?.way) ?? START.way;
    const known = (ids: unknown) => Array.isArray(ids) && ids.every((id) => byId.has(id));
    const valid =
      known(saved?.offers) &&
      known(saved?.offered) &&
      known(saved?.ballot) &&
      Array.isArray(saved?.answers) &&
      Number.isInteger(saved?.voters);
    return valid ? { ...START, ...saved, way } : { ...START, way };
  }
}
