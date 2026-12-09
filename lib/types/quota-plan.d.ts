/**
 * Quota-aware rotation: spend every allowance at the pace its own refill
 * deadline demands, so no window is wasted and none runs dry early.
 */
import { type GoUsage } from './contracts.ts';
/** A reading older than this is not trusted for routing. */
export declare const QUOTA_FRESH_MS: number;
/** Refresh a reading at most this often; routing never waits for a refresh. */
export declare const QUOTA_REFRESH_MS: number;
/** An account whose tightest window is this empty is held back. */
export declare const QUOTA_LOW = 0.05;
/** Override the rotation only when the better account burns this much faster. */
export declare const QUOTA_RATE_MARGIN = 1.15;
/** One metered window of an official usage response. */
export interface QuotaWindowReading {
    /** Spendable share of this window, `0..1`. */
    remaining: number;
    /** When this window refills, in epoch milliseconds. */
    resetsAt: number;
}
export interface QuotaReading {
    /** Windows that had not refilled when this reading was taken, soonest refill first. */
    windows: readonly QuotaWindowReading[];
    /** When this reading was taken, in epoch milliseconds. */
    at: number;
}
/** Reduce an official usage response to the windows routing compares. */
export declare function quotaReading(usage: GoUsage, at: number): QuotaReading;
/**
 * Share of one allowance that must be spent per millisecond to empty a window
 * exactly at its refill; the tightest window wins. Spending the account with
 * the highest rate first drains every allowance in time for its own deadline.
 */
export declare function quotaBurnRate(reading: QuotaReading, nowMs: number): number;
/**
 * Order the accounts a new conversation may start on: highest burn rate first,
 * so the allowance that must be spent fastest to refill on time goes first and
 * the rest are left for later. An account below `QUOTA_LOW` in any window
 * sinks to the end.
 *
 * The rotation order only changes when the leading account burns at least
 * `QUOTA_RATE_MARGIN` faster than the account the rotation picked, so near-equal
 * accounts keep alternating and a conversation does not jump for noise. Fewer
 * than two fresh readings for the whole set keeps the rotation untouched.
 */
export declare function planAccountOrder(input: {
    refs: readonly string[];
    quota: ReadonlyMap<string, QuotaReading>;
    nowMs?: number;
}): string[];
/** Latest official reading per account, fed by every usage fetch the Host makes. */
export declare class QuotaLedger {
    private readonly read;
    private readonly now;
    private readonly readings;
    private readonly attempts;
    constructor(read: (ref: string) => Promise<GoUsage>, now?: () => number);
    record(ref: string, usage: GoUsage): void;
    snapshot(): ReadonlyMap<string, QuotaReading>;
    /** Refresh stale readings in the background; a failing account retries after the interval. */
    refresh(refs: readonly string[]): void;
}
