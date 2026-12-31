import { Injectable } from '@angular/core';

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** Hands a text to the phone's share menu, or copies it where there is none. */
@Injectable({ providedIn: 'root' })
export class ShareService {
  async share(text: string): Promise<ShareResult> {
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return 'shared';
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
        // Not allowed here: copy instead
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
}
