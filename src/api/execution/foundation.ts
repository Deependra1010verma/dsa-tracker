import type { Spec } from "./java.js";
import type { foundationPilots } from "../learning/javaFoundations.js";

type Id = (typeof foundationPilots)[number][0];
type Case = [input: string, output: string];

function program(brief: string, format: string, starter: string, solution: string,
  sample: Case, checks: Case[], ...hints: string[]): Spec {
  return {
    brief, format, sample, checks, hints: [hints[0], "Compare the sample with the smallest valid input and every boundary in the brief."],
    starter: {files: {"Main.java": starter}, input: sample[0]},
    reference: {"Main.java": solution},
    driver: "class Judge { public static void main(String[] args) { Main.main(args); } }",
  };
}

const scanner = "import java.util.Scanner;\n\n";
function main(body: string, reads = true, helpers = "") {
  return (reads ? scanner : "") + `public class Main {
  public static void main(String[] args) {
${reads ? "    Scanner input = new Scanner(System.in);\n" : ""}${body}
  }${helpers ? "\n\n" + helpers : ""}
}
`;
}
const todo = "    // Write your code here.";
const read = (name: string) => `    int ${name} = input.nextInt();\n`;
const array = `${read("n")}    int[] values = new int[n];
    for (int i = 0; i < values.length; i++) {
      values[i] = input.nextInt();
    }\n`;

export const foundationSpecs = {
  "foundation-start": program(
    "Replace the sample greeting with exactly Hello, Java! on one line. Then run and submit your program.",
    "No input.",
    main('    System.out.println("Hello, world!");', false),
    main('    System.out.println("Hello, Java!");', false),
    ["", "Hello, Java!"], [["", "Hello, Java!"], ["ignored input", "Hello, Java!"]],
    "Change the characters between the quotation marks. Keep the final semicolon.",
  ),
  "foundation-minutes": program(
    "Print full hours and leftover minutes separated by a space.",
    "One integer from 0 through 1,000,000.",
    main(read("minutes") + todo),
    main(read("minutes") + '    System.out.println(minutes / 60 + " " + minutes % 60);'),
    ["125", "2 5"], [["0", "0 0"], ["59", "0 59"], ["60", "1 0"], ["1000000", "16666 40"]],
    "Integer division gives full groups. The remainder gives the minutes outside those groups.",
  ),
  "foundation-marks": program(
    "Print INVALID outside 0–100, DISTINCTION from 75, PASS from 40, and RETRY below 40.",
    "One signed int.",
    main(read("mark") + todo),
    main(read("mark") + `    if (mark < 0 || mark > 100) System.out.println("INVALID");
    else if (mark >= 75) System.out.println("DISTINCTION");
    else if (mark >= 40) System.out.println("PASS");
    else System.out.println("RETRY");`),
    ["62", "PASS"], [["-1", "INVALID"], ["101", "INVALID"], ["0", "RETRY"], ["39", "RETRY"],
      ["40", "PASS"], ["74", "PASS"], ["75", "DISTINCTION"], ["100", "DISTINCTION"]],
    "Check invalid inputs first. Test the highest valid threshold before the lower one.",
  ),
  "foundation-digits": program(
    "Reverse the decimal digits of the input and print the result as an integer. Drop leading zeros in the reversed value.",
    "One integer from 0 through 999,999,999.",
    main(read("number") + todo),
    main(read("number") + `    int reversed = 0;
    while (number > 0) {
      reversed = reversed * 10 + number % 10;
      number /= 10;
    }
    System.out.println(reversed);`),
    ["120", "21"], [["0", "0"], ["9", "9"], ["1002", "2001"], ["999999999", "999999999"]],
    "Separate extracting the last digit, appending it, and discarding it from the unprocessed number.",
  ),
  "foundation-prime": program(
    "Print true if the input is prime and false otherwise. A prime is greater than one and has only one and itself as positive divisors.",
    "One integer from −10 through 10,000.",
    main(read("number") + todo),
    main(read("number") + `    boolean prime = number > 1;
    for (int divisor = 2; divisor * divisor <= number; divisor++) {
      if (number % divisor == 0) {
        prime = false;
        break;
      }
    }
    System.out.println(prime);`),
    ["17", "true"], [["-2", "false"], ["0", "false"], ["1", "false"], ["2", "true"], ["49", "false"], ["9973", "true"]],
    "Start with a straightforward divisor loop. Include perfect squares when testing its upper boundary.",
  ),
  "foundation-pattern": program(
    "Print n rows. Row one contains one star and row r contains r adjacent stars. Print no characters for zero rows.",
    "One integer from 0 through 12.",
    main(read("n") + todo),
    main(read("n") + `    for (int row = 1; row <= n; row++) {
      for (int column = 1; column <= row; column++) {
        System.out.print("*");
      }
      System.out.println();
    }`),
    ["3", "*\n**\n***"], [["0", ""], ["1", "*"], ["4", "*\n**\n***\n****"]],
    "Use print in the inner loop and end the line once after each row.",
  ),
  "foundation-gcd": program(
    "Print the greatest common divisor and the least common multiple, separated by a space. Define gcd(0, 0) and lcm(a, 0) as 0.",
    "Two integers from 0 through 10,000.",
    main(read("a") + read("b") + todo, true, "  static int gcd(int a, int b) {\n    return 0;\n  }"),
    main(read("a") + read("b") + `    int common = gcd(a, b);
    int multiple = common == 0 ? 0 : a / common * b;
    System.out.println(common + " " + multiple);`, true, `  static int gcd(int a, int b) {
    while (b != 0) {
      int remainder = a % b;
      a = b;
      b = remainder;
    }
    return a;
  }`),
    ["12 18", "6 36"], [["0 0", "0 0"], ["0 7", "7 0"], ["15 0", "15 0"], ["7 5", "1 35"], ["9999 10000", "1 99990000"]],
    "Use a helper for the common divisor. Handle the zero divisor before calculating the multiple.",
  ),
  "foundation-factorial": program(
    "Print n factorial, the product from 1 through n. For n = 0 the result is 1. Implement the helper recursively for the call-stack exercise.",
    "One integer from 0 through 12. Tests verify the result. Review the implementation yourself for recursion.",
    main(read("n") + "    System.out.println(factorial(n));", true, "  static int factorial(int n) {\n    return 0;\n  }"),
    main(read("n") + "    System.out.println(factorial(n));", true, `  static int factorial(int n) {
    if (n == 0) return 1;
    return n * factorial(n - 1);
  }`),
    ["4", "24"], [["0", "1"], ["1", "1"], ["5", "120"], ["12", "479001600"]],
    "Land on zero before making another call. The current invocation multiplies by the returned value.",
  ),
  "foundation-fibonacci": program(
    "Print F(n), with F(0) = 0, F(1) = 1, and each later value the sum of its two predecessors.",
    "One integer from 0 through 46.",
    main(read("n") + todo),
    main(read("n") + `    int previous = 0;
    int current = 1;
    if (n == 0) {
      System.out.println(previous);
      return;
    }
    for (int i = 1; i < n; i++) {
      int next = previous + current;
      previous = current;
      current = next;
    }
    System.out.println(current);`),
    ["7", "13"], [["0", "0"], ["1", "1"], ["2", "1"], ["46", "1836311903"]],
    "Save the sum before replacing either predecessor.",
  ),
  "foundation-stock": program(
    "Print the total, smallest value, largest value, second distinct largest value (or NONE), and count of occurrences of the largest value.",
    "Length n from 1 through 100, followed by n signed integers from −10,000 through 10,000.",
    main(array + todo),
    main(array + `    int sum = 0;
    int min = values[0];
    int max = values[0];
    for (int value : values) {
      sum += value;
      if (value < min) min = value;
      if (value > max) max = value;
    }
    int second = -10001;
    int count = 0;
    for (int value : values) {
      if (value == max) count++;
      else if (value > second) second = value;
    }
    System.out.println(sum + " " + min + " " + max + " " +
        (second == -10001 ? "NONE" : String.valueOf(second)) + " " + count);`),
    ["5 3 7 7 -1 2", "18 -1 7 3 2"], [["1 -9", "-9 -9 -9 NONE 1"], ["3 0 0 0", "0 0 0 NONE 3"],
      ["4 -4 -1 -2 -2", "-9 -4 -1 -2 1"], ["2 -10000 10000", "0 -10000 10000 -10000 1"]],
    "Initialize min and max from real data. A second pass can count max and ignore its duplicates when finding the runner-up.",
  ),
  "foundation-rotate": program(
    "Rotate right by k positions, then reverse the resulting order. Print the final values separated by single spaces.",
    "Length n from 0 through 100, n signed ints, then k from 0 through 1,000.",
    main(array + read("k") + todo),
    main(array + read("k") + `    if (n == 0) return;
    int shift = k % n;
    for (int i = n - 1; i >= 0; i--) {
      int source = (i - shift + n) % n;
      if (i != n - 1) System.out.print(" ");
      System.out.print(values[source]);
    }
    System.out.println();`),
    ["4 1 2 3 4 1", "3 2 1 4"], [["0 3", ""], ["1 -7 20", "-7"], ["3 1 2 3 0", "3 2 1"], ["3 1 2 3 5", "1 3 2"]],
    "Write out the mapping from output position to original position. Guard the empty array before taking a remainder.",
  ),
  "foundation-find": program(
    "Sort the input in ascending order. Print only the first zero-based position of the target in sorted order, or −1 when absent.",
    "Length n from 0 through 100, n signed ints, then one signed int target. Built-in sorting is allowed.",
    main(array + read("target") + todo),
    main(array + read("target") + `    java.util.Arrays.sort(values);
    int result = -1;
    for (int i = 0; i < values.length; i++) {
      if (values[i] == target) {
        result = i;
        break;
      }
    }
    System.out.println(result);`),
    ["5 3 6 2 6 1 6", "3"], [["0 9", "-1"], ["4 5 2 2 1 2", "1"], ["3 -1 0 5 -1", "0"], ["3 1 2 3 4", "-1"]],
    "With duplicates, a matching position anywhere in the array is insufficient. Test the earliest sorted position.",
  ),
  "foundation-matrix": program(
    "Print one row total per line, in row order. A zero-column row has total zero.",
    "Rows and columns in 0–20, then all cells in row order, each in −1,000–1,000.",
    main(read("rows") + read("columns") + todo),
    main(read("rows") + read("columns") + `    for (int row = 0; row < rows; row++) {
      int total = 0;
      for (int column = 0; column < columns; column++) {
        total += input.nextInt();
      }
      System.out.println(total);
    }`),
    ["2 3 1 2 3 -1 0 4", "6\n3"], [["0 9", ""], ["2 0", "0\n0"], ["1 1 -3", "-3"], ["3 1 2 8 9", "2\n8\n9"]],
    "Reset the total at the start of each row. A rectangular matrix can have different row and column counts.",
  ),
  "foundation-text": program(
    "Print whether the label is a palindrome and the count of lowercase 'a', separated by a space. Use a case-sensitive comparison. The empty label is a palindrome.",
    "One line of 0–100 ASCII letters. Empty input represents an empty label.",
    main("    String label = input.hasNextLine() ? input.nextLine() : \"\";\n" + todo),
    main(`    String label = input.hasNextLine() ? input.nextLine() : "";
    boolean palindrome = true;
    int count = 0;
    for (int i = 0; i < label.length(); i++) {
      char letter = label.charAt(i);
      if (letter == 'a') count++;
      if (letter != label.charAt(label.length() - 1 - i)) palindrome = false;
    }
    System.out.println(palindrome + " " + count);`),
    ["radar", "true 2"], [["", "true 0"], ["Aa", "false 1"], ["abba", "true 2"], ["bba", "false 1"], ["aaa", "true 3"]],
    "Mirror index i with length − 1 − i. Keep counting after detecting a mismatch.",
  ),
  "foundation-reverse": program(
    "Print the label in reverse character order. Preserve case and spaces.",
    "One line of 0–100 ASCII letters and spaces. Empty input represents an empty label.",
    main("    String label = input.hasNextLine() ? input.nextLine() : \"\";\n" + todo),
    main(`    String label = input.hasNextLine() ? input.nextLine() : "";
    StringBuilder result = new StringBuilder();
    for (int i = label.length() - 1; i >= 0; i--) {
      result.append(label.charAt(i));
    }
    System.out.println(result.toString());`),
    ["Java Lab", "baL avaJ"], [["", ""], ["a", "a"], ["Ab C", "C bA"], ["xy zq", "qz yx"]],
    "Begin at length − 1. append changes the builder. toString gives the final text.",
  ),
  "foundation-account": program(
    "Model an account with a private balance. Deposit the positive deposit. Withdraw only if the requested amount is positive and affordable. Print the final balance.",
    "Three integers: opening balance in 0–10,000, then deposit and withdrawal amounts in −10,000–10,000. Tests verify behavior. Review field privacy in your source.",
    main(read("opening") + read("deposit") + read("withdrawal") + todo),
    main(read("opening") + read("deposit") + read("withdrawal") + `    Account account = new Account(opening);
    account.deposit(deposit);
    account.withdraw(withdrawal);
    System.out.println(account.balance());`, true, `  static class Account {
    private int cents;
    Account(int opening) { cents = opening; }
    void deposit(int amount) { if (amount > 0) cents += amount; }
    void withdraw(int amount) { if (amount > 0 && amount <= cents) cents -= amount; }
    int balance() { return cents; }
  }`),
    ["10 5 8", "7"], [["4 0 4", "0"], ["0 -5 -7", "0"], ["6 0 7", "6"], ["0 12 12", "0"], ["5 2 -3", "7"]],
    "Separate the balance read from operations that can change the balance. Check rules before assigning.",
  ),
} satisfies Record<Id, Spec>;
