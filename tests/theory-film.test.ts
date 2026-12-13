import assert from "node:assert/strict";
import test from "node:test";
import {
  indexRef,
  jvmRef,
  networkRef,
  ticketRef,
  validPosition,
} from "../src/api/theory/contract";
import { chapters, chapterFor } from "../src/theory/film/indexStory";
import { episodeFilms } from "../src/theory/film/episodeFilms";
import { filmFrame, filmTimeline } from "../src/theory/film/playback";

test("film chapters map reversibly to existing v5 bookmarks", () => {
  for (const [i, cue] of chapters.entries()) {
    assert.ok(validPosition(indexRef, cue.position));
    assert.equal(chapterFor(cue.position), i);
    assert.ok(
      cue.en.length && cue.hinglish.length && cue.en !== String(cue.hinglish),
    );
  }
  assert.equal(chapterFor(null), 0);
  assert.equal(chapterFor({ scene: "table", scenario: "min", frame: "T2" }), 1);
  assert.equal(
    chapterFor({ scene: "index", scenario: "range", frame: "first" }),
    4,
  );
});

test("the shared film timeline maps exact chapter boundaries and keeps the final frame", () => {
  const timeline = filmTimeline(chapters);
  assert.deepEqual(timeline, [0, 8, 18, 28, 36, 48, 58]);
  assert.deepEqual(filmFrame(timeline, 0), {
    chapter: 0,
    offset: 0,
    progress: 0,
  });
  assert.deepEqual(filmFrame(timeline, 13), {
    chapter: 1,
    offset: 5,
    progress: 0.5,
  });
  assert.deepEqual(filmFrame(timeline, 18), {
    chapter: 2,
    offset: 0,
    progress: 0,
  });
  assert.deepEqual(filmFrame(timeline, 58), {
    chapter: 5,
    offset: 10,
    progress: 1,
  });
});

test("hybrid episode chapters address the original simulations and bookmark editions", () => {
  for (const ref of [ticketRef, networkRef, jvmRef] as const) {
    const { chapters, summary } = episodeFilms[ref];
    assert.ok(chapters.length >= 5);
    assert.equal(summary.length, 3);
    assert.equal(
      new Set(chapters.map(({ position }) => JSON.stringify(position))).size,
      chapters.length,
    );
    for (const chapter of chapters) {
      assert.ok(validPosition(ref, chapter.position));
      assert.ok(chapter.seconds > 0 && chapter.en && chapter.hinglish);
      assert.ok(chapter.diagram.labels.length <= 4);
      assert.ok(
        chapter.diagram.links?.every((link) =>
          link.every((index) => index < chapter.diagram.labels.length),
        ),
      );
    }
  }
  assert.equal(
    episodeFilms[ticketRef].chapters.at(-1)?.position.scene,
    "repair",
  );
  assert.equal(
    episodeFilms[networkRef].chapters.at(-1)?.position.frame,
    "render",
  );
  assert.equal(episodeFilms[jvmRef].chapters.at(-1)?.position.frame, "evict");
});
