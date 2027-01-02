import { effect, untracked } from '@angular/core';

/**
 * Lets the browser's Back go back inside the app. There is one address for all of it, so without
 * this, Back leaves the app. Call it once, where effects can be made.
 *
 * It uses one extra step in the history, made the first time the person goes inside. When they
 * have gone back with a button in the app the step is used again, or skipped by Back.
 */
export function backButton(isInside: () => boolean, goBack: () => void): void {
  const isAt = (step: 'first' | 'extra') => history.state?.step === step;
  const addStepIfInside = () => {
    if (!isInside() || isAt('extra')) return;
    history.replaceState({ step: 'first' }, '');
    history.pushState({ step: 'extra' }, '');
  };

  effect(addStepIfInside);

  window.addEventListener('popstate', () => {
    // Otherwise it was Forward, or a link to this page
    if (!isAt('first')) return;
    if (!untracked(isInside)) return history.back();
    goBack();
    untracked(addStepIfInside);
  });
}
