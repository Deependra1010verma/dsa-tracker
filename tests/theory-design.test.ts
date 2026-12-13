import assert from "node:assert/strict";
import { test } from "node:test";
import { designConcepts } from "../src/theory/design/content";
import {
  base62, changeCache, claimCode, coldCache, deliveryTrace, emptyLot, enterLot, estimateLinks,
  exitLot, resolveLink, retryAt, routeTraffic, takeToken, type Delivery,
} from "../src/theory/design/models";

test("every design objective has an original visual and all six lab names are distinct", () => {
  assert.equal(designConcepts.length, 45);
  assert.equal(new Set(designConcepts.map((item) => item.diagram.result)).size, 45);
  assert.deepEqual(designConcepts.flatMap((item) => item.lab ?? []),
    ["payments", "parking", "traffic", "cache", "delivery", "shortener"]);
});

test("a stale or invalid parking exit leaves the current occupant unchanged", () => {
  const first = enterLot(emptyLot, "A1", "van", "first").lot;
  assert.equal(exitLot(first, 1, 0, "flat").lot, first);
  assert.equal(exitLot(first, 2, 1, "flat").lot, first);
  assert.equal(enterLot(first, "A1", "van", "first").lot, first);
  assert.equal(enterLot(first, "A2", "van", "first").result, "No compatible bay");
  const released = exitLot(first, 1, 1, "flat").lot;
  const second = enterLot(released, "A2", "van", "first").lot;
  assert.equal(exitLot(second, 1, 1, "flat").lot, second);
  assert.equal(second.tickets.find((ticket) => ticket.id === 2)?.active, true);
});

test("request routing matches an independent one-request-at-a-time oracle", () => {
  let checked = 0;
  for (const offered of [0,1,99,100,101,255,601,800]) for (const instances of [1,2,6])
    for (const hitPercent of [0,5,40,50,95,100]) for (const dbLimit of [0,1,70,200,600])
      for (const failure of ["none","app","cache","database"] as const) {
        const healthy = instances - Number(failure === "app");
        const perNode = Array.from({length:healthy}, () => 0);
        let appDrops = 0;
        let dbDrops = 0;
        let cacheHits = 0;
        let cachePoints = 0;
        let dbDone = 0;
        let dbOffered = 0;
        for (let i = 0; i < offered; i++) {
          const index = i % healthy;
          if (!healthy || perNode[index] === 100) { appDrops++; continue; }
          perNode[index]++;
          cachePoints += failure === "cache" ? 0 : hitPercent;
          if (cachePoints >= 100) { cacheHits++; cachePoints -= 100; continue; }
          dbOffered++;
          if (failure === "database" || dbDone === dbLimit) dbDrops++;
          else dbDone++;
        }
        const result = routeTraffic({offered, instances, hitPercent, dbLimit, failure});
        assert.deepEqual(result,{ perNode, cacheHits, dbOffered, dbDone,
          completed: cacheHits + dbDone, rejectedAtApp: appDrops, rejectedAtDb: dbDrops });
        assert.equal(result.completed + result.rejectedAtApp + result.rejectedAtDb, offered);
        checked++;
      }
  assert.equal(checked, 2880);
});

test("cache handles stale reads, invalidation, expiry boundaries and coalescing", () => {
  for (const ttl of [1,5,10]) {
    const fill = changeCache(coldCache,"read",ttl,false,false);
    assert.deepEqual(fill, { state:{time:0,stored:10,cache:{value:10,expires:ttl}}, message:"Cache miss · 10", dbReads:1 });
    for (const invalidate of [false,true]) for (const coalesce of [false,true]) {
      const written = changeCache(fill.state,"write",ttl,invalidate,coalesce).state;
      assert.equal(written.stored,11);
      const read = changeCache(written,"read",ttl,invalidate,coalesce);
      assert.equal(read.message,invalidate ? "Cache miss · 11" : "Cache hit · 10");
      const hot = changeCache({ ...read.state, time:ttl - 1 },"burst",ttl,invalidate,coalesce);
      assert.equal(hot.dbReads,0);
      const elapsed = changeCache(read.state,"advance",ttl,invalidate,coalesce).state;
      const burst = changeCache(elapsed,"burst",ttl,invalidate,coalesce);
      assert.equal(burst.dbReads,coalesce ? 1 : 4);
      assert.deepEqual(burst.state.cache,{value:11,expires:ttl*2});
    }
  }
});

test("delivery counts, retry delays and rate limits follow fixed failure timelines", () => {
  const expected: Record<Delivery, readonly number[]> = {
    normal:[1,1,0,1,0], timeout:[1,1,0,1,0], ack:[2,1,0,1,0],
    poison:[3,0,1,1,0], full:[0,0,0,0,1], recover:[4,1,0,1,0],
  };
  for (const [scenario, counts] of Object.entries(expected)) {
    for (const dedupe of [true,false]) {
      const {deliveries,effects,deadLetters,reservations,rejected,events} = deliveryTrace(scenario as Delivery,dedupe);
      assert.deepEqual([deliveries,effects,deadLetters,reservations,rejected],
        scenario === "ack" && !dedupe ? [2,2,0,1,0] : counts);
      if (scenario === "full") assert.ok(events.every((line) => !line.includes("reserves")));
      if (scenario === "recover") assert.ok(events.findIndex((s) => s.includes("dead letter")) < events.findIndex((s) => s.includes("repairs")));
    }
  }
  assert.deepEqual([1,2,3,4,5].map((i) => retryAt(i,25)),[125,225,425,825,825]);
  for (const burst of [1,2,3]) {
    let bucket = {tokens:burst,time:0};
    for (let i = 0; i < 4; i++) {
      const taken = takeToken(bucket,0,burst,1);
      assert.equal(taken.allowed,i < burst);
      bucket = taken.bucket;
    }
    assert.equal(takeToken(bucket,0.99,burst,1).allowed,false);
    assert.equal(takeToken(bucket,1,burst,1).allowed,true);
    assert.equal(takeToken(bucket,50,burst,1).bucket.tokens,burst-1);
  }
});

test("short-code arithmetic round-trips and collisions, redirects and origin failures stay distinct", () => {
  const expected = new Set<string>();
  const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  for (let n=0; n<4096; n++) {
    const code = base62(BigInt(n));
    assert.equal([...code].reduce((v, digit) => v * 62 + alphabet.indexOf(digit), 0),n);
    expected.add(code);
  }
  assert.equal(expected.size,4096);
  assert.throws(() => base62(-1n),RangeError);
  assert.deepEqual(claimCode("sequence",new Set(["10"])),{code:"11",tried:["10","11"]});
  assert.deepEqual(claimCode("candidate",new Set(["H","10"])),{code:"12",tried:["H","10","12"]});
  assert.equal(claimCode("candidate",new Set(["H","10","12"])).code,null);
  assert.deepEqual(estimateLinks(86400,172800,30,500,4),{createPeak:4,resolvePeak:8,logicalBytes:1296000000});
  assert.deepEqual(estimateLinks(0,0,7,500,4),{createPeak:0,resolvePeak:0,logicalBytes:0});
  assert.equal(resolveLink(true,true,false,false).status,307);
  assert.equal(resolveLink(true,false,true,true).status,308);
  assert.equal(resolveLink(true,false,false,false).status,503);
  assert.equal(resolveLink(false,false,true,false).status,404);
});
