import { coreLessonCatalog } from "../../api/learning/coreCatalog";
import type { IllustratedChapter } from "./episodeFilms";

const referenceSource = `import java.util.*;
class ReferenceDemo {
    static void adjust(List<String> copy) {
        copy.add("packed");
        copy = new ArrayList<>(List.of("replacement"));
    }
    public static void main(String[] args) {
        var order = new ArrayList<>(List.of("placed"));
        adjust(order);
        System.out.println(order);
    }
}`;

const recordSource = `import java.util.*;
class RecordDemo {
    record LiveOrder(List<String> stages) {}
    record Snapshot(List<String> stages) {
        Snapshot { stages = List.copyOf(stages); }
    }
    public static void main(String[] args) {
        var stages = new ArrayList<>(List.of("placed"));
        var live = new LiveOrder(stages);
        var snapshot = new Snapshot(stages);
        stages.add("packed");
        System.out.println(live.stages());
        System.out.println(snapshot.stages());
    }
}`;

type MicroLesson = {
  title: string;
  opening: string;
  chapters: readonly IllustratedChapter[];
  summary: readonly (readonly [question: string, answer: string])[];
  prompt: string;
  source: string;
  className: string;
  output: string;
  sources: readonly (readonly [label: string, url: string])[];
};

export const javaMicroLessons: Partial<Record<string, MicroLesson>> = {
  [coreLessonCatalog.values.ref]: {
    title: "One order, two names",
    opening:
      "Can a Java method replace your list by assigning a new list to its parameter?",
    className: "ReferenceDemo",
    source: referenceSource,
    output: "[placed, packed]",
    chapters: [
      {
        name: "Call the method",
        title: "Copy the reference value",
        seconds: 10,
        en: "An order starts with one stage. The call copies the reference value into the parameter copy. Both names now refer to one list.",
        hinglish:
          "Order ki list mein abhi ek stage hai. Call reference value ko parameter copy mein daalta hai. Dono naam ek hi list ko point karte hain.",
        code: "adjust(order);",
        diagram: {
          labels: ["Caller\norder", "Method\ncopy", "List A\n[placed]"],
          links: [
            [0, 2],
            [1, 2],
          ],
          active: 2,
          result: "Two variables, one list",
        },
      },
      {
        name: "Mutate the list",
        title: "Change the shared object",
        seconds: 10,
        en: "The method adds packed to list A. The caller sees that change because order still refers to list A.",
        hinglish:
          "Method list A mein packed add karta hai. Caller ko change dikhega, kyunki order ab bhi usi list ko point karta hai.",
        code: 'copy.add("packed");',
        diagram: {
          labels: ["Caller\norder", "Method\ncopy", "List A\n[placed, packed]"],
          links: [
            [0, 2],
            [1, 2],
          ],
          active: 2,
          result: "Both names see the mutation",
        },
      },
      {
        name: "Assign a new list",
        title: "Only the parameter changes",
        seconds: 10,
        en: "Assignment redirects copy to list B. It leaves order pointing at list A. To replace the caller's list, return the new reference and assign the return value.",
        hinglish:
          "Assignment se copy ab list B ko point karta hai. Order list A par hi hai. Caller ko list badalni ho toh naya reference return karke assign karo.",
        code: 'copy = new ArrayList<>(List.of("replacement"));',
        diagram: {
          labels: [
            "Caller\norder",
            "Method\ncopy",
            "List A\n[placed, packed]",
            "List B\n[replacement]",
          ],
          links: [
            [0, 2],
            [1, 3],
          ],
          active: 3,
          result: "Reassignment changes one variable",
        },
      },
    ],
    summary: [
      [
        "What does the method receive?",
        "A copy of each argument value. A reference value identifies the same object after copying.",
      ],
      [
        "What can the caller observe?",
        "A mutation to a shared object. Assignment to the parameter changes the parameter alone.",
      ],
      [
        "How can an API return a replacement?",
        "Return the replacement reference and have the caller explicitly assign the returned value.",
      ],
    ],
    prompt:
      "Predict the caller’s list after adjust returns. Does it contain packed or replacement?",
    sources: [
      [
        "JLS 21 §15.12.4.5 · Method invocation",
        "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.12.4.5",
      ],
    ],
  },
  [coreLessonCatalog.records.ref]: {
    title: "Freeze an order snapshot",
    opening:
      "An order update appears in an old receipt. How did a final record component let it through?",
    className: "RecordDemo",
    source: recordSource,
    output: "[placed, packed]\n[placed]",
    chapters: [
      {
        name: "Share the list",
        title: "A record can keep the caller’s list",
        seconds: 10,
        en: "LiveOrder stores a reference to the mutable stages list. The component is final, but other code still has a reference to that list.",
        hinglish:
          "LiveOrder mutable stages list ka reference rakhta hai. Component final hai, lekin doosre code ke paas bhi list ka reference hai.",
        code: "record LiveOrder(List<String> stages) {}",
        diagram: {
          labels: ["Caller\nstages", "LiveOrder\nstages()", "List A\n[placed]"],
          links: [
            [0, 2],
            [1, 2],
          ],
          active: 2,
          result: "Both references lead to the same list",
        },
      },
      {
        name: "Copy at construction",
        title: "Capture the list structure",
        seconds: 10,
        en: "List.copyOf creates an unmodifiable snapshot of the mutable input list. Here the elements are strings, which are immutable.",
        hinglish:
          "List.copyOf mutable input ki unmodifiable snapshot banata hai. Is example mein elements strings hain, aur strings immutable hoti hain.",
        code: "Snapshot { stages = List.copyOf(stages); }",
        diagram: {
          labels: [
            "Caller\nstages",
            "Snapshot\nstages()",
            "List A\n[placed]",
            "Snapshot list\n[placed]",
          ],
          links: [
            [0, 2],
            [1, 3],
          ],
          active: 3,
          result: "The snapshot owns its list structure",
        },
      },
      {
        name: "Update the order",
        title: "The saved receipt stays the same",
        seconds: 10,
        en: "The caller adds packed. The live record sees it, while the snapshot list stays at placed. Mutable elements would still need their own copying policy.",
        hinglish:
          "Caller packed add karta hai. Live record mein woh dikhta hai, snapshot mein sirf placed hai. Mutable elements ke liye alag copying policy chahiye.",
        code: 'stages.add("packed");',
        diagram: {
          labels: [
            "LiveOrder\nstages()",
            "Snapshot\nstages()",
            "List A\n[placed, packed]",
            "Snapshot list\n[placed]",
          ],
          links: [
            [0, 2],
            [1, 3],
          ],
          active: 3,
          result: "A shallow snapshot works for these strings",
        },
      },
    ],
    summary: [
      [
        "What does a final component protect?",
        "The stored reference cannot be reassigned. The object reached by that reference can still change.",
      ],
      [
        "What does List.copyOf capture?",
        "The list structure and its current element references. The result rejects structural mutations and null elements.",
      ],
      [
        "When is a deeper copy needed?",
        "When callers must be isolated from mutations to element objects. Prefer immutable elements or explicitly copy them.",
      ],
    ],
    prompt:
      "After packed is added, predict the list printed by LiveOrder and then by Snapshot.",
    sources: [
      [
        "Java 21 Record · Shallow immutability",
        "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Record.html",
      ],
      [
        "Java 21 List.copyOf",
        "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#copyOf(java.util.Collection)",
      ],
    ],
  },
};
