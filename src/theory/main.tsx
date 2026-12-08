import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Studio } from "./LastTicket";

const Evaluation = lazy(() => import("./evaluation/Evaluation"));
const IndexEpisode = lazy(() => import("./indexes/IndexEpisode"));
const Heap = lazy(() => import("./jvm/HeapEpisode"));
const Journey = lazy(() => import("./network/Journey"));
const query = new URLSearchParams(location.search);
const evaluating = query.has("evaluation");
createRoot(document.getElementById("root")!).render(
  evaluating ? (
    <Suspense
      fallback={
        <main>
          <p role="status">Opening the evaluation…</p>
        </main>
      }
    >
      <Evaluation Studio={Studio} />
    </Suspense>
  ) : query.get("episode") === "indexes" ? (
    <Suspense fallback={<p>Opening the index episode…</p>}>
      <IndexEpisode />
    </Suspense>
  ) : query.get("episode") === "jvm" ? (
    <Suspense fallback={<p>Opening the JVM episode…</p>}>
      <Heap />
    </Suspense>
  ) : query.get("episode") === "journey" ? (
    <Suspense
      fallback={
        <main>
          <p role="status">Opening the networking episode…</p>
        </main>
      }
    >
      <Journey />
    </Suspense>
  ) : (
    <Studio />
  ),
);
