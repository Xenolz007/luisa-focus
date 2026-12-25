import type { Run } from './store';
// Im Browser gibt es keine geplanten Mitteilungen.
export function scheduleEnd(_run: Run, _name: string) {}
export function cancelEnd() {}
