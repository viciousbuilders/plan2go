import { createHmac } from "node:crypto";

/**
 * What a caller is counted as in our own table, so the table is not a log of
 * who visited. The same caller is always the same key, which is all a counter
 * needs.
 *
 * Hashed with a secret the table does not hold. There are only four billion
 * IPv4 addresses, so a plain hash of one is undone by hashing them all and
 * looking it up; without the secret there is nothing to hash them with.
 */
export function clientKeyFor(caller: string, secret: string): string {
  return createHmac("sha256", secret).update(caller, "utf8").digest("hex");
}
