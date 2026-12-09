import { describe, expect, it } from "vitest";
import { clientAddress, countedAs } from "./client-address";

describe("clientAddress", () => {
  it("is the first address Vercel lists", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" });

    expect(clientAddress(headers)).toBe("203.0.113.7");
  });

  it("puts a caller with no address in the bucket shared by every such caller", () => {
    expect(clientAddress(new Headers())).toBe("unidentified");
    expect(clientAddress(new Headers({ "x-forwarded-for": " " }))).toBe("unidentified");
  });
});

describe("countedAs", () => {
  it("counts an IPv4 caller by its address", () => {
    expect(countedAs("203.0.113.7")).toBe("203.0.113.7");
  });

  it("counts every address on one IPv6 network as one caller", () => {
    const first = countedAs("2001:db8:abcd:12::1");
    const last = countedAs("2001:db8:abcd:12:ffff:ffff:ffff:fffe");

    expect(first).toBe("2001:db8:abcd:12::/64");
    expect(last).toBe(first);
  });

  it("tells the next IPv6 network apart", () => {
    expect(countedAs("2001:db8:abcd:13::1")).not.toBe(countedAs("2001:db8:abcd:12::1"));
  });

  it("reads an IPv6 address however it is written", () => {
    const network = "2001:db8:0:12::/64";

    expect(countedAs("2001:0DB8:0000:0012:0000:0000:0000:0001")).toBe(network);
    expect(countedAs("2001:db8:0:12::1")).toBe(network);
    expect(countedAs("2001:db8::12:0:0:0:1")).toBe(network);
    expect(countedAs("2001:db8:0:12:1::")).toBe(network);
  });

  it("writes out a run of zeros inside the network", () => {
    expect(countedAs("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(countedAs("::1")).toBe("0:0:0:0::/64");
  });

  it("leaves the zone off an address that has one", () => {
    expect(countedAs("fe80::1%eth0")).toBe("fe80:0:0:0::/64");
  });

  it("counts an IPv4 address written the IPv6 way as the IPv4 caller", () => {
    expect(countedAs("::ffff:203.0.113.7")).toBe("203.0.113.7");
    expect(countedAs("::ffff:cb00:7107")).toBe("203.0.113.7");
  });

  it("counts anything that is not an address as it was given", () => {
    expect(countedAs("unidentified")).toBe("unidentified");
  });
});
