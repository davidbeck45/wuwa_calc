/**
 * Wuthering Tools+ (fork `plus`): one player's account, what the `mine` Team Cost runs, and the substat
 * spread mode every row wears. Kept beside solver.ts, which re-exports every name here, so solver.ts stays
 * under the 1,000-line rule.
 */
import { Rarity } from "../engine/def/stats.js";
import type { Member, TeamCost, Filters, Pick } from "./solver.js";
import type { Loadout } from "../engine/def/loadout.js";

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

/** `mine` (moved here from solver.ts, the same code): the player's chain level, and their weapon's rank where they
 *  wear one (none set, or not owned: `s0r1`). What solver.ts's `costGrant` hands a member under `mine`. */
export const mineGrant = (m?: Member): { sequence: number; refine: number } => {
  const a = m ? accountOf(m) : undefined;
  return a?.owned ? { sequence: a.sequence, refine: a.weapon ? Math.max(0, a.refine - 1) : 0 }
    : { sequence: 0, refine: 0 };
};
/** `mine`: where the weapon the player wears sits in the loadout's list, -1 where the list never names it (the member
 *  runs the best standard, solver.ts `accountWeapon`), null where none is set or the resonator is not owned. The
 *  name is matched as solver.ts `weaponBase` reads it (the ` R1` to ` R5` of a pinned rank dropped). */
export const wornAt = (m: Member): number | null => {
  const a = accountOf(m);
  if (!a?.owned || !a.weapon) return null;
  const want = normWeapon(a.weapon);
  return m.loadout.weapons.findIndex((w) => normWeapon(w.name.replace(/ R\d$/, "")) === want);
};
/** Whether a `mine` member runs a stand-in for the weapon the player actually wears. */
export const weaponApproximated = (m: Member): boolean => {
  const i = wornAt(m);
  if (i === null) return false;
  // listed, but not at the player's rank (a pinned R5 entry run for an R1 weapon), is a stand-in too; the rank index
  // is solver.ts `costRefine(m, i, "mine", true)`, the grant capped by the ranks the entry lists
  if (i < 0) return true;
  const ranks = m.loadout.refinements[i]!;
  return !ranks[Math.min(mineGrant(m).refine, ranks.length - 1)]!.name.endsWith(` R${accountOf(m)!.refine}`);
};

/** The spreads a member's rows run in buildsOf() (moved here from solver.ts, the same code; `open`: their Substats
 *  box is open). An open compare runs the standard spread, High Invest and a registered "My build" (`mySubs` is
 *  written only where true: a shipped solve's picks have to pack and unpack to the same text); a shut box runs the
 *  spread mode: High Invest, a registered My build (else ChemX32), or the pick's own spread. */
export function spreadsOf(l: Loadout, f: Filters, home: Pick, open: boolean): { highSubs: boolean; mySubs?: true }[] {
  const mode = subsMode(f);
  return open
    ? [{ highSubs: false }, { highSubs: true }, ...(l.mySubstat ? [{ highSubs: false, mySubs: true as const }] : [])]
    : mode === "high" ? [{ highSubs: true }]
      : mode === "mine" && l.mySubstat ? [{ highSubs: false, mySubs: true }]
        : [home.mySubs ? { highSubs: home.highSubs, mySubs: true } : { highSubs: home.highSubs }];
}
