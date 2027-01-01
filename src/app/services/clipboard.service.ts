import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ClipboardService {
  /**
   * Copies the lines both as a formatted list and as plain text. Apple Reminders makes one
   * item per line only from the formatted one. Returns whether it worked: the browser can refuse.
   */
  async copyLines(lines: string[]): Promise<boolean> {
    const list = document.createElement('ul');
    for (const line of lines) {
      list.appendChild(document.createElement('li')).textContent = line;
    }
    const blob = (type: string, text: string) => new Blob([text], { type });
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': blob('text/html', list.outerHTML),
          'text/plain': blob('text/plain', lines.join('\n')),
        }),
      ]);
      return true;
    } catch {
      return false;
    }
  }
}
