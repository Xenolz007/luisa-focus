import type { Run } from './store';
// Im Browser gibt es keine geplanten Mitteilungen.
export function scheduleEnd(_run: Run, _name: string, _gespeichert?: Promise<unknown>) {}
export function refreshEnd(_run: Run, _name: string) {}
export function cancelEnd() {}
export const abgelehnt = async () => false;
