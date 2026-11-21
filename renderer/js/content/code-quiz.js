'use strict';

/**
 * content/code-quiz.js — the question bank behind One Line Apart.
 *
 * One missing line per question, taken from real, runnable snippets. A stage is
 * a short queue of questions, not a single one: three for a normal stage, five
 * for the boss at the end of each island. That is what makes the boss feel
 * harder — more rounds, and the last two are a step beyond the stage's topic
 * rather than a recolour of the same question.
 *
 * `expect` is the exact stdout the snippet prints once the answer is filled in.
 * `tools/check-quiz.js` executes every runnable Python question and compares —
 * teaching wrong code is worse than having fewer questions, so this is checked
 * rather than trusted. `runnable: false` marks the ones that need pytest, a
 * database, or a JDK.
 *
 * Shape: { id, world, stage, lang, title, brief, code, answer: [...], accept?,
 *          hint, explain, expect?, runnable? }
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CodeQuiz = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const QUESTIONS = [
    /* ══ World 1 · Novice Meadow — values, lists, decisions ═══════════════ */

    {
      id: 'w1-1-1',
      world: 1,
      stage: 1,
      lang: 'python',
      title: 'Say it back',
      brief: '补全函数体，让 add 返回两个参数的和。',
      code: `def add(a, b):
    ___

print(add(2, 3))`,
      answer: ['return a + b'],
      accept: ['return b + a'],
      expect: '5',
      hint: '函数要“返回”一个值，而不是打印它。',
      explain: 'print 只是显示，return 才把值交回调用方；add(2, 3) 能被打印，靠的是 return。',
    },
    {
      id: 'w1-1-2',
      world: 1,
      stage: 1,
      lang: 'python',
      title: 'Greet by name',
      brief: '用 f-string 把变量 name 插进字符串。',
      code: `name = "Ada"

print(f"Hello, ___!")`,
      answer: ['{name}'],
      accept: ['{ name }'],
      expect: 'Hello, Ada!',
      hint: 'f-string 里的变量要包在花括号里。',
      explain: 'f"..." 会在运行时替换 {name}；花括号内允许空格，所以 { name } 也行。',
    },
    {
      id: 'w1-1-3',
      world: 1,
      stage: 1,
      lang: 'python',
      title: 'Text to number',
      brief: '把字符串 "42" 转成整数，再和 8 相加。',
      code: `raw = "42"
n = ___(raw)

print(n + 8)`,
      answer: ['int'],
      expect: '50',
      hint: '字符串和数字不能直接相加，先换类型。',
      explain: '"42" + 8 会抛 TypeError；int("42") 才是数字 42。反过来 str(42) 把数字变回文本。',
    },
    {
      id: 'w1-2-1',
      world: 1,
      stage: 2,
      lang: 'python',
      title: 'One more item',
      brief: '把 3 追加到列表尾部。',
      code: `nums = [1, 2]
nums.___(3)

print(nums)`,
      answer: ['append'],
      expect: '[1, 2, 3]',
      hint: '它只接收一个参数，并且原地修改列表。',
      explain:
        'append 把一个元素加到尾部；extend 会把可迭代对象拆开逐个加入，[1, 2].extend(3) 会直接报错。',
    },
    {
      id: 'w1-2-2',
      world: 1,
      stage: 2,
      lang: 'python',
      title: 'Count with an index',
      brief: '让循环按索引遍历 items。',
      code: `items = ["a", "b", "c"]

for i in ___(len(items)):
    print(i, items[i])`,
      answer: ['range'],
      expect: '0 a\n1 b\n2 c',
      hint: '它产生一串整数，从 0 开始。',
      explain: 'range(n) 给出 0..n-1，正好能当下标用；直接写 len(items) 会得到 int，不能被迭代。',
    },
    {
      id: 'w1-2-3',
      world: 1,
      stage: 2,
      lang: 'python',
      title: 'Total of a list',
      brief: '用内置函数求 nums 的总和。',
      code: `nums = [4, 7, 1]

print(___(nums))`,
      answer: ['sum'],
      expect: '12',
      hint: '不用写循环，Python 自带了这个函数。',
      explain: 'sum 接收可迭代对象并累加；空列表返回 0，所以不需要先判断长度。',
    },
    {
      id: 'w1-3-1',
      world: 1,
      stage: 3,
      lang: 'python',
      title: 'The other branch',
      brief: '补全条件不成立时走的分支。',
      code: `score = 72

if score >= 60:
    print("pass")
___:
    print("retry")`,
      answer: ['else'],
      expect: 'pass',
      hint: '它和 if 配对，不需要再写条件。',
      explain: 'else 不写条件，前面的 if 为假时执行；写成 elif 就必须再跟一个条件。',
    },
    {
      id: 'w1-3-2',
      world: 1,
      stage: 3,
      lang: 'python',
      title: 'Both must hold',
      brief: '两个条件都满足才放行。',
      code: `age = 20
has_ticket = True

if age >= 18 ___ has_ticket:
    print("enter")`,
      answer: ['and'],
      expect: 'enter',
      hint: '两个条件同时为真，结果才为真。',
      explain: 'and 要求两边都真；or 只要一边为真就通过。这里如果用 or，没票的人也能进。',
    },
    {
      id: 'w1-3-3',
      world: 1,
      stage: 3,
      lang: 'python',
      title: 'Odd or even',
      brief: '补全取余运算符，判断 n 是不是奇数。',
      code: `n = 7

if n ___ 2 == 1:
    print("odd")`,
      answer: ['%'],
      expect: 'odd',
      hint: '它返回除法的余数。',
      explain: 'n % 2 得到 0 或 1；写成 n / 2 会得到 3.5，永远不等于 1。',
    },

    /* ══ World 2 · Beginner Snowfield — text, mappings, functions ═════════ */

    {
      id: 'w2-1-1',
      world: 2,
      stage: 1,
      lang: 'python',
      title: 'Cut it apart',
      brief: '按逗号把字符串切成列表。',
      code: `text = "a,b,c"
parts = text.___(",")

print(parts)`,
      answer: ['split'],
      expect: "['a', 'b', 'c']",
      hint: '分隔符作为参数传进去。',
      explain: 'split(",") 在逗号处切开；不传参数时按任意空白切分，连续空格只算一个。',
    },
    {
      id: 'w2-1-2',
      world: 2,
      stage: 1,
      lang: 'python',
      title: 'Glue it back',
      brief: '把 parts 用逗号重新拼成一个字符串。',
      code: `parts = ["a", "b", "c"]
back = ",".___(parts)

print(back)`,
      answer: ['join'],
      expect: 'a,b,c',
      hint: '分隔符在前，列表在后。',
      explain: '",".join(parts) 用逗号连接；写成 parts.join(",") 会报错，因为列表没有 join。',
    },
    {
      id: 'w2-1-3',
      world: 2,
      stage: 1,
      lang: 'python',
      title: 'Trim the edges',
      brief: '去掉 name 两端的空格。',
      code: `name = "  Ada  "

print(name.___())`,
      answer: ['strip'],
      expect: 'Ada',
      hint: '只去两端，不动中间的空格。',
      explain:
        'strip() 去掉两端空白；lstrip / rstrip 只去一边。replace(" ", "") 会把中间的空格也删掉。',
    },
    {
      id: 'w2-2-1',
      world: 2,
      stage: 2,
      lang: 'python',
      title: 'Missing key, no crash',
      brief: '取 counts["apple"]，没有这个键时返回 0。',
      code: `counts = {"pear": 2}

n = counts.___("apple", 0)
print(n)`,
      answer: ['get'],
      expect: '0',
      hint: '下标访问会抛 KeyError，这个方法不会。',
      explain: 'get 在键不存在时返回第二个参数；counts["apple"] 会直接抛 KeyError。',
    },
    {
      id: 'w2-2-2',
      world: 2,
      stage: 2,
      lang: 'python',
      title: 'Walk the pairs',
      brief: '同时拿到键和值。',
      code: `counts = {"tea": 2, "jam": 5}

for k, v in counts.___():
    print(k, v)`,
      answer: ['items'],
      expect: 'tea 2\njam 5',
      hint: '它返回一组 (键, 值) 对。',
      explain: 'items() 给出键值对，可以直接解包成 k, v；只写 counts 拿到的是键。',
    },
    {
      id: 'w2-2-3',
      world: 2,
      stage: 2,
      lang: 'python',
      title: 'Count the letters',
      brief: '用字典统计每个字符出现的次数。',
      code: `counts = {}

for ch in "aba":
    counts[ch] = counts.___(ch, 0) + 1

print(counts)`,
      answer: ['get'],
      expect: "{'a': 2, 'b': 1}",
      hint: '第一次见到这个字符时，它的计数应该是 0。',
      explain:
        'counts.get(ch, 0) 在键不存在时给 0，于是第一眼就能 +1；直接 counts[ch] 会抛 KeyError。',
    },
    {
      id: 'w2-3-1',
      world: 2,
      stage: 3,
      lang: 'python',
      title: 'A sensible default',
      brief: '给 punct 一个默认值 "!"，使不传它也能工作。',
      code: `def greet(name, ___):
    return name + punct

print(greet("Ada"))`,
      answer: ['punct="!"'],
      accept: ["punct='!'"],
      expect: 'Ada!',
      hint: '默认值写在参数名后面，用等号连接。',
      explain: '有默认值的参数可以不传；没有默认值的参数一旦漏传，调用时就会报 TypeError。',
    },
    {
      id: 'w2-3-2',
      world: 2,
      stage: 3,
      lang: 'python',
      title: 'Two answers at once',
      brief: '补全函数体，返回最小值和最大值。',
      code: `def stats(xs):
    ___ min(xs), max(xs)

lo, hi = stats([3, 9, 1])
print(lo, hi)`,
      answer: ['return'],
      expect: '1 9',
      hint: '逗号会把它打包成一个元组。',
      explain:
        'return a, b 返回元组；调用方用 lo, hi = ... 解包。少了 return 会拿到 None，解包就报错。',
    },
    {
      id: 'w2-3-3',
      world: 2,
      stage: 3,
      lang: 'python',
      title: 'Shortest first',
      brief: '按字符串长度排序。',
      code: `words = ["bb", "aaa", "c"]

print(sorted(words, key=___))`,
      answer: ['len'],
      expect: "['c', 'bb', 'aaa']",
      hint: 'key 接收一个函数，这里要的是“长度”。',
      explain:
        "key=len 表示拿长度当排序依据；不写 key 就按字典序，会得到 ['aaa', 'bb', 'c']，和按长度完全不同。",
    },

    /* ══ World 3 · Intermediate Terraces — errors, files, comprehensions ══ */

    {
      id: 'w3-1-1',
      world: 3,
      stage: 1,
      lang: 'python',
      title: 'Catch the right error',
      brief: '转换失败时捕获对应的异常类型。',
      code: `try:
    n = int("abc")
except ___:
    print("not a number")`,
      answer: ['ValueError'],
      expect: 'not a number',
      hint: 'int() 拿到无法解析的字符串时抛的那个异常。',
      explain: 'int("abc") 抛 ValueError；捕获 Exception 也能跑，但会把真正的 bug 一起吞掉。',
    },
    {
      id: 'w3-1-2',
      world: 3,
      stage: 1,
      lang: 'python',
      title: 'Keep the cause',
      brief: '在 except 里抛出新的异常，同时保留原始异常链。',
      code: `try:
    value = int(text)
except ValueError as err:
    ___ ValueError(f"bad number: {text!r}") from err`,
      answer: ['raise'],
      runnable: false,
      hint: '它是语句，不是函数。',
      explain:
        'raise ... from err 让 traceback 同时显示根因；漏掉 raise 只会构造一个没人管的异常对象。',
    },
    {
      id: 'w3-1-3',
      world: 3,
      stage: 1,
      lang: 'python',
      title: 'Cleanup always runs',
      brief: '无论是否 return，都执行清理。',
      code: `def f():
    try:
        return 1
    ___:
        print("cleanup")

print(f())`,
      answer: ['finally'],
      expect: 'cleanup\n1',
      hint: '它排在 except 之后，且一定会执行。',
      explain:
        'finally 在离开 try 时必然执行，即使中途 return；输出顺序是先 cleanup，再打印返回值。',
    },
    {
      id: 'w3-2-1',
      world: 3,
      stage: 2,
      lang: 'python',
      title: 'Open, then close',
      brief: '用 with 打开文件，保证退出时关闭。',
      code: `import os, tempfile

p = os.path.join(tempfile.gettempdir(), "bai_quiz.txt")
with open(p, "w", encoding="utf-8") as f:
    f.write("hi")

with ___(p, encoding="utf-8") as f:
    print(f.read())

os.remove(p)`,
      answer: ['open'],
      expect: 'hi',
      hint: '内置函数，返回文件对象。',
      explain:
        'with open(...) 会在退出时自动 close，即使中途抛异常；这就是它比手动 open/close 安全的地方。',
    },
    {
      id: 'w3-2-2',
      world: 3,
      stage: 2,
      lang: 'python',
      title: 'Text into data',
      brief: '把 JSON 字符串解析成 Python 对象。',
      code: `import json

data = json.___('{"a": 1}')
print(data["a"])`,
      answer: ['loads'],
      expect: '1',
      hint: '带 s 的那个读字符串，不带 s 的读文件。',
      explain: 'json.loads 解析字符串，json.load 从文件对象读；写回时对应 dumps 与 dump。',
    },
    {
      id: 'w3-2-3',
      world: 3,
      stage: 2,
      lang: 'python',
      title: 'Every line',
      brief: '一次读出所有行，保留行尾换行。',
      code: `import os, tempfile

p = os.path.join(tempfile.gettempdir(), "bai_quiz2.txt")
with open(p, "w", encoding="utf-8") as f:
    f.write("a\\nb\\n")

with open(p, encoding="utf-8") as f:
    lines = f.___()

print(len(lines))
os.remove(p)`,
      answer: ['readlines'],
      expect: '2',
      hint: '它返回一个列表，每个元素是一行。',
      explain: 'readlines 返回行列表；直接遍历文件对象也行，但内存里不会一次装下所有行。',
    },
    {
      id: 'w3-3-1',
      world: 3,
      stage: 3,
      lang: 'python',
      title: 'Double the evens',
      brief: '补全列表推导式的表达式部分，把偶数翻倍。',
      code: `nums = [1, 2, 3, 4]

print([___ for n in nums if n % 2 == 0])`,
      answer: ['n * 2'],
      accept: ['2 * n'],
      expect: '[4, 8]',
      hint: '表达式在 for 之前，过滤条件在 for 之后。',
      explain:
        '列表推导式的顺序是「结果 for 元素 in 来源 if 条件」；把条件写到前面会变成语法错误。',
    },
    {
      id: 'w3-3-2',
      world: 3,
      stage: 3,
      lang: 'python',
      title: 'Filter while building',
      brief: '只保留价格低于 20 的项。',
      code: `prices = {"tea": 12, "coffee": 28, "water": 3}

cheap = {k: v for k, v in prices.items() if ___}
print(cheap)`,
      answer: ['v < 20'],
      expect: "{'tea': 12, 'water': 3}",
      hint: '这里比较的是价格，也就是值。',
      explain:
        '过滤条件写在 for 之后，用的是当前元素的值 v；写成 k < 20 会去比较键名，结果完全不同。',
    },
    {
      id: 'w3-3-3',
      world: 3,
      stage: 3,
      lang: 'python',
      title: 'Index and value',
      brief: '同时拿到下标和元素。',
      code: `letters = ["a", "b"]

for i, ch in ___(letters):
    print(i, ch)`,
      answer: ['enumerate'],
      expect: '0 a\n1 b',
      hint: '它把可迭代对象包装成 (下标, 元素) 对。',
      explain: 'enumerate 省掉了 range(len(...)) 的下标运算；从 1 开始可以传 start=1。',
    },

    /* ══ World 4 · Advanced Volcano — objects ═════════════════════════════ */

    {
      id: 'w4-1-1',
      world: 4,
      stage: 1,
      lang: 'python',
      title: 'Finish the constructor',
      brief: '补全 Point 的构造器，让 y 也被保存。',
      code: `class Point:
    def __init__(self, x, y):
        self.x = x
        ___

p = Point(1, 2)
print(p.y)`,
      answer: ['self.y = y'],
      expect: '2',
      hint: '和上一行的写法对称。',
      explain: '实例属性必须显式赋值；只写 y = y 只会创建一个函数内的局部变量，对象上什么都没有。',
    },
    {
      id: 'w4-1-2',
      world: 4,
      stage: 1,
      lang: 'python',
      title: 'A readable object',
      brief: '让 print 对象时输出自定义的内容。',
      code: `class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y

    def ___(self):
        return f"({self.x}, {self.y})"

print(Point(1, 2))`,
      answer: ['__str__'],
      expect: '(1, 2)',
      hint: 'print 会调用它，名字是双下划线包起来的 str。',
      explain: '__str__ 决定 print 的结果；没定义它，打印出来是 <__main__.Point object at 0x...>。',
    },
    {
      id: 'w4-1-3',
      world: 4,
      stage: 1,
      lang: 'python',
      title: 'Shared by the class',
      brief: '读取类属性，而不是某个实例的属性。',
      code: `class Dog:
    legs = 4

print(Dog.___)`,
      answer: ['legs'],
      expect: '4',
      hint: '类本身也能直接访问这个属性。',
      explain: '类属性挂在类上，所有实例共享；在实例上给同名属性赋值，会遮住类属性而不会改它。',
    },
    {
      id: 'w4-2-1',
      world: 4,
      stage: 2,
      lang: 'python',
      title: 'Call the parent',
      brief: '在子类构造器里先初始化父类那部分。',
      code: `class Animal:
    def __init__(self, name):
        self.name = name

class Cat(Animal):
    def __init__(self, name):
        ___.__init__(name)
        self.lives = 9

c = Cat("Milo")
print(c.name, c.lives)`,
      answer: ['super()'],
      expect: 'Milo 9',
      hint: '它返回父类的代理对象。',
      explain:
        'super().__init__(name) 调用父类构造器；写 Animal.__init__(self, name) 也能跑，但多重继承时会出错。',
    },
    {
      id: 'w4-2-2',
      world: 4,
      stage: 2,
      lang: 'python',
      title: 'Inherit from A',
      brief: '让 B 继承 A，然后覆盖它的方法。',
      code: `class A:
    def hi(self):
        return "A"

class B(___):
    def hi(self):
        return "B"

print(B().hi())`,
      answer: ['A'],
      expect: 'B',
      hint: '括号里写父类的名字。',
      explain: '括号里的父类决定继承关系；B 自己重写了 hi，所以调用时用的是 B 的版本。',
    },
    {
      id: 'w4-2-3',
      world: 4,
      stage: 2,
      lang: 'python',
      title: 'Is it that kind of thing?',
      brief: '判断 3 是不是整数类型。',
      code: `print(___(3, int))`,
      answer: ['isinstance'],
      expect: 'True',
      hint: '它比 type(x) == int 更宽容，能识别子类。',
      explain: 'isinstance 会考虑继承关系，第二个参数还能传元组表示“任意一种”；type 只认精确类型。',
    },
    {
      id: 'w4-3-1',
      world: 4,
      stage: 3,
      lang: 'python',
      title: 'Freeze the value object',
      brief: '让 Card 不可变。',
      code: `from dataclasses import dataclass

@dataclass(___)
class Card:
    front: str
    back: str

print(Card("a", "b"))`,
      answer: ['frozen=True'],
      expect: "Card(front='a', back='b')",
      hint: 'dataclass 的一个参数，取值为 True。',
      explain: 'frozen=True 会禁止赋值并生成 __hash__；没有它，默认 dataclass 是可变且不可哈希的。',
    },
    {
      id: 'w4-3-2',
      world: 4,
      stage: 3,
      lang: 'python',
      title: 'Equal by value',
      brief: '让两个 x 相同的 Point 相等。',
      code: `class Point:
    def __init__(self, x):
        self.x = x

    def __eq__(self, other):
        return self.x == ___

print(Point(1) == Point(1))`,
      answer: ['other.x'],
      expect: 'True',
      hint: '和“对方”的同一个属性比较。',
      explain:
        '不定义 __eq__ 时，两个不同实例永远不相等；定义后按内容比较，同时别忘了配套的 __hash__。',
    },
    {
      id: 'w4-3-3',
      world: 4,
      stage: 3,
      lang: 'python',
      title: 'A derived value',
      brief: '补全只读属性 area，返回宽乘高。',
      code: `class Rect:
    def __init__(self, w, h):
        self.w, self.h = w, h

    @property
    def area(self):
        ___

print(Rect(3, 4).area)`,
      answer: ['return self.w * self.h'],
      expect: '12',
      hint: '属性读的也是方法体，需要 return。',
      explain:
        '被 @property 装饰后，访问 r.area 会自动调用这个方法；方法体里不写 return 就永远是 None。',
    },

    /* ══ World 5 · Master Nether — tests, SQL, Java ═══════════════════════ */

    {
      id: 'w5-1-1',
      world: 5,
      stage: 1,
      lang: 'python',
      title: 'Prove it',
      brief: '补全测试，让条件失败时抛 AssertionError。',
      code: `def add(a, b):
    return a + b

___ add(2, 3) == 5`,
      answer: ['assert'],
      expect: '',
      hint: '一个关键字，不是函数。',
      explain:
        'assert 在条件为假时抛 AssertionError；它比 print 之后人工核对可靠，而且能被测试框架收集。',
    },
    {
      id: 'w5-1-2',
      world: 5,
      stage: 1,
      lang: 'python',
      title: 'Expect the blow-up',
      brief: '断言这段代码会抛 ZeroDivisionError。',
      code: `import pytest

def test_div():
    with pytest.___(ZeroDivisionError):
        1 / 0`,
      answer: ['raises'],
      runnable: false,
      hint: 'pytest 里用来“期待异常”的上下文管理器。',
      explain:
        'pytest.raises 在块内没有抛指定异常时会让测试失败；只写 try/except 会静默通过，反而不算测试。',
    },
    {
      id: 'w5-1-3',
      world: 5,
      stage: 1,
      lang: 'python',
      title: 'The unittest spelling',
      brief: '用 unittest 的断言方法比较两个值。',
      code: `import unittest

class T(unittest.TestCase):
    def test_add(self):
        self.___(1 + 1, 2)

T().test_add()`,
      answer: ['assertEqual'],
      expect: '',
      hint: '名字是 assert + Equal。',
      explain:
        'assertEqual(a, b) 失败时会把两边的值都打出来；assertTrue(a == b) 只告诉你“不成立”。',
    },
    {
      id: 'w5-2-1',
      world: 5,
      stage: 2,
      lang: 'python',
      title: 'Never build SQL by hand',
      brief: '用参数化查询传入 id，防止注入。',
      code: `cur.execute("SELECT * FROM notes WHERE id = ?", ___)`,
      answer: ['(id,)'],
      runnable: false,
      hint: '参数要是一个元组，单个元素也别忘了逗号。',
      explain: '(id,) 是只有一个元素的元组；写成 (id) 只是加了括号的变量，驱动会报参数数量不对。',
    },
    {
      id: 'w5-2-2',
      world: 5,
      stage: 2,
      lang: 'sql',
      title: 'Only the adults',
      brief: '补全筛选字句，只取 age 不小于 18 的行。',
      code: `SELECT name, age
FROM users
___ age >= 18;`,
      answer: ['WHERE'],
      runnable: false,
      hint: '它排在 FROM 之后、ORDER BY 之前。',
      explain: 'WHERE 过滤的是行；HAVING 过滤的是分组后的结果，两者位置和对象都不同。',
    },
    {
      id: 'w5-2-3',
      world: 5,
      stage: 2,
      lang: 'sql',
      title: 'Add a row',
      brief: '补全插入语句缺的关键字。',
      code: `INSERT ___ users (name, age)
VALUES (?, ?);`,
      answer: ['INTO'],
      runnable: false,
      hint: 'INSERT 后面紧跟的那个词。',
      explain:
        'INSERT INTO 表名 (列...) VALUES (...)；列名和值必须一一对应，顺序错了不会报错但会写错数据。',
    },
    {
      id: 'w5-3-1',
      world: 5,
      stage: 3,
      lang: 'java',
      title: 'Entry point signature',
      brief: '补全 Java 主方法的参数声明。',
      code: `public class Main {
    public static void main(String[] ___) {
        System.out.println("ready");
    }
}`,
      answer: ['args'],
      runnable: false,
      hint: '参数是“字符串数组”，名字是约定的那个。',
      explain:
        'JVM 只认 public static void main(String[])，参数名可以改，但约定叫 args，改了不影响运行、只影响可读性。',
    },
    {
      id: 'w5-3-2',
      world: 5,
      stage: 3,
      lang: 'java',
      title: 'Pick the implementation',
      brief: '补全声明，创建一个可变长列表。',
      code: `List<String> names = new ___<>();
names.add("Ada");`,
      answer: ['ArrayList'],
      runnable: false,
      hint: 'List 是接口，右边要写具体实现。',
      explain:
        'List 只是接口，不能 new；ArrayList 是最常用的可变长实现，右边用菱形 <> 让编译器推断类型参数。',
    },
    {
      id: 'w5-3-3',
      world: 5,
      stage: 3,
      lang: 'java',
      title: 'Loop without an index',
      brief: '补全增强 for 循环里的分隔符。',
      code: `List<String> names = List.of("Ada", "Bob");

for (String name ___ names) {
    System.out.println(name);
}`,
      answer: [':'],
      runnable: false,
      hint: 'Java 用的不是 in。',
      explain:
        'Java 的增强 for 写成 for (类型 变量 : 集合)；它只读，想在遍历时删除元素要用 Iterator。',
    },

    /* ══ Boss 1 · Sprout Colossus — the basics, pushed ════════════════════ */

    {
      id: 'w1-4-1',
      world: 1,
      stage: 4,
      lang: 'python',
      title: 'Keep a running total',
      brief: '补全累加运算符，让 total 加上每个 n。',
      code: `nums = [1, 2, 3]
total = 0

for n in nums:
    total ___ n

print(total)`,
      answer: ['+='],
      expect: '6',
      hint: '它同时是“加”和“赋值”。',
      explain: 'total += n 等价于 total = total + n；写成 total + n 只是算了一个没人要的结果。',
    },
    {
      id: 'w1-4-2',
      world: 1,
      stage: 4,
      lang: 'python',
      title: 'Drop the remainder',
      brief: '补全整除运算符，让 7 除以 2 得到 3。',
      code: `print(7 ___ 2)`,
      answer: ['//'],
      expect: '3',
      hint: '两个斜杠，不是注释。',
      explain: '/ 在 Python 3 里永远得到浮点数 3.5；// 向下取整得到 3，负数时会朝更小的方向取整。',
    },
    {
      id: 'w1-4-3',
      world: 1,
      stage: 4,
      lang: 'python',
      title: 'Draw a line',
      brief: '把 "-" 重复 5 次。',
      code: `print("-" ___ 5)`,
      answer: ['*'],
      expect: '-----',
      hint: '字符串和整数之间可以用它。',
      explain: '字符串 * 整数 表示重复；顺序反过来 5 * "-" 也一样，但 "-" + 5 会直接抛 TypeError。',
    },
    {
      id: 'w1-4-4',
      world: 1,
      stage: 4,
      lang: 'python',
      title: 'Two decimal places',
      brief: '补全格式说明，让价格显示两位小数。',
      code: `price = 3.5

print(f"{price:___}")`,
      answer: ['.2f'],
      expect: '3.50',
      hint: '点、数字、类型字母。',
      explain: '.2f 表示定点小数保留两位；写成 2f 会变成宽度对齐而不是精度，输出完全不同。',
    },
    {
      id: 'w1-4-5',
      world: 1,
      stage: 4,
      lang: 'python',
      title: 'Count down',
      brief: '补全条件，让循环从 3 数到 1。',
      code: `n = 3

while n ___ 0:
    print(n)
    n -= 1`,
      answer: ['>'],
      expect: '3\n2\n1',
      hint: 'n 递减，所以循环在“还大于 0”时继续。',
      explain: '写成 >= 会多打印一个 0；写成 < 则一次都不执行，因为一开始 3 < 0 就是假。',
    },

    /* ══ Boss 2 · Glacier Sentinel — text and mappings, pushed ════════════ */

    {
      id: 'w2-4-1',
      world: 2,
      stage: 4,
      lang: 'python',
      title: 'Group without checking',
      brief: '补全容器类型，让缺失的键自动得到空列表。',
      code: `from collections import defaultdict

words = ["ant", "bee", "ape"]
groups = ___(list)

for w in words:
    groups[w[0]].append(w)

print(dict(groups))`,
      answer: ['defaultdict'],
      expect: "{'a': ['ant', 'ape'], 'b': ['bee']}",
      hint: 'collections 里专门做“缺键给默认值”的字典。',
      explain:
        'defaultdict(list) 在访问不存在的键时自动建一个空列表；用普通 dict 得先写 if key not in d: d[key] = []。',
    },
    {
      id: 'w2-4-2',
      world: 2,
      stage: 4,
      lang: 'python',
      title: 'Walk two lists together',
      brief: '同时遍历 xs 和 ys。',
      code: `xs = [1, 2]
ys = ["a", "b"]

for a, b in ___(xs, ys):
    print(a, b)`,
      answer: ['zip'],
      expect: '1 a\n2 b',
      hint: '它像拉链一样把两个序列咬合起来。',
      explain: 'zip 在最短的序列耗尽时停下；长度不等时多出来的部分会被静默丢掉，需要当心。',
    },
    {
      id: 'w2-4-3',
      world: 2,
      stage: 4,
      lang: 'python',
      title: 'Longest first',
      brief: '在按长度排序的基础上倒序。',
      code: `words = ["bb", "a", "ccc"]

print(sorted(words, key=len, ___))`,
      answer: ['reverse=True'],
      expect: "['ccc', 'bb', 'a']",
      hint: 'sorted 的一个布尔参数。',
      explain:
        'reverse=True 反转结果；写成 words.sort(reverse=True) 是原地排序且没有返回值，别把两者混用。',
    },
    {
      id: 'w2-4-4',
      world: 2,
      stage: 4,
      lang: 'python',
      title: 'Starts with a letter',
      brief: '筛选出以 A 开头的名字。',
      code: `for name in ["Ada", "Bob", "Amy"]:
    if name.___("A"):
        print(name)`,
      answer: ['startswith'],
      expect: 'Ada\nAmy',
      hint: '它接收一个前缀，返回布尔值。',
      explain:
        'startswith 判断前缀，endswith 判断后缀；用 name[0] == "A" 在空字符串上会抛 IndexError。',
    },
    {
      id: 'w2-4-5',
      world: 2,
      stage: 4,
      lang: 'python',
      title: 'All of them',
      brief: '判断列表里是不是每个数都是偶数。',
      code: `nums = [2, 4, 6]

print(___(n % 2 == 0 for n in nums))`,
      answer: ['all'],
      expect: 'True',
      hint: '和 any 相对的那个内置函数。',
      explain:
        'all 在遇到第一个假值时就返回 False；any 则是遇到第一个真值就返回 True。空序列上 all 返回 True。',
    },

    /* ══ Boss 3 · Harvest Reaper — files and generators, pushed ═══════════ */

    {
      id: 'w3-4-1',
      world: 3,
      stage: 4,
      lang: 'python',
      title: 'Write JSON to a file',
      brief: '把字典写进已经打开的文件对象。',
      code: `import json, os, tempfile

p = os.path.join(tempfile.gettempdir(), "bai_boss3.json")
with open(p, "w", encoding="utf-8") as f:
    json.___({"a": 1}, f)

with open(p, encoding="utf-8") as f:
    print(f.read())

os.remove(p)`,
      answer: ['dump'],
      expect: '{"a": 1}',
      hint: '带 s 的返回字符串，不带 s 的写文件。',
      explain: 'json.dump(obj, f) 直接写文件；json.dumps(obj) 返回字符串，还得自己 f.write。',
    },
    {
      id: 'w3-4-2',
      world: 3,
      stage: 4,
      lang: 'python',
      title: 'Produce values lazily',
      brief: '补全关键字，让函数一次产出一个值。',
      code: `def count(n):
    for i in range(n):
        ___ i

print(list(count(3)))`,
      answer: ['yield'],
      expect: '[0, 1, 2]',
      hint: '它让函数变成生成器。',
      explain: 'yield 会暂停函数并把值交出去，下次迭代再继续；换成 return 的话第一次就结束了。',
    },
    {
      id: 'w3-4-3',
      world: 3,
      stage: 4,
      lang: 'python',
      title: 'Number from one',
      brief: '让下标从 1 开始。',
      code: `for i, ch in enumerate(["a", "b"], ___):
    print(i, ch)`,
      answer: ['1'],
      accept: ['start=1'],
      expect: '1 a\n2 b',
      hint: 'enumerate 的第二个参数就是起点。',
      explain:
        'enumerate(xs, 1) 等价于 enumerate(xs, start=1)；默认是 0，改起点比在循环里手动 +1 更清楚。',
    },
    {
      id: 'w3-4-4',
      world: 3,
      stage: 4,
      lang: 'python',
      title: 'Multiples of three',
      brief: '补全过滤条件，只留下能被 3 整除的数。',
      code: `nums = [3, 4, 9, 10]

print([n for n in nums if ___])`,
      answer: ['n % 3 == 0'],
      expect: '[3, 9]',
      hint: '整除意味着余数为 0。',
      explain: 'n % 3 == 0 判断整除；写成 n / 3 得到浮点数，永远不等于 0。',
    },
    {
      id: 'w3-4-5',
      world: 3,
      stage: 4,
      lang: 'python',
      title: 'Only when nothing broke',
      brief: '补全 try 的分支，只在没有异常时执行。',
      code: `try:
    n = int("12")
except ValueError:
    print("bad")
___:
    print("ok", n)`,
      answer: ['else'],
      expect: 'ok 12',
      hint: '它排在 except 之后、finally 之前。',
      explain:
        'else 只在 try 没有抛异常时运行；把 print 直接放 try 里也能跑，但会被 except 误捕它自己的错误。',
    },

    /* ══ Boss 4 · Ember Drake — object model, pushed ══════════════════════ */

    {
      id: 'w4-4-1',
      world: 4,
      stage: 4,
      lang: 'python',
      title: 'A factory on the class',
      brief: '让 build 收到类本身而不是实例。',
      code: `class Pizza:
    count = 0

    @___
    def build(cls):
        cls.count += 1
        return cls()

Pizza.build()
print(Pizza.count)`,
      answer: ['classmethod'],
      expect: '1',
      hint: '第一个参数是 cls 的那个装饰器。',
      explain:
        'classmethod 把类传进第一个参数；staticmethod 不传任何东西，写 cls 会直接 NameError。',
    },
    {
      id: 'w4-4-2',
      world: 4,
      stage: 4,
      lang: 'python',
      title: 'Pass the name up',
      brief: '补全子类构造器，把 name 交给父类保存。',
      code: `class Animal:
    def __init__(self, name):
        self.name = name

class Dog(Animal):
    def __init__(self, name, breed):
        ___
        self.breed = breed

d = Dog("Rex", "corgi")
print(d.name, d.breed)`,
      answer: ['super().__init__(name)'],
      expect: 'Rex corgi',
      hint: 'super() 之后还要调用父类的构造器。',
      explain:
        '漏掉这一行，d.name 就不存在；父类负责的字段必须由父类自己初始化，子类别重复写一遍。',
    },
    {
      id: 'w4-4-3',
      world: 4,
      stage: 4,
      lang: 'python',
      title: 'Sortable records',
      brief: '让 dataclass 生成比较方法。',
      code: `from dataclasses import dataclass

@dataclass(___)
class Card:
    rank: int

print(Card(1) < Card(2))`,
      answer: ['order=True'],
      expect: 'True',
      hint: 'dataclass 里负责“比较”的参数。',
      explain:
        'order=True 按字段顺序生成 < <= > >=；不加它，两个 dataclass 实例比较会抛 TypeError。',
    },
    {
      id: 'w4-4-4',
      world: 4,
      stage: 4,
      lang: 'python',
      title: 'Either kind of number',
      brief: '判断 x 是 int 或 float 之一。',
      code: `x = 1.5

print(isinstance(x, ___))`,
      answer: ['(int, float)'],
      expect: 'True',
      hint: '第二个参数可以用元组表示“任意一种”。',
      explain:
        'isinstance(x, (int, float)) 只要命中一个就为真；写成 int, float 会被当成两个参数而报 TypeError。',
    },
    {
      id: 'w4-4-5',
      world: 4,
      stage: 4,
      lang: 'python',
      title: 'Readable in a list',
      brief: '让容器打印时显示成 Box(1)，而不是内存地址。',
      code: `class Box:
    def __init__(self, n):
        self.n = n

    def ___(self):
        return f"Box({self.n})"

print([Box(1)])`,
      answer: ['__repr__'],
      expect: '[Box(1)]',
      hint: '列表打印用的是它，不是 __str__。',
      explain: '__repr__ 面向开发者，容器和调试器都用它；__str__ 只在 print 单个对象时优先。',
    },

    /* ══ Boss 5 · Void Sovereign — the whole toolbox ══════════════════════ */

    {
      id: 'w5-4-1',
      world: 5,
      stage: 4,
      lang: 'java',
      title: 'Build a string',
      brief: '把 "a" 追加到 StringBuilder 上。',
      code: `StringBuilder sb = new StringBuilder();
sb.___("a");
sb.append("b");

System.out.println(sb);`,
      answer: ['append'],
      runnable: false,
      hint: 'StringBuilder 的追加方法。',
      explain:
        'String 每次 + 都会新建对象，循环里拼接要用 StringBuilder；append 返回自身，所以还能链式调用。',
    },
    {
      id: 'w5-4-2',
      world: 5,
      stage: 4,
      lang: 'java',
      title: 'Compare the contents',
      brief: '比较两个字符串的内容而不是引用。',
      code: `String a = "hi";
String b = new String("hi");

System.out.println(a.___(b));`,
      answer: ['equals'],
      runnable: false,
      hint: '== 比的是引用。',
      explain:
        '== 比较两个引用是否指向同一对象；equals 比较内容。这里 a 和 b 内容相同但不是同一个对象。',
    },
    {
      id: 'w5-4-3',
      world: 5,
      stage: 4,
      lang: 'sql',
      title: 'Filter the groups',
      brief: '只保留人数大于 3 的队伍。',
      code: `SELECT team, COUNT(*) AS n
FROM players
GROUP BY team
___ COUNT(*) > 3;`,
      answer: ['HAVING'],
      runnable: false,
      hint: '它和 WHERE 长得很像，但作用在分组之后。',
      explain: 'WHERE 在分组前过滤行，HAVING 在分组后过滤组；把 COUNT(*) 写进 WHERE 会直接报错。',
    },
    {
      id: 'w5-4-4',
      world: 5,
      stage: 4,
      lang: 'python',
      title: 'Float comparison',
      brief: '用 pytest 的近似比较，避开 0.1 + 0.2 的浮点误差。',
      code: `import pytest

def test_float():
    assert 0.1 + 0.2 == pytest.___(0.3)`,
      answer: ['approx'],
      runnable: false,
      hint: 'pytest 里做近似比较的那个函数。',
      explain: '0.1 + 0.2 实际是 0.30000000000000004，直接 == 会失败；approx 允许一个极小的误差。',
    },
    /* ══ Extra round per stage — the bank grew when stages went 3/5 → 4/6 ═ */

    {
      id: 'w1-1-4',
      world: 1,
      stage: 1,
      lang: 'python',
      title: 'Number into text',
      brief: '把数字拼进字符串，避免 TypeError。',
      code: `age = 18

print("age: " + ___(age))`,
      answer: ['str'],
      expect: 'age: 18',
      hint: '字符串只能和字符串相加。',
      explain: '"age: " + 18 会抛 TypeError；str(18) 得到 "18"，反过来 int("18") 才是数字。',
    },
    {
      id: 'w1-2-4',
      world: 1,
      stage: 2,
      lang: 'python',
      title: 'How long is it',
      brief: '求字符串的字符个数。',
      code: `word = "hello"

print(___(word))`,
      answer: ['len'],
      expect: '5',
      hint: '内置函数，也能用在列表和字典上。',
      explain: 'len 对字符串数字符、对列表数元素、对字典数键；它不是方法，所以不写成 word.len()。',
    },
    {
      id: 'w1-3-4',
      world: 1,
      stage: 3,
      lang: 'python',
      title: 'The third branch',
      brief: '补全“否则如果”的分支关键字。',
      code: `n = 0

if n > 0:
    print("pos")
___ n == 0:
    print("zero")`,
      answer: ['elif'],
      expect: 'zero',
      hint: '它是 else 和 if 的合体。',
      explain:
        'elif 只在前面所有分支都为假时判断；写成 else if 是别的语言的写法，Python 会报语法错误。',
    },
    {
      id: 'w2-1-4',
      world: 2,
      stage: 1,
      lang: 'python',
      title: 'Swap the separator',
      brief: '把字符串里的短横线换成加号。',
      code: `text = "a-b"

print(text.___("-", "+"))`,
      answer: ['replace'],
      expect: 'a+b',
      hint: '它接收“旧的”和“新的”两个参数。',
      explain: 'replace 返回新字符串，原字符串不变——Python 的字符串都是不可变的。',
    },
    {
      id: 'w2-2-4',
      world: 2,
      stage: 2,
      lang: 'python',
      title: 'Just the keys',
      brief: '取出字典所有的键。',
      code: `d = {"a": 1, "b": 2}

print(list(d.___()))`,
      answer: ['keys'],
      expect: "['a', 'b']",
      hint: '和 values / items 并列的那个方法。',
      explain: 'keys() 返回键的视图；用 list() 包一层才能像普通列表那样打印和索引。',
    },
    {
      id: 'w2-3-4',
      world: 2,
      stage: 3,
      lang: 'python',
      title: 'Any number of arguments',
      brief: '让函数接收任意多个位置参数。',
      code: `def total(*___):
    return sum(nums)

print(total(1, 2, 3))`,
      answer: ['nums'],
      expect: '6',
      hint: '星号后面只是一个参数名，函数体里它就是元组。',
      explain: '*nums 把多余的位置参数收进一个元组；**kwargs 收的则是关键字参数。',
    },
    {
      id: 'w3-1-4',
      world: 3,
      stage: 1,
      lang: 'python',
      title: 'The missing key error',
      brief: '捕获字典缺少键时抛出的异常。',
      code: `d = {}

try:
    print(d["x"])
except ___:
    print("missing")`,
      answer: ['KeyError'],
      expect: 'missing',
      hint: '名字里就写着“键”。',
      explain: 'd["x"] 在键不存在时抛 KeyError；用 d.get("x") 则不会抛，会返回 None。',
    },
    {
      id: 'w3-2-4',
      world: 3,
      stage: 2,
      lang: 'python',
      title: 'Put text in a file',
      brief: '往已经打开的文件对象里写内容。',
      code: `import os, tempfile

p = os.path.join(tempfile.gettempdir(), "bai_quiz3.txt")
with open(p, "w", encoding="utf-8") as f:
    f.___("ok")

with open(p, encoding="utf-8") as f:
    print(f.read())

os.remove(p)`,
      answer: ['write'],
      expect: 'ok',
      hint: '和 read 相对的那个方法。',
      explain: 'write 接收字符串并返回写入的字符数；writelines 接收一组字符串，不会自动加换行。',
    },
    {
      id: 'w3-3-4',
      world: 3,
      stage: 3,
      lang: 'python',
      title: 'Throw away duplicates',
      brief: '用集合推导式去掉重复项。',
      code: `nums = [1, 2, 2, 3]

print({___ for n in nums})`,
      answer: ['n'],
      expect: '{1, 2, 3}',
      hint: '集合推导式写的是元素本身，不是键值对。',
      explain: '集合自动去重，但会丢掉顺序；需要保留顺序时用 dict.fromkeys(nums)。',
    },
    {
      id: 'w4-1-4',
      world: 4,
      stage: 1,
      lang: 'python',
      title: 'The first parameter',
      brief: '补全实例方法的第一个参数。',
      code: `class Cat:
    def meow(___):
        return "meow"

print(Cat().meow())`,
      answer: ['self'],
      expect: 'meow',
      hint: '它代表调用这个方法的那个实例。',
      explain: '实例方法第一个参数自动收到实例；名字叫 self 只是约定，但改了就没人看得懂。',
    },
    {
      id: 'w4-2-4',
      world: 4,
      stage: 2,
      lang: 'python',
      title: 'Is B a kind of A?',
      brief: '判断两个类之间的继承关系。',
      code: `class A:
    pass

class B(A):
    pass

print(___(B, A))`,
      answer: ['issubclass'],
      expect: 'True',
      hint: '和 isinstance 只差一个前缀。',
      explain:
        'issubclass 检查类与类的关系；isinstance 检查实例与类。B 继承 A，所以 B 是 A 的子类。',
    },
    {
      id: 'w4-3-4',
      world: 4,
      stage: 3,
      lang: 'python',
      title: 'How many inside',
      brief: '让 len() 能用于 Box。',
      code: `class Box:
    def __init__(self, items):
        self.items = items

    def ___(self):
        return len(self.items)

print(len(Box([1, 2, 3])))`,
      answer: ['__len__'],
      expect: '3',
      hint: '双下划线包住 len。',
      explain: 'len() 会调用对象的 __len__；返回负数或非整数会直接抛 TypeError。',
    },
    {
      id: 'w5-1-4',
      world: 5,
      stage: 1,
      lang: 'python',
      title: 'Only when run directly',
      brief: '补全模块名判断，让脚本被导入时不执行 main。',
      code: `def main():
    print("run")

if __name__ == ___:
    main()`,
      answer: ['"__main__"'],
      accept: ["'__main__'"],
      expect: 'run',
      hint: '两个下划线包住 main。',
      explain: '直接运行时 __name__ 是 "__main__"，被 import 时是模块名；这是脚本与库共存的开关。',
    },
    {
      id: 'w5-2-4',
      world: 5,
      stage: 2,
      lang: 'sql',
      title: 'Newest first',
      brief: '按名字倒序排列。',
      code: `SELECT name
FROM users
ORDER BY name ___;`,
      answer: ['DESC'],
      runnable: false,
      hint: '和 ASC 相对。',
      explain: 'ORDER BY 默认升序（ASC），DESC 反转；多列排序时每列都要写方向。',
    },
    {
      id: 'w5-3-4',
      world: 5,
      stage: 3,
      lang: 'java',
      title: 'Name the exception',
      brief: '补全 catch 的变量声明。',
      code: `try {
    int n = Integer.parseInt("x");
} catch (NumberFormatException ___) {
    System.out.println("bad");
}`,
      answer: ['e'],
      runnable: false,
      hint: '类型后面跟一个变量名。',
      explain: 'catch 的括号里声明一个变量来持有异常对象；只写类型不写名字会编译失败。',
    },
    {
      id: 'w1-4-6',
      world: 1,
      stage: 4,
      lang: 'python',
      title: 'Raise to a power',
      brief: '补全幂运算符，算出 2 的 10 次方。',
      code: `print(2 ___ 10)`,
      answer: ['**'],
      expect: '1024',
      hint: '两个星号，不是乘号。',
      explain: '** 是幂运算，2 ** 10 = 1024；^ 在 Python 里是按位异或，算出来是 8。',
    },
    {
      id: 'w2-4-6',
      world: 2,
      stage: 4,
      lang: 'python',
      title: 'The longest word',
      brief: '按长度找出最长的字符串。',
      code: `words = ["aa", "bbb", "c"]

print(max(words, key=___))`,
      answer: ['len'],
      expect: 'bbb',
      hint: 'max 也能接收 key，和 sorted 一样。',
      explain: 'max(..., key=len) 比较的是长度；长度相同时返回先出现的那个。',
    },
    {
      id: 'w3-4-6',
      world: 3,
      stage: 4,
      lang: 'python',
      title: 'Bind the error',
      brief: '把捕获到的异常绑定到变量 e。',
      code: `try:
    {}["x"]
except KeyError ___ e:
    print(type(e).__name__)`,
      answer: ['as'],
      expect: 'KeyError',
      hint: '和 with / import 用的是同一个关键字。',
      explain:
        'except ... as e 把异常对象绑定到 e，之后能读它的 args 或再 raise；变量在 except 块结束后会被删除。',
    },
    {
      id: 'w4-4-6',
      world: 4,
      stage: 4,
      lang: 'python',
      title: 'A guarded assignment',
      brief: '给属性补上 setter，让赋值经过校验入口。',
      code: `class Temp:
    def __init__(self):
        self._c = 0

    @property
    def c(self):
        return self._c

    @c.___
    def c(self, value):
        self._c = value

t = Temp()
t.c = 5
print(t.c)`,
      answer: ['setter'],
      expect: '5',
      hint: '@property 之后，配套的写方法用这个名字。',
      explain: 'setter 让 t.c = 5 走这个方法；不写它，属性就是只读的，赋值会抛 AttributeError。',
    },
    {
      id: 'w5-4-6',
      world: 5,
      stage: 4,
      lang: 'java',
      title: 'A value or a fallback',
      brief: 'Optional 为空时给出默认值。',
      code: `Optional<String> name = Optional.empty();

System.out.println(name.___("none"));`,
      answer: ['orElse'],
      runnable: false,
      hint: '比 get() 安全的那个方法。',
      explain: 'orElse 在为空时返回默认值；直接 get() 会抛 NoSuchElementException。',
    },
    {
      id: 'w5-4-5',
      world: 5,
      stage: 4,
      lang: 'java',
      title: 'Format the line',
      brief: '用静态方法把参数填进模板。',
      code: `System.out.println(String.___("%d items", 3));`,
      answer: ['format'],
      runnable: false,
      hint: 'String 上的静态格式化方法。',
      explain: 'String.format 用 %d / %s / %.2f 占位；它返回新字符串，printf 则直接打印。',
    },
  ];

  /** Collapse whitespace and drop a trailing semicolon / comment. */
  function normalise(text) {
    return (
      String(text == null ? '' : text)
        .replace(/\s+/g, ' ')
        // A comment marker only counts when something precedes it: `//` is
        // itself a valid answer (integer division), and so is a lone `#`.
        .replace(/\s+#.*$/, '')
        .replace(/\s+\/\/.*$/, '')
        .replace(/[;\s]+$/, '')
        .trim()
    );
  }

  function check(question, input) {
    if (!question) return false;
    const given = normalise(input);
    if (!given) return false;
    const options = [...(question.answer || []), ...(question.accept || [])];
    return options.some((option) => normalise(option) === given);
  }

  const STAGE_COUNT = 4;

  /** Every question for one stage, in order. `stage 4` is the island's boss. */
  function stage(world, stageNo) {
    const questions = QUESTIONS.filter((q) => q.world === world && q.stage === stageNo);
    if (!questions.length) return null;
    return { world, stage: stageNo, boss: stageNo === STAGE_COUNT, questions };
  }

  const byStage = (world, stageNo) => {
    const s = stage(world, stageNo);
    return s ? s.questions[0] : null;
  };

  const stageKeys = () => {
    const keys = [];
    for (let w = 1; w <= 5; w += 1) {
      for (let s = 1; s <= STAGE_COUNT; s += 1) keys.push({ world: w, stage: s });
    }
    return keys;
  };

  return { questions: QUESTIONS, check, normalise, byStage, stage, stageKeys };
});
