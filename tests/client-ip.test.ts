import { describe, expect, it } from "vitest";
import { clientAddress, clientAddressOptions } from "@/server/client-ip";

const h = (init: Record<string, string>) => new Headers(init);

describe("visitor identification", () => {
  it("ignores client-supplied X-Forwarded-For entries", () => {
    // A visitor sends "X-Forwarded-For: 203.0.113.7"; the proxy appends the real address.
    expect(clientAddress(h({ "x-forwarded-for": "203.0.113.7, 198.51.100.4" }), { hops: 1 })).toBe("198.51.100.4");
    expect(clientAddress(h({ "x-forwarded-for": "203.0.113.7, 203.0.113.8, 198.51.100.4, 10.0.0.2" }), { hops: 2 })).toBe("198.51.100.4");
    expect(clientAddress(h({ "x-forwarded-for": "198.51.100.4" }), { hops: 2 })).toBe("198.51.100.4");
  });

  it("prefers the configured edge header and falls back safely when it is missing", () => {
    const opts = { header: "true-client-ip", hops: 1 };
    expect(clientAddress(h({ "true-client-ip": "198.51.100.9", "x-forwarded-for": "203.0.113.7, 198.51.100.9" }), opts)).toBe("198.51.100.9");
    expect(clientAddress(h({ "x-forwarded-for": "203.0.113.7, 198.51.100.4" }), opts)).toBe("198.51.100.4");
    expect(clientAddress(h({ "true-client-ip": "not-an-ip", "x-forwarded-for": "198.51.100.4" }), opts)).toBe("198.51.100.4");
  });

  it("normalizes ports, IPv6 and mapped IPv4, and rejects junk", () => {
    expect(clientAddress(h({ "x-forwarded-for": "198.51.100.4:51234" }), { hops: 1 })).toBe("198.51.100.4");
    expect(clientAddress(h({ "x-forwarded-for": "[2001:DB8::1]:443" }), { hops: 1 })).toBe("2001:db8::1");
    expect(clientAddress(h({ "x-forwarded-for": "::ffff:198.51.100.4" }), { hops: 1 })).toBe("198.51.100.4");
    expect(clientAddress(h({ "x-forwarded-for": "<script>" }), { hops: 1 })).toBe("unidentified");
    expect(clientAddress(h({}), { hops: 1 })).toBe("unidentified");
  });

  it("reads options from the environment with safe defaults", () => {
    expect(clientAddressOptions({})).toEqual({ header: undefined, hops: 1 });
    expect(clientAddressOptions({ CLIENT_IP_HEADER: " True-Client-IP ", TRUSTED_PROXY_HOPS: "2" })).toEqual({ header: "true-client-ip", hops: 2 });
    expect(clientAddressOptions({ TRUSTED_PROXY_HOPS: "0" }).hops).toBe(1);
    expect(clientAddressOptions({ TRUSTED_PROXY_HOPS: "abc" }).hops).toBe(1);
  });
});
