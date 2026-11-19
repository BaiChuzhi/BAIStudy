'use strict';

/**
 * courses/en/java.js — Java (English edition)
 *
 * Same 35 chapters and the same code as the Chinese edition
 * (`courses/java.js`); the prose is translated, not rewritten.
 *
 * Progress: chapters are appended before `// __CHAPTERS__`.
 * `node tools/course-stats.js java-en` shows how far the translation has got,
 * and `node tools/en-parity.js java` checks the structure block by block.
 */

(function (root) {
  const course = {
    id: 'java-en',
    lang: 'en',
    title: 'Java',
    subtitle: 'From JVM bytecode to a service you can ship',
    tagline:
      'Java in engineering order: types and objects taken seriously, then collections, generics and streams, ending in concurrency, build tooling and tests — every step with runnable code and end-of-chapter exercises.',
    level: 'Foundation',
    icon: 'gear',
    accent: 'rose',
    hours: 56,
    chapters: [
      {
        id: 'jv-index',
        title: 'Orientation and Full Index',
        lead: 'Java’s syntax is not hard; the concepts come in layers: JVM, bytecode, the type system, collection contracts. See the map first, then move chapter by chapter.',
        blocks: [
          {
            t: 'p',
            text: 'This course starts at “install the JDK, run your first class” and ends at “build with Maven, test with JUnit, handle concurrency with a thread pool”. No compile error is skipped along the way — ==reading javac’s errors is the watershed in how fast you learn Java==.',
          },
          { t: 'h', text: 'Four phases' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**Chapters 1–6 · Language foundations**: the JDK and the JVM, primitive types, operators, control flow, methods, arrays.',
              '**Chapters 7–12 · Objects and contracts**: classes and objects, inheritance and polymorphism, interfaces, enums and records, exceptions, the collections framework.',
              '**Chapters 13–18 · Modern Java**: generics, lambdas and Stream, Optional, strings and IO, concurrency, the JVM and performance.',
              '**Chapters 19–24 · Delivery**: Maven/Gradle, JUnit 5, a project, appendices.',
            ],
          },
          { t: 'h', text: 'Environment' },
          {
            t: 'p',
            text: 'The book uses Java 21 (LTS). Newer features — `record`, `switch` pattern matching, text blocks — are marked with their minimum version; Java 8 users can skip those sections and the main line still holds.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Confirming the toolchain',
            code: `java -version      # openjdk 21.0.x
javac -version     # javac 21.0.x
java --list-modules | head

# A single source file can run directly (Java 11+)
java Hello.java`,
          },
          { t: 'h', text: 'Chapter index' },
          {
            t: 'table',
            head: ['Ch', 'Title', 'What it really solves'],
            rows: [
              ['1', 'Orientation and Full Index', 'Four-phase route, chapter index, glossary'],
              [
                '2',
                'From Zero: JDK, JVM and the First Class',
                'How bytecode runs; reading javac errors',
              ],
              [
                '3',
                'Variables, Primitive Types and Literals',
                'The eight primitives, boxing and overflow',
              ],
              [
                '4',
                'Operators, Conversion and Precision',
                'Integer division, float error, BigDecimal',
              ],
              ['5', 'Control Flow', 'if/switch expressions, loops and labels'],
              [
                '6',
                'Methods and Parameter Passing',
                'What pass-by-value means; overload resolution',
              ],
              ['7', 'Arrays and Varargs', 'Fixed-length containers, copy semantics, varargs'],
              [
                '8',
                'Classes and Objects',
                'Constructor validation, encapsulation, immutable classes',
              ],
              [
                '9',
                'Inheritance, Polymorphism and the Object Contract',
                'super, polymorphism, the equals/hashCode contract',
              ],
              [
                '10',
                'Interfaces, Abstract Classes and Default Methods',
                'Programming to interfaces, default methods, judging is-a',
              ],
              [
                '11',
                'Enums, Records and Immutable Design',
                'Enums with data, records as value objects',
              ],
              [
                '12',
                'Exceptions and Resource Closing',
                'Checked exceptions, try-with-resources, exception chaining',
              ],
              ['13', 'The Collections Framework', 'Choosing ArrayList/HashMap; complexity'],
              ['14', 'Generics and Type Erasure', 'PECS, the four consequences of erasure'],
              [
                '15',
                'Lambdas, Functional Interfaces and Stream',
                'Lazy pipelines, grouping and aggregation, the boundary of side effects',
              ],
              ['16', 'Optional and Null Handling', 'How to use Optional, and its four no-go areas'],
              [
                '17',
                'Strings, Formatting and Text Blocks',
                'Concatenation, formatting, text blocks, code points',
              ],
              [
                '18',
                'IO, NIO and File Encoding',
                'Explicit encodings, line-by-line reads, atomic moves',
              ],
              ['19', 'Concurrency Basics', 'Thread pools, races, synchronized, volatile'],
              [
                '20',
                'Concurrency, Continued: Locks, Atomics and Concurrent Collections',
                'ReentrantLock, read-write locks, BlockingQueue',
              ],
              [
                '21',
                'JVM Memory and Garbage Collection',
                'Heap/stack/metaspace, G1, five kinds of OOM',
              ],
              [
                '22',
                'Builds and Dependency Management',
                'Maven lifecycle, dependency conflicts, multi-module builds',
              ],
              ['23', 'Testing: JUnit 5', 'Assertions, parameterised tests, test doubles'],
              [
                '24',
                'JDBC and Database Access',
                'Parameterised queries, transactions, connection pools',
              ],
              [
                '25',
                'Network Programming and the HTTP Client',
                'HttpClient, timeouts, where to retry',
              ],
              ['26', 'Performance and Benchmarking', 'Warm-up and medians, JMH, JFR'],
              [
                '27',
                'Code Quality and Refactoring',
                'Static analysis, code smells, layered dependencies',
              ],
              ['28', 'Three Common Design Patterns', 'Strategy, factory, observer'],
              [
                '29',
                'Project: A Command-Line Task List',
                'Modelling with records, atomic writes, idempotence, tests',
              ],
              [
                '30',
                'Virtual Threads and Structured Concurrency',
                'Virtual threads, pinning, structured concurrency',
              ],
              ['31', 'Logging, Metrics and Production Debugging', 'SLF4J, levels, MDC, metrics'],
              ['32', 'Appendix A: Glossary and Error Lookup', 'Look up by error, look up by term'],
              [
                '33',
                'Appendix B: Standard Library Reference',
                'Forty common classes and their order of operations',
              ],
              [
                '34',
                'Appendix C: Forty-Eight Common Traps and Fixes',
                'Symptoms and remedies for forty-eight traps',
              ],
              ['35', 'Appendix D: One-Hour Review Card', 'Ten sections and how to check yourself'],
            ],
          },
          { t: 'h', text: 'Glossary' },
          {
            t: 'table',
            head: ['Term', 'One-line explanation', 'Ch'],
            rows: [
              ['Bytecode', 'Intermediate instructions produced by javac, executed by the JVM', '2'],
              ['Boxing', 'Automatic conversion between a primitive and its wrapper class', '3'],
              ['Type erasure', 'Generics are replaced by their bound after compilation', '14'],
              ['Checked exception', 'An exception the compiler forces you to handle', '12'],
              ['Method area / metaspace', 'Where class metadata lives', '20'],
              ['Visibility', 'When one thread’s write becomes visible to another', '19'],
              [
                'Immutable object',
                'State cannot change after construction; thread-safe by nature',
                '11',
              ],
              [
                'Functional interface',
                'An interface with a single abstract method, writable as a lambda',
                '15',
              ],
              [
                'Dependency mediation',
                'The process by which Maven decides which version to use',
                '21',
              ],
              ['JIT', 'Compiles hot bytecode into native code at runtime', '20'],
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Two disciplines for learning Java',
            text: 'First, verify every conclusion of the form “it handles that automatically” with a small program; second, when you see a `NullPointerException`, first ask “who let null in”.',
          },
        ],
        takeaways: [
          'The course runs in four phases: foundations, objects, modern Java, delivery.',
          'Java 21 is the baseline for the whole book; new syntax is marked with its minimum version.',
          'Reading javac errors matters more than memorising syntax.',
        ],
      },
      {
        id: 'jv-start',
        title: 'From Zero: JDK, JVM and the First Class',
        lead: '“Compile once, run anywhere” only becomes concrete after you have run javac and java yourself.',
        blocks: [
          {
            t: 'p',
            text: 'The JDK is the development kit (it contains javac), the JRE is the runtime, and the JVM is the virtual machine that executes bytecode. Installing the JDK is enough; with the JRE alone you can run but not compile.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Install JDK 21 so that `java -version` and `javac -version` agree;',
              'Write, compile and run a class by hand, and know what a `.class` file is;',
              'Read two kinds of error: `NullPointerException` and `cannot find symbol`.',
            ],
          },
          { t: 'h', text: 'Installation and PATH' },
          {
            t: 'p',
            text: 'On Windows, use the installer from Eclipse Temurin or Oracle JDK and tick “Set JAVA_HOME”. `JAVA_HOME` points at the JDK root, and `PATH` gets `%JAVA_HOME%\\bin`. On macOS, `brew install openjdk@21`, then add `bin` to PATH as the prompt tells you.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'The versions must match',
            code: `java -version
# openjdk version "21.0.4" 2024-07-16 LTS

javac -version
# javac 21.0.4

# If the two differ, an older JDK is still on PATH, and later you get
# errors such as "class file has wrong version"`,
          },
          { t: 'h', text: 'The first class' },
          {
            t: 'p',
            text: 'In Java every method must live inside a class, and the entry point is `public static void main(String[] args)`. The file name must match the `public class` name, case for case.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 2-1 Hello.java',
            code: `public class Hello {
    public static void main(String[] args) {
        String name = args.length > 0 ? args[0] : "world";
        System.out.println("Hello, " + name + "!");
    }
}`,
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Compiling and running',
            code: `javac Hello.java      # produces Hello.class (bytecode)
java Hello Ada        # Hello, Ada!

# A single source file can also run directly, without a .class on disk (Java 11+)
java Hello.java`,
          },
          {
            t: 'p',
            text: 'A `.class` file holds JVM instructions, not machine code. At runtime the JVM interprets them, and hot code is compiled to native machine code by the JIT — that is how “compile once, run anywhere” is implemented.',
          },
          { t: 'h', text: 'Reading two kinds of error' },
          {
            t: 'code',
            lang: 'text',
            title: 'cannot find symbol: a misspelled name or a missing import',
            code: `Hello.java:5: error: cannot find symbol
        System.out.println(nmae);
                           ^
  symbol:   variable nmae
  location: class Hello
1 error`,
          },
          {
            t: 'p',
            text: 'The `^` points at the offending symbol, and the two lines below say where it could not be found. Almost always it is a typo, a missing `import`, or a variable used outside its scope.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'NullPointerException: calling a method on a null reference',
            code: `public class Npe {
    public static void main(String[] args) {
        String s = null;
        System.out.println(s.length());   // only fails at runtime
    }
}

// Exception in thread "main" java.lang.NullPointerException:
//     Cannot invoke "String.length()" because "s" is null`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Compile time versus runtime',
            text: 'The compiler checks syntax and types only; ==null surfaces at runtime==. That is why so much of Java’s defence lives at runtime: null checks, `Optional`, annotation checks.',
          },
          { t: 'h', text: 'Packages and directories' },
          {
            t: 'p',
            text: 'Once classes multiply, split them into packages: `package com.example.app;` must match the directory structure. Compile with `-d` to set the output directory, and run with the fully qualified class name.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'A minimal package layout',
            code: `src/com/example/app/Main.java

package com.example.app;

public class Main {
    public static void main(String[] args) {
        System.out.println("packaged");
    }
}

javac -d out src/com/example/app/Main.java
java -cp out com.example.app.Main`,
          },
          { t: 'h', text: 'Exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 2-1: write `Sum.java` that turns every command-line argument into an integer and adds them up, printing a message and skipping any that are not numbers.',
              'Exercise 2-2: deliberately produce one `cannot find symbol` and one `NullPointerException`, and copy out each full error message.',
              'Exercise 2-3: move Example 2-1 into the `com.example.hello` package, compile with `-d`, and run it from the `out` directory.',
              'Exercise 2-4: run `javap -c Hello` to look at the disassembled bytecode, and find the instruction that corresponds to `println`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 2-1 reference answer',
            text: '`Integer.parseInt(arg)` throws `NumberFormatException`; catch it with `try/catch` and `continue`. Start the running total as a `long` so a large sum cannot overflow.',
          },
        ],
        takeaways: [
          'The JDK contains javac; the JRE only runs; the JVM executes bytecode.',
          'The file name must match the public class name, and the package name must match the directory structure.',
          'The compiler checks types; null only shows up at runtime.',
        ],
      },
      {
        id: 'jv-types',
        title: 'Variables, Primitive Types and Literals',
        lead: 'Java is statically typed: once a variable is declared, its width is fixed. The limits of the eight primitives decide when you overflow and when you box.',
        blocks: [
          {
            t: 'p',
            text: 'Java has two families of types: the eight primitives and reference types (objects and arrays). A primitive stores its value directly; a reference stores “a reference to an object”. That difference decides memory layout, comparison semantics and default values.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Remember the width and range of the eight primitive types;',
              'Tell `int` division, overflow and the limits of `long` apart;',
              'Know when autoboxing happens and why it causes trouble.',
            ],
          },
          { t: 'h', text: 'The eight primitive types' },
          {
            t: 'table',
            head: ['Type', 'Width', 'Range / notes', 'Default'],
            rows: [
              ['`byte`', '8 bits', '-128 to 127', '0'],
              ['`short`', '16 bits', '-32768 to 32767', '0'],
              ['`int`', '32 bits', 'about ±2.1 billion', '0'],
              ['`long`', '64 bits', 'about ±9.2×10^18; the literal needs `L`', '0L'],
              ['`float`', '32 bits', 'about 7 significant digits; the literal needs `f`', '0.0f'],
              [
                '`double`',
                '64 bits',
                'about 15 significant digits; the default floating type',
                '0.0d',
              ],
              ['`char`', '16 bits', 'Unicode code unit 0 to 65535', '`\\u0000`'],
              [
                '`boolean`',
                'JVM-dependent',
                '`true` / `false`; takes no part in numeric arithmetic',
                'false',
              ],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 3-1 Declarations and literals',
            code: `public class Types {
    public static void main(String[] args) {
        int count = 42;
        long big = 9_000_000_000L;      // beyond int range, the L is mandatory
        double ratio = 0.75;            // double by default
        float weight = 62.5f;           // the f is mandatory
        char grade = 'A';               // single quotes, a single character
        boolean ready = true;

        System.out.println(count + " " + big + " " + ratio);
        System.out.println(weight + " " + grade + " " + ready);

        // Underscores are only for readability; this equals 9000000000L
        long budget = 1_000_000L;
        System.out.println(budget);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`char` is 16 bits, not “one Chinese character”',
            text: '`char` holds a UTF-16 code unit. Most Chinese characters take one unit, but supplementary-plane characters such as emoji take two (a surrogate pair). To handle arbitrary Unicode, store the code point in an `int` or use `String.codePointAt`.',
          },
          { t: 'h', text: 'Integer division and overflow' },
          {
            t: 'p',
            text: 'Dividing two `int`s yields an `int`: the fraction is discarded, not rounded. Overflow throws nothing; it silently wraps around to a negative number — the most dangerous class of bug in Java.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 3-2 Three traps you will hit',
            code: `public class Arithmetic {
    public static void main(String[] args) {
        System.out.println(7 / 2);          // 3, not 3.5
        System.out.println(7 % 2);          // 1
        System.out.println(-7 / 2);         // -3: truncates toward zero, not downward
        System.out.println(-7 % 2);         // -1: the sign follows the dividend

        int max = Integer.MAX_VALUE;
        System.out.println(max + 1);        // -2147483648: silent wrap-around

        // The right way: widen to long first, or use Math.addExact to check
        System.out.println((long) max + 1);
        try {
            Math.addExact(max, 1);
        } catch (ArithmeticException e) {
            System.out.println("Overflow caught: " + e.getMessage());
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Do not use double for money',
            text: '`0.1 + 0.2` in `double` is `0.30000000000000004`. Use `BigDecimal` for money (constructed from a string), or a `long` counted in cents.',
          },
          { t: 'h', text: 'Boxing: primitives and wrapper classes' },
          {
            t: 'p',
            text: 'Every primitive has a wrapper class (`Integer`, `Long`, …). Collections hold objects only, so boxing happens automatically; unboxing a `null` throws `NullPointerException`.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 3-3 The cost and the traps of boxing',
            code: `import java.util.ArrayList;
import java.util.List;

public class Boxing {
    public static void main(String[] args) {
        List<Integer> numbers = new ArrayList<>();
        numbers.add(1);                     // autoboxing: int -> Integer
        int first = numbers.get(0);         // auto-unboxing

        Integer a = 127;
        Integer b = 127;
        System.out.println(a == b);         // true: -128 to 127 is cached

        Integer c = 128;
        Integer d = 128;
        System.out.println(c == d);         // false: outside the cache, two objects
        System.out.println(c.equals(d));    // true: compares the values

        Integer empty = null;
        try {
            int boom = empty;               // unboxing NPE
        } catch (NullPointerException e) {
            System.out.println("unboxing a null");
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Always compare wrapper classes with `equals`',
            text: '`==` compares references. Inside the cache range (-128 to 127) they happen to be equal; outside it the result becomes `false`, so tests pass on small data and production fails.',
          },
          { t: 'h', text: 'Conversions' },
          {
            t: 'table',
            head: ['Direction', 'Automatic?', 'Risk'],
            rows: [
              ['Narrow → wide (`int`→`long`)', 'Yes', 'None'],
              [
                'Wide → narrow (`long`→`int`)',
                'Cast required',
                'High bits are truncated; the value may turn negative',
              ],
              ['Integer → floating point', 'Yes', 'Precision is lost beyond 2^53'],
              [
                'Floating point → integer',
                'Cast required',
                'Truncates the fraction; it does not round',
              ],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 3-4 The limits of a cast',
            code: `public class Casting {
    public static void main(String[] args) {
        long big = 3_000_000_000L;
        int cut = (int) big;                 // after truncation it is negative
        System.out.println(cut);

        double pi = 3.99;
        int truncated = (int) pi;            // 3, not 4
        System.out.println(truncated);

        int rounded = (int) Math.round(pi);  // 4
        System.out.println(rounded);

        byte b = (byte) 200;                 // -56: out of range, wraps around
        System.out.println(b);
    }
}`,
          },
          { t: 'h', text: '`var`: type inference' },
          {
            t: 'p',
            text: 'Since Java 10 you can declare local variables with `var`; the compiler infers the type from the initialiser. It only saves you writing the type name — this is not dynamic typing, and once inferred the type is fixed.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 3-5 When to use var',
            code: `import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class VarDemo {
    public static void main(String[] args) {
        // The type is already spelled out on the right; repeating it adds nothing
        var names = new ArrayList<String>();
        var ages = new HashMap<String, Integer>();

        // A long generic type from a factory method reads better with var
        var grouped = Map.of("a", List.of(1, 2));

        // Do not do this: the right side does not reveal the type
        // var result = service.handle(input);
    }
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Three limits of `var`',
            text: 'Local variables only (including `for` and try-with-resources); an initialiser is required; it cannot be initialised to `null` (there would be no type to infer).',
          },
          { t: 'h', text: 'Exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 3-1: write a program that prints the default value of all eight primitive types (use class fields, not local variables).',
              'Exercise 3-2: compute `Integer.MAX_VALUE + 1` and `Long.MAX_VALUE + 1`, and explain the results.',
              'Exercise 3-3: compute `0.1 + 0.2` with `BigDecimal`, print the result and compare it with the `double` version.',
              'Exercise 3-4: explain why `Integer a = 128; Integer b = 128; a == b` is `false`.',
              'Exercise 3-5: convert the `double` 3.99 to `int` twice, once with a cast and once with `Math.round`, and compare the results.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 3-1 reference answer',
            text: 'Local variables have no default value and must be assigned first; only fields get defaults (0 / 0L / 0.0 / false / null). Declare fields such as `static int a;` and then print them.',
          },
        ],
        takeaways: [
          '`int` division drops the fraction and overflow wraps around silently; when you need precision, use `long`/`BigDecimal`.',
          'Compare wrapper types with `equals`; `==` is only “accidentally” true inside the cache range.',
          '`var` only omits the type on the left; after inference the type is fixed.',
        ],
      },
      {
        id: 'jv-operators',
        title: 'Operators, Conversion and Precision',
        lead: 'Precedence can be looked up in a table, but “which part is evaluated first, and what type the result has” is what decides hidden precision loss and overflow.',
        blocks: [
          {
            t: 'p',
            text: 'Java’s arithmetic performs binary numeric promotion: if either operand is a `double`, the result is a `double`; mixing `int` and `long` gives a `long`. That rule is the root of every precision problem.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Predict the type and result of an expression instead of finding out by running it;',
              'Tell `==` from `equals`, and `&&` from `&`;',
              'Use `BigDecimal` for money and know its traps.',
            ],
          },
          { t: 'h', text: 'Numeric promotion' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 4-1 What decides the result type',
            code: `public class Promotion {
    public static void main(String[] args) {
        int a = 5, b = 2;

        System.out.println(a / b);              // 2: int/int
        System.out.println(a / (double) b);     // 2.5: one operand is a double
        System.out.println(1.0 * a / b);        // 2.5

        long total = 1_000_000L;
        System.out.println(total + 1);          // long

        byte x = 10, y = 20;
        byte sum = (byte) (x + y);              // byte addition promotes to int first
        System.out.println(sum);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`byte`/`short` arithmetic promotes to `int`',
            text: 'So `byte + byte` yields an `int`, and assigning it back to a `byte` needs a cast. This is also the answer to “why doesn’t my `byte` addition compile?”',
          },
          { t: 'h', text: 'Comparison: `==` and `equals`' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 4-2 The classic string comparison mistake',
            code: `public class Equality {
    public static void main(String[] args) {
        String a = "hello";                  // the string constant pool
        String b = "hello";                  // reuses the pooled object
        String c = new String("hello");       // a new object

        System.out.println(a == b);           // true: the same object
        System.out.println(a == c);           // false: different objects
        System.out.println(a.equals(c));      // true: the contents match

        // Constant concatenation happens at compile time, so it is pooled too
        String d = "hel" + "lo";
        System.out.println(a == d);           // true

        // Concatenation at runtime produces a new object
        String e = "hel";
        System.out.println(a == (e + "lo"));  // false
    }
}`,
          },
          {
            t: 'p',
            text: 'The conclusion is simple: ==always compare strings with `equals`== (safer still, `Objects.equals(a, b)`, which handles `null`). Use `==` only for primitives and for the question “is this the same object”.',
          },
          { t: 'h', text: 'Logical operators and short-circuiting' },
          {
            t: 'table',
            head: ['Operator', 'Short-circuits?', 'Use'],
            rows: [
              [
                '`&&`',
                'Yes',
                'If the left side is false the right is not evaluated; the common case',
              ],
              ['`||`', 'Yes', 'If the left side is true the right is not evaluated'],
              ['`&` / `|`', 'No', 'Bitwise; on booleans, both sides are always evaluated'],
              ['`^`', 'No', 'Exclusive or: true when the two sides differ'],
              ['`!`', '—', 'Negation'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 4-3 A short circuit saves one null pointer',
            code: `public class ShortCircuit {
    public static void main(String[] args) {
        String name = null;

        // Short-circuit: the left side is false, so the right side never runs
        if (name != null && name.length() > 3) {
            System.out.println("long name");
        } else {
            System.out.println("null or too short");
        }

        // Written the other way round, this throws NPE
        // if (name.length() > 3 && name != null) { ... }
    }
}`,
          },
          { t: 'h', text: 'Money: using `BigDecimal` correctly' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 4-4 Three details you must know',
            code: `import java.math.BigDecimal;
import java.math.RoundingMode;

public class Money {
    public static void main(String[] args) {
        BigDecimal a = new BigDecimal("0.1");
        BigDecimal b = new BigDecimal("0.2");
        System.out.println(a.add(b));                     // 0.3

        // Constructing from a double drags the error in: BigDecimal(0.1) is 0.1000000000000000055...
        System.out.println(new BigDecimal(0.1));

        BigDecimal price = new BigDecimal("19.90");
        BigDecimal qty = new BigDecimal("3");
        BigDecimal total = price.multiply(qty).setScale(2, RoundingMode.HALF_UP);
        System.out.println(total);                        // 59.70

        // Compare with compareTo, not equals: equals compares the scale too
        System.out.println(new BigDecimal("1.0").equals(new BigDecimal("1.00")));     // false
        System.out.println(new BigDecimal("1.0").compareTo(new BigDecimal("1.00")));  // 0
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Three minefields',
            text: '`new BigDecimal(double)` carries binary error in; `equals` compares the number of decimal places; dividing without a scale throws `ArithmeticException` when the result does not terminate.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 4-5 Division must be given a scale',
            code: `BigDecimal one = new BigDecimal("1");
BigDecimal three = new BigDecimal("3");

// one.divide(three);                     // ArithmeticException: does not terminate
System.out.println(one.divide(three, 4, RoundingMode.HALF_UP));   // 0.3333
System.out.println(one.divide(three, 2, RoundingMode.CEILING));   // 0.34`,
          },
          { t: 'h', text: 'Bitwise operations and shifts' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 4-6 Permission flags',
            code: `public class Flags {
    static final int READ = 1;        // 0b001
    static final int WRITE = 1 << 1;  // 0b010
    static final int EXEC = 1 << 2;   // 0b100

    public static void main(String[] args) {
        int role = READ | WRITE;
        System.out.println((role & READ) != 0);    // true
        System.out.println((role & EXEC) != 0);    // false

        role |= EXEC;                              // add a permission
        role &= ~WRITE;                            // drop a permission
        System.out.println(Integer.toBinaryString(role));   // 101
    }
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Signed versus unsigned right shift',
            text: '`>>` keeps the sign bit (a negative number stays negative), while `>>>` fills the high bits with zeros. For hashing or binary protocols you usually want `>>>`.',
          },
          { t: 'h', text: 'Exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 4-1: work out `5 / 2`, `5 / 2.0`, `5 % 2` and `-5 % 2` on paper before running them.',
              'Exercise 4-2: use `BigDecimal` to compute “unit price × quantity + 8% tax”, rounded to the nearest cent.',
              'Exercise 4-3: explain why `new BigDecimal("1.0").equals(new BigDecimal("1.00"))` is `false`.',
              'Exercise 4-4: use bitwise operations to write two methods, one that tests whether a permission is present and one that toggles it.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 4-1 reference answer',
            text: '`5/2=2`, `5/2.0=2.5`, `5%2=1`, `-5%2=-1`. The sign of `%` in Java follows the dividend, the opposite of Python.',
          },
        ],
        takeaways: [
          'An expression’s type is decided by its widest operand, and integer division drops the fraction.',
          'Compare strings with `equals`; `==` compares references.',
          'For money use `BigDecimal(String)`, compare with `compareTo`, and always give division a scale.',
        ],
      },
      {
        id: 'jv-flow',
        title: 'Control Flow',
        lead: 'Branches and loops in Java resemble C, but `switch` has changed the most in recent releases: from a fall-through statement block to an expression that returns a value.',
        blocks: [
          {
            t: 'p',
            text: 'What goes wrong in control flow is rarely the syntax; it is the boundaries: `<` or `<=`, which loop a `break` leaves, what happens when a `switch` case is missing its `break`. This chapter pins each of those down.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write loops and branches that do not miss a boundary;',
              'Replace long `if/else` chains with a `switch` expression;',
              'Know when a labeled `break`/`continue` is worth using.',
            ],
          },
          { t: 'h', text: 'if and the ternary' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 5-1 Condition chains and the ternary expression',
            code: `public class Branch {
    public static String grade(int score) {
        if (score >= 90) return "A";
        else if (score >= 80) return "B";
        else if (score >= 60) return "C";
        return "D";
    }

    public static void main(String[] args) {
        System.out.println(grade(95) + grade(85) + grade(72) + grade(50));

        int score = 72;
        String label = score >= 60 ? "pass" : "fail";
        System.out.println(label);
    }
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'An early return is clearer than nesting',
            text: 'Send every “does not qualify” branch through `return` first and keep the main path at the outermost indentation. Almost every three-level `if` nest can be taken apart this way.',
          },
          { t: 'h', text: 'switch: statement and expression' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 5-2 The fall-through trap of the traditional switch',
            code: `public class OldSwitch {
    public static void main(String[] args) {
        int day = 3;
        switch (day) {
            case 1:
            case 2:
            case 3:
            case 4:
            case 5:
                System.out.println("weekday");
                break;                    // without it, execution continues into case 6
            case 6:
            case 7:
                System.out.println("weekend");
                break;
            default:
                System.out.println("invalid");
        }
    }
}`,
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 5-3 The arrow form (Java 14+)',
            code: `public class NewSwitch {
    public static String typeOf(int day) {
        return switch (day) {
            case 1, 2, 3, 4, 5 -> "weekday";      // no fall-through
            case 6, 7 -> "weekend";
            default -> throw new IllegalArgumentException("invalid day: " + day);
        };
    }

    public static void main(String[] args) {
        System.out.println(typeOf(3));
    }
}`,
          },
          {
            t: 'p',
            text: 'The arrow form does not fall through, a `case` can list several values, and the whole `switch` can be returned as an expression. If the branches do not cover every possibility, the compiler complains — far better than finding out at runtime.',
          },
          {
            t: 'note',
            tone: 'key',
            title: '`yield` for block branches',
            text: 'When a branch needs several statements, write `case X -> { ... yield value; }`. `yield` means “the value of this branch”; it is not a way out of the method.',
          },
          { t: 'h', text: 'The three loops' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 5-4 for / while / do-while',
            code: `public class Loops {
    public static void main(String[] args) {
        for (int i = 0; i < 3; i++) {
            System.out.print(i + " ");            // 0 1 2
        }
        System.out.println();

        int[] scores = {90, 80, 70};
        for (int score : scores) {                // enhanced for: read-only traversal
            System.out.print(score + " ");
        }
        System.out.println();

        int n = 3;
        while (n > 0) {                           // test first
            n--;
        }

        int m = 0;
        do {                                      // runs at least once
            m++;
        } while (m < 0);

        System.out.println(n + " " + m);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not modify a collection inside an enhanced for',
            text: '`for (String s : list) list.remove(s)` throws `ConcurrentModificationException`. To remove, use `Iterator.remove()` or `removeIf`.',
          },
          { t: 'h', text: 'Labeled jumps' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 5-5 Breaking out of two loops at once',
            code: `public class Labeled {
    public static void main(String[] args) {
        int[][] grid = {{1, 2}, {3, 4}, {5, 6}};
        int target = 4;
        boolean found = false;

        outer:
        for (int row = 0; row < grid.length; row++) {
            for (int col = 0; col < grid[row].length; col++) {
                if (grid[row][col] == target) {
                    System.out.println("found: (" + row + "," + col + ")");
                    found = true;
                    break outer;                 // leaves both loops at once
                }
            }
        }

        System.out.println(found);
    }
}`,
          },
          {
            t: 'p',
            text: 'Overused labels make control flow hard to follow; use them only when you are nested two or more levels deep and want to leave. When a boolean flag plus `return` will do, prefer that.',
          },
          { t: 'h', text: 'Pattern matching (Java 21)' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 5-6 Branching on type',
            code: `public class PatternSwitch {
    public static String describe(Object value) {
        return switch (value) {
            case null -> "null";
            case Integer i when i < 0 -> "negative integer " + i;
            case Integer i -> "integer " + i;
            case String s -> "string, length " + s.length();
            default -> "other type: " + value.getClass().getSimpleName();
        };
    }

    public static void main(String[] args) {
        System.out.println(describe(-3));
        System.out.println(describe("hi"));
        System.out.println(describe(3.5));
    }
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '`when` is a guard',
            text: '`case Integer i when i < 0` matches the type first, then tests the condition. Order matters: the more specific branch must come first.',
          },
          { t: 'h', text: 'Exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 5-1: use a `switch` expression to map 1–12 to the matching quarter, throwing on an invalid month.',
              'Exercise 5-2: print the numbers from 1 to 100 that are divisible by 3 but not by 5.',
              'Exercise 5-3: use a labeled `break` to search a two-dimensional array for a target, returning `(-1,-1)` when it is absent.',
              'Exercise 5-4: explain what happens when a traditional `switch` is missing its `break`, and demonstrate it in code.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 5-1 reference answer',
            text: '`case 1,2,3 -> "Q1"` is more direct than the `month / 3` integer-division trick; send invalid values through `default -> throw` so the error surfaces early.',
          },
        ],
        takeaways: [
          'The arrow `switch` does not fall through, can return a value, and the compiler checks that every case is covered.',
          'Do not modify a collection inside an enhanced for; to remove, use `removeIf`.',
          'Labeled jumps are for the case where you are nested two levels deep and only want to get out.',
        ],
      },
      {
        id: 'jv-methods',
        title: 'Methods and Parameter Passing',
        lead: '“Java is pass-by-value only” is often misunderstood. What matters is this: a copy of the value is passed, and the value of an object variable is a reference.',
        blocks: [
          {
            t: 'p',
            text: 'A method signature is “method name + parameter type list”, and the return type plays no part. So you cannot write two methods that differ only in their return type; you can overload methods that take different parameters.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Explain what “pass-by-value” means for objects;',
              'Use overloading and varargs correctly;',
              'Know how long a method should be and how many parameters it should take.',
            ],
          },
          { t: 'h', text: 'Defining and calling' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 6-1 A complete method',
            code: `public class Methods {
    /** Formats seconds as hh:mm:ss. */
    static String formatDuration(int seconds) {
        if (seconds < 0) {
            throw new IllegalArgumentException("seconds must not be negative: " + seconds);
        }
        int hours = seconds / 3600;
        int minutes = (seconds % 3600) / 60;
        int secs = seconds % 60;
        return String.format("%02d:%02d:%02d", hours, minutes, secs);
    }

    public static void main(String[] args) {
        System.out.println(formatDuration(3725));   // 01:02:05
        System.out.println(formatDuration(59));     // 00:00:59
    }
}`,
          },
          { t: 'h', text: 'What pass-by-value actually passes' },
          {
            t: 'p',
            text: 'When you call a method, the value of the argument is copied into the parameter. For a primitive that is the number; for an object variable it is the reference — so the method can change the object’s contents, but if it points the parameter at a new object, the caller sees nothing.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 6-2 Two kinds of “modification”, two different results',
            code: `import java.util.ArrayList;
import java.util.List;

public class PassByValue {
    static void addItem(List<String> items) {
        items.add("new");            // changes the object: visible to the caller
    }

    static void reassign(List<String> items) {
        items = new ArrayList<>();   // only moves the parameter: invisible to the caller
        items.add("other");
    }

    static void tryChange(int value) {
        value = 99;                  // changes the copy: invisible to the caller
    }

    public static void main(String[] args) {
        List<String> list = new ArrayList<>(List.of("a"));
        addItem(list);
        System.out.println(list);    // [a, new]

        reassign(list);
        System.out.println(list);    // [a, new]

        int n = 1;
        tryChange(n);
        System.out.println(n);       // 1
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'One sentence to remember',
            text: '==Java passes a copy of the reference: it can change the object, it cannot replace it==. To “swap out” the caller’s object from inside a method, either change its contents or return a new object for the caller to take.',
          },
          { t: 'h', text: 'Overloading and varargs' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 6-3 How overload resolution works',
            code: `public class Overload {
    static String describe(int value) { return "int " + value; }
    static String describe(long value) { return "long " + value; }
    static String describe(String value) { return "String " + value; }
    static String describe(int... values) { return "varargs " + values.length; }

    public static void main(String[] args) {
        System.out.println(describe(1));          // int: the exact match wins
        System.out.println(describe(1L));         // long
        System.out.println(describe("x"));        // String
        System.out.println(describe(1, 2));       // varargs
    }
}`,
          },
          {
            t: 'p',
            text: 'Overload resolution order: exact match → widening (`int`→`long`→`double`) → boxing → varargs. A `null` literal prefers the most specific reference type, which invites ambiguity; avoid it in real projects.',
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not overload “by return type”',
            text: 'Java does not allow two methods that differ only in their return type. Excess overloading also turns “which one gets called?” into a puzzle; beyond three parameters, consider a configuration object.',
          },
          { t: 'h', text: 'Conventions for return values' },
          {
            t: 'list',
            items: [
              'Returning `null` means “nothing”, and the caller must then check — use `Optional` when you can;',
              'When returning a collection, an empty collection beats `null`; the caller needs no special case;',
              'Do not print the result inside the method; return the data and let the caller decide how to present it.',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 6-4 An empty collection instead of null',
            code: `import java.util.Collections;
import java.util.List;

public class EmptyResult {
    static List<String> findNames(String prefix) {
        if (prefix == null || prefix.isEmpty()) {
            return Collections.emptyList();      // the caller can for-each straight away
        }
        return List.of(prefix + "-one");
    }

    public static void main(String[] args) {
        for (String name : findNames("")) {
            System.out.println(name);
        }
        System.out.println(findNames("").size());   // 0
    }
}`,
          },
          { t: 'h', text: 'How long should a method be' },
          {
            t: 'p',
            text: 'A method does one thing: compute a value, change a state, or trigger an action. Past 30 lines it usually has more than one reason to change; past four parameters it usually wants a parameter object.',
          },
          { t: 'h', text: 'Exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 6-1: write `clamp(int value, int low, int high)` that throws `IllegalArgumentException` on invalid arguments.',
              'Exercise 6-2: write two overloads of `sum`, one taking two `int`s and one taking `int...`, and verify which one each call resolves to.',
              'Exercise 6-3: explain why `tryChange(int)` cannot change the caller’s variable while `addItem(List)` can change the object.',
              'Exercise 6-4: split a 40-line `main` into three methods of no more than 15 lines each.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 6-3 reference answer',
            text: 'A primitive passes a copy of the number; a `List` variable passes a copy of the reference, and both references point at the same object, so a change to the object’s contents is visible on both sides.',
          },
        ],
        takeaways: [
          'Java is pass-by-value only: an object passes a copy of the reference, so the contents can change but the object cannot be replaced.',
          'Overloading looks at the parameter list, never the return type; resolution runs exact → widening → boxing → varargs.',
          'Return an empty collection rather than `null`, and the caller is spared one check.',
        ],
      },
      {
        id: 'jv-arrays',
        title: 'Arrays and Varargs',
        lead: 'Arrays are Java’s only fixed-length container and the foundation beneath every collection. Understand their bounds and copy semantics, and you can explain why collections have to grow.',
        blocks: [
          {
            t: 'p',
            text: 'An array’s length is fixed at creation and cannot change afterwards; elements have default values (0 for numbers, false for booleans, null for references). The array itself is an object, and `length` is a field rather than a method — unlike `String.length()`.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Create, initialise and traverse one- and two-dimensional arrays correctly;',
              'Use the `Arrays` utility class to sort, search and copy;',
              'Know that varargs are an array underneath.',
            ],
          },
          { t: 'h', text: 'Creating and initialising' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 7-1 Three ways to write it',
            code: `import java.util.Arrays;

public class ArrayBasics {
    public static void main(String[] args) {
        int[] fixed = new int[3];            // [0, 0, 0]
        int[] literal = {90, 80, 70};         // assigned at the declaration
        String[] names = new String[] {"Ada", "Bob"};

        System.out.println(fixed.length);     // 3
        System.out.println(Arrays.toString(literal));

        fixed[0] = 1;
        // fixed[3] = 9;                      // ArrayIndexOutOfBoundsException
        System.out.println(names[1]);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Out of bounds is a runtime exception',
            text: 'The compiler does not check the index; `arr[arr.length]` throws `ArrayIndexOutOfBoundsException` only at runtime. Always traverse with `arr.length` or the enhanced for, never a hard-coded number.',
          },
          { t: 'h', text: 'A two-dimensional array is an “array of arrays”' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 7-2 A jagged two-dimensional array',
            code: `public class Matrix {
    public static void main(String[] args) {
        int[][] grid = new int[2][3];         // 2 rows, 3 columns, all zero
        grid[1][2] = 5;

        int[][] jagged = {{1}, {2, 3}, {4, 5, 6}};   // each row can have its own length
        for (int row = 0; row < jagged.length; row++) {
            for (int col = 0; col < jagged[row].length; col++) {
                System.out.print(jagged[row][col] + " ");
            }
            System.out.println();
        }

        System.out.println(grid.length + " x " + grid[0].length);
    }
}`,
          },
          { t: 'h', text: 'Copying: reference and contents' },
          {
            t: 'p',
            text: '`int[] b = a` copies only the reference; both variables point at the same array. For an independent copy use `Arrays.copyOf` or `clone()`; a shallow copy of a two-dimensional array copies only the outer array, and the inner ones are still shared.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 7-3 The trap of a shallow copy',
            code: `import java.util.Arrays;

public class ArrayCopy {
    public static void main(String[] args) {
        int[] a = {1, 2, 3};
        int[] alias = a;
        alias[0] = 99;
        System.out.println(a[0]);                 // 99: the same array

        int[] copy = Arrays.copyOf(a, a.length);
        copy[1] = 0;
        System.out.println(Arrays.toString(a));   // [99, 2, 3]

        int[][] grid = {{1, 2}, {3, 4}};
        int[][] shallow = grid.clone();
        shallow[0][0] = 7;
        System.out.println(grid[0][0]);           // 7: the inner arrays are shared
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Growing is “allocate + copy”',
            text: '`ArrayList`’s `grow()` does three things: allocate a larger array, call `System.arraycopy`, replace the reference. Understand that and you see why estimating the capacity saves repeated copying.',
          },
          { t: 'h', text: 'The Arrays utility class' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 7-4 Sorting, searching, comparing',
            code: `import java.util.Arrays;

public class ArraysTool {
    public static void main(String[] args) {
        int[] scores = {88, 92, 70, 92};

        Arrays.sort(scores);                        // in place, ascending
        System.out.println(Arrays.toString(scores));

        int index = Arrays.binarySearch(scores, 88); // the array must be sorted first
        System.out.println("88 is at " + index);

        int[] padded = Arrays.copyOf(scores, 6);     // pads with 0
        System.out.println(Arrays.toString(padded));

        System.out.println(Arrays.equals(scores, new int[] {70, 88, 92, 92}));  // true
        Arrays.fill(padded, 1);
        System.out.println(Arrays.toString(padded));
    }
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Sorting object arrays needs a Comparator',
            text: '`Arrays.sort(objects)` requires the elements to implement `Comparable`; otherwise use `Arrays.sort(objs, comparator)`. Primitive arrays only sort in their natural order.',
          },
          { t: 'h', text: 'Varargs' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 7-5 `int...` is just `int[]`',
            code: `import java.util.Arrays;

public class Varargs {
    static int sum(int... values) {          // this is an int[] after compilation
        int total = 0;
        for (int value : values) {
            total += value;
        }
        return total;
    }

    public static void main(String[] args) {
        System.out.println(sum());                 // 0
        System.out.println(sum(1, 2, 3));           // 6
        System.out.println(sum(new int[] {4, 5})); // an array can be passed directly

        // Varargs must be the last parameter
        // static void bad(int... xs, String name) {}
        System.out.println(Arrays.toString(args));
    }
}`,
          },
          {
            t: 'p',
            text: 'Varargs are convenient but cost two things: each call may allocate a new array, and parameter validation weakens (passing zero arguments is legal). When the parameters really are fixed, do not turn them into varargs just to look flexible.',
          },
          { t: 'h', text: 'Exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 7-1: write `max(int[] values)` that throws `IllegalArgumentException` on an empty array.',
              'Exercise 7-2: transpose a two-dimensional array (3×2 → 2×3) without modifying the original.',
              'Exercise 7-3: use `Arrays.sort` with a `Comparator` to sort an array of strings by length.',
              'Exercise 7-4: write `concat(int[] a, int[] b)` that returns a new array and leaves its arguments untouched.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 7-2 reference answer',
            text: 'Allocate `new int[cols][rows]` first, then run a double loop assigning `result[c][r] = grid[r][c]`. Read the row and column counts from the original array; do not assume it is square.',
          },
        ],
        takeaways: [
          'Arrays are fixed-length and an out-of-bounds index is a runtime exception; `length` is a field.',
          '`b = a` copies the reference; for an independent copy use `Arrays.copyOf`, and for a two-dimensional array a deep copy.',
          '`int...` is an `int[]` after compilation and must be the last parameter.',
        ],
      },
      {
        id: 'jv-classes',
        title: 'Classes and Objects',
        lead: 'A class is Java’s unit of organisation. Constructors, `this`, access control and immutability are the four things that decide whether an object can be used wrongly.',
        blocks: [
          {
            t: 'p',
            text: 'A class is fields (state) plus methods (behaviour). Objects come into being with `new`, and the constructor is responsible for bringing one into a legal state; a constructor carries the class name and has no return type.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write constructors, overload them, and use `this` to tell same-named parameters apart;',
              'Keep invariants with `private` fields plus methods;',
              'Write a genuinely immutable class, and know why it is thread-safe.',
            ],
          },
          { t: 'h', text: 'A first complete class' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 8-1 An account with invariants',
            code: `public class Account {
    private final String owner;
    private long balanceInCents;

    public Account(String owner) {
        this(owner, 0L);                  // delegates to the other constructor; must be the first line
    }

    public Account(String owner, long balanceInCents) {
        if (owner == null || owner.isBlank()) {
            throw new IllegalArgumentException("owner must not be blank");
        }
        if (balanceInCents < 0) {
            throw new IllegalArgumentException("opening balance must not be negative");
        }
        this.owner = owner;
        this.balanceInCents = balanceInCents;
    }

    public void deposit(long cents) {
        if (cents <= 0) throw new IllegalArgumentException("a deposit must be positive");
        balanceInCents += cents;
    }

    public void withdraw(long cents) {
        if (cents <= 0 || cents > balanceInCents) {
            throw new IllegalArgumentException("invalid amount, or insufficient funds");
        }
        balanceInCents -= cents;
    }

    public long getBalanceInCents() {
        return balanceInCents;
    }

    public String getOwner() {
        return owner;
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'The constructor is the only entrance',
            text: 'Put every check in the constructor and in the mutating methods, and the object can never reach an illegal state. That is far more reliable than asking “is the balance negative?” at each call site.',
          },
          { t: 'h', text: 'Access control' },
          {
            t: 'table',
            head: ['Modifier', 'Visible to', 'When to use it'],
            rows: [
              ['`private`', 'This class', 'Fields, by default; internal implementation'],
              [
                'Package-private (no modifier)',
                'Same package',
                'Helper classes that collaborate inside a package',
              ],
              ['`protected`', 'Same package plus subclasses', 'Hooks designed for inheritance'],
              ['`public`', 'Everyone', 'The outward API; change it carefully'],
            ],
          },
          {
            t: 'p',
            text: 'Fields are always `private`; expose behaviour through methods. Not for the sake of the word “encapsulation”, but because a method can validate, can change its implementation and can grow logging later — while changing a public field breaks every caller at once.',
          },
          { t: 'h', text: 'Immutable classes' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 8-2 A genuinely immutable class',
            code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public final class Card {                 // final: no subclass may redefine the behaviour
    private final String front;
    private final String back;
    private final List<String> tags;      // a collection field must resist mutation from outside

    public Card(String front, String back, List<String> tags) {
        this.front = front;
        this.back = back;
        this.tags = List.copyOf(tags);    // defensive copy
    }

    public String getFront() { return front; }
    public String getBack() { return back; }

    public List<String> getTags() {
        return tags;                      // what List.copyOf returns is already unmodifiable
    }

    @Override
    public String toString() {
        return "Card{" + front + " -> " + back + ", tags=" + tags + "}";
    }
}`,
          },
          {
            t: 'list',
            items: [
              'The class is `final`, and every field is `final` and `private`;',
              'Any mutable constructor argument gets a **defensive copy**;',
              'No setters at all; a collection comes back as an immutable view or a copy.',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Immutable means thread-safe for free',
            text: 'No mutable state means no concurrent modification. That is exactly why `String`, `LocalDate` and `BigDecimal` are immutable.',
          },
          { t: 'h', text: 'Static members' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 8-3 Utility methods and constants',
            code: `public final class Durations {
    public static final int SECONDS_PER_MINUTE = 60;   // a constant: static final
    private static int calls = 0;                      // class-level state; use it sparingly

    private Durations() {}                             // no instances allowed

    public static String format(int seconds) {
        calls++;
        int minutes = seconds / SECONDS_PER_MINUTE;
        return minutes + "m" + (seconds % SECONDS_PER_MINUTE) + "s";
    }

    public static int calls() { return calls; }
}`,
          },
          {
            t: 'p',
            text: 'A `static` method belongs to the class rather than to an instance; a `static` field is shared by every instance. For a utility class the usual move is a `private` constructor that forbids instantiation.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 8-1: write a `Temperature` class whose field is degrees Celsius, rejecting anything below -273.15 at construction time.',
              'Exercise 8-2: give `Card` a static factory `Card.of(front, back)` with an empty tag list.',
              'Exercise 8-3: explain why `Account.owner` is `final` and the balance is not.',
              'Exercise 8-4: turn a piece of “public field plus direct assignment” code into private fields plus methods.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 8-3, answered',
            text: '`owner` must not change once the account exists, and `final` makes the compiler enforce that. The balance has to change, but only inside methods that validate first.',
          },
        ],
        takeaways: [
          'The constructor brings an object into a legal state, so the checks live in one place.',
          'Fields private, behaviour through methods; a public field breaks every caller the moment it changes.',
          'Immutable class = `final` class + `final` fields + defensive copies + no setters.',
        ],
      },
      {
        id: 'jv-inheritance',
        title: 'Inheritance, Polymorphism and the Object Contract',
        lead: 'Inheritance lets a subclass stand in for its parent, at the price of tight coupling. This chapter covers `super`, the overriding rules, and why `equals` and `hashCode` must come as a pair.',
        blocks: [
          {
            t: 'p',
            text: 'Inheritance expresses “is a”. A subclass automatically owns the visible members of its parent and may override methods to change behaviour; the call site picks the version to run from the object’s actual type, and that is polymorphism.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Use `super` and `@Override` correctly;',
              'State the difference between overriding and overloading;',
              'Implement `equals`, `hashCode` and `toString` that honour their contracts.',
            ],
          },
          { t: 'h', text: 'Inheritance and overriding' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 9-1 A template method',
            code: `abstract class Exporter {
    public final String export(String[][] rows) {
        StringBuilder out = new StringBuilder(header(rows[0]));
        for (String[] row : rows) {
            out.append('\\n').append(line(row));
        }
        return out.toString();
    }

    protected abstract String header(String[] first);

    protected abstract String line(String[] row);
}

class CsvExporter extends Exporter {
    @Override
    protected String header(String[] first) {
        return String.join(",", first);
    }

    @Override
    protected String line(String[] row) {
        return String.join(",", row);
    }
}

public class ExportDemo {
    public static void main(String[] args) {
        Exporter exporter = new CsvExporter();
        System.out.println(exporter.export(new String[][] {{"name", "score"}, {"Ada", "92"}}));
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'A `final` method is a step nobody may change',
            text: '`export` is `final`, so a subclass can only fill in `header` and `line`; the skeleton of the algorithm cannot move. That is the practical form of the template method.',
          },
          { t: 'h', text: 'Polymorphism: type at compile time, object at run time' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 9-2 One array holding different subclasses',
            code: `import java.util.List;

abstract class Shape {
    abstract double area();
}

class Circle extends Shape {
    private final double r;
    Circle(double r) { this.r = r; }
    @Override double area() { return Math.PI * r * r; }
}

class Rect extends Shape {
    private final double w, h;
    Rect(double w, double h) { this.w = w; this.h = h; }
    @Override double area() { return w * h; }
}

public class Polymorphism {
    public static void main(String[] args) {
        List<Shape> shapes = List.of(new Circle(1), new Rect(2, 3));
        for (Shape shape : shapes) {
            System.out.printf("%.2f%n", shape.area());   // dispatched on the actual type
        }
    }
}`,
          },
          { t: 'h', text: 'The overriding rules' },
          {
            t: 'table',
            head: ['Rule', 'What it means'],
            rows: [
              ['Same signature', 'Method name and parameter list must match'],
              ['Covariant return type', 'May be a subtype of the parent’s return type'],
              ['Cannot narrow visibility', 'A `public` parent method cannot become `protected`'],
              ['Cannot throw wider checked exceptions', 'The same or narrower only'],
              [
                '`static`/`private`/`final` cannot be overridden',
                '`static` hides, it does not override',
              ],
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Always write `@Override`',
            text: 'It turns a mistyped parameter list into a compile error. Without it you get a method that looks like an override but is really a new method, and the behaviour makes no sense.',
          },
          { t: 'h', text: 'The three Object contracts' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 9-3 equals / hashCode / toString',
            code: `import java.util.Objects;

public final class Point {
    private final int x;
    private final int y;

    public Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) return true;
        if (!(other instanceof Point point)) return false;   // pattern matching
        return x == point.x && y == point.y;
    }

    @Override
    public int hashCode() {
        return Objects.hash(x, y);
    }

    @Override
    public String toString() {
        return "Point(" + x + ", " + y + ")";
    }
}`,
          },
          {
            t: 'p',
            text: 'The contract is this: two objects that are `equals` must have the same `hashCode`; the reverse is not required. Break it and an object “cannot find itself” inside a `HashSet` or as a `HashMap` key.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 9-4 What breaking the contract costs',
            code: `import java.util.HashSet;
import java.util.Set;

class BadPoint {
    final int x;
    BadPoint(int x) { this.x = x; }
    @Override public boolean equals(Object o) {
        return o instanceof BadPoint p && p.x == x;
    }
    // no hashCode override: two equal objects, two different hashes
}

public class Contract {
    public static void main(String[] args) {
        Set<BadPoint> set = new HashSet<>();
        set.add(new BadPoint(1));
        System.out.println(set.contains(new BadPoint(1)));   // false
    }
}`,
          },
          { t: 'h', text: 'When not to inherit' },
          {
            t: 'list',
            items: [
              'You only want to reuse a few methods: use composition and hold the object;',
              'The subclass wants none of the parent’s contract: the is-a relation was never true;',
              'The parent changes often: the subclass gets dragged along every time.',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Composition first',
            text: 'Inheritance binds at compile time and couples tightly; composition is replaceable at run time. Unless the relation really is is-a and you need polymorphism, storing the object in a field is safer.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 9-1: write `Animal` (with an abstract `speak`) plus `Dog` and `Cat`, and call them polymorphically through one array.',
              'Exercise 9-2: give `Point` an `equals` and verify that a `HashSet` de-duplicates it.',
              'Exercise 9-3: explain why a subclass cannot turn an overridden `public` method into `protected`.',
              'Exercise 9-4: rewrite a piece of inheritance as composition and say what improved.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 9-3, answered',
            text: 'That would break the Liskov substitution principle: a caller holding the parent reference calls a `public` method and cannot reach it. Visibility may widen, never narrow.',
          },
        ],
        takeaways: [
          '`@Override` always; an override may not narrow visibility or throw wider checked exceptions.',
          'Implement `equals` and `hashCode` together, or hash containers will not find your objects.',
          'Inherit only for a genuine is-a that needs polymorphism; otherwise compose.',
        ],
      },
      {
        id: 'jv-interfaces',
        title: 'Interfaces, Abstract Classes and Default Methods',
        lead: 'An interface says what something can do; an abstract class says what half of something is. Choose wrong and the hierarchy gets harder to change every year.',
        blocks: [
          {
            t: 'p',
            text: 'An interface only describes a capability, and one class may implement several. An abstract class is an incomplete class: single inheritance only, but it can hold fields and constructors. Since Java 8, interfaces may carry default and static methods too.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write code against an interface so the implementation stays replaceable;',
              'Extend an interface with default methods without breaking its implementors;',
              'Decide between an interface and an abstract class.',
            ],
          },
          { t: 'h', text: 'Programming to an interface' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 10-1 One interface, two implementations',
            code: `interface Store {
    void save(String key, String value);
    String load(String key);
}

class MemoryStore implements Store {
    private final java.util.Map<String, String> data = new java.util.HashMap<>();

    @Override public void save(String key, String value) { data.put(key, value); }
    @Override public String load(String key) { return data.get(key); }
}

class NullStore implements Store {
    @Override public void save(String key, String value) { }
    @Override public String load(String key) { return null; }
}

public class StoreDemo {
    public static void main(String[] args) {
        Store store = new MemoryStore();
        store.save("a", "1");
        System.out.println(store.load("a"));

        Store disabled = new NullStore();          // a do-nothing implementation, common in tests
        System.out.println(disabled.load("a"));
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'The caller depends on the interface alone',
            text: 'Business code names `Store`, never `MemoryStore`. Swapping the implementation is one line in a constructor, and a test can inject a fake with no database at all.',
          },
          { t: 'h', text: 'Default methods' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 10-2 Adding a method without breaking implementations',
            code: `interface Greeter {
    String name();

    default String greet() {
        return "Hello, " + name() + "!";
    }

    static Greeter of(String name) {
        return () -> name;                 // a functional interface: exactly one abstract method
    }
}

public class Greeting {
    public static void main(String[] args) {
        Greeter g = Greeter.of("Ada");
        System.out.println(g.greet());
    }
}`,
          },
          {
            t: 'p',
            text: 'A default method exists to extend an interface backwards-compatibly: old implementations gain the new behaviour untouched. The cost is that interfaces start carrying logic, the line between interface and implementation blurs, and it becomes easy to treat them as a drawer of utility methods.',
          },
          { t: 'h', text: 'Abstract classes: shared state and skeleton' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 10-3 An abstract class holding common state',
            code: `abstract class Job {
    private final String name;              // an interface cannot have instance fields
    private int runs;

    protected Job(String name) {
        this.name = name;
    }

    public final void execute() {
        runs++;
        run();
    }

    protected abstract void run();

    public int runs() { return runs; }
    public String name() { return name; }
}

class PrintJob extends Job {
    PrintJob() { super("print"); }
    @Override protected void run() { System.out.println("print once"); }
}`,
          },
          { t: 'h', text: 'How to choose' },
          {
            t: 'table',
            head: ['Need', 'Interface', 'Abstract class'],
            rows: [
              ['Several unrelated classes share a capability', 'Yes', 'No (single inheritance)'],
              ['Instance fields and a constructor', 'No', 'Yes'],
              ['A template flow', 'Awkward', 'Yes, and more natural'],
              [
                'Add methods later without breaking implementors',
                'Yes, default methods',
                'Yes, a concrete method',
              ],
              ['Express “is a”', 'Workable', 'A better fit'],
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Unsure? Take the interface',
            text: 'An interface does not consume the single inheritance slot and is easier to test. Introduce an abstract class only when you genuinely need to share state.',
          },
          { t: 'h', text: 'Functional interfaces' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 10-4 Write your own, or use the built-in ones',
            code: `import java.util.function.Function;

@FunctionalInterface
interface Validator<T> {
    boolean test(T value);

    default Validator<T> and(Validator<T> other) {
        return value -> this.test(value) && other.test(value);
    }
}

public class Validators {
    public static void main(String[] args) {
        Validator<String> notBlank = s -> !s.isBlank();
        Validator<String> shortEnough = s -> s.length() <= 20;

        System.out.println(notBlank.and(shortEnough).test("  "));
        System.out.println(notBlank.and(shortEnough).test("Ada"));

        Function<String, Integer> length = String::length;
        System.out.println(length.apply("hello"));
    }
}`,
          },
          {
            t: 'p',
            text: '`@FunctionalInterface` makes the compiler check that there is exactly one abstract method; add a second and the build fails. `String::length` is a method reference, equivalent to `s -> s.length()`.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 10-1: define a `Notifier` interface and implement `ConsoleNotifier` and `CollectingNotifier`.',
              'Exercise 10-2: add a default method `saveAll(Map)` to `Store` that loops over `save`.',
              'Exercise 10-3: write an abstract class `Report` whose subclasses implement only “fetch” and “render”.',
              'Exercise 10-4: explain why adding a default method to the interface beats writing it in each implementation.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 10-4, answered',
            text: 'A default method gives every implementation the new behaviour at once, without touching existing code. Writing it per class leaves several copies of logic that drift apart, and each fix misses one of them.',
          },
        ],
        takeaways: [
          'An interface describes capability and allows several implementations; an abstract class can hold state but allows one parent.',
          'Default methods extend an interface backwards-compatibly; they are not a toolbox.',
          'Callers depend on the interface, implementations stay swappable, and tests can inject fakes.',
        ],
      },
      {
        id: 'jv-records',
        title: 'Enums, Records and Immutable Design',
        lead: 'In Java, a fixed set of values is an enum; a carrier for a group of values is a record. Both write a large amount of boilerplate on your behalf.',
        blocks: [
          {
            t: 'p',
            text: 'An enum is not syntactic sugar for a bag of constants: it is a full class with fields, methods and constructors, whose instances are singletons that compare safely and work inside `switch`. A record is the shorthand for an immutable data carrier.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write enums that carry fields and methods, and know what `values()` and `valueOf` cost;',
              'Replace hand-written value objects with records;',
              'Understand the thread safety and cache friendliness that immutability brings.',
            ],
          },
          { t: 'h', text: 'Enums: constants that carry data' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 11-1 An enum inside a state machine',
            code: `public enum Status {
    DRAFT("draft", false),
    PUBLISHED("published", true),
    ARCHIVED("archived", false);

    private final String label;
    private final boolean visible;

    Status(String label, boolean visible) {
        this.label = label;
        this.visible = visible;
    }

    public String label() { return label; }
    public boolean visible() { return visible; }

    public boolean canEdit() {
        return this != ARCHIVED;
    }
}`,
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 11-2 Replacing magic strings with an enum',
            code: `public class StatusDemo {
    public static void main(String[] args) {
        Status status = Status.valueOf("PUBLISHED");
        System.out.println(status.label() + " " + status.visible());

        for (Status value : Status.values()) {          // every call copies the array
            System.out.println(value.ordinal() + " " + value.name());
        }

        switch (status) {
            case DRAFT -> System.out.println("editable");
            case PUBLISHED -> System.out.println("read-only");
            case ARCHIVED -> System.out.println("archived");
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not persist `ordinal()`',
            text: 'It follows declaration order, so reordering the constants or inserting one turns every number already stored in a database into nonsense. Persist `name()` instead, and handle unknown values explicitly.',
          },
          { t: 'h', text: 'Records: a value object in one line' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 11-3 The same thing written twice',
            code: `// by hand: 40 lines
final class PointManual {
    private final int x;
    private final int y;
    PointManual(int x, int y) { this.x = x; this.y = y; }
    int x() { return x; }
    int y() { return y; }
    @Override public boolean equals(Object o) {
        return o instanceof PointManual p && p.x == x && p.y == y;
    }
    @Override public int hashCode() { return 31 * x + y; }
    @Override public String toString() { return "PointManual[x=" + x + ", y=" + y + "]"; }
}

// record: one line
record Point(int x, int y) { }`,
          },
          {
            t: 'p',
            text: 'A record generates the all-arguments constructor, the accessor `x()`, `equals`, `hashCode` and `toString`. Its fields are `private final` and there are no setters — it is a value, not a mutable entity.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 11-4 Validation in a compact constructor',
            code: `public record Range(int low, int high) {
    public Range {
        if (low > high) {
            throw new IllegalArgumentException("low must not exceed high: " + low + " > " + high);
        }
    }

    public int span() {
        return high - low;
    }

    public static Range of(int low, int high) {
        return new Range(low, high);
    }

    public static void main(String[] args) {
        Range range = Range.of(3, 9);
        System.out.println(range.span());      // 6
        System.out.println(range);             // Range[low=3, high=9]
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'A compact constructor has no parameter list',
            text: 'Inside `public Range { ... }` you may assign to the parameters directly (that value initialises the fields), and the checks written there run on every construction path.',
          },
          { t: 'h', text: 'What a record cannot do' },
          {
            t: 'list',
            items: [
              'It cannot be extended (it is implicitly `final`), and it cannot extend another class;',
              'Its fields are immutable; when you need mutable state, use an ordinary class;',
              'It may have static fields, static methods and instance methods, but no extra instance fields;',
              'It implements `equals`/`hashCode`, so it works directly as a `HashMap` key.',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 11-5 A record as a collection key',
            code: `import java.util.HashMap;
import java.util.Map;

public class RecordKey {
    record Coord(int x, int y) { }

    public static void main(String[] args) {
        Map<Coord, String> labels = new HashMap<>();
        labels.put(new Coord(1, 2), "origin");
        System.out.println(labels.get(new Coord(1, 2)));   // origin
    }
}`,
          },
          { t: 'h', text: 'What immutability buys you' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**Thread safety**: no mutable state, so no locking;',
              '**Cacheability**: the value never changes, so its hash never changes;',
              '**Easy reasoning**: an object you hand out cannot be quietly changed by someone else;',
              '**Usable as a key**: `equals`/`hashCode` are stable.',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'When to reach for a record',
            text: 'When a group of values travels together, use a record: coordinates, an amount range, an API response body, a configuration snapshot. Use an ordinary class when identity and lifecycle matter — connections, cache entries, mutable entities.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 11-1: write an enum `Plan` (FREE/PRO/TEAM) with price and quota fields and an `isPaid()`.',
              'Exercise 11-2: model `Money(long cents, String currency)` as a record and reject a blank currency in the constructor.',
              'Exercise 11-3: explain why an enum should never be persisted by `ordinal()`.',
              'Exercise 11-4: turn the `Point` from chapter 9 into a record and confirm that `HashSet` still de-duplicates.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 11-2, answered',
            text: '`public Money { if (currency == null || currency.isBlank()) throw ...; cents = Math.max(0, cents); }`. Note that a compact constructor must not write `this.cents = ...` again.',
          },
        ],
        takeaways: [
          'An enum is a full class with values and methods; persist `name()`, never `ordinal()`.',
          'A record generates the constructor, the accessors and three Object methods, which makes it a natural value object.',
          'Immutability brings thread safety, cacheability and usable keys.',
        ],
      },
      {
        id: 'jv-exceptions',
        title: 'Exceptions and Closing Resources',
        lead: 'Java splits exceptions into checked and unchecked. Where you draw that line decides whether the compiler forces callers to react, and whether your API is pleasant to use.',
        blocks: [
          {
            t: 'p',
            text: 'Under `Throwable` sit `Error` (a JVM-level problem, not to be caught) and `Exception`. `Exception` divides again into checked (which must be handled) and runtime exceptions (which need not be). Choosing between them is an API design decision.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Tell checked from runtime exceptions and know when each applies;',
              'Guarantee that resources are released with try-with-resources;',
              'Keep the exception chain instead of swallowing the root cause.',
            ],
          },
          { t: 'h', text: 'The two families' },
          {
            t: 'table',
            head: ['Kind', 'Examples', 'Compiler demands', 'Use it when'],
            rows: [
              [
                'Checked `Exception`',
                '`IOException`, `SQLException`',
                'Catch or declare',
                'The caller can plausibly recover',
              ],
              [
                'Runtime `RuntimeException`',
                '`IllegalArgumentException`, `NullPointerException`',
                'Nothing',
                'Bad arguments, illegal state',
              ],
              ['`Error`', '`OutOfMemoryError`', 'Nothing', 'Do not catch it; let the process die'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 12-1 Handling a checked exception',
            code: `import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public class ReadFile {
    static String readOrEmpty(Path path) {
        try {
            return Files.readString(path);
        } catch (IOException e) {
            return "";
        }
    }

    static String readOrThrow(Path path) throws IOException {
        return Files.readString(path);        // declared, so the caller deals with it
    }

    public static void main(String[] args) {
        System.out.println(readOrEmpty(Path.of("missing.txt")).isEmpty());
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not turn every exception into a runtime one',
            text: '“Wrap it in a RuntimeException” looks convenient and deletes the information that this failure must be handled. Either let the caller handle it, or translate it at the boundary into a domain exception that keeps the cause.',
          },
          { t: 'h', text: 'try-with-resources' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 12-2 Automatic close',
            code: `import java.io.BufferedReader;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public class Resources {
    static int countLines(Path path) throws IOException {
        int lines = 0;
        try (BufferedReader reader = Files.newBufferedReader(path)) {
            while (reader.readLine() != null) {
                lines++;
            }
        }                                    // closed automatically, even when an exception escapes
        return lines;
    }

    public static void main(String[] args) throws IOException {
        Path file = Path.of("demo.txt");
        Files.writeString(file, "a\\nb\\nc\\n");
        System.out.println(countLines(file));
    }
}`,
          },
          {
            t: 'p',
            text: 'Anything that implements `AutoCloseable` may go into the parentheses of a try. Several resources close in the reverse of the order they opened, and a failure during close is attached to the primary exception as a suppressed exception instead of replacing the original error.',
          },
          { t: 'h', text: 'Custom exceptions and the exception chain' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 12-3 One exception per layer',
            code: `class StorageException extends Exception {
    StorageException(String message, Throwable cause) {
        super(message, cause);
    }
}

class ConfigLoader {
    String load(String path) throws StorageException {
        try {
            return java.nio.file.Files.readString(java.nio.file.Path.of(path));
        } catch (java.io.IOException e) {
            throw new StorageException("failed to read the configuration: " + path, e);   // keep the root cause
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'The `cause` is not optional',
            text: 'Pass the original exception into the constructor and the stack trace shows both the direct cause and the root cause. Drop the cause and you see only the outermost layer, which amounts to throwing the evidence away.',
          },
          { t: 'h', text: 'When not to throw' },
          {
            t: 'list',
            items: [
              'An ordinary business branch — not found is simply empty — belongs in the return value;',
              'Control flow inside a loop: building an exception fills in a stack trace, and that is expensive;',
              'Input you could check up front: validate it, then run.',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 12-4 Exceptions are not control flow',
            code: `import java.util.List;

public class AvoidExceptions {
    static int indexOf(List<String> names, String target) {
        // do not do: try { return names.indexOf(target); } catch ... 
        for (int i = 0; i < names.size(); i++) {
            if (names.get(i).equals(target)) return i;
        }
        return -1;                            // contract: -1 means not found
    }

    public static void main(String[] args) {
        System.out.println(indexOf(List.of("a", "b"), "b"));
    }
}`,
          },
          { t: 'h', text: 'The limits of finally' },
          {
            t: 'p',
            text: '`finally` always runs, unless the JVM exits. But never `return` or throw from `finally` — that replaces the value or the exception coming out of `try` and makes the real problem invisible.',
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'No business logic in `finally`',
            text: 'It exists to release resources. `try-with-resources` already covers most cases; a hand-written `finally` is where things get forgotten.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 12-1: write `parseIntOr(String s, int fallback)` that returns the fallback on invalid input.',
              'Exercise 12-2: define `ValidationException`, throw it when a parameter check fails, and keep the original `NumberFormatException` as the cause.',
              'Exercise 12-3: read a file with try-with-resources and count its lines, making sure it closes even on failure.',
              'Exercise 12-4: explain why a `return` inside `finally` swallows the exception.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 12-4, answered',
            text: 'A `return` in `finally` replaces the method’s return value and discards the exception that was propagating, so the caller sees a normal return while the failure disappears.',
          },
        ],
        takeaways: [
          'Checked exceptions are for cases the caller can recover from; everything else is a runtime exception.',
          'If it implements `AutoCloseable`, use try-with-resources rather than a hand-written `finally`.',
          'A custom exception must carry its cause, and `finally` must not `return`.',
        ],
      },
      {
        id: 'jv-collections',
        title: 'The Collection Framework',
        lead: 'The gap between ArrayList and LinkedList is not “which is faster” but “how you use it”. Choose the wrong structure and the complexity jumps an order of magnitude.',
        blocks: [
          {
            t: 'p',
            text: 'Collections come in three families: `List` (ordered, duplicates allowed), `Set` (no duplicates) and `Map` (key to value). Each interface has several implementations, and they differ in backing structure and complexity.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Choose an implementation from the access pattern rather than from habit;',
              'Simplify code with `Map.getOrDefault` and `computeIfAbsent`;',
              'Know why a `HashMap` key must override `equals`/`hashCode`.',
            ],
          },
          { t: 'h', text: 'Three kinds of List' },
          {
            t: 'table',
            head: [
              'Implementation',
              'Backing structure',
              'Random access',
              'Insert or delete at the head',
              'Fits',
            ],
            rows: [
              ['`ArrayList`', 'Dynamic array', 'O(1)', 'O(n)', 'Almost every situation'],
              [
                '`LinkedList`',
                'Doubly linked list',
                'O(n)',
                'O(1)',
                'Constant head and tail traffic, doubling as a queue',
              ],
              [
                '`CopyOnWriteArrayList`',
                'Copy on write',
                'O(1)',
                'O(n)',
                'Listener lists read often and written almost never',
              ],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 13-1 What growing an ArrayList costs',
            code: `import java.util.ArrayList;
import java.util.List;

public class ListGrowth {
    public static void main(String[] args) {
        List<Integer> slow = new ArrayList<>();       // default capacity 10, so it grows again and again
        long start = System.nanoTime();
        for (int i = 0; i < 200_000; i++) slow.add(i);
        System.out.println("default capacity: " + (System.nanoTime() - start) / 1_000_000 + "ms");

        List<Integer> fast = new ArrayList<>(200_000); // capacity estimated up front, allocated once
        start = System.nanoTime();
        for (int i = 0; i < 200_000; i++) fast.add(i);
        System.out.println("estimated capacity: " + (System.nanoTime() - start) / 1_000_000 + "ms");
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Pass the capacity when you can estimate it',
            text: 'Growth means allocating a bigger array and copying every element, and a 1.5× step means roughly twice the total elements copied. When you know the approximate size, `new ArrayList<>(n)` costs almost nothing.',
          },
          { t: 'h', text: 'Choosing among Set and Map' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 13-2 HashSet / TreeSet / LinkedHashSet',
            code: `import java.util.LinkedHashSet;
import java.util.Set;
import java.util.TreeSet;

public class Sets {
    public static void main(String[] args) {
        Set<String> hash = Set.of("b", "a", "c");            // immutable, order not guaranteed
        Set<String> linked = new LinkedHashSet<>(java.util.List.of("b", "a", "c"));
        Set<String> tree = new TreeSet<>(java.util.List.of("b", "a", "c"));

        System.out.println(hash);
        System.out.println(linked);      // [b, a, c]: insertion order
        System.out.println(tree);        // [a, b, c]: natural order
    }
}`,
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 13-3 Three everyday Map tricks',
            code: `import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class MapTips {
    public static void main(String[] args) {
        Map<String, Integer> counts = new HashMap<>();
        for (String word : List.of("a", "b", "a")) {
            counts.merge(word, 1, Integer::sum);              // counting in one line
        }

        Map<String, List<String>> groups = new HashMap<>();
        for (String name : List.of("Ada", "Bob", "Cara")) {
            groups.computeIfAbsent(name.substring(0, 1), k -> new ArrayList<>()).add(name);
        }

        System.out.println(counts.getOrDefault("c", 0));      // 0
        System.out.println(groups.get("A"));
    }
}`,
          },
          {
            t: 'p',
            text: '`merge` is for accumulate-or-combine, `computeIfAbsent` is for grouping and indexing. Both save a lookup compared with `if (map.containsKey(...))`, and neither lets you forget the empty branch.',
          },
          { t: 'h', text: 'Immutable collections and views' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 13-4 `List.of` versus `unmodifiableList`',
            code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Immutable {
    public static void main(String[] args) {
        List<String> fixed = List.of("a", "b");     // immutable; elements may not be null
        // fixed.add("c");                          // UnsupportedOperationException

        List<String> mutable = new ArrayList<>(List.of("a"));
        List<String> view = Collections.unmodifiableList(mutable);
        mutable.add("b");                            // mutate the original and the view changes with it
        System.out.println(view);                    // [a, b]
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`unmodifiableList` is a view, not a snapshot',
            text: 'It forbids modification through that reference only; the original collection stays mutable. For a real snapshot use `List.copyOf(mutable)`.',
          },
          { t: 'h', text: 'Removing while iterating' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 13-5 Removing elements correctly',
            code: `import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

public class RemoveWhileIterating {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>(List.of("a", "bb", "c"));

        // way one: removeIf (the preferred one)
        names.removeIf(name -> name.length() > 1);
        System.out.println(names);                  // [a, c]

        // way two: an explicit iterator
        List<String> other = new ArrayList<>(List.of("x", "yy", "z"));
        Iterator<String> it = other.iterator();
        while (it.hasNext()) {
            if (it.next().length() > 1) it.remove();
        }
        System.out.println(other);
    }
}`,
          },
          {
            t: 'p',
            text: 'Deleting from an enhanced for loop throws `ConcurrentModificationException` (fail-fast). Use `removeIf`, or an iterator, or collect the keepers first and remove afterwards.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 13-1: count word frequencies in a paragraph and print the top three, with `Map.merge`.',
              'Exercise 13-2: group students by first letter with `computeIfAbsent`.',
              'Exercise 13-3: time 100 000 head insertions into an `ArrayList` and into a `LinkedList`.',
              'Exercise 13-4: explain why a `HashMap` key must implement `hashCode` correctly.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 13-3, answered',
            text: 'Inserting at the head of an `ArrayList` is O(n), so 100 000 insertions move roughly five billion elements; `LinkedList` does it in O(1). The difference is usually several orders of magnitude — but `LinkedList` random access is slow, so do not generalise.',
          },
        ],
        takeaways: [
          'ArrayList by default; LinkedList only for constant head and tail traffic; CopyOnWrite when reads vastly outnumber writes.',
          'Pass an estimated capacity to ArrayList and HashMap.',
          'Remove with `removeIf` while iterating; `unmodifiableList` is a view, not a snapshot.',
        ],
      },
      {
        id: 'jv-generics',
        title: 'Generics and Type Erasure',
        lead: 'Generics let you catch type errors at compile time, but they exist only there — the runtime type information is erased. Understand that and every odd restriction explains itself.',
        blocks: [
          {
            t: 'p',
            text: '`List<String>` and `List<Integer>` are the same class at run time: `List`. The compiler inserts casts so that what you take out is a `String`, but the JVM cannot see the type argument, which is why `new T[]` and `instanceof List<String>` do not compile.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write generic classes and generic methods with correct bounds;',
              'Tell `? extends T` from `? super T` by purpose;',
              'Explain the four restrictions that erasure imposes.',
            ],
          },
          { t: 'h', text: 'Generic classes and methods' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 14-1 A type-safe container',
            code: `import java.util.ArrayList;
import java.util.List;

public class Box<T> {
    private final List<T> items = new ArrayList<>();

    public void add(T item) { items.add(item); }

    public T first() {
        if (items.isEmpty()) throw new IllegalStateException("the box is empty");
        return items.get(0);
    }

    public static <U extends Comparable<U>> U max(List<U> values) {
        U best = values.get(0);
        for (U value : values) {
            if (value.compareTo(best) > 0) best = value;
        }
        return best;
    }

    public static void main(String[] args) {
        Box<String> box = new Box<>();
        box.add("a");
        System.out.println(box.first());
        System.out.println(max(List.of(3, 9, 4)));
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`extends` here means an upper bound',
            text: '`<U extends Comparable<U>>` says that U must implement Comparable; it is not an inheritance relation. The bound decides which methods you may call.',
          },
          { t: 'h', text: 'Wildcards: PECS' },
          {
            t: 'p',
            text: 'One sentence carries it: **Producer extends, Consumer super**. If you only read out of the container — a producer — use `? extends T`; if you only write into it — a consumer — use `? super T`.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 14-2 What each wildcard is for',
            code: `import java.util.ArrayList;
import java.util.List;

public class Wildcards {
    static double sum(List<? extends Number> values) {   // read only
        double total = 0;
        for (Number value : values) total += value.doubleValue();
        return total;
    }

    static void addInts(List<? super Integer> target) {  // write only
        target.add(1);
        target.add(2);
    }

    public static void main(String[] args) {
        System.out.println(sum(List.of(1, 2.5, 3L)));

        List<Number> numbers = new ArrayList<>();
        addInts(numbers);
        System.out.println(numbers);
    }
}`,
          },
          {
            t: 'table',
            head: ['Form', 'Can read', 'Can write', 'Typical use'],
            rows: [
              ['`List<T>`', 'Yes', 'Yes', 'One exact type throughout'],
              [
                '`List<? extends T>`',
                'Yes, as a T',
                'No, except null',
                'Read-only aggregation and traversal',
              ],
              ['`List<? super T>`', 'Only as an Object', 'Yes, a T', 'Collecting results'],
              ['`List<?>`', 'Only as an Object', 'No', 'When the type does not matter'],
            ],
          },
          { t: 'h', text: 'Four consequences of erasure' },
          {
            t: 'list',
            ordered: true,
            items: [
              'No `new T[]`: the runtime does not know what T is, so use `Object[]` or pass in a `Class<T>`;',
              'No `instanceof List<String>`: you can only test for `List`;',
              'No overloading `f(List<String>)` against `f(List<Integer>)`: after erasure the signatures are identical;',
              'Static members cannot use the class’s type parameter.',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 14-3 Pass the Class in when you need the type',
            code: `import java.lang.reflect.Array;

public class ArrayFactory<T> {
    private final Class<T> type;

    public ArrayFactory(Class<T> type) {
        this.type = type;
    }

    @SuppressWarnings("unchecked")
    public T[] newArray(int size) {
        return (T[]) Array.newInstance(type, size);
    }

    public static void main(String[] args) {
        String[] names = new ArrayFactory<>(String.class).newArray(3);
        System.out.println(names.length);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`@SuppressWarnings` needs a stated reason',
            text: 'It means “I know this is unsafe, and I have checked why it holds here”. Put a comment on the method explaining what makes the invariant true; suppressing it for a whole class hides the real problems along with it.',
          },
          { t: 'h', text: 'Where generics meet inheritance' },
          {
            t: 'p',
            text: '`List<Integer>` is not a subtype of `List<Number>` — if it were, you could put a `Double` into it. That is exactly why wildcards exist. Arrays go the other way and are covariant, which is why `Object[] arr = new String[1]; arr[0] = 1;` throws `ArrayStoreException` at run time; generics stop it at compile time.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 14-1: write a generic `firstOrNull(List<T>)` that returns `null` for an empty list.',
              'Exercise 14-2: write `copy(List<? extends T> src, List<? super T> dst)`.',
              'Exercise 14-3: explain why `new T[]` is impossible inside `new ArrayList<T>()`, and give two alternatives.',
              'Exercise 14-4: show why a `List<Integer>` cannot be assigned to a `List<Number>`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 14-2, answered',
            text: 'That is exactly the signature of `Collections.copy`: the source is the producer (extends), the destination the consumer (super), and the transfer is safe only while both sides share a type.',
          },
        ],
        takeaways: [
          'Generics exist only at compile time; the runtime erases them.',
          'PECS: producer `extends`, consumer `super`.',
          'When you need the runtime type, pass `Class<T>` instead of forcing an unchecked cast.',
        ],
      },
      {
        id: 'jv-streams',
        title: 'Lambdas, Functional Interfaces and Streams',
        lead: 'A stream is not a collection but a pipeline: you declare what to do, not how. Used well it halves the code; used badly it makes debugging harder.',
        blocks: [
          {
            t: 'p',
            text: 'A lambda is shorthand for one function, and it can only be assigned to a functional interface. A stream breaks “walk, filter, transform, reduce” into a chain of calls; each step returns a new stream, and nothing actually runs until a terminal operation is reached.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write readable lambdas and method references;',
              'Do everyday data processing with `filter`/`map`/`sorted`/`collect`;',
              'Know when to give up on streams and go back to a plain loop.',
            ],
          },
          { t: 'h', text: 'Lambdas and method references' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 15-1 Three ways to write it',
            code: `import java.util.List;
import java.util.function.Function;
import java.util.function.Predicate;

public class Lambdas {
    public static void main(String[] args) {
        Predicate<String> blank = s -> s == null || s.isBlank();     // lambda
        Function<String, Integer> length = String::length;            // method reference
        Runnable task = () -> System.out.println("runs once");

        System.out.println(blank.test("  "));
        System.out.println(length.apply("hello"));
        task.run();

        List.of("a", "b").forEach(System.out::println);              // bound method reference
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Method references come in four shapes',
            text: '`String::length` (instance method, applied to the argument), `list::add` (a bound instance), `Integer::parseInt` (static method), `ArrayList::new` (constructor). If a method reference fits, do not write `x -> f(x)`.',
          },
          { t: 'h', text: 'The four stages of a stream' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 15-2 filter / map / sorted / collect',
            code: `import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

record Student(String name, int score) { }

public class Pipeline {
    public static void main(String[] args) {
        List<Student> students = List.of(
            new Student("Ada", 92),
            new Student("Bob", 78),
            new Student("Cara", 88)
        );

        List<String> top = students.stream()
            .filter(s -> s.score() >= 85)              // intermediate: lazy
            .sorted(Comparator.comparingInt(Student::score).reversed())
            .map(Student::name)
            .collect(Collectors.toList());             // terminal: triggers the run

        System.out.println(top);                       // [Ada, Cara]
    }
}`,
          },
          {
            t: 'p',
            text: 'Intermediate operations (`filter`/`map`/`sorted`/`distinct`/`limit`) only record intent; they never iterate. Terminal operations (`collect`/`forEach`/`count`/`reduce`/`anyMatch`) make exactly one pass over the elements.',
          },
          { t: 'h', text: 'Common reductions' },
          {
            t: 'table',
            head: ['Need', 'How to write it'],
            rows: [
              ['Count', '`stream.count()`'],
              ['Sum', '`stream.mapToInt(Student::score).sum()`'],
              ['Average', '`mapToInt(...).average().orElse(0)`'],
              ['Maximum', '`max(Comparator.naturalOrder())`'],
              ['Join', '`collect(Collectors.joining(", "))`'],
              ['Group', '`collect(Collectors.groupingBy(Student::name))`'],
              ['To a map', '`collect(Collectors.toMap(Student::name, Student::score))`'],
              ['Partition', '`collect(Collectors.partitioningBy(s -> s.score() >= 60))`'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 15-3 Grouping and statistics',
            code: `import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class Grouping {
    record Item(String category, int price) { }

    public static void main(String[] args) {
        List<Item> items = List.of(
            new Item("book", 40), new Item("book", 60), new Item("pen", 5)
        );

        Map<String, Long> countByCategory = items.stream()
            .collect(Collectors.groupingBy(Item::category, Collectors.counting()));

        Map<String, Integer> totalByCategory = items.stream()
            .collect(Collectors.groupingBy(Item::category, Collectors.summingInt(Item::price)));

        System.out.println(countByCategory);   // {pen=1, book=2}
        System.out.println(totalByCategory);   // {pen=5, book=100}
    }
}`,
          },
          { t: 'h', text: 'Laziness and side effects' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 15-4 Without a terminal operation nothing happens',
            code: `import java.util.List;

public class Laziness {
    public static void main(String[] args) {
        List<String> names = List.of("a", "bb", "ccc");

        names.stream().map(name -> {
            System.out.println("processing " + name);
            return name.length();
        });                                        // no output: no terminal operation

        long total = names.stream().mapToInt(String::length).sum();
        System.out.println(total);                 // 6: only now does it run
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not mutate outside state inside a stream',
            text: '`stream().forEach(list::add)` is neither parallel-safe nor correct. Build a new collection with `collect`; when you genuinely need a side effect (writing a file, sending a request), a plain for loop says so more clearly.',
          },
          { t: 'h', text: 'When not to use streams' },
          {
            t: 'list',
            items: [
              'You need `break`/`continue` or complicated control flow: a plain loop is more direct;',
              'You need the index: `IntStream.range` reads worse than a for loop;',
              'The chain runs past five steps: split it into named methods, or go back to a loop;',
              'Performance is extremely sensitive: streams allocate extra, so measure before deciding.',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Readability first',
            text: 'A stream earns its keep when the intent is obvious. A chain you have to read three times loses to a five-line loop.',
          },
          { t: 'h', text: 'Be careful with parallel streams' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 15-5 The cost of `parallelStream`',
            code: `import java.util.stream.IntStream;

public class Parallel {
    public static void main(String[] args) {
        long start = System.nanoTime();
        long sum = IntStream.rangeClosed(1, 10_000_000).parallel().asLongStream().sum();
        System.out.println(sum + " in " + (System.nanoTime() - start) / 1_000_000 + "ms");

        // small data, IO-bound work, shared state: parallel is often slower, or wrong
    }
}`,
          },
          {
            t: 'p',
            text: 'Parallel streams run on the common ForkJoinPool, so they compete with every other task in the process; ordering and thread safety are yours to guarantee. Unless the data is large and the work is pure computation, stay sequential.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 15-1: Take the top two scores with a stream, keeping only the names.',
              'Exercise 15-2: Group by category, sum the prices, and print each as `category: total`.',
              'Exercise 15-3: Explain why calling `stream().map(...)` on its own has no effect.',
              'Exercise 15-4: Rewrite a loop that uses `break` as a stream, and compare readability.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 15-2, one answer',
            text: '`items.stream().collect(groupingBy(Item::category, summingInt(Item::price))).entrySet().stream().map(e -> e.getKey() + ": " + e.getValue()).collect(joining(", "))`. Map order is not guaranteed; use a `TreeMap` when it matters.',
          },
        ],
        takeaways: [
          'A stream is a lazy pipeline; with no terminal operation it does nothing.',
          '`filter/map/sorted` are intermediate, and only `collect/count/reduce` set it running.',
          'For complicated control flow, indexes or side effects, a plain loop is clearer.',
        ],
      },
      {
        id: 'jv-optional',
        title: 'Optional and Handling Absence',
        lead: '`Optional` is not about abolishing null. It puts “this may be missing” into the method signature, so the caller has to deal with it.',
        blocks: [
          {
            t: 'p',
            text: '`NullPointerException` is the most common runtime exception in Java. `Optional<T>` is a box that either holds a value or is empty; it makes absence part of the type.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Handle missing values without branches, using `map`/`flatMap`/`orElse`;',
              'Know that `Optional` does not belong in fields, parameters or collections;',
              'Tell apart when `orElse` and `orElseGet` evaluate their argument.',
            ],
          },
          { t: 'h', text: 'Creating and consuming' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 16-1 Three ways to create one',
            code: `import java.util.Optional;

public class Create {
    public static void main(String[] args) {
        Optional<String> present = Optional.of("ada");
        Optional<String> nullable = Optional.ofNullable(null);
        Optional<String> empty = Optional.empty();

        System.out.println(present.isPresent() + " " + nullable.isPresent() + " " + empty.isEmpty());

        // Optional.of(null) throws NPE on purpose: when unsure, use ofNullable
        try {
            Optional.of(null);
        } catch (NullPointerException e) {
            System.out.println("of(null) throws NPE");
        }
    }
}`,
          },
          { t: 'h', text: 'Chaining' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 16-2 Pulling one field out of a nested structure',
            code: `import java.util.Optional;

public class Chaining {
    record Address(String city) { }
    record User(String name, Address address) { }

    static Optional<String> cityOf(User user) {
        return Optional.ofNullable(user)
            .map(User::address)
            .map(Address::city)
            .filter(city -> !city.isBlank());
    }

    public static void main(String[] args) {
        System.out.println(cityOf(new User("Ada", new Address("Beijing"))));
        System.out.println(cityOf(new User("Bob", null)));
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`map` short-circuits on empty',
            text: 'If any step along the chain is empty, the whole thing returns `Optional.empty()` and the later calls never run. So inside `.map(Address::city)` you need not worry that `address` is null.',
          },
          { t: 'h', text: 'Four ways to get the value out' },
          {
            t: 'table',
            head: ['Method', 'Behaviour when empty', 'When to use it'],
            rows: [
              [
                '`orElse(value)`',
                'Returns the given value (**always evaluated**)',
                'The default is a constant',
              ],
              [
                '`orElseGet(supplier)`',
                'Calls the function to build one (lazy)',
                'The default needs computing, or has side effects',
              ],
              ['`orElseThrow()`', 'Throws `NoSuchElementException`', 'Missing means an error'],
              [
                '`ifPresentOrElse(...)`',
                'Runs one of two branches',
                'The two cases are handled differently',
              ],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 16-3 orElse versus orElseGet',
            code: `import java.util.Optional;

public class Defaults {
    static String expensive() {
        System.out.println("computing default…");
        return "fallback";
    }

    public static void main(String[] args) {
        Optional<String> present = Optional.of("value");

        System.out.println(present.orElse(expensive()));      // prints even with a value present
        System.out.println(present.orElseGet(Defaults::expensive));  // does not print
    }
}`,
          },
          {
            t: 'p',
            text: 'The argument to `orElse` is evaluated before the call, so when a value is present that work is wasted. Whenever the default has to be computed, looked up or constructed, use `orElseGet`.',
          },
          { t: 'h', text: 'Where Optional does not belong' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**Fields**: `Optional` is not serialisable and many frameworks do not support it; keep the field `null` and validate it.',
              '**Method parameters**: “may be absent” should be an overload, not a wrapper the caller has to build.',
              '**Collection elements**: `List<Optional<T>>` means nothing; leave the element out.',
              '**Returned collections**: return an empty collection, not `Optional<List<T>>`.',
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Use `Optional.get()` sparingly',
            text: 'It is a way of saying “I am sure there is a value”, and it is no safer than checking for null. Say what you mean with `orElseThrow`, `map` or `ifPresent`.',
          },
          { t: 'h', text: 'Living with null' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 16-4 Convert at the boundary',
            code: `import java.util.Objects;
import java.util.Optional;

public class Boundary {
    static Optional<String> findName(long id) {
        String raw = id > 0 ? "ada" : null;      // pretend this came from the database
        return Optional.ofNullable(raw);
    }

    public static void main(String[] args) {
        String name = findName(1).orElse("anonymous");
        System.out.println(name);

        System.out.println(Objects.equals(findName(-1).orElse(null), null));
    }
}`,
          },
          {
            t: 'p',
            text: 'The workable split: inside, use `Optional` to say “may be missing”; at the boundary (JSON, database, third-party API) use `null` and convert on the way in and out. Do not let `Optional` leak into a serialised format.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 16-1: Write `parseInt(String)` returning `Optional<Integer>`, empty for bad input.',
              'Exercise 16-2: With a chain of `map`, go from order to user to address to city, returning empty if any layer is missing.',
              'Exercise 16-3: Explain the performance difference between `orElse` and `orElseGet`.',
              'Exercise 16-4: Explain why a field should not be declared as `Optional`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 16-4, one answer',
            text: '`Optional` does not implement `Serializable`, and serialisation frameworks and ORMs differ in what they support. A field should keep its invariants through the constructor and validation, expressing absence with `null` or a null object.',
          },
        ],
        takeaways: [
          '`Optional` puts “may be missing” into the signature and forces the caller to handle it.',
          'When the default has to be computed, use `orElseGet`; `orElse` evaluates eagerly.',
          'Fields, parameters, collection elements and serialisation boundaries are all wrong places for `Optional`.',
        ],
      },
      {
        id: 'jv-strings',
        title: 'Strings, Formatting and Text Blocks',
        lead: '`String` is immutable, lives in the constant pool, and concatenation costs. This chapter covers when to reach for `StringBuilder`, the format syntax, and how text blocks handle indentation.',
        blocks: [
          {
            t: 'p',
            text: '`String` is immutable: every “modification” returns a new string. Two consequences follow — strings are safe to share and can live in the constant pool; but `+=` inside a loop keeps creating objects.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Use `StringBuilder` in loops and `+` for a few pieces;',
              'Control width, precision and alignment with `String.format`;',
              'Write multi-line strings as text blocks, and know how the indentation gets stripped.',
            ],
          },
          { t: 'h', text: 'Three ways to concatenate' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 17-1 Which one, when',
            code: `public class Concat {
    public static void main(String[] args) {
        String a = "hello";
        String b = a + " world";               // a few pieces: the compiler builds a StringBuilder

        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 5; i++) {
            sb.append(i).append(',');
        }
        System.out.println(sb);                // 0,1,2,3,4,

        String joined = String.join("-", "a", "b", "c");
        System.out.println(joined + " " + b);
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'No `+=` inside loops',
            text: '`s += x` builds a new string and copies on every pass, so the total cost is O(n²). Use `StringBuilder` (single thread) or `StringBuffer` (multi-threaded, rarely needed in practice).',
          },
          { t: 'h', text: 'The usual methods' },
          {
            t: 'table',
            head: ['Need', 'Method', 'Watch out'],
            rows: [
              ['Strip whitespace', '`strip()`', '`trim()` only handles ASCII whitespace'],
              [
                'Test for empty',
                '`isEmpty()` / `isBlank()`',
                '`isBlank` also treats all-whitespace as empty',
              ],
              ['Split', '`split(regex)`', 'The argument is a regex, so `.` must be escaped'],
              ['Replace', '`replace` / `replaceAll`', 'The latter takes a regex'],
              ['Find', '`indexOf` / `contains`', 'Returns -1 when not found'],
              ['Take a substring', '`substring(begin, end)`', 'End-exclusive'],
              [
                'Change case',
                '`toLowerCase(Locale)`',
                'Without a Locale it follows the system language',
              ],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 17-2 Cleaning one log line',
            code: `public class Clean {
    public static void main(String[] args) {
        String line = "  ERROR   2026-11-19   disk full  ";
        String[] parts = line.strip().split("\\\\s+", 3);
        System.out.println(parts[0] + " | " + parts[1] + " | " + parts[2]);

        System.out.println("a.b.c".split("\\\\.").length);   // 3: the dot is a regex metacharacter
        System.out.println("Hello".toLowerCase(java.util.Locale.ROOT));
    }
}`,
          },
          { t: 'h', text: 'Formatting' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 17-3 Common placeholders',
            code: `public class Format {
    public static void main(String[] args) {
        System.out.printf("%-8s|%8s|%n", "left", "right");
        System.out.printf("%05d %,.2f%n", 42, 1234567.891);
        System.out.printf("%.1f%%%n", 87.34);
        System.out.printf("%s has %d items%n", "checklist", 3);

        String row = String.format("%-6s %3d", "Ada", 92);
        System.out.println(row);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`String.format` is slower than concatenation',
            text: 'It parses the format string and boxes the arguments. When you format heavily in a loop or a logger, check the level first (`if (log.isDebugEnabled())`), or use a placeholder API.',
          },
          { t: 'h', text: 'Text blocks (Java 15+)' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 17-4 Writing SQL and JSON fragments',
            code: `public class Blocks {
    public static void main(String[] args) {
        String sql = """
            SELECT id, front, back
              FROM cards
             WHERE ease >= ?
             ORDER BY due_at
            """;
        System.out.println(sql);

        String json = """
            {"name": "Ada", "score": 92}
            """;
        System.out.print(json);
    }
}`,
          },
          {
            t: 'p',
            text: 'A text block opens with `"""` and the content starts on the next line. Indentation is removed according to the smallest common indent across all the lines, so with every line sitting twelve spaces in, the output starts at the left margin. Where you put the closing `"""` decides whether the result ends with a newline.',
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'A `\\` at the end of a line joins',
            text: 'A backslash at the end of a line pulls the next line up without producing a newline, which suits long JSON or SQL you do not want to disturb the layout.',
          },
          { t: 'h', text: 'Chars and code points' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 17-5 Do not walk arbitrary text with `char`',
            code: `public class CodePoints {
    public static void main(String[] args) {
        String text = "中文A";
        System.out.println(text.length());              // 3 chars
        System.out.println(text.codePointCount(0, text.length()));  // 3 code points

        text.codePoints().forEach(cp -> System.out.print(cp + " "));
        System.out.println();
        System.out.println(text.substring(0, 1));       // 中
    }
}`,
          },
          {
            t: 'p',
            text: 'Supplementary-plane characters — many emoji — occupy two `char`s, and `length()` counts them as two. When you need to work in “what the user sees”, use `codePointCount` and `offsetByCodePoints`.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 17-1: Turn a comma-separated string into a `List<String>`, dropping blank items.',
              'Exercise 17-2: Print an aligned score table with `String.format`.',
              'Exercise 17-3: Write a three-line SQL statement as a text block, with the indentation right.',
              'Exercise 17-4: Explain why `"a.b".split(".")` returns an empty array.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 17-4, one answer',
            text: 'The argument to `split` is a regex, and `.` matches any character, so every position counts as a separator and the result is all empty strings. To split on a literal dot, write `split("\\\\.")`.',
          },
        ],
        takeaways: [
          'Concatenate in loops with `StringBuilder`; `+` is fine for a few pieces.',
          '`strip` covers more than `trim`, and the argument to `split` is a regex.',
          'Text blocks dedent by the smallest common indent; supplementary characters take two `char`s.',
        ],
      },
      {
        id: 'jv-io',
        title: 'IO, NIO and File Encodings',
        lead: 'Java IO runs on two tracks: byte streams for binary, character streams for text. Pick the wrong one and the mojibake shows up.',
        blocks: [
          {
            t: 'p',
            text: '`InputStream`/`OutputStream` work in bytes; `Reader`/`Writer` work in characters. A character stream has to be told an encoding and defaults to the platform’s — which is exactly where cross-platform mojibake comes from.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Do everyday reads and writes with the `Files` helpers instead of hand-nesting streams;',
              'Pass `StandardCharsets.UTF_8` explicitly whenever you read or write text;',
              'Handle large files with buffering and NIO.',
            ],
          },
          { t: 'h', text: 'The usual `Files` methods' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 18-1 Read it all, read by line, append',
            code: `import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.List;

public class FilesDemo {
    public static void main(String[] args) throws IOException {
        Path path = Path.of("notes.txt");
        Files.writeString(path, "first line\\nsecond line\\n", StandardCharsets.UTF_8);

        String all = Files.readString(path, StandardCharsets.UTF_8);
        System.out.println(all.length());

        List<String> lines = Files.readAllLines(path, StandardCharsets.UTF_8);
        System.out.println(lines.size());

        Files.writeString(path, "appended\\n", StandardOpenOption.APPEND);

        Files.deleteIfExists(path);
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Always name the encoding',
            text: 'Without one you get `Charset.defaultCharset()`, which on Windows may be GBK. The same file reading differently on two machines is the classic “fine locally, garbage in production” bug.',
          },
          { t: 'h', text: 'Streaming a large file' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 18-2 Line by line, constant memory',
            code: `import java.io.BufferedReader;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

public class StreamRead {
    static int countErrors(Path path) throws IOException {
        int errors = 0;
        try (BufferedReader reader = Files.newBufferedReader(path, StandardCharsets.UTF_8)) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.contains("ERROR")) errors++;
            }
        }
        return errors;
    }
}`,
          },
          {
            t: 'p',
            text: '`readAllLines` pulls the whole file into memory; logs run to gigabytes, so you have to read line by line. `Files.lines(path)` gives you a stream too, but remember that it must be closed (try-with-resources).',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 18-3 Counting with `Files.lines`',
            code: `import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.stream.Stream;

public class LinesStream {
    static long count(Path path, String keyword) throws IOException {
        try (Stream<String> lines = Files.lines(path, StandardCharsets.UTF_8)) {
            return lines.filter(line -> line.contains(keyword)).count();
        }
    }
}`,
          },
          { t: 'h', text: 'Byte streams: copying and binary' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 18-4 Copying files and path work',
            code: `import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

public class CopyDemo {
    public static void main(String[] args) throws IOException {
        Path src = Path.of("a.bin");
        Path dst = Path.of("out/a.bin");
        Files.write(src, new byte[] {1, 2, 3});

        Files.createDirectories(dst.getParent());
        Files.copy(src, dst, StandardCopyOption.REPLACE_EXISTING);

        System.out.println(Files.size(dst));

        // temp directory: gone when you are done
        Path temp = Files.createTempDirectory("demo");
        System.out.println(temp.toAbsolutePath());

        Files.deleteIfExists(dst);
        Files.deleteIfExists(src);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Atomic writes are your job',
            text: '`Files.write` is not atomic: crash halfway through and you are left with half a file. For data that matters, write a temporary file first, then `Files.move(tmp, target, ATOMIC_MOVE)`.',
          },
          { t: 'h', text: 'Serialisation and JSON' },
          {
            t: 'p',
            text: 'Java’s `Serializable` is a private format: unreadable from other languages, and deserialisation carries security risk. Anything leaving the process should be JSON (Jackson/Gson); `record` and `enum` map straight across.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 18-5 Do not use native serialisation for storage',
            code: `import java.io.Serializable;

// compiles, but a bad format to persist
class OldStyle implements Serializable {
    private static final long serialVersionUID = 1L;
    String name;
}

// preferred: record + JSON
record Card(String front, String back) { }`,
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 18-1: Count the lines and the blank lines of a file with `Files.lines`.',
              'Exercise 18-2: Write `copyAtomic(Path src, Path dst)` using a temporary file and `ATOMIC_MOVE`.',
              'Exercise 18-3: Explain why omitting the encoding produces mojibake, and give two fixes.',
              'Exercise 18-4: Rewrite a hand-rolled `FileInputStream` block using the `Files` helpers.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 18-2, one answer',
            text: '`Files.createTempFile(dir)`, then `Files.copy(src, tmp, REPLACE_EXISTING)`, then `Files.move(tmp, dst, ATOMIC_MOVE, REPLACE_EXISTING)`; delete the temporary file if anything fails.',
          },
        ],
        takeaways: [
          'Byte streams for binary, character streams for text — and character streams must be told the encoding.',
          'Read large files line by line; do not use `readAllLines`.',
          'Important writes go through a temporary file and an atomic move.',
        ],
      },
      {
        id: 'jv-threads',
        title: 'Concurrency Basics',
        lead: 'More threads is not better. Decide first whether the work is CPU-bound or IO-bound, then pick threads, a pool or async.',
        blocks: [
          {
            t: 'p',
            text: 'Java’s concurrency primitives are stronger than Python’s: no GIL, so threads really run in parallel. The price is that shared state needs synchronisation, or you get the quiet bug where every reading looks right and the total is wrong.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Manage threads through `ExecutorService` rather than hand-rolled `new Thread`;',
              'Know what `synchronized` actually protects;',
              'Understand visibility, atomicity and ordering as three separate things.',
            ],
          },
          { t: 'h', text: 'Three ways to start a thread' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 19-1 Runnable and a thread pool',
            code: `import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

public class Start {
    public static void main(String[] args) throws InterruptedException {
        Runnable task = () -> System.out.println(Thread.currentThread().getName() + " working");

        Thread thread = new Thread(task, "worker-1");
        thread.start();
        thread.join();                       // wait for it to finish

        ExecutorService pool = Executors.newFixedThreadPool(2);
        for (int i = 0; i < 4; i++) pool.submit(task);
        pool.shutdown();                      // no new tasks accepted
        pool.awaitTermination(2, TimeUnit.SECONDS);
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Reach for the pool first',
            text: 'A hand-made `new Thread` cannot be reused, throttled or shut down uniformly. Production code uses `ExecutorService` and calls `shutdown()` explicitly, or the JVM will not exit.',
          },
          { t: 'h', text: 'Race conditions: why the total comes up short' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 19-2 `count++` is not atomic',
            code: `public class Race {
    static int count = 0;

    public static void main(String[] args) throws InterruptedException {
        Runnable job = () -> {
            for (int i = 0; i < 100_000; i++) count++;
        };

        Thread a = new Thread(job);
        Thread b = new Thread(job);
        a.start(); b.start();
        a.join(); b.join();

        System.out.println(count);   // usually less than 200000
    }
}`,
          },
          {
            t: 'p',
            text: '`count++` is three steps — read, add, write — and two threads can read the same old value. There are three fixes: `synchronized`, `AtomicInteger`, or not sharing at all, so each thread counts its own and you merge at the end.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 19-3 Three fixes',
            code: `import java.util.concurrent.atomic.AtomicInteger;

public class Fixes {
    static final Object lock = new Object();
    static int guarded = 0;
    static final AtomicInteger atomic = new AtomicInteger();

    static void bySynchronized() {
        for (int i = 0; i < 100_000; i++) {
            synchronized (lock) { guarded++; }
        }
    }

    static void byAtomic() {
        for (int i = 0; i < 100_000; i++) atomic.incrementAndGet();
    }
}`,
          },
          { t: 'h', text: 'What `synchronized` protects' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**Mutual exclusion**: with one lock held, one thread at a time gets in;',
              '**Visibility**: leaving the block flushes your writes out to other threads;',
              '**What it does not give you**: no ordering guarantee, and no consistency across several fields unless every one of them is written under the same lock.',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 19-4 A lock protects state that belongs together',
            code: `public class Account {
    private long balance;

    public synchronized void deposit(long cents) {
        balance += cents;
    }

    public synchronized void withdraw(long cents) {
        if (cents > balance) throw new IllegalStateException("insufficient balance");
        balance -= cents;
    }

    public synchronized long balance() {
        return balance;
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'The lock object must not be mutable',
            text: '`synchronized(this)` stops being reliable once the object can be replaced or reached from outside; a `private final Object lock` or a `ReentrantLock` draws a clearer boundary.',
          },
          { t: 'h', text: 'What `volatile` solves' },
          {
            t: 'p',
            text: '`volatile` guarantees that a write becomes visible to other threads immediately, and forbids reordering across it. It gives **no atomicity** — `volatile int count; count++` still loses updates. It fits a flag written by one thread and read by many.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 19-5 A stop flag',
            code: `public class StopFlag {
    private static volatile boolean running = true;

    public static void main(String[] args) throws InterruptedException {
        Thread worker = new Thread(() -> {
            long sum = 0;
            while (running) {
                sum++;
            }
            System.out.println("exit, sum=" + sum);
        });
        worker.start();
        Thread.sleep(100);
        running = false;              // without volatile the worker may never see this
        worker.join();
    }
}`,
          },
          { t: 'h', text: 'Thread pool parameters' },
          {
            t: 'table',
            head: ['Parameter', 'Meaning', 'What goes wrong'],
            rows: [
              [
                '`corePoolSize`',
                'Threads kept around',
                'Too small: tasks queue; too big: idle threads cost',
              ],
              ['`maxPoolSize`', 'Peak thread count', 'Unbounded: threads explode'],
              [
                '`keepAlive`',
                'How long threads above core survive when idle',
                'Too long: resources are never released',
              ],
              ['`queue`', 'Waiting queue', 'An unbounded queue makes `maxPoolSize` moot'],
              ['`handler`', 'Rejection policy', 'Defaults to throwing, so tasks can vanish'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 19-6 A hand-configured pool',
            code: `import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

public class Pools {
    public static void main(String[] args) {
        ThreadPoolExecutor pool = new ThreadPoolExecutor(
            4, 8, 60, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(100),                 // bounded queue
            new ThreadPoolExecutor.CallerRunsPolicy()      // when full, the caller runs it
        );

        pool.execute(() -> System.out.println("task"));
        pool.shutdown();
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'The `Executors` shortcuts have traps',
            text: '`newFixedThreadPool` uses an unbounded queue, and `newCachedThreadPool` puts no cap on threads. In production, build a `ThreadPoolExecutor` directly and state the queue and the policy.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 19-1: Reproduce the lost updates from Example 19-2, then fix them with `AtomicInteger`.',
              'Exercise 19-2: Add a transfer method to `Account` that leaves both balances correct.',
              'Exercise 19-3: Build a switch out of `volatile`, and confirm the version without it hangs.',
              'Exercise 19-4: Explain why an unbounded queue makes `maxPoolSize` pointless.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 19-4, one answer',
            text: 'The pool only creates threads beyond the core size when the queue is full; an unbounded queue never fills, so the count stays at `corePoolSize` and the queue grows without limit.',
          },
        ],
        takeaways: [
          '`count++` is not atomic: share counters through `AtomicInteger` or a lock.',
          '`synchronized` gives both exclusion and visibility; `volatile` gives visibility only.',
          'Pools want a bounded queue and an explicit rejection policy, never an unbounded one.',
        ],
      },
      {
        id: 'jv-concurrency-2',
        title: 'Concurrency, Part Two: Locks, Atomics and Concurrent Collections',
        lead: '`synchronized` is enough, but not flexible enough. When you need timeouts, interruption or reader/writer separation, `java.util.concurrent` has finer tools.',
        blocks: [
          {
            t: 'p',
            text: 'Order of preference: avoid locking at all (immutability, thread confinement, message passing), then atomics, then concurrent collections, and only then a lock of your own. A lock is the last resort, not the reflex.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Take a lock with a timeout using `ReentrantLock`;',
              'Replace a hand-locked `HashMap` with `ConcurrentHashMap`;',
              'Know what `CountDownLatch` and `CompletableFuture` each solve.',
            ],
          },
          { t: 'h', text: 'ReentrantLock' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 20-1 A lock with a timeout',
            code: `import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

public class TryLock {
    private final ReentrantLock lock = new ReentrantLock();

    public boolean work() throws InterruptedException {
        if (!lock.tryLock(200, TimeUnit.MILLISECONDS)) {
            return false;                    // give up rather than wait forever
        }
        try {
            Thread.sleep(50);
            return true;
        } finally {
            lock.unlock();                   // must sit in finally
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`unlock()` goes in `finally`',
            text: 'Throw in the middle without unlocking and the lock is never released; every thread behind it stalls. This is the classic `ReentrantLock` accident.',
          },
          { t: 'h', text: 'Read/write locks' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 20-2 Many reads, few writes',
            code: `import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.locks.ReentrantReadWriteLock;

public class Cache {
    private final Map<String, String> data = new HashMap<>();
    private final ReentrantReadWriteLock lock = new ReentrantReadWriteLock();

    public String get(String key) {
        lock.readLock().lock();
        try {
            return data.get(key);
        } finally {
            lock.readLock().unlock();
        }
    }

    public void put(String key, String value) {
        lock.writeLock().lock();
        try {
            data.put(key, value);
        } finally {
            lock.writeLock().unlock();
        }
    }
}`,
          },
          {
            t: 'p',
            text: 'Read locks do not exclude each other; the write lock is exclusive. That suits workloads that read far more than they write. When writes dominate it is slower than `synchronized`, because maintaining two locks costs something on its own.',
          },
          { t: 'h', text: 'Concurrent collections' },
          {
            t: 'table',
            head: ['Workload', 'Collection', 'Notes'],
            rows: [
              [
                'High-concurrency key-value',
                '`ConcurrentHashMap`',
                'Striped/CAS; reads take no lock',
              ],
              [
                'Lists read often, written rarely',
                '`CopyOnWriteArrayList`',
                'Copy on write, so iteration is safe',
              ],
              ['Producer and consumer', '`BlockingQueue`', '`put`/`take` block for you'],
              ['Counting', '`LongAdder`', 'Better than `AtomicLong` under heavy contention'],
              ['One-off fan-in', '`CountDownLatch`', 'Wait for N tasks to finish'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 20-3 Producer and consumer on a blocking queue',
            code: `import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;

public class Pipeline {
    public static void main(String[] args) throws InterruptedException {
        BlockingQueue<Integer> queue = new ArrayBlockingQueue<>(4);

        Thread producer = new Thread(() -> {
            try {
                for (int i = 0; i < 10; i++) queue.put(i);   // waits when full
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });

        Thread consumer = new Thread(() -> {
            try {
                for (int i = 0; i < 10; i++) {
                    Integer value = queue.take();            // waits when empty
                    System.out.println("consumed " + value);
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });

        producer.start();
        consumer.start();
        producer.join();
        consumer.join();
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Do not build a queue from `wait/notify`',
            text: '`wait/notify` loses signals, wakes the wrong thread and forgets to re-check the condition in a loop. `BlockingQueue` has already dealt with all of that.',
          },
          { t: 'h', text: 'Composing with `CompletableFuture`' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 20-4 Fetch two results in parallel and merge',
            code: `import java.util.concurrent.CompletableFuture;

public class Combine {
    static String fetch(String name) {
        try { Thread.sleep(100); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        return name + "!";
    }

    public static void main(String[] args) {
        CompletableFuture<String> a = CompletableFuture.supplyAsync(() -> fetch("a"));
        CompletableFuture<String> b = CompletableFuture.supplyAsync(() -> fetch("b"));

        String combined = a.thenCombine(b, (x, y) -> x + " " + y).join();
        System.out.println(combined);
    }
}`,
          },
          {
            t: 'p',
            text: '`thenCombine` waits for both and merges; `thenApply` is a plain transformation; `exceptionally` / `handle` deal with failure. Everything lands on the common ForkJoinPool by default, so IO-bound work should be given its own pool.',
          },
          { t: 'h', text: 'The order to debug a concurrency problem' },
          {
            t: 'list',
            ordered: true,
            items: [
              'First check whether anything is really shared and mutable — most “concurrency bugs” are logic bugs;',
              '`jstack` the thread dump: if every thread sits in `park`/`wait`, suspect a deadlock or a missing signal;',
              'Shrink the critical section and see whether the problem goes away;',
              'Only then consider swapping in a more elaborate data structure.',
            ],
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 20-1: Rewrite `Account` from Example 19-4 with `ReentrantLock` and a `tryLock` timeout.',
              'Exercise 20-2: Build “two producers, one consumer” on a `BlockingQueue`.',
              'Exercise 20-3: Call two mock services in parallel with `CompletableFuture` and merge the results.',
              'Exercise 20-4: Explain why `ConcurrentHashMap` rejects null keys and values.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 20-4, one answer',
            text: 'In concurrent code `null` is ambiguous: a `get` returning `null` may mean “no such key” or “the value is null”, and you cannot tell which. So both are forbidden outright.',
          },
        ],
        takeaways: [
          'Avoid shared mutable state first, then reach for atomics and concurrent collections, and only then a lock.',
          '`ReentrantLock` needs its `unlock` in `finally`; read/write locks suit read-heavy work.',
          'Producers and consumers belong on a `BlockingQueue`, async composition on `CompletableFuture`.',
        ],
      },
      {
        id: 'jv-jvm',
        title: 'JVM Memory and Garbage Collection',
        lead: 'Without the memory map you cannot explain the five kinds of `OutOfMemoryError`, and you cannot tune a single GC.',
        blocks: [
          {
            t: 'p',
            text: 'The JVM splits memory into regions: heap (objects), VM stack (frames and local variables), method area / metaspace (class metadata), program counter, native method stack. Nearly every problem happens in the heap or in metaspace.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Tell apart what lives in the heap, the stack and metaspace;',
              'Recognise what causes each of the five `OutOfMemoryError`s;',
              'Weigh G1 against ZGC, and use the basic flags.',
            ],
          },
          { t: 'h', text: 'Runtime data areas' },
          {
            t: 'table',
            head: ['Region', 'Holds', 'Shared?', 'Overflow looks like'],
            rows: [
              ['Heap', 'Objects, arrays', 'Shared', '`Java heap space`'],
              ['VM stack', 'Frames: locals, operand stack', 'Per thread', '`StackOverflowError`'],
              ['Metaspace', 'Class structure, method bytecode', 'Shared', '`Metaspace`'],
              [
                'Program counter',
                'Position in the current bytecode',
                'Per thread',
                'Cannot overflow',
              ],
              ['Direct memory', '`ByteBuffer.allocateDirect`', 'Shared', '`Direct buffer memory`'],
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '“Stack overflow” and “heap overflow” are not the same thing',
            text: 'Recursing too deep is a `StackOverflowError` (frames pile up); too many objects that cannot be reclaimed is `OutOfMemoryError: Java heap space`. The treatments have nothing in common: change the recursion, or find the leak / add heap.',
          },
          { t: 'h', text: 'The life of an object' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 21-1 Allocation and death inside one method',
            code: `import java.util.ArrayList;
import java.util.List;

public class Lifecycle {
    public static void main(String[] args) {
        List<byte[]> keep = new ArrayList<>();

        for (int i = 0; i < 3; i++) {
            byte[] temp = new byte[10 * 1024 * 1024];   // 10 MB, visible only inside the loop
            if (i == 0) keep.add(temp);                 // only the first block is kept
        }

        System.gc();                                    // a suggestion, not a command
        System.out.println("live blocks: " + keep.size());
    }
}`,
          },
          {
            t: 'p',
            text: 'Collection is decided by reachability: start from the GC roots — references on stacks, static fields, JNI references — and only what can be reached survives. Reference cycles do not leak in Java, which is where this differs from reference counting.',
          },
          { t: 'h', text: 'Five kinds of OOM' },
          {
            t: 'table',
            head: ['Message', 'Usual cause', 'How to look'],
            rows: [
              [
                '`Java heap space`',
                'Too many objects, or a leak',
                '`-XX:+HeapDumpOnOutOfMemoryError`, then read the dump',
              ],
              [
                '`GC overhead limit exceeded`',
                'GC spends 98% of its time reclaiming 2%',
                'Same story: heap too small, or a leak',
              ],
              [
                '`Metaspace`',
                'Too many generated classes (proxies, script engines)',
                'Look at reflection and bytecode generation',
              ],
              [
                '`unable to create native thread`',
                'Thread count past the limit',
                'Check whether a pool is unbounded',
              ],
              [
                '`Direct buffer memory`',
                'Direct buffers never released',
                'Look at how NIO buffers are freed',
              ],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 21-2 Reproducing a heap overflow (cap the heap)',
            code: `import java.util.ArrayList;
import java.util.List;

public class HeapOom {
    public static void main(String[] args) {
        List<long[]> sink = new ArrayList<>();
        while (true) {
            sink.add(new long[1024 * 1024]);   // 8 MB per block
        }
    }
}

// run: java -Xmx64m HeapOom
// Exception in thread "main" java.lang.OutOfMemoryError: Java heap space`,
          },
          { t: 'h', text: 'The GC family' },
          {
            t: 'table',
            head: ['Collector', 'Character', 'Where it fits'],
            rows: [
              ['Serial', 'Single-threaded, obvious pauses', 'Small heaps, clients'],
              ['Parallel', 'Throughput first, the JDK 8 default', 'Batch and offline jobs'],
              ['G1', 'Regions, predictable pauses, the JDK 9+ default', 'General server work'],
              [
                'ZGC',
                'Pauses under a millisecond, production-ready in JDK 21',
                'Large heaps, low latency',
              ],
              ['Shenandoah', 'Low pauses, common outside Oracle JDKs', 'The same territory'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 21-3 Flags worth knowing',
            code: `java -Xms512m -Xmx512m \\                 # initial = maximum, so the heap never grows
     -XX:+UseG1GC \\
     -XX:MaxGCPauseMillis=200 \\
     -XX:+HeapDumpOnOutOfMemoryError \\
     -XX:HeapDumpPath=/var/log/app \\
     -Xlog:gc*:file=gc.log:time,uptime:filecount=5,filesize=10M \\
     -jar app.jar

# see the default collector and heap settings
java -XX:+PrintFlagsFinal -version | grep -E "UseG1GC|MaxHeapSize"`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Set `Xms` and `Xmx` to the same value',
            text: 'Growing the heap repeatedly costs extra pauses and fragments memory. In a container, set them explicitly, or the JVM may size itself against the host and get OOMKilled.',
          },
          { t: 'h', text: 'How G1 works' },
          {
            t: 'p',
            text: 'G1 cuts the heap into equal-sized regions (about 2048 of them by default) and no longer needs contiguous young and old generations. It collects the regions holding the most garbage first — hence the name — and uses `MaxGCPauseMillis` to estimate how many regions fit in one pause, holding the stop near the target.',
          },
          {
            t: 'table',
            head: ['Phase', 'What it does', 'Stops the world?'],
            rows: [
              [
                'Young GC',
                'Reclaims Eden and Survivor, promotes survivors',
                'Yes, tens of milliseconds',
              ],
              [
                'Concurrent marking',
                'Finds live objects alongside the application threads',
                'Mostly not',
              ],
              ['Mixed collection', 'Young plus some old regions', 'Yes, and predictable'],
              ['Full GC', 'Falls back to the whole heap', 'Yes, usually long — avoid it'],
            ],
          },
          {
            t: 'p',
            text: 'The usual triggers for a full GC: promotion runs ahead of collection and fills the old regions, too many humongous objects (arrays over half a region), or metaspace running short. When the log shows `Pause Full (G1 Compaction Pause)`, check those three before simply raising the heap.',
          },
          {
            t: 'note',
            tone: 'key',
            title: 'A smaller pause target is not better',
            text: 'Set `MaxGCPauseMillis` too low and G1 reclaims only a handful of regions per cycle, so collection falls behind allocation and runs more often. Start at 200ms and tune from a load test.',
          },
          { t: 'h', text: 'Class loading and metaspace' },
          {
            t: 'p',
            text: 'Loading has three steps: load (read the bytecode), link (verify, prepare, resolve), initialise (run the static blocks). Parent delegation keeps a same-named class from replacing a core one; custom class loaders are how hot deployment and plugin isolation work.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 21-4 Looking at where a class came from',
            code: `public class Where {
    public static void main(String[] args) {
        Class<?> type = String.class;
        System.out.println(type.getClassLoader());          // null: the bootstrap loader
        System.out.println(java.util.List.class.getModule()); // java.base
    }
}`,
          },
          { t: 'h', text: 'The order to chase a memory problem' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Read the error type first: heap, metaspace, direct or thread;',
              'Take a heap dump (`jmap -dump`, or the automatic dump on OOM) and see who holds the most in MAT or VisualVM;',
              'Compare two snapshots to find the collection that only grows;',
              'Decide whether it is a leak (references never released) or a capacity problem (you really do need more memory).',
            ],
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 21-1: Run Example 21-2 with `-Xmx64m` and record the error message and the dump path.',
              'Exercise 21-2: Write infinite recursion and compare `StackOverflowError` with a heap overflow.',
              'Exercise 21-3: Use `jcmd <pid> VM.flags` to read the heap settings of a running process.',
              'Exercise 21-4: Explain why “a static list that keeps growing inside a loop” is the most common leak.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 21-4, one answer',
            text: 'A static field is a GC root. As long as the class stays loaded, everything in that collection stays reachable and can never be reclaimed, until the heap runs out.',
          },
        ],
        takeaways: [
          'The heap holds objects, the stack holds frames, metaspace holds class metadata — and each overflows differently.',
          'G1 is the default choice, ZGC suits large low-latency heaps; set `Xms` and `Xmx` to the same value.',
          'Classify the memory problem first, read the dump second, then decide leak versus capacity.',
        ],
      },
      {
        id: 'jv-build',
        title: 'Builds and Dependency Management',
        lead: 'Running `javac` by hand gets you through one file. A real project needs dependency download, compilation, tests and packaging in one pass — that is what a build tool is for.',
        blocks: [
          {
            t: 'p',
            text: 'Maven takes convention over configuration (a standard directory layout plus a lifecycle); Gradle takes scripts plus incremental builds. Both manage dependencies, run tests and produce jars. Pick one and make it the team standard.',
          },
          { t: 'h', text: 'Goals' },
          {
            t: 'list',
            items: [
              'Read the coordinates and dependency scopes in a `pom.xml`;',
              'Know what each phase of the Maven lifecycle does;',
              'Be able to chase a dependency conflict (one library present in two versions).',
            ],
          },
          { t: 'h', text: 'The standard layout' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 22-1 Maven’s conventions',
            code: `wordbook/
├── pom.xml
├── src/main/java/com/example/App.java
├── src/main/resources/application.properties
├── src/test/java/com/example/AppTest.java
└── target/                     # build output, never committed`,
          },
          { t: 'h', text: 'A pom.xml that works' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 22-2 Coordinates, properties, dependencies',
            code: `<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>

  <groupId>com.example</groupId>
  <artifactId>wordbook</artifactId>
  <version>0.1.0</version>
  <packaging>jar</packaging>

  <properties>
    <maven.compiler.release>21</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>

  <dependencies>
    <dependency>
      <groupId>com.fasterxml.jackson.core</groupId>
      <artifactId>jackson-databind</artifactId>
      <version>2.17.2</version>
    </dependency>
    <dependency>
      <groupId>org.junit.jupiter</groupId>
      <artifactId>junit-jupiter</artifactId>
      <version>5.10.2</version>
      <scope>test</scope>
    </dependency>
  </dependencies>
</project>`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`scope` decides when a dependency is visible',
            text: '`compile` (the default) takes part in both compilation and runtime; `test` is visible only while testing; `provided` is supplied by the runtime environment (the Servlet API, say); `runtime` is not needed to compile but is needed to run (a JDBC driver).',
          },
          { t: 'h', text: 'The lifecycle' },
          {
            t: 'table',
            head: ['Phase', 'What it does', 'Usual command'],
            rows: [
              ['`validate`', 'Check the project information', ''],
              ['`compile`', 'Compile the main sources', '`mvn compile`'],
              ['`test`', 'Run the unit tests', '`mvn test`'],
              ['`package`', 'Build the jar/war', '`mvn package`'],
              ['`verify`', 'Run integration tests and checks', '`mvn verify`'],
              ['`install`', 'Install into the local repository', '`mvn install`'],
              ['`deploy`', 'Publish to a remote repository', '`mvn deploy`'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 22-3 The commands you actually type',
            code: `mvn -q clean package                 # clean, then package; -q prints less
mvn test -Dtest=AppTest              # run a single test class
mvn dependency:tree                  # show the dependency tree
mvn dependency:tree -Dincludes=com.fasterxml.jackson.core
mvn -o package                        # offline build (dependencies already local)`,
          },
          { t: 'h', text: 'Chasing a dependency conflict' },
          {
            t: 'p',
            text: 'When two libraries depend on different versions of the same library, Maven applies “shortest path wins, and at equal depth the first declaration wins”. The result can be a `NoSuchMethodError` at runtime — it compiles clean and only blows up when it runs.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 22-4 Exclusions and a pinned version',
            code: `<dependency>
  <groupId>com.example</groupId>
  <artifactId>legacy-client</artifactId>
  <version>1.2.0</version>
  <exclusions>
    <exclusion>
      <groupId>com.google.guava</groupId>
      <artifactId>guava</artifactId>
    </exclusion>
  </exclusions>
</dependency>

<!-- or pin one version with dependencyManagement -->
<dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>com.google.guava</groupId>
      <artifactId>guava</artifactId>
      <version>33.2.1-jre</version>
    </dependency>
  </dependencies>
</dependencyManagement>`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`NoSuchMethodError` means read the dependency tree first',
            text: 'It is almost always “one version at compile time, a different one at runtime”. `mvn dependency:tree` shows several entries for the same artifact; converge them with `dependencyManagement` or an exclusion.',
          },
          { t: 'h', text: 'Gradle, side by side' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 22-5 The same thing in Gradle',
            code: `plugins {
    id 'java'
    id 'application'
}

java {
    toolchain { languageVersion = JavaLanguageVersion.of(21) }
}

repositories { mavenCentral() }

dependencies {
    implementation 'com.fasterxml.jackson.core:jackson-databind:2.17.2'
    testImplementation 'org.junit.jupiter:junit-jupiter:5.10.2'
}

application { mainClass = 'com.example.App' }

test { useJUnitPlatform() }`,
          },
          {
            t: 'p',
            text: '`implementation` does not expose the dependency to consumers; `api` does (for library projects). Gradle’s incremental builds and daemon make repeated builds faster, but the script is code, and a complicated script is just as hard to maintain.',
          },
          { t: 'h', text: 'Multi-module projects' },
          {
            t: 'p',
            text: 'Once the project grows, split model, storage, business logic and interface into Maven submodules: the parent `pom` declares only dependency versions and plugins, and each module builds itself. The payoff is incremental compilation, clear dependency boundaries, and modules you can release on their own.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 22-7 Parent and children',
            code: `<modules>
  <module>model</module>
  <module>repo</module>
  <module>service</module>
  <module>cli</module>
</modules>

<!-- each submodule's pom declares the parent -->
<parent>
  <groupId>com.example</groupId>
  <artifactId>wordbook</artifactId>
  <version>0.1.0</version>
</parent>

<!-- modules depend on each other by coordinates, not by relative path -->
<dependency>
  <groupId>com.example</groupId>
  <artifactId>model</artifactId>
  <version>\${project.version}</version>
</dependency>`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Once the dependency direction is a mess, splitting modules buys nothing',
            text: '`model` depends on no module, `repo` depends on `model`, `service` depends on `repo` and `model`, `cli` depends on `service`. When a reverse dependency appears `mvn` fails with a cycle — which is a good thing.',
          },
          { t: 'h', text: 'An executable jar' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 22-6 Package something `java -jar` can run',
            code: `<build>
  <plugins>
    <plugin>
      <groupId>org.apache.maven.plugins</groupId>
      <artifactId>maven-shade-plugin</artifactId>
      <version>3.5.1</version>
      <executions>
        <execution>
          <phase>package</phase>
          <goals><goal>shade</goal></goals>
          <configuration>
            <transformers>
              <transformer implementation="org.apache.maven.plugins.shade.resource.ManifestResourceTransformer">
                <mainClass>com.example.App</mainClass>
              </transformer>
            </transformers>
          </configuration>
        </execution>
      </executions>
    </plugin>
  </plugins>
</build>`,
          },
          {
            t: 'p',
            text: 'A build artifact has to map back to the source: archive the `artifactId-version.jar` together with the Git commit id on every release, so that when production breaks you can say which version is running. Use `0.1.0-SNAPSHOT` while in development, drop SNAPSHOT and tag on release — that is the minimum release discipline.',
          },
          {
            t: 'p',
            text: 'The build also has to run from zero on an empty machine. A private repository, a local config file, a plugin someone already installed — each of those makes the build work “only on my machine”, and that kind of problem usually surfaces on the day you most need to ship.',
          },
          { t: 'h', text: 'Chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 22-1: create a Maven project, add Jackson, and write a `main` that turns an object into JSON.',
              'Exercise 22-2: use `mvn dependency:tree` to find one transitive dependency and exclude it.',
              'Exercise 22-3: explain the difference between the `test` and `provided` scopes.',
              'Exercise 22-4: rewrite Example 22-2 as Gradle and compare the line count of the two configurations.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 22-3: reference answer',
            text: '`test` is visible only for test compilation and execution and never reaches the artifact; `provided` takes part in compilation but is not packaged, on the assumption that the runtime environment (Tomcat, say) supplies it.',
          },
        ],
        takeaways: [
          'Maven runs on convention: `src/main/java` plus `pom.xml`, and the coordinates are groupId/artifactId/version.',
          'For a dependency conflict, read `dependency:tree` and converge with an exclusion or `dependencyManagement`.',
          'Faced with `NoSuchMethodError`, suspect the version before the code.',
        ],
      },
      {
        id: 'jv-testing',
        title: 'Testing with JUnit 5',
        lead: 'A test is not proof that you are right; it is what lets you change things. Assertions, parameterisation and the lifecycle in JUnit 5 are enough to carry a project’s unit tests.',
        blocks: [
          {
            t: 'p',
            text: 'One test = arrange, act, assert. A good test verifies a single behaviour and makes it obvious where things broke when it fails.',
          },
          { t: 'h', text: 'Goals' },
          {
            t: 'list',
            items: [
              'Write `@Test`, `@BeforeEach`, `@ParameterizedTest`;',
              'Verify exceptions with `assertThrows`;',
              'Know what deserves a test double and what should really run.',
            ],
          },
          { t: 'h', text: 'The first test' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 23-1 The class under test and the test class',
            code: `// src/main/java/com/example/Calc.java
public class Calc {
    public static int split(int total, int parts) {
        if (parts <= 0) throw new IllegalArgumentException("parts must be positive");
        return total / parts;
    }
}

// src/test/java/com/example/CalcTest.java
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import org.junit.jupiter.api.Test;

class CalcTest {
    @Test
    void splitsEvenly() {
        assertEquals(5, Calc.split(10, 2));
    }

    @Test
    void rejectsZeroParts() {
        assertThrows(IllegalArgumentException.class, () -> Calc.split(10, 0));
    }
}`,
          },
          { t: 'h', text: 'Lifecycle and naming' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 23-2 A fixture of its own for every test',
            code: `import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

class StackTest {
    private List<String> stack;

    @BeforeEach
    void setUp() {
        stack = new ArrayList<>();          // a fresh instance for every test
    }

    @AfterEach
    void tearDown() {
        stack.clear();
    }

    @Test
    void pushesAndPeeks() {
        stack.add("a");
        org.junit.jupiter.api.Assertions.assertEquals("a", stack.get(0));
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Tests must not depend on order',
            text: 'By default JUnit creates a new instance of the test class for every test method, and `@BeforeEach` runs again each time. Depending on state left behind by the previous test is the root of “passes alone, fails in a suite”.',
          },
          { t: 'h', text: 'Parameterized tests' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 23-3 One table, many inputs',
            code: `import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ParamTest {
    @ParameterizedTest
    @CsvSource({
        "10, 2, 5",
        "10, 3, 3",
        "0, 1, 0"
    })
    void splitCases(int total, int parts, int expected) {
        assertEquals(expected, Calc.split(total, parts));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", " ", "  "})
    void blankStrings(String text) {
        assertTrue(text.isBlank());
    }
}`,
          },
          { t: 'h', text: 'Assertions and failure messages' },
          {
            t: 'table',
            head: ['Assertion', 'Use'],
            rows: [
              ['`assertEquals(expected, actual)`', 'values are equal (mind the argument order)'],
              ['`assertTrue/assertFalse`', 'boolean conditions'],
              ['`assertNull/assertNotNull`', 'null checks'],
              ['`assertThrows(Type.class, () -> ...)`', 'exception type'],
              ['`assertAll(...)`', 'report every failure in one go'],
              ['`assertTimeout(Duration, ...)`', 'upper bound on execution time'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 23-4 assertAll: every problem visible at once',
            code: `import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class AllTest {
    @Test
    void checksEveryField() {
        var point = new int[] {3, 5};
        assertAll(
            () -> assertEquals(3, point[0]),
            () -> assertEquals(5, point[1])
        );
    }
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Assertion order: expected first, actual second',
            text: 'Only `assertEquals(expected, actual)` produces a readable failure message. Swap them and you get a mirror image — “expected 5 but was 10” the other way round — and you will misread it while debugging.',
          },
          { t: 'h', text: 'Test doubles' },
          {
            t: 'p',
            text: 'When a dependency needs a database, the network or the clock, cut it off with a double: a fake implements the same interface in memory; a stub returns fixed values; a mock asserts whether it was called. Prefer a hand-written fake — it reads better than a framework.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 23-5 A hand-written fake',
            code: `interface Clock {
    long nowMillis();
}

class FixedClock implements Clock {
    private long value;
    FixedClock(long value) { this.value = value; }
    public long nowMillis() { return value; }
    void advance(long millis) { value += millis; }
}

class Service {
    private final Clock clock;
    Service(Clock clock) { this.clock = clock; }
    boolean expired(long deadline) { return clock.nowMillis() > deadline; }
}`,
          },
          { t: 'h', text: 'What to test' },
          {
            t: 'list',
            items: [
              'The happy path: valid input, correct result;',
              'Boundaries: 0, 1, the maximum value, the empty collection;',
              'Failure paths: invalid input, a dependency that fails;',
              'Regressions: the input that once caused a bug (the most valuable one).',
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not write empty tests for coverage',
            text: 'A test like `assertNotNull(service)` adds a number, not confidence. Coverage is a hint about where you missed something, not a target.',
          },
          { t: 'h', text: 'Chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 23-1: write four tests for the `Account` from chapter 8 (normal deposit and withdraw, insufficient balance, negative amount, negative opening balance).',
              'Exercise 23-2: cover four boundary cases of `split` with `@ParameterizedTest`.',
              'Exercise 23-3: write a `FixedClock` and test the expiry check before and after time moves forward.',
              'Exercise 23-4: explain why tests should not depend on the real clock or on random numbers.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 23-4: reference answer',
            text: 'The real clock and random numbers make results unrepeatable: the same assertion passes today and fails tomorrow. Inject the time or random source through the constructor and hand it a fixed value in the test.',
          },
        ],
        takeaways: [
          'Every test stands alone: `@BeforeEach` rebuilds the fixture, and nothing depends on execution order.',
          'Parameterized tests cover boundaries with one table; `assertAll` reports every failure at once.',
          'When something external is involved, use a hand-written fake — do not make the test talk to a database.',
        ],
      },
      {
        id: 'jv-jdbc',
        title: 'JDBC and Database Access',
        lead: 'JDBC is the standard interface for reaching a database from Java. Understand its connections, statements, result sets and transactions and you stay calm with or without an ORM.',
        blocks: [
          {
            t: 'p',
            text: 'The JDBC sequence is fixed: load the driver (modern drivers register themselves) → get a connection → create a `PreparedStatement` → execute → handle the `ResultSet` → close. Get the order wrong or miss a close and it will bite you eventually.',
          },
          { t: 'h', text: 'Goals' },
          {
            t: 'list',
            items: [
              'Use `PreparedStatement` to shut out SQL injection;',
              'Manage transactions and connection closing correctly;',
              'Know why a connection pool is mandatory.',
            ],
          },
          { t: 'h', text: 'Queries and updates' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 24-1 One complete query',
            code: `import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class Query {
    public static void main(String[] args) throws SQLException {
        String url = "jdbc:sqlite:study.db";
        try (Connection conn = DriverManager.getConnection(url);
             PreparedStatement ps = conn.prepareStatement(
                 "SELECT id, front FROM cards WHERE ease >= ? ORDER BY due_at LIMIT ?")) {

            ps.setDouble(1, 2.0);
            ps.setInt(2, 10);

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    System.out.println(rs.getLong("id") + " " + rs.getString("front"));
                }
            }
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Connection, statement, result set — close all three',
            text: 'All three implement `AutoCloseable`; nest them in try-with-resources. A leaked connection is the worst of the three: the pool fills up fast and the whole service hangs.',
          },
          { t: 'h', text: 'Why PreparedStatement is not optional' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 24-2 The disaster of concatenated SQL',
            code: `// dangerous: string concatenation
String unsafe = "SELECT * FROM users WHERE name = '" + name + "'";
// pass  ' OR '1'='1  for name and it becomes:
// SELECT * FROM users WHERE name = '' OR '1'='1'

// correct: a parameter placeholder
PreparedStatement ps = conn.prepareStatement("SELECT * FROM users WHERE name = ?");
ps.setString(1, name);`,
          },
          {
            t: 'p',
            text: 'The driver handles escaping and type binding for `PreparedStatement`, and the execution plan can be reused. Apart from dynamic table or column names (which cannot be parameterised and must be validated against a whitelist), always use placeholders.',
          },
          { t: 'h', text: 'Transactions' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 24-3 A transfer: all of it or none of it',
            code: `static void transfer(Connection conn, long from, long to, long cents) throws SQLException {
    boolean oldAutoCommit = conn.getAutoCommit();
    conn.setAutoCommit(false);                 // start the transaction
    try {
        try (PreparedStatement take = conn.prepareStatement(
                "UPDATE accounts SET balance = balance - ? WHERE id = ? AND balance >= ?")) {
            take.setLong(1, cents);
            take.setLong(2, from);
            take.setLong(3, cents);
            if (take.executeUpdate() != 1) throw new SQLException("insufficient balance");
        }

        try (PreparedStatement give = conn.prepareStatement(
                "UPDATE accounts SET balance = balance + ? WHERE id = ?")) {
            give.setLong(1, cents);
            give.setLong(2, to);
            give.executeUpdate();
        }

        conn.commit();
    } catch (SQLException e) {
        conn.rollback();
        throw e;
    } finally {
        conn.setAutoCommit(oldAutoCommit);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not forget to restore autoCommit in `finally`',
            text: 'The connection goes back to the pool and gets reused; leaving `autoCommit=false` behind makes the next tenant’s writes silently not take effect.',
          },
          { t: 'h', text: 'Connection pools' },
          {
            t: 'p',
            text: 'Every `DriverManager.getConnection` builds a TCP connection, handshakes and authenticates — far more expensive than the query itself. A pool (HikariCP and its peers) keeps a batch of connections ready and takes them back when you are done; in production it is not optional.',
          },
          {
            t: 'table',
            head: ['Parameter', 'Meaning', 'Rule of thumb'],
            rows: [
              [
                '`maximumPoolSize`',
                'maximum number of connections',
                'usually 10–20; work back from the database’s own limit',
              ],
              [
                '`connectionTimeout`',
                'how long to wait for a connection',
                '1–3 seconds; failing fast beats hanging',
              ],
              ['`idleTimeout`', 'how long an idle connection is kept', '10 minutes'],
              [
                '`maxLifetime`',
                'longest life of a connection',
                'shorter than the database’s wait_timeout',
              ],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 24-4 The minimum HikariCP configuration',
            code: `HikariConfig config = new HikariConfig();
config.setJdbcUrl("jdbc:mysql://127.0.0.1:3306/app");
config.setUsername("app");
config.setPassword(System.getenv("APP_DB_PASSWORD"));
config.setMaximumPoolSize(12);
config.setConnectionTimeout(2000);

try (HikariDataSource ds = new HikariDataSource(config);
     Connection conn = ds.getConnection()) {
    // returned to the pool automatically
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'A bigger pool is not a better pool',
            text: 'Connections on the database side are a finite resource, and too many of them make it spend its time on context switches. Estimate from “cores × 2 + disks”, then confirm with a load test.',
          },
          { t: 'h', text: 'Batch operations' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 24-5 addBatch submits in one go',
            code: `try (PreparedStatement ps = conn.prepareStatement(
        "INSERT INTO cards (front, back) VALUES (?, ?)")) {
    for (String[] row : rows) {
        ps.setString(1, row[0]);
        ps.setString(2, row[1]);
        ps.addBatch();
    }
    ps.executeBatch();
}`,
          },
          { t: 'h', text: 'Chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 24-1: create a table over JDBC, insert three rows, query them back ordered by one column.',
              'Exercise 24-2: write the `transfer` transaction, make the second step fail on purpose, and verify that the balances roll back.',
              'Exercise 24-3: turn the concatenated SQL into `PreparedStatement` and explain why a table name cannot be parameterised.',
              'Exercise 24-4: insert 1000 rows with `addBatch` and compare the time against row-by-row inserts.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 24-3: reference answer',
            text: 'A placeholder substitutes a value, never an identifier (a table or column name), because the SQL structure has to be fixed at the prepare step. Dynamic identifiers must be checked against a whitelist.',
          },
        ],
        takeaways: [
          'Close all three JDBC objects with try-with-resources.',
          'Always parameterise SQL; restore autoCommit when the transaction ends.',
          'Production requires a connection pool, with a timeout on acquiring a connection.',
        ],
      },
      {
        id: 'jv-network',
        title: 'Networking and HTTP Clients',
        lead: 'Calling an API is daily work: timeouts, retries, encoding, status codes. The JDK ships `HttpClient`, so you can write this properly without a third-party library.',
        blocks: [
          {
            t: 'p',
            text: 'Since Java 11 the standard library has `java.net.http.HttpClient`, with HTTP/2, async calls and connection pooling. It is nicer than `HttpURLConnection` and, unlike a third-party library, adds no dependency.',
          },
          { t: 'h', text: 'Goals' },
          {
            t: 'list',
            items: [
              'Send synchronous and asynchronous requests with `HttpClient`;',
              'Set timeouts and read status codes correctly;',
              'Know when to retry and when not to.',
            ],
          },
          { t: 'h', text: 'Synchronous requests' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 25-1 A GET with timeouts',
            code: `import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

public class Get {
    public static void main(String[] args) throws IOException, InterruptedException {
        HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .build();

        HttpRequest request = HttpRequest.newBuilder(URI.create("https://httpbin.org/get"))
            .timeout(Duration.ofSeconds(5))
            .header("User-Agent", "wordbook/0.1")
            .GET()
            .build();

        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
        System.out.println(response.statusCode());
        System.out.println(response.body().substring(0, Math.min(80, response.body().length())));
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Set both timeouts',
            text: '`connectTimeout` covers establishing the connection; `request.timeout` covers the whole request. Set only one and the other case still waits forever.',
          },
          { t: 'h', text: 'POSTing JSON' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 25-2 Sending a JSON body',
            code: `HttpRequest request = HttpRequest.newBuilder(URI.create("https://httpbin.org/post"))
    .header("Content-Type", "application/json")
    .timeout(Duration.ofSeconds(5))
    .POST(HttpRequest.BodyPublishers.ofString("{\\"word\\":\\"hello\\"}"))
    .build();

HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
if (response.statusCode() >= 400) {
    throw new IOException("HTTP " + response.statusCode());
}`,
          },
          { t: 'h', text: 'Async and concurrency' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 25-3 sendAsync combines several requests',
            code: `import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

public class Async {
    static CompletableFuture<Integer> status(HttpClient client, String url) {
        HttpRequest request = HttpRequest.newBuilder(URI.create(url)).GET().build();
        return client.sendAsync(request, HttpResponse.BodyHandlers.discarding())
            .thenApply(HttpResponse::statusCode);
    }

    public static void main(String[] args) {
        HttpClient client = HttpClient.newHttpClient();
        List<String> urls = List.of("https://httpbin.org/status/200", "https://httpbin.org/status/404");

        List<Integer> codes = urls.stream()
            .map(url -> status(client, url))
            .map(CompletableFuture::join)
            .collect(Collectors.toList());

        System.out.println(codes);      // [200, 404]
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`join` wraps exceptions',
            text: 'It throws `CompletionException`, with the real error inside `getCause()`. For the original exception use `get()` (which throws `ExecutionException`) and unwrap it.',
          },
          { t: 'h', text: 'Where retries stop' },
          {
            t: 'table',
            head: ['Situation', 'Retry?', 'Why'],
            rows: [
              ['Connect timeout / read timeout', 'Yes', 'a network blip; back off and try again'],
              ['5xx', 'Yes', 'a temporary server-side failure'],
              [
                '429',
                'Yes, honouring Retry-After',
                'rate limiting — do not force your way through',
              ],
              [
                '4xx (other than 429)',
                'No',
                'a bad parameter or a permissions problem; retrying cannot help',
              ],
              [
                'Non-idempotent POST',
                'Carefully',
                'the order may be placed twice; needs an idempotency key',
              ],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 25-4 Exponential backoff',
            code: `import java.time.Duration;
import java.util.concurrent.ThreadLocalRandom;

static <T> T withRetry(java.util.function.Supplier<T> call, int attempts) {
    RuntimeException last = null;
    for (int i = 0; i < attempts; i++) {
        try {
            return call.get();
        } catch (RuntimeException e) {
            last = e;
            long backoff = (long) Math.pow(2, i) * 500 + ThreadLocalRandom.current().nextLong(200);
            try {
                Thread.sleep(Duration.ofMillis(backoff).toMillis());
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                throw e;
            }
        }
    }
    throw last;
}`,
          },
          { t: 'h', text: 'Encoding and decompression' },
          {
            t: 'p',
            text: '`BodyHandlers.ofString()` decodes with the charset from the response headers and falls back to UTF-8. For JSON it is safer to take the bytes and let Jackson parse them — then you never guess the encoding.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 25-5 Take the bytes directly',
            code: `HttpResponse<byte[]> raw = client.send(request, HttpResponse.BodyHandlers.ofByteArray());
String json = new String(raw.body(), java.nio.charset.StandardCharsets.UTF_8);`,
          },
          { t: 'h', text: 'Server side: one Socket conversation' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 25-6 The smallest possible server (for understanding only)',
            code: `import java.io.IOException;
import java.net.ServerSocket;
import java.net.Socket;

public class TinyServer {
    public static void main(String[] args) throws IOException {
        try (ServerSocket server = new ServerSocket(8080)) {
            while (true) {
                try (Socket socket = server.accept()) {
                    String body = "ok";
                    String response = "HTTP/1.1 200 OK\\r\\nContent-Length: " + body.length()
                        + "\\r\\n\\r\\n" + body;
                    socket.getOutputStream().write(response.getBytes("UTF-8"));
                }
            }
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Understanding the protocol is enough — do not write your own server',
            text: 'Real services run on Netty, Tomcat or Spring Boot. A hand-rolled Socket only shows that a request is a piece of text and so is a response.',
          },
          { t: 'h', text: 'Chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 25-1: request a JSON endpoint with `HttpClient` and print the status code and one field.',
              'Exercise 25-2: add a three-second timeout to the request and handle `HttpTimeoutException`.',
              'Exercise 25-3: request three URLs concurrently with `sendAsync` and collect the status codes.',
              'Exercise 25-4: explain why a 404 should not be retried and a 503 should.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 25-4: reference answer',
            text: 'A 404 means the resource does not exist; retrying cannot change that. A 503 means the service is temporarily unavailable and will most likely recover. Classify retries by meaning, not by status-code range.',
          },
        ],
        takeaways: [
          '`HttpClient` needs both a connect timeout and a request timeout.',
          'Retry 5xx and timeouts with backoff, never 4xx; a non-idempotent request needs an idempotency key.',
          'Throw explicitly on a status code >= 400 — never parse an error page as a normal response.',
        ],
      },
      {
        id: 'jv-performance',
        title: 'Performance and Benchmarking',
        lead: '“I think this part is slow” is not a conclusion. Before JMH, learn to locate the problem the plain way: time it, sample it, find the hot spot.',
        blocks: [
          {
            t: 'p',
            text: 'The JVM has a JIT and tiered compilation: the same code gets faster the longer it runs. Which means timing something once will almost certainly give you the wrong answer — the first rounds are interpreted, the later ones are compiled output.',
          },
          { t: 'h', text: 'Goals' },
          {
            t: 'list',
            items: [
              'Run a trustworthy microbenchmark with warm-up and repeated sampling;',
              'Find hot spots and blocking with `jcmd`/`jstack`;',
              'Know when not to optimise.',
            ],
          },
          { t: 'h', text: 'How to write a plain benchmark' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 26-1 Warm-up and the median',
            code: `import java.util.Arrays;

public class Bench {
    static long timeOf(Runnable task, int warmup, int rounds) {
        for (int i = 0; i < warmup; i++) task.run();

        long[] samples = new long[rounds];
        for (int i = 0; i < rounds; i++) {
            long start = System.nanoTime();
            task.run();
            samples[i] = System.nanoTime() - start;
        }
        Arrays.sort(samples);
        return samples[rounds / 2];              // the median: resistant to jitter
    }

    public static void main(String[] args) {
        long join = timeOf(() -> {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 10_000; i++) sb.append(i);
            sb.toString();
        }, 200, 20);

        System.out.println("median: " + join / 1000 + " µs");
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Why the median',
            text: 'An average gets dragged up by an occasional GC pause. The median shows the typical case; pair it with the maximum to see the tail, and a single spike will not mislead you.',
          },
          { t: 'h', text: 'JMH: use it when you mean it' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 26-2 A JMH benchmark',
            code: `import org.openjdk.jmh.annotations.*;
import java.util.concurrent.TimeUnit;

@BenchmarkMode(Mode.AverageTime)
@OutputTimeUnit(TimeUnit.MICROSECONDS)
@Warmup(iterations = 3, time = 1)
@Measurement(iterations = 5, time = 1)
@Fork(1)
@State(Scope.Thread)
public class StringBench {
    private int[] values;

    @Setup
    public void setUp() {
        values = new int[1000];
        for (int i = 0; i < values.length; i++) values[i] = i;
    }

    @Benchmark
    public String builder() {
        StringBuilder sb = new StringBuilder();
        for (int v : values) sb.append(v);
        return sb.toString();
    }

    @Benchmark
    public String concat() {
        String s = "";
        for (int v : values) s += v;
        return s;
    }
}`,
          },
          {
            t: 'p',
            text: 'JMH handles warm-up, dead-code elimination and constant folding. The conclusion is usually blunt: `+=` in a loop is tens of times slower than `StringBuilder`, and the gap widens with the data.',
          },
          { t: 'h', text: 'In production: threads and sampling' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 26-3 Three commands worth knowing',
            code: `jcmd <pid> Thread.print            # thread dump: find blocking and deadlocks
jcmd <pid> GC.heap_info            # heap usage
jcmd <pid> JFR.start duration=60s filename=rec.jfr   # flight recording
jfr print --events jdk.ExecutionSample rec.jfr        # hot methods

# or generate a flame graph with async-profiler
# ./profiler.sh -d 30 -f flame.html <pid>`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'First decide whether it is CPU or waiting',
            text: 'CPU at 100% → look for the hot method; low CPU with poor throughput → it is waiting on I/O or on a lock. That one call saves half the investigation.',
          },
          { t: 'h', text: 'The usual fake optimisations' },
          {
            t: 'list',
            items: [
              'Turning a `for` loop into a `stream` and assuming it is faster — usually it is slower;',
              'Adding a cache blindly, getting the keys wrong, and ending up with a hit rate near zero;',
              'Raising the connection pool from 10 to 200 and making the database slower;',
              'Building log lines with `String.format` on a hot path, where the cost is obvious.',
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not optimise what you do not understand',
            text: 'Before optimising, answer three questions: how much time does this account for, what will the change affect, and how will you prove it got faster. If you cannot answer, do not change it yet.',
          },
          { t: 'h', text: 'Chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 26-1: use the harness from Example 26-1 to compare `String +=` with `StringBuilder` over 1000 concatenations.',
              'Exercise 26-2: add warm-up to a piece of code and compare the time of the first run with the hundredth.',
              'Exercise 26-3: run `jcmd Thread.print` against a deadlocked program and find the two threads waiting on each other.',
              'Exercise 26-4: explain why a single `System.nanoTime()` measurement is not a performance conclusion.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 26-4: reference answer',
            text: 'The first execution includes class loading, interpreted execution and JIT compilation, plus interference from GC, CPU frequency scaling and cold caches. The noise in a single measurement dwarfs the signal.',
          },
        ],
        takeaways: [
          'The JVM needs warm-up; a microbenchmark needs several rounds of sampling, and look at the median.',
          'Use JMH when you mean it; in production use JFR / async-profiler to find hot spots.',
          'High CPU means find the method; low CPU with bad throughput means find the wait.',
        ],
      },
      {
        id: 'jv-quality',
        title: 'Code Quality and Refactoring',
        lead: 'A Java project rots fastest when everything gets stuffed into one class. Layering, naming and static analysis decide whether you can still change it in six months.',
        blocks: [
          {
            t: 'p',
            text: 'Quality is not “written prettily”, it is “cheap to change”. Readability, testability and clear boundaries hold each other up.',
          },
          { t: 'h', text: 'Goals' },
          {
            t: 'list',
            items: [
              'Automate style and common bugs with Checkstyle/SpotBugs/ErrorProne;',
              'Recognise smells such as the god class and the long parameter list;',
              'Replace giant classes with composition and small classes.',
            ],
          },
          { t: 'h', text: 'The static analysis trio' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 27-1 Wiring the checks into Maven',
            code: `<plugin>
  <groupId>org.apache.maven.plugins</groupId>
  <artifactId>maven-checkstyle-plugin</artifactId>
  <version>3.4.0</version>
  <configuration>
    <configLocation>google_checks.xml</configLocation>
    <failsOnError>true</failsOnError>
  </configuration>
</plugin>

<plugin>
  <groupId>com.github.spotbugs</groupId>
  <artifactId>spotbugs-maven-plugin</artifactId>
  <version>4.8.6.2</version>
</plugin>`,
          },
          {
            t: 'p',
            text: 'Checkstyle handles formatting and naming, SpotBugs handles potential bugs (null dereferences, unclosed resources, a wrong `equals`), and ErrorProne catches a class of typical mistakes at compile time. They complement each other; you do not have to adopt all three at once — start with the one you will actually keep.',
          },
          { t: 'h', text: 'Smells and how to fix them' },
          {
            t: 'table',
            head: ['Smell', 'Symptom', 'Move'],
            rows: [
              [
                'God class',
                'one class, 1000 lines, 20 methods',
                'split by responsibility into service/repository/validation',
              ],
              [
                'Long parameter list',
                'six or more parameters on one method',
                'introduce a parameter object (a record)',
              ],
              [
                'Duplicated code',
                'the same validation in four places',
                'extract a method or a utility class',
              ],
              [
                'Mutable global state',
                'a `public static` collection edited from everywhere',
                'gather it into one class behind methods',
              ],
              [
                'Swallowed exception',
                '`catch (Exception e) {}`',
                'at minimum log it and keep the cause',
              ],
              [
                'Boolean parameters',
                '`render(true, false, true)`',
                'switch to enums or split the method',
              ],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 27-2 Boolean parameters become enums',
            code: `// the caller has no idea what these three true/false mean
// export(rows, true, false, true);

enum Format { CSV, JSON }
enum Scope { ALL, VISIBLE }

record ExportOptions(Format format, Scope scope, boolean includeHeader) { }

void export(List<String[]> rows, ExportOptions options) {
    // the caller writes: new ExportOptions(Format.CSV, Scope.VISIBLE, true)
}`,
          },
          { t: 'h', text: 'Layering and the direction of dependencies' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 27-3 Dependencies may only point one way',
            code: `cli        →  service        →  repo         →  db
(parses args)  (business rules)  (SQL)         (driver)

No reverse arrows: repo must not import service,
service must not import cli.
The payoff: swap the UI without touching business rules,
swap the database without touching business rules.`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'A layer you can unit test is a good layer',
            text: '`service` depends on a repository interface rather than an implementation, and the test swaps in an in-memory one. If the business code calls `new JdbcRepo()` directly, that layer cannot be unit tested.',
          },
          { t: 'h', text: 'Naming' },
          {
            t: 'list',
            items: [
              'Class names are nouns (`CardRepo`, `ExportService`), method names are verbs (`save`, `findDue`);',
              'Boolean methods start with `is`/`has`/`can`;',
              'Do not use words that hold anything: `data`, `info`, `manager`;',
              'Abbreviate only where the team shares the abbreviation (`url` is fine, `cstmr` is not).',
            ],
          },
          { t: 'h', text: 'The rhythm of refactoring' },
          {
            t: 'p',
            text: 'Add tests first (covering current behaviour), then change the structure in small steps, running the tests at every one. One commit does one thing: a structural change does not change requirements, and a requirement change does not smuggle in a refactor.',
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'A big refactor without tests is a gamble',
            text: 'Without a behavioural baseline you cannot tell whether the logic is still the same. Fill in the tests for the critical paths first, then start.',
          },
          {
            t: 'p',
            text: 'Code review works the same way: review whether the logic holds, whether the boundaries are covered, whether the names state the intent — not whether a space is missing. Once style belongs to the tool, people have the attention for the places that will actually break.',
          },
          { t: 'h', text: 'Chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 27-1: wire Checkstyle into the project and fix every naming and formatting complaint.',
              'Exercise 27-2: turn a six-parameter method into a parameter object.',
              'Exercise 27-3: turn a `catch (Exception e) {}` into log + keep the cause + rethrow.',
              'Exercise 27-4: draw a dependency diagram of the project’s layers and look for reverse dependencies.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 27-3: reference answer',
            text: '`catch (Exception e) { log.error("save failed id={}", id, e); throw new StorageException("save failed", e); }` — the log carries the context, the exception carries the cause.',
          },
        ],
        takeaways: [
          'Formatting goes to Checkstyle; potential bugs go to SpotBugs/ErrorProne.',
          'Smells cluster around big classes, long parameter lists, duplication, global state and swallowed exceptions.',
          'Dependencies point one way: cli → service → repo; tests depend on interfaces.',
        ],
      },
      {
        id: 'jv-patterns',
        title: 'Three Patterns Worth Knowing',
        lead: 'A design pattern is vocabulary for “how other people solved this kind of problem”. The three most useful in Java: Strategy, Factory, Observer.',
        blocks: [
          {
            t: 'p',
            text: 'A pattern is a means, not a goal. There is one criterion: when you add a requirement, how many places do you change. One place means the structure is right; five mean a layer of abstraction is still missing.',
          },
          { t: 'h', text: 'Goals' },
          {
            t: 'list',
            items: [
              'Kill long `if/else` chains with Strategy;',
              'Gather “pick an implementation” into one place with Factory;',
              'Decouple “what happened” from “who cares” with Observer.',
            ],
          },
          { t: 'h', text: 'Strategy' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 28-1 Replaceable scoring rules',
            code: `interface Scorer {
    int score(int correct, int wrong);
}

class SimpleScorer implements Scorer {
    public int score(int correct, int wrong) { return correct * 10 - wrong * 2; }
}

class StreakScorer implements Scorer {
    private final int multiplier;
    StreakScorer(int multiplier) { this.multiplier = multiplier; }
    public int score(int correct, int wrong) {
        return Math.max(0, (correct * 10 - wrong * 2) * multiplier);
    }
}

public class Strategy {
    public static void main(String[] args) {
        Scorer scorer = new StreakScorer(2);
        System.out.println(scorer.score(8, 1));      // 156
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Java 17+ can be shorter',
            text: 'When a strategy has a single method the interface is a functional interface: `Scorer s = (c, w) -> c * 10 - w * 2;`. You do not need a class per rule.',
          },
          { t: 'h', text: 'Factory' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 28-2 A registry plus a factory',
            code: `import java.util.HashMap;
import java.util.Map;
import java.util.function.Supplier;

interface Store {
    void save(String key, String value);
}

class MemoryStore implements Store {
    private final Map<String, String> data = new HashMap<>();
    public void save(String key, String value) { data.put(key, value); }
}

class NullStore implements Store {
    public void save(String key, String value) { }
}

public class Factory {
    private static final Map<String, Supplier<Store>> REGISTRY = Map.of(
        "memory", MemoryStore::new,
        "null", NullStore::new
    );

    static Store create(String kind) {
        Supplier<Store> supplier = REGISTRY.get(kind);
        if (supplier == null) throw new IllegalArgumentException("unknown store: " + kind);
        return supplier.get();
    }
}`,
          },
          { t: 'h', text: 'Observer' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 28-3 An event bus',
            code: `import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

public class Bus {
    private final Map<String, List<Consumer<Object>>> handlers = new HashMap<>();

    public void on(String event, Consumer<Object> handler) {
        handlers.computeIfAbsent(event, k -> new ArrayList<>()).add(handler);
    }

    public void emit(String event, Object payload) {
        for (Consumer<Object> handler : handlers.getOrDefault(event, List.of())) {
            handler.accept(payload);
        }
    }

    public static void main(String[] args) {
        Bus bus = new Bus();
        bus.on("session:done", p -> System.out.println("record " + p));
        bus.on("session:done", p -> System.out.println("update stats " + p));
        bus.emit("session:done", 92);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Observers turn into implicit global state easily',
            text: 'Subscriptions scattered everywhere, misspelled event names, unpredictable ordering — all of it makes debugging harder. Keep the number of subscribers down, keep event names in constants, and build the bus explicitly in tests.',
          },
          { t: 'h', text: 'When not to use a pattern' },
          {
            t: 'list',
            items: [
              'There is one implementation and no expectation of another: write the class, do not add an interface for a hypothetical future;',
              'The logic is three lines: extracting it just adds a jump;',
              'The team does not know it: a pattern name is no substitute for a clear name.',
            ],
          },
          {
            t: 'p',
            text: 'There is one more plain test for whether a pattern belongs: delete it and see whether the code gets harder to read. If it gets clearer without it, the pattern was never needed.',
          },
          { t: 'h', text: 'Chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 28-1: turn the calculator `switch` from chapter 5 into a strategy plus a registry.',
              'Exercise 28-2: add an `off` method to the event bus and write a test that verifies unsubscribing.',
              'Exercise 28-3: implement `makeExporter("csv"|"json")` with a factory.',
              'Exercise 28-4: explain why “add an interface for every possible variation” makes the code worse.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 28-4: reference answer',
            text: 'Abstraction has a cost: an extra jump, an extra file, an extra step when debugging. With no second implementation the interface is a guess, and guessing wrong leaves you maintaining two of them.',
          },
        ],
        takeaways: [
          'Strategy removes long branches; a functional interface can reduce it to one line.',
          'A factory gathers “pick an implementation”; a registry extends better than a long `if`.',
          'A pattern is a means: adding a requirement that changes one place means the structure is right.',
        ],
      },
      {
        id: 'jv-project',
        title: 'Project: a Command-Line Task List',
        lead: 'Assemble every part from the earlier chapters into one machine: records for modelling, collections as indices, JSON for persistence, a command-line parser, JUnit tests.',
        blocks: [
          {
            t: 'p',
            text: 'The project has a single file of storage and four or five commands, yet each layer can be tested on its own: `model` is pure data, `repo` owns reading and writing, `service` owns the rules, `cli` does nothing but parse arguments.',
          },
          { t: 'h', text: 'Requirements' },
          {
            t: 'list',
            ordered: true,
            items: [
              '`add <title>` adds a task and assigns the id automatically;',
              '`list [--done]` lists everything, or only what is still open;',
              '`done <id>` marks a task complete, and marking it twice is not an error;',
              '`remove <id>` deletes a task;',
              'data lives in `tasks.json`, and every write must be atomic.',
            ],
          },
          { t: 'h', text: 'The model' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 29-1 A task expressed as a record',
            code: `import java.time.Instant;

public record Task(long id, String title, boolean done, Instant createdAt) {
    public Task {
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("title must not be blank");
        }
    }

    public Task markDone() {
        return new Task(id, title, true, createdAt);   // new object; the original is untouched
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Immutable objects make the rules simple',
            text: '`markDone()` returns a new object, so no caller can accidentally change the very task another part of the program is holding. In concurrent code and behind a cache, that is one worry fewer.',
          },
          { t: 'h', text: 'The storage layer' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 29-2 JSON in and out, with atomic replacement',
            code: `import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;

public class TaskRepo {
    private final Path file;

    public TaskRepo(Path file) { this.file = file; }

    public List<Task> load() throws IOException {
        if (!Files.exists(file)) return List.of();
        String json = Files.readString(file, StandardCharsets.UTF_8);
        return JsonCodec.decode(json);
    }

    public void save(List<Task> tasks) throws IOException {
        Path tmp = Files.createTempFile(file.getParent(), "tasks", ".tmp");
        Files.writeString(tmp, JsonCodec.encode(tasks), StandardCharsets.UTF_8);
        Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
    }
}`,
          },
          { t: 'h', text: 'The service layer' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 29-3 All the rules in one place',
            code: `import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

public class TaskService {
    private final TaskRepo repo;
    private final List<Task> tasks;

    public TaskService(TaskRepo repo) throws java.io.IOException {
        this.repo = repo;
        this.tasks = new ArrayList<>(repo.load());
    }

    public Task add(String title) throws java.io.IOException {
        long id = tasks.stream().mapToLong(Task::id).max().orElse(0) + 1;
        Task task = new Task(id, title, false, Instant.now());
        tasks.add(task);
        repo.save(tasks);
        return task;
    }

    public List<Task> list(boolean onlyOpen) {
        return tasks.stream().filter(t -> !onlyOpen || !t.done()).toList();
    }

    public boolean done(long id) throws java.io.IOException {
        for (int i = 0; i < tasks.size(); i++) {
            if (tasks.get(i).id() == id) {
                if (tasks.get(i).done()) return true;      // already done: idempotent
                tasks.set(i, tasks.get(i).markDone());
                repo.save(tasks);
                return true;
            }
        }
        return false;
    }
}`,
          },
          {
            t: 'p',
            text: '`done` is idempotent: calling it twice neither fails nor writes the file a second time. Designs where repetition is safe are what make scripts and retries simple.',
          },
          { t: 'h', text: 'The command line' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 29-4 Parsing and dispatch',
            code: `import java.nio.file.Path;
import java.util.List;

public class Cli {
    public static void main(String[] args) throws Exception {
        if (args.length == 0) {
            System.out.println("usage: tasks add <title> | list [--done] | done <id> | remove <id>");
            System.exit(2);
        }

        TaskService service = new TaskService(new TaskRepo(Path.of("tasks.json")));

        switch (args[0]) {
            case "add" -> System.out.println("added: " + service.add(String.join(" ", java.util.Arrays.copyOfRange(args, 1, args.length))).id());
            case "list" -> {
                boolean onlyOpen = args.length > 1 && "--done".equals(args[1]);
                for (Task task : service.list(onlyOpen)) {
                    System.out.printf("%d [%s] %s%n", task.id(), task.done() ? "x" : " ", task.title());
                }
            }
            case "done" -> System.out.println(service.done(Long.parseLong(args[1])) ? "completed" : "no such id");
            default -> {
                System.out.println("unknown command: " + args[0]);
                System.exit(2);
            }
        }
    }
}`,
          },
          { t: 'h', text: 'Tests' },
          {
            t: 'code',
            lang: 'text',
            title:
              'Example 29-5 A temporary directory for storage, an in-memory double for the service',
            code: `import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TaskServiceTest {
    @TempDir Path dir;

    @Test
    void addAssignsIncreasingIds() throws Exception {
        TaskService service = new TaskService(new TaskRepo(dir.resolve("tasks.json")));
        assertEquals(1, service.add("write the docs").id());
        assertEquals(2, service.add("run the tests").id());
    }

    @Test
    void doneIsIdempotent() throws Exception {
        TaskService service = new TaskService(new TaskRepo(dir.resolve("tasks.json")));
        long id = service.add("review the chapter").id();
        assertTrue(service.done(id));
        assertTrue(service.done(id));
        assertEquals(List.of(), service.list(true));
    }
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '`@TempDir` keeps file tests apart',
            text: 'JUnit creates a separate temporary directory for each test and deletes it when the test finishes. Never hard-code a `tasks.json`; tests that run in parallel will overwrite each other.',
          },
          { t: 'h', text: 'Review' },
          {
            t: 'p',
            text: 'Under two hundred lines, and it touches records, collections, streams, exceptions, NIO, atomic writes, the Maven layout and JUnit. A real project is these same parts stacked in layers; the complexity comes from the edge cases, not from the syntax.',
          },
          {
            t: 'p',
            text: 'If you keep going, the next step is to replace `tasks.json` with a real database (JDBC, chapter 24), then add a `--due` flag that filters by deadline. You will find that the storage can change without a single line moving in the service layer — which is exactly what the layering was for.',
          },
          { t: 'h', text: 'Chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 29-1: add `remove <id>`; removing an id that does not exist must exit with a non-zero code.',
              'Exercise 29-2: add a `--json` flag that prints the list as JSON.',
              'Exercise 29-3: make `add` refuse duplicates — same title and still open means no second task.',
              'Exercise 29-4: put an interface in front of the service’s storage and use an in-memory implementation in tests.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 29-4, one answer',
            text: 'Declare `TaskStore { List<Task> load(); void save(List<Task>); }`, implement it once in `TaskRepo` and once in `InMemoryStore`, and let `TaskService` depend on the interface alone.',
          },
        ],
        takeaways: [
          'A record expresses immutable data; a change returns a new object.',
          'The storage layer owns reading, writing and atomic replacement; the service layer owns the rules.',
          'Idempotence makes retries safe; tests isolate themselves with a temporary directory.',
        ],
      },
      {
        id: 'jv-virtual',
        title: 'Virtual Threads and Structured Concurrency',
        lead: 'Java 21 makes “one thread per request” a workable plan again: a virtual thread is scheduled by the JVM, gives up its carrier thread as soon as it blocks, and costs a few hundred bytes.',
        blocks: [
          {
            t: 'p',
            text: 'A platform thread maps one-to-one onto an operating-system thread: expensive to create, limited in number — a few thousand and you are at the ceiling. A virtual thread is a lightweight thread the JVM schedules; you can have hundreds of thousands of them, and when one blocks on IO it is unmounted, freeing the carrier thread for other work.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Replace “thread pool plus callbacks” with virtual threads for IO-heavy work;',
              'Know where virtual threads stop helping (they do not speed up CPU-bound computation);',
              'Express “all succeed or all fail” with `StructuredTaskScope`.',
            ],
          },
          { t: 'h', text: 'Creating them, and the comparison' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 34-1 A hundred thousand tasks',
            code: `import java.time.Duration;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;

public class VirtualDemo {
    public static void main(String[] args) throws Exception {
        long start = System.nanoTime();

        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            IntStream.range(0, 100_000).forEach(i ->
                executor.submit(() -> {
                    Thread.sleep(Duration.ofMillis(10));   // stand-in for IO
                    return i;
                })
            );
        }                                      // closing waits for all of them

        System.out.println("elapsed: " + (System.nanoTime() - start) / 1_000_000 + "ms");
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Blocking is no longer the problem',
            text: 'A `Thread.sleep` or a blocking IO call unmounts the virtual thread and sends the carrier off to run something else. So “one thread per request, written synchronously” can carry high concurrency again.',
          },
          { t: 'h', text: 'When not to use them' },
          {
            t: 'table',
            head: ['Situation', 'Virtual threads', 'Why'],
            rows: [
              ['IO waits: HTTP, databases', 'A good fit', 'They yield the carrier while blocked'],
              ['CPU-bound computation', 'No gain', 'Not faster than platform threads'],
              ['Long blocking inside `synchronized`', 'Careful', 'It pins the carrier thread'],
              ['Thread-local caches', 'Careful', 'There are too many threads; the cache explodes'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 34-2 Code that gets pinned',
            code: `public class Pinning {
    private static final Object LOCK = new Object();

    static void bad() throws Exception {
        synchronized (LOCK) {
            Thread.sleep(1000);        // the virtual thread is pinned to its carrier
        }
    }

    // Switch to ReentrantLock and blocking unmounts as it should
    private static final java.util.concurrent.locks.ReentrantLock lock =
        new java.util.concurrent.locks.ReentrantLock();

    static void good() throws Exception {
        lock.lock();
        try {
            Thread.sleep(1000);
        } finally {
            lock.unlock();
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not pool virtual threads',
            text: 'Virtual threads are cheap: create one per task and let it die. `newVirtualThreadPerTaskExecutor()` starting a fresh thread for each task is the correct usage; wrapping them in a fixed-size pool simply turns them back into platform threads.',
          },
          { t: 'h', text: 'Structured concurrency' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 34-3 Two calls together: either failure fails both',
            code: `import java.util.concurrent.StructuredTaskScope;

public class Scope {
    static String fetch(String name) throws InterruptedException {
        Thread.sleep(100);
        if (name.equals("bad")) throw new IllegalStateException("failed");
        return name + "!";
    }

    public static void main(String[] args) throws Exception {
        try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
            var a = scope.fork(() -> fetch("a"));
            var b = scope.fork(() -> fetch("b"));

            scope.join();                 // wait for both to finish, or for either to fail
            scope.throwIfFailed();        // throws if anything failed

            System.out.println(a.get() + " " + b.get());
        }
    }
}`,
          },
          {
            t: 'p',
            text: '`ShutdownOnFailure` means “if any child fails, cancel the others”; `ShutdownOnSuccess` is the mirror image. Compared with hand-rolled `CompletableFuture`, the lifetime and the error propagation are stated rather than implied.',
          },
          { t: 'h', text: 'Migration advice' },
          {
            t: 'list',
            ordered: true,
            items: [
              'First run the existing “thread per request” synchronous code on a virtual-thread executor; usually the business logic does not change;',
              'Replace `synchronized` around long critical sections with `ReentrantLock`;',
              'Drop `ThreadLocal` caches of large objects in favour of passing the value explicitly;',
              'Load-test for throughput and latency instead of just admiring the thread count.',
            ],
          },
          { t: 'h', text: 'Chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 34-1: run 100,000 simulated 10 ms IO tasks on a virtual-thread executor and record the total time.',
              'Exercise 34-2: run the same tasks on `newFixedThreadPool(200)` and compare time and memory.',
              'Exercise 34-3: build a blocking section inside `synchronized`, watch throughput collapse, then switch to `ReentrantLock`.',
              'Exercise 34-4: implement “return only if both calls succeed” with `ShutdownOnFailure`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 34-2, one answer',
            text: '200 platform threads running 100,000 tasks of 10 ms each need at least 100,000 / 200 × 10 ms = 5 seconds. Virtual threads run in the hundreds of thousands at once, so the batch finishes in something like 10 ms. The gap is an order of magnitude.',
          },
        ],
        takeaways: [
          'Virtual threads make “synchronous code at high concurrency” viable again, at a few hundred bytes each.',
          'CPU-bound work gains nothing; long blocking inside `synchronized` pins the carrier thread.',
          'Structured concurrency states “all succeed or all fail” as a scope.',
        ],
      },
      {
        id: 'jv-observability',
        title: 'Logs, Metrics and Investigating Production',
        lead: 'When production goes wrong, what rescues you is not the code but the logs and the metrics. This chapter is about getting a system to say what happened to it.',
        blocks: [
          {
            t: 'p',
            text: 'Observability has three parts: logs (discrete events), metrics (aggregated numbers) and traces (the whole path of one request). A single-machine application should at least do the first two properly.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write logs with context using SLF4J and Logback;',
              'Separate the levels, so that “everything is INFO” does not mean “there are no logs”;',
              'Thread a request id through with MDC.',
            ],
          },
          { t: 'h', text: 'Facade and implementation' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 35-1 Depend on SLF4J, not on an implementation',
            code: `import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class OrderService {
    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    public void submit(long orderId, int items) {
        log.info("submitting order id={} items={}", orderId, items);
        try {
            // business logic
        } catch (RuntimeException e) {
            log.error("submit failed id={}", orderId, e);   // the last argument is the exception
            throw e;
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Placeholders, not string concatenation',
            text: '`log.debug("x=" + x)` builds the string even at INFO level; `log.debug("x={}", x)` formats only when the line is really going to be printed.',
          },
          { t: 'h', text: 'Choosing a level' },
          {
            t: 'table',
            head: ['Level', 'When to use it', 'On in production'],
            rows: [
              ['`ERROR`', 'A failure that needs a human', 'Yes'],
              ['`WARN`', 'Self-healing but worth noticing (retry succeeded, degraded)', 'Yes'],
              ['`INFO`', 'Key business milestones (startup, job finished)', 'Yes'],
              ['`DEBUG`', 'Detail for diagnosis (arguments, branches)', 'Off most of the time'],
              ['`TRACE`', 'Very fine-grained', 'Almost never'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 35-2 Three log lines for one job',
            code: `log.info("sync start source={} since={}", source, since);
// ... do the work
log.info("sync finished source={} rows={} skipped={} costMs={}",
    source, rows, skipped, cost);
// on failure
log.error("sync failed source={} processed={}", source, done, e);`,
          },
          { t: 'h', text: 'MDC: a request id on every line' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 35-3 Every log line in a request carries the traceId',
            code: `import org.slf4j.MDC;

public class TraceFilter {
    static void handle(String path) {
        String traceId = java.util.UUID.randomUUID().toString().substring(0, 8);
        MDC.put("traceId", traceId);
        try {
            handleInner(path);
        } finally {
            MDC.clear();                  // threads are reused, so cleanup is mandatory
        }
    }

    static void handleInner(String path) {
        org.slf4j.LoggerFactory.getLogger(TraceFilter.class).info("handling {}", path);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'MDC has to be cleared',
            text: 'A thread pool reuses threads. Skip the cleanup and the next request carries the previous request’s traceId; the logs match nothing at all.',
          },
          { t: 'h', text: 'Metrics' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 35-4 Three lines of instrumentation',
            code: `import java.util.concurrent.atomic.LongAdder;

public class Metrics {
    static final LongAdder requests = new LongAdder();
    static final LongAdder failures = new LongAdder();

    static void onRequest(boolean ok) {
        requests.increment();
        if (!ok) failures.increment();
    }

    static String snapshot() {
        long total = requests.sum();
        return "requests=" + total + " failures=" + failures.sum()
            + " errorRate=" + (total == 0 ? 0 : (double) failures.sum() / total);
    }
}`,
          },
          {
            t: 'p',
            text: 'In production, Micrometer exports these counters to Prometheus. If you write your own, three things are enough: request count, failure count, and the latency distribution (p50, p95 and p99 tell you far more than the mean).',
          },
          { t: 'h', text: 'The order of investigation' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Look at error rate and latency: is everything broken, or one endpoint;',
              'Take one failed request and read its whole log by traceId;',
              'Look at thread stacks and the GC log: stuck, or collecting full GCs;',
              'Only then suspect the business logic — rule out resources and dependencies first.',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'A log line must answer “which object”',
            text: '`save failed` carries no information; `save failed cardId=42 userId=7 retry=2` points straight at it. Write every line assuming the reader knows no context.',
          },
          {
            t: 'p',
            text: 'One more cheap habit that pays for itself: put a latency metric on every external dependency. A slow database, a slow downstream service and a low cache hit rate account for most production performance problems; with a latency curve, locating them stops being guesswork.',
          },
          {
            t: 'p',
            text: 'And a last point: logs and metrics are worth exactly what somebody actually reads. A dashboard nobody opens is disk usage. Writing “skim the error rate and the slow requests once a week” into the on-call routine does more than another tool.',
          },
          { t: 'h', text: 'Chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 35-1: replace every `System.out.println` in your project with SLF4J and pick a level for each.',
              'Exercise 35-2: add a traceId to every log line of one request with MDC, and prove that cleaning up stops ids leaking across requests.',
              'Exercise 35-3: instrument one endpoint with request count, failure count and mean latency.',
              'Exercise 35-4: explain why “log the whole request body” is a risk in most businesses.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 35-4, one answer',
            text: 'Request bodies routinely contain passwords, tokens and identity numbers; logs get copied, exported and kept for years, so the leak surface is far larger than the database. Log field names and lengths by default, and redact when you must log values.',
          },
        ],
        takeaways: [
          'Log through the SLF4J facade, with placeholders rather than concatenation.',
          'The levels must differ; `INFO` is for milestones, and MDC must be cleared when done.',
          'Record request count, failure count and the latency distribution — more informative than a mean.',
        ],
      },
      {
        id: 'jv-reference',
        title: 'Appendix A: Glossary and Error Lookup',
        lead: 'Search by symptom. When an error looks familiar, jump to the entry; there is no need to read from the top.',
        blocks: [
          { t: 'h', text: 'Compile errors' },
          {
            t: 'table',
            head: ['Error', 'Cause', 'Fix'],
            rows: [
              [
                '`cannot find symbol`',
                'Misspelt name, missing import, out of scope',
                'Look where the `^` points, and check the imports',
              ],
              [
                '`incompatible types`',
                'The types do not match',
                'Cast explicitly, or change the signature',
              ],
              [
                '`missing return statement`',
                'A branch returns nothing',
                'Add the `return`, or throw',
              ],
              [
                '`non-static variable ... cannot be referenced`',
                'An instance member used from a static method',
                'Make it static, or create an instance first',
              ],
              [
                '`unreported exception ... must be caught or declared`',
                'A checked exception left unhandled',
                '`try`-`catch`, or declare `throws`',
              ],
              [
                '`class file has wrong version`',
                'The JDK versions disagree',
                'Align `maven.compiler.release` with the runtime JDK',
              ],
              [
                '`duplicate class`',
                'The same class in two source sets or dependencies',
                'Read the dependency tree and exclude the duplicate',
              ],
            ],
          },
          { t: 'h', text: 'Runtime exceptions' },
          {
            t: 'table',
            head: ['Exception', 'Typical cause', 'First move'],
            rows: [
              [
                '`NullPointerException`',
                'A method called on null, or unboxing null',
                'Read the `because ... is null` line in the trace',
              ],
              ['`ClassCastException`', 'Cast to the wrong type', 'Print `getClass()`'],
              [
                '`ArrayIndexOutOfBoundsException`',
                'Index past the end',
                'Check the length and the loop bounds',
              ],
              [
                '`ConcurrentModificationException`',
                'The collection changed while being iterated',
                '`removeIf`, or an explicit iterator',
              ],
              [
                '`UnsupportedOperationException`',
                'Writing to an immutable collection',
                'What `List.of` returns cannot be changed',
              ],
              ['`NumberFormatException`', 'The string is not a number', 'Validate before parsing'],
              [
                '`StackOverflowError`',
                'Recursion too deep',
                'Add a base case, or rewrite as a loop',
              ],
              [
                '`OutOfMemoryError`',
                'Heap or metaspace exhausted',
                'Read the specific type, then take a heap dump',
              ],
            ],
          },
          { t: 'h', text: 'Behaviour lookup' },
          {
            t: 'table',
            head: ['Expression', 'Result', 'Note'],
            rows: [
              ['`7 / 2`', '`3`', 'Integer division drops the fraction'],
              ['`0.1 + 0.2 == 0.3`', '`false`', 'Use `BigDecimal`'],
              ['`"a" == "a"`', '`true` (constant pool)', 'Compare strings with `equals`'],
              ['`Integer(127) == Integer(127)`', '`true`', 'Cache range; outside it, false'],
              ['`list.sort()` assigned to a variable', '`void`', '`List.sort` returns nothing'],
              ['`Map.of(...).put(...)`', 'throws', 'Immutable collection'],
              ['`switch` without `break`', 'falls through', 'Use the arrow form'],
              [
                '`return` in `try` and in `finally`',
                'the latter wins',
                'Never return from `finally`',
              ],
            ],
          },
          { t: 'h', text: 'Glossary' },
          {
            t: 'table',
            head: ['Term', 'Meaning', 'Ch'],
            rows: [
              ['Bytecode', 'The intermediate instructions javac emits and the JVM executes', '2'],
              ['Boxing / unboxing', 'Automatic conversion between primitives and wrappers', '3'],
              ['Type erasure', 'Generics replaced by their bounds after compilation', '14'],
              ['Checked exception', 'An exception the compiler forces you to handle', '12'],
              ['Immutable object', 'State that does not change after construction', '11'],
              [
                'fail-fast',
                'Iteration that throws the moment it detects concurrent modification',
                '13',
              ],
              ['PECS', 'Producer extends, Consumer super', '14'],
              ['JIT', 'Compiling hot bytecode to native code at runtime', '21'],
              ['GC root', 'A starting point for reachability analysis', '21'],
              ['Idempotent', 'Repeating the operation gives the same result', '29'],
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'How to read a stack trace',
            text: 'Scan down for the first frame that belongs to your own code: that is where the problem starts. The frames below it are framework calls and usually need no reading.',
          },
        ],
        takeaways: [
          'For compile errors, look where the `^` points and at the imports; at runtime, look at the null hint first.',
          'String comparison, integer division and wrapper caching are the three “looks right, is wrong” traps you meet most.',
          'Read a stack trace from the first frame of your own code.',
        ],
      },
      {
        id: 'jv-stdlib',
        title: 'Appendix B: Standard Library Quick Reference',
        lead: 'Look things up as you write; there is nothing to memorise. These are the classes that cover eighty percent of everyday work.',
        blocks: [
          { t: 'h', text: 'Core packages' },
          {
            t: 'table',
            head: ['Package / class', 'What it is for', 'Note'],
            rows: [
              [
                '`java.lang`',
                'String, Math, System, the wrapper classes',
                'Imported automatically',
              ],
              ['`java.util`', 'Collections, dates, random, Optional', 'The one you use most'],
              [
                '`java.util.concurrent`',
                'Thread pools, concurrent collections, atomics',
                'Do not build your own',
              ],
              ['`java.util.stream`', 'The Stream API', 'Lazy; mind the terminal operation'],
              ['`java.io`', 'The old streams', 'Prefer NIO'],
              ['`java.nio.file`', 'Files, Path', 'State the charset explicitly'],
              ['`java.time`', 'LocalDate, Duration, Instant', 'Immutable, thread-safe'],
              ['`java.math`', 'BigDecimal, BigInteger', 'Mandatory for money'],
              ['`java.net.http`', 'HttpClient', '11 and later'],
              ['`java.sql`', 'JDBC', 'With a connection pool'],
            ],
          },
          { t: 'h', text: 'Everyday collection operations' },
          {
            t: 'table',
            head: ['Need', 'How'],
            rows: [
              ['Immutable list', '`List.of(a, b)`'],
              ['Mutable list', '`new ArrayList<>(List.of(a))`'],
              ['Immutable map', '`Map.of(k1, v1, k2, v2)`'],
              ['Count by group', '`collect(groupingBy(f, counting()))`'],
              ['To a map', '`collect(toMap(k, v))`'],
              ['First N', '`stream.limit(n).toList()`'],
              ['Deduplicate, keep order', '`distinct()` (relies on `equals`)'],
              ['Join', '`collect(joining(", "))`'],
              ['Safe removal', '`removeIf(predicate)`'],
              ['Max / min', '`max(Comparator.naturalOrder())`'],
            ],
          },
          { t: 'h', text: 'Strings and numbers' },
          {
            t: 'table',
            head: ['Need', 'How'],
            rows: [
              ['Format', '`String.format("%05d", 42)`'],
              ['Test for empty', '`s == null || s.isBlank()`'],
              ['Split', '`s.split("\\\\s+")`'],
              ['To a number', '`Integer.parseInt(s)`'],
              ['Number to string', '`Integer.toString(n)` / `String.valueOf(n)`'],
              ['Two decimal places', '`bd.setScale(2, RoundingMode.HALF_UP)`'],
              ['Compare', '`bd.compareTo(other)`'],
            ],
          },
          { t: 'h', text: 'Dates and times' },
          {
            t: 'table',
            head: ['Need', 'How'],
            rows: [
              ['Now, as an instant', '`Instant.now()`'],
              ['Today', '`LocalDate.now()`'],
              ['Parse', '`LocalDate.parse("2026-11-19")`'],
              ['Format', '`DateTimeFormatter.ofPattern("yyyy-MM-dd")`'],
              ['Add seven days', '`date.plusDays(7)`'],
              ['Difference', '`Duration.between(a, b).toMinutes()`'],
              ['With a zone', '`ZonedDateTime.now(ZoneId.of("Asia/Shanghai"))`'],
            ],
          },
          { t: 'h', text: 'Files and processes' },
          {
            t: 'table',
            head: ['Need', 'How'],
            rows: [
              ['Read it all', '`Files.readString(path, UTF_8)`'],
              ['Read line by line', '`Files.lines(path, UTF_8)` (close it)'],
              ['Write', '`Files.writeString(path, text, UTF_8)`'],
              ['Atomic move', '`Files.move(tmp, dst, ATOMIC_MOVE)`'],
              ['Create directories', '`Files.createDirectories(path)`'],
              ['Temporary directory', '`Files.createTempDirectory("x")`'],
              ['Run a command', '`new ProcessBuilder("ls").start()`'],
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Prefer `java.time`',
            text: '`Date` and `Calendar` are mutable, not thread-safe, and awkward. All new code should use the immutable types in `java.time`.',
          },
          { t: 'h', text: 'Common JVM flags' },
          {
            t: 'table',
            head: ['Flag', 'What it does'],
            rows: [
              ['`-Xms512m -Xmx512m`', 'Initial heap equals maximum, so it never resizes'],
              ['`-XX:+UseG1GC`', 'Use G1 (the default)'],
              ['`-XX:MaxGCPauseMillis=200`', 'Target pause time'],
              ['`-XX:+HeapDumpOnOutOfMemoryError`', 'Dump the heap on OOM'],
              ['`-Xlog:gc*:file=gc.log`', 'GC log'],
              ['`-Dfile.encoding=UTF-8`', 'Default charset (matters before 18)'],
            ],
          },
          { t: 'h', text: 'A learning path' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**Weeks 1–2**: syntax, collections, exceptions; write twenty small programs;',
              '**Weeks 3–4**: streams, Optional, generics; rewrite your loops as streams;',
              '**Weeks 5–6**: JUnit, Maven, JDBC; build one small tool that runs;',
              '**Weeks 7–8**: concurrency and JVM basics; read the source of one real project;',
              '**Long term**: one test per feature; one regression case per incident.',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Do not start with a framework',
            text: 'Spring errors always end up back at Java objects, proxies, generics and exceptions. Once the language and the standard library are solid, a framework is configuration.',
          },
        ],
        takeaways: [
          'Collections, streams, `java.time` and `Files` cover eighty percent of daily needs.',
          'Money with `BigDecimal`, time with `java.time`, IO with `Files`.',
          'Learn the language and the standard library before the framework.',
        ],
      },
      {
        id: 'jv-traps',
        title: 'Appendix C: Forty-Eight Common Traps and How to Fix Them',
        lead: 'Arranged as symptom → cause → fix. Java traps usually do not throw; the answer is simply wrong. This table is for matching symptoms.',
        blocks: [
          {
            t: 'p',
            text: 'Grouped by theme: types and arithmetic, objects and equality, collections, strings, streams and lambdas, exceptions and resources, concurrency, build and run. When a symptom looks familiar, go straight to that group.',
          },
          { t: 'h', text: 'Types and arithmetic' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                '`7 / 2` gives 3',
                'Integer division truncates',
                'Multiply by `1.0`, or cast to `double`',
              ],
              [
                '`Integer.MAX_VALUE + 1` turns negative',
                'Overflow wraps around silently',
                'Use `long`, or `Math.addExact`',
              ],
              [
                '`0.1 + 0.2` is not 0.3',
                'Binary floating point approximates',
                '`BigDecimal`, or integer cents',
              ],
              ['`(int) 3.99` gives 3', 'A cast truncates', '`Math.round`'],
              ['`byte + byte` does not compile', 'Arithmetic promotes to int', '`(byte) (a + b)`'],
              [
                '`char + char` gives an int',
                'Characters added as integers',
                '`"" + c1 + c2`, or `String.valueOf`',
              ],
              [
                '`-7 % 2` gives -1',
                'The sign follows the dividend',
                '`Math.floorMod` when you need it non-negative',
              ],
            ],
          },
          { t: 'h', text: 'Objects and equality' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                'String `==` is right sometimes',
                'It compares references; the constant pool happens to match',
                '`equals` / `Objects.equals`',
              ],
              [
                '`128 == 128` is false for Integer',
                'The cache stops at 127',
                '`equals`, or unbox to `int` first',
              ],
              [
                'A `HashSet` stops deduplicating after overriding equals',
                '`hashCode` was not overridden',
                'Override both together',
              ],
              [
                'Changing one object changed another',
                'Two names, one reference',
                'Create a new object (a record is safer)',
              ],
              [
                '`List.of(...).add()` throws',
                'Immutable collection',
                '`new ArrayList<>(List.of(...))`',
              ],
              [
                '`Arrays.asList(...)` will not add',
                'It returns a fixed-size view',
                'Wrap it in `new ArrayList<>`',
              ],
              [
                'An override never takes effect',
                'Different parameter list, so it is an overload',
                'Add `@Override`',
              ],
            ],
          },
          { t: 'h', text: 'Collections' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                'Removing during a loop throws',
                'fail-fast iteration',
                '`removeIf`, or the iterator',
              ],
              [
                '`HashMap` cannot find the key you just put',
                'The key has no `equals`/`hashCode`',
                'Use a record, or write the pair by hand',
              ],
              [
                'Changing a `subList` changes the original',
                'It is a view, not a copy',
                '`new ArrayList<>(list.subList(...))`',
              ],
              [
                '`LinkedList` random access is slow',
                'A linked list has to walk',
                'Switch to `ArrayList`',
              ],
              [
                '`Map.get` returning null is ambiguous',
                'Missing key, or a null value',
                '`containsKey`, or `getOrDefault`',
              ],
              [
                '`HashMap` spins forever under concurrency',
                'It is not thread-safe',
                '`ConcurrentHashMap`',
              ],
            ],
          },
          { t: 'h', text: 'Strings' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                '`split(".")` returns an empty array',
                'The argument is a regex; `.` matches anything',
                '`split("\\\\.")`',
              ],
              [
                '`trim()` leaves a full-width space',
                'It only strips ASCII whitespace',
                '`strip()`',
              ],
              ['`+=` in a loop is slow', 'A new string every time', '`StringBuilder`'],
              [
                'Chinese text comes out as mojibake',
                'The default charsets disagree',
                'State `StandardCharsets.UTF_8`',
              ],
              [
                '`length()` does not match the character count',
                'Supplementary characters take two chars',
                '`codePointCount`',
              ],
              ['`substring` cuts a character in half', 'It splits by char', '`offsetByCodePoints`'],
            ],
          },
          { t: 'h', text: 'Streams and lambdas' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                '`stream().map(...)` never runs',
                'No terminal operation',
                '`collect` / `forEach` / `count`',
              ],
              [
                'Modifying an outer collection in a stream fails',
                'Side effects plus concurrency',
                '`collect` into a new collection',
              ],
              ['`orElse` always runs', 'The argument is evaluated up front', '`orElseGet`'],
              [
                '`parallelStream` returns scrambled order',
                'Parallel does not preserve order',
                '`forEachOrdered`, or a sequential stream',
              ],
              [
                'A non-final variable cannot be captured',
                'Capture requires effectively final',
                'Hoist it to a local or a field',
              ],
            ],
          },
          { t: 'h', text: 'Exceptions and resources' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                'The stack trace shows only the outermost error',
                'The cause was not passed on',
                '`super(msg, cause)`',
              ],
              ['File handles leak', 'The stream is never closed', 'try-with-resources'],
              [
                'A `return` in `finally` swallows the exception',
                '`finally` overwrites the return value',
                'Never return from `finally`',
              ],
              [
                'After `catch (Exception e) {}` things get stranger',
                'The exception was swallowed',
                'Log it, keep the cause, rethrow',
              ],
              [
                'The transaction does not roll back',
                'autoCommit still on, or no rollback call',
                '`setAutoCommit(false)` explicitly, then rollback',
              ],
            ],
          },
          { t: 'h', text: 'Concurrency' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                'The count is always a little short',
                '`++` is not atomic',
                '`AtomicInteger`, or a lock',
              ],
              [
                'The program will not exit',
                'The pool was never shut down',
                '`shutdown()` / daemon threads',
              ],
              [
                'Pool tasks queue up and go nowhere',
                'Unbounded queue plus too few core threads',
                'Bounded queue, and tune the core size',
              ],
              [
                'A `volatile` counter still loses updates',
                'volatile gives no atomicity',
                'An atomic class',
              ],
              [
                'Deadlock',
                'Two locks taken in opposite orders',
                'One lock order everywhere, or `tryLock` with a timeout',
              ],
              [
                '`ConcurrentModificationException` on a concurrent collection',
                'Structural modification during iteration',
                'Atomic `compute` / `merge`',
              ],
            ],
          },
          { t: 'h', text: 'Build and run' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                '`NoSuchMethodError`',
                'The runtime dependency differs from the compile-time one',
                '`dependency:tree`, then pin the version',
              ],
              [
                '`NoClassDefFoundError`',
                'There at compile time, missing at run time',
                'Check the scope and the packaging',
              ],
              [
                '`class file has wrong version`',
                'The JDK versions disagree',
                'One release, one runtime JDK',
              ],
              [
                'OOMKilled inside a container',
                'The JVM sized the heap from the host',
                'Explicit `-Xmx` and `-XX:MaxRAMPercentage`',
              ],
              ['Fine locally, mojibake in production', 'Different default charsets', 'State UTF-8'],
              [
                'Times are eight hours off',
                'The default zone was used',
                '`ZoneId.of("Asia/Shanghai")`, or UTC everywhere',
              ],
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'When the problem is not in this table',
            text: 'Four steps: reduce it to a minimal reproduction → log the actual values → comment out half the code → check versions and configuration. The step people skip is “look at the actual value”, and it is the one that usually answers the question at a glance: wrong type, a null, a reversed order — all of it visible in a single print.',
          },
        ],
        takeaways: [
          'Most Java traps do not throw; the answer is just wrong. Print the actual values first.',
          'Equality, integer division, shared mutable state and encoding are the four high-frequency root causes.',
          'Add the traps you have hit to this table with the version and the situation attached; it becomes your own experience base, closer to your project than any manual.',
        ],
      },
      {
        id: 'jv-review',
        title: 'Appendix D: A One-Hour Review Card',
        lead: 'Before an interview, before taking over a new project, or because you have not written Java in three months and want the feel back — one pass in order is enough.',
        blocks: [
          {
            t: 'p',
            text: 'Five minutes per section: read the points, close the screen and write a minimal example from memory, then compare and correct. Reading without writing is not review.',
          },
          { t: 'h', text: '1. Types and objects' },
          {
            t: 'code',
            lang: 'text',
            title: 'Five-minute recall',
            code: `int a = 7, b = 2;
System.out.println(a / b);          // 3
System.out.println(a / (double) b); // 3.5

Integer x = 128, y = 128;
System.out.println(x == y);         // false
System.out.println(x.equals(y));    // true`,
          },
          { t: 'h', text: '2. The three collections' },
          {
            t: 'table',
            head: ['Structure', 'When to use it', 'The operation to remember'],
            rows: [
              ['`ArrayList`', 'The default; heavy random access', '`new ArrayList<>(capacity)`'],
              ['`HashMap`', 'Lookup by key, grouping, counting', '`merge` / `computeIfAbsent`'],
              ['`HashSet`', 'Deduplication, membership tests', '`add` returns whether it was new'],
            ],
          },
          { t: 'h', text: '3. The object contract' },
          {
            t: 'code',
            lang: 'text',
            title: 'The standard shape of a value object',
            code: `public record Card(String front, String back) {
    public Card {
        if (front == null || front.isBlank()) throw new IllegalArgumentException("front");
    }
}`,
          },
          { t: 'h', text: '4. Exceptions and resources' },
          {
            t: 'code',
            lang: 'text',
            title: 'The skeleton',
            code: `try (var reader = Files.newBufferedReader(path)) {
    return reader.readLine();
} catch (IOException e) {
    throw new StorageException("read failed: " + path, e);
}`,
          },
          { t: 'h', text: '5. The streams you actually write' },
          {
            t: 'code',
            lang: 'text',
            title: 'The three most common chains',
            code: `var names = students.stream()
    .filter(s -> s.score() >= 85)
    .sorted(Comparator.comparingInt(Student::score).reversed())
    .map(Student::name)
    .toList();

var total = items.stream().mapToInt(Item::price).sum();
var byCategory = items.stream().collect(Collectors.groupingBy(Item::category, Collectors.counting()));`,
          },
          { t: 'h', text: '6. Concurrency' },
          {
            t: 'list',
            items: [
              'Shared mutable state needs a lock or an atomic class;',
              'A thread pool needs a bounded queue and an explicit rejection policy;',
              'Where sharing can be avoided, avoid it (immutability, thread confinement).',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'The smallest thread pool',
            code: `var pool = new ThreadPoolExecutor(
    4, 8, 60, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(100),
    new ThreadPoolExecutor.CallerRunsPolicy());
try { pool.submit(task); } finally { pool.shutdown(); }`,
          },
          { t: 'h', text: '7. Dates and money' },
          {
            t: 'code',
            lang: 'text',
            title: 'Two rules with no exceptions',
            code: `var due = LocalDate.now().plusDays(7);                 // dates: java.time
var total = new BigDecimal("19.90").multiply(new BigDecimal("3"))
    .setScale(2, RoundingMode.HALF_UP);                     // money: BigDecimal`,
          },
          { t: 'h', text: '8. Files and JSON' },
          {
            t: 'code',
            lang: 'text',
            title: 'The three lines you write most',
            code: `var text = Files.readString(path, StandardCharsets.UTF_8);
Files.writeString(path, text, StandardCharsets.UTF_8);
Files.move(tmp, target, StandardCopyOption.ATOMIC_MOVE);`,
          },
          { t: 'h', text: '9. Testing' },
          {
            t: 'code',
            lang: 'text',
            title: 'The smallest test',
            code: `@Test
void rejectsNegative() {
    assertThrows(IllegalArgumentException.class, () -> new Account("x", -1));
}

@ParameterizedTest
@CsvSource({"10,2,5", "10,3,3"})
void split(int total, int parts, int expected) {
    assertEquals(expected, Calc.split(total, parts));
}`,
          },
          { t: 'h', text: '10. The delivery checklist' },
          {
            t: 'table',
            head: ['Your project must have', 'Why'],
            rows: [
              ['`pom.xml` / `build.gradle`', 'A reproducible build'],
              ['One JDK version', 'No `wrong version` surprises'],
              ['Unit tests plus CI', 'A floor under every change'],
              ['`-Xmx` and a GC log', 'So production can be diagnosed'],
              ['Configuration from environment variables', 'One artifact, many environments'],
              ['A rollback plan', 'A way out when it goes wrong'],
            ],
          },
          {
            t: 'p',
            text: 'With only ten minutes, do sections 1, 3 and 6: types and equality (the easiest to get wrong), the object contract (always asked) and concurrency (where production breaks most often). Get those three solid and the floor of your code rises; the rest can be looked up when the project actually needs it.',
          },
          {
            t: 'p',
            text: 'A last reminder: this card is only an index. The memory that lasts comes from “I used it to solve a concrete problem”. Reciting it ten times before an interview is worth less than writing one small tool and using it in three places; only what you have used stays.',
          },
          {
            t: 'note',
            tone: 'key',
            title: 'The acceptance test',
            text: 'From an empty directory, create a Maven project, write a command-line tool that reads a file, aggregates it and prints JSON, add two tests, and get `mvn package` to produce a runnable jar. Do it inside forty minutes and you really do know this course.',
          },
        ],
        takeaways: [
          'Review with your hands: writing from memory with the screen closed beats reading ten times, and every mistake you note down with its reason is one you will not make twice.',
          'Types and equality, collections, and the boundaries of exceptions: the three most examined and most used topics.',
          'The delivery checklist separates “can write” from “can ship” better than syntax does.',
        ],
      },
      // __CHAPTERS__
    ],
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
