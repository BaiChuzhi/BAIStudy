'use strict';

/**
 * courses/en/python.js — Python (English edition)
 *
 * Same 46 chapters and the same code as the Chinese edition
 * (`courses/python.js`); the prose is translated, not rewritten.
 *
 * Progress: chapters are appended before `// __CHAPTERS__`, one batch per pass.
 * `node tools/course-stats.js python-en` shows how far the translation has got.
 */

(function (root) {
  const course = {
    id: 'python-en',
    lang: 'en',
    title: 'Python',
    subtitle: 'From the first statement to a tool you can ship',
    tagline:
      'Python as an engineering language: object model, iteration protocol, exceptions and type hints taken seriously, ending in a tested, installable command-line program.',
    level: 'Foundation',
    icon: 'graduation',
    accent: 'jade',
    hours: 52,
    chapters: [
      {
        id: 'py-index',
        title: 'Orientation and Full Index',
        lead: 'Start with the map: 46 chapters in four phases, each solving one concrete problem and each ending with something you can do immediately.',
        blocks: [
          {
            t: 'p',
            text: 'This course assumes no code, but does assume you will type the examples yourself. Python syntax is short; what is genuinely hard is three things — ==how names relate to objects==, ==where iteration and laziness end==, and ==who is supposed to handle an error==. The first eight chapters lay those out, and everything after rests on them.',
          },
          { t: 'h', text: 'Four phases' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**Chapters 1–6 · Foundations**: environment, object model, numbers and strings, containers, control flow. The goal is reading any script under fifty lines.',
              '**Chapters 7–13 · Organising code**: functions, iterators, comprehensions, exceptions, modules and packages. The goal is splitting a 300-line script into modules with boundaries.',
              '**Chapters 14–22 · Engineering**: objects, type hints, standard library, files and data formats, testing, concurrency, packaging, performance. The goal is code other people dare to change.',
              '**Chapters 23–46 · Delivery**: decorators, regular expressions, HTTP, SQLite, CLI, quality, patterns, a project, plus reference appendices.',
            ],
          },
          { t: 'h', text: 'How to use it' },
          {
            t: 'p',
            text: 'Every chapter opens with objectives and closes with takeaways and exercises. Examples are numbered like Example 3-1 and are complete, runnable fragments; exercises are numbered like Exercise 3-1 with answers in a note at the end — try first, and look after ten minutes of being stuck.',
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'One sentence worth keeping',
            text: 'When a piece of code makes no sense, ask first: “after this line, which name points at which object?” Almost every Python confusion comes apart with that question.',
          },
          { t: 'h', text: 'Environment' },
          {
            t: 'p',
            text: 'The book uses Python 3.12. Syntax added after 3.10 — structural pattern matching, `X | None` annotations, `match` statements — is marked as such, and older interpreters can skip those sections without losing the thread.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Confirming version and interpreter path',
            code: `import sys

print(sys.version)          # 3.12.x (main, ...) [MSC v.1940 64 bit (AMD64)]
print(sys.executable)       # absolute path; first thing to check for "wrong environment"
print(sys.platform)         # win32 / darwin / linux

# The standard library version can differ from the interpreter version
import sqlite3
print(sqlite3.sqlite_version)`,
          },
          { t: 'h', text: 'Chapter index' },
          {
            t: 'table',
            head: ['Ch', 'Title', 'What it really solves'],
            rows: [
              ['1', 'Orientation and full index', 'Phases, chapter index, glossary, how to study'],
              [
                '2',
                'Getting started: install, REPL, first program',
                'Make code run; read a traceback',
              ],
              [
                '3',
                'Names, variables and the object model',
                'Assignment does not copy; mutable vs immutable',
              ],
              [
                '4',
                'Numbers, booleans and precision',
                'Float error, integer division, short-circuiting',
              ],
              ['5', 'Strings and text processing', 'Slicing, formatting, characters vs bytes'],
              ['6', 'Lists, tuples and the sequence protocol', 'In-place change vs new object'],
              ['7', 'Dictionaries, sets and hashing', 'Why lookup is O(1); why keys must hash'],
              ['8', 'Control flow and loops', '`for ... else`, `match`, loop boundaries'],
              [
                '9',
                'Functions: arguments, scope, closures',
                'Default-argument trap, LEGB, capture',
              ],
              ['10', 'Iterators and generators', 'Protocol, laziness, generator expressions'],
              [
                '11',
                'Comprehensions and functional tools',
                'Three comprehensions; zip/enumerate/sorted',
              ],
              [
                '12',
                'Exceptions and context managers',
                'Which layer catches; what with really does',
              ],
              ['13', 'Modules, packages and virtualenvs', 'Import order, __name__, pinning'],
              ['14', 'Classes and instances', 'Constructors, three method kinds, property'],
              ['15', 'Inheritance, composition, magic methods', 'is-a vs has-a; eq/hash in pairs'],
              ['16', 'Type hints and static checking', 'TypedDict, Protocol, mypy'],
              ['17', 'Standard library tour', 'pathlib/datetime/json/re/collections'],
              [
                '18',
                'Files, CSV and JSON in practice',
                'Encoding, atomic writes, half-written files',
              ],
              ['19', 'Testing and debugging', 'Parametrisation, boundaries, pdb, logging'],
              ['20', 'Concurrency primer', 'The GIL; threads vs processes vs coroutines'],
              ['21', 'Packaging and publishing', 'pyproject, entry points, versioning'],
              ['22', 'Performance and memory', 'timeit/profile, quadratic traps, caching'],
              [
                '23',
                'Decorators and higher-order functions',
                'wraps, decorators with arguments, registries',
              ],
              ['24', 'Regular expressions in depth', 'Groups, greedy vs lazy, substitution'],
              ['25', 'HTTP requests', 'Timeouts, retries, status-code semantics'],
              ['26', 'SQLite and local persistence', 'Parameters, transactions, migrations'],
              ['27', 'Command-line tools, advanced', 'Subcommands, exit codes, two output streams'],
              ['28', 'Code quality and collaboration', 'ruff/mypy, naming, commit messages'],
              ['29', 'Three design patterns', 'Strategy, factory, observer'],
              [
                '30',
                'Project: a command-line word list',
                'Layers, repository, spaced repetition, tests',
              ],
              [
                '31',
                'Data analysis with the standard library',
                'Streaming, descriptive stats, aligned text',
              ],
              ['32', 'Async crawling and rate limiting', 'Semaphores, partial failure, politeness'],
              [
                '33',
                'Concurrency, advanced: queues and cancellation',
                'Bounded queues, Event, CancelledError',
              ],
              [
                '34',
                'Serialisation and data modelling',
                'dataclass, type mapping, Pickle boundaries',
              ],
              ['35', 'Diagnosing real failures', 'Memory, hangs and slowness in that order'],
              ['36', 'Dates, times and time zones', 'Aware/naive, ZoneInfo, month ends'],
              ['37', 'Multilingual text and encoding', 'UTF-8, BOM, NFC normalisation'],
              [
                '38',
                'Caching, idempotency and retries',
                'Idempotency keys, optimistic locking, TTL',
              ],
              [
                '39',
                'Configuration and environment variables',
                'Precedence, startup checks, secrets',
              ],
              ['40', 'Logging and observability', 'Levels, request ids, redaction'],
              ['41', 'Reading code and refactoring', 'Three-step reading, smells, small steps'],
              ['42', 'From script to service', 'Health checks, graceful shutdown, proxies'],
              ['43', 'Appendix A: glossary and error lookup', 'Search by symptom, by term'],
              [
                '44',
                'Appendix B: standard library and learning path',
                '40 modules, builtins, a study route',
              ],
              ['45', 'Appendix C: fifty traps and fixes', 'Symptom → cause → fix'],
              ['46', 'Appendix D: a one-hour review card', 'Ten sections plus an acceptance test'],
            ],
          },
          { t: 'h', text: 'Glossary' },
          {
            t: 'p',
            text: 'Terms are alphabetical by English, with the chapter where the concept is first defined.',
          },
          {
            t: 'table',
            head: ['Term', 'One-line meaning', 'Ch'],
            rows: [
              ['closure', 'A function together with the environment it captured', '9'],
              [
                'immutable object',
                'State never changes after creation, e.g. `int`, `str`, `tuple`',
                '3',
              ],
              ['iteration protocol', 'The `__iter__` / `__next__` contract', '10'],
              ['context manager', 'An object that pairs setup and teardown for `with`', '12'],
              ['hashable', 'Has a stable hash and can be a dictionary key', '7'],
              ['dunder method', 'A double-underscore method the interpreter calls', '15'],
              ['generator', 'A lazy sequence produced with `yield`', '10'],
              ['duck typing', 'Judge by behaviour, not by type', '14'],
              ['exception chaining', 'Keeping the original error via `raise ... from ...`', '12'],
              ['virtualenv', 'An isolated interpreter plus its own site-packages', '13'],
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Two rules that run through the book',
            text: 'First: wherever you think “this should be fine”, write an assertion or a test. Second: wherever you think “optimise later”, write down how you will measure it. Both matter more than remembering syntax.',
          },
          {
            t: 'list',
            items: [
              'Exercise 1-1: copy the chapter index table into Markdown — practice organising information in tables.',
              'Exercise 1-2: write down three small things you want Python to automate; come back to the list at the end.',
            ],
          },
        ],
        takeaways: [
          'Four phases — foundations, organisation, engineering, delivery — each with something verifiable at the end.',
          'When confused, ask which name points at which object; that sentence carries the whole book.',
          'Code must run; if you cannot follow it, shrink it to three lines and run that.',
        ],
      },
      {
        id: 'py-start',
        title: 'Getting Started: Install, REPL, First Program',
        lead: 'Install it properly, make code run, read the error — with those three done, the rest of the road opens.',
        blocks: [
          {
            t: 'p',
            text: 'Many people stall on Python not at syntax but at “where did I install it, and why is the command missing”. This chapter covers environment, ways to run code, and reading errors, once and for all.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Install Python 3.12 on Windows / macOS / Linux and confirm `python --version` works;',
              'Run code three ways: the REPL, a script file, and `python -m`;',
              'Read a traceback’s three layers and locate both the failing line and the call chain.',
            ],
          },
          { t: 'h', text: 'Installing: put the interpreter in the right place' },
          {
            t: 'p',
            text: 'On Windows, the python.org installer has two checkboxes on its first screen; ==Add python.exe to PATH== must be ticked, or the command line will never find `python`. macOS ships an old 3.9-ish build, so installing a newer one through Homebrew is less trouble.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'One verification command per platform',
            code: `# Windows (shell or cmd)
py --version
where.exe python

# macOS / Linux
python3 --version
which python3

# All of them should print 3.12.x; a 3.9.x means an older build is still on PATH`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not bet on the name “python”',
            text: 'On macOS and most Linux systems `python` may point at Python 2 or at nothing. Check `python3 --version` after installing, then fix your habitual command.',
          },
          { t: 'h', text: 'Three ways to run code' },
          {
            t: 'p',
            text: 'The REPL (read-eval-print loop) is interactive: type a line, it runs, which suits experimenting with syntax. Script files suit real code. `python -m module` suits running the standard library or an installed tool. All three use the same interpreter and behave identically.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 2-1 First program: temperature conversion',
            code: `def celsius_to_fahrenheit(celsius: float) -> float:
    """Celsius to Fahrenheit: F = C * 9/5 + 32."""
    return celsius * 9 / 5 + 32


if __name__ == "__main__":
    for c in (0, 20, 37, 100):
        print(f"{c:>5.1f} °C = {celsius_to_fahrenheit(c):>6.1f} °F")`,
          },
          {
            t: 'p',
            text: 'Run `python temp.py` and four aligned lines appear. What `if __name__ == "__main__":` does is chapter 13; for now it is enough that it sends “imported” and “run directly” down different branches.',
          },
          { t: 'h', text: 'Reading a traceback' },
          {
            t: 'p',
            text: 'An error message is not noise but three layers of information: which line, which call chain, which kind of error. Read downwards; the last line is the error itself.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'A deliberately broken program',
            code: `def average(values):
    return sum(values) / len(values)


scores = [90, 80, 70]
print(avedrage(scores))   # typo`,
          },
          {
            t: 'code',
            lang: 'text',
            title: 'The traceback it prints',
            code: `Traceback (most recent call last):
  File "demo.py", line 6, in <module>
    print(avedrage(scores))
          ^^^^^^^^^^^^^^
NameError: name 'avedrage' is not defined. Did you mean: 'average'?`,
          },
          {
            t: 'p',
            text: 'The last line is `NameError`: that name was never defined. The `^^^^` markers are a hint added in Python 3.11 and later, pointing straight at the failing expression. The five most common errors are in the table below.',
          },
          {
            t: 'table',
            head: ['Exception', 'Typical cause', 'First reaction'],
            rows: [
              [
                '`NameError`',
                'Misspelled name, or used before assignment',
                'Check spelling and scope',
              ],
              ['`TypeError`', 'Type mismatch, e.g. `"1" + 1`', 'Print `type()` of both sides'],
              [
                '`ValueError`',
                'Right type, wrong value, e.g. `int("abc")`',
                'Check where the input came from',
              ],
              ['`IndexError`', 'Index out of range', 'Print the length, check the bounds'],
              ['`KeyError`', 'Key missing from a dict', 'Use `.get()` or test with `in`'],
            ],
          },
          { t: 'h', text: 'Indentation is syntax, not layout' },
          {
            t: 'p',
            text: 'Python marks blocks with indentation, and indentation must agree within a block. Mixing tabs and spaces raises `TabError`; set your editor to insert four spaces for Tab.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 2-2 Indentation decides meaning',
            code: `total = 0
for n in (1, 2, 3):
    total += n
    print("adding", total)   # prints every iteration

print("done", total)         # prints once, after the loop

# Dedent the second line by one level and it runs once, outside the loop,
# with total equal to 3 (the last intermediate value)`,
          },
          { t: 'h', text: 'Comments and docstrings' },
          {
            t: 'p',
            text: '`#` starts a line comment, for the reader. A triple-quoted string on the first line of a function or module is a docstring, read by `help()` and `pydoc`. Comments explain why; code expresses what; the two should not repeat each other.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 2-3 Two ways to read a docstring',
            code: `def normalize(name: str) -> str:
    """Trim the ends and collapse internal whitespace to single spaces.

    >>> normalize("  Ada   Lovelace ")
    'Ada Lovelace'
    """
    return " ".join(name.split())


print(normalize.__doc__.splitlines()[0])
help(normalize)          # friendlier inside the REPL`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Three REPL shortcuts',
            text: '`_` holds the previous expression’s result; `dir(obj)` lists available attributes; `help(obj.method)` shows the documentation. No browser needed to look up the standard library.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 2-1: change Example 2-1 to read the temperature from the command line (`python temp.py 37`), printing usage when no argument is given.',
              'Exercise 2-2: write a program that deliberately raises `TypeError`, `ValueError` and `IndexError` once each; copy the three tracebacks and label each layer.',
              'Exercise 2-3: compute `2 ** 100` and `2.0 ** 100` in the REPL, then explain the difference.',
              'Exercise 2-4: write `minutes_to_hhmm(minutes)` turning 145 into `2:25`, with a docstring.',
              'Exercise 2-5: turn the docstring in Example 2-3 into a doctest and run it with `python -m doctest`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 2-1 reference',
            text: '`import sys`, read `sys.argv[1:]`; on an empty list `print("usage: python temp.py <celsius>")` and `sys.exit(1)`. Convert with `try/except ValueError` so bad input still exits with code 1.',
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 2-4 reference',
            text: '`hours, mins = divmod(minutes, 60)`, return `f"{hours}:{mins:02d}"`. `divmod` gives quotient and remainder at once, clearer than two separate divisions.',
          },
        ],
        takeaways: [
          'Verify version and path right after installing, or you will fight environment problems into chapter 3.',
          'Read tracebacks bottom-up: the last line is the type, above it the call chain, and `^^^^` marks the exact spot.',
          'Indentation is syntax; comments explain why; docstrings describe the interface.',
        ],
      },
      {
        id: 'py-objects',
        title: 'Names, Variables and the Object Model',
        lead: 'A Python variable is not a box but a label stuck onto an object. Get labels, objects and assignment straight and half of your future bugs never happen.',
        blocks: [
          {
            t: 'p',
            text: 'In C a variable is a piece of memory; in Python a variable is only a name, and the name points at an object. Assignment does not copy the object, it moves a label onto another object. Once that lands, “why did changing b change a” stops being mysterious.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Use `id()`, `type()` and `is` to explain how names and objects relate;',
              'Tell mutable from immutable objects and see how that affects assignment and arguments;',
              'Explain why a default argument must not be `[]`, and how to fix it.',
            ],
          },
          { t: 'h', text: 'Names, objects, references' },
          {
            t: 'p',
            text: 'Every object has three things: a type, an identity (`id`, effectively its address) and a value. A name is just a reference to an object. ==Assignment never copies an object; it only changes which object a name points at==.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 3-1 Two names, one object',
            code: `a = [1, 2, 3]
b = a                 # not a copy: a second label on the same list
b.append(4)

print(a)              # [1, 2, 3, 4]
print(a is b)         # True: the same object
print(id(a) == id(b)) # True

c = a.copy()          # shallow copy: a new object
c.append(5)
print(a, c)           # [1, 2, 3, 4] [1, 2, 3, 4, 5]`,
          },
          {
            t: 'p',
            text: 'If you mean an independent copy, copy explicitly: `.copy()` or `list(a)` for lists, `.copy()` for dicts, `copy.deepcopy()` for nested structures.',
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'A shallow copy copies only the first level',
            text: '`copy.copy` still holds references to the elements of the new list. In the grid built by `[[0] * 3] * 3` the three rows are one list — change a cell and all three change.',
          },
          { t: 'h', text: 'Mutable and immutable' },
          {
            t: 'p',
            text: '`int`, `float`, `str`, `tuple` and `frozenset` are immutable: any “modification” creates a new object. `list`, `dict`, `set` and instances of user classes are mutable by default. ==Immutable objects can be shared safely; mutable objects need an owner==.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 3-2 “Modifying” an immutable object builds a new one',
            code: `s = "abc"
print(id(s))       # e.g. 140245...
s += "d"
print(id(s))       # different: "abcd" was built and the old object released

t = (1, 2, 3)
# t[0] = 9         # TypeError: 'tuple' object does not support item assignment

# but a tuple holding a mutable object still lets you mutate inside
box = ([1, 2], "x")
box[0].append(3)
print(box)         # ([1, 2, 3], 'x')`,
          },
          {
            t: 'p',
            text: 'A tuple being immutable means its stored references cannot be replaced, not that the objects they point at cannot change. This is widely misread.',
          },
          { t: 'h', text: 'Arguments: references, not copies' },
          {
            t: 'p',
            text: 'Python uses call by object reference. The function receives a reference to the object: mutating a mutable object inside is visible to the caller; rebinding the parameter only affects the local name.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 3-3 Two kinds of “modification”',
            code: `def append_zero(items):
    items.append(0)          # mutates the object: caller sees it


def rebind(items):
    items = [99]             # rebinds the local name: caller does not


data = [1, 2]
append_zero(data)
print(data)                  # [1, 2, 0]

rebind(data)
print(data)                  # [1, 2, 0]: unchanged`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Default arguments are evaluated once, at definition',
            text: 'The `[]` in `def add(item, box=[])` is created when the function is defined and every call shares it. Write `box=None` and `if box is None: box = []` inside.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 3-4 The default-argument trap, fixed',
            code: `def bad(item, box=[]):
    box.append(item)
    return box


print(bad(1))     # [1]
print(bad(2))     # [1, 2]  <- expected [2]


def good(item, box=None):
    if box is None:
        box = []
    box.append(item)
    return box


print(good(1), good(2))   # [1] [2]`,
          },
          { t: 'h', text: 'is and ==' },
          {
            t: 'p',
            text: '`==` compares values, `is` compares identity. Use `is` for “the same object”, `==` for “equal contents”. The only place `is` is mandatory is comparison against `None`, `True` and `False`.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 3-5 Two kinds of equality',
            code: `a = [1, 2]
b = [1, 2]

print(a == b)     # True: same contents
print(a is b)     # False: two objects

x = None
print(x is None)  # the idiomatic form
print(x == None)  # works, but linters complain`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Small integers and short strings are cached',
            text: 'CPython caches integers from -5 to 256 and some short strings, so `a = 256; b = 256; a is b` may be True. That is an implementation detail — ==never rely on it==.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 3-1: explain the difference between `a = [1, 2]; b = a; b += [3]` and `b = b + [3]`, with a snippet proving each.',
              'Exercise 3-2: write `add_all(target, values)` appending each element of values to target, raising `TypeError` if target is not a list.',
              'Exercise 3-3: fix the default-argument problem here: `def log(msg, history={}): history[msg] = 1; return history`.',
              'Exercise 3-4: does `x = (1, [2, 3]); x[1].append(4)` raise? Write your answer first, then run it.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 3-4 reference',
            text: 'It does not raise; the result is `(1, [2, 3, 4])`. A tuple’s immutability means its references cannot be replaced, while the list at `x[1]` is still mutable.',
          },
        ],
        takeaways: [
          'Assignment changes which object a name points at; copy explicitly when you need an independent object.',
          'Mutating a mutable object inside a function is visible to the caller; rebinding the name is not.',
          'Default arguments are evaluated once, so mutable defaults must be `None` with initialisation inside.',
        ],
      },
      {
        id: 'py-numbers',
        title: 'Numbers, Booleans and Precision',
        lead: '0.1 + 0.2 not equalling 0.3 is not a Python bug but the definition of binary floating point. Know where numbers break before money goes wrong.',
        blocks: [
          {
            t: 'p',
            text: 'Python’s `int` is arbitrary precision, `float` is IEEE-754 double, and `bool` is a subclass of `int`. Each has its own trap: integers never overflow but get slower, floats round, and booleans participate in arithmetic as 0 and 1.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Explain `0.1 + 0.2 != 0.3`, and know when to switch to `Decimal`;',
              'Tell apart `/`, `//` and `%` on negative numbers;',
              'Use short-circuiting and truthiness to write shorter conditions.',
            ],
          },
          { t: 'h', text: 'Integers: no ceiling, but a cost' },
          {
            t: 'p',
            text: 'Python 3 has one integer type — `2 ** 1000` just works. The cost is that past the machine word size arithmetic becomes multi-word and slower than fixed-width integers. ==Business code rarely notices; only big-number multiplication inside loops does==.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 4-1 Big integers and bases',
            code: `print(2 ** 100)            # 1267650600228229401496703205376
print(len(str(2 ** 100)))  # 31 digits

print(0b1010, 0o17, 0xFF)  # 10 15 255: binary, octal, hex literals
print(bin(10), oct(15), hex(255))

# underscores are readability only, not part of the value
budget = 1_000_000
print(budget == 1000000)   # True`,
          },
          { t: 'h', text: 'Floats: the error that representation brings' },
          {
            t: 'p',
            text: 'The decimal 0.1 is a repeating fraction in binary and gets truncated when stored in 53 bits of mantissa. Add two truncated numbers and the error surfaces. Not insufficient precision — ==the representation simply cannot express it==.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 4-2 Where the error comes from',
            code: `print(0.1 + 0.2)                 # 0.30000000000000004
print(0.1 + 0.2 == 0.3)          # False

from decimal import Decimal
print(Decimal("0.1") + Decimal("0.2"))       # 0.3
print(Decimal("0.1") + Decimal("0.2") == Decimal("0.3"))  # True

# compare floats with a tolerance, not with ==
import math
print(math.isclose(0.1 + 0.2, 0.3))          # True`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Never store money in a float',
            text: 'The error in `0.1 + 0.2` becomes a visible discrepancy after tens of thousands of transactions. Money belongs in `Decimal`, or in integer cents — there is no third safe option.',
          },
          { t: 'h', text: 'Division and remainder: direction on negatives' },
          {
            t: 'p',
            text: '`/` always returns a float; `//` floors rather than truncating towards zero; `%` takes the sign of the divisor. Those three rules decide what `divmod` gives you with negative numbers.',
          },
          {
            t: 'table',
            head: ['Expression', 'Result', 'Note'],
            rows: [
              ['`7 / 2`', '3.5', 'True division, always float'],
              ['`7 // 2`', '3', 'Floor division'],
              ['`-7 // 2`', '-4', 'Floors towards negative infinity, not -3'],
              ['`7 % 3`', '1', 'Remainder'],
              ['`-7 % 3`', '2', 'Sign follows the divisor'],
              ['`divmod(-7, 3)`', '(-3, 2)', 'q*3 + r == -7'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 4-3 Converting durations with divmod',
            code: `def split_duration(seconds: int) -> str:
    minutes, sec = divmod(seconds, 60)
    hours, minutes = divmod(minutes, 60)
    return f"{hours:02d}:{minutes:02d}:{sec:02d}"


print(split_duration(3725))   # 01:02:05
print(split_duration(59))     # 00:00:59`,
          },
          { t: 'h', text: 'Booleans and truthiness' },
          {
            t: 'p',
            text: '`bool` is a subclass of `int`, so `True == 1`. Any object is truthy or falsy in a condition: empty containers, 0, `None` and empty strings are false, everything else true. Short-circuiting means `a and b` returns a without evaluating b when a is falsy.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 4-4 Short-circuiting and defaults',
            code: `name = ""
display = name or "anonymous"     # empty string is falsy, take the right side
print(display)

count = 0
print(count or 10)                # 10: note that 0 counts as falsy too

# and returns an operand, not True/False
print([] and "x")                 # []
print([1] and "x")                # x

# an explicit None check is clearer than leaning on truthiness
if count is not None:
    pass`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`and` / `or` return operands',
            text: '`x = value or default` is safe only when every falsy value should be replaced. If 0 or an empty string is legitimate, write `default if value is None else value`.',
          },
          { t: 'h', text: 'Bit operations' },
          {
            t: 'p',
            text: '`&`, `|`, `^`, `~`, `<<` and `>>` work on the binary digits of integers. They appear in permission bits, flags and hash functions; day-to-day business code rarely needs them.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 4-5 Permissions as bits',
            code: `READ, WRITE, EXEC = 0b001, 0b010, 0b100

role = READ | WRITE          # 0b011
print(role & READ)           # 1: has read permission
print(bool(role & EXEC))     # False

role |= EXEC                 # add execute
role &= ~WRITE               # remove write
print(bin(role))             # 0b101`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Do not use bit tricks for clever booleans',
            text: '`if flags & 4:` behaves surprisingly when flags is negative or not an integer. Favour readability; keep bit operations for genuinely bit-level data.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 4-1: write `money_sum(values)` taking integer cents and returning a money string, with no float anywhere.',
              'Exercise 4-2: work out `-9 % 5` and `-9 // 5` on paper, then verify.',
              'Exercise 4-3: write `is_close(a, b, tol=1e-9)` without `math.isclose`, and test three cases.',
              'Exercise 4-4: implement add/remove/check for role permissions with bit operations.',
              'Exercise 4-5: explain why `0.1 * 3 == 0.3` is False while `0.25 * 3 == 0.75` is True.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 4-5 reference',
            text: 'Neither 0.1 nor 0.3 has an exact finite binary form, so the product after rounding differs from the literal 0.3; 0.25 and 0.75 are sums of negative powers of two and are exact.',
          },
        ],
        takeaways: [
          'A float is a binary approximation; money and exact comparison need Decimal or integer cents.',
          '`//` floors and `%` takes the divisor’s sign, which is not what intuition suggests for negatives.',
          '`and`/`or` return operands, and 0 plus empty strings are falsy — be careful using them as defaults.',
        ],
      },
      {
        id: 'py-strings',
        title: 'Strings and Text Processing',
        lead: 'Text is what most programs really read and write. Slicing, formatting and encoding learned properly end the guessing around logs and user input.',
        blocks: [
          {
            t: 'p',
            text: '`str` is an immutable sequence of Unicode code points. Immutability means every “modification” builds a new string, so heavy concatenation in a loop degrades to quadratic time — the most common beginner performance trap.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Use indexing, slicing and negative indices without off-by-one errors;',
              'Format with f-strings: alignment, zero padding, thousands separators, debug output;',
              'Tell characters from bytes, and know when UTF-8 must be explicit.',
            ],
          },
          { t: 'h', text: 'Indexing and slicing' },
          {
            t: 'p',
            text: 'Indices start at 0 and negative indices count from the end. A slice `s[start:stop:step]` takes a half-open range; either end may run past the string without an error, unlike indexing.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 5-1 Slicing does not go out of range',
            code: `s = "python"
print(s[0], s[-1])        # p n
print(s[1:4])             # yth
print(s[:3], s[3:])       # pyt hon
print(s[::-1])            # nohtyp: reversed
print(s[::2])             # pto

print(s[99:100])          # empty string, no error
# print(s[99])            # IndexError`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Slicing returns a new object',
            text: '`s[:]` is a shallow copy: contents unchanged, object new. A slice costs O(k) in the result length, which matters when slicing large texts repeatedly.',
          },
          { t: 'h', text: 'Common methods and what they return' },
          {
            t: 'p',
            text: 'String methods always return a new string; none modify in place. Predicate methods (`startswith`, `isalpha`) return booleans, cleaning methods (`strip`, `replace`) return new strings, splitting methods return lists.',
          },
          {
            t: 'table',
            head: ['Method', 'Purpose', 'Watch out'],
            rows: [
              [
                '`strip()`',
                'Trim both ends (optionally a character set)',
                'Does not touch the middle',
              ],
              [
                '`split(sep)`',
                'Split on a separator; whitespace by default',
                'Runs of whitespace collapse',
              ],
              ['`join(seq)`', 'Join a sequence with this string', 'Every element must be `str`'],
              ['`replace(a, b, n)`', 'Replace at most n times', 'Returns a new string'],
              ['`startswith` / `endswith`', 'Prefix/suffix test', 'Accepts a tuple of options'],
              ['`find` / `index`', 'Locate a substring', '`find` returns -1, `index` raises'],
              ['`casefold()`', 'Aggressive case folding', 'Better than `lower()` for comparison'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 5-2 Cleaning one log line',
            code: `line = "  ERROR  2026-11-19  disk full  "

level, date, message = line.strip().split(None, 2)
print(level, date, message)      # ERROR 2026-11-19 disk full

print(message.startswith(("disk", "cpu")))   # True
print("-".join(["a", "b", "c"]))             # a-b-c

# join for repeated concatenation, never +=
parts = [str(i) for i in range(5)]
print("".join(parts))            # 01234`,
          },
          { t: 'h', text: 'f-strings: formatting in one go' },
          {
            t: 'p',
            text: 'An f-string takes expressions inside braces, with a format spec after the colon: width, alignment, precision, type. Append `=` to an expression to print both it and its value while debugging.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 5-3 Common format specs',
            code: `name, score = "Ada", 0.8734

print(f"{name}: {score:.1%}")        # Ada: 87.3%
print(f"{1234567:,}")                # 1,234,567
print(f"{42:05d}")                   # 00042
print(f"{'left':<8}|{'right':>8}|")  # left aligned / right aligned
print(f"{score=}")                   # score=0.8734: the debug form

from datetime import date
print(f"{date(2026, 11, 19):%Y/%m/%d}")   # 2026/11/19`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'No side effects inside f-strings',
            text: '`f"{pop()}"` really pops the element. Formatting should be read-only; compute anything with side effects into a variable first.',
          },
          { t: 'h', text: 'Characters versus bytes' },
          {
            t: 'p',
            text: 'A Python 3 `str` is a sequence of code points, so `len("中文")` is 2. Writing to a file or a socket encodes it to bytes, UTF-8 by default; ==always pass `encoding="utf-8"` when opening text files==, or Windows may open it as GBK and fail on the first Chinese character.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 5-4 Where str ends and bytes begin',
            code: `text = "中文abc"
print(len(text))                 # 5 characters
data = text.encode("utf-8")
print(len(data))                 # 9 bytes: 3+3+1+1+1

print(data.decode("utf-8"))      # 中文abc
print(text.encode("utf-8").hex())  # e4b8ade69687616263

# error handling for bytes that are not valid
print(b"\\xff".decode("utf-8", errors="replace"))   # a replacement character`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Normalise before comparing',
            text: 'Full-width spaces and different Unicode forms of `é` both make `==` fail. Normalise with `unicodedata.normalize("NFC", s)` and `casefold()` when comparing user input.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 5-1: write `truncate(text, limit)` adding an ellipsis, without cutting a character in half.',
              'Exercise 5-2: turn `"2026-11-19"` into `"2026年11月19日"` without hard-coded slice positions.',
              'Exercise 5-3: count word frequencies ignoring case and punctuation, printing the top three.',
              'Exercise 5-4: explain the difference between `len("汉")` and `len("汉".encode())`.',
              'Exercise 5-5: write a palindrome check ignoring spaces and case.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 5-4 reference',
            text: '`len("汉")` is 1 code point; `len("汉".encode())` is 3 UTF-8 bytes. Characters and bytes are different units, and interface limits are usually in bytes.',
          },
        ],
        takeaways: [
          'Slices are half-open and never raise; reverse with `[::-1]`.',
          'Format specs cover alignment, precision, thousands separators and date formats.',
          '`str` is characters, bytes are the encoding; be explicit about UTF-8 on every file.',
        ],
      },
      {
        id: 'py-sequences',
        title: 'Lists, Tuples and the Sequence Protocol',
        lead: 'Lists are the most-used container and the easiest place to get burned by aliasing and slice assignment. This chapter separates “modified in place” from “became a new object”.',
        blocks: [
          {
            t: 'p',
            text: '`list` is mutable and `tuple` is not, and both share one sequence protocol: indexing, slicing, `len`, `in`, iteration. Understanding the protocol matters more than memorising methods — any object that implements it can be handled with the same code.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Tell apart the semantics and cost of `append`, `extend`, `+` and `+=`;',
              'Write stable, readable sorts with `sort(key=...)`;',
              'Explain the aliasing trap in nested lists and initialise a 2-D structure correctly.',
            ],
          },
          { t: 'h', text: 'Adding, removing and their costs' },
          {
            t: 'p',
            text: 'A list is a dynamic array underneath: appending at the tail is amortised O(1), inserting at the head is O(n), and so is deleting from the middle. Knowing that is what stops you calling `pop(0)` inside a loop.',
          },
          {
            t: 'table',
            head: ['Operation', 'Written as', 'Cost'],
            rows: [
              ['Append at the tail', '`lst.append(x)`', 'O(1) amortised'],
              ['Merge another list', '`lst.extend(other)`', 'O(k)'],
              ['Insert anywhere', '`lst.insert(i, x)`', 'O(n)'],
              ['Remove by value', '`lst.remove(x)`', 'O(n)'],
              ['Pop from the tail', '`lst.pop()`', 'O(1)'],
              ['Pop from the head', '`lst.pop(0)`', 'O(n) — use `collections.deque`'],
              ['Test membership', '`x in lst`', 'O(n) — use a set if done often'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 6-1 append versus extend',
            code: `a = [1, 2]
a.append([3, 4])
print(a)          # [1, 2, [3, 4]]: the list became one element

b = [1, 2]
b.extend([3, 4])
print(b)          # [1, 2, 3, 4]: added one by one

c = [1, 2]
d = c
c += [3, 4]       # same as extend, in place
print(c, c is d)  # [1, 2, 3, 4] True: the object never changed`,
          },
          { t: 'h', text: 'Sorting: key and stability' },
          {
            t: 'p',
            text: '`list.sort()` sorts in place and returns `None`; `sorted()` returns a new list. Both are stable: equal elements keep their relative order. Use `key` to say what to sort by instead of writing a comparison function.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 6-2 Sorting on more than one key',
            code: `people = [
    {"name": "Ada", "age": 36},
    {"name": "Bob", "age": 25},
    {"name": "Cara", "age": 36},
]

by_age = sorted(people, key=lambda p: p["age"])          # stable
print([p["name"] for p in by_age])                       # Bob Ada Cara

by_age_then_name = sorted(people, key=lambda p: (p["age"], p["name"]))
print([p["name"] for p in by_age_then_name])             # Bob Ada Cara

words = ["banana", "Apple", "cherry"]
print(sorted(words, key=str.casefold))                   # case-insensitive`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'sort() returns None',
            text: '`x = lst.sort()` leaves x as `None`. Want a new list? Use `sorted(lst)`. Sorting in place? Do not assign the result.',
          },
          { t: 'h', text: 'Slice assignment and the aliasing trap' },
          {
            t: 'p',
            text: 'Slice assignment replaces a stretch in one go, and the replacement may be a different length — a capability only lists have. A 2-D list must be built with a comprehension: `[[0] * 3] * 3` gives three references to one list.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 6-3 Slice assignment and 2-D initialisation',
            code: `lst = [1, 2, 3, 4, 5]
lst[1:3] = ["a", "b", "c"]
print(lst)                 # [1, 'a', 'b', 'c', 4, 5]

lst[1:4] = []              # delete a stretch
print(lst)                 # [1, 4, 5]

grid_bad = [[0] * 3] * 3
grid_bad[0][0] = 1
print(grid_bad)            # all three rows changed

grid = [[0] * 3 for _ in range(3)]
grid[0][0] = 1
print(grid)                # only the first row changed`,
          },
          { t: 'h', text: 'Tuples: the immutable sequence' },
          {
            t: 'p',
            text: 'A tuple usually stands for “one record” or “several return values”. It unpacks, it can be a dict key when every element is hashable, and it uses less memory than a list. A one-element tuple needs the comma: `(1,)`.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 6-4 Unpacking and naming',
            code: `point = (3, 5)
x, y = point
print(x, y)                 # 3 5

first, *rest = (1, 2, 3, 4)
print(first, rest)          # 1 [2, 3, 4]

def min_max(values):
    return min(values), max(values)

low, high = min_max([3, 1, 4, 1, 5])
print(low, high)            # 1 5

print((1,))                 # a one-element tuple
print(type((1)))            # int: no comma, so it is just an integer`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'The three methods behind the sequence protocol',
            text: '`__len__`, `__getitem__` and `__contains__` decide what `len()`, `[]` and `in` do. Implement them on your own class and it drops straight into a `for` loop.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 6-1: write `dedupe(seq)` that removes duplicates while keeping first-occurrence order, in O(n).',
              'Exercise 6-2: transpose a 3×4 matrix into 4×3 with a comprehension, no NumPy.',
              'Exercise 6-3: given a list of student scores, return the top three (ties allowed) and say what sorting stability does here.',
              'Exercise 6-4: explain why looping `pop(0)` over a list of 100,000 elements is very slow, and give the alternative.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 6-1 reference',
            text: 'Keep an output list and a `seen = set()`: for each element, add it only if it is not in `seen`. This needs hashable elements; when they are not, fall back to `x not in out`.',
          },
        ],
        takeaways: [
          'Tail operations are cheap and head operations are expensive; use `deque` when you push and pop at the front.',
          '`sort()` sorts in place and returns `None`; `sorted()` returns a new list; both are stable.',
          'Build 2-D structures with a comprehension — `[[0]*n]*m` produces m aliases of one row.',
        ],
      },
      {
        id: 'py-dicts',
        title: 'Dictionaries, Sets and Hashing',
        lead: 'The dictionary is the most important data structure in Python: modules, classes, JSON and configuration all rest on it. Understand hashing and you know why a key cannot be a list.',
        blocks: [
          {
            t: 'p',
            text: 'A `dict` maps keys to values; a `set` is a dict with keys and no values. Both are hash tables, so lookup is O(1) on average. The price is that keys must be hashable: immutable, with a stable hash.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Handle missing keys with `get`, `setdefault` and `defaultdict`;',
              'Explain why a list cannot be a key while a tuple can;',
              'Use sets for deduplication and union/intersection, knowing they do not preserve order.',
            ],
          },
          { t: 'h', text: 'Basic operations and missing keys' },
          {
            t: 'p',
            text: '`d[key]` raises `KeyError` when the key is absent, and that is deliberate: silently returning `None` pushes the mistake further away. When absence is genuinely allowed, say so with `get` and an explicit default.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 7-1 Three ways to supply a default',
            code: `counts = {"apple": 2}

print(counts.get("apple", 0))     # 2
print(counts.get("pear", 0))      # 0

# setdefault: insert the default if the key is missing, then return it
counts.setdefault("pear", 0)
print(counts)                     # {'apple': 2, 'pear': 0}

from collections import defaultdict

bag = defaultdict(int)
for word in "a b a c a".split():
    bag[word] += 1
print(dict(bag))                  # {'a': 3, 'b': 1, 'c': 1}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'd[k] += 1 raises KeyError on a missing key',
            text: 'For counting, either seed with `d[k] = d.get(k, 0) + 1`, or use `defaultdict(int)`, or use `collections.Counter`.',
          },
          { t: 'h', text: 'Hashing: why keys must be hashable' },
          {
            t: 'p',
            text: 'A hash table uses `hash(key)` to decide where to store an entry. If the key’s contents change, the hash changes and the stored position can no longer be found. Hence ==mutable objects cannot be keys==; a tuple can, provided each of its elements is hashable.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 7-2 Hashable and not hashable',
            code: `print(hash("abc") == hash("abc"))     # True: same content, same hash
print(hash((1, 2)) == hash((1, 2)))   # True

try:
    hash([1, 2])
except TypeError as err:
    print("lists are not hashable:", err)

# a tuple containing a list is no better
try:
    hash((1, [2]))
except TypeError as err:
    print("nested mutability also fails:", err)`,
          },
          { t: 'h', text: 'Iteration, merging and order' },
          {
            t: 'p',
            text: 'Dictionaries have guaranteed insertion order since 3.7. Do not change the size while iterating or you get `RuntimeError`; to modify as you go, copy the key list first or build a new dict with a comprehension.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 7-3 Merging and filtering',
            code: `a = {"x": 1, "y": 2}
b = {"y": 20, "z": 30}

merged = {**a, **b}          # the later value wins
print(merged)                # {'x': 1, 'y': 20, 'z': 30}

print(a | b)                 # 3.9+, same meaning as an operator

prices = {"tea": 12, "coffee": 28, "water": 3}
cheap = {k: v for k, v in prices.items() if v < 20}
print(cheap)                 # {'tea': 12, 'water': 3}

for key, value in prices.items():
    print(key, value)`,
          },
          { t: 'h', text: 'Sets: deduplication and set algebra' },
          {
            t: 'p',
            text: 'Sets do not preserve order, do not allow duplicates, and look up in O(1). They are the right tool for “have I seen this” and for union/intersection/difference. When deduplication must keep order, use `dict.fromkeys`.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 7-4 Set operations and ordered deduplication',
            code: `a = {1, 2, 3}
b = {3, 4}

print(a | b)      # union {1, 2, 3, 4}
print(a & b)      # intersection {3}
print(a - b)      # difference {1, 2}
print(a ^ b)      # symmetric difference {1, 2, 4}

# ordered deduplication: dict keys are unique and ordered
words = ["b", "a", "b", "c"]
print(list(dict.fromkeys(words)))   # ['b', 'a', 'c']`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'in costs different things',
            text: '`x in list` is O(n); `x in set` and `x in dict` are O(1). If a loop tests membership, convert the container to a set first.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 7-1: count word frequencies in a passage and print the three most common words with their counts.',
              'Exercise 7-2: given two lists, return the elements that appear only in the first, keeping their order.',
              'Exercise 7-3: explain what `d = {}; d[[1]] = 1` raises, and why.',
              'Exercise 7-4: write `group_by(items, key_fn)` returning `dict[str, list]`.',
              'Exercise 7-5: decide whether two strings are anagrams using sets or counters.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 7-5 reference',
            text: 'After lowercasing and dropping spaces, compare the two `sorted(...)` results, or compare two `Counter` objects. The first is O(n log n), the second O(n).',
          },
        ],
        takeaways: [
          'Handle missing keys with `get` / `setdefault` / `defaultdict` instead of wrapping normal flow in `try`.',
          'Keys must be hashable — immutable with stable content: a list fails, a tuple passes.',
          'Sets are for deduplication and set algebra; for ordered deduplication use `dict.fromkeys`.',
        ],
      },
      {
        id: 'py-flow',
        title: 'Control Flow and Loops',
        lead: 'Everyone can write an if and a loop, but `for ... else`, `while ... else` and the difference between `break` and `return` decide whether the code needs a flag variable.',
        blocks: [
          {
            t: 'p',
            text: 'Python has no `switch` (until `match` arrived in 3.10), so conditions go through `if/elif/else`; loops use `for` over an iterable, and `while` for “I do not know how many times”.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Replace the “found it or not” flag with `for ... else`;',
              'Know the bounds and step of `range` and stop writing off-by-one loops;',
              'Handle multi-branch structures with `match` (3.10+).',
            ],
          },
          { t: 'h', text: 'Writing if, and what counts as true' },
          {
            t: 'p',
            text: 'A condition is converted to a boolean implicitly: empty containers, 0, `None` and the empty string are false. `is None` and `== 0` are not interchangeable — one tests identity, the other value.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 8-1 Conditions and chained comparison',
            code: `score = 87

if 90 <= score <= 100:
    grade = "A"
elif 80 <= score < 90:
    grade = "B"
else:
    grade = "C"

print(grade)                       # B

# conditional expression (ternary)
label = "pass" if score >= 60 else "fail"
print(label)

# note: 0 and False are equivalent in a condition but not the same thing
count = 0
print(bool(count), count == 0, count is None)   # False True False`,
          },
          { t: 'h', text: 'for and range' },
          {
            t: 'p',
            text: '`range(stop)` runs from 0 to stop-1; `range(start, stop, step)` is half-open. `range` is lazy — it never materialises a list, so `10 ** 9` will not exhaust memory.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 8-2 Four common iteration shapes',
            code: `for i in range(3):
    print(i)                      # 0 1 2

for i in range(5, 0, -2):
    print(i)                      # 5 3 1

names = ["Ada", "Bob"]
for index, name in enumerate(names, start=1):
    print(index, name)            # 1 Ada / 2 Bob

for left, right in zip(names, names[1:]):
    print(left, "->", right)      # Ada -> Bob`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not modify the list you are looping over',
            text: 'Deleting an element shifts the indices and you skip the next one. To filter, build a new list with a comprehension; to delete in place, iterate backwards or collect the items and delete them afterwards.',
          },
          { t: 'h', text: 'break, continue and else' },
          {
            t: 'p',
            text: '`else` belongs to the loop, not the `if`: it runs when the loop finished normally, without being interrupted by `break`. That is exactly “I searched everywhere and found nothing”, with no `found` flag.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 8-3 for-else to test primality',
            code: `def is_prime(n: int) -> bool:
    if n < 2:
        return False
    for divisor in range(2, int(n ** 0.5) + 1):
        if n % divisor == 0:
            break
    else:
        return True
    return False


print([n for n in range(2, 20) if is_prime(n)])
# [2, 3, 5, 7, 11, 13, 17, 19]`,
          },
          { t: 'h', text: 'while and its exit condition' },
          {
            t: 'p',
            text: '`while` fits “keep going as long as the condition holds”. Before writing one, settle three things: the initial state, the loop invariant, and the exit condition. Miss one and you have written an infinite loop.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 8-4 The shape of a guessing loop (no input)',
            code: `def guess_loop(secret: int, guesses: list[int]) -> int:
    """How many guesses it took; -1 if the list runs out."""
    attempts = 0
    for guess in guesses:
        attempts += 1
        if guess == secret:
            return attempts
        if attempts >= 10:
            break
    return -1


print(guess_loop(7, [1, 3, 7]))   # 3
print(guess_loop(7, [1, 3]))      # -1`,
          },
          { t: 'h', text: 'match: multi-branch structure' },
          {
            t: 'p',
            text: '`match` from 3.10 is not a plain `switch`: it does pattern matching, destructuring tuples, dicts and class instances, with guards. Branches are tried top to bottom and the first hit runs.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 8-5 Parsing a command with match',
            code: `def handle(command: tuple) -> str:
    match command:
        case ("add", item):
            return f"added {item}"
        case ("remove", item) if item:
            return f"removed {item}"
        case ("list",):
            return "listed everything"
        case _:
            return "unknown command"


print(handle(("add", "milk")))     # added milk
print(handle(("list",)))          # listed everything`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'case _ is the fallback',
            text: 'Without a `_` branch, a command matching no pattern silently skips the whole `match` — a quiet bug. Write the fallback out of habit.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 8-1: use `for ... else` to decide whether a list contains a negative number, with no flag variable.',
              'Exercise 8-2: print the numbers from 1 to 100 divisible by 3 but not by 5.',
              'Exercise 8-3: use `while` to keep halving a number until it drops below 1, and return how many divisions it took.',
              'Exercise 8-4: implement a tiny calculator with `match`, taking command tuples like `("+", 1, 2)`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 8-4 reference',
            text: 'A pattern such as `case ("+", a, b)` destructures directly. Handle division by zero separately with `case ("/", a, 0)` and return an error message; other divisions fall through to `case ("/", a, b)`.',
          },
        ],
        takeaways: [
          '`for ... else` means “finished without break”, which reads better than a flag variable.',
          '`range` is half-open and lazy; never modify the list you are iterating.',
          '`match` is pattern matching — remember the `case _` fallback.',
        ],
      },
      {
        id: 'py-functions',
        title: 'Functions: Arguments, Scope and Closures',
        lead: 'A function is the first boundary in your code. How arguments are passed, where names are looked up and what a closure captures decide whether it can be reused.',
        blocks: [
          {
            t: 'p',
            text: 'A Python function is a first-class object: assignable to a name, passable as an argument, returnable. `def` merely binds a function object to a name, exactly as `x = 1` binds an integer.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Tell positional, keyword, `*args` and `**kwargs` apart;',
              'Handle state without reaching for `global`/`nonlocal`;',
              'Write a correct closure, knowing the late-binding trap for loop variables.',
            ],
          },
          { t: 'h', text: 'The four shapes of a parameter list' },
          {
            t: 'p',
            text: 'Calls pass by position or by keyword; definitions can mark positional-only with `/` and keyword-only with `*`. Both make an interface harder to misuse.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 9-1 Parameter shapes at a glance',
            code: `def connect(host, port, /, *, timeout=3.0, retries=2):
    return f"{host}:{port} timeout={timeout} retries={retries}"


print(connect("localhost", 5432))
print(connect("localhost", 5432, timeout=1.0))

# connect(host="x", port=1)   # TypeError: host/port are positional-only
# connect("x", 1, 5)          # TypeError: timeout is keyword-only`,
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 9-2 Variadic parameters and unpacking',
            code: `def report(title, *lines, **options):
    print(title)
    for line in lines:
        print(" -", line)
    print("options:", options)


report("build result", "compiled", "tests passed", strict=True)

args = ("a", "b")
report("packaging", *args)`,
          },
          { t: 'h', text: 'Scope: LEGB' },
          {
            t: 'p',
            text: 'Names are looked up Local → Enclosing → Global → Builtins. An assignment inside a function makes the name local, which is exactly where `UnboundLocalError` comes from: you read before assigning, but the assignment is what made it local.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 9-3 How UnboundLocalError happens',
            code: `counter = 0


def broken():
    print(counter)     # UnboundLocalError
    counter += 1       # this line makes counter a local name


def fixed():
    global counter
    counter += 1

fixed()
print(counter)         # 1`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Use global sparingly',
            text: 'Putting state in an object or passing it as an argument is easier to test than `global`. When you genuinely need a shared mutable container, mutating it is safer than rebinding the name.',
          },
          { t: 'h', text: 'Closures and late binding' },
          {
            t: 'p',
            text: 'An inner function referring to an outer variable, returned by the outer function, is a closure. It captures the variable, not the value at that moment — so functions created in a loop all see the final value.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 9-4 The closure trap inside a loop',
            code: `def make_bad():
    funcs = []
    for i in range(3):
        funcs.append(lambda: i)
    return funcs


print([f() for f in make_bad()])     # [2, 2, 2]


def make_good():
    funcs = []
    for i in range(3):
        funcs.append(lambda i=i: i)  # the default is evaluated at definition time
    return funcs


print([f() for f in make_good()])    # [0, 1, 2]`,
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 9-5 A counter kept with nonlocal',
            code: `def counter():
    count = 0

    def step(by: int = 1) -> int:
        nonlocal count
        count += by
        return count

    return step


tick = counter()
print(tick(), tick(5), tick())     # 1 6 7`,
          },
          { t: 'h', text: 'Pure functions and side effects' },
          {
            t: 'p',
            text: 'A function that returns the same output for the same input and touches no outside state is the easiest kind to test. Separating “compute” from “print or write a file” is the cheapest way to make code testable.',
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Return a value instead of printing it',
            text: 'What a function prints cannot be asserted and cannot be reused. Return the data and let the caller decide whether to print it, store it or send it.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 9-1: write `clamp(value, low=0, high=100)` where low and high may be omitted but must be passable by keyword.',
              'Exercise 9-2: write `compose(f, g)` returning `lambda x: f(g(x))`, and use it to chain two functions.',
              'Exercise 9-3: explain why `broken()` in Example 9-3 raises on the `print` line.',
              'Exercise 9-4: use a closure to allow a function to be called only three times; the fourth returns `None`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 9-4 reference',
            text: 'Outer `count = 0`, inner `nonlocal count; count += 1; if count > 3: return None`. Mind the order — incrementing before the check costs you one valid call.',
          },
        ],
        takeaways: [
          'Parameters after `*` can only be passed by keyword, which makes the interface harder to misuse.',
          'Assignment inside a function makes the name local — the usual source of `UnboundLocalError`.',
          'Closures capture variables, not values; pin the current value with a default argument when creating functions in a loop.',
        ],
      },
      {
        id: 'py-iterators',
        title: 'Iterators and Generators',
        lead: 'A for loop is a protocol, not syntax sugar. Understand `__iter__` and `__next__` and you know exactly what laziness saves.',
        blocks: [
          {
            t: 'p',
            text: 'An iterable can hand out an iterator; an iterator hands out the next value, one at a time, and raises `StopIteration` when it runs out. `for` does nothing but those two steps, once per loop.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Tell an iterable from an iterator, and know why a list can be traversed twice while a generator cannot;',
              'Write generators with `yield` and understand “pause and resume”;',
              'Process a large file with a generator expression instead of reading it into memory.',
            ],
          },
          { t: 'h', text: 'The protocol: two steps' },
          {
            t: 'p',
            text: '`iter(obj)` calls `obj.__iter__()` and gets an iterator; `next(it)` calls `it.__next__()` for the next value. A list’s `__iter__` returns a fresh iterator every time, which is why a list can be traversed repeatedly; a generator is its own iterator, so once drained it stays empty.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 10-1 A hand-written iterator',
            code: `class Countdown:
    def __init__(self, start: int):
        self.current = start

    def __iter__(self):
        return self

    def __next__(self):
        if self.current <= 0:
            raise StopIteration
        value = self.current
        self.current -= 1
        return value


print(list(Countdown(3)))   # [3, 2, 1]
print(sum(Countdown(3)))    # 6`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'An iterator can be used once',
            text: 'After `it = iter([1, 2])`, the first `list(it)` gives `[1, 2]` and the second gives `[]`. To traverse again, ask the original object for a new iterator, or store the values in a list.',
          },
          { t: 'h', text: 'Generators: replace return with yield' },
          {
            t: 'p',
            text: 'A `yield` in the body means calling the function no longer runs it — it returns a generator instead. Each `next` resumes where it stopped and local variables keep their values, which costs far less memory than computing a whole list up front.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 10-2 Reading a large file lazily',
            code: `def read_errors(path: str):
    with open(path, encoding="utf-8") as handle:
        for line in handle:              # line by line, never the whole file
            if "ERROR" in line:
                yield line.rstrip("\n")


# the consumer can stop whenever it likes; the log is never read to the end
for index, line in enumerate(read_errors("app.log")):
    print(index, line)
    if index >= 2:
        break`,
          },
          {
            t: 'p',
            text: 'A generator is lazy: nothing executes until `next` is called. That also means exceptions inside the body are raised at the moment of consumption, which makes “the function never ran” a tempting misreading while debugging.',
          },
          { t: 'h', text: 'Generator expressions' },
          {
            t: 'p',
            text: 'Turn the brackets of a list comprehension into parentheses and you have a generator expression. It builds no list, so it fits straight into consumers such as `sum`, `any` and `max`.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 10-3 Memory across three spellings',
            code: `values = range(1_000_000)

total_list = sum([n * n for n in values])   # builds a million-element list first
total_gen = sum(n * n for n in values)      # adds as it goes, no list
print(total_list == total_gen)              # True

# any / all short-circuit on a generator
print(any(n > 10 for n in [1, 5, 20, 30]))  # True, stops at 20`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Infinite sequences work too',
            text: '`itertools.count()` is an infinite generator; it is only safe with `islice` or a `for` plus `break`. `list(count())` will eat all your memory.',
          },
          { t: 'h', text: 'yield from and pipelines' },
          {
            t: 'p',
            text: '`yield from iterable` forwards values unchanged, saving a loop. Several generators can be chained into a pipeline, each stage doing one thing.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 10-4 A three-stage pipeline',
            code: `def lines(path):
    with open(path, encoding="utf-8") as handle:
        yield from handle


def non_empty(rows):
    for row in rows:
        if row.strip():
            yield row.rstrip("\n")


def with_index(rows):
    for index, row in enumerate(rows, start=1):
        yield index, row


# assembled: read file -> drop blank lines -> number them
pipeline = with_index(non_empty(lines("notes.txt")))
print(next(pipeline))`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'A generator cannot go backwards',
            text: 'There is no `previous()`. If you need to look back or access randomly, materialise the data into a list; generators suit one sequential pass only.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 10-1: write a generator `fib()` producing Fibonacci numbers forever, and take the first ten with `islice`.',
              'Exercise 10-2: write `chunks(iterable, size)` splitting any iterable into fixed-size lists.',
              'Exercise 10-3: explain why `list(zip(*matrix))` transposes a matrix, and what `zip` is doing there.',
              'Exercise 10-4: build a generator pipeline that reads a CSV and keeps rows where one column exceeds a threshold.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 10-2 reference',
            text: 'Keep a temporary list, `yield` it and clear it whenever it reaches `size`; after the loop, `yield` whatever is left once more. Forgetting that last partial chunk is the classic bug.',
          },
        ],
        takeaways: [
          '`for` is syntax around `iter()`, `next()` and catching `StopIteration`.',
          'Generators are lazy, single-use and memory-light; recreate one when you need to traverse again.',
          'Handing a generator expression to `sum`/`any`/`all` saves an entire list allocation.',
        ],
      },
      {
        id: 'py-comprehensions',
        title: 'Comprehensions and Functional Tools',
        lead: 'A comprehension is not showing off: it compresses the intent “build this container” into one line — as long as that line stays readable.',
        blocks: [
          {
            t: 'p',
            text: 'Lists, dicts and sets all have comprehensions with one shape: `[expr for var in iterable if cond]`. A generator expression is the same with parentheses. Past two levels of nesting, it usually belongs in a plain loop.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write single-level and filtered comprehensions, and know when not to;',
              'Use `zip`, `enumerate` and `sorted` with a key for pairing and ordering;',
              'Choose sensibly between `map`/`filter` and comprehensions.',
            ],
          },
          { t: 'h', text: 'Three kinds of comprehension' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 11-1 List, dict and set',
            code: `numbers = [1, 2, 3, 4, 5, 6]

squares = [n * n for n in numbers]
evens = [n for n in numbers if n % 2 == 0]
labels = {n: ("even" if n % 2 == 0 else "odd") for n in numbers}
unique_mod = {n % 3 for n in numbers}

print(squares)      # [1, 4, 9, 16, 25, 36]
print(evens)        # [2, 4, 6]
print(labels[3])    # odd
print(unique_mod)   # {0, 1, 2}`,
          },
          {
            t: 'p',
            text: 'A conditional expression `if ... else` goes before the `for` and produces the value; a filter `if` goes after the `for`. Swapping them changes the meaning entirely.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 11-2 Conditional value versus filter',
            code: `numbers = [1, 2, 3, 4]

# filter: keep only the even ones, the result gets shorter
print([n for n in numbers if n % 2 == 0])        # [2, 4]

# map: every element survives, only its value changes
print([n if n % 2 == 0 else 0 for n in numbers]) # [0, 2, 0, 4]`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'The readability line for nested comprehensions',
            text: 'Two levels, or several `if`s, and a comprehension starts to read like a regex. Write the loop with named intermediates instead; maintenance cost drops.',
          },
          { t: 'h', text: 'zip, enumerate and sort keys' },
          {
            t: 'p',
            text: '`zip` pairs several sequences by position, truncating to the shortest; `enumerate` numbers the elements; `sorted(key=...)` takes a function deciding the order. Together they cover most “tidy up this data” work.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 11-3 Pairing, numbering and ordering',
            code: `names = ["Ada", "Bob", "Cara"]
scores = [92, 78, 88]

pairs = list(zip(names, scores))
print(pairs)                              # [('Ada', 92), ('Bob', 78), ('Cara', 88)]

for rank, (name, score) in enumerate(sorted(pairs, key=lambda p: -p[1]), start=1):
    print(rank, name, score)              # 1 Ada 92 / 2 Cara 88 / 3 Bob 78

matrix = [[1, 2, 3], [4, 5, 6]]
print([list(col) for col in zip(*matrix)])   # [[1, 4], [2, 5], [3, 6]]`,
          },
          { t: 'h', text: 'map / filter: still worth it?' },
          {
            t: 'p',
            text: '`map(f, xs)` equals `[f(x) for x in xs]`, and `filter` equals a comprehension with a condition. When a named function already exists, `map` is shorter; when a condition or expression is involved, the comprehension reads better. ==Pick one style per team and stop mixing==.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 11-4 Choosing between the two',
            code: `words = ["  apple ", " Banana", "cherry  "]

cleaned = list(map(str.strip, words))            # a function exists: map is direct
long_words = [w for w in cleaned if len(w) > 5]  # a condition: comprehension is clearer

print(cleaned)
print(long_words)`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'any / all are loops in disguise',
            text: '`any(x > 0 for x in xs)` is far shorter than a loop plus a flag, and it short-circuits: iteration stops as soon as the answer is decided.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 11-1: turn `["a", "bb", "ccc"]` into `[1, 2, 3]` (lengths) in one comprehension.',
              'Exercise 11-2: given a list of student dicts, take the names of those who passed, sorted by score descending.',
              'Exercise 11-3: implement the dot product of two lists with `zip`.',
              'Exercise 11-4: rewrite a two-level nested comprehension as a loop with named intermediates, and compare readability.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 11-3 reference',
            text: '`sum(a * b for a, b in zip(xs, ys))`. Use a generator expression rather than a list to skip the intermediate allocation.',
          },
        ],
        takeaways: [
          'An `if` before the `for` replaces values; an `if` after it filters.',
          '`zip` truncates to the shortest sequence, and `zip(*matrix)` transposes.',
          'Settle on comprehensions or map/filter as a team style — not both in one file.',
        ],
      },
      {
        id: 'py-errors',
        title: 'Exceptions and Context Managers',
        lead: 'An error is not an accident to avoid but part of the interface. This chapter is about which layer catches it, and what `with` closes for you.',
        blocks: [
          {
            t: 'p',
            text: 'An exception propagates upward until somebody catches it. Catching too early swallows context; catching too late loses the chance to act. The test is simple: can this layer do anything about it? If not, let it through.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write clear error handling with `try/except/else/finally`;',
              'Define custom exceptions and preserve the original chain;',
              'Manage files, locks and connections with `with`, knowing what it stands for.',
            ],
          },
          { t: 'h', text: 'What each of the four clauses does' },
          {
            t: 'p',
            text: '`try` holds code that may fail; `except` catches only the exceptions you expect; `else` runs when nothing failed; `finally` runs either way. Putting the success path in `else` keeps the `try` block short.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 12-1 The full structure',
            code: `def parse_age(text: str) -> int:
    try:
        value = int(text)
    except ValueError as err:
        raise ValueError(f"age must be an integer, got {text!r}") from err

    if not 0 <= value <= 150:
        raise ValueError(f"age out of range: {value}")
    return value


for raw in ("18", "abc", "200"):
    try:
        print(raw, "->", parse_age(raw))
    except ValueError as err:
        print("skipped:", err)`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Never write a bare except:',
            text: '`except:` swallows `KeyboardInterrupt` and `SystemExit` along with everything else. Write `except Exception` at the very least, and a specific type whenever you can.',
          },
          { t: 'h', text: 'Exception chaining: do not lose the cause' },
          {
            t: 'p',
            text: '`raise ... from err` keeps the original exception, so the traceback shows both the immediate and the root cause. `from None` cuts the chain deliberately, which is what you want when replacing low-level detail with a public meaning.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 12-2 Two ways to chain',
            code: `class StorageError(Exception):
    """Storage failure: the only type this layer exposes."""


def load_config(path: str) -> dict:
    import json

    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle)
    except FileNotFoundError as err:
        raise StorageError(f"config file missing: {path}") from err
    except json.JSONDecodeError as err:
        raise StorageError(f"config file malformed: {path}") from err`,
          },
          {
            t: 'p',
            text: 'Callers above only need to catch `StorageError`; whether the failure was a missing file or bad JSON is none of their business. That is the value of defining exceptions per layer.',
          },
          { t: 'h', text: 'with: syntax for paired operations' },
          {
            t: 'p',
            text: '`with` calls the object’s `__enter__` and guarantees `__exit__` on the way out, exceptions included. Files, locks, database connections and temporary directories all belong here.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 12-3 A custom context manager',
            code: `import time
from contextlib import contextmanager


@contextmanager
def timed(label: str):
    start = time.perf_counter()
    try:
        yield
    finally:
        elapsed = time.perf_counter() - start
        print(f"{label}: {elapsed * 1000:.1f} ms")


with timed("read"):
    total = sum(range(100_000))
print(total)`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'contextlib.suppress',
            text: 'To ignore one specific exception, `with contextlib.suppress(FileNotFoundError):` is shorter than `try/except/pass` and says more.',
          },
          { t: 'h', text: 'Which layer should catch' },
          {
            t: 'list',
            items: [
              '**Closest to the failure**: add information, then re-raise with `from err`.',
              '**At the domain boundary**: translate technical exceptions into domain ones and hide the implementation.',
              '**At the program entry point**: print a friendly message, log it, decide the exit code.',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 12-4 A safety net at the entry point',
            code: `import sys
import logging


def main() -> int:
    try:
        run()
    except StorageError as err:
        logging.error("storage unavailable: %s", err)
        return 2
    except Exception:
        logging.exception("unexpected failure")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())`,
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 12-1: write `safe_div(a, b)` returning `None` when b is zero and the quotient otherwise, without a bare except.',
              'Exercise 12-2: define `ValidationError`, raise it uniformly when parsing user input, and preserve the original exception.',
              'Exercise 12-3: use `@contextmanager` to build a helper that creates a temporary directory on entry and removes it on exit.',
              'Exercise 12-4: explain what happens when `finally` contains a `return`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 12-4 reference',
            text: 'A `return` inside `finally` overrides whatever `try` was returning and swallows any exception in flight. It is a clear smell, and linters usually flag it.',
          },
        ],
        takeaways: [
          'Keep the `try` block to the lines that can fail, and put the success path in `else`.',
          '`raise ... from err` keeps the root cause; define exceptions per layer so callers see only domain types.',
          '`with` guarantees paired operations — use it for every file, lock and connection.',
        ],
      },
      {
        id: 'py-modules',
        title: 'Modules, Packages and Virtual Environments',
        lead: 'Past three hundred lines, code wants to be split across files. This chapter covers import lookup order, what `__name__` is for, and why every project needs its own virtual environment.',
        blocks: [
          {
            t: 'p',
            text: 'A module is a `.py` file; a package is a directory with an `__init__.py` (namespace packages may omit it, but assume it exists while learning). `import` does three things: find the file, execute it once, and cache the result in `sys.modules`.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Explain the import lookup order and what “executed only once” means;',
              'Separate script from library with `if __name__ == "__main__"`;',
              'Install dependencies in an isolated virtual environment and pin their versions.',
            ],
          },
          { t: 'h', text: 'Lookup order' },
          {
            t: 'p',
            text: 'First the `sys.modules` cache, then `sys.path` in order: the script’s directory, `PYTHONPATH`, the standard library, `site-packages`. ==Whichever module of that name comes first on the path wins== — the usual reason “I installed the package and still imported the old version”.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 13-1 Looking at sys.path',
            code: `import sys
import json

for entry in sys.path[:5]:
    print(entry)

print(json.__file__)          # where the module actually came from
print("json" in sys.modules)  # True: cached after the first import`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Never name your file json.py',
            text: 'The script directory sits at the front of `sys.path`, so a local `json.py` shadows the standard library — and the resulting error message is wonderfully confusing.',
          },
          { t: 'h', text: 'Script or module' },
          {
            t: 'p',
            text: '`__name__` is `"__main__"` when the file is run directly, and the module name when it is imported. Code that should only run on direct execution goes under `if __name__ == "__main__":`, and the file becomes both a script and an importable library.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 13-2 One file, two identities',
            code: `# tools/report.py
def build_rows(data):
    return [{"name": k, "value": v} for k, v in data.items()]


def main():
    rows = build_rows({"a": 1, "b": 2})
    for row in rows:
        print(row["name"], row["value"])


if __name__ == "__main__":
    main()`,
          },
          { t: 'h', text: 'Organising a package' },
          {
            t: 'p',
            text: 'Lay out by responsibility: `app/api`, `app/services`, `app/repo`. `__init__.py` should only re-export the public interface — anything else runs at import time, including side effects you did not want.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'A directory layout that survives',
            code: `myapp/
├── pyproject.toml
├── src/myapp/
│   ├── __init__.py        # only exports such as __version__
│   ├── cli.py             # entry point
│   ├── services/stock.py  # business logic
│   └── repo/sqlite.py     # storage
└── tests/test_stock.py`,
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 13-3 Two ways to import',
            code: `# say where it comes from; readers should not have to guess
from myapp.services.stock import add_item

# aliases are for long names, or for avoiding a collision
import numpy as np

# avoid from module import *: it pollutes the namespace and defeats linters`,
          },
          { t: 'h', text: 'Virtual environments and dependencies' },
          {
            t: 'p',
            text: 'A virtual environment is its own interpreter link plus its own `site-packages`, so projects stop interfering with each other. Installing dependencies without pinning versions hands “will this still run next month” over to luck.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 13-4 From nothing to reproducible',
            code: `python -m venv .venv
# Windows
.venv\\Scripts\\activate
# macOS / Linux
source .venv/bin/activate

pip install requests==2.32.3
pip freeze > requirements.txt

# on another machine
pip install -r requirements.txt`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Put .venv in .gitignore',
            text: 'A virtual environment is a reproducible artefact and does not belong in the repository. Commit `requirements.txt` or `pyproject.toml` instead.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 13-1: split the exercise code from chapter 11 into `stats.py` and `main.py`, guarding the entry point with `if __name__`.',
              'Exercise 13-2: create a virtual environment, install `requests`, and print its `__file__` to confirm it comes from `.venv`.',
              'Exercise 13-3: explain why `math.sqrt` fails after `from math import *`.',
              'Exercise 13-4: build a package `wordkit` with `clean.py` and `count.py`, exporting exactly two functions from `__init__.py`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 13-3 reference',
            text: '`import *` copies the names inside `math` (`sqrt`, `pi`, and so on) into the current namespace; it never binds the name `math` itself, so `math.sqrt` cannot resolve.',
          },
        ],
        takeaways: [
          '`import` checks the cache, then `sys.path`; a same-named local file shadows the standard library.',
          '`if __name__ == "__main__"` makes one file both a script and a library.',
          'One virtual environment per project, with pinned versions.',
        ],
      },
      {
        id: 'py-classes',
        title: 'Classes and Instances',
        lead: 'A class is not something you must use; it is how you draw a boundary when a group of data and a group of operations always travel together.',
        blocks: [
          {
            t: 'p',
            text: 'A class defines a kind of object: which attributes it has, what it can do. An instance is a concrete one. `self` means “this particular instance” — not a keyword, just a conventionally named first parameter.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write constructors, instance methods, class methods and static methods, and know which to use;',
              'Move validation into attribute access with `@property`;',
              'Tell class attributes from instance attributes, and stop mutable class attributes being shared by every instance.',
            ],
          },
          { t: 'h', text: 'The smallest useful class' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 14-1 An account that enforces its own rules',
            code: `class Account:
    def __init__(self, owner: str, balance: int = 0):
        if balance < 0:
            raise ValueError("initial balance cannot be negative")
        self.owner = owner
        self.balance = balance

    def deposit(self, amount: int) -> None:
        if amount <= 0:
            raise ValueError("deposit must be positive")
        self.balance += amount

    def withdraw(self, amount: int) -> None:
        if amount > self.balance:
            raise ValueError("insufficient funds")
        self.balance -= amount


acc = Account("Ada", 100)
acc.deposit(50)
acc.withdraw(30)
print(acc.balance)      # 120`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Put invariants in __init__',
            text: 'Rules like “the balance cannot go negative” and “the amount must be positive” are enforced in the constructor and in every mutating method, and then the object is never in an illegal state. That beats checking everywhere afterwards.',
          },
          { t: 'h', text: 'Three kinds of method' },
          {
            t: 'p',
            text: 'An instance method takes `self` first. A class method takes `@classmethod` and `cls`, usually as “another way to construct”. A static method takes `@staticmethod` and touches neither — it is a plain function that happens to live on the class.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 14-2 Who does what',
            code: `class Temperature:
    def __init__(self, celsius: float):
        self.celsius = celsius

    @classmethod
    def from_fahrenheit(cls, value: float) -> "Temperature":
        return cls((value - 32) * 5 / 9)

    @staticmethod
    def is_freezing(celsius: float) -> bool:
        return celsius <= 0

    def as_fahrenheit(self) -> float:
        return self.celsius * 9 / 5 + 32


t = Temperature.from_fahrenheit(212)
print(round(t.celsius, 1))          # 100.0
print(Temperature.is_freezing(-5))  # True`,
          },
          { t: 'h', text: 'property: validation inside attribute access' },
          {
            t: 'p',
            text: 'Exposing `self.balance` directly means any caller can write a negative number. A `@property` gives a read-only view and the setter does the checking, while callers keep writing `acc.balance` — the interface does not change.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 14-3 Read-only property and setter',
            code: `class Circle:
    def __init__(self, radius: float):
        self._radius = 0
        self.radius = radius          # goes through the setter

    @property
    def radius(self) -> float:
        return self._radius

    @radius.setter
    def radius(self, value: float) -> None:
        if value <= 0:
            raise ValueError("radius must be positive")
        self._radius = value

    @property
    def area(self) -> float:          # derived, read-only
        return 3.14159 * self._radius ** 2


c = Circle(2)
print(round(c.area, 2))     # 12.57
# c.area = 1                # AttributeError: no setter`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Mutable class attributes are shared',
            text: 'In `class A: items = []` every instance shares that one list. Instance-level state must be assigned inside `__init__`.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 14-4 The shared class attribute trap',
            code: `class Bad:
    tags = []


a, b = Bad(), Bad()
a.tags.append("x")
print(b.tags)        # ['x']: both instances share one list


class Good:
    def __init__(self):
        self.tags = []


c, d = Good(), Good()
c.tags.append("x")
print(d.tags)        # []`,
          },
          { t: 'h', text: 'When a class is worth writing' },
          {
            t: 'list',
            items: [
              'A group of data plus a group of operations that must preserve an invariant (a balance, a connection, a state machine);',
              'Polymorphism: one interface, several implementations;',
              'A lifecycle: open/close, pooling, caching.',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'If a function does the job, skip the class',
            text: 'A class holding only data and no methods is a dict. A class with a single method is a function. A class should buy you a constraint or reuse, otherwise it is one more level of indentation.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 14-1: write `BankAccount` with a read-only balance, validated deposits and withdrawals, and a `history` list of every operation.',
              'Exercise 14-2: write `Duration` supporting `Duration.from_seconds(3725)` and `str()` producing `01:02:05`.',
              'Exercise 14-3: explain why `Circle.area` as a property beats `get_area()`.',
              'Exercise 14-4: add `transfer(other, amount)` to Example 14-1, leaving both balances unchanged if it fails.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 14-4 reference',
            text: 'Validate the amount and the balance first, then debit and credit in one go; any failed check raises before anything changed. Cross-object operations check first and modify second — never validate while mutating.',
          },
        ],
        takeaways: [
          'Enforce invariants in the constructor and the mutating methods, and the object never reaches an illegal state.',
          'Class methods are “another constructor”; static methods are utilities that touch neither instance nor class.',
          'Mutable class attributes are shared by every instance — build instance state in `__init__`.',
        ],
      },
      {
        id: 'py-inheritance',
        title: 'Inheritance, Composition and Dunder Methods',
        lead: 'Inheritance is the tightest form of reuse. This chapter draws the line: when to inherit, and when it is merely “has a”.',
        blocks: [
          {
            t: 'p',
            text: 'Inheritance says “is-a”; composition says “has-a”. The former requires the subclass to stand in for the parent without breaking callers (the Liskov substitution principle); the latter just uses another object as a part. Most of the time composition is safer.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write correct inheritance and `super()` calls;',
              'Replace “inheriting for reuse” with composition when that is the honest design;',
              'Implement the common dunder methods: `__repr__`, `__eq__`, `__hash__`, `__len__`.',
            ],
          },
          { t: 'h', text: 'Inheritance and method resolution order' },
          {
            t: 'p',
            text: 'A subclass inherits the parent’s attributes and methods and can call the parent implementation with `super()`. With multiple inheritance, lookup follows the MRO; `ClassName.mro()` shows the order.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 15-1 Template method: the parent sets the flow',
            code: `class Exporter:
    def export(self, rows: list[dict]) -> str:
        header = self.header(rows)
        body = "\\n".join(self.row(row) for row in rows)
        return f"{header}\\n{body}"

    def header(self, rows):
        return ",".join(rows[0].keys())

    def row(self, row):
        return ",".join(str(v) for v in row.values())


class QuotedExporter(Exporter):
    def row(self, row):
        return ",".join(f'"{v}"' for v in row.values())


rows = [{"name": "Ada", "age": 36}]
print(QuotedExporter().export(rows))`,
          },
          { t: 'h', text: 'Composition: fit the parts together' },
          {
            t: 'p',
            text: 'When two classes are not in an is-a relation, compose. No MRO, no coupling to a parent, and swapping the implementation means swapping one object.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 15-2 Composition instead of inheritance',
            code: `class ConsoleWriter:
    def write(self, line: str) -> None:
        print(line)


class Service:
    def __init__(self, writer):
        self.writer = writer          # dependency injection: swap without touching Service

    def run(self):
        self.writer.write("start")
        self.writer.write("done")


Service(ConsoleWriter()).run()`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'The test',
            text: 'Does the subclass need the parent’s whole contract? Can it be substituted anywhere the parent appears? Two yeses mean inheritance; otherwise compose.',
          },
          { t: 'h', text: 'The dunder methods you actually need' },
          {
            t: 'table',
            head: ['Method', 'Triggered by', 'What matters'],
            rows: [
              [
                '`__repr__`',
                '`repr(x)`, debuggers, containers',
                'For developers; ideally rebuilds the object',
              ],
              ['`__str__`', '`str(x)`, `print`', 'For users; falls back to `__repr__`'],
              ['`__eq__`', '`==`', 'Defining it clears `__hash__` — implement that too'],
              ['`__hash__`', '`hash(x)`, sets and dict keys', 'Equal objects must hash equally'],
              ['`__len__`', '`len(x)`', 'Must return a non-negative integer'],
              ['`__getitem__`', '`x[i]`, iteration fallback', 'Raise `IndexError` out of range'],
              ['`__enter__/__exit__`', '`with x:`', 'Release resources in pairs'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 15-3 A value object: eq and hash together',
            code: `class Point:
    __slots__ = ("x", "y")

    def __init__(self, x: int, y: int):
        self.x, self.y = x, y

    def __repr__(self) -> str:
        return f"Point({self.x}, {self.y})"

    def __eq__(self, other) -> bool:
        if not isinstance(other, Point):
            return NotImplemented
        return (self.x, self.y) == (other.x, other.y)

    def __hash__(self) -> int:
        return hash((self.x, self.y))


print({Point(1, 2), Point(1, 2)})   # a single element`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '__eq__ without __hash__',
            text: 'The instance becomes unhashable, and putting it in a set or using it as a dict key raises `TypeError`. Implement both, or make the class an immutable value object.',
          },
          { t: 'h', text: 'dataclass: less boilerplate' },
          {
            t: 'p',
            text: '`@dataclass` generates `__init__`, `__repr__` and `__eq__` from the field annotations; `frozen=True` also generates `__hash__` and forbids assignment. It suits classes that are mostly data.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 15-4 The dataclass version',
            code: `from dataclasses import dataclass, field


@dataclass(frozen=True)
class Card:
    front: str
    back: str
    tags: tuple[str, ...] = ()


@dataclass
class Deck:
    name: str
    cards: list[Card] = field(default_factory=list)

    def add(self, card: Card) -> None:
        self.cards.append(card)


deck = Deck("English")
deck.add(Card("serendipity", "a happy accident"))
print(deck)`,
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 15-1: build `Shape` → `Circle` / `Rect` by inheritance, each with `area()`, plus a function summing the areas of a list.',
              'Exercise 15-2: rewrite Exercise 15-1 with composition — `Shape` merely holds an area calculator — and compare the two designs.',
              'Exercise 15-3: add `__post_init__` to `Card` validating that front and back are non-empty.',
              'Exercise 15-4: explain why `isinstance(other, Point)` returning `NotImplemented` beats returning `False`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 15-4 reference',
            text: '`NotImplemented` tells Python to try the other operand’s `__eq__`, which may know how to compare against your type. Returning `False` cuts that negotiation short.',
          },
        ],
        takeaways: [
          'Inheritance means is-a and demands substitutability; everywhere else, prefer composition.',
          '`__eq__` and `__hash__` come as a pair; a frozen dataclass is the least effort for value objects.',
          'A template method — parent sets the flow, subclass fills in details — beats copy-paste.',
        ],
      },
      {
        id: 'py-typing',
        title: 'Type Annotations and Static Checking',
        lead: 'Annotations cost almost nothing at runtime. What they buy: completion in the editor, and half the low-level mistakes caught in CI before review.',
        blocks: [
          {
            t: 'p',
            text: 'Python is dynamically typed; annotations are metadata and the interpreter never checks them. The checking is done by static tools — mypy, pyright. The real value of an annotation is not “documentation” but letting a tool tell you, before you commit, that “this is probably being passed a None”.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write accurate annotations for functions and containers, including `Optional`, `Union` and `Callable`;',
              'Describe dict shapes with `TypedDict` and duck types with `Protocol`;',
              'Know when to loosen an annotation instead of smearing `Any` over the problem.',
            ],
          },
          { t: 'h', text: 'Basic forms' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 16-1 Common annotations',
            code: `from collections.abc import Callable, Iterable


def total(values: Iterable[int]) -> int:
    return sum(values)


def apply(func: Callable[[int], int], value: int) -> int:
    return func(value)


def find(names: list[str], needle: str) -> int | None:
    try:
        return names.index(needle)
    except ValueError:
        return None


print(total([1, 2]), apply(lambda n: n * 2, 5), find(["a"], "b"))`,
          },
          {
            t: 'p',
            text: '`int | None` is the spelling from 3.10 on, equivalent to `Optional[int]`. Returning `None` means “there may be nothing”, and the caller has to handle it — clearer than quietly returning -1.',
          },
          { t: 'h', text: 'Structured data' },
          {
            t: 'p',
            text: 'A plain `dict` is typed too broadly. `TypedDict` says which keys exist and what each value holds, and the checker catches misspelled key names — the most common source of errors when handling JSON.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 16-2 TypedDict catches a misspelled key',
            code: `from typing import TypedDict


class CardRow(TypedDict):
    front: str
    back: str
    ease: float


def render(row: CardRow) -> str:
    return f"{row['front']} -> {row['back']}"


item: CardRow = {"front": "hi", "back": "hello", "ease": 2.5}
print(render(item))
# render({"front": "hi", "back": "hello"})  # the checker reports the missing field`,
          },
          { t: 'h', text: 'Protocol: match without inheriting' },
          {
            t: 'p',
            text: '`Protocol` describes “anything with these methods counts as this type”. It turns duck typing into a checkable contract, so you never inherit just to satisfy a type.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 16-3 Describing anything writable with Protocol',
            code: `from typing import Protocol


class Writer(Protocol):
    def write(self, line: str) -> None: ...


class Console:
    def write(self, line: str) -> None:
        print(line)


class Buffer:
    def __init__(self):
        self.lines: list[str] = []

    def write(self, line: str) -> None:
        self.lines.append(line)


def emit(writer: Writer, message: str) -> None:
    writer.write(message)


buf = Buffer()
emit(buf, "hello")
print(buf.lines)`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Any switches the checker off',
            text: '`Any` is equivalent to an unannotated parameter: every operation passes. It has its uses against untyped third-party libraries, but it should not appear in a business function signature.',
          },
          { t: 'h', text: 'Run it once in CI' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 16-4 A minimal setup',
            code: `# pyproject.toml
[tool.mypy]
python_version = "3.12"
warn_unused_ignores = true
disallow_untyped_defs = true
check_untyped_defs = true

# command line
mypy src/`,
          },
          {
            t: 'p',
            text: '`disallow_untyped_defs` forces new code to be annotated. An old project can enable it for new directories first and move gradually, instead of facing a few thousand errors at once and giving up.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 16-1: annotate every method of `Account` from Chapter 14, then check it with mypy.',
              'Exercise 16-2: write `pick(items: list[dict], key: str) -> list`, describing the input with a TypedDict.',
              'Exercise 16-3: describe “iterable and has len” with Protocol, and write a function that accepts only that.',
              'Exercise 16-4: explain why `list[int]` cannot be written as `[]`, the default value of a `list[int] | None` parameter.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 16-4 reference',
            text: 'The default `[]` is a mutable object shared by every call (the trap from Chapter 3); write `items: list[int] | None = None` and do `items = items or []` inside the body.',
          },
        ],
        takeaways: [
          'Annotations are for tools and editors; nothing checks them at runtime, but they stop None and key-name mistakes early.',
          '`TypedDict` describes a dict and `Protocol` describes behaviour — both say far more than `Any`.',
          'Running mypy/pyright in CI is what makes “typed” mean anything.',
        ],
      },
      {
        id: 'py-stdlib',
        title: 'A Tour of the Standard Library',
        lead: 'The standard library is Python’s most underrated part: paths, time, JSON, regex, counting — none of it needs a package.',
        blocks: [
          {
            t: 'p',
            text: 'This chapter picks five high-frequency modules: `pathlib`, `datetime`, `json`, `re`, `collections`. Each gets only its most-used interfaces — enough to write everyday tools.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Use `pathlib` instead of gluing paths together from strings;',
              'Handle zoned time correctly, and never “add hours to local time”;',
              'Simplify counting and queues with `Counter`, `defaultdict`, `deque`.',
            ],
          },
          { t: 'h', text: 'pathlib: a path is an object' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 17-1 Listing a directory and building paths',
            code: `from pathlib import Path

root = Path("data")
root.mkdir(parents=True, exist_ok=True)

report = root / "report.txt"          # joined with /, on every platform
report.write_text("hello\\n", encoding="utf-8")

print(report.exists(), report.suffix, report.stem)
for path in sorted(root.glob("*.txt")):
    print(path.name, path.stat().st_size)`,
          },
          { t: 'h', text: 'datetime: no time zone, no time' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 17-2 Time zones and formatting',
            code: `from datetime import datetime, timedelta, timezone

now = datetime.now(timezone.utc)
print(now.isoformat(timespec="seconds"))

local = now.astimezone()               # convert to local time
print(local.strftime("%Y-%m-%d %H:%M"))

deadline = now + timedelta(days=7)
print((deadline - now).total_seconds())`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Naive time is a trap',
            text: 'A `datetime` without a time zone cannot be compared or converted across zones. Store UTC with a zone, always; convert to local only when displaying.',
          },
          { t: 'h', text: 'json and re' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 17-3 Serialising and extracting with regex',
            code: `import json
import re

payload = {"name": "Ada", "scores": [90, 88]}
text = json.dumps(payload, ensure_ascii=False, indent=2)
print(text)

back = json.loads(text)
print(back["scores"][0])

log = "2026-11-19 10:32 ERROR disk full"
match = re.search(r"(\\d{4}-\\d{2}-\\d{2}).*(ERROR|WARN)\\s+(.+)", log)
if match:
    print(match.group(1), match.group(2), match.group(3))`,
          },
          {
            t: 'p',
            text: 'In a regex, `group(0)` is the whole match and `group(1..n)` are the parenthesised captures. Named groups `(?P<date>...)` make the code that follows easier to read.',
          },
          { t: 'h', text: 'The three collections' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 17-4 Counting, defaults and a double-ended queue',
            code: `from collections import Counter, defaultdict, deque

words = "the quick the lazy the end".split()
print(Counter(words).most_common(2))       # [('the', 3), ('quick', 1)]

groups = defaultdict(list)
for word in words:
    groups[len(word)].append(word)
print(dict(groups))

queue = deque([1, 2, 3])
queue.appendleft(0)
queue.pop()
print(list(queue))                         # [0, 1, 2]`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'deque is O(1) at the head',
            text: '`list.pop(0)` is O(n); `deque.popleft()` is O(1). Use it for queues and sliding windows.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 17-1: use `pathlib` to count the total lines of the `.py` files in a directory.',
              'Exercise 17-2: write a function that turns a local-time string into a UTC ISO string, time zone included.',
              'Exercise 17-3: use `Counter` to find the most frequent character in a string (ignoring spaces).',
              'Exercise 17-4: use `re` to extract every email address from a block of text, with duplicates removed.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 17-2 reference',
            text: '`datetime.strptime(s, fmt).astimezone()` attaches the local zone first; then `.astimezone(timezone.utc).isoformat()`. Do not `replace(tzinfo=None)`.',
          },
        ],
        takeaways: [
          'Paths are `pathlib`, not string concatenation.',
          'Every timestamp carries a zone: store UTC, display local.',
          '`Counter` to count, `defaultdict` to group, `deque` for queues.',
        ],
      },
      {
        id: 'py-files',
        title: 'Files, CSV and JSON in Practice',
        lead: 'Reading and writing files looks simple, but the failures cluster: encoding, line endings, half-written files, an overwrite that corrupts. This chapter plugs each one.',
        blocks: [
          {
            t: 'p',
            text: 'A text-file write is not atomic: if the process dies halfway through, half the data is on disk. For anything that matters, write a temporary file first and replace it atomically.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Read and write text with `with` and an explicit encoding, never the platform default;',
              'Handle quotes and commas with the `csv` module instead of `split(",")`;',
              'Make writes atomic with a temporary file plus `os.replace`.',
            ],
          },
          { t: 'h', text: 'The basics' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 18-1 Read, write, append',
            code: `from pathlib import Path

path = Path("notes.txt")
path.write_text("first line\\nsecond line\\n", encoding="utf-8")

with path.open("a", encoding="utf-8") as handle:
    handle.write("one more line\\n")

with path.open(encoding="utf-8") as handle:
    for number, line in enumerate(handle, start=1):
        print(number, line.rstrip("\\n"))`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not build line endings by hand',
            text: 'On Windows it is `\\r\\n`, elsewhere `\\n`. Opened in text mode, Python converts for you, so writing `"\\n"` is enough; only binary formats and protocols need you to care.',
          },
          { t: 'h', text: 'CSV: never split' },
          {
            t: 'p',
            text: 'In a comma-separated file a field may itself contain a comma, a quote or a newline. `split(",")` fails immediately. The `csv` module handles quoting and dialects, and `DictReader` lets you index by column name.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 18-2 Writing and reading',
            code: `import csv

rows = [
    {"name": "Ada", "score": 92},
    {"name": "Bob, Jr.", "score": 78},
]

with open("scores.csv", "w", encoding="utf-8", newline="") as handle:
    writer = csv.DictWriter(handle, fieldnames=["name", "score"])
    writer.writeheader()
    writer.writerows(rows)

with open("scores.csv", encoding="utf-8", newline="") as handle:
    for row in csv.DictReader(handle):
        print(row["name"], row["score"])`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`newline=""` is not optional',
            text: 'Without it, Windows adds blank lines. The official docs are explicit: when using the csv module, pass `newline=""`.',
          },
          { t: 'h', text: 'JSON: structure and resilience' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 18-3 Reading, writing and coping with errors',
            code: `import json
from pathlib import Path

data = {"version": 3, "items": [{"id": 1}]}
Path("state.json").write_text(
    json.dumps(data, ensure_ascii=False, indent=2),
    encoding="utf-8",
)


def load_state(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {"version": 3, "items": []}
    except json.JSONDecodeError as err:
        raise ValueError(f"{path} is not valid JSON: {err}") from err


print(load_state(Path("state.json"))["version"])`,
          },
          { t: 'h', text: 'Atomic writes: temp first, then replace' },
          {
            t: 'p',
            text: 'Write to a temporary file in the same directory, `flush` + `fsync`, then overwrite the target with `os.replace`. Within one filesystem `os.replace` is atomic — a reader sees either the old file or the new one, never half of either.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 18-4 A write you can recover from',
            code: `import os
import tempfile
from pathlib import Path


def atomic_write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=path.name, suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="") as handle:
            handle.write(text)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp, path)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise


atomic_write(Path("out/data.json"), '{"ok": true}')`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'The backup ring is the same idea',
            text: 'When this project saves its own state it keeps three generations — the same combination of temporary file, verification and rotation: if any single write fails, the last complete copy is still there.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 18-1: read a CSV, sort it by one column and write it to another file, keeping the header.',
              'Exercise 18-2: implement `tail(path, n)` returning the last n lines, without reading the whole file into memory.',
              'Exercise 18-3: turn Example 18-4 into `atomic_write_json(path, obj)`, validating with a `json.dumps` before writing.',
              'Exercise 18-4: explain why `open(path, "w")` straight over the target risks losing data.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 18-2 reference',
            text: 'Feed each line into `collections.deque(maxlen=n)` and convert to a list at the end. Memory is O(n), independent of the file size.',
          },
        ],
        takeaways: [
          'Text I/O always gets `encoding="utf-8"`; the csv module always gets `newline=""`.',
          'CSV through the csv module, JSON through the json module — parse nothing by hand.',
          'Anything important is written as “temporary file + fsync + os.replace”.',
        ],
      },
      {
        id: 'py-testing',
        title: 'Testing and Debugging',
        lead: 'A test does not prove you are right; it tells you immediately where you broke something. This chapter writes the smallest useful tests and the fastest way to locate a fault.',
        blocks: [
          {
            t: 'p',
            text: 'A test is “given an input, call, assert the output”. It has to be fast, independent and repeatable. Of the three layers — unit, integration, end-to-end — unit tests should be the most numerous.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write parametrised pytest tests that cover boundary values;',
              'Freeze “the moment it went wrong” with `pdb` and logging;',
              'Know what deserves a test and what does not.',
            ],
          },
          { t: 'h', text: 'The first test' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 19-1 The function under test, and its tests',
            code: `# calc.py
def split_evenly(total: int, parts: int) -> list[int]:
    if parts <= 0:
        raise ValueError("parts must be positive")
    base, extra = divmod(total, parts)
    return [base + (1 if i < extra else 0) for i in range(parts)]


# test_calc.py
import pytest
from calc import split_evenly


def test_splits_without_remainder():
    assert split_evenly(10, 2) == [5, 5]


def test_remainder_goes_to_the_front():
    assert split_evenly(10, 3) == [4, 3, 3]


def test_rejects_zero_parts():
    with pytest.raises(ValueError):
        split_evenly(10, 0)`,
          },
          {
            t: 'p',
            text: '`pytest` discovers `test_*.py` files and `test_*` functions on its own. When an assertion fails it prints the actual values on both sides, which reads better than `unittest`’s `assertEqual`.',
          },
          { t: 'h', text: 'Parametrise: one table, many inputs' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 19-2 A table of boundary values',
            code: `import pytest


@pytest.mark.parametrize(
    "total, parts, expected",
    [
        (0, 1, [0]),
        (10, 2, [5, 5]),
        (10, 3, [4, 3, 3]),
        (7, 7, [1] * 7),
    ],
)
def test_split_cases(total, parts, expected):
    assert split_evenly(total, parts) == expected


@pytest.mark.parametrize("parts", [0, -1])
def test_invalid_parts(parts):
    with pytest.raises(ValueError):
        split_evenly(10, parts)`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'The four things every function deserves',
            text: 'Normal values, boundary values (0, 1, the maximum), invalid input, and “the input that once caused a bug”. The fourth is the most valuable — it is a regression test.',
          },
          { t: 'h', text: 'Debugging: narrow the range first' },
          {
            t: 'p',
            text: 'When something fails, ask three questions: which line, what input, what did you expect. `print` solves half of them; `breakpoint()` stops at the scene so you can inspect the variables; logs suit the “intermittent and cannot be reproduced” case.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 19-3 Five pdb commands',
            code: `def buggy(items):
    total = 0
    for item in items:
        breakpoint()          # the program pauses here
        total += item["score"]
    return total


# once inside the debugger:
# p total          print a variable
# n                next line
# s                step into a call
# l                show the nearby code
# c                continue running`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Log with context',
            text: '`logging.info("load %s rows from %s", len(rows), path)` is far more useful than `print("ok")`. The parameterised form also avoids pointless string building.',
          },
          { t: 'h', text: 'What not to test' },
          {
            t: 'list',
            items: [
              'The behaviour of the language itself (`len([]) == 0`);',
              'The internals of a third-party library;',
              'Purely presentational HTML structure (cover it with screenshots or end-to-end tests).',
            ],
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 19-1: write four tests for `Account` from Chapter 14 — a normal deposit and withdrawal, insufficient balance, a negative amount, a negative opening balance.',
              'Exercise 19-2: use parametrisation to cover the 0 and negative cases of `split_evenly`.',
              'Exercise 19-3: write an infinite loop on purpose, then locate it some other way — a timeout or a log instead of `breakpoint()`.',
              'Exercise 19-4: explain why tests should not depend on “the current time” or “a random number”.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 19-4 reference',
            text: 'Time and randomness make a test unrepeatable: the same assertion passes today and fails tomorrow. Inject them as parameters, or pin them in the test (freeze time / a fixed seed).',
          },
        ],
        takeaways: [
          'A test is “input → call → assert”; parametrisation lets one table cover many boundaries.',
          'Narrow the range before debugging: which line, what input, what was expected.',
          'The test most worth adding is the input that once broke things.',
        ],
      },
      {
        id: 'py-concurrency',
        title: 'Concurrency, First Steps',
        lead: 'Concurrency is not a synonym for “faster”. Classify the work as CPU-bound or IO-bound first, then choose threads, processes or coroutines.',
        blocks: [
          {
            t: 'p',
            text: 'CPython has a global interpreter lock (GIL): only one thread executes bytecode at a time. So threads do almost nothing for CPU-bound work, but they are excellent for “waiting on the network or disk” — the GIL is released while waiting.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Choose the concurrency model by task type: threads (IO), processes (CPU), asyncio (many concurrent IO waits);',
              'Write concurrent downloads and reads with `ThreadPoolExecutor`;',
              'Know why shared state needs a lock.',
            ],
          },
          { t: 'h', text: 'Thread pool: the simplest concurrency' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 20-1 IO-bound work on a thread pool',
            code: `import time
from concurrent.futures import ThreadPoolExecutor


def fetch(url: str) -> int:
    time.sleep(0.5)            # simulate network latency
    return len(url)


urls = ["a.com", "bb.com", "ccc.com", "dddd.com"]

start = time.perf_counter()
with ThreadPoolExecutor(max_workers=4) as pool:
    results = list(pool.map(fetch, urls))
print(results, round(time.perf_counter() - start, 2))   # about 0.5s`,
          },
          {
            t: 'p',
            text: 'Four tasks each wait 0.5 seconds: serially that is 2 seconds, with four threads roughly 0.5. The CPU did not get faster — the waiting overlapped.',
          },
          { t: 'h', text: 'Process pool: step around the GIL' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 20-2 CPU-bound work on a process pool',
            code: `from concurrent.futures import ProcessPoolExecutor


def count_primes(limit: int) -> int:
    return sum(1 for n in range(2, limit) if all(n % d for d in range(2, int(n ** 0.5) + 1)))


if __name__ == "__main__":        # required on Windows
    with ProcessPoolExecutor() as pool:
        print(list(pool.map(count_primes, [20_000, 20_000])))`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Processes do not share memory',
            text: 'The functions and arguments a process pool receives must be picklable; a global changed inside a child process is invisible to the parent. Send results back instead.',
          },
          { t: 'h', text: 'asyncio: one thread, many waits' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 20-3 Coroutines and waiting concurrently',
            code: `import asyncio


async def fetch(name: str, delay: float) -> str:
    await asyncio.sleep(delay)
    return f"{name} done"


async def main() -> None:
    results = await asyncio.gather(
        fetch("a", 0.3), fetch("b", 0.2), fetch("c", 0.1)
    )
    print(results)             # total time about 0.3s


asyncio.run(main())`,
          },
          {
            t: 'p',
            text: '`await` only switches away where control is genuinely yielded (a `sleep`, a network read). A blocking call (`time.sleep`, synchronous `requests`) stalls the whole event loop — the most common asyncio performance accident.',
          },
          { t: 'h', text: 'Shared state and locks' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 20-4 Why a counter needs a lock',
            code: `import threading

counter = 0
lock = threading.Lock()


def worker():
    global counter
    for _ in range(100_000):
        with lock:                 # drop this line and the result is usually below 200000
            counter += 1


threads = [threading.Thread(target=worker) for _ in range(2)]
for t in threads:
    t.start()
for t in threads:
    t.join()

print(counter)`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`x += 1` is not atomic',
            text: 'It is three steps — read, add, write — and a thread can switch at any of them. To change shared state concurrently you need a lock, or pass data through a queue instead.',
          },
          { t: 'h', text: 'How to choose' },
          {
            t: 'table',
            head: ['Situation', 'Choice', 'Why'],
            rows: [
              [
                'A few dozen HTTP requests',
                '`ThreadPoolExecutor`',
                'The waits overlap; smallest change to the code',
              ],
              [
                'CPU work, image processing',
                '`ProcessPoolExecutor`',
                'Steps around the GIL; true parallelism',
              ],
              [
                'Thousands of long-lived connections',
                '`asyncio`',
                'One thread carries a large number of waits',
              ],
              [
                'A simple background task',
                'A thread plus a queue',
                'Decouples producer from consumer',
              ],
            ],
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 20-1: rewrite Example 20-1 serially, compare the timings and explain where the gap comes from.',
              'Exercise 20-2: rewrite Example 20-1 with asyncio and compare how readable the two versions are.',
              'Exercise 20-3: remove the lock from Example 20-4, run it ten times, record the results and explain them.',
              'Exercise 20-4: say why calling `time.sleep` inside a coroutine is wrong.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 20-3 reference',
            text: 'The result is usually below 200000 and different every run, because the read-modify-write of `counter += 1` gets interrupted and several threads read the same old value.',
          },
        ],
        takeaways: [
          'IO-bound: threads or asyncio. CPU-bound: processes. Classify before you choose.',
          'The GIL means threads do not speed up pure computation — but it is released while waiting.',
          'Shared mutable state needs a lock, or switch to passing messages.',
        ],
      },
      {
        id: 'py-packaging',
        title: 'Packaging and Distribution',
        lead: 'Code is only “delivered” once someone can `pip install` it. This chapter covers pyproject, entry points and versions — not the paperwork of uploading to PyPI.',
        blocks: [
          {
            t: 'p',
            text: 'An installable project has three parts: metadata (name, version, dependencies), package layout (which directory holds the source), and an entry point (which function a command-line name points at). `pyproject.toml` writes all three in one place.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write a `pyproject.toml` that supports `pip install -e .`;',
              'Expose a command-line command through `[project.scripts]`;',
              'Understand the difference between semantic versions and a lock file.',
            ],
          },
          { t: 'h', text: 'A minimal pyproject' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 21-1 An installable project',
            code: `[build-system]
requires = ["setuptools>=68"]
build-backend = "setuptools.build_meta"

[project]
name = "wordkit"
version = "0.1.0"
description = "Tiny word utilities"
requires-python = ">=3.10"
dependencies = ["rich>=13"]

[project.scripts]
wordkit = "wordkit.cli:main"

[tool.setuptools.packages.find]
where = ["src"]`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'What the src layout buys',
            text: 'The source lives in `src/wordkit/`, so tests must install the package before they can import it — no more “runs locally, ships missing files”. This is the community’s recommended default layout.',
          },
          { t: 'h', text: 'The command-line entry' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 21-2 The skeleton of cli.py',
            code: `import argparse
import sys


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="wordkit")
    parser.add_argument("words", nargs="*", help="words to count")
    args = parser.parse_args(argv)

    if not args.words:
        parser.print_help()
        return 2

    print(f"{len(args.words)} words, {len(set(args.words))} after removing duplicates")
    return 0


if __name__ == "__main__":
    sys.exit(main())`,
          },
          { t: 'h', text: 'Versions and dependencies' },
          {
            t: 'p',
            text: 'Version semantically: a major bump in `1.4.2` means incompatible. Dependencies get a range (`>=13,<14`); a lock file records exact versions. ==Libraries declare ranges, applications pin exactly== — two rules for two situations.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 21-3 Build and check',
            code: `python -m build                 # produces dist/*.whl and *.tar.gz
pip install dist/wordkit-0.1.0-py3-none-any.whl
wordkit a b a                    # 3 words, 2 after removing duplicates

pip install -e ".[dev]"          # editable install plus dev dependencies`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not pack the virtualenv into the wheel',
            text: '`packages.find` points only at `src`; adding `.venv` or `tests` inflates the wheel and can bake local paths into it.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 21-1: turn the atomic write from Chapter 18 into a package `safewrite` that exposes a `safewrite` command.',
              'Exercise 21-2: add `[project.optional-dependencies] dev = ["pytest"]` to the package and verify `pip install -e ".[dev]"`.',
              'Exercise 21-3: explain the difference between `0.1.0` → `0.2.0` and `0.1.1`, and when each is bumped.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 21-3 reference',
            text: '`0.1.1` is a bug fix (patch); `0.2.0` adds features without breaking compatibility (minor). Semantics are loose below 1.0, but stay consistent anyway.',
          },
        ],
        takeaways: [
          '`pyproject.toml` holds metadata, dependencies and entry points in one file.',
          'The `src` layout plus `pip install -e .` surfaces missing files early.',
          'Libraries declare ranges; applications pin exact versions.',
        ],
      },
      {
        id: 'py-performance',
        title: 'Performance and Memory',
        lead: 'Measure first, then optimise. Change code on instinct and eight times out of ten you edit the wrong place — and pay for it in readability.',
        blocks: [
          {
            t: 'p',
            text: 'Performance problems come in two kinds: the algorithmic complexity is wrong (O(n²) disguised as O(n)), and the constant is too large (same complexity, several times slower). The first is fixed by changing data structures, the second by measuring.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Find the real hot spots with `timeit` and `cProfile`;',
              'Recognise the usual quadratic patterns;',
              'Know what `__slots__`, generators and local-variable caching actually save.',
            ],
          },
          { t: 'h', text: 'Measure first: timeit and cProfile' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 22-1 Two kinds of measurement',
            code: `import timeit

# microbenchmark: run the same snippet many times, compare two spellings
print(timeit.timeit("'-'.join(str(n) for n in range(100))", number=10_000))
print(timeit.timeit("'-'.join(map(str, range(100)))", number=10_000))

# function level: find which function costs the most
import cProfile
import pstats

cProfile.run("sum(n * n for n in range(200_000))", "prof.out")
pstats.Stats("prof.out").sort_stats("cumulative").print_stats(5)`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Microbenchmarks mislead easily',
            text: '`timeit` results depend on the state of the machine; being fast once does not mean fast in production. Use it to compare two spellings (relative speed), never to predict absolute time.',
          },
          { t: 'h', text: 'Spot the quadratic' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 22-2 Membership test in a list: O(n²)',
            code: `def has_duplicates_slow(items: list[int]) -> bool:
    for i, item in enumerate(items):
        if item in items[i + 1:]:        # slice plus a linear search, every iteration
            return True
    return False


def has_duplicates_fast(items: list[int]) -> bool:
    seen = set()
    for item in items:
        if item in seen:
            return True
        seen.add(item)
    return False


# 100,000 elements: seconds for the first, tens of milliseconds for the second`,
          },
          {
            t: 'p',
            text: '`in list` is a linear search; inside a loop that makes the whole thing quadratic. Swap in a `set` or a `dict` and the complexity drops a step. At small sizes you cannot see the problem at all — it blows up after launch.',
          },
          { t: 'h', text: 'String building' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 22-3 The cost of += in a loop',
            code: `# slow: every concatenation builds a new string, O(n²) overall
def slow(rows: list[str]) -> str:
    out = ""
    for row in rows:
        out += row + "\\n"
    return out


# fast: one join at the end
def fast(rows: list[str]) -> str:
    return "\\n".join(rows)`,
          },
          { t: 'h', text: 'Memory: do not read the whole file in' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 22-4 Generators and slots',
            code: `import sys


class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y


class SlotPoint:
    __slots__ = ("x", "y")

    def __init__(self, x, y):
        self.x, self.y = x, y


direct = Point(1, 2)
slot = SlotPoint(1, 2)
print(sys.getsizeof(direct) > sys.getsizeof(slot))   # True: no __dict__

# big files: a generator whose memory is independent of the line count
def rows(path):
    with open(path, encoding="utf-8") as handle:
        yield from handle`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'The order of optimisation',
            text: 'Lower the complexity first (change the data structure), then shave constants (avoid repeated work, hoist locals, use builtins), and only then consider another language or a cache.',
          },
          { t: 'h', text: 'Caching: trade space for time' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 22-5 lru_cache',
            code: `from functools import lru_cache


@lru_cache(maxsize=None)
def fib(n: int) -> int:
    return n if n < 2 else fib(n - 1) + fib(n - 2)


print(fib(80))            # returns at once
print(fib.cache_info())   # hits and misses at a glance`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Caching assumes a pure function',
            text: 'The same input must produce the same output and must not depend on outside state. Cache a function with side effects, or one that reads the clock, and you only get stale results.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 22-1: use `timeit` to compare ten thousand `list.append` calls against ten thousand `list.insert(0, ...)` calls.',
              'Exercise 22-2: run both versions from Example 22-2 on 100,000 records and record the ratio.',
              'Exercise 22-3: use `cProfile` to find the three slowest functions in a script you have written.',
              'Exercise 22-4: explain why `lru_cache` must not be used on a function that returns a list (hint: the mutable object is shared).',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 22-4 reference',
            text: 'The cache hands back the same list object, so a caller mutating it affects every later “cache hit”. Return an immutable structure (a tuple), or return a copy.',
          },
        ],
        takeaways: [
          'Measure before changing: `timeit` for relative speed, `cProfile` for hot functions.',
          '`in list` inside a loop is quadratic; a `set` makes it linear at once.',
          'Join strings instead of += in a loop; use generators for big files; cache only pure functions.',
        ],
      },
      {
        id: 'py-decorators',
        title: 'Decorators and Higher-Order Functions',
        lead: 'A decorator is the standard way to add behaviour to a function without touching its body: timing, retries, caching and authorisation all use it.',
        blocks: [
          {
            t: 'p',
            text: 'Functions are first-class objects: they can be passed around and returned. A decorator is nothing more than a function that takes a function and returns a function; `@deco` is syntax sugar for `func = deco(func)`.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write decorators that preserve metadata (`functools.wraps`);',
              'Write decorators that take arguments (three layers of functions);',
              'Know that a decorator runs at import time, not at call time.',
            ],
          },
          { t: 'h', text: 'The minimum decorator' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 23-1 A timer',
            code: `import time
from functools import wraps


def timed(func):
    @wraps(func)                    # keeps __name__ / __doc__
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        try:
            return func(*args, **kwargs)
        finally:
            print(f"{func.__name__}: {(time.perf_counter() - start) * 1000:.1f} ms")

    return wrapper


@timed
def work(n: int) -> int:
    return sum(range(n))


print(work(100_000))
print(work.__name__)      # work: without wraps this would be wrapper`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'No wraps, no metadata',
            text: 'The name, the docstring and the annotations are all replaced by the wrapper’s. Debugging and documentation generation both stop working, which is why the first thing a decorator does is `@wraps`.',
          },
          { t: 'h', text: 'Decorators with arguments' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 23-2 A retry decorator',
            code: `import time
from functools import wraps


def retry(times: int = 3, delay: float = 0.5):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            last = None
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except Exception as err:       # narrow this to specific types in real code
                    last = err
                    if attempt < times:
                        time.sleep(delay)
            raise last

        return wrapper

    return decorator


@retry(times=2, delay=0)
def flaky() -> str:
    raise RuntimeError("boom")`,
          },
          { t: 'h', text: 'Common uses and traps' },
          {
            t: 'list',
            items: [
              '**Timing and logging**: wrap once, leave the business code alone;',
              '**Caching**: `functools.lru_cache` is the off-the-shelf decorator you reach for most;',
              '**Auth and rate limiting**: practically mandatory in web frameworks;',
              '**Registration**: record functions in a dict — how most plugin systems are written.',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 23-3 The registry pattern',
            code: `HANDLERS = {}


def handles(name: str):
    def decorator(func):
        HANDLERS[name] = func
        return func

    return decorator


@handles("ping")
def ping(payload):
    return "pong"


print(HANDLERS["ping"]({}))   # registration is finished at import time`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Decoration happens at import',
            text: 'So never put slow work or network calls inside a decorator; it runs at the moment of `import`, and a failure takes the whole module down with it.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 23-1: write a `@memo` decorator that caches results in a dict and handles functions with no arguments.',
              'Exercise 23-2: write `@log_calls`, printing the arguments and the return value of every call.',
              'Exercise 23-3: explain why a decorator has to be written as three layers to take arguments.',
              'Exercise 23-4: give the retry decorator a parameter that limits it to specific exception types.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 23-3 reference',
            text: '`@retry(times=3)` first calls `retry(times=3)` to obtain the real decorator, which then receives the function. The outer layer collects the parameters, the middle layer collects the function, the inner layer collects the call arguments.',
          },
        ],
        takeaways: [
          'A decorator takes a function and returns a function; `@deco` is `f = deco(f)`.',
          'Always add `@wraps`, or the metadata is gone.',
          'A decorator with arguments has three layers: arguments → function → call.',
        ],
      },
      {
        id: 'py-regex',
        title: 'Regular Expressions in Depth',
        lead: 'A regex is not a universal parser, but for pulling structured fragments out of text it is far shorter than a hand-written state machine.',
        blocks: [
          {
            t: 'p',
            text: 'The learning curve is the number of metacharacters. What you actually need to remember is four things: character classes, quantifiers, groups, anchors — plus greedy versus lazy. Look the rest up.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Write matching rules with character classes and quantifiers;',
              'Extract with groups, and use named groups to keep the calling code readable;',
              'Know when not to use a regex (nested structures, HTML).',
            ],
          },
          { t: 'h', text: 'The basic pieces' },
          {
            t: 'table',
            head: ['Syntax', 'Meaning', 'Example'],
            rows: [
              [
                '`\\d` / `\\w` / `\\s`',
                'digit / word character / whitespace',
                '`\\d{4}` matches four digits',
              ],
              ['`[abc]`', 'one character from the set', '`[aeiou]` vowels'],
              ['`[^abc]`', 'anything but the set', '`[^0-9]` non-digit'],
              ['`*` `+` `?` `{n,m}`', 'quantifiers', '`a{2,4}` two to four a’s'],
              ['`^` `$`', 'start / end of line', '`^ERROR` lines starting with ERROR'],
              ['`()` / `(?:)`', 'capturing / non-capturing group', '`(\\d+)-(\\d+)`'],
              ['`.*?`', 'lazy match', 'match as little as possible'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 24-1 Pulling out date and level',
            code: `import re

line = "2026-11-19 10:32:07 ERROR disk full"

pattern = re.compile(r"^(?P<date>\\d{4}-\\d{2}-\\d{2}) \\S+ (?P<level>\\w+)\\s+(?P<msg>.*)$")
match = pattern.match(line)
if match:
    print(match.group("date"), match.group("level"), match.group("msg"))

# find every error line
logs = ["ERROR a", "INFO b", "ERROR c"]
print([m.group(0) for m in re.finditer(r"^ERROR.*$", "\\n".join(logs), re.M)])`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Compile once, then reuse',
            text: 'When the same expression is used over and over, `re.compile` it once instead of re-parsing each time. `match` anchors at the start, `search` finds the first occurrence, `fullmatch` requires the whole string.',
          },
          { t: 'h', text: 'Greedy and lazy' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 24-2 One character of difference',
            code: `import re

html = "<b>bold</b> and <i>italic</i>"

print(re.findall(r"<(\\w+)>.*</\\1>", html))    # greedy: swallows through the last tag
print(re.findall(r"<(\\w+)>.*?</\\1>", html))   # lazy: one pair of tags at a time`,
          },
          { t: 'h', text: 'Substitution and splitting' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 24-3 sub and split',
            code: `import re

text = "a1b22c333"
print(re.sub(r"\\d+", "#", text))          # a#b#c#
print(re.split(r"\\d+", text))             # ['a', 'b', 'c', '']

# replace with a function: keep the digits but double them
print(re.sub(r"\\d+", lambda m: str(int(m.group()) * 2), text))`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not parse HTML or JSON with a regex',
            text: 'Nested structures need a stack, and a regex cannot express one. Use an HTML parser for HTML and `json` for JSON. Regexes suit text that is flat and stable in format.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 24-1: write a regex that validates `YYYY-MM-DD` dates and rejects `2026-13-01`.',
              'Exercise 24-2: pull every IP address out of a log and remove duplicates.',
              'Exercise 24-3: convert `snake_case` to `camelCase` using `re.sub` with a callback.',
              'Exercise 24-4: explain the difference between the results of `.*` and `.*?` in `re.findall`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 24-1 reference',
            text: '`\\d{2}` alone will not stop month 13. Constrain the month with `(?:0[1-9]|1[0-2])` and the day with `(?:0[1-9]|[12]\\d|3[01])`; or have the regex check shape first, then let `datetime.strptime` check meaning.',
          },
        ],
        takeaways: [
          'Character classes, quantifiers, groups and anchors cover most cases.',
          'Named groups make later lookups readable; compile an expression you reuse.',
          'Leave nested structures to a dedicated parser, not a regex.',
        ],
      },
      {
        id: 'py-http',
        title: 'Network Requests and HTTP',
        lead: 'Calling an API is daily work: timeouts, retries, encoding, status codes. This chapter makes requests solid with the standard library alone, no third-party package.',
        blocks: [
          {
            t: 'p',
            text: '`urllib.request` is the standard-library HTTP client: adequate, verbose. Real projects mostly use `requests` or `httpx`. Whichever you pick, three things must be handled explicitly — timeout, retry, and the status code.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Send GET and POST with `urllib`, with a timeout set;',
              'Check status codes properly and parse JSON;',
              'Know when to retry and when not to.',
            ],
          },
          { t: 'h', text: 'A GET that behaves' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 25-1 Timeout and error handling',
            code: `import json
import urllib.error
import urllib.request


def get_json(url: str, timeout: float = 5.0) -> dict:
    request = urllib.request.Request(url, headers={"User-Agent": "wordkit/0.1"})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            charset = response.headers.get_content_charset() or "utf-8"
            body = response.read().decode(charset)
            return json.loads(body)
    except urllib.error.HTTPError as err:
        raise RuntimeError(f"HTTP {err.code}: {url}") from err
    except urllib.error.URLError as err:
        raise RuntimeError(f"network unavailable: {err.reason}") from err`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'No timeout means random hangs',
            text: 'The default timeout is “never”. Against a service that does not answer, the program waits forever. Every network call gets an explicit timeout value.',
          },
          { t: 'h', text: 'POST and payloads' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 25-2 Posting JSON',
            code: `import json
import urllib.request

payload = json.dumps({"word": "serendipity"}).encode("utf-8")
request = urllib.request.Request(
    "https://httpbin.org/post",
    data=payload,
    headers={"Content-Type": "application/json"},
    method="POST",
)

with urllib.request.urlopen(request, timeout=5) as response:
    print(response.status)
    print(json.loads(response.read())["json"])`,
          },
          { t: 'h', text: 'Where retries stop' },
          {
            t: 'list',
            items: [
              '**Do retry**: connection timeouts, 5xx, rate limits (429 — wait for `Retry-After`);',
              '**Do not retry**: 4xx (bad parameters, no permission); retrying only multiplies the error;',
              '**Back off**: 1s, 2s, 4s, plus random jitter so clients do not hit in lockstep.',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 25-3 Exponential backoff',
            code: `import random
import time


def with_retry(call, attempts: int = 3, base: float = 1.0):
    for index in range(attempts):
        try:
            return call()
        except RuntimeError:
            if index == attempts - 1:
                raise
            time.sleep(base * (2 ** index) + random.random() * 0.1)`,
          },
          { t: 'h', text: 'The same thing with requests' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 25-4 The short version of the same job',
            code: `import requests

response = requests.get("https://httpbin.org/get", timeout=5)
response.raise_for_status()          # raises on 4xx/5xx, no hand-written check
data = response.json()

# a session reuses connections; noticeably faster in bulk
with requests.Session() as session:
    session.headers["User-Agent"] = "wordkit/0.1"
    print(session.get("https://httpbin.org/get", timeout=5).status_code)`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '`raise_for_status()` is not optional',
            text: 'Without it, a 404 error page is parsed as a normal response and blows up later inside `json()` with a message that makes no sense.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 25-1: request a JSON endpoint with `urllib` and print the status code plus one field.',
              'Exercise 25-2: add “retry at most twice” to Example 25-1.',
              'Exercise 25-3: explain why a 404 should not be retried and a 503 should.',
              'Exercise 25-4: send ten requests with `requests.Session` and compare the time against not reusing connections.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 25-3 reference',
            text: '404 means “the resource does not exist”; retrying will not conjure it. 503 means “temporarily unavailable”, and it usually recovers shortly. Retry policy follows meaning, not status-code bands.',
          },
        ],
        takeaways: [
          'Every network call needs a timeout; without one the program hangs at random.',
          'Do not retry 4xx; retry 5xx and timeouts with exponential backoff plus jitter.',
          'Call `raise_for_status()` before reading the body.',
        ],
      },
      {
        id: 'py-sqlite',
        title: 'SQLite and Local Persistence',
        lead: 'Not every dataset deserves MySQL. Up to a few hundred megabytes, one SQLite file is enough — transactions and SQL included.',
        blocks: [
          {
            t: 'p',
            text: 'SQLite is embedded: no server process, the database is a single file, and `sqlite3` ships in the standard library. It supports transactions, indexes and views; concurrent writes are serialised by a file lock. Single-machine tools, desktop apps and test fixtures all fit it well.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Use parameterised queries so SQL injection is impossible;',
              'Put multi-step writes in a transaction that rolls back as a whole;',
              'Use `row_factory` so results expose fields like a dict.',
            ],
          },
          { t: 'h', text: 'Creating a table, with parameters' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 26-1 Create, insert, query',
            code: `import sqlite3

conn = sqlite3.connect("study.db")
conn.row_factory = sqlite3.Row          # rows readable by column name

conn.execute(
    """
    CREATE TABLE IF NOT EXISTS cards (
        id    INTEGER PRIMARY KEY,
        front TEXT NOT NULL,
        back  TEXT NOT NULL,
        ease  REAL NOT NULL DEFAULT 2.5
    )
    """
)

conn.execute(
    "INSERT INTO cards (front, back, ease) VALUES (?, ?, ?)",
    ("serendipity", "an accidental happy discovery", 2.5),   # parameterised: never build SQL with an f-string
)
conn.commit()

for row in conn.execute("SELECT id, front FROM cards WHERE ease >= ?", (2.0,)):
    print(row["id"], row["front"])`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'String-built SQL is injection',
            text: "`f\"SELECT * FROM t WHERE name = '{name}'\"` run against `' OR 1=1 --` hands over the whole table. Escaping is the driver’s job in a parameterised query — that is the only correct form.",
          },
          { t: 'h', text: 'Transactions: all or nothing' },
          {
            t: 'p',
            text: 'A transfer is the classic case: the debit succeeds, the credit fails, and the money is gone. Put both statements in one transaction and any exception rolls the whole thing back. `with conn:` commits or rolls back for you.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 26-2 Two writes in one transaction',
            code: `def transfer(conn, source_id: int, target_id: int, amount: int) -> None:
    with conn:                                   # commits on success, rolls back on error
        updated = conn.execute(
            "UPDATE accounts SET balance = balance - ? WHERE id = ? AND balance >= ?",
            (amount, source_id, amount),
        ).rowcount
        if updated != 1:
            raise ValueError("insufficient balance or unknown account")

        conn.execute(
            "UPDATE accounts SET balance = balance + ? WHERE id = ?",
            (amount, target_id),
        )`,
          },
          {
            t: 'p',
            text: 'Note that `UPDATE ... WHERE balance >= ?` pushes the check into SQL: under concurrency that is safer than “read, then write”, because there is no window between the two.',
          },
          { t: 'h', text: 'Indexes and queries' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 26-3 Indexes and the query plan',
            code: `conn.executescript(
    """
    CREATE INDEX IF NOT EXISTS idx_cards_ease ON cards (ease);
    CREATE INDEX IF NOT EXISTS idx_cards_front ON cards (front);
    """
)

plan = conn.execute("EXPLAIN QUERY PLAN SELECT * FROM cards WHERE ease > 2").fetchall()
for row in plan:
    print(tuple(row))        # only SEARCH ... USING INDEX means the index was used`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'More indexes is not better',
            text: 'Every index slows writes and takes space. Build them only for columns that appear in WHERE / ORDER BY / JOIN, and confirm with `EXPLAIN QUERY PLAN` first.',
          },
          { t: 'h', text: 'Migrations: adding a column to live data' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 26-4 Versioning with user_version',
            code: `def migrate(conn) -> None:
    version = conn.execute("PRAGMA user_version").fetchone()[0]

    if version < 1:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS cards (...);
            PRAGMA user_version = 1;
            """
        )
    if version < 2:
        conn.execute("ALTER TABLE cards ADD COLUMN tags TEXT NOT NULL DEFAULT ''")
        conn.execute("PRAGMA user_version = 2")
    conn.commit()`,
          },
          {
            t: 'p',
            text: '`ALTER TABLE` can add and rename columns; it cannot change types freely. Complex migrations go “new table → copy data → drop the old one → rename”, all inside one transaction.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 26-1: create a `sessions` table recording study time, and write two queries: “insert one row” and “sum per day”.',
              'Exercise 26-2: turn Example 26-2 into a retrying transaction and simulate the target account being locked.',
              'Exercise 26-3: index `sessions` so that “records for one day” uses the index, and verify it with the query plan.',
              'Exercise 26-4: explain why `conn.execute` needs `commit` while `with conn` does not.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 26-4 reference',
            text: 'By default sqlite3 opens a transaction after DML but does not commit it; `with conn` commits at the end of the block and rolls back on an exception, so no explicit `commit` is needed.',
          },
        ],
        takeaways: [
          'Always parameterise SQL; never concatenate strings.',
          'Put multi-step writes in a transaction, and push checks into the WHERE clause where you can.',
          'Track schema versions with `PRAGMA user_version` and migrate step by step.',
        ],
      },
      {
        id: 'py-cli',
        title: 'Command-Line Tools, Properly',
        lead: 'Half of what makes a tool usable is its command-line interface: whether the flags have help text, whether an error says what to do next, whether the output is readable.',
        blocks: [
          {
            t: 'p',
            text: 'The standard library gives you `argparse` for help text, validation and subcommands, `pathlib` for paths and `shutil` for file operations. Those three together are enough for a respectable CLI.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Organise several features as subcommands;',
              'Give every argument help text and a default;',
              'Express success and failure with exit codes, so scripts can be chained.',
            ],
          },
          { t: 'h', text: 'The subcommand structure' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 27-1 The wordkit skeleton',
            code: `import argparse
import sys


def cmd_add(args) -> int:
    print(f"add {args.word} -> {args.meaning}")
    return 0


def cmd_list(args) -> int:
    print(f"list (limit={args.limit})")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="wordkit", description="a local wordbook")
    sub = parser.add_subparsers(dest="command", required=True)

    add = sub.add_parser("add", help="add a word")
    add.add_argument("word", help="the word itself")
    add.add_argument("-m", "--meaning", required=True, help="its meaning")
    add.set_defaults(func=cmd_add)

    ls = sub.add_parser("list", help="list the most recent words")
    ls.add_argument("-n", "--limit", type=int, default=10, help="how many, default 10")
    ls.set_defaults(func=cmd_list)
    return parser


def main(argv=None) -> int:
    args = build_parser().parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`required=True` makes the subcommand mandatory',
            text: 'Without it, a user typing just `wordkit` gets an empty program that does nothing. With it, argparse prints the help and exits with code 2.',
          },
          { t: 'h', text: 'Exit codes and output' },
          {
            t: 'p',
            text: 'Convention: 0 for success, 1 for a general error, 2 for a usage error. Output splits in two — results on standard output, logs and errors on standard error. That is what keeps `wordkit list | grep x` free of log noise.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 27-2 Two streams, correctly',
            code: `import sys


def report(rows: list[str]) -> None:
    for row in rows:
        print(row)                       # results: stdout


def warn(message: str) -> None:
    print(f"warning: {message}", file=sys.stderr)   # diagnostics: stderr


report(["a", "b"])
warn("2 words not synced")`,
          },
          { t: 'h', text: 'Progress and colour' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 27-3 A progress indicator with no third-party library',
            code: `import sys
import time


def progress(total: int) -> None:
    for index in range(total + 1):
        percent = index / total
        bar = "#" * int(percent * 20)
        sys.stdout.write(f"\\r[{bar:<20}] {percent:>6.1%}")
        sys.stdout.flush()
        time.sleep(0.02)
    print()`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Degrade outside a terminal',
            text: 'When output is redirected to a file, `\\r` turns into a pile of duplicated lines. Check `sys.stdout.isatty()` and switch the progress bar off when it is not a terminal.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 27-1: add a `search` subcommand to Example 27-1 that fuzzy-matches meanings.',
              'Exercise 27-2: make `add` report an error and exit with code 1 when the word already exists.',
              'Exercise 27-3: change the progress indicator so that, outside a tty, it prints one line per 10%.',
              'Exercise 27-4: explain why `print(..., file=sys.stderr)` suits a one-off script better than `logging`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 27-4 reference',
            text: 'A one-off script does not need levels, formatters and handlers; `stderr` already separates diagnostics from results. Only a long-running service earns that machinery.',
          },
        ],
        takeaways: [
          'Organise features as subcommands, and give every argument help text.',
          'Results to stdout, diagnostics to stderr; exit codes 0/1/2 each mean something.',
          'Switch the progress bar off when the output is not a terminal.',
        ],
      },
      {
        id: 'py-quality',
        title: 'Code Quality and Working in a Team',
        lead: 'Code is written for people to read and incidentally for machines to run. Formatting, static checks and commit discipline decide whether you still dare change it in three months.',
        blocks: [
          {
            t: 'p',
            text: 'In a team the expensive part is not writing code but reading it. Handing style to a tool and spending review time on design is the best trade on offer.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Unify formatting and static checks with ruff;',
              'Write commit messages that lead with the conclusion;',
              'Know when a function is too long and when it should be split.',
            ],
          },
          { t: 'h', text: 'The toolchain, in one go' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 28-1 A minimal toolchain',
            code: `pip install ruff mypy pytest

ruff format .          # format (Black-compatible style)
ruff check . --fix     # lint, auto-fixing what can be fixed
mypy src/              # type-check
pytest -q              # tests

# everything at once, before a commit
ruff check . && mypy src/ && pytest -q`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Do not argue about formatting',
            text: 'Style is the tool’s business, not the reviewer’s. Pick a formatter as a team, run it on save, and review only the logic.',
          },
          { t: 'h', text: 'Naming and function length' },
          {
            t: 'p',
            text: 'A name should be readable aloud: `days_until_due` beats `d`, `is_ready` beats `flag`. Keep functions under about thirty lines and doing one thing — past that, it has more than one reason to be changed.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 28-2 Splitting a function, a real case',
            code: `# before: one function doing four things
def process(path):
    rows = []
    for line in open(path, encoding="utf-8"):
        if not line.strip():
            continue
        parts = line.split(",")
        rows.append({"name": parts[0], "score": int(parts[1])})
    rows.sort(key=lambda r: -r["score"])
    for row in rows[:5]:
        print(row["name"], row["score"])


# after: four things, each named, each testable on its own
def read_rows(path: str) -> list[dict]:
    with open(path, encoding="utf-8") as handle:
        return [
            {"name": name, "score": int(score)}
            for name, score in (line.strip().split(",") for line in handle if line.strip())
        ]


def top_rows(rows: list[dict], limit: int = 5) -> list[dict]:
    return sorted(rows, key=lambda r: -r["score"])[:limit]`,
          },
          { t: 'h', text: 'Commit messages' },
          {
            t: 'p',
            text: 'The first line is the conclusion in one sentence, under fifty characters. Blank line. Then the why, not the what — the diff already says what.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 28-3 Two kinds of commit message',
            code: `fix: stop losing the last review record on save

Why: flush emptied the buffer before it reached disk, so the final batch was always lost.
Fix: write a temp file and swap it in atomically, plus a regression test.
Impact: the archive format is unchanged; old files still load.`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Never mix unrelated changes in one commit',
            text: 'Formatting plus a feature plus a refactor leaves the reviewer unable to tell which line changes behaviour. One commit, one thing; split when you need to.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 28-1: run `ruff format` and `ruff check` over the file tool from Chapter 18 and look at what changed.',
              'Exercise 28-2: add two tests to the “after” version in Example 28-2.',
              'Exercise 28-3: write a spec-compliant commit message for your most recent change.',
              'Exercise 28-4: explain which matters more — “a function does one thing” or “a function stays under 30 lines”.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 28-4 reference',
            text: '“One thing” is the goal; line count is a signal. A fifteen-line function doing three things still needs splitting; a forty-line function that is a single linear flow can stay.',
          },
        ],
        takeaways: [
          'Let the tool handle formatting; review the logic only.',
          'Short functions, accurate names, every piece testable on its own.',
          'Commit messages explain why, and one commit does one thing.',
        ],
      },
      {
        id: 'py-patterns',
        title: 'Three Design Patterns You Actually Use',
        lead: 'A pattern is not a template library but a vocabulary for “how others solved this kind of problem.” Learn to recognise the problem first, then decide whether to use the pattern.',
        blocks: [
          {
            t: 'p',
            text: 'Only three are genuinely useful in this project: strategy (swap the algorithm), factory (build objects from configuration), observer (one change, many reactions). What they share is isolating the point of variation.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Replace long if/elif chains with a strategy;',
              'Move “choosing an implementation” out of the caller with a factory;',
              'Decouple “what happened” from “who cares” with an observer.',
            ],
          },
          { t: 'h', text: 'Strategy: make the algorithm an object' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 29-1 A replaceable scoring rule',
            code: `from dataclasses import dataclass
from typing import Protocol


class Scorer(Protocol):
    def score(self, correct: int, wrong: int) -> int: ...


@dataclass
class Simple:
    def score(self, correct, wrong):
        return correct * 10 - wrong * 2


@dataclass
class Streak:
    multiplier: int = 2

    def score(self, correct, wrong):
        return max(0, (correct * 10 - wrong * 2) * self.multiplier)


def summarize(scorer: Scorer, correct: int, wrong: int) -> str:
    return f"score {scorer.score(correct, wrong)}"


print(summarize(Simple(), 8, 1))      # 78
print(summarize(Streak(), 8, 1))      # 156`,
          },
          {
            t: 'p',
            text: '`if mode == "simple": ... elif mode == "streak": ...` would work too, but every new rule means editing that function. The strategy pattern turns “add a rule” into “add a class.”',
          },
          { t: 'h', text: 'Factory: build objects from configuration' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 29-2 Choosing a storage backend',
            code: `class MemoryStore:
    def __init__(self):
        self.rows = []


class JsonStore:
    def __init__(self, path: str):
        self.path = path


def make_store(kind: str, **options):
    if kind == "memory":
        return MemoryStore()
    if kind == "json":
        return JsonStore(options["path"])
    raise ValueError(f"unknown storage kind: {kind}")


store = make_store("memory")
print(type(store).__name__)`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Use a registry in the factory, not a long if',
            text: 'Once there are many backend types, use a dict `{"memory": MemoryStore, "json": JsonStore}`; adding a type adds one line.',
          },
          { t: 'h', text: 'Observer: subscribe to changes' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 29-3 A minimal event bus',
            code: `class Bus:
    def __init__(self):
        self.handlers = {}

    def on(self, event: str, handler) -> None:
        self.handlers.setdefault(event, []).append(handler)

    def emit(self, event: str, payload) -> None:
        for handler in self.handlers.get(event, []):
            handler(payload)


bus = Bus()
bus.on("session:done", lambda p: print("record", p["id"]))
bus.on("session:done", lambda p: print("update stats", p["score"]))
bus.emit("session:done", {"id": 7, "score": 92})`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Do not let the observer become implicit global state',
            text: 'With many events it gets hard to trace who changed what. Limit the number of subscriptions, give events clear names, and construct the bus explicitly in tests instead of using a global singleton.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 29-1: turn the `match` calculator from chapter 8 into a strategy, so that adding exponentiation needs no change to the original function.',
              'Exercise 29-2: implement `make_exporter(kind)` with a factory plus registry, supporting csv and json.',
              'Exercise 29-3: add an `off` method to the event bus and write a test that verifies unsubscribing.',
              'Exercise 29-4: explain why “singletons everywhere” makes testing harder.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Reference answer for 29-4',
            text: 'A singleton hides state in the global scope, so tests contaminate each other; you also cannot swap in a fake implementation. Pass the dependency in explicitly and each test gets its own instance.',
          },
        ],
        takeaways: [
          'Strategy removes the long if/elif; adding a rule means adding a class.',
          'A factory moves “pick the implementation” out of the caller, and a registry is easier to maintain than a long if.',
          'An observer decouples producer from consumer, but do not turn it into implicit global state.',
        ],
      },
      {
        id: 'py-project',
        title: 'Capstone Project: A Command-Line Word Book',
        lead: 'Assemble every part you have seen into one machine: SQLite storage, an argparse command line, a spaced-repetition algorithm, JSON export and tests.',
        blocks: [
          {
            t: 'p',
            text: 'The goal is not many features but “every layer testable on its own.” The layers are `cli` (parse arguments) → `service` (business rules) → `repo` (SQL). The CLI writes no SQL; the repo makes no business decisions.',
          },
          { t: 'h', text: 'Requirements and layering' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Add a word (deduplicated: one row per front, the definition is updated);',
              'List the words due for review today (ordered by `due_at`);',
              'Rate a review (0–3) and advance `due_at` according to spaced repetition;',
              'Export to JSON for backup and migration.',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Directory layout',
            code: `wordbook/
├── pyproject.toml
├── src/wordbook/
│   ├── __init__.py
│   ├── cli.py          # parse arguments, print results only
│   ├── service.py      # review algorithm, dedup rules
│   ├── repo.py         # SQLite reads and writes
│   └── schema.sql      # table definitions
└── tests/
    ├── test_service.py
    └── test_repo.py`,
          },
          { t: 'h', text: 'The storage layer' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 30-1 repo.py',
            code: `import sqlite3
from datetime import datetime, timezone

SCHEMA = """
CREATE TABLE IF NOT EXISTS cards (
    id      INTEGER PRIMARY KEY,
    front   TEXT NOT NULL UNIQUE,
    back    TEXT NOT NULL,
    ease    REAL NOT NULL DEFAULT 2.5,
    streak  INTEGER NOT NULL DEFAULT 0,
    due_at  TEXT NOT NULL
);
"""


class CardRepo:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn
        conn.row_factory = sqlite3.Row
        conn.executescript(SCHEMA)

    def upsert(self, front: str, back: str) -> None:
        with self.conn:
            self.conn.execute(
                """
                INSERT INTO cards (front, back, due_at) VALUES (?, ?, ?)
                ON CONFLICT(front) DO UPDATE SET back = excluded.back
                """,
                (front, back, datetime.now(timezone.utc).isoformat()),
            )

    def due(self, limit: int = 20) -> list[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM cards WHERE due_at <= ? ORDER BY due_at LIMIT ?",
            (datetime.now(timezone.utc).isoformat(), limit),
        ).fetchall()`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`ON CONFLICT ... DO UPDATE` beats select-then-insert',
            text: 'A single statement either updates an existing row or inserts a new one: no race between the read and the write, and one fewer round trip.',
          },
          { t: 'h', text: 'The business layer: spaced repetition' },
          {
            t: 'p',
            text: 'Grades run 0–3: 0 means completely forgotten, 1 barely, 2 correct, 3 easy. Forgetting resets the interval; otherwise the interval grows by ease, capped at 60 days. The algorithm is simple and explainable, which is enough.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 30-2 The core function in service.py',
            code: `from datetime import datetime, timedelta, timezone


def next_state(grade: int, ease: float, streak: int) -> tuple[float, int, datetime]:
    if grade < 0 or grade > 3:
        raise ValueError("grade must be between 0 and 3")

    if grade == 0:
        return max(1.3, ease - 0.2), 0, datetime.now(timezone.utc) + timedelta(minutes=10)

    ease = min(3.0, ease + 0.1 * (grade - 2))
    streak += 1
    days = min(60, 2 ** (streak - 1))
    return ease, streak, datetime.now(timezone.utc) + timedelta(days=days)`,
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 30-3 Applying one review',
            code: `def review(repo, card_id: int, grade: int) -> dict:
    row = repo.get(card_id)
    ease, streak, due = next_state(grade, row["ease"], row["streak"])
    repo.update_schedule(card_id, ease, streak, due)
    return {"id": card_id, "ease": ease, "streak": streak, "due_at": due.isoformat()}`,
          },
          { t: 'h', text: 'The command-line layer' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 30-4 The subcommands in cli.py',
            code: `import argparse
import sqlite3

from .repo import CardRepo
from .service import review


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="wordbook")
    parser.add_argument("--db", default="words.db")
    sub = parser.add_subparsers(dest="cmd", required=True)

    add = sub.add_parser("add")
    add.add_argument("front")
    add.add_argument("back")

    sub.add_parser("due")

    rate = sub.add_parser("rate")
    rate.add_argument("id", type=int)
    rate.add_argument("grade", type=int, choices=[0, 1, 2, 3])

    args = parser.parse_args(argv)
    conn = sqlite3.connect(args.db)
    repo = CardRepo(conn)

    if args.cmd == "add":
        repo.upsert(args.front, args.back)
        print("saved")
    elif args.cmd == "due":
        for row in repo.due():
            print(row["id"], row["front"], row["due_at"])
    else:
        print(review(repo, args.id, args.grade))
    return 0`,
          },
          { t: 'h', text: 'Tests' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 30-5 Testing the storage layer with an in-memory database',
            code: `import sqlite3

from wordbook.repo import CardRepo


def make_repo() -> CardRepo:
    return CardRepo(sqlite3.connect(":memory:"))


def test_upsert_keeps_one_row():
    repo = make_repo()
    repo.upsert("apple", "a round fruit")
    repo.upsert("apple", "a round fruit (the fruit)")
    rows = repo.due()
    assert len(rows) == 1
    assert rows[0]["back"] == "a round fruit (the fruit)"`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: ':memory: makes tests fast',
            text: 'An in-memory SQLite database disappears when the connection closes; one connection per test means no interference and no temporary files left behind.',
          },
          { t: 'h', text: 'Retrospective' },
          {
            t: 'p',
            text: 'The project is under 200 lines, yet it uses most of this book: the object model (aware times), containers, exceptions, modules and packages, type hints, SQLite, testing, packaging. Real engineering skill is assembling these primitives into layers.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 30-1: implement the `export` subcommand that dumps all cards as JSON.',
              'Exercise 30-2: write parameterised tests for `next_state` covering all four grades 0/1/2/3.',
              'Exercise 30-3: add a rule “lower ease after seven days without review” and cover it with tests.',
              'Exercise 30-4: replace `--db` with an XDG-compliant default under the user directory, creating the directory when missing.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Reference answer for 30-4',
            text: 'Use `pathlib.Path.home() / ".local/share/wordbook/words.db"`, call `mkdir(parents=True, exist_ok=True)`, then connect. On Windows `%APPDATA%` is the better location.',
          },
        ],
        takeaways: [
          'Layering is not for looks; it is so each layer can be tested alone.',
          'Do “update if exists” in SQL to avoid the read-modify race.',
          'Keep the algorithm explainable: simple rules plus a cap are easier to maintain than a clever formula.',
        ],
      },
      {
        id: 'py-stats',
        title: 'Data Analysis with the Standard Library',
        lead: 'Not every analysis needs pandas. For CSVs up to a few hundred megabytes, `csv` + `statistics` + `collections` is enough, and adds no dependencies.',
        blocks: [
          {
            t: 'p',
            text: 'Analysis has four moves: read, clean, summarise, present. The standard library covers the first three; the fourth goes to a text table or an export.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Stream large files with `csv` plus a generator;',
              'Compute mean, median and standard deviation with `statistics`;',
              'Group and count with `Counter`, and print an aligned text table.',
            ],
          },
          { t: 'h', text: 'Reading and cleaning' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 31-1 Streaming and skipping bad rows',
            code: `import csv


def read_scores(path):
    with open(path, encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            try:
                yield {"name": row["name"].strip(), "score": float(row["score"])}
            except (KeyError, TypeError, ValueError):
                continue          # skip the bad row, do not abort the whole file`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Count the dirty data',
            text: 'Skipping silently hides problems. A production script should also accumulate `skipped` and print “read 1000 rows, skipped 12”, otherwise missing data looks normal.',
          },
          { t: 'h', text: 'Statistics' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 31-2 Descriptive statistics',
            code: `import statistics

scores = [92, 78, 88, 100, 66]

print("mean", statistics.mean(scores))
print("median", statistics.median(scores))
print("stdev", round(statistics.stdev(scores), 2))
print("mode", statistics.mode(scores))
print("max/min", max(scores), min(scores))`,
          },
          {
            t: 'p',
            text: 'The mean is dragged around by outliers; the median is not. Report both and the reader can tell whether the distribution is skewed.',
          },
          { t: 'h', text: 'Grouping and ranking' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 31-3 Grouping by score band',
            code: `from collections import Counter

rows = [
    {"name": "Ada", "score": 92},
    {"name": "Bob", "score": 78},
    {"name": "Cara", "score": 92},
]

def band(score: float) -> str:
    return "A" if score >= 90 else "B" if score >= 80 else "C"

counts = Counter(band(row["score"]) for row in rows)
print(counts)                      # Counter({'A': 2, 'C': 1})

for name, score in Counter((row["name"], row["score"]) for row in rows).most_common():
    print(name, score)`,
          },
          { t: 'h', text: 'Printing an aligned table' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 31-4 A fixed-width text table',
            code: `def render_table(headers, rows) -> str:
    widths = [len(h) for h in headers]
    for row in rows:
        for index, cell in enumerate(row):
            widths[index] = max(widths[index], len(str(cell)))

    line = "  ".join(h.ljust(widths[i]) for i, h in enumerate(headers))
    sep = "  ".join("-" * w for w in widths)
    body = "\\n".join(
        "  ".join(str(cell).ljust(widths[i]) for i, cell in enumerate(row)) for row in rows
    )
    return "\\n".join([line, sep, body])


print(render_table(["name", "score"], [["Ada", 92], ["Bob", 78]]))`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Width of CJK characters',
            text: '`len("中文")` is 2, but it occupies four character widths on screen, so alignment drifts. Either pad with full-width spaces or keep the table from mixing CJK and Latin text.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 31-1: read a CSV of scores and print the count and share of each band.',
              'Exercise 31-2: compute the mean after dropping the highest and lowest scores.',
              'Exercise 31-3: change Example 31-4 into an alignment function that understands CJK width (hint: `unicodedata.east_asian_width`).',
              'Exercise 31-4: explain why you would use `statistics.stdev` instead of writing the formula yourself.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Reference answer for 31-4',
            text: 'The standard implementation handles the difference between sample (n-1) and population (n) standard deviation, numerical stability and the empty-sequence error; hand-written formulas tend to fail at the edges.',
          },
        ],
        takeaways: [
          'Stream the input and count skipped rows; that is more robust than loading everything into memory.',
          'Report the mean together with the median to show skew.',
          'Align text tables by display width, not by character count.',
        ],
      },
      {
        id: 'py-async-crawl',
        title: 'Async Crawling and Rate Limiting',
        lead: 'The point of bulk fetching is not speed but “do not knock the other side over, and do not crash your own.” This chapter builds a polite concurrent crawler with asyncio.',
        blocks: [
          {
            t: 'p',
            text: 'Fetching 100 pages serially at 200 ms each takes 20 seconds; at 10 concurrent it takes 2. But too much concurrency gets you rate-limited or blocked, and lets memory and connection counts run away. The right recipe is bounded concurrency, retries and writing to disk.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Limit concurrency with `asyncio.Semaphore`;',
              'Handle partial failure with `gather` and `as_completed`;',
              'Write results to disk immediately instead of holding them all in memory.',
            ],
          },
          { t: 'h', text: 'Bounded concurrency' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 32-1 Controlling concurrency with a semaphore',
            code: `import asyncio


async def fetch(url: str, sem: asyncio.Semaphore) -> str:
    async with sem:                       # at most N running at once
        await asyncio.sleep(0.2)          # the real thing: await client.get(url)
        return f"{url} ok"


async def main(urls: list[str]) -> None:
    sem = asyncio.Semaphore(5)
    results = await asyncio.gather(*(fetch(u, sem) for u in urls), return_exceptions=True)
    for item in results:
        print("failed" if isinstance(item, Exception) else item)


asyncio.run(main([f"https://example.com/{i}" for i in range(12)]))`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`return_exceptions=True` is the important part',
            text: 'By default one task raising makes `gather` fail as a whole and every other result is lost. Batch jobs almost always want this flag.',
          },
          { t: 'h', text: 'Write while you fetch' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 32-2 Write each result as it completes',
            code: `import asyncio
import json
from pathlib import Path


async def crawl(urls: list[str], out: Path) -> int:
    sem = asyncio.Semaphore(5)
    ok = 0
    with out.open("w", encoding="utf-8") as handle:
        tasks = [asyncio.create_task(fetch(u, sem)) for u in urls]
        for task in asyncio.as_completed(tasks):
            try:
                result = await task
            except Exception as err:
                handle.write(json.dumps({"error": str(err)}, ensure_ascii=False) + "\\n")
                continue
            handle.write(json.dumps({"url": result}, ensure_ascii=False) + "\\n")
            handle.flush()                # visible at once, a crash does not lose everything
            ok += 1
    return ok`,
          },
          { t: 'h', text: 'Politeness and compliance' },
          {
            t: 'list',
            items: [
              'Read `robots.txt` and the site terms first; do not crawl what is disallowed;',
              'Limit the rate: no more than 1–2 requests per second per domain;',
              'Set a `User-Agent` that states who you are and why;',
              'Fetch only the fields you need, never mirror the whole site.',
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Crawling hits somebody else’s server',
            text: 'Dialling concurrency to 100 feels great but is really a load test against someone else’s service. Rate limiting is not a technical compromise; it is basic courtesy, and it keeps you from being blocked.',
          },
          { t: 'h', text: 'Retries and timeouts' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 32-3 A budget per request',
            code: `async def fetch_with_budget(url: str, sem, attempts: int = 3) -> str:
    async with sem:
        for attempt in range(attempts):
            try:
                return await asyncio.wait_for(_get(url), timeout=5)
            except asyncio.TimeoutError:
                if attempt == attempts - 1:
                    raise
                await asyncio.sleep(2 ** attempt)
        raise RuntimeError("unreachable")`,
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 32-1: run Example 32-1 with concurrency 1 and 10 and compare total time.',
              'Exercise 32-2: make Example 32-2 write failed rows to a separate file.',
              'Exercise 32-3: explain why “gather every result, then write the file” is dangerous when crawling many pages.',
              'Exercise 32-4: write a function that reads the `Disallow` list from robots.txt and checks it before crawling.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Reference answer for 32-3',
            text: 'Every result sits in memory, so memory explodes with many pages, and a mid-run crash saves nothing at all. Writing as you go plus flush limits the loss to a single record.',
          },
        ],
        takeaways: [
          'Cap concurrency with a semaphore instead of firing everything at once.',
          'For batch jobs use `return_exceptions=True` or `as_completed` so one failure does not sink the whole run.',
          'Rate limiting and robots.txt are a floor, not an option.',
        ],
      },
      {
        id: 'py-concurrency-2',
        title: 'Concurrency, Part Two: Queues, Backpressure and Cancellation',
        lead: 'Thread pools and coroutines are only the beginning. The hard part is what to do when production is fast and consumption is slow, and how to stop a task cleanly when you have to.',
        blocks: [
          {
            t: 'p',
            text: 'The most common failure in concurrent systems is not being too slow but the fast end crushing the slow end: memory climbs to OOM, the queue grows without bound, the connection pool is exhausted. The answer is a bounded queue, backpressure and cancellation.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Bound producer and consumer with `queue.Queue(maxsize)`;',
              'Understand backpressure: when the queue is full the producer waits rather than dropping data or eating memory;',
              'Use a cancellation signal so tasks stop at a safe point and finish their cleanup.',
            ],
          },
          { t: 'h', text: 'Bounded queues and backpressure' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 34-1 Producer / consumer',
            code: `import queue
import threading
import time

work: queue.Queue[int] = queue.Queue(maxsize=4)   # bounded: at most 4 pending
done = threading.Event()


def producer():
    for item in range(20):
        work.put(item)            # blocks when full: that is backpressure
        time.sleep(0.02)
    work.put(None)                # poison pill: tell consumers to finish


def consumer(name: str):
    while True:
        item = work.get()
        if item is None:
            work.put(None)        # pass the pill on so other consumers can exit too
            return
        time.sleep(0.05)          # slow consumer
        print(name, "handled", item)
        work.task_done()


threads = [threading.Thread(target=consumer, args=(f"c{i}",)) for i in range(2)]
for thread in threads:
    thread.start()
producer_thread = threading.Thread(target=producer)
producer_thread.start()
producer_thread.join()
for thread in threads:
    thread.join()`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`maxsize` is the system’s fuse',
            text: 'An unbounded queue grows memory linearly as consumers slow down, until OOM. Give it a limit and the pressure goes straight back to the producer — far better than crashing.',
          },
          { t: 'h', text: 'Cancellation: stop the task at a safe point' },
          {
            t: 'p',
            text: 'A thread cannot be killed, only asked to stop. Use an `Event` as the cancellation signal, check it in the loop, and finish cleanup before exiting (close files, commit transactions, return connections).',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 34-2 A cancellable long task',
            code: `import threading
import time

stop = threading.Event()


def worker():
    processed = 0
    while not stop.is_set():
        time.sleep(0.05)
        processed += 1
    # cleanup belongs in finally for robustness
    print("handled", processed, "items")


thread = threading.Thread(target=worker)
thread.start()
time.sleep(0.2)
stop.set()                # request a stop
thread.join(timeout=2)    # wait for it to wind down, but not forever
print("stopped", not thread.is_alive())`,
          },
          { t: 'h', text: 'Cancellation in asyncio' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 34-3 Task cancellation and cleanup',
            code: `import asyncio


async def job(name: str):
    try:
        for tick in range(100):
            await asyncio.sleep(0.1)
            print(name, tick)
    except asyncio.CancelledError:
        print(name, "cancelled, releasing resources")
        raise                     # you must re-raise, or the cancellation is swallowed


async def main():
    task = asyncio.create_task(job("a"))
    await asyncio.sleep(0.35)
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        print("cancellation confirmed")


asyncio.run(main())`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Swallowing CancelledError stops the program from shutting down',
            text: 'A coroutine that catches `CancelledError` must `raise` again; otherwise the caller waits forever for the cancellation to complete and the process hangs on exit.',
          },
          { t: 'h', text: 'Timeouts and resource limits' },
          {
            t: 'list',
            items: [
              'Every external call needs a timeout (network, database, subprocess);',
              'A larger thread-pool `max_workers` is not better; it is limited by CPU and downstream capacity;',
              'Connection pools need a size limit and an acquire timeout, otherwise “waiting for a connection” becomes a new deadlock.',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 34-4 Timeout protection',
            code: `from concurrent.futures import ThreadPoolExecutor, TimeoutError


def slow_task():
    import time

    time.sleep(5)
    return "done"


with ThreadPoolExecutor(max_workers=1) as pool:
    future = pool.submit(slow_task)
    try:
        print(future.result(timeout=1))
    except TimeoutError:
        print("timed out, giving up")
        future.cancel()`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '`cancel()` does nothing for a task that has started',
            text: 'It can only cancel work that has not begun. A function already running will finish anyway, so real timeouts need checks inside the function.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 34-1: set the queue limit in Example 34-1 to 1 and then 100 and watch how the producer waits.',
              'Exercise 34-2: add one retry per failed item in the consumer and log the failure count.',
              'Exercise 34-3: implement pause / resume with `Event`, instead of only stop.',
              'Exercise 34-4: explain why you still check `is_alive()` after `thread.join(timeout=2)`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Reference answer for 34-4',
            text: '`join(timeout)` only guarantees waiting at most that long; the thread may still be running after the timeout. Check `is_alive()` and then decide whether to log a warning or exit hard.',
          },
        ],
        takeaways: [
          'A bounded queue pushes pressure back to the producer and keeps memory from being drained.',
          'Threads ask to stop with `Event`; coroutines use `cancel()` and re-raise after cleanup.',
          'Every external call needs a timeout, and pool size is constrained by downstream capacity.',
        ],
      },
      {
        id: 'py-serialization',
        title: 'Serialization and Data Modelling',
        lead: 'Inside the program data is objects; outside it is bytes or text. Serialization is the translation between the two, and a bad translation is dirty data in production.',
        blocks: [
          {
            t: 'p',
            text: 'JSON is the lingua franca, CSV is the language of tables, Pickle is a Python dialect. The cost of a wrong choice is rarely “it does not run” but “six months later the data cannot be migrated.”',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Define domain objects as dataclasses and control serialization explicitly;',
              'Handle dates, Decimal and enums, which JSON does not support directly;',
              'Know why Pickle cannot be used across languages or on untrusted data.',
            ],
          },
          { t: 'h', text: 'Convert explicitly, do not rely on magic' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 35-1 Converting between dataclass and JSON',
            code: `import json
from dataclasses import dataclass, asdict
from datetime import datetime, timezone


@dataclass
class Session:
    id: int
    started_at: datetime
    minutes: int

    def to_json(self) -> str:
        payload = asdict(self)
        payload["started_at"] = self.started_at.isoformat()
        return json.dumps(payload, ensure_ascii=False)

    @classmethod
    def from_json(cls, text: str) -> "Session":
        raw = json.loads(text)
        return cls(
            id=int(raw["id"]),
            started_at=datetime.fromisoformat(raw["started_at"]),
            minutes=int(raw["minutes"]),
        )


s = Session(1, datetime.now(timezone.utc), 25)
print(Session.from_json(s.to_json()))`,
          },
          {
            t: 'p',
            text: 'Do not lean on catch-alls like `default=str`: they turn times into strings that are hard to parse and Decimal into a float. Three explicit lines buy you data you can read back.',
          },
          { t: 'h', text: 'Types JSON does not support' },
          {
            t: 'table',
            head: ['Type', 'Recommended representation', 'Note'],
            rows: [
              ['`datetime`', 'ISO 8601 string with a timezone', 'Read back with `fromisoformat`'],
              ['`Decimal`', 'A string, or integer cents', 'float loses precision'],
              ['`set`', 'A sorted list', 'Stable order makes comparison easy'],
              ['`bytes`', 'A base64 string', 'Never plain `str(b)`'],
              ['enum', '`.value`', 'Storing names survives refactors better'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 35-2 A custom encoder',
            code: `import json
from decimal import Decimal


class Encoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, Decimal):
            return str(obj)
        if isinstance(obj, set):
            return sorted(obj)
        return super().default(obj)


print(json.dumps({"price": Decimal("19.90"), "tags": {"b", "a"}}, cls=Encoder))`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`json.dumps`’s `default` is the last net',
            text: 'It only fires for unknown types and is easily mistaken for a universal converter. The type mapping belongs in the model (`to_dict`), not scattered around.',
          },
          { t: 'h', text: 'The limits of Pickle' },
          {
            t: 'p',
            text: 'Pickle can serialize almost any object, but deserializing is equivalent to executing arbitrary code. It suits only temporary caches you write and read yourself on the same machine — never network transport, never user uploads.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 35-3 Where the safe boundary lies',
            code: `import pickle

data = {"a": 1}
blob = pickle.dumps(data)
print(pickle.loads(blob))          # local cache: fine

# If the following ever ran, arbitrary code could execute on any machine reading that file
# pickle.loads(untrusted_bytes)    # absolutely never

import json

print(json.loads('{"a": 1}'))      # across processes / languages: use JSON`,
          },
          { t: 'h', text: 'Versions and compatibility' },
          {
            t: 'list',
            items: [
              'Give every record a `version` field and route old versions through a migration function;',
              'New fields get defaults; before deleting a field, keep reading it for one version;',
              'Never reuse a field name for a new meaning — historical data breaks instantly.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'A format is a contract',
            text: 'Once written to disk or sent to someone else, field names and meanings become a contract. Changing them needs a migration plan, not just “edit and ship.”',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 35-1: add a `version` field to `Session` and write a `from_json` that reads old JSON.',
              'Exercise 35-2: write a `Decimal` amount to JSON and read it back; verify there is no loss of precision.',
              'Exercise 35-3: explain why “a pickle file uploaded by a user” is a serious security problem.',
              'Exercise 35-4: design a CSV export format that can express a nested list of tags.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Reference answer for 35-4',
            text: 'Join the tags into one field with semicolons, or export two tables (main and tags) linked by id. The first is simple but hard to query; the second is more regular.',
          },
        ],
        takeaways: [
          'Put serialization in the model instead of relying on JSON’s fallback conversion.',
          'Dates as ISO strings with a timezone; money as strings or integer cents.',
          'Pickle is for local caches only; across processes, always JSON.',
        ],
      },
      {
        id: 'py-debugging',
        title: 'Diagnosing Real Failures',
        lead: 'Production problems do not hand you a traceback. This chapter covers three typical failures — memory growing, the program hanging, results slow — and the order in which to investigate each.',
        blocks: [
          {
            t: 'p',
            text: 'The first step is always narrowing the scope: which process, which function, which kind of input. The second is reproducibility: once a problem can be reproduced reliably, the rest is just time.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Locate a memory growth point with `tracemalloc`;',
              'Use thread stacks and timeouts to find where the program is stuck;',
              'Break “slow” into concrete stages with logging and timing.',
            ],
          },
          { t: 'h', text: 'Memory keeps climbing' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 36-1 Finding growth with tracemalloc',
            code: `import tracemalloc

tracemalloc.start(10)          # keep 10 frames of call stack

cache = []
for step in range(1, 6):
    cache.append([0] * (step * 10_000))
    snapshot = tracemalloc.take_snapshot()
    top = snapshot.statistics("lineno")[:1]
    print(step, top[0])

print(tracemalloc.get_traced_memory())`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Common sources of memory growth',
            text: 'Unbounded global caches, event listeners never unbound, repeated appends in a loop, closures holding large objects, accumulating log handlers. Suspect an unbounded container before you suspect a leak.',
          },
          { t: 'h', text: 'The program hangs' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 36-2 Dumping every thread’s stack',
            code: `import faulthandler

faulthandler.dump_traceback_later(10, repeat=False)   # print automatically after 10 seconds

# Or use a signal: faulthandler.register(signal.SIGUSR1)
# When it hangs, send that signal and every thread’s stack goes to stderr`,
          },
          {
            t: 'p',
            text: 'If several threads are all parked in `lock.acquire`, it is almost certainly a deadlock; if they are all in `socket.recv`, it is probably a network wait without a timeout.',
          },
          { t: 'h', text: 'Results are slow' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 36-3 Timing by stage',
            code: `import time
from contextlib import contextmanager


@contextmanager
def stage(name: str, sink: list):
    start = time.perf_counter()
    try:
        yield
    finally:
        sink.append((name, round((time.perf_counter() - start) * 1000, 1)))


timings = []
with stage("read", timings):
    time.sleep(0.05)
with stage("parse", timings):
    time.sleep(0.12)
with stage("write", timings):
    time.sleep(0.03)

print(timings)      # [('read', 50.1), ('parse', 120.3), ('write', 30.2)]`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'IO first, or CPU?',
            text: 'Run the same data twice: if the second run is much faster it is probably cache or IO; if it is just as slow, it is probably CPU. That single step removes half the guesswork.',
          },
          { t: 'h', text: 'Logging: a letter to your future self' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 36-4 Logging with context',
            code: `import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
log = logging.getLogger("import")


def import_rows(path: str) -> int:
    log.info("starting import %s", path)
    try:
        rows = read_rows(path)
    except Exception:
        log.exception("import failed: %s", path)     # includes the stack
        raise
    log.info("import done rows=%d", len(rows))
    return len(rows)`,
          },
          { t: 'h', text: 'A fixed procedure' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**Confirm the symptom**: which feature, which input, how often;',
              '**Narrow the scope**: bisect the code with comments, bisect the data volume;',
              '**Form a hypothesis and test it**: change one variable at a time;',
              '**Leave evidence**: logs, tests, monitoring, so next time needs no re-investigation.',
            ],
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 36-1: write a program with an unbounded cache and watch it grow with `tracemalloc`.',
              'Exercise 36-2: deliberately deadlock two threads, dump the stacks with `faulthandler` and read them.',
              'Exercise 36-3: add stage timing to a slow function and find the real bottleneck.',
              'Exercise 36-4: explain why “add logging first, then guess” is faster than “just change the code.”',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Reference answer for 36-4',
            text: 'Guessing introduces new variables and makes the problem harder to reproduce; logs freeze the scene so any change can be verified. Debugging is really about controlling variables.',
          },
        ],
        takeaways: [
          'For memory, look for unbounded containers first; `tracemalloc` points at the line.',
          'When it hangs, dump thread stacks: lock waits and IO without timeouts are the two prime suspects.',
          'When it is slow, time each stage and turn “which part is slow” into a fact rather than a feeling.',
        ],
      },
      {
        id: 'py-datetime',
        title: 'Dates, Times and Time Zones',
        lead: 'Time is the type most easily got wrong: local time, UTC, daylight saving, adding one day across a month boundary. This chapter nails the rules down.',
        blocks: [
          {
            t: 'p',
            text: 'Three iron rules: store UTC with a time zone attached; compute with aware `datetime` values; convert to local only at the point of display. Any comparison that lets a naive time take part is a bet on the time zone of whatever machine ends up running it.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Tell aware from naive, and know the difference between `astimezone()` and `replace(tzinfo=)`;',
              'Add and subtract with `timedelta` instead of counting the days in each month by hand;',
              'Convert “10 a.m. in some city” to UTC correctly.',
            ],
          },
          { t: 'h', text: 'Aware and naive' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 37-1 The two kinds cannot be mixed',
            code: `from datetime import datetime, timezone

naive = datetime(2026, 11, 19, 10, 0)
aware = datetime(2026, 11, 19, 10, 0, tzinfo=timezone.utc)

try:
    print(naive < aware)
except TypeError as err:
    print("cannot compare:", err)

print(aware.astimezone().isoformat())     # to local time, with offset`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`replace(tzinfo=...)` is not a conversion',
            text: 'It only sticks a label on the value; it doesn’t change the number. To turn “10 a.m. Beijing time” into UTC you need `astimezone`, or a value built with `ZoneInfo` and then converted.',
          },
          { t: 'h', text: 'Time zone conversion' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 37-2 Representing local time with ZoneInfo',
            code: `from datetime import datetime, timezone
from zoneinfo import ZoneInfo

beijing = ZoneInfo("Asia/Shanghai")
local_time = datetime(2026, 11, 19, 10, 0, tzinfo=beijing)

utc = local_time.astimezone(timezone.utc)
print(utc.isoformat())          # 2026-11-19T02:00:00+00:00

back = utc.astimezone(beijing)
print(back.strftime("%Y-%m-%d %H:%M %Z"))`,
          },
          { t: 'h', text: 'Arithmetic and boundaries' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 37-3 Adding days, and the end of a month',
            code: `from datetime import datetime, timedelta, timezone

now = datetime(2026, 1, 31, 12, 0, tzinfo=timezone.utc)
print((now + timedelta(days=1)).date())     # 2026-02-01: carried over automatically

# There is no standard "add a month": months differ in length
def add_months(value: datetime, months: int) -> datetime:
    month = value.month - 1 + months
    year = value.year + month // 12
    month = month % 12 + 1
    day = min(value.day, [31, 29 if year % 4 == 0 else 28, 31, 30, 31, 30,
                          31, 31, 30, 31, 30, 31][month - 1])
    return value.replace(year=year, month=month, day=day)

print(add_months(now, 1).date())            # 2026-02-28`,
          },
          {
            t: 'p',
            text: 'Testing leap years with nothing but `year % 4` breaks in 2100. In production code call `calendar.monthrange(year, month)` instead of hand-writing a table of month lengths.',
          },
          { t: 'h', text: 'Parsing user input' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 37-4 Where lenient parsing stops',
            code: `from datetime import datetime

for text in ("2026-11-19", "2026/11/19", "19-11-2026"):
    for fmt in ("%Y-%m-%d", "%Y/%m/%d", "%d-%m-%Y"):
        try:
            print(text, "->", datetime.strptime(text, fmt).date())
            break
        except ValueError:
            continue
    else:
        print(text, "unrecognised")`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Do not guess the format',
            text: 'Whether “01/02/2026” means 2 January or 1 February depends on where the reader lives. Use ISO 8601 in every interface, and state the expected format explicitly when a human is the one typing.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 37-1: convert “2026-11-19 23:30 Beijing time” to UTC and to New York time.',
              'Exercise 37-2: count how many whole working days lie between two dates.',
              'Exercise 37-3: rewrite the end-of-month handling in Example 37-3 using `calendar.monthrange`.',
              'Exercise 37-4: explain why “taking a local time and calling `replace(tzinfo=utc)` on it” produces an eight-hour error.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 37-4 reference',
            text: '`replace` changes the label, not the value: a time that meant 10 a.m. is labelled 10 a.m. UTC, while the real UTC time is 2 a.m., so everything is off by eight hours.',
          },
        ],
        takeaways: [
          'Store UTC, compute with aware values, convert to local for display — three iron rules.',
          '`replace(tzinfo=)` labels; it does not convert.',
          'Take month lengths from `calendar`; never write them out by hand.',
        ],
      },
      {
        id: 'py-encoding',
        title: 'Multilingual Text and Encoding',
        lead: 'Mojibake is not a display problem; it is the wrong encoding. This chapter starts at the byte and settles UTF-8, BOM and normalisation in one pass.',
        blocks: [
          {
            t: 'p',
            text: 'A character is an abstract symbol, a byte is a unit of storage, and an encoding is the mapping between the two. UTF-8 spends one to four bytes on a code point and keeps the ASCII range byte-for-byte compatible with older encodings, which is why English files look unchanged after the switch.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Explain “one Chinese character, three bytes”, and know that `len()` counts code points;',
              'Handle BOMs, CRLF and invalid bytes;',
              'Use NFC/NFD normalisation to settle “looks identical, compares unequal”.',
            ],
          },
          { t: 'h', text: 'Bytes and characters' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 38-1 Three kinds of length',
            code: `text = "中文A"

print(len(text))                       # 3 code points
raw = text.encode("utf-8")
print(len(raw))                        # 7 bytes: 3 + 3 + 1
print(raw.hex())                       # e4b8ad e69687 41

print(raw.decode("utf-8"))             # 中文A
print(b"\\xe4\\xb8\\xad".decode("utf-8"))  # 中`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Decoding UTF-8 as GBK raises or turns to mojibake',
            text: 'On Windows, `open()` without `encoding` uses the local code page. Always write `encoding="utf-8"` when reading a CSV somebody else produced, and probe first (`charset-normalizer`) when you cannot be sure.',
          },
          { t: 'h', text: 'BOM and line endings' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 38-2 Handling the BOM Excel leaves behind',
            code: `from pathlib import Path

path = Path("from_excel.csv")
text = path.read_text(encoding="utf-8-sig")   # strips the BOM
print(text.splitlines()[0])                   # the first line carries no \\ufeff`,
          },
          {
            t: 'p',
            text: 'Open a file that carries a BOM as plain `utf-8` and the first line starts with an invisible character, so headers that look identical fail to match. Write files meant for Excel as `utf-8-sig`; use `utf-8` everywhere else.',
          },
          { t: 'h', text: 'Normalisation: identical on screen, unequal in memory' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 38-3 NFC and NFD',
            code: `import unicodedata

a = "é"                      # one code point, U+00E9
b = "e\\u0301"               # e plus a combining acute accent

print(a == b)                # False
print(len(a), len(b))        # 1 2

print(unicodedata.normalize("NFC", a) == unicodedata.normalize("NFC", b))  # True`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Normalise before comparing',
            text: 'Usernames, search keywords, tag de-duplication — all should be `NFC`-normalised before the comparison. Otherwise one character turns into two records in the database.',
          },
          { t: 'h', text: 'Truncation and width' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 38-4 Truncating by display width',
            code: `import unicodedata


def width(char: str) -> int:
    return 2 if unicodedata.east_asian_width(char) in ("W", "F") else 1


def truncate(text: str, limit: int) -> str:
    total = 0
    for index, char in enumerate(text):
        total += width(char)
        if total > limit:
            return text[:index] + "…"
    return text


print(truncate("中文abc英文", 6))     # 中文a…`,
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 38-1: read a CSV that carries a BOM and print each header field with its length.',
              'Exercise 38-2: write a function that says whether two strings are equal after NFC normalisation.',
              'Exercise 38-3: align a column of Chinese text into a table by display width.',
              'Exercise 38-4: explain the result and the risk of `b"\\xff".decode("utf-8", errors="ignore")`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 38-4 reference',
            text: 'The result is an empty string: the invalid bytes are dropped. `ignore` loses data silently and is best reserved for masking log output; `replace` at least leaves a visible marker.',
          },
        ],
        takeaways: [
          '`len()` counts code points; for bytes, encode first and then look.',
          'Read Excel exports with `utf-8-sig`, everything else with `utf-8`.',
          'Normalise to `NFC` before comparing any two pieces of text.',
        ],
      },
      {
        id: 'py-idempotency',
        title: 'Caching, Idempotency and Retries',
        lead: 'Distributed systems have no “exactly once”; they have “safe to run twice”. This chapter is about making an operation safe to replay.',
        blocks: [
          {
            t: 'p',
            text: 'Idempotency means the same request produces the same result whether it runs once or five times. Retries, redelivered messages and users double-clicking make “runs five times” the normal case, not a rare one.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Turn an insert into “ignore if present” with an idempotency key;',
              'Design writes that are safe to retry;',
              'Know the three cache invalidation strategies and the trap in each.',
            ],
          },
          { t: 'h', text: 'Idempotency keys' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 39-1 De-duplicating with a unique key',
            code: `import sqlite3

conn = sqlite3.connect(":memory:")
conn.execute(
    """
    CREATE TABLE payments (
        idempotency_key TEXT PRIMARY KEY,
        amount INTEGER NOT NULL,
        created_at TEXT NOT NULL
    )
    """
)


def charge(key: str, amount: int, now: str) -> str:
    try:
        conn.execute(
            "INSERT INTO payments (idempotency_key, amount, created_at) VALUES (?, ?, ?)",
            (key, amount, now),
        )
        return "charged"
    except sqlite3.IntegrityError:
        return "already charged"      # repeat request: do not charge twice`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'The caller generates the key',
            text: 'The client mints a UUID for one business intent and reuses it on every retry. The server only has to answer “have I seen this before?”; it never has to guess.',
          },
          { t: 'h', text: 'Making writes replayable' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**State machines instead of counters**: `status = "paid"` rather than `balance += 1`;',
              '**Version numbers**: `UPDATE ... WHERE version = ?`, and re-read on a conflict;',
              '**Log first, act second**: after a crash the log lets you finish the job (the outbox pattern).',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 39-2 Retrying with optimistic locking',
            code: `def update_with_version(conn, row_id: int, new_value: str) -> bool:
    for _ in range(3):
        row = conn.execute("SELECT version FROM items WHERE id = ?", (row_id,)).fetchone()
        if row is None:
            return False
        changed = conn.execute(
            "UPDATE items SET value = ?, version = version + 1 WHERE id = ? AND version = ?",
            (new_value, row_id, row[0]),
        ).rowcount
        if changed == 1:
            return True
    return False`,
          },
          { t: 'h', text: 'Three cache decisions' },
          {
            t: 'table',
            head: ['Question', 'What to do', 'Trap'],
            rows: [
              [
                'When to add a cache',
                'Read-heavy, expensive to compute',
                'Under heavy writes the cache is pure overhead',
              ],
              [
                'When to invalidate',
                'Delete after a write (never update)',
                'Updating the cache races with concurrent readers',
              ],
              ['Expiry', 'Always set a TTL', 'A cache that never expires goes stale in the end'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 39-3 A cache with a TTL',
            code: `import time


class TtlCache:
    def __init__(self, ttl: float):
        self.ttl = ttl
        self.store: dict[str, tuple[float, object]] = {}

    def get(self, key: str):
        item = self.store.get(key)
        if not item:
            return None
        expires_at, value = item
        if expires_at < time.time():
            self.store.pop(key, None)
            return None
        return value

    def set(self, key: str, value) -> None:
        self.store[key] = (time.time() + self.ttl, value)`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Cache avalanche',
            text: 'When a large set of keys expires at the same moment, the whole load lands on the database at once. Jitter the TTL by ±10% and the spike flattens out.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 39-1: change Example 39-1 so a repeat request returns the first result instead of merely reporting that it already exists.',
              'Exercise 39-2: give `TtlCache` a capacity limit and least-recently-used eviction.',
              'Exercise 39-3: explain why “update the database, then delete the cache” can still leave inconsistent data.',
              'Exercise 39-4: design an idempotency scheme for sending an email.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 39-3 reference',
            text: 'The delete can fail, or a reader can put the old value back before the delete lands; either leaves stale data. The usual patch is delayed double deletion plus a TTL as backstop, accepting a short window of inconsistency.',
          },
        ],
        takeaways: [
          'Idempotency keys come from the caller; the server only ever asks whether it has seen one.',
          'Prefer state and version numbers for writes; avoid accumulating in place.',
          'Every cache needs a TTL, every TTL needs jitter, and a write deletes rather than updates.',
        ],
      },
      {
        id: 'py-config',
        title: 'Configuration and Environment Variables',
        lead: 'Hard-coding configuration means re-releasing to change a port. This chapter is about running the same code in different environments.',
        blocks: [
          {
            t: 'p',
            text: 'Configuration has a precedence order: command-line flags > environment variables > config files > defaults. Fix it once and “why is this pointing at the test database?” becomes a question with an answer.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Override defaults from environment variables, and validate at startup;',
              'Keep secrets apart from the code, and never commit them;',
              'Make a bad configuration fail at startup, not a third of the way through a run.',
            ],
          },
          { t: 'h', text: 'Layered reading' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 40-1 A configuration that can be validated',
            code: `import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Config:
    db_path: str
    port: int
    debug: bool
    token: str

    @classmethod
    def from_env(cls) -> "Config":
        db_path = os.environ.get("APP_DB", "data/app.db")
        port_text = os.environ.get("APP_PORT", "8000")
        token = os.environ.get("APP_TOKEN", "")

        try:
            port = int(port_text)
        except ValueError as err:
            raise ValueError(f"APP_PORT is not an integer: {port_text!r}") from err

        if not 1 <= port <= 65535:
            raise ValueError(f"port out of range: {port}")
        if not token:
            raise ValueError("missing APP_TOKEN")

        return cls(db_path=db_path, port=port, debug=os.environ.get("APP_DEBUG") == "1", token=token)`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Validate at startup, fail fast',
            text: 'A configuration error discovered mid-run costs ten times what it costs at boot. Keep every check inside `from_env()`, so the program knows before it does anything whether it can run at all.',
          },
          { t: 'h', text: 'Keys never enter the repository' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 40-2 The role of each file',
            code: `# .env.example (committed: placeholders only)
APP_DB=data/app.db
APP_PORT=8000
APP_TOKEN=change-me

# .env (real local values, listed in .gitignore)
APP_TOKEN=sk-live-xxxxx

# Code reads os.environ; it never reads the .env file itself
# A loader (python-dotenv, a start script) puts .env into the environment`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Never print the configuration object into a log',
            text: '`print(config)` prints the token along with everything else. Mark secret fields `repr=False` (dataclasses support `field(repr=False)`), or redact before printing.',
          },
          { t: 'h', text: 'Multiple environments' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 40-3 One codebase, three environments',
            code: `PROFILES = {
    "dev": {"debug": True, "db": "data/dev.db"},
    "test": {"debug": False, "db": ":memory:"},
    "prod": {"debug": False, "db": "/var/lib/app/app.db"},
}


def load(profile: str) -> dict:
    if profile not in PROFILES:
        raise ValueError(f"unknown profile: {profile}, choose from {list(PROFILES)}")
    return dict(PROFILES[profile])`,
          },
          {
            t: 'p',
            text: 'Express environment differences as one schema, so that tests can replace them wholesale. Never write `if os.environ["APP_ENV"] == "prod"` in business code — that scatters the environment decision across the codebase.',
          },
          { t: 'h', text: 'Command-line overrides' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 40-4 Parameter precedence',
            code: `import argparse
import os


def resolve_port(argv=None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, help="override APP_PORT")
    args = parser.parse_args(argv)

    if args.port:
        return args.port
    return int(os.environ.get("APP_PORT", "8000"))


print(resolve_port([]))                    # environment variable or default
print(resolve_port(["--port", "9000"]))    # command line wins`,
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 40-1: add `log_level` to `Config`, accepting only DEBUG/INFO/WARN/ERROR.',
              'Exercise 40-2: write a `.env` loader in thirty lines that handles `#` comments and quoted values.',
              'Exercise 40-3: explain why “putting the production address in the default” is a dangerous design.',
              'Exercise 40-4: give the configuration object a redacting `__repr__`.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 40-3 reference',
            text: 'A default like that connects to production silently the one time somebody forgets to configure things, and the mistake is expensive. Defaults should be local, safe, and loud when wrong — `localhost`, or empty.',
          },
        ],
        takeaways: [
          'Precedence: command line > environment > config file > defaults.',
          'Validate configuration in one place at startup; exit the moment it is wrong.',
          'Secrets live in environment variables only; `.env.example` holds placeholders.',
        ],
      },
      {
        id: 'py-logging',
        title: 'Logging and Observability',
        lead: 'Reaching for logs only once something has broken is usually too late. Logging is a design decision: who reads it, and what question are they trying to answer?',
        blocks: [
          {
            t: 'p',
            text: 'The observability trio: logs (what happened), metrics (how much of it), traces (which path one request took). A single-machine tool needs at least the logs done properly.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Use logging levels and handlers instead of `print` scattered everywhere;',
              'Put context in the log line (request id, user, elapsed time);',
              'Know what must never go into a log (passwords, tokens, full ID numbers).',
            ],
          },
          { t: 'h', text: 'Levels and output' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 41-1 Two handlers: console and file',
            code: `import logging
from logging.handlers import RotatingFileHandler

logger = logging.getLogger("app")
logger.setLevel(logging.INFO)

console = logging.StreamHandler()
console.setFormatter(logging.Formatter("%(levelname)s %(message)s"))

file = RotatingFileHandler("app.log", maxBytes=1_000_000, backupCount=3, encoding="utf-8")
file.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(name)s %(message)s"))

logger.addHandler(console)
logger.addHandler(file)

logger.info("started port=%s", 8000)`,
          },
          {
            t: 'p',
            text: '`%s` placeholders rather than f-strings: the message is formatted only when it is actually emitted, so a record filtered out by level costs no string building at all.',
          },
          { t: 'h', text: 'Context and request ids' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 41-2 Carrying a request id with LoggerAdapter',
            code: `import logging
import uuid

base = logging.getLogger("app")


def request_logger() -> logging.LoggerAdapter:
    return logging.LoggerAdapter(base, {"rid": uuid.uuid4().hex[:8]})


class WithRid(logging.Formatter):
    def format(self, record):
        record.rid = getattr(record, "rid", "-")
        return super().format(record)


handler = logging.StreamHandler()
handler.setFormatter(WithRid("%(rid)s %(levelname)s %(message)s"))
base.addHandler(handler)
base.setLevel(logging.INFO)

log = request_logger()
log.info("starting sync")
log.info("sync finished rows=%d", 12)`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'One log line should answer three questions',
            text: 'What happened, to which object, with what result. `sync finished rows=12` is worth a hundred `done`s.',
          },
          { t: 'h', text: 'What not to record' },
          {
            t: 'list',
            items: [
              'Passwords, tokens, cookies, full card numbers;',
              'Full national ID numbers and phone numbers (if you truly need them, mask them and keep the last four digits);',
              'Large binary payloads (record the length and a hash instead).',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 41-3 A masking function',
            code: `def mask(value: str, keep: int = 4) -> str:
    if len(value) <= keep:
        return "*" * len(value)
    return "*" * (len(value) - keep) + value[-keep:]


print(mask("13800138000"))     # ********8000
print(mask("sk-live-abcd1234"))`,
          },
          { t: 'h', text: 'From logs to metrics' },
          {
            t: 'p',
            text: 'Logs are for finding the cause; metrics are for seeing the trend. Even with no monitoring system, keep a few counters in the process — requests, failures, average latency — and print one summary line on the way out.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 41-4 The smallest useful metric',
            code: `from collections import Counter
import time


class Metrics:
    def __init__(self):
        self.counts = Counter()
        self.total_ms = 0.0

    def observe(self, name: str, elapsed_ms: float) -> None:
        self.counts[name] += 1
        self.total_ms += elapsed_ms

    def summary(self) -> str:
        rows = ", ".join(f"{k}={v}" for k, v in sorted(self.counts.items()))
        return f"{rows} avg_ms={self.total_ms / max(1, sum(self.counts.values())):.1f}"`,
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 41-1: replace every `print` in a project with `logger.info`, and separate info from warning and error.',
              'Exercise 41-2: add `%(process)d` and `%(threadName)s` to the format and watch what concurrency does to the output.',
              'Exercise 41-3: write `mask_email`, keeping the first letter before the @ and the domain.',
              'Exercise 41-4: explain why “logging the whole request body” is a risk in most businesses.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 41-4 reference',
            text: 'Request bodies routinely contain passwords, tokens and personal data; logs get copied, exported and kept for years, so the leak surface is far larger than the database. Record nothing by default, and then only fields on an allow-list.',
          },
        ],
        takeaways: [
          'Use the levels and handlers of logging; do not sprinkle `print` through the code.',
          'Give each log line context: request id, object, result.',
          'Sensitive fields stay out of logs by default; mask them first when you need them.',
        ],
      },
      {
        id: 'py-refactor',
        title: 'Reading Code and Refactoring',
        lead: 'Most of your time goes into reading old code, not writing new code. You can only change what you can read, and only structural change earns the name refactoring.',
        blocks: [
          {
            t: 'p',
            text: 'Refactoring means improving the internal structure without changing external behaviour. The operative words are “without changing behaviour” — so you need tests before you start, and proof afterwards that behaviour held.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Read unfamiliar code in three passes: entry point → data flow → boundaries;',
              'Recognise five common smells and the move that answers each;',
              'Refactor safely in small steps, with the tests running between them.',
            ],
          },
          { t: 'h', text: 'Three steps for reading code' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**Find the entry point**: `__main__`, `main()`, route registration, CLI subcommands — where execution starts;',
              '**Follow the data**: where an input comes from, which functions touch it, what shape it becomes, where it is finally written;',
              '**Find the boundaries**: what reads the outside world (files, network, clock, randomness) and what writes to it. Everything inside the boundary is testable, pure logic.',
            ],
          },
          {
            t: 'p',
            text: 'Do not start at the first file and read line by line. Draw those three lines first, then go back for detail; otherwise you sink an afternoon into a helper that has nothing to do with the main path.',
          },
          { t: 'h', text: 'Five smells' },
          {
            t: 'table',
            head: ['Smell', 'Symptom', 'Move'],
            rows: [
              [
                'Long function',
                'Does not fit on one screen; section comments',
                'Extract functions, one name per section',
              ],
              [
                'Duplicated code',
                'The same three lines, four times over',
                'Extract a function, or parameterise it',
              ],
              [
                'Long parameter list',
                'Six parameters or more',
                'Introduce a config object / dataclass',
              ],
              [
                'Mutable global state',
                'A module-level dict everyone writes to',
                'Put it in a class, pass it explicitly',
              ],
              [
                'Comments explaining code',
                '“the minus one is because…”',
                'Rename or extract until the code explains itself',
              ],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 42-1 One small refactor',
            code: `# Before: one function mixes reading, computing and writing
def run(path):
    lines = open(path).read().splitlines()
    total = 0
    for line in lines:
        if line and not line.startswith("#"):
            total += int(line.split(",")[1])
    print(total)


# After: three steps, each with a name, each testable on its own
def read_rows(path: str) -> list[tuple[str, int]]:
    with open(path, encoding="utf-8") as handle:
        return [
            (name, int(score))
            for name, score in (line.split(",") for line in map(str.strip, handle) if line and not line.startswith("#"))
        ]


def total_score(rows: list[tuple[str, int]]) -> int:
    return sum(score for _, score in rows)


def run(path: str) -> None:
    print(total_score(read_rows(path)))`,
          },
          {
            t: 'note',
            tone: 'key',
            title: 'The acceptance test for a refactor',
            text: 'Before and after, the same set of tests must be green; the visible interface, the output and the side effects must not change. Fail either condition and what you did was a rewrite.',
          },
          { t: 'h', text: 'Small steps' },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 42-2 Change one thing at a time',
            code: `1. Add tests covering current behaviour (even ugly ones)
2. Extract one function, run the tests
3. Rename, run the tests
4. Move the file, run the tests
5. Delete the old code, run the tests

# Every step can be reverted, so you never find out at step three that the whole plan was wrong`,
          },
          {
            t: 'p',
            text: 'What ruins a refactor is the “quick requirement change” along the way. The requirement invalidates the tests at the same moment, and afterwards you can’t tell whether a failure came from the restructuring or the new feature. Refactor, commit, and only then change behaviour.',
          },
          { t: 'h', text: 'The nerve to delete code' },
          {
            t: 'list',
            items: [
              'Delete functions nobody calls; version control will remember them;',
              'Delete commented-out blocks; do not keep them “just in case”;',
              'Turn “TODO: optimise later” into an issue instead of leaving it in the file.',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Commented-out code is a liability',
            text: 'Nothing tests it, nothing formats it, and in six months nobody dares delete it. If you need it again, pull it out of history; that costs almost nothing.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 42-1: take a function of your own that runs past fifty lines and split it into three the way Example 42-1 does.',
              'Exercise 42-2: write one test for each piece, proving the behaviour did not move.',
              'Exercise 42-3: find three duplicated blocks in a project and judge whether extracting them is worth it.',
              'Exercise 42-4: explain why “add the tests before refactoring” is more reliable than “add them afterwards”.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 42-4 reference',
            text: 'Tests written after the refactor can only prove what the refactored code does; they cannot prove it matches the old behaviour. The tests written before are the only baseline you have.',
          },
        ],
        takeaways: [
          'Read code by finding the entry point, following the data, then finding the boundaries; never from line one.',
          'Refactoring = same behaviour, better structure, and the tests are how you prove it.',
          'Commit in small steps, changing one thing at a time.',
        ],
      },
      {
        id: 'py-service',
        title: 'From Script to Service',
        lead: 'A script is over when it exits; a service has to stay alive — taking requests, shutting down gracefully, staying observable, rolling back when it breaks. This chapter draws that line.',
        blocks: [
          {
            t: 'p',
            text: 'Turning a script into a service means adding five things: a long-running process, health checks, configuration and logs, graceful shutdown, and a deploy you can roll back. Miss one and production will find it, at night, on a weekend.',
          },
          { t: 'h', text: 'Objectives' },
          {
            t: 'list',
            items: [
              'Stand up a minimal HTTP service with the standard library and understand the request/response model;',
              'Implement `/health` and `/ready` so something outside can judge the state of the service;',
              'Write shutdown logic that, on a termination signal, stops accepting new requests first and finishes the work in hand.',
            ],
          },
          { t: 'h', text: 'A minimal HTTP service' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 44-1 http.server, to show the mechanics',
            code: `from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/health":
            payload = {"ok": True}
            body = json.dumps(payload).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        self.send_response(404)
        self.end_headers()

    def log_message(self, fmt, *args):
        # the default writes straight to stderr; in production use logging
        return


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8000), Handler)
    server.serve_forever()`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'http.server is for demos only',
            text: 'No routing, no middleware, no request-body parsing, no timeout protection. Real services use FastAPI / Flask / Django — but getting one request through this first shows you what WSGI/ASGI is actually doing.',
          },
          { t: 'h', text: 'Two kinds of health check' },
          {
            t: 'table',
            head: ['Endpoint', 'What it answers', 'When it fails'],
            rows: [
              ['`/health` (liveness)', 'Is the process still alive', 'Restart the process'],
              [
                '`/ready` (readiness)',
                'Are the dependencies reachable — can it take traffic',
                'Pull it from the load balancer, do not restart',
              ],
            ],
          },
          {
            t: 'p',
            text: 'Collapsing the two into one endpoint is the classic mistake: when the database is briefly unreachable, the load balancer should route traffic elsewhere rather than kill and restart the process — a restart cannot fix a downstream outage, it only makes recovery slower.',
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 44-2 Readiness that probes its dependencies',
            code: `def readiness() -> tuple[bool, dict]:
    checks = {}
    ok = True
    try:
        rows = conn.execute("SELECT 1").fetchone()
        checks["db"] = "ok" if rows else "empty"
    except Exception as err:
        checks["db"] = f"fail: {err}"
        ok = False

    checks["disk_free_mb"] = free_mb()
    if checks["disk_free_mb"] < 100:
        ok = False
    return ok, checks`,
          },
          { t: 'h', text: 'Graceful shutdown' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 44-3 An orderly exit on a signal',
            code: `import signal
import threading
import time

stopping = threading.Event()


def handle_signal(signum, _frame):
    print("got signal", signum, "shutting down")
    stopping.set()


signal.signal(signal.SIGINT, handle_signal)
signal.signal(signal.SIGTERM, handle_signal)

# main loop: take on nothing new, finish what is in hand
while not stopping.is_set():
    time.sleep(0.1)

print("no longer accepting requests, waiting for in-flight work…")
# here you drain the thread pool / connection pool, then close the database
print("exited")`,
          },
          {
            t: 'p',
            text: 'The order fits in one sentence: **close the door, see the guests out, then turn off the lights**. The door is the listening port, the guests are the requests being served, the lights are the database connections and the log pipeline. Get it wrong and new guests pour in while you are seeing the old ones out; turn the lights off too early and the guests walk out in the dark, trailing exceptions that should never have happened.',
          },

          {
            t: 'note',
            tone: 'key',
            title: 'Shutdown order matters',
            text: 'Stop accepting new requests → let in-flight work finish (with a cap) → close the connection pool → flush the logs. Reverse it and in-flight requests are handed connections that are already closed, then raise a pile of unrelated errors.',
          },
          { t: 'h', text: 'Deployment: nothing is live until you can roll it back' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**Versioned artefacts**: build a numbered package/image; never edit code on the server;',
              '**Pre-flight checks on startup**: config, migrations, port already in use — any failure exits;',
              '**Canary or in batches**: one machine first, watch the error rate and latency, then the rest;',
              '**Rollback drill**: before deploying, confirm that “go back to the previous version” is one command, not an incident.',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 44-4 A minimal start script',
            code: `#!/usr/bin/env bash
set -euo pipefail

APP_DIR=/opt/wordbook
VERSION=$(cat "$APP_DIR/CURRENT")

cd "$APP_DIR/releases/$VERSION"
python -m venv .venv
.venv/bin/pip install --no-cache-dir -r requirements.txt

.venv/bin/python -m wordbook.server --check   # config and migration pre-flight; exits on failure
exec .venv/bin/python -m wordbook.server`,
          },
          {
            t: 'p',
            text: '`--check` is a cheap switch with an outsized effect: connect to the database once, run the migrations once, validate the configuration, and exit non-zero on any failure. It moves “explodes halfway through startup” to the instant of startup.',
          },
          { t: 'h', text: 'Log rotation and disk' },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 44-5 Do not let logs fill the disk',
            code: `import logging
from logging.handlers import RotatingFileHandler

handler = RotatingFileHandler(
    "logs/app.log",
    maxBytes=10 * 1024 * 1024,     # 10 MB per file
    backupCount=5,                 # keep at most 5 files
    encoding="utf-8",
)
handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))

logger = logging.getLogger("app")
logger.addHandler(handler)
logger.setLevel(logging.INFO)`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'A full disk is the most common production outage',
            text: 'Logs that never rotate, temp files that never get cleaned, backups that grow without bound — they all end with a full disk. Watching disk headroom finds trouble earlier than watching CPU.',
          },
          { t: 'h', text: 'Backup and restore' },
          {
            t: 'list',
            items: [
              'A full database dump daily plus incremental dumps hourly; keep one copy of the backup files off-site;',
              'A backup must restore: rehearse it in an empty environment on a schedule, or you do not have a backup;',
              'Keep three generations, so that “the newest backup is broken too” cannot finish you.',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Example 44-6 Checksum alongside the backup',
            code: `import hashlib
import shutil
from pathlib import Path


def backup(src: Path, dest_dir: Path) -> Path:
    dest = dest_dir / (src.name + ".bak")
    shutil.copy2(src, dest)

    digest = hashlib.sha256(dest.read_bytes()).hexdigest()
    (dest_dir / (dest.name + ".sha256")).write_text(digest, encoding="utf-8")
    return dest`,
          },
          {
            t: 'p',
            text: 'Write a digest next to every backup and compare it before restoring. It looks like ceremony, until one disk failure later you find the backup file is half-written — and the digest is the only evidence that can save you.',
          },
          {
            t: 'p',
            text: 'There is also an earlier judgement to make: whether this should be a service at all. If it is a batch job that runs once a day, a scheduler (cron / Task Scheduler) is far simpler than a resident service — no port, no concurrency, no health checks; when it fails you read the log and run it again. A service is the price you pay for continuously accepting requests. Do not pay it just to look official.',
          },
          { t: 'h', text: 'Three lines of monitoring' },
          {
            t: 'table',
            head: ['Signal', 'Example threshold', 'Why'],
            rows: [
              [
                'Error rate',
                '5xx share > 1% over 5 minutes',
                'Finds the outage before users complain',
              ],
              ['Latency', 'p95 > 800ms', 'Averages hide the long tail'],
              ['Saturation', 'CPU > 80% or disk > 85%', 'Leaves a window before resources run out'],
              [
                'Backlog',
                'Queue length keeps growing',
                'Consumers too weak, or downstream slowed down',
              ],
              [
                'Liveness',
                '`/health` fails 3 times in a row',
                'Process wedged; a restart fixes it',
              ],
            ],
          },
          {
            t: 'p',
            text: 'Fewer alerts, not more: each one has to map to “what do I do when this fires”. An alert with no action numbs people, until even a real outage goes unread.',
          },
          { t: 'h', text: 'Reverse proxy and HTTPS' },
          {
            t: 'p',
            text: 'A Python service is almost never exposed to the public internet directly: put Nginx or Caddy in front for TLS, static files, rate limiting and request-size limits, and let the app listen on `127.0.0.1` only. Certificate rotation, gzip and slow-connection protection then never enter your business code.',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'Example 44-7 The smallest useful Nginx config',
            code: `server {
    listen 443 ssl http2;
    server_name wordbook.example.com;

    ssl_certificate     /etc/letsencrypt/live/wordbook/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/wordbook/privkey.pem;

    client_max_body_size 2m;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 30s;
    }
}`,
          },
          {
            t: 'p',
            text: 'All three `X-Forwarded-*` headers must be passed: the app needs them to recover the real client IP and scheme, otherwise every log line says 127.0.0.1 and generated redirect links fall back to http. Conversely, the app must not trust those headers unconditionally — only requests that arrive from the proxy are believable.',
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'Listen on the loopback address only',
            text: 'An app bound to `0.0.0.0` with the port open in the firewall is plain-text HTTP exposed around the proxy. Bind `127.0.0.1` and make the proxy the only way in.',
          },
          { t: 'h', text: 'End-of-chapter exercises' },
          {
            t: 'list',
            ordered: true,
            items: [
              'Exercise 44-1: implement `/health` and `/ready` with `http.server`, and make `/ready` return 503 when a file it checks does not exist.',
              'Exercise 44-2: add “wait at most 10 seconds, then force exit” to Example 44-3.',
              'Exercise 44-3: write a `--check` subcommand that validates configuration and the database connection.',
              'Exercise 44-4: design a go-live checklist for your project, at least 8 items.',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'Exercise 44-4 reference',
            text: 'Configuration complete, migrations applied, disk headroom, logs writable, health checks passing, rollback command rehearsed, monitoring and alerting wired in, and the person on call knows about this deploy.',
          },
        ],
        takeaways: [
          'Keep liveness and readiness apart: one decides a restart, the other decides pulling traffic.',
          'Shutdown order: stop accepting → drain in-flight work → close connections → flush logs.',
          'Rollbackable, pre-checkable, observable — only then is it actually live.',
        ],
      },
      {
        id: 'py-appendix',
        title: 'Appendix: Glossary and Error Lookup',
        lead: 'When you are stuck, search by symptom. This chapter ignores the order of topics and follows the order of “what you are looking at”.',
        blocks: [
          { t: 'h', text: 'Error lookup' },
          {
            t: 'table',
            head: ['Symptom', 'Most likely', 'Do this first'],
            rows: [
              [
                '`NameError`',
                'A misspelled name, or one used before assignment',
                'Check spelling and scope; `print(dir())`',
              ],
              [
                '`TypeError: can only concatenate str`',
                'Adding a string to a number',
                '`print(type(x))`, then `str()` explicitly',
              ],
              [
                '`ValueError: invalid literal for int()`',
                '`int("abc")`',
                'Check the input; catch it with `try/except`',
              ],
              [
                '`IndexError`',
                'Index past the end',
                '`len()` and the boundary; slicing does not raise, indexing does',
              ],
              ['`KeyError`', 'The dict has no such key', '`get`, or an `in` test'],
              [
                '`AttributeError`',
                'The object has no such method',
                'You may be holding `None`; print the type first',
              ],
              [
                '`UnboundLocalError`',
                'An assignment inside the function made the name local',
                'Look for a missing `global`/`nonlocal`',
              ],
              [
                '`ModuleNotFoundError`',
                'Package not installed, or the wrong virtual environment',
                '`pip show <package>`, confirm the interpreter path',
              ],
              ['`RecursionError`', 'Recursion with no way out', 'Check the base case'],
              [
                '`StopIteration` escaping',
                'A bare `next()` with no exception guard',
                'Use `next(it, default)`',
              ],
            ],
          },
          { t: 'h', text: 'Behaviour lookup' },
          {
            t: 'table',
            head: ['Expression', 'Result', 'Remember'],
            rows: [
              ['`a = b` (lists)', 'Two names, one object', 'For a copy, `b.copy()`'],
              ['`def f(x, box=[])`', 'The default is built once', 'Use `None` instead'],
              ['`x = lst.sort()`', '`x` is `None`', 'Use `sorted`'],
              ['`0.1 + 0.2 == 0.3`', '`False`', 'Use `math.isclose`'],
              ['`"a" * 3`', '`"aaa"`', 'Lists work the same, but beware shared references'],
              ['`dict.fromkeys(words)`', 'Deduplicated, order kept', 'Every value is `None`'],
              ['`list(range(3))`', '`[0, 1, 2]`', 'Right endpoint excluded'],
              ['`it = iter(xs)`', 'Can be traversed once', 'Rebuild it if you need it again'],
            ],
          },
          { t: 'h', text: 'Glossary' },
          {
            t: 'table',
            head: ['Term', 'Meaning', 'Ch.'],
            rows: [
              ['Object / name', 'The value in memory / the label pointing at it', '3'],
              ['Mutability', 'Whether state can change in place', '3'],
              ['Iteration protocol', '`__iter__` + `__next__`', '10'],
              ['Generator', 'A function that pauses at `yield`', '10'],
              ['Context manager', 'The object behind `with`, entered and exited as a pair', '12'],
              ['Decorator', 'A higher-order function that takes a function and returns one', '23'],
              ['Closure', 'A function plus the environment it captured', '9'],
              ['Duck typing', 'Judge by behaviour, not by type', '14'],
              ['MRO', 'Method lookup order under multiple inheritance', '15'],
              ['GIL', 'CPython’s global interpreter lock', '20'],
              ['Atomic write', 'Temp file plus rename, so no half-written data', '18'],
              ['Idempotent', 'Repeating it gives the same result', '21'],
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'When you are genuinely stuck',
            text: 'Shrink the problem to three lines: the smallest input that reproduces it, the smallest code, expected versus actual. Once it fits in three lines, the answer usually walks out on its own.',
          },
        ],
        takeaways: [
          'The exception type sets the direction of the hunt; identify the type before reading the stack.',
          '“Looks right, computes wrong” is usually a shared mutable object or integer division.',
          'Shrinking the problem to three lines is the most effective debugging method there is.',
        ],
      },
      {
        id: 'py-reference',
        title: 'Appendix B: Standard Library Quick Reference and a Learning Path',
        lead: 'This chapter is a reference book: look things up while you write, do not memorise it.',
        blocks: [
          { t: 'h', text: 'Standard library quick reference' },
          {
            t: 'table',
            head: ['Module', 'Common interfaces', 'Typical use'],
            rows: [
              ['`pathlib`', '`Path`, `glob`, `read_text`', 'Paths and file operations'],
              ['`os`', '`environ`, `replace`, `makedirs`', 'Environment variables, atomic replace'],
              ['`sys`', '`argv`, `path`, `exit`, `stdout`', 'Interpreter and process'],
              ['`json`', '`dumps`, `loads`', 'Structured text'],
              ['`csv`', '`DictReader`, `DictWriter`', 'Reading and writing tables'],
              ['`datetime`', '`datetime`, `timedelta`, `timezone`', 'Dates and times'],
              ['`zoneinfo`', '`ZoneInfo`', 'Time zones'],
              ['`re`', '`compile`, `search`, `sub`', 'Text matching'],
              ['`collections`', '`Counter`, `defaultdict`, `deque`', 'Counting, grouping, queues'],
              ['`itertools`', '`islice`, `chain`, `groupby`', 'Composing iterators'],
              ['`functools`', '`wraps`, `lru_cache`, `partial`', 'Higher-order function tools'],
              ['`dataclasses`', '`dataclass`, `field`', 'Data classes'],
              ['`typing`', '`Optional`, `Protocol`, `TypedDict`', 'Type annotations'],
              ['`sqlite3`', '`connect`, `Row`', 'A local database'],
              ['`argparse`', '`ArgumentParser`, `add_subparsers`', 'Command line'],
              ['`logging`', '`getLogger`, `Handler`, `Formatter`', 'Logging'],
              ['`unittest` / `pytest`', '`TestCase` / `assert`, `raises`', 'Testing'],
              ['`unittest.mock`', '`patch`, `MagicMock`', 'Test doubles'],
              ['`threading`', '`Thread`, `Lock`, `Event`', 'Threads'],
              ['`multiprocessing`', '`Pool`, `Process`', 'Processes'],
              ['`asyncio`', '`run`, `gather`, `Semaphore`', 'Async IO'],
              [
                '`concurrent.futures`',
                '`ThreadPoolExecutor`, `ProcessPoolExecutor`',
                'Thread and process pools',
              ],
              ['`queue`', '`Queue`, `PriorityQueue`', 'Producer and consumer'],
              ['`tempfile`', '`mkstemp`, `TemporaryDirectory`', 'Temporary files'],
              ['`shutil`', '`copy`, `move`, `rmtree`', 'File operations'],
              ['`hashlib`', '`sha256`, `md5`', 'Digests'],
              ['`secrets`', '`token_urlsafe`, `choice`', 'Secure randomness'],
              ['`statistics`', '`mean`, `median`, `stdev`', 'Summary statistics'],
              ['`decimal`', '`Decimal`, `getcontext`', 'Exact decimal arithmetic'],
              ['`fractions`', '`Fraction`', 'Rational numbers'],
              ['`unicodedata`', '`normalize`, `east_asian_width`', 'Text normalisation'],
              ['`textwrap`', '`fill`, `shorten`', 'Text layout'],
              ['`time`', '`perf_counter`, `sleep`', 'Timing and waiting'],
              ['`random`', '`Random`, `choices`, `seed`', 'Randomness'],
              ['`enum`', '`Enum`, `auto`', 'Enumerations'],
              ['`abc`', '`ABC`, `abstractmethod`', 'Abstract base classes'],
              ['`contextlib`', '`contextmanager`, `suppress`', 'Context helpers'],
              ['`io`', '`StringIO`, `BytesIO`', 'In-memory streams'],
              ['`subprocess`', '`run`, `Popen`', 'Calling external commands'],
              ['`platform`', '`system`, `python_version`', 'Platform information'],
            ],
          },
          { t: 'h', text: 'Built-in functions' },
          {
            t: 'table',
            head: ['Function', 'Does', 'Common misuse'],
            rows: [
              ['`enumerate`', 'Iterate with an index', 'Forgetting `start=1`'],
              ['`zip`', 'Iterate side by side', 'Silently truncates on unequal lengths'],
              ['`sorted`', 'Returns a new list', 'Mistaken for an in-place sort'],
              ['`reversed`', 'A reverse iterator', 'Useless on an iterator that is already spent'],
              ['`any/all`', 'Short-circuit test', 'A generator passed in cannot be reused'],
              ['`map/filter`', 'Lazy transformation', 'Returns an iterator in Python 3'],
              ['`sum`', 'Adds things up', 'Adding strings raises'],
              ['`min/max`', 'Extremes', 'Empty sequences need `default=`'],
              ['`isinstance`', 'Type test', 'Mixed up with `type()==`'],
              ['`getattr`', 'Fetch an attribute dynamically', 'A misspelled name fails silently'],
              ['`vars`', 'Fetch `__dict__`', 'Does nothing on `__slots__` classes'],
              ['`callable`', 'Is it callable', 'Classes are callable too'],
            ],
          },
          { t: 'h', text: 'Third-party libraries worth installing' },
          {
            t: 'table',
            head: ['Package', 'What it solves', 'When it earns its place'],
            rows: [
              [
                '`requests` / `httpx`',
                'HTTP client',
                'When the standard library is too verbose or you need connection pooling',
              ],
              [
                '`pydantic`',
                'Validation and serialisation',
                'When the API boundary needs strict checks',
              ],
              ['`fastapi` / `flask`', 'Web services', 'When you genuinely have to serve an API'],
              [
                '`sqlalchemy`',
                'ORM and connection pool',
                'Many tables, complex queries, or a possible change of database',
              ],
              [
                '`pandas`',
                'Table computation',
                'Beyond a few hundred thousand rows, or when you need group-by',
              ],
              ['`pytest`', 'Testing', 'Any project over 200 lines'],
              ['`ruff`', 'Formatting plus static checks', 'Your first project should have it'],
              [
                '`mypy` / `pyright`',
                'Type checking',
                'Before more than one person touches the code',
              ],
              ['`rich`', 'Terminal output and tables', 'When a human reads the CLI output'],
              ['`tenacity`', 'Retry policies', 'When hand-written backoff appears a third time'],
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'Write it first, then decide what to install',
            text: 'Do not pick a framework on day one. Get the core logic working with the standard library and you will know which layer of abstraction you need — and be a much better judge of whether a library is worth pulling in.',
          },
          { t: 'h', text: 'Learning path' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**Week 1**: set up the environment, run the examples, write 20 small scripts (rename files, batch statistics, format conversion);',
              '**Weeks 2–3**: split the scripts into modules, learn to write tests, give every script an `if __name__`;',
              '**Weeks 4–6**: pick one direction and go deep — data processing, web backends, automation, scraping;',
              '**Weeks 7–8**: read the source of a real open-source project, following the three steps from Chapter 42;',
              '**Long term**: every new feature ships with a test; every bug fix adds a regression test.',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'How to practise so it sticks',
            text: 'Do not copy tutorials. Pick a small tool you actually need (an expense log, a word list, log analysis), build it from an empty directory to something installable, and look things up when you hit a wall. Where you get stuck is where the learning happens.',
          },
          {
            t: 'p',
            text: 'The order for looking things up: first `help(object)` in the REPL for the signature and docstring, then the tutorial chapter of the official docs, and blogs last. A blog may date from the Python 2 era with signatures that changed long ago; `help()` reflects the interpreter on your machine, so it is always current.',
          },
          { t: 'h', text: 'Common misconceptions' },
          {
            t: 'table',
            head: ['Misconception', 'Reality'],
            rows: [
              [
                '“Learn all the syntax, then start a project”',
                'The syntax never runs out; a project forces you to learn the part that matters',
              ],
              [
                '“With a framework you do not need the language”',
                'When the framework throws, you are back to objects and scope',
              ],
              [
                '“Performance is guesswork”',
                'Measure first; nine times out of ten the bottleneck is not where you guessed',
              ],
              ['“Tests are extra work”', 'Tests are the precondition for daring to change code'],
              [
                '“Shorter is better”',
                'Readability beats line count; one line nested three deep loses to three plain lines',
              ],
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: 'One last thing',
            text: 'Python’s syntax takes two weeks; engineering takes years. The difference is not how many libraries you know but whether you can turn an idea into a tool other people can rely on. Every chapter of this course is one step in that direction.',
          },
        ],
        takeaways: [
          'The standard library covers eight of ten everyday needs — look before you install.',
          'Learning path: small scripts → modules and tests → one direction in depth → reading source.',
          'The dividing line is “can ship”, not “has heard of”.',
        ],
      },
      {
        id: 'py-traps',
        title: 'Appendix C: Fifty Common Traps and How to Fix Them',
        lead: 'Arranged as symptom → cause → fix, usable as a lookup table. Every entry comes from a real codebase.',
        blocks: [
          {
            t: 'p',
            text: 'The fifty below are not ordered by difficulty but by where you are most likely to trip: data, control flow, functions, objects, files, concurrency, engineering. When a symptom looks familiar, jump straight to that entry.',
          },
          { t: 'h', text: 'Data and types' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                '`0.1 + 0.2 != 0.3`',
                'Binary floating point cannot represent decimal fractions exactly',
                'Store money as `Decimal` or integer cents; compare with `isclose`',
              ],
              [
                '`-7 // 2` gives -4',
                '`//` floors, it does not truncate towards zero',
                'For truncation use `int(-7 / 2)`',
              ],
              [
                '`int("1.5")` raises',
                '`int` accepts only an integer literal',
                '`float` first then `int`, or `Decimal`',
              ],
              [
                '`True + True` gives 2',
                '`bool` is a subclass of `int`',
                'Do not do arithmetic on booleans',
              ],
              [
                '`round(2.5)` gives 2',
                'Banker’s rounding (round half to even)',
                'For half-up use `Decimal(...).quantize()`',
              ],
              [
                'Big-integer arithmetic slows down',
                'Past the machine word it becomes multi-word arithmetic',
                'In extreme cases use `numpy`, or change the algorithm',
              ],
              [
                '`"1" + 1` raises',
                'Type mismatch',
                'Say it explicitly with `str()` or `int()`; nothing converts for you',
              ],
            ],
          },
          { t: 'h', text: 'Containers and mutability' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                'Editing b also changed a',
                '`b = a` is only an alias',
                '`a.copy()` / `list(a)` / `deepcopy`',
              ],
              [
                'Editing one cell of a 2-D list changes every row',
                'In `[[0]*3]*3` the three rows are the same list',
                'Use a comprehension: `[[0]*3 for _ in range(3)]`',
              ],
              [
                'The default `[]` keeps growing',
                'Defaults are evaluated once, at definition',
                '`None` plus initialisation inside the body',
              ],
              [
                'The variable is `None` after `sort()`',
                'In-place sort returns `None`',
                'Use `sorted()` for a new list',
              ],
              ['`in` is slow', 'O(n) on a list', 'Switch to a `set` / `dict`'],
              [
                'Mutating a dict while looping raises',
                'The iterator is invalidated',
                'Loop over `list(d)`, or build a new dict',
              ],
              [
                'Set order differs on every run',
                'Sets do not preserve order',
                'When order matters use `dict.fromkeys`',
              ],
              [
                '`[[1,2]] * 2` — edit one and both change',
                'A shallow copy shares the inner list',
                '`copy.deepcopy`, or build each item separately',
              ],
            ],
          },
          { t: 'h', text: 'Control flow' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                '`for ... else` does not do what you expect',
                '`else` runs only when there was no `break`',
                'Check whether the loop contains a `break` or `return`',
              ],
              [
                'Deleting inside a loop skips half the items',
                'After a delete the indices shift',
                'Iterate in reverse, or build a new list',
              ],
              [
                '`while` never exits',
                'The condition variable is never updated',
                'Update it inside the body, or add an iteration cap',
              ],
              [
                '`range(1, 10)` is missing 10',
                'Right endpoint excluded',
                'Use `range(1, 11)` to include it',
              ],
              ['`match` matches nothing and says nothing', 'No `case _`', 'Add a catch-all branch'],
              [
                '`if x:` treats 0 as false',
                'Truthiness rules',
                'Test explicitly when 0 must differ from None',
              ],
              [
                '`and` does not return a boolean',
                'It returns an operand',
                'Wrap in `bool(...)` when you need a boolean',
              ],
            ],
          },
          { t: 'h', text: 'Functions and scope' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                '`UnboundLocalError`',
                'An assignment inside the function made the name local',
                'Use `global`/`nonlocal`, or pass it in as a parameter',
              ],
              [
                'Every closure sees the final value',
                'The variable is captured, not the value at the time',
                'Pin it with a default: `lambda i=i: i`',
              ],
              [
                'The function name becomes `wrapper` after decorating',
                '`functools.wraps` was not applied',
                'Add `@wraps(func)`',
              ],
              [
                'Reassigning inside the function does not reach the caller',
                'The function rebinds instead of mutating',
                'Mutate the object, or return the new value',
              ],
              ['Passing a list to `*args` nests it', 'Forgot to unpack', 'Call with `f(*items)`'],
              [
                'Recursion raises `RecursionError`',
                'No base case, or too deep',
                'Add the base case; turn deep recursion into iteration',
              ],
            ],
          },
          { t: 'h', text: 'Objects and classes' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                'A class attribute is shared by every instance',
                'A mutable class attribute exists once',
                'Create it in `__init__` as an instance attribute',
              ],
              [
                '`==` is True yet the set holds two',
                '`__eq__` defined without `__hash__`',
                'Implement both, or use a `frozen dataclass`',
              ],
              [
                '`self` was forgotten',
                'The method is one parameter short',
                'Add `self`, or make it a static method',
              ],
              [
                '`super()` raises after inheriting',
                'The parent constructor takes different arguments',
                'Unify the constructor signature, or pass arguments explicitly',
              ],
              [
                '`isinstance` is False for a protocol object',
                '`isinstance` looks at inheritance, not behaviour',
                'Use `Protocol` with structural checks',
              ],
              [
                'Assigning to an attribute skips validation',
                'The field is exposed directly',
                '`@property` plus a setter',
              ],
            ],
          },
          { t: 'h', text: 'Files and IO' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                'Garbled non-ASCII text',
                'Encoding mismatch',
                'Write `encoding="utf-8"` on both read and write',
              ],
              ['CSV gains blank lines', 'Windows newline translation', '`newline=""`'],
              [
                'An invisible character at the start of the first line',
                'UTF-8 BOM',
                'Read with `utf-8-sig`',
              ],
              [
                'The process died mid-write and the file is half there',
                'Non-atomic write',
                'Temp file plus `os.replace`',
              ],
              [
                'Memory explodes on a large file',
                'A single `read()`',
                'Go line by line, or use a generator',
              ],
              ['Path joining goes wrong', 'Hand-written separators', 'Use `/` on `pathlib` paths'],
              [
                'A file is locked when you delete it',
                'The handle was never closed',
                '`with open`, or close it explicitly',
              ],
            ],
          },
          { t: 'h', text: 'Concurrency' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                'A threaded counter comes out low',
                '`+=` is not atomic',
                'Add a lock, or use a queue',
              ],
              [
                'Threads are no faster',
                'The GIL throttles CPU-bound work',
                'Switch to a process pool',
              ],
              [
                '`time.sleep` in asyncio blocks everything',
                'A blocking call never yields control',
                'Use `await asyncio.sleep`',
              ],
              [
                'One `gather` failure loses all the results',
                'Exceptions propagate by default',
                '`return_exceptions=True`',
              ],
              [
                'The program will not shut down',
                'A coroutine swallowed `CancelledError`',
                'Re-raise after catching it',
              ],
              [
                'Queue memory keeps climbing',
                'Unbounded queue with a slow consumer',
                '`maxsize` plus backpressure',
              ],
              ['A pool task never finishes', 'No timeout', '`future.result(timeout=...)`'],
            ],
          },
          { t: 'h', text: 'Engineering and dependencies' },
          {
            t: 'table',
            head: ['Symptom', 'Cause', 'Fix'],
            rows: [
              [
                '`ModuleNotFoundError` although it is installed',
                'Wrong interpreter or virtual environment',
                'Compare `sys.executable` with `pip -V`',
              ],
              [
                'Runs locally, module missing in production',
                'The package was left out, or dependencies were not installed',
                '`src` layout plus an install test in a clean environment',
              ],
              [
                'Code changes have no effect',
                'Stale bytecode or an old process',
                'Delete `__pycache__`, restart the process',
              ],
              [
                'Tests contaminate each other',
                'Shared global state or database',
                'An independent fixture per test',
              ],
              [
                'CI passes, local fails',
                'Environment differences (version, timezone, newlines)',
                'Pin the versions, fix the timezone',
              ],
              ['Logs fill the disk', 'No rotation', '`RotatingFileHandler`'],
            ],
          },
          {
            t: 'p',
            text: 'This table is not for memorising, and it is not meant to be read front to back. The right way to use it: when something breaks, scan the Symptom column, find the closest row, then verify with the Fix. Once it works, copy that row into your own notes — next time you will not need to look it up, and the notes will fit the code you actually write.',
          },
          {
            t: 'note',
            tone: 'key',
            title: 'When the problem is not in the table',
            text: 'Ask four questions in this order: what is the input, what did you expect, what actually happened, what is the smallest reproduction. Answer all four and eight of ten problems are already located; the other two show up after one added log line. Skip no step, and debugging turns from guesswork into a procedure.',
          },
        ],
        takeaways: [
          'Most “haunted” bugs come from shared mutable objects, integer division and encoding.',
          'The symptom table saves half your searching; the root cause always needs the smallest reproduction.',
          'Add every trap you hit to this table and it becomes your own experience base.',
        ],
      },
      {
        id: 'py-review',
        title: 'Appendix D: A One-Hour Review Card',
        lead: 'Before an interview, before taking over a new project, or simply because you have not written Python in three months and want the feel back — one pass in order is enough.',
        blocks: [
          {
            t: 'p',
            text: 'Give each section five minutes: read the key points, then close the screen and write a minimal example from memory, then compare with the sample and fix what you got wrong. Reading without writing is not review.',
          },
          { t: 'h', text: '1. Objects and names' },
          {
            t: 'list',
            items: [
              'Assignment only changes which object a name points at; it does not copy;',
              'Shared mutable objects affect each other; copy explicitly when you want a copy;',
              '`is` compares identity, `==` compares value; compare with `None` using `is`.',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: 'Five-minute recall',
            code: `a = [1, 2]
b = a
b.append(3)
print(a)          # [1, 2, 3]

c = a.copy()
c.append(4)
print(a, c)       # [1, 2, 3] [1, 2, 3, 4]
print(a is b, a == c)`,
          },
          { t: 'h', text: '2. Strings and formatting' },
          {
            t: 'code',
            lang: 'python',
            title: 'You should be able to write these without thinking',
            code: `name, score = "Ada", 0.873
print(f"{name:<6}|{score:>6.1%}|{1234567:,}")
print("a,b,c".split(","), "-".join(["x", "y"]))
print(" hello ".strip(), "AbC".casefold())`,
          },
          { t: 'h', text: '3. The four containers' },
          {
            t: 'table',
            head: ['Container', 'When to use it', 'One operation to memorise'],
            rows: [
              [
                '`list`',
                'Ordered, repeatable, heavy use of the tail',
                '`sort(key=...)` in place, stable',
              ],
              ['`tuple`', 'A fixed record, hashable', 'Unpacking `a, *rest = xs`'],
              ['`dict`', 'Lookup by key, counting, grouping', '`d.get(k, 0)`, `items()`'],
              ['`set`', 'Deduplication, membership tests', '`a & b`, `a - b`'],
            ],
          },
          { t: 'h', text: '4. Three things about functions' },
          {
            t: 'list',
            items: [
              'Parameters: positional / keyword / `*args` / `**kwargs`; never use a mutable default;',
              'Scope: LEGB; an assignment inside the function makes the name local;',
              'Return values: return data, do not just `print` inside the function and leave.',
            ],
          },
          { t: 'h', text: '5. Iteration and comprehensions' },
          {
            t: 'code',
            lang: 'python',
            title: 'Three patterns you will write constantly',
            code: `rows = [{"name": "Ada", "score": 92}, {"name": "Bob", "score": 78}]

names = [row["name"] for row in rows if row["score"] >= 80]
by_score = sorted(rows, key=lambda r: -r["score"])
total = sum(row["score"] for row in rows)
print(names, [r["name"] for r in by_score], total)`,
          },
          { t: 'h', text: '6. Exceptions and resources' },
          {
            t: 'code',
            lang: 'python',
            title: 'The standard skeleton',
            code: `try:
    value = int(text)
except ValueError as err:
    raise ValueError(f"not an integer: {text!r}") from err
else:
    print("parsed", value)
finally:
    print("runs either way")

with open("a.txt", encoding="utf-8") as handle:
    print(handle.read())`,
          },
          { t: 'h', text: '7. The minimal shape of a class' },
          {
            t: 'code',
            lang: 'python',
            title: 'If you can recite these four lines, you are fine',
            code: `class Account:
    def __init__(self, owner: str, balance: int = 0):
        self.owner = owner
        self.balance = balance

    def __repr__(self) -> str:
        return f"Account({self.owner!r}, {self.balance})"`,
          },
          { t: 'h', text: '8. Files and JSON' },
          {
            t: 'code',
            lang: 'python',
            title: 'The three lines you write most often',
            code: `import json
from pathlib import Path

data = json.loads(Path("config.json").read_text(encoding="utf-8"))
Path("out.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")`,
          },
          { t: 'h', text: '9. Testing' },
          {
            t: 'code',
            lang: 'python',
            title: 'The smallest test',
            code: `import pytest


def test_split():
    assert split(10, 2) == [5, 5]


def test_invalid():
    with pytest.raises(ValueError):
        split(10, 0)`,
          },
          { t: 'h', text: '10. Engineering checklist' },
          {
            t: 'table',
            head: ['Your project must have', 'Why'],
            rows: [
              ['A virtual environment with pinned dependencies', 'It runs on another machine'],
              ['`pyproject.toml`', 'Installable, buildable'],
              ['Tests plus CI', 'Changes have a floor'],
              ['Configuration through environment variables', 'One codebase, many environments'],
              ['Logs with context', 'You can investigate when it breaks'],
              ['Backup and rollback', 'You can retreat when it goes bad'],
            ],
          },
          {
            t: 'p',
            text: 'The whole book in three sentences: **names are only labels, objects are the data**; **an error should be caught at the layer that can handle it**; **runnable, testable, rollbackable — that is what done means**. Every other detail is those three sentences unfolded in some particular setting. Forgetting a method name is fine; forget these three and your code will trip over the same class of bug again and again.',
          },
          { t: 'h', text: 'Review rhythm' },
          {
            t: 'p',
            text: 'Memory decays, so space the reviews out: same day, next day, day four, day seven, day fifteen. Each round, do only two things — write the minimal example from memory, and add one comment to the mistake you made last time. After five rounds these idioms become muscle memory, and the first question you ask of a problem is “which structure”, not “what is the syntax”.',
          },
          {
            t: 'p',
            text: 'With only ten minutes, review sections 1, 6 and 9: objects and names (easiest to get wrong), exceptions and resources (easiest to leave out), testing (easiest to skip). Get those three solid and the floor of your code rises.',
          },
          {
            t: 'p',
            text: 'Finally, leave yourself a cheat sheet: one line for each of the last three bugs you hit, stuck in the project README. Someone else’s list may be more complete, but nothing sticks like the mistakes you made yourself.',
          },
          {
            t: 'note',
            tone: 'key',
            title: 'How to know the review worked',
            text: 'Close this book and, from an empty file, write a small tool that reads a CSV, computes statistics, writes JSON and comes with two tests. If you can get it running in 40 minutes, the course is genuinely learned.',
          },
        ],
        takeaways: [
          'Review with your hands: writing from memory with the screen shut beats reading it ten times.',
          'Objects and names, mutability, exception boundaries — the most examined and the most used.',
          'The engineering checklist separates “can write” from “can ship” better than syntax does.',
        ],
      },
      // __CHAPTERS__
    ],
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
