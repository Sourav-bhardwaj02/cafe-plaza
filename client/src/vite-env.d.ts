/// <reference types="vite/client" />

declare module 'page-flip' {
  export class PageFlip {
    constructor(htmlParentElement: HTMLElement, settings: Record<string, unknown>);
    loadFromHTML(items: NodeListOf<HTMLElement> | HTMLElement[]): void;
    flipNext(corner?: 'top' | 'bottom'): void;
    flipPrev(corner?: 'top' | 'bottom'): void;
    flip(pageNum: number, corner?: 'top' | 'bottom'): void;
    turnToPage(pageNum: number): void;
    getPageCount(): number;
    on(eventName: string, callback: (e: { data: number }) => void): void;
    destroy(): void;
  }
}
