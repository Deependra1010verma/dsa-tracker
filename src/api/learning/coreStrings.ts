import { coreLessonCatalog } from "./coreCatalog.js";
import { runExample, type StandardLesson } from "./standardLesson.js";

function comparison(name: string, expression: string, output: string) {
  return runExample(name, `class ${name} {
    public static void main(String[] args) {
        String expected = "paid";
        String incoming = ${expression};
        System.out.println((expected == incoming) + "/" + expected.equals(incoming));
    }
}`, output);
}

const fixtures = {
  constant: comparison("ConstantText", '"pa" + "id"', "true/true"),
  created: comparison("ConstructedText", 'new String("paid")', "false/true"),
  canonical: comparison("CanonicalText", 'new String("PAID").intern()', "false/false"),
  unicode: runExample("CodePointBoundary", `class CodePointBoundary {
    public static void main(String[] args) {
        String text = "A" + Character.toString(0x1F680) + "B";
        System.out.println(text.length() + "/" + text.codePointCount(0, text.length()));
        System.out.println(Character.isHighSurrogate(text.charAt(1)));
        int end = text.offsetByCodePoints(0, 2);
        System.out.println(Integer.toHexString(text.codePointBefore(end)));
    }
}`, "4/3\ntrue\n1f680"),
  parsing: runExample("ParseWireLabels", `import java.util.Locale;
class ParseWireLabels {
    public static void main(String[] args) {
        String row = "  EU|PAID|  ".strip();
        String[] fields = row.split("[|]", -1);
        System.out.println(fields.length);
        System.out.println(fields[0].toLowerCase(Locale.ROOT));
        System.out.println(fields[1].substring(0, 2) + "/" + fields[2].isBlank());
    }
}`, "3\neu\nPA/true"),
  building: runExample("BuilderSnapshot", `class BuilderSnapshot {
    public static void main(String[] args) {
        String earlier = "day";
        StringBuilder builder = new StringBuilder(earlier);
        builder.append(':').append(7);
        String saved = builder.toString();
        builder.append(",8");
        StringBuffer buffer = new StringBuffer(saved);
        buffer.append('!');
        System.out.println(earlier + "/" + saved + "/" + builder + "/" + buffer);
    }
}`, "day/day:7/day:7,8/day:7!"),
};

export const coreStrings = {
  ref: coreLessonCatalog.strings.ref,
  heading: "Ask what the text operation measures.",
  description: "Compare string values, parse a wire label and find the safe boundary around a supplementary code point.",
  prerequisiteRefs: [coreLessonCatalog.values.ref],
  content: {
    id: "java-strings", version: 1, title: coreLessonCatalog.strings.title, javaRelease: 21, license: "MIT",
    prerequisites: "Know the difference between a reference value and an object. Examples use Integer.toHexString to display code points.",
    objectives: ["Explain immutability, equality, constant expressions and interning.", "Use searching, slicing, splitting and explicit case rules.", "Distinguish UTF-16 code units, code points, grapheme clusters and internal representation."],
    sources: [
      ["JLS 21 `3.10.5 · String literals", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-3.html#jls-3.10.5"],
      ["JLS 21 `15.18.1 · String concatenation", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.18.1"],
      ["Java 21 String API", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html"],
      ["Java 21 StringBuilder API", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/StringBuilder.html"],
      ["Java 21 StringBuffer API", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/StringBuffer.html"],
      ["OpenJDK JEP 254 · Compact Strings", "https://openjdk.org/jeps/254"],
    ],
    stages: [
      {
        title: "Compare text using the right relation",
        intro: "String objects are immutable. Operations like strip and replace return a result and leave the original value as it was. For String references, == tests whether both refer to the same object. equals compares the sequence of UTF-16 code units.",
        example: "String literals and values of string constant expressions are interned. new String creates a new object. intern() returns the canonical representative for the same contents. Interning does not trim, normalize or fold case.",
        tradeoff: "For request tokens, compare by content and handle null at the boundary. Use Objects.equals when both operands may be null and that equality rule makes sense. Never make a content comparison rely on whether a runtime string was interned.",
        experiment: {
          title: "String equality trace", prompt: "The left result uses ==. The right result uses equals. Predict both.", assumptions: "The expected status is the literal paid. The examples use exact, case-sensitive equality.",
          cases: [
            { label: "Constant concatenation", fixture: "constant", choices: ["true/true", "false/true", "false/false"], answer: "true/true", steps: [["Expression", "Two literals form a constant expression"], ["Reference", "The values use the interned paid instance"]] },
            { label: "Explicit new string", fixture: "created", choices: ["true/true", "false/true", "false/false"], answer: "false/true", steps: [["Reference", "The constructor creates a different object"], ["Content", "Both strings contain paid"]] },
            { label: "Intern uppercase text", fixture: "canonical", choices: ["true/true", "false/true", "false/false"], answer: "false/false", steps: [["Intern", "The canonical string contains PAID"], ["Compare", "Uppercase is different from paid"]] },
          ],
        },
      },
      {
        title: "Build text without guessing allocations",
        intro: "Use + for clear fixed concatenations. Its left-to-right evaluation determines when addition becomes string concatenation. StringBuilder holds mutable text for incremental construction. StringBuffer also supports mutation and synchronizes operations on the buffer.",
        example: "Build a receipt line with a local builder and return toString(). Later builder edits do not change the saved String. A compound check then append on a shared StringBuffer still needs a synchronization policy for the sequence.",
        tradeoff: "Java specifies concatenation results, while the compiler chooses its lowering. OpenJDK compact strings can use a byte array with an encoding marker. The public indexing model stays UTF-16. Neither the syntax nor the API implies a universal speed or allocation result.",
      },
      {
        title: "Parse a protocol with explicit rules",
        intro: "indexOf finds a match or returns -1. substring uses an inclusive start and exclusive end. replace(CharSequence, CharSequence) matches literal text, whereas split and replaceAll take regular expressions. A negative split limit retains trailing empty fields.",
        example: "Strip whitespace before splitting a pipe-delimited status. Use a literal-safe pattern such as [|] and a negative limit when an empty last field matters. Use Locale.ROOT for locale-independent case changes on protocol codes.",
        tradeoff: "Choose rules from the domain. Display text may need the user's locale and normalization, and isBlank tells you whether a string is empty or contains only whitespace recognized by Character.isWhitespace. Use an explicit charset when bytes enter or leave your API.",
      },
      {
        title: "Find a Unicode boundary",
        intro: "length counts UTF-16 code units. charAt returns one code unit. A supplementary code point uses a surrogate pair, so cutting at an arbitrary code-unit index can split it. codePoints, codePointCount and offsetByCodePoints serve code-point operations.",
        example: "A, a rocket, and B occupy four UTF-16 code units and three code points. To keep the first two code points, find the end using offsetByCodePoints before passing it to substring.",
        tradeoff: "A user-perceived character may contain several code points, such as a letter with a combining mark. For display truncation, choose a grapheme-aware approach with stated assumptions. Code-unit length, code-point count and encoded byte size answer different questions.",
        diagram: [["Code units", "A · high surrogate · low surrogate · B"], ["Code points", "A · U+1F680 · B"], ["Safe cut", "First two code points end at code-unit offset 3"]],
      },
    ],
    summary: ["Compare status text by content.", "Distinguish regex, whitespace and locale rules at boundaries.", "Use a local builder for incremental work and verify results independently of allocation assumptions.", "Choose code units, code points or graphemes according to the requirement."],
  },
  fixtures,
  exercises: [
    { id: "equality-variant", variants: [
      {
        title: "Seeded prediction · Constant expression",
        mode: "output",
        fixture: "constant",
        prompt: "Print the booleans for constant concatenation separated by a slash.",
        explanation: "The constant expression is interned with the literal.",
        recallPrompt: "What does Java guarantee about equal string constant expressions?",
        recallAnswer: "They refer to the same interned String.",
      },
      {
        title: "Seeded prediction · Explicit construction",
        mode: "output",
        fixture: "created",
        prompt: "Print the booleans for a newly constructed lowercase string.",
        explanation: "The new object is distinct and its value matches.",
        recallPrompt: "Can two distinct String objects be equal?",
        recallAnswer: "Yes. equals compares their contents.",
      },
      {
        title: "Seeded prediction · Interning and case",
        mode: "output",
        fixture: "canonical",
        prompt: "Print the booleans for the canonical uppercase value.",
        explanation: "intern canonicalizes identical contents only.",
        recallPrompt: "Does intern fold case?",
        recallAnswer: "No. Different text remains different.",
      },
    ] },
    { id: "unicode-cut", variants: [{
      title: "Debug · A label is cut inside a surrogate pair",
      mode: "output",
      fixture: "unicode",
      prompt: "Predict code-unit and code-point counts, the surrogate test, and the final hexadecimal line.",
      explanation: "The rocket occupies a pair and codePointBefore reconstructs the full value.",
      recallPrompt: "How do you find the UTF-16 slice boundary after two code points?",
      recallAnswer: "Use offsetByCodePoints on the string to calculate the index.",
    }] },
    { id: "wire-label", variants: [{
      title: "Debug · Preserve a trailing empty field",
      mode: "output",
      fixture: "parsing",
      prompt: "Predict the field count, normalized region and final prefix/blank line.",
      explanation: "The negative limit retains the trailing field and [|] matches a literal pipe.",
      recallPrompt: "Why pass -1 when splitting a protocol record?",
      recallAnswer: "It preserves trailing empty fields rather than dropping them.",
    }] },
    { id: "buffer-snapshot", variants: [{
      title: "Predict · Append after taking a snapshot",
      mode: "output",
      fixture: "building",
      prompt: "Write the line that compares the source, saved snapshot and both mutable builders.",
      explanation: "The saved String does not change when either mutable buffer is edited.",
      recallPrompt: "What happens to a String already returned by toString after another append?",
      recallAnswer: "The returned immutable String keeps its contents.",
    }] },
    { id: "display-cut", variants: [{
      title: "Design · Trim a user-visible label",
      mode: "choice",
      prompt: "The user expects a letter with a combining accent to remain intact when display text is truncated. Which units should you choose?",
      options: ["Grapheme clusters appropriate for the text", "Always individual char values", "A fixed number of encoded bytes"],
      expected: "Grapheme clusters appropriate for the text",
      explanation: "A visual unit can span several code points and code units.",
      recallPrompt: "Does codePointCount count user-perceived characters?",
      recallAnswer: "No. Grapheme clusters can contain multiple code points.",
    }] },
    { id: "text-interview", variants: [{
      title: "Interview · Validate and display a customer label",
      mode: "response",
      prompt: "Design a text boundary that validates a stable lookup key and truncates the display label.",
      followUps: ["How do you compare keys?", "Which locale and normalization rules belong at the boundary?", "How do you test a supplementary character and a combining sequence?"],
      recallPrompt: "Why should storage and display limits be separate?",
      recallAnswer: "Storage may constrain bytes, while display often constrains user-visible text units.",
    }] },
    { id: "text-rubric", variants: [{
      title: "Self-assess · State the text contract",
      mode: "rubric",
      prompt: "Rate how clearly you separated identity, indexing and display.",
      options: ["Explained all boundaries and a test", "Explained basic comparisons", "Need another attempt"],
      followUps: ["Named the exact equality rule.", "Chose a text unit for limits.", "Separated API behavior from a JDK implementation detail."],
      recallPrompt: "What can you claim about String storage from length()?",
      recallAnswer: "Only the number of UTF-16 code units represented by the string.",
    }] },
  ],
} satisfies StandardLesson;
