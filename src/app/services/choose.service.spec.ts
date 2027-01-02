import { TestBed } from '@angular/core/testing';
import { RECIPES } from '../data/recipes';
import { ChooseService } from './choose.service';
import { PlanService } from './plan.service';

describe('ChooseService', () => {
  const create = () => {
    TestBed.resetTestingModule();
    return { choose: TestBed.inject(ChooseService), plan: TestBed.inject(PlanService) };
  };

  beforeEach(() => localStorage.clear());

  it('offers three recipes with different main ingredients, never a chosen one', () => {
    const { choose, plan } = create();
    for (let i = 0; i < 100; i++) {
      const offers = choose.offers();
      expect(new Set(offers.map((r) => r.main)).size).toBe(3);
      expect(offers.some((r) => plan.isChosen(r.id))).toBe(false);
      if (i % 20 === 0) choose.toggle(offers[0].id);
      else choose.offerOthers();
      expect(choose.offers().some((r) => offers.includes(r))).toBe(false);
    }
    expect(plan.chosen().length).toBe(5);
  });

  it('runs out of offers without breaking', () => {
    const { choose } = create();
    for (const { id } of RECIPES) choose.toggle(id);
    choose.offerOthers();
    expect(choose.offers()).toEqual([]);
    choose.startVote(2);
    expect(choose.vote()).toBeUndefined();
  });

  it('counts the votes of everybody and puts the most wanted first', () => {
    const { choose } = create();
    choose.startVote(2);
    const size = choose.ballotSize();
    expect(size).toBe(8);
    const wanted = choose.results()[3].recipe;
    for (let i = 0; i < 2 * size; i++) {
      if (i === size) choose.takeOver();
      const vote = choose.vote()!;
      expect([vote.voter, vote.number]).toEqual([i < size ? 1 : 2, (i % size) + 1]);
      choose.answer(vote.recipe === wanted);
    }
    expect(choose.vote()).toBeUndefined();
    expect(choose.results()[0]).toEqual({ recipe: wanted, yes: 2 });
    expect(choose.results()[1].yes).toBe(0);
  });

  it('remembers where it got to, until a new week starts', () => {
    const { choose } = create();
    choose.show('vote');
    choose.startVote(3);
    choose.answer(true);
    const next = choose.vote();

    const restored = create();
    expect(restored.choose.way()).toBe('vote');
    expect(restored.choose.vote()).toEqual(next);

    restored.choose.toggle('lasagne');
    restored.choose.startWeek();
    expect(restored.plan.chosen()).toEqual([]);
    expect(restored.choose.voters()).toBe(0);
  });

  it('hands the phone over between voters, without undo for the next one', () => {
    const { choose } = create();
    choose.startVote(2);
    const size = choose.ballotSize();
    for (let i = 0; i < size; i++) {
      expect(choose.handover()).toBeUndefined();
      choose.answer(true);
    }
    expect(choose.handover()).toBe(2);
    choose.answer(true); // Has no effect until the next voter is ready
    expect(choose.vote()!.number).toBe(1);
    expect(create().choose.handover()).toBe(2);

    choose.undo();
    expect([choose.handover(), choose.vote()!.voter, choose.vote()!.number]).toEqual([undefined, 1, size]);
    choose.answer(true);
    choose.takeOver();
    expect([choose.handover(), choose.lastChange()]).toEqual([undefined, undefined]);
    expect(create().choose.handover()).toBeUndefined();
    choose.answer(true);
    choose.undo();
    expect([choose.handover(), choose.vote()!.voter, choose.vote()!.number]).toEqual([undefined, 2, 1]);
  });

  it('resumes votes saved before the phone was handed over', () => {
    const { choose } = create();
    choose.show('vote');
    choose.startVote(2);
    const size = choose.ballotSize();
    const { ready, ...old } = JSON.parse(localStorage.getItem('meal-planner-choose')!);
    expect(ready).toBe(1);
    for (const [answers, voter, number, handover] of [
      [0, 1, 1, undefined],
      [3, 1, 4, undefined],
      [size, 2, 1, 2],
      [size + 1, 2, 2, undefined],
    ]) {
      const saved = { ...old, answers: Array(answers).fill(true) };
      localStorage.setItem('meal-planner-choose', JSON.stringify(saved));
      const restored = create().choose;
      expect([restored.vote()!.voter, restored.vote()!.number, restored.handover()]).toEqual([voter, number, handover]);
    }
  });

  it('undoes the last change, on the plan and the way of choosing', () => {
    const { choose, plan } = create();
    choose.toggle('lasagne');
    plan.cycleFactor('lasagne');
    plan.show('list');
    choose.startVote(2);
    choose.answer(true);
    const everything = () => [
      plan.factors(),
      plan.started(),
      choose.offers(),
      choose.results(),
      choose.vote(),
      JSON.parse(localStorage.getItem('meal-planner-choose')!),
    ];
    const before = everything();
    const changes = {
      ADDED: () => choose.toggle(choose.offers()[0].id),
      REMOVED: () => choose.toggle('lasagne'),
      ANSWERED: () => choose.answer(false),
      VOTE_CLEARED: () => choose.clearVote(),
      NEW_WEEK: () => choose.startWeek(),
    };
    for (const [what, change] of Object.entries(changes)) {
      change();
      expect(choose.lastChange()?.what).toBe(what);
      expect(everything()).not.toEqual(before);
      choose.undo();
      expect(everything()).toEqual(before);
      choose.undo(); // Nothing left to undo
      expect(everything()).toEqual(before);
    }
    expect(create().plan.factors()).toEqual({ lasagne: 2 });
  });

  it('undoes back to the day the week started', () => {
    const { choose, plan } = create();
    choose.toggle('lasagne');
    const started = plan.started()!;
    vi.spyOn(Date, 'now').mockReturnValue(started + 1e9);
    for (const change of [() => choose.startWeek(), () => choose.toggle('lasagne')]) {
      change();
      expect(plan.started()).toBeUndefined();
      choose.undo();
      expect(plan.started()).toBe(started);
    }
    vi.restoreAllMocks();
  });

  it('stays where you are when undoing, and forgets a change once something else happens', () => {
    const { choose, plan } = create();
    choose.toggle('lasagne');
    plan.show('list');
    choose.toggle('lasagne');
    expect(plan.screenState()).toBe('pick');
    choose.show('list');
    choose.undo();
    expect([plan.screenState(), choose.way()]).toEqual(['pick', 'list']);

    choose.toggle('moussaka');
    choose.offerOthers();
    choose.undo();
    expect(plan.chosen().length).toBe(2);
  });

  it('starts over from saved values it does not know', () => {
    for (const saved of ['not json', '7', '{"way": "dice"}', '{"way": "list", "offers": ["gone"]}']) {
      localStorage.setItem('meal-planner-choose', saved);
      expect(create().choose.offers().length).toBe(3);
    }
  });
});
