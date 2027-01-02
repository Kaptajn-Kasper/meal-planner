import { ElementRef, Injector, afterNextRender, inject } from '@angular/core';

/**
 * For when a pressed button disappears: returns a function that moves the keyboard to what
 * comes next, once the page has changed. Call it while creating a component.
 */
export function focusAfterChange(): (next: 'title' | { remove: number }) => void {
  const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const injector = inject(Injector);
  const title = () => page.querySelector<HTMLElement>('h1');
  /** The remove button now at that place in the list, or the last one. */
  const remove = (index: number) => {
    const buttons = page.querySelectorAll<HTMLElement>('.remove');
    return buttons[Math.min(index, buttons.length - 1)];
  };
  return (next) => {
    afterNextRender(() => ((next !== 'title' && remove(next.remove)) || title())?.focus(), { injector });
  };
}
