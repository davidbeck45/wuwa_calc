/**
 * Wuthering Tools+ (fork `plus`): one player's account, what the `mine` Team Cost runs, and the substat
 * spread mode every row wears. Kept beside solver.ts, which re-exports every name here, so solver.ts stays
 * under the 1,000-line rule.
 */
import { Rarity } from "../engine/def/stats.js";
import type { Member, TeamCost, Filters } from "./solver.js";

/** One player's account (Wuthering Tools+), by resonator name: what the `mine` cost runs them at.
 *  `weapon` is the worn weapon's base name (matched against the loadout's own list with spaces and
 *  punctuation dropped, `normWeapon`), `refine` its rank 1-5; `owned` false is a resonator the
 *  player lacks — it runs as `s0r1` and the page may leave its teams out (model.ts `ownedOnly`). */
export interface AccountEntry { sequence: number; weapon: string | null; refine: number; owned: boolean }
let account: Record<string, AccountEntry> = {};
let accountKey = "";
/** Register (or clear, with null) the player's account. `key` tells one export from the next in
 *  row keys and shipped-solve signatures, so a new export never reads a stale solve. Both the page
 *  and its solver workers must be told. Returns how many resonators were registered. */
export function setAccountState(entries: Record<string, AccountEntry> | null, key = ""): number {
  account = entries ?? {};
  accountKey = entries ? key : "";
  return Object.keys(account).length;
}
export const hasAccountState = (): boolean => accountKey !== "";
/** The account's entry for a member. A 4* or a Rover form (`Rarity.FreeS6`) is everyone's — Riley runs
 *  them S6 on standard/4* weapons throughout — so one the account never set up still counts as
 *  owned, at that default; one it did set up (a weapon equipped) runs the account's weapon. His
 *  `FreeS0` and `FreeS2` kits are not everyone's at those levels, so they count only where set up. */
export const accountOf = (m: Member): AccountEntry | undefined => {
  const a = account[m.loadout.resonator.name];
  if (a?.owned || !hasAccountState()) return a;
  if (m.loadout.resonator.tier === Rarity.FreeS6) {
    return { sequence: 6, weapon: a?.weapon ?? null, refine: a?.refine ?? 1, owned: true };
  }
  return a;
};
/** The cost as keys and signatures carry it: `mine` is one player's, so it carries their key. */
export const costTag = (cost: TeamCost): string => (cost === "mine" ? `mine.${accountKey}` : cost);
export const normWeapon = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** The substat spread every row wears while its Substats box is shut (Wuthering Tools+): the
 *  ChemX32 default (`standard`), every member's High Invest spread (`high`), or the player's own
 *  build where one was registered through `setMySubstat()` and ChemX32 where none was (`mine`).
 *  A row's spread, not a compare: it opens no column and adds no row — the same picks run in
 *  another spread, the way an open box's High Invest / My build rows do. */
export const SUBS_MODES = ["standard", "high", "mine"] as const;
export type SubsMode = typeof SUBS_MODES[number];
export const subsMode = (f: Filters): SubsMode => f.subs ?? "standard";
