export const vehicleKinds = ["bike", "compact", "van"] as const;
export type VehicleKind = (typeof vehicleKinds)[number];
export type Fit = "smallest" | "first";
export type Price = "flat" | "hourly";
const size = { bike: 1, compact: 2, van: 3 };
export const bays = [
  { id: "A", kind: "van" },
  { id: "B", kind: "compact" },
  { id: "C", kind: "bike" },
] as const;
type Ticket = { id: number; plate: string; bay: string; active: boolean };
type Parking = { tickets: Ticket[]; nextId: number };
export const emptyLot: Parking = { tickets: [], nextId: 1 };

export function enterLot(lot: Parking, plate: string, kind: VehicleKind, fit: Fit) {
  if (!plate.trim() || !vehicleKinds.includes(kind)) return { lot, result: "Invalid vehicle" };
  if (lot.tickets.some((ticket) => ticket.active && ticket.plate === plate)) return { lot, result: "Vehicle already parked" };
  const eligible = bays.filter((bay) => size[bay.kind] >= size[kind] &&
    !lot.tickets.some((ticket) => ticket.active && ticket.bay === bay.id));
  const bay = fit === "smallest" ? eligible.at(-1) : eligible[0];
  if (!bay) return { lot, result: "No compatible bay" };
  const ticket = { id: lot.nextId, plate, bay: bay.id, active: true };
  return {
    lot: { tickets: [...lot.tickets, ticket], nextId: lot.nextId + 1 },
    result: "Allocated " + bay.id,
  };
}

export function exitLot(lot: Parking, id: number, minutes: number, price: Price) {
  const ticket = lot.tickets.find((entry) => entry.id === id);
  if (!ticket) return { lot, result: "Unknown ticket" };
  if (!ticket.active) return { lot, result: "Ticket already closed" };
  if (!Number.isInteger(minutes) || minutes <= 0) return { lot, result: "Invalid duration" };
  const charge = price === "flat" ? 5 : 3 * Math.ceil(minutes / 60);
  return {
    lot: { ...lot, tickets: lot.tickets.map((entry) => entry.id === id ? { ...entry, active: false } : entry) },
    result: "Released " + ticket.bay + " · " + charge + " credits",
  };
}

export const parkingAction = [
  { id: "compact-1", label: "Compact car enters" },
  { id: "van", label: "Van arrives" },
  { id: "exit", label: "First ticket exits after 75 min" },
  { id: "compact-2", label: "Next compact car arrives" },
  { id: "duplicate-exit", label: "Old exit request arrives again" },
] as const;
export function parkingTrace(fit: Fit, price: Price) {
  const first = enterLot(emptyLot, "CAR-1", "compact", fit);
  const second = enterLot(first.lot, "VAN-1", "van", fit);
  const third = exitLot(second.lot, 1, 75, price);
  const fourth = enterLot(third.lot, "CAR-2", "compact", fit);
  return [first, second, third, fourth, exitLot(fourth.lot, 1, 75, price)];
}

export type PaymentMethod = "card" | "wallet" | "voucher";
export const paymentMethods = ["card", "wallet", "voucher"] as const;
export type Dispatch = "switch" | "registry";
export const paymentCode = {
  switch: "return switch (method) {\n  case \"card\" -> card.charge(units);\n  case \"wallet\" -> wallet.charge(units);\n  default -> \"Unsupported method\";\n};",
  registry: "Gateway gateway = gateways.get(method);\nreturn gateway == null ? \"Unsupported method\" : gateway.charge(units);",
};
export function paymentOutcome(dispatch: Dispatch, method: PaymentMethod, vouchers: boolean, approve: boolean) {
  if (method === "voucher" && (dispatch === "switch" || !vouchers)) {
    return { status: "Unsupported method", calls: 0 };
  }
  return { status: approve ? "Approved" : "Declined", calls: 1 };
}

type Traffic = { offered: number; instances: number; hitPercent: number; dbLimit: number; failure: "none" | "app" | "cache" | "database" };
export function routeTraffic(config: Traffic) {
  const nodes = Math.max(0, config.instances - Number(config.failure === "app"));
  const admitted = Math.min(config.offered, nodes * 100);
  const perNode = Array.from({ length: nodes }, (_, i) =>
    Math.floor(admitted / nodes) + Number(i < admitted % nodes));
  const cacheHits = config.failure === "cache" ? 0 : Math.floor(admitted * config.hitPercent / 100);
  const dbOffered = admitted - cacheHits;
  const dbDone = Math.min(dbOffered, config.failure === "database" ? 0 : config.dbLimit);
  return { perNode, cacheHits, dbOffered, dbDone, completed: cacheHits + dbDone,
    rejectedAtApp: config.offered - admitted, rejectedAtDb: dbOffered - dbDone };
}

type Cache = { time: number; stored: number; cache: { value: number; expires: number } | null };
export type CacheAction = "read" | "write" | "advance" | "burst";
export const coldCache: Cache = { time: 0, stored: 10, cache: null };
export function changeCache(state: Cache, action: CacheAction, ttl: number, invalidate: boolean, coalesce: boolean) {
  if (action === "advance") return { state: { ...state, time: state.time + ttl }, message: "Clock advanced by TTL", dbReads: 0 };
  if (action === "write") return {
    state: { ...state, stored: state.stored + 1, cache: invalidate ? null : state.cache },
    message: invalidate ? "Database updated and cached value invalidated" : "Database updated while cache kept",
    dbReads: 0,
  };
  if (state.cache && state.cache.expires > state.time) {
    return { state, message: "Cache hit · " + state.cache.value, dbReads: 0 };
  }
  const dbReads = action === "burst" && !coalesce ? 4 : 1;
  return {
    state: { ...state, cache: { value: state.stored, expires: state.time + ttl } },
    message: "Cache miss · " + state.stored,
    dbReads,
  };
}

type Bucket = { tokens: number; time: number };
export function takeToken(bucket: Bucket, time: number, burst: number, refill: number) {
  const tokens = Math.min(burst, bucket.tokens + (time - bucket.time) * refill);
  return { allowed: tokens >= 1, bucket: { tokens: tokens >= 1 ? tokens - 1 : tokens, time } };
}

export function retryAt(attempt: number, jitter: number) {
  // The caller supplies a deterministic 0–50 ms offset in this trace.
  return Math.min(800, 100 * 2 ** (attempt - 1)) + jitter;
}

export const deliveryScenarios = [
  ["normal", "Successful order"],
  ["timeout", "Reservation commits, response times out"],
  ["ack", "Worker commits, acknowledgement lost"],
  ["poison", "Worker rejects a poison message"],
  ["full", "Queue is full at admission"],
  ["recover", "Repair and replay a dead letter"],
] as const;
export type Delivery = (typeof deliveryScenarios)[number][0];

export function deliveryTrace(scenario: Delivery, dedupe: boolean) {
  const events = ["Order request received"];
  let effects = 0;
  let deliveries = 0;
  let deadLetters = 0;
  let reservations = 0;
  let rejected = 0;
  if (scenario === "full") {
    events.push("Outbox already at capacity. Reject before reserving stock.");
    rejected = 1;
  } else {
    reservations = 1;
    events.push("Inventory reserves stock using the order key");
    if (scenario === "timeout") {
      events.push(`Response times out. Retry after ${retryAt(1, 25)} ms. Inventory replays the same reservation.`);
    }
    events.push("Persist work and publish event ord-17");
    const loss = scenario === "ack";
    const poison = scenario === "poison" || scenario === "recover";
    const maxDeliveries = poison ? 3 : loss ? 2 : 1;
    const receipts = new Set<string>();
    for (let attempt = 1; attempt <= maxDeliveries; attempt++) {
      deliveries++;
      if (poison) {
        events.push("Worker cannot process delivery " + attempt);
        if (attempt < maxDeliveries) events.push(`Retry after ${retryAt(attempt, 25)} ms`);
        continue;
      }
      if (dedupe && receipts.has("ord-17")) {
        events.push("Receipt already exists. Acknowledge without repeating the effect.");
        continue;
      }
      effects++;
      receipts.add("ord-17");
      events.push("Worker commits effect " + effects);
      events.push(loss && attempt === 1 ? "Acknowledgement lost. Broker redelivers ord-17." : "Worker acknowledges ord-17");
    }
    if (poison) {
      deadLetters++;
      events.push("Retry limit reached. Move event to dead letter for investigation and controlled replay.");
      if (scenario === "recover") {
        deliveries++;
        effects++;
        deadLetters--;
        events.push("Operator repairs input handling and replays the same event identity.");
        events.push("Worker commits the result and acknowledges the repaired delivery.");
      }
    }
  }
  return { events, effects, deliveries, deadLetters, reservations, rejected };
}

const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
export function base62(value: bigint) {
  if (value < 0n) throw new RangeError("Use a nonnegative identifier");
  let remaining = value;
  let digits = "";
  do {
    digits = alphabet[Number(remaining % 62n)] + digits;
    remaining /= 62n;
  } while (remaining > 0n);
  return digits;
}

export function claimCode(strategy: "sequence" | "candidate", occupied: ReadonlySet<string>) {
  const sequence = strategy === "sequence" ? [62n, 63n, 64n] : [17n, 62n, 64n];
  const tried: string[] = [];
  for (const id of sequence) {
    const code = base62(id);
    tried.push(code);
    if (!occupied.has(code)) return { code, tried };
  }
  return { code: null, tried };
}

export function estimateLinks(creates: number, resolves: number, days: number, bytes: number, peakFactor: number) {
  return { createPeak: creates * peakFactor / 86400, resolvePeak: resolves * peakFactor / 86400,
    logicalBytes: creates * days * bytes };
}

export function resolveLink(exists: boolean, cacheHit: boolean, originHealthy: boolean, permanent: boolean) {
  if (cacheHit && exists) return { path: "Cache hit", status: permanent ? 308 : 307 };
  if (!originHealthy) return { path: "Origin unavailable", status: 503 };
  return exists ? { path: "Read origin and fill cache", status: permanent ? 308 : 307 } : { path: "Unknown code", status: 404 };
}
