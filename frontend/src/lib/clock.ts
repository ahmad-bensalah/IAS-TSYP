// Business clock: the server's date (wall clock + scenario offset set by the administrator). Every "now" on screen uses it.
let offsetMs = 0;
export const setBusinessOffsetDays = (days: number) => { offsetMs = days * 864e5; };
export const businessOffsetDays = () => Math.round(offsetMs / 864e5);
export const nowMs = () => Date.now() + offsetMs;
export const now = () => new Date(nowMs());
