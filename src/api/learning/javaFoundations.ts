/** Stable lesson and coding identifiers shared by the syllabus, editor and Practice Hub. */
export const foundationSteps = {
  "java:types": [["program", "Run your first Java program"], ["values", "Read input and calculate a result"]],
  "java:scope": [["branches", "Choose a branch"], ["loops", "Repeat work with loops"], ["patterns", "Build a pattern with nested loops"]],
  "java:method-calls": [["methods", "Pass arguments and return a value"], ["recursion", "Trace a recursive call"]],
  "java:reference-copy": [["arrays", "Traverse arrays and matrices"], ["aliases", "Copy a reference and predict mutations"]],
  "java:strings": [["strings", "Compare and transform text"]],
  "java:string-building": [["builders", "Build text one character at a time"], ["objects", "Create two independent objects"], ["constructors", "Create a valid object"], ["encapsulation", "Protect an object’s state"]],
  "java:null": [["nulls", "Handle a missing numeric value"]],
  "oop:classes": [["objects", "Create two independent objects"]],
  "oop:constructors": [["constructors", "Create a valid object"]],
  "oop:encapsulation": [["encapsulation", "Protect an object's state"]],
} as const;

export type FoundationTopic = keyof typeof foundationSteps;
export type FoundationStep = (typeof foundationSteps)[FoundationTopic][number][0];

export const foundationPilots = [
  ["foundation-start", "java:types", "java-foundations@1/first-program", "Print the first greeting"],
  ["foundation-minutes", "java:types", "java-foundations@1/convert-time", "Convert minutes to hours"],
  ["foundation-marks", "java:scope", "java-foundations@1/classify-marks", "Classify a mark at the boundaries"],
  ["foundation-digits", "java:scope", "java-foundations@1/reverse-digits", "Reverse decimal digits"],
  ["foundation-prime", "java:scope", "java-foundations@1/check-prime", "Check divisibility and primality"],
  ["foundation-pattern", "java:scope", "java-foundations@1/print-pattern", "Print a right triangle"],
  ["foundation-gcd", "java:method-calls", "java-foundations@1/numeric-utility", "Build a GCD and LCM utility"],
  ["foundation-factorial", "java:method-calls", "java-foundations@1/recursive-factorial", "Write a recursive factorial"],
  ["foundation-fibonacci", "java:method-calls", "java-foundations@1/fibonacci", "Generate a Fibonacci value"],
  ["foundation-stock", "java:reference-copy", "java-foundations@1/stock-summary", "Summarize an inventory array"],
  ["foundation-rotate", "java:reference-copy", "java-foundations@1/rotate-stock", "Rotate stock positions"],
  ["foundation-find", "java:reference-copy", "java-foundations@1/find-stock", "Find a value in sorted stock"],
  ["foundation-matrix", "java:reference-copy", "java-foundations@1/matrix-total", "Total each warehouse row"],
  ["foundation-text", "java:strings", "java-foundations@1/text-analysis", "Count and compare text"],
  ["foundation-reverse", "java:string-building", "java-foundations@1/reverse-text", "Reverse a label"],
  ["foundation-account", "oop:encapsulation", "java-foundations@1/account", "Keep a small account valid"],
] as const;

export const foundationPractice: Partial<Record<FoundationStep, readonly (typeof foundationPilots)[number][0][]>> = {
  program:["foundation-start"],
  values:["foundation-minutes"],
  branches:["foundation-marks"],
  loops:["foundation-digits","foundation-prime"],
  patterns:["foundation-pattern"],
  methods:["foundation-gcd"],
  recursion:["foundation-factorial","foundation-fibonacci"],
  arrays:["foundation-stock","foundation-rotate","foundation-find","foundation-matrix"],
  strings:["foundation-text"],
  builders:["foundation-reverse"],
  encapsulation:["foundation-account"],
};

export const foundationCheckpoints: Readonly<Partial<Record<string, {change:string; test:string}>>> = {
  "foundation-marks":{
    change:"A new rule gives exactly 39 a manual review. Keep all other labels the same.",
    test:"Before editing, write the expected label for −1, 38, 39, 40, 75 and 101. Run those cases after the change.",
  },
  "foundation-gcd":{
    change:"Add a line that says whether positive inputs are coprime.",
    test:"Check 8 and 15, 12 and 18, and the zero-input convention. State explicitly how zero should be labeled.",
  },
  "foundation-stock":{
    change:"A negative number now represents an unavailable bin. Exclude unavailable bins and handle a warehouse with no available stock.",
    test:"Choose the empty result format. Use all-negative data and a duplicate maximum to catch incorrect initialization.",
  },
  "foundation-text":{
    change:"Treat A and a as the same character for both palindrome and letter count.",
    test:"Record the result for Aa, an empty label and a mixed-case non-palindrome. This remains an ASCII exercise.",
  },
  "foundation-account":{
    change:"Allow withdrawals to reach an agreed overdraft limit of five cents. Deposits still require positive amounts.",
    test:"Check a withdrawal ending at −5, another ending at −6, and the balance after a rejected withdrawal.",
  },
};
