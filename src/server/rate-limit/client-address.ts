import { isIPv6 } from "node:net";

/**
 * The caller's address. Vercel puts it first in x-forwarded-for. Callers we
 * cannot identify share one bucket, which is the strict direction to fail in.
 */
export function clientAddress(headers: Headers): string {
  const first = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return first === undefined || first === "" ? "unidentified" : first;
}

/** The groups of an IPv6 address that name the network it is on: its first 64 bits. */
const NETWORK_GROUPS = 4;

/** An IPv6 address in full is eight groups of sixteen bits. */
const ALL_GROUPS = 8;

/**
 * The groups of one side of a "::", each without its leading zeros. An IPv4
 * address written at the end, as in ::ffff:203.0.113.7, is the last two.
 */
function groupsOf(part: string): string[] {
  if (part === "") {
    return [];
  }
  return part.split(":").flatMap((group) => {
    if (!group.includes(".")) {
      return [Number.parseInt(group, 16).toString(16)];
    }
    const [a = 0, b = 0, c = 0, d = 0] = group.split(".").map(Number);
    return [(a * 256 + b).toString(16), (c * 256 + d).toString(16)];
  });
}

/** All eight groups of an IPv6 address, the run of zeros a "::" stands for written out. */
function ipv6Groups(address: string): string[] {
  // A zone, as in fe80::1%eth0, names the sender's own interface and not the address.
  const [bare = ""] = address.split("%");
  const [front = "", back] = bare.split("::");
  const before = groupsOf(front);
  if (back === undefined) {
    return before;
  }
  const after = groupsOf(back);
  const zeros = Array.from({ length: ALL_GROUPS - before.length - after.length }, () => "0");
  return [...before, ...zeros, ...after];
}

/** Whether the groups are an IPv4 address written the IPv6 way, ::ffff:203.0.113.7. */
function isMappedIPv4(groups: readonly string[]): boolean {
  return groups.slice(0, 5).every((group) => group === "0") && groups[5] === "ffff";
}

function mappedIPv4(groups: readonly string[]): string {
  const high = Number.parseInt(groups[6] ?? "0", 16);
  const low = Number.parseInt(groups[7] ?? "0", 16);
  return [Math.floor(high / 256), high % 256, Math.floor(low / 256), low % 256].join(".");
}

/**
 * What a caller is counted as.
 *
 * An IPv4 address is one connection, or one household or office behind one
 * router, and is counted as it is. An IPv6 address is not one connection:
 * a connection is handed a whole network of them, a /64 at the least, which
 * is more addresses than anyone could use up, and a script can send every
 * request from a new one. Counted by address, each request would start a
 * count of its own and no limit would hold anybody. So an IPv6 caller is
 * counted by its /64, the network one connection is given.
 *
 * An IPv4 address written the IPv6 way is the IPv4 caller it names, and is
 * counted with it. Anything that is not an address at all is counted as it
 * was given, so every caller that sends it shares one count.
 */
export function countedAs(address: string): string {
  if (!isIPv6(address)) {
    return address;
  }
  const groups = ipv6Groups(address);
  if (isMappedIPv4(groups)) {
    return mappedIPv4(groups);
  }
  return `${groups.slice(0, NETWORK_GROUPS).join(":")}::/64`;
}
