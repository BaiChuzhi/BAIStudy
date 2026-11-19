'use strict';

/**
 * courses/python.js — Python 编程
 *
 * 出版级长课：24 章，目标 10 万字以上（`node tools/course-stats.js python` 可核对）。
 * 结构遵循 docs/courses-content-schema.md：块只有 p/h/code/list/note/table 六种，
 * 行内标记只有 **粗**、==下划线==、`代码` 三种。
 *
 * 写作约定：
 *   - 每章先讲「为什么需要它」，再给定义，再给能跑的例子；
 *   - 例题（例 2-1 这种编号）与章末练习（练习 2-1）分开，练习答案放 note；
 *   - 代码一律 Python 3.12 语法，能直接粘进解释器。
 */

(function (root) {
  const course = {
    id: 'python',
    title: 'Python 编程',
    subtitle: '从第一条语句写到能发布的小工具',
    tagline:
      '把 Python 当成一门工程语言来学：对象模型、迭代协议、异常与类型注解各讲透，最后交付一个可测试、可安装的命令行程序。',
    level: '基础',
    icon: 'graduation',
    accent: 'jade',
    hours: 52,
    target: 100000, // 中文正文字符目标，tools/course-stats.js 用它判定是否达标
    chapters: [
      {
        id: 'py-index',
        title: '导读与全课程索引',
        lead: '先看清整门课的地图：24 章分四个阶段，每章解决一个具体问题，每章末尾都有可以立刻做的题。',
        blocks: [
          {
            t: 'p',
            text: '这门课不假设你写过代码，但假设你愿意把例子逐个敲一遍。Python 的语法很短，真正难的是三件事：==对象与名字的关系==、==迭代与惰性的边界==、==错误发生时到底谁该负责==。前八章把这三件事铺开，后面所有内容都建在上面。',
          },
          { t: 'h', text: '四个阶段' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**第 1–6 章 · 语言地基**：运行环境、对象模型、数字与字符串、容器、控制流。目标是能读懂任何一段 50 行以内的脚本。',
              '**第 7–12 章 · 组织代码**：函数、迭代器、推导式、异常、模块与包。目标是能把 300 行脚本拆成有边界的模块。',
              '**第 13–18 章 · 工程能力**：面向对象、类型注解、标准库、文件与数据格式、测试与调试。目标是写出别人敢改的代码。',
              '**第 19–24 章 · 交付**：并发、打包发布、性能、综合项目、附录。目标是把工具交到别人手上。',
            ],
          },
          { t: 'h', text: '怎么用这门课' },
          {
            t: 'p',
            text: '每章的开头是「目标」，结尾是「带走」与练习。例题编号形如 例 3-1，是可以直接运行的完整片段；练习编号形如 练习 3-1，答案放在章末的提示块里——先自己做，卡住十分钟再看答案。',
          },
          {
            t: 'note',
            tone: 'tip',
            title: '只记住一条',
            text: '看不懂一段代码时，先问「这一行之后，哪个名字指向了哪个对象」。Python 里几乎所有困惑都能靠这句话拆开。',
          },
          { t: 'h', text: '环境约定' },
          {
            t: 'p',
            text: '全书使用 Python 3.12。3.10 之后的新语法（结构化模式匹配、`X | None` 注解、`match` 语句）会明确标注，旧版本用户可以跳过那几段，不影响主线。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '确认版本与解释器路径',
            code: `import sys

print(sys.version)          # 3.12.x (main, ...) [MSC v.1940 64 bit (AMD64)]
print(sys.executable)       # 解释器绝对路径，排查「装错环境」时第一眼看这里
print(sys.platform)         # win32 / darwin / linux

# 标准库版本与解释器版本可能不同，不要用错
import sqlite3
print(sqlite3.sqlite_version)`,
          },
          { t: 'h', text: '章节索引' },
          {
            t: 'table',
            head: ['章', '标题', '这一章真正解决什么'],
            rows: [
              ['1', '导读与全课程索引', '四个阶段、章节索引、术语索引、学习方式'],
              ['2', '从零开始：安装、REPL 与第一个程序', '让代码跑起来，读懂 traceback'],
              ['3', '变量、名字与对象模型', '赋值不复制；可变与不可变'],
              ['4', '数字、布尔与精度', '浮点误差、整数除法、短路求值'],
              ['5', '字符串与文本处理', '切片、格式化、字符与字节'],
              ['6', '列表、元组与序列协议', '原地修改与新建对象的边界'],
              ['7', '字典、集合与哈希', '为什么查找是 O(1)，键为何要可哈希'],
              ['8', '控制流与循环', '`for ... else`、`match`、循环边界'],
              ['9', '函数：参数、作用域与闭包', '默认参数陷阱、LEGB、闭包捕获'],
              ['10', '迭代器与生成器', '协议、惰性、生成器表达式'],
              ['11', '推导式与函数式工具', '三种推导式、zip/enumerate/sorted'],
              ['12', '异常与上下文管理器', '在哪一层接住错误；with 的等价物'],
              ['13', '模块、包与虚拟环境', 'import 顺序、__name__、依赖锁定'],
              ['14', '类与实例', '构造器、三种方法、property'],
              ['15', '继承、组合与魔术方法', 'is-a 与 has-a、eq/hash 成对'],
              ['16', '类型注解与静态检查', 'TypedDict、Protocol、mypy'],
              ['17', '标准库巡礼', 'pathlib/datetime/json/re/collections'],
              ['18', '文件、CSV 与 JSON 实战', '编码、原子写、半截文件'],
              ['19', '测试与调试', '参数化、边界值、pdb 与日志'],
              ['20', '并发入门', 'GIL、线程/进程/协程的选择'],
              ['21', '打包与发布', 'pyproject、入口点、版本规则'],
              ['22', '性能与内存', 'timeit/profile、平方复杂度、缓存'],
              ['23', '装饰器与高阶函数', 'wraps、带参装饰器、注册表'],
              ['24', '正则表达式深入', '分组、贪婪与懒惰、替换'],
              ['25', '网络请求与 HTTP', '超时、重试、状态码语义'],
              ['26', 'SQLite 与本地持久化', '参数化、事务、迁移'],
              ['27', '命令行工具进阶', '子命令、退出码、两路输出'],
              ['28', '代码质量与团队协作', 'ruff/mypy、命名、提交信息'],
              ['29', '三种常用设计模式', '策略、工厂、观察者'],
              ['30', '综合项目：命令行单词本', '分层、仓储、间隔重复、测试'],
              ['31', '用标准库做数据分析', '流式读、描述统计、文本对齐'],
              ['32', '异步抓取与限流', '信号量、部分失败、礼貌抓取'],
              ['33', '并发进阶：队列、背压与取消', '有界队列、Event、CancelledError'],
              ['34', '序列化与数据建模', 'dataclass、类型映射、Pickle 边界'],
              ['35', '排查真实故障', '内存、卡死、变慢的定位顺序'],
              ['36', '日期、时间与时区', 'aware/naive、ZoneInfo、月末'],
              ['37', '多语言文本与编码', 'UTF-8、BOM、NFC 规范化'],
              ['38', '缓存、幂等与重试', '幂等键、乐观锁、TTL'],
              ['39', '配置与环境变量', '优先级、启动校验、密钥管理'],
              ['40', '日志与可观测性', '层级、请求 id、脱敏'],
              ['41', '读代码与重构', '三步读码、坏味道、小步重构'],
              ['42', '从脚本到服务', '健康检查、优雅停机、反向代理'],
              ['43', '附录：术语表与错误速查', '按症状查错，按术语查章'],
              ['44', '附录 B：标准库速查与学习路径', '40 个模块、内置函数、学习路线'],
              ['45', '附录 C：五十个常见陷阱与修法', '症状 → 原因 → 改法'],
              ['46', '附录 D：一小时复习卡', '十节速查 + 验收方式'],
            ],
          },
          { t: 'h', text: '术语索引' },
          {
            t: 'p',
            text: '术语按中文首字拼音排序，括号内是首次出现并给出英文原文的章节号。',
          },
          {
            t: 'table',
            head: ['术语', '一句话解释', '章'],
            rows: [
              ['闭包（closure）', '函数连同它捕获的外部变量一起形成的对象', '9'],
              ['不可变对象', '创建后内部状态不再改变，如 `int`、`str`、`tuple`', '3'],
              ['迭代器协议', '实现 `__iter__` 与 `__next__` 的对象协议', '10'],
              ['上下文管理器', '支持 `with` 语句、成对管理资源的对象', '12'],
              ['可哈希（hashable）', '有稳定的哈希值，能作为字典键', '7'],
              ['魔术方法', '以双下划线包裹、由解释器调用的方法', '15'],
              ['生成器（generator）', '用 `yield` 产出值的惰性序列', '10'],
              ['鸭子类型（duck typing）', '看行为不看类型：会叫、会走就当它是鸭子', '14'],
              ['异常链（exception chaining）', '`raise ... from ...` 保留的原始错误', '12'],
              ['虚拟环境（venv）', '一套独立的解释器与依赖目录', '13'],
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '两条贯穿全书的纪律',
            text: '第一，任何「应该没问题」的地方都写一行断言或一个测试；第二，任何「以后再优化」的地方先记下测量方法。这两条比记住语法重要得多。',
          },
          {
            t: 'list',
            items: [
              '练习 1-1：把上面「章节索引」表抄成 Markdown 表格，练习用表格整理信息。',
              '练习 1-2：写下你现在最想用 Python 自动化的三件小事，课程结束时回来对照。',
            ],
          },
        ],
        takeaways: [
          '课程分四阶段：地基、组织、工程、交付，每阶段都有可验证的产出。',
          '遇到困惑先问「哪个名字指向哪个对象」，这是本书最常用的一句话。',
          '代码必须能跑；看不懂就缩小到三行再跑一次。',
        ],
      },
      {
        id: 'py-start',
        title: '从零开始：安装、REPL 与第一个程序',
        lead: '把环境装对、把代码跑起来、把报错读懂——这三件事做完，后面的路才走得动。',
        blocks: [
          {
            t: 'p',
            text: '很多人学 Python 卡在第一步不是语法，而是「我到底装在哪、为什么命令找不到」。这一章把环境、运行方式、报错阅读一次讲完，后面不再回头。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '在 Windows / macOS / Linux 上装好 Python 3.12，并确认 `python --version` 可用；',
              '会用 REPL、脚本文件、`python -m` 三种方式运行代码；',
              '能读懂 traceback 的三段结构，定位到出错的行与调用链。',
            ],
          },
          { t: 'h', text: '安装：把解释器放对位置' },
          {
            t: 'p',
            text: 'Windows 用户从 python.org 下载安装包时，第一屏有两个勾选框，其中 ==Add python.exe to PATH== 必须勾上，否则命令行里永远找不到 `python`。macOS 自带的是 3.9 左右的旧版本，用 Homebrew 装新版本更省事。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '三个平台各一条验证命令',
            code: `# Windows（PowerShell 或 cmd）
py --version
where.exe python

# macOS / Linux
python3 --version
which python3

# 三者都该输出 3.12.x；若输出 3.9.x，说明 PATH 上还有旧版本`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '不要用「python」这个名字赌运气',
            text: '在 macOS 与多数 Linux 上，`python` 可能指向 Python 2 或根本不存在。装完先用 `python3 --version` 确认，再把惯用命令固定下来。',
          },
          { t: 'h', text: '三种运行方式' },
          {
            t: 'p',
            text: 'REPL（Read-Eval-Print Loop）是交互式解释器，输入一行执行一行，适合试验语法；脚本文件适合正式代码；`python -m 模块` 适合运行标准库或已安装的工具。三者用的是同一个解释器，行为一致。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 2-1 第一个程序：温度换算',
            code: `def celsius_to_fahrenheit(celsius: float) -> float:
    """摄氏转华氏：F = C * 9/5 + 32。"""
    return celsius * 9 / 5 + 32


if __name__ == "__main__":
    for c in (0, 20, 37, 100):
        print(f"{c:>5.1f} °C = {celsius_to_fahrenheit(c):>6.1f} °F")`,
          },
          {
            t: 'p',
            text: '运行 `python temp.py`，输出四行对齐的数字。`if __name__ == "__main__":` 这一行的作用在第十三章展开，现在只需知道：它让「被导入」和「直接运行」走不同分支。',
          },
          { t: 'h', text: '读懂 traceback' },
          {
            t: 'p',
            text: '报错信息不是噪音，而是三层信息：哪一行、哪条调用链、什么类型的错误。从上往下读，最后一行才是错误本体。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '一个故意写错的程序',
            code: `def average(values):
    return sum(values) / len(values)


scores = [90, 80, 70]
print(avedrage(scores))   # 拼写错误`,
          },
          {
            t: 'code',
            lang: 'text',
            title: '它打印出来的 traceback',
            code: `Traceback (most recent call last):
  File "demo.py", line 6, in <module>
    print(avedrage(scores))
          ^^^^^^^^^^^^^^
NameError: name 'avedrage' is not defined. Did you mean: 'average'?`,
          },
          {
            t: 'p',
            text: '最后一行是 `NameError`：这个名字从未定义。中间那段 `^^^^` 是 Python 3.11 之后的新提示，直接把出错位置标了出来。最常见的前五类错误见下表。',
          },
          {
            t: 'table',
            head: ['异常类型', '典型成因', '第一反应'],
            rows: [
              ['`NameError`', '变量名拼错，或用之前没赋值', '看拼写，看作用域'],
              ['`TypeError`', '类型不匹配，如 `"1" + 1`', '打印两边的 `type()`'],
              ['`ValueError`', '类型对但值不对，如 `int("abc")`', '检查输入来源'],
              ['`IndexError`', '下标越界', '打印长度，检查边界'],
              ['`KeyError`', '字典里没有这个键', '用 `.get()` 或先 `in` 判断'],
            ],
          },
          { t: 'h', text: '缩进是语法，不是排版' },
          {
            t: 'p',
            text: 'Python 用缩进表示代码块，同一块内缩进必须一致。混用制表符与空格会报 `TabError`；编辑器里请把 Tab 设成 4 个空格。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 2-2 缩进决定语义',
            code: `total = 0
for n in (1, 2, 3):
    total += n
    print("累加中", total)   # 每轮都打印

print("结束", total)          # 循环结束后打印一次

# 如果把第二行少缩进一级，它就会在循环外只执行一次，
# 且 total 只等于 3（最后一次赋值的中间值）`,
          },
          { t: 'h', text: '注释与文档字符串' },
          {
            t: 'p',
            text: '`#` 是行注释，写给读代码的人；函数与模块第一行的三引号字符串是文档字符串（docstring），会被 `help()` 和 `pydoc` 读取。注释解释「为什么」，代码表达「做什么」，两者不要重复。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 2-3 docstring 的两种查看方式',
            code: `def normalize(name: str) -> str:
    """去掉首尾空白并把内部连续空白压成一个空格。

    >>> normalize("  Ada   Lovelace ")
    'Ada Lovelace'
    """
    return " ".join(name.split())


print(normalize.__doc__.splitlines()[0])
help(normalize)          # 在 REPL 里更直观`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'REPL 的三个提效技巧',
            text: '`_` 表示上一个表达式的结果；`dir(obj)` 列出可用属性；`help(obj.method)` 直接看文档。查标准库不用打开浏览器。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 2-1：把例 2-1 改成从命令行参数读取温度（`python temp.py 37`），没有参数时打印用法。',
              '练习 2-2：写一个程序，故意制造 `TypeError`、`ValueError`、`IndexError` 各一次，把三段 traceback 抄下来并标注每一段的含义。',
              '练习 2-3：用 REPL 计算 `2 ** 100` 与 `2.0 ** 100`，观察结果差异并解释。',
              '练习 2-4：写函数 `minutes_to_hhmm(minutes)`，把 145 分钟转成 `2:25`，并补一个 docstring。',
              '练习 2-5：把例 2-3 的 docstring 改成 doctest 可执行的形式，并用 `python -m doctest` 跑一遍。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 2-1 参考',
            text: '`import sys` 之后读 `sys.argv[1:]`；空列表时 `print("用法: python temp.py <摄氏温度>")` 并 `sys.exit(1)`。把字符串转成 `float` 时用 `try/except ValueError` 接住非法输入，提示后退出码仍为 1。',
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 2-4 参考',
            text: '`hours, mins = divmod(minutes, 60)`，返回 `f"{hours}:{mins:02d}"`。注意 `divmod` 一次给出商与余数，比两次取整更清楚。',
          },
        ],
        takeaways: [
          '装完先验证版本与路径，别和环境问题纠缠到第三章。',
          'traceback 从下往上读：最后一行是错误类型，上面是调用链，`^^^^` 标出精确位置。',
          '缩进是语法；注释解释为什么，docstring 描述接口。',
        ],
      },
      {
        id: 'py-objects',
        title: '变量、名字与对象模型',
        lead: 'Python 的变量不是盒子，而是贴在对象上的标签。这一章讲清标签、对象与赋值的关系，后面一半的 bug 都能提前避免。',
        blocks: [
          {
            t: 'p',
            text: '在 C 里，变量是一块内存；在 Python 里，变量只是一个名字，名字指向对象。赋值不复制对象，只是把标签贴到另一个对象上。理解这一点，`a = b` 之后「改 b 为什么改到了 a」就不再神秘。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `id()`、`type()`、`is` 说清名字与对象的关系；',
              '区分可变对象与不可变对象，并知道它们对赋值、函数传参的影响；',
              '解释为什么默认参数不能写 `[]`，以及怎么改。',
            ],
          },
          { t: 'h', text: '名字、对象、引用' },
          {
            t: 'p',
            text: '每个对象都有三样东西：类型（`type`）、身份（`id`，可理解为内存地址）、值。名字只是指向对象的引用。==赋值语句从不复制对象，它只改变名字指向谁==。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 3-1 两个名字，一个对象',
            code: `a = [1, 2, 3]
b = a                 # 不是复制，是给同一个列表贴第二个标签
b.append(4)

print(a)              # [1, 2, 3, 4]
print(a is b)         # True：同一个对象
print(id(a) == id(b)) # True

c = a.copy()          # 浅拷贝，新对象
c.append(5)
print(a, c)           # [1, 2, 3, 4] [1, 2, 3, 4, 5]`,
          },
          {
            t: 'p',
            text: '如果本意是「拿一份独立的副本」，就必须显式复制：列表用 `.copy()` 或 `list(a)`，字典用 `.copy()`，嵌套结构用 `copy.deepcopy()`。',
          },
          {
            t: 'note',
            tone: 'warn',
            title: '浅拷贝只复制第一层',
            text: '`copy.copy` 对新列表里的元素仍然是引用。`[[0] * 3] * 3` 生成的九宫格里，三行其实是同一个列表——改一格，三行一起变。',
          },
          { t: 'h', text: '可变与不可变' },
          {
            t: 'p',
            text: '`int`、`float`、`str`、`tuple`、`frozenset` 是不可变对象：任何「修改」都会创建新对象。`list`、`dict`、`set`、自定义类实例默认可变。==不可变对象可以安全共享，可变对象必须明确所有权==。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 3-2 不可变对象的「修改」其实是新建',
            code: `s = "abc"
print(id(s))       # 例如 140245...
s += "d"
print(id(s))       # 变了：新建了 "abcd"，旧对象被回收

t = (1, 2, 3)
# t[0] = 9         # TypeError: 'tuple' object does not support item assignment

# 但元组里装可变对象时，内部仍然可变
box = ([1, 2], "x")
box[0].append(3)
print(box)         # ([1, 2, 3], 'x')`,
          },
          {
            t: 'p',
            text: '元组本身不可变，指它保存的引用不能替换，而不是引用指向的对象不能变。这一点常被误解。',
          },
          { t: 'h', text: '函数参数：传的是引用，不是副本' },
          {
            t: 'p',
            text: 'Python 采用「按对象引用传递」（call by object reference）。函数拿到的是对象的引用：在函数里改可变对象，调用方看得见；把形参重新赋值，只影响函数内部的名字。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 3-3 两种「修改」的不同结果',
            code: `def append_zero(items):
    items.append(0)          # 改对象：调用方可见


def rebind(items):
    items = [99]             # 只改本地名字：调用方看不到


data = [1, 2]
append_zero(data)
print(data)                  # [1, 2, 0]

rebind(data)
print(data)                  # [1, 2, 0]：没变`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '默认参数只在定义时求值一次',
            text: '`def add(item, box=[])` 里的 `[]` 在函数定义时创建一次，之后所有调用共享它。正确写法是 `box=None`，函数体里 `if box is None: box = []`。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 3-4 默认参数陷阱与修复',
            code: `def bad(item, box=[]):
    box.append(item)
    return box


print(bad(1))     # [1]
print(bad(2))     # [1, 2]  ← 期望 [2]


def good(item, box=None):
    if box is None:
        box = []
    box.append(item)
    return box


print(good(1), good(2))   # [1] [2]`,
          },
          { t: 'h', text: 'is 与 ==' },
          {
            t: 'p',
            text: '`==` 比较值，`is` 比较身份。判断「是不是同一个对象」用 `is`，判断「内容是否相等」用 `==`。唯一必须用 `is` 的场景是与 `None`、`True`、`False` 比较。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 3-5 两种相等',
            code: `a = [1, 2]
b = [1, 2]

print(a == b)     # True：内容相同
print(a is b)     # False：两个对象

x = None
print(x is None)  # 推荐写法
print(x == None)  # 能跑，但风格检查会提示`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '小整数与短字符串的缓存',
            text: 'CPython 会缓存 -5 到 256 的整数和部分短字符串，所以 `a = 256; b = 256; a is b` 可能为 True。这是实现细节，==永远不要依赖它==。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 3-1：解释 `a = [1, 2]; b = a; b += [3]` 与 `b = b + [3]` 的区别，并各写一段验证代码。',
              '练习 3-2：写函数 `add_all(target, values)`，把 values 中每个元素加到 target 里，要求 target 必须是列表，否则抛 `TypeError`。',
              '练习 3-3：修复这段代码的默认参数问题：`def log(msg, history={}): history[msg] = 1; return history`。',
              '练习 3-4：`x = (1, [2, 3]); x[1].append(4)` 会报错吗？先写出你的判断，再运行验证。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 3-4 参考',
            text: '不会报错，结果是 `(1, [2, 3, 4])`。元组不可变指它保存的引用不可替换，`x[1]` 指向的列表本身仍可变。',
          },
        ],
        takeaways: [
          '赋值只改名字指向，不复制对象；需要独立副本要显式复制。',
          '可变对象在函数内部被修改，调用方看得见；重新赋值则不会。',
          '默认参数只在定义时求值一次，可变默认值一律用 `None` 代替。',
        ],
      },
      {
        id: 'py-numbers',
        title: '数字、布尔与精度',
        lead: '0.1 + 0.2 不等于 0.3 不是 Python 的错，是二进制浮点的定义。这一章把数字的边界讲清楚，避免在金额与统计上翻车。',
        blocks: [
          {
            t: 'p',
            text: 'Python 的 `int` 是任意精度的，`float` 是 IEEE-754 双精度，`bool` 是 `int` 的子类。三种类型各有各的坑：整数不会溢出但会变慢，浮点有舍入误差，布尔参与运算时是 0 和 1。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '解释 `0.1 + 0.2 != 0.3`，并知道什么场景必须换成 `Decimal`；',
              '分清 `/`、`//`、`%` 在负数上的行为；',
              '用短路求值与真值规则写出更短的判断。',
            ],
          },
          { t: 'h', text: '整数：没有上限，但有代价' },
          {
            t: 'p',
            text: 'Python 3 的 `int` 不区分长短整型，`2 ** 1000` 直接算得出来。代价是超出机器字长后，运算变成多字长算法，比定长整数慢。==日常业务几乎不需要担心，循环里做大数乘法才需要==。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 4-1 大整数与进制',
            code: `print(2 ** 100)            # 1267650600228229401496703205376
print(len(str(2 ** 100)))  # 31 位

print(0b1010, 0o17, 0xFF)  # 10 15 255：二、八、十六进制字面量
print(bin(10), oct(15), hex(255))

# 下划线只是可读性分隔符，不参与运算
budget = 1_000_000
print(budget == 1000000)   # True`,
          },
          { t: 'h', text: '浮点数：二进制表示带来的误差' },
          {
            t: 'p',
            text: '十进制小数 0.1 在二进制里是无限循环小数，存进 53 位尾数时被截断。两个被截断的数相加，误差就露出来了。这不是精度不够，而是==表示法本身无法精确表达==。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 4-2 误差是怎么来的',
            code: `print(0.1 + 0.2)                 # 0.30000000000000004
print(0.1 + 0.2 == 0.3)          # False

from decimal import Decimal
print(Decimal("0.1") + Decimal("0.2"))       # 0.3
print(Decimal("0.1") + Decimal("0.2") == Decimal("0.3"))  # True

# 比较浮点要用容差，而不是等号
import math
print(math.isclose(0.1 + 0.2, 0.3))          # True`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '金额永远不要用 float',
            text: '`0.1 + 0.2` 的误差在累加几万笔之后会变成可见的差额。金额用 `Decimal` 并以「分」为单位的整数存储，或直接用整数分运算，是唯一稳妥的做法。',
          },
          { t: 'h', text: '除法与取余：负数上的方向' },
          {
            t: 'p',
            text: '`/` 永远返回浮点；`//` 是向下取整（floor），不是向零取整；`%` 的结果符号跟随除数。这三条决定了负数场景下 `divmod` 的结果。',
          },
          {
            t: 'table',
            head: ['表达式', '结果', '说明'],
            rows: [
              ['`7 / 2`', '3.5', '真除法，总是 float'],
              ['`7 // 2`', '3', '向下取整'],
              ['`-7 // 2`', '-4', '向负无穷取整，不是 -3'],
              ['`7 % 3`', '1', '余数'],
              ['`-7 % 3`', '2', '符号跟随除数'],
              ['`divmod(-7, 3)`', '(-3, 2)', '商与余数满足 `q*3 + r == -7`'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 4-3 用 divmod 做时间换算',
            code: `def split_duration(seconds: int) -> str:
    minutes, sec = divmod(seconds, 60)
    hours, minutes = divmod(minutes, 60)
    return f"{hours:02d}:{minutes:02d}:{sec:02d}"


print(split_duration(3725))   # 01:02:05
print(split_duration(59))     # 00:00:59`,
          },
          { t: 'h', text: '布尔与真值' },
          {
            t: 'p',
            text: '`bool` 是 `int` 的子类，`True == 1`。任何对象在条件里都会被求值为真或假：空容器、0、`None`、空字符串为假，其余为真。短路求值让 `a and b` 在 a 为假时直接返回 a，不计算 b。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 4-4 短路求值与默认值',
            code: `name = ""
display = name or "匿名用户"      # 空字符串为假，取右边
print(display)

count = 0
print(count or 10)                # 10：注意 0 也会被当成假

# and 返回的是操作数本身，不是 True/False
print([] and "x")                 # []
print([1] and "x")                # x

# 显式判空比依赖真值更清楚
if count is not None:
    pass`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`and` / `or` 返回操作数',
            text: '`x = value or default` 只在「假值都该被替换」时安全。如果 0 或空字符串是合法值，就必须写 `default if value is None else value`。',
          },
          { t: 'h', text: '位运算与二进制' },
          {
            t: 'p',
            text: '`&`、`|`、`^`、`~`、`<<`、`>>` 作用在整数的二进制位上。权限位、标志位、哈希函数里会用到，日常业务很少需要。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 4-5 用位运算表示权限',
            code: `READ, WRITE, EXEC = 0b001, 0b010, 0b100

role = READ | WRITE          # 0b011
print(role & READ)           # 1：有读权限
print(bool(role & EXEC))     # False

role |= EXEC                 # 追加执行权限
role &= ~WRITE               # 移除写权限
print(bin(role))             # 0b101`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '别用位运算做「聪明的」布尔判断',
            text: '`if flags & 4:` 在 flags 是负数或非整数时行为不直观。可读性优先，位运算留给真正的位级数据。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 4-1：写函数 `money_sum(values)`，接收以「分」为单位的整数列表，返回元字符串，要求不出现浮点。',
              '练习 4-2：计算 `-9 % 5` 与 `-9 // 5`，先用纸笔算，再运行验证。',
              '练习 4-3：写 `is_close(a, b, tol=1e-9)`，不调用 `math.isclose`，并用三组数测试。',
              '练习 4-4：用位运算实现「角色权限」的增删查三个函数。',
              '练习 4-5：解释为什么 `0.1 * 3 == 0.3` 为 False，而 `0.25 * 3 == 0.75` 为 True。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 4-5 参考',
            text: '0.1 与 0.3 都无法用有限位二进制精确表示，乘 3 之后的舍入结果与 0.3 的字面量不相等；0.25 与 0.75 是 2 的负幂组合，可以精确表示。',
          },
        ],
        takeaways: [
          'float 是二进制近似值，金额与精确比较一律用 Decimal 或整数分。',
          '`//` 向下取整、`%` 符号跟随除数，负数的行为与直觉不同。',
          '`and`/`or` 返回操作数本身；0 与空串是假值，用它做默认值要当心。',
        ],
      },
      {
        id: 'py-strings',
        title: '字符串与文本处理',
        lead: '文本是大多数程序真正的输入输出。切片、格式化、编码三件事讲透，处理日志与用户输入就不再靠猜。',
        blocks: [
          {
            t: 'p',
            text: '`str` 是不可变的 Unicode 序列。不可变意味着每次「修改」都产生新字符串，循环里大量拼接会退化成平方复杂度——这是新手最常见的性能坑。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '熟练使用索引、切片与负索引，写出不越界的取子串代码；',
              '用 f-string 完成对齐、补零、千分位与调试输出；',
              '分清「字符数」与「字节数」，知道什么时候必须显式指定 UTF-8。',
            ],
          },
          { t: 'h', text: '索引与切片' },
          {
            t: 'p',
            text: '下标从 0 开始，负数从末尾倒数。切片 `s[start:stop:step]` 取左闭右开区间，任何一端越界都不会报错，这一点与索引访问不同。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 5-1 切片不会越界',
            code: `s = "python"
print(s[0], s[-1])        # p n
print(s[1:4])             # yth
print(s[:3], s[3:])       # pyt hon
print(s[::-1])            # nohtyp：反转
print(s[::2])             # pto

print(s[99:100])          # 空字符串，不报错
# print(s[99])            # IndexError`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '切片返回新对象',
            text: '`s[:]` 是浅拷贝，对字符串来说内容不变但对象是新的。切片的复杂度是 O(k)，k 是结果长度；在大文本上频繁切片要留意。',
          },
          { t: 'h', text: '常用方法与它们的返回值' },
          {
            t: 'p',
            text: '字符串方法都返回新字符串，不会原地修改。判断类方法（`startswith`、`isalpha`）返回布尔；清洗类方法（`strip`、`replace`）返回新串；拆分类方法返回列表。',
          },
          {
            t: 'table',
            head: ['方法', '作用', '注意'],
            rows: [
              ['`strip()`', '去掉两端空白（可指定字符集）', '不会去掉中间的空白'],
              ['`split(sep)`', '按分隔符拆分，默认按任意空白', '连续空白会被合并'],
              ['`join(seq)`', '用当前串连接序列', '序列元素必须都是 `str`'],
              ['`replace(a, b, n)`', '替换，最多 n 次', '返回新串'],
              ['`startswith` / `endswith`', '前后缀判断', '可传元组匹配多种'],
              ['`find` / `index`', '查找位置', '`find` 找不到返回 -1，`index` 抛异常'],
              ['`casefold()`', '大小写折叠', '比 `lower()` 更适合比较'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 5-2 清洗一行日志',
            code: `line = "  ERROR  2026-11-19  disk full  "

level, date, message = line.strip().split(None, 2)
print(level, date, message)      # ERROR 2026-11-19 disk full

print(message.startswith(("disk", "cpu")))   # True
print("-".join(["a", "b", "c"]))             # a-b-c

# 频繁拼接用 join，不要用 +=
parts = [str(i) for i in range(5)]
print("".join(parts))            # 01234`,
          },
          { t: 'h', text: 'f-string：格式化一次学完' },
          {
            t: 'p',
            text: 'f-string 在花括号里直接写表达式，冒号后面是格式说明符：宽度、对齐、精度、类型。调试时在表达式后加 `=` 可以同时打印表达式与值。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 5-3 常用格式说明符',
            code: `name, score = "Ada", 0.8734

print(f"{name}: {score:.1%}")        # Ada: 87.3%
print(f"{1234567:,}")                # 1,234,567
print(f"{42:05d}")                   # 00042
print(f"{'left':<8}|{'right':>8}|")  # 左对齐 / 右对齐
print(f"{score=}")                   # score=0.8734：调试写法

from datetime import date
print(f"{date(2026, 11, 19):%Y/%m/%d}")   # 2026/11/19`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '不要在 f-string 里调用有副作用的东西',
            text: '`f"{pop()}"` 会真的弹出元素。格式化应当是只读操作，有副作用的调用先算出来存进变量。',
          },
          { t: 'h', text: '字符数与字节数' },
          {
            t: 'p',
            text: 'Python 3 的 `str` 是 Unicode 码点序列，`len("中文")` 是 2。写入文件或网络传输时要编码成字节，默认编码是 UTF-8；==读写文件务必显式写 `encoding="utf-8"`==，否则 Windows 上会按 GBK 打开，中文直接报错。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 5-4 str 与 bytes 的边界',
            code: `text = "中文abc"
print(len(text))                 # 5 个字符
data = text.encode("utf-8")
print(len(data))                 # 9 个字节：3+3+1+1+1

print(data.decode("utf-8"))      # 中文abc
print(text.encode("utf-8").hex())  # e4b8ade69687616263

# 错误处理：遇到无法解码的字节
print(b"\\xff".decode("utf-8", errors="replace"))   # �`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '比较字符串前先归一化',
            text: '用户输入的全角空格、不同 Unicode 形式的 `é` 都会让 `==` 失败。用 `unicodedata.normalize("NFC", s)` 与 `casefold()` 做规范化比较。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 5-1：写 `truncate(text, limit)`，超过 limit 时截断并加 `…`，要求不把中文字符切开。',
              '练习 5-2：把 `"2026-11-19"` 转成 `"2026年11月19日"`，不用字符串切片硬编码位置。',
              '练习 5-3：统计一段文本里每个单词出现次数（忽略大小写与标点），输出前三个。',
              '练习 5-4：解释 `len("汉")` 与 `len("汉".encode())` 的结果差异。',
              '练习 5-5：写函数判断字符串是否为回文，忽略空格与大小写。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 5-4 参考',
            text: '`len("汉")` 是 1（一个码点），`len("汉".encode())` 是 3（UTF-8 三个字节）。字符数与字节数不是一个概念，接口限制通常按字节算。',
          },
        ],
        takeaways: [
          '切片左闭右开且不越界报错，反转用 `[::-1]`。',
          'f-string 的格式说明符能解决对齐、精度、千分位、日期格式。',
          '`str` 是字符序列，字节是编码后的结果；文件读写显式指定 UTF-8。',
        ],
      },
      {
        id: 'py-sequences',
        title: '列表、元组与序列协议',
        lead: '列表是最常用的容器，也是最容易因为别名与切片赋值出错的地方。这一章把「原地修改」与「新建对象」分清。',
        blocks: [
          {
            t: 'p',
            text: '`list` 可变、`tuple` 不可变，两者共享同一套序列协议：索引、切片、`len`、`in`、迭代。理解协议比记方法重要——任何实现了协议的对象，都能用同一套写法处理。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '区分 `append`、`extend`、`+`、`+=` 的语义与复杂度；',
              '用 `sort(key=...)` 写出稳定、可读的排序；',
              '解释嵌套列表的别名陷阱，并写出正确的二维初始化。',
            ],
          },
          { t: 'h', text: '增删改与复杂度' },
          {
            t: 'p',
            text: '列表底层是动态数组：尾部追加是平摊 O(1)，头部插入是 O(n)，中间删除也是 O(n)。知道这一点，就不会在循环里对列表做 `pop(0)`。',
          },
          {
            t: 'table',
            head: ['操作', '写法', '复杂度'],
            rows: [
              ['尾部追加', '`lst.append(x)`', 'O(1) 平摊'],
              ['合并另一个列表', '`lst.extend(other)`', 'O(k)'],
              ['任意位置插入', '`lst.insert(i, x)`', 'O(n)'],
              ['按值删除', '`lst.remove(x)`', 'O(n)'],
              ['尾部弹出', '`lst.pop()`', 'O(1)'],
              ['头部弹出', '`lst.pop(0)`', 'O(n)，改用 `collections.deque`'],
              ['判断存在', '`x in lst`', 'O(n)，频繁查改用集合'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 6-1 append 与 extend 的区别',
            code: `a = [1, 2]
a.append([3, 4])
print(a)          # [1, 2, [3, 4]]：把列表当成一个元素

b = [1, 2]
b.extend([3, 4])
print(b)          # [1, 2, 3, 4]：逐个加入

c = [1, 2]
c += [3, 4]       # 等价于 extend，原地修改
print(c, id(c) == id(c))`,
          },
          { t: 'h', text: '排序：key 与稳定性' },
          {
            t: 'p',
            text: '`list.sort()` 原地排序并返回 `None`；`sorted()` 返回新列表。两者都稳定：相等元素的相对顺序不变。用 `key` 指定排序依据，避免写比较函数。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 6-2 多关键字排序',
            code: `people = [
    {"name": "Ada", "age": 36},
    {"name": "Bob", "age": 25},
    {"name": "Cara", "age": 36},
]

by_age = sorted(people, key=lambda p: p["age"])          # 稳定
print([p["name"] for p in by_age])                       # Bob Ada Cara

by_age_then_name = sorted(people, key=lambda p: (p["age"], p["name"]))
print([p["name"] for p in by_age_then_name])             # Bob Ada Cara

words = ["banana", "Apple", "cherry"]
print(sorted(words, key=str.casefold))                   # 忽略大小写`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`sort()` 返回 None',
            text: '`x = lst.sort()` 会让 x 变成 `None`。要新列表用 `sorted(lst)`，要原地排就别接返回值。',
          },
          { t: 'h', text: '切片赋值与别名陷阱' },
          {
            t: 'p',
            text: '切片赋值能一次替换一段，长度可以不同，这是列表独有的能力。二维列表初始化必须用推导式，`[[0] * 3] * 3` 只会得到三行指向同一列表的引用。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 6-3 切片赋值与二维初始化',
            code: `lst = [1, 2, 3, 4, 5]
lst[1:3] = ["a", "b", "c"]
print(lst)                 # [1, 'a', 'b', 'c', 4, 5]

lst[1:4] = []              # 删除一段
print(lst)                 # [1, 4, 5]

grid_bad = [[0] * 3] * 3
grid_bad[0][0] = 1
print(grid_bad)            # 三行都变了

grid = [[0] * 3 for _ in range(3)]
grid[0][0] = 1
print(grid)                # 只有第一行变`,
          },
          { t: 'h', text: '元组：不可变的序列' },
          {
            t: 'p',
            text: '元组常用来表示「一条记录」或「多个返回值」。它可以解包，可以作为字典键（元素都可哈希时），比列表更省内存。单元素元组必须写逗号：`(1,)`。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 6-4 解包与命名',
            code: `point = (3, 5)
x, y = point
print(x, y)                 # 3 5

first, *rest = (1, 2, 3, 4)
print(first, rest)          # 1 [2, 3, 4]

def min_max(values):
    return min(values), max(values)

low, high = min_max([3, 1, 4, 1, 5])
print(low, high)            # 1 5

print((1,))                 # 单元素元组
print(type((1)))            # int：少写逗号就变成整数`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '序列协议的三个方法',
            text: '`__len__`、`__getitem__`、`__contains__` 决定了 `len()`、`[]` 与 `in` 的行为。自定义类实现它们，就能直接放进 `for` 循环。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 6-1：写 `dedupe(seq)`，去掉重复元素并保持首次出现的顺序，要求 O(n)。',
              '练习 6-2：把 3×4 矩阵转置成 4×3，用推导式实现，不用 NumPy。',
              '练习 6-3：给定学生分数列表，返回前三名（允许并列），说明排序稳定性在这里的作用。',
              '练习 6-4：解释为什么在 10 万个元素的列表上循环 `pop(0)` 会非常慢，给出替代方案。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 6-1 参考',
            text: '用 `seen = set()` 配合列表推导：`out = []; for x in seq: if x not in seen: seen.add(x); out.append(x)`。要求元素可哈希；不可哈希时退化为 `x not in out`。',
          },
        ],
        takeaways: [
          '尾部操作便宜、头部操作昂贵；频繁头部进出用 `deque`。',
          '`sort()` 原地且返回 `None`，`sorted()` 返回新列表，两者都稳定。',
          '二维结构用推导式创建，`[[0]*n]*m` 只会得到 m 个别名。',
        ],
      },
      {
        id: 'py-dicts',
        title: '字典、集合与哈希',
        lead: '字典是 Python 里最重要的数据结构：模块、类、JSON、配置全靠它。理解哈希，才知道键为什么不能是列表。',
        blocks: [
          {
            t: 'p',
            text: '`dict` 是键值映射，`set` 是只有键没有值的字典。两者都基于哈希表，平均查找 O(1)。代价是键必须可哈希：不可变且哈希值稳定。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `get`、`setdefault`、`defaultdict` 三种方式处理缺失键；',
              '解释为什么列表不能当键，而元组可以；',
              '用集合完成去重、交并差，并知道它不保序。',
            ],
          },
          { t: 'h', text: '基本操作与缺失键' },
          {
            t: 'p',
            text: '`d[key]` 在键不存在时抛 `KeyError`，这是有意为之：静默返回 `None` 会把错误推迟到更远的地方。确实允许缺失时，用 `get` 显式给默认值。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 7-1 三种取默认值的方式',
            code: `counts = {"apple": 2}

print(counts.get("apple", 0))     # 2
print(counts.get("pear", 0))      # 0

# setdefault：键不存在时写入并返回默认值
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
            title: '`d[k] += 1` 在键不存在时抛 KeyError',
            text: '计数场景要么先 `d[k] = d.get(k, 0) + 1`，要么直接用 `defaultdict(int)`，要么用 `collections.Counter`。',
          },
          { t: 'h', text: '哈希：键为什么必须可哈希' },
          {
            t: 'p',
            text: '哈希表用 `hash(key)` 决定存放位置。如果键的内容变了，哈希值也跟着变，之前存的位置就找不回来了。所以==可变对象不能当键==；元组可以，前提是它的每个元素都可哈希。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 7-2 可哈希与不可哈希',
            code: `print(hash("abc") == hash("abc"))     # True：相同内容相同哈希
print(hash((1, 2)) == hash((1, 2)))   # True

try:
    hash([1, 2])
except TypeError as err:
    print("列表不可哈希:", err)

# 元组里含列表也不行
try:
    hash((1, [2]))
except TypeError as err:
    print("嵌套可变也不行:", err)`,
          },
          { t: 'h', text: '遍历、合并与顺序' },
          {
            t: 'p',
            text: '字典自 3.7 起保证插入顺序。遍历时不要修改字典大小，否则抛 `RuntimeError`；需要边遍历边改，先复制键列表或用推导式生成新字典。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 7-3 合并与过滤',
            code: `a = {"x": 1, "y": 2}
b = {"y": 20, "z": 30}

merged = {**a, **b}          # 后面的覆盖前面的
print(merged)                # {'x': 1, 'y': 20, 'z': 30}

print(a | b)                 # 3.9+ 同样语义，运算符写法

prices = {"tea": 12, "coffee": 28, "water": 3}
cheap = {k: v for k, v in prices.items() if v < 20}
print(cheap)                 # {'tea': 12, 'water': 3}

for key, value in prices.items():
    print(key, value)`,
          },
          { t: 'h', text: '集合：去重与集合运算' },
          {
            t: 'p',
            text: '集合不保序、不允许重复，查找 O(1)。它最适合「判断是否见过」与「求交并差」。需要保序去重时，用 `dict.fromkeys`。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 7-4 集合运算与保序去重',
            code: `a = {1, 2, 3}
b = {3, 4}

print(a | b)      # 并集 {1, 2, 3, 4}
print(a & b)      # 交集 {3}
print(a - b)      # 差集 {1, 2}
print(a ^ b)      # 对称差 {1, 2, 4}

# 保序去重：字典的键天然唯一且有序
words = ["b", "a", "b", "c"]
print(list(dict.fromkeys(words)))   # ['b', 'a', 'c']`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '`in` 的复杂度差异',
            text: '`x in list` 是 O(n)，`x in set` 与 `x in dict` 是 O(1)。在循环里做存在性判断，先把它变成集合。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 7-1：统计一段文本的词频，输出出现次数最多的三个词及其次数。',
              '练习 7-2：给定两个列表，返回只在第一个里出现的元素（保持原顺序）。',
              '练习 7-3：解释 `d = {}; d[[1]] = 1` 会报什么错，为什么。',
              '练习 7-4：写 `group_by(items, key_fn)`，把元素按键分组，返回 `dict[str, list]`。',
              '练习 7-5：用集合判断两个字符串是否为变位词（字母重排）。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 7-5 参考',
            text: '忽略大小写与空格后，比较两个字符串的 `sorted(...)` 结果是否相等，或比较 `Counter` 是否相等。前者 O(n log n)，后者 O(n)。',
          },
        ],
        takeaways: [
          '缺失键用 `get` / `setdefault` / `defaultdict` 处理，别用 `try` 兜底正常流程。',
          '键必须可哈希：不可变且内容稳定，列表不行、元组可以。',
          '集合适合去重与集合运算；需要保序去重用 `dict.fromkeys`。',
        ],
      },
      {
        id: 'py-flow',
        title: '控制流与循环',
        lead: '条件与循环人人会写，但 `for ... else`、`while ... else`、`break` 与 `return` 的区别，决定了代码是否少一层标志变量。',
        blocks: [
          {
            t: 'p',
            text: 'Python 没有 `switch`（3.10 起有 `match`），条件用 `if/elif/else`；循环用 `for` 迭代可迭代对象，`while` 处理「不知道跑多少次」的场景。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `for ... else` 替代「找到没有」的标志变量；',
              '知道 `range` 的边界与步长，不写越界循环；',
              '用 `match` 处理多分支结构（3.10+）。',
            ],
          },
          { t: 'h', text: 'if 的写法与真值' },
          {
            t: 'p',
            text: '条件表达式的值会被隐式转成布尔：空容器、0、`None`、空串为假。`is None` 与 `== 0` 不能混用，前者判身份，后者判值。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 8-1 条件表达式与链式比较',
            code: `score = 87

if 90 <= score <= 100:
    grade = "A"
elif 80 <= score < 90:
    grade = "B"
else:
    grade = "C"

print(grade)                       # B

# 条件表达式（三元）
label = "pass" if score >= 60 else "fail"
print(label)

# 注意：0 与 False 在条件里等价，但语义不同
count = 0
print(bool(count), count == 0, count is None)   # False True False`,
          },
          { t: 'h', text: 'for 与 range' },
          {
            t: 'p',
            text: '`range(stop)` 从 0 到 stop-1；`range(start, stop, step)` 左闭右开。`range` 是惰性序列，不会真的生成列表，`10 ** 9` 也不会撑爆内存。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 8-2 遍历的四种常见形态',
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
            title: '不要在循环里修改被遍历的列表',
            text: '删除元素会让索引错位，漏掉后面的元素。要过滤就生成新列表（推导式），要原地删就倒序遍历或收集后统一删除。',
          },
          { t: 'h', text: 'break、continue 与 else' },
          {
            t: 'p',
            text: '`else` 属于循环而不是 `if`：循环正常结束（没有被 `break` 打断）时执行。它天然表达「找遍了也没找到」，省掉一个 `found` 标志。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 8-3 for-else 找质数',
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
          { t: 'h', text: 'while 与退出条件' },
          {
            t: 'p',
            text: '`while` 适合「条件满足就一直做」。写之前先想清楚三件事：初始状态、循环不变式、退出条件。缺一个就会写出死循环。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 8-4 猜数字的骨架（不读输入）',
            code: `def guess_loop(secret: int, guesses: list[int]) -> int:
    """返回猜中用了多少次；guesses 为空则返回 -1。"""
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
          { t: 'h', text: 'match：多分支结构' },
          {
            t: 'p',
            text: '3.10 引入的 `match` 不是简单的 `switch`：它做模式匹配，可以解构元组、字典、类实例，并带守卫条件。分支从上到下匹配，第一个命中即执行。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 8-5 用 match 解析命令',
            code: `def handle(command: tuple) -> str:
    match command:
        case ("add", item):
            return f"添加 {item}"
        case ("remove", item) if item:
            return f"删除 {item}"
        case ("list",):
            return "列出全部"
        case _:
            return "未知命令"


print(handle(("add", "牛奶")))     # 添加 牛奶
print(handle(("list",)))          # 列出全部`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`case _` 是兜底',
            text: '没有 `_` 分支时，所有模式都不匹配会静默跳过整个 `match`，容易埋 bug。习惯性写上兜底分支。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 8-1：用 `for ... else` 判断列表里是否存在负数，不用标志变量。',
              '练习 8-2：打印 1 到 100 中能被 3 整除但不能被 5 整除的数。',
              '练习 8-3：用 `while` 实现「不断除以 2 直到小于 1」，返回除了几次。',
              '练习 8-4：用 `match` 实现一个简易计算器，支持 `("+", 1, 2)` 这种命令元组。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 8-4 参考',
            text: '`case ("+", a, b)` 这类模式可直接解构；除零要单独处理 `case ("/", a, 0)` 并返回错误提示，其余除法走 `case ("/", a, b)`。',
          },
        ],
        takeaways: [
          '`for ... else` 表达「没被 break 打断」，比标志变量清楚。',
          '`range` 左闭右开且惰性；遍历时不要改动被遍历的列表。',
          '`match` 是模式匹配，记得写 `case _` 兜底。',
        ],
      },
      {
        id: 'py-functions',
        title: '函数：参数、作用域与闭包',
        lead: '函数是代码的第一道边界。参数怎么传、名字在哪找、闭包捕获了什么，这三件事决定了函数是否可复用。',
        blocks: [
          {
            t: 'p',
            text: 'Python 的函数是一等对象：可以赋值给名字、当参数传、当返回值。`def` 只是把函数对象绑定到一个名字上，与 `x = 1` 没有本质区别。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '分清位置参数、关键字参数、`*args` 与 `**kwargs`；',
              '用 `global`/`nonlocal` 之外的更好办法处理状态；',
              '写出正确的闭包，并知道循环变量延迟绑定陷阱。',
            ],
          },
          { t: 'h', text: '参数的四种形态' },
          {
            t: 'p',
            text: '调用时按位置或关键字传参；定义时可以用 `/` 标记仅位置参数、`*` 标记仅关键字参数。它们让接口更难被误用。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 9-1 参数形态一览',
            code: `def connect(host, port, /, *, timeout=3.0, retries=2):
    return f"{host}:{port} timeout={timeout} retries={retries}"


print(connect("localhost", 5432))
print(connect("localhost", 5432, timeout=1.0))

# connect(host="x", port=1)   # TypeError：host/port 仅限位置
# connect("x", 1, 5)          # TypeError：timeout 仅限关键字`,
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 9-2 可变参数与解包',
            code: `def report(title, *lines, **options):
    print(title)
    for line in lines:
        print(" -", line)
    print("options:", options)


report("构建结果", "编译通过", "测试通过", strict=True)

args = ("a", "b")
report("打包", *args)`,
          },
          { t: 'h', text: '作用域：LEGB' },
          {
            t: 'p',
            text: '名字查找顺序是 Local → Enclosing → Global → Builtins。函数内赋值会让名字变成局部变量，这正是 `UnboundLocalError` 的来源：读之前先赋值，但赋值让它成了局部的。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 9-3 UnboundLocalError 的成因',
            code: `counter = 0


def broken():
    print(counter)     # UnboundLocalError
    counter += 1       # 这一行让 counter 变成局部变量


def fixed():
    global counter
    counter += 1

fixed()
print(counter)         # 1`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '少用 global',
            text: '把状态装进对象或通过参数传递，比 `global` 更好测试。确实需要一个可变的外部容器时，改容器比重新绑定名字更安全。',
          },
          { t: 'h', text: '闭包与延迟绑定' },
          {
            t: 'p',
            text: '内层函数引用外层变量，外层返回内层函数，就形成了闭包。闭包捕获的是变量本身而不是当时的值，所以循环里创建的函数会全部看到循环结束后的值。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 9-4 循环里的闭包陷阱',
            code: `def make_bad():
    funcs = []
    for i in range(3):
        funcs.append(lambda: i)
    return funcs


print([f() for f in make_bad()])     # [2, 2, 2]


def make_good():
    funcs = []
    for i in range(3):
        funcs.append(lambda i=i: i)  # 默认参数在定义时求值
    return funcs


print([f() for f in make_good()])    # [0, 1, 2]`,
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 9-5 用 nonlocal 维护计数器',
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
          { t: 'h', text: '纯函数与副作用' },
          {
            t: 'p',
            text: '同样的输入总得到同样的输出、且不修改外部状态，这样的函数最好测。把「计算」与「打印/写文件」分开，是让代码可测试的最便宜的手段。',
          },
          {
            t: 'note',
            tone: 'key',
            title: '返回值优于打印',
            text: '函数里 `print` 的结果没法被断言、没法被复用。让函数返回数据，由调用方决定打印还是写库。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 9-1：写 `clamp(value, low=0, high=100)`，要求 low/high 可省略但必须能按关键字传。',
              '练习 9-2：写 `compose(f, g)`，返回 `lambda x: f(g(x))`，并用它组合两个函数。',
              '练习 9-3：解释例 9-3 中 `broken()` 为什么在 `print` 那一行就报错。',
              '练习 9-4：写一个闭包实现「只允许调用三次」的函数，第四次返回 None。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 9-4 参考',
            text: '外层 `count = 0`，内层 `nonlocal count; count += 1; if count > 3: return None`。注意判断顺序，先把计数加一再判断会少一次有效调用。',
          },
        ],
        takeaways: [
          '`*` 之后的参数只能按关键字传，接口更难被误用。',
          '函数内赋值会让名字成为局部变量，`UnboundLocalError` 多由此而来。',
          '闭包捕获变量而非值；循环里建函数用默认参数固定当前值。',
        ],
      },
      {
        id: 'py-iterators',
        title: '迭代器与生成器',
        lead: 'for 循环背后是协议，不是语法糖。理解 __iter__ 与 __next__，才能明白「惰性」省下的到底是什么。',
        blocks: [
          {
            t: 'p',
            text: '可迭代对象（iterable）能交出迭代器；迭代器（iterator）能一次次交出下一个值，并在结束时抛 `StopIteration`。`for` 只是把这两步做完了。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '分清可迭代对象与迭代器，知道为什么列表可以反复遍历、生成器不行；',
              '用 `yield` 写生成器，理解「暂停与恢复」；',
              '用生成器表达式处理大文件，避免一次性读进内存。',
            ],
          },
          { t: 'h', text: '协议：两步走' },
          {
            t: 'p',
            text: '`iter(obj)` 调用 `obj.__iter__()` 拿到迭代器；`next(it)` 调用 `it.__next__()` 取下一个值。列表的 `__iter__` 每次返回一个新的迭代器，所以列表能反复遍历；生成器自己就是迭代器，取完就空了。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 10-1 手写一个迭代器',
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
            title: '迭代器只能用一次',
            text: '`it = iter([1, 2])` 之后，第一次 `list(it)` 得到 `[1, 2]`，第二次得到 `[]`。要重复用，就重新取一个迭代器，或把结果存进列表。',
          },
          { t: 'h', text: '生成器：把 return 换成 yield' },
          {
            t: 'p',
            text: '函数体里出现 `yield`，调用它就不再执行函数，而是返回一个生成器。每次 `next` 从上次暂停的地方继续，局部变量保持原样——这比「一次性算完再返回列表」省内存得多。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 10-2 惰性读取大文件',
            code: `def read_errors(path: str):
    with open(path, encoding="utf-8") as handle:
        for line in handle:              # 逐行读，不整文件入内存
            if "ERROR" in line:
                yield line.rstrip("\\n")


# 消费端可以随时停下，不会读完整份日志
for index, line in enumerate(read_errors("app.log")):
    print(index, line)
    if index >= 2:
        break`,
          },
          {
            t: 'p',
            text: '生成器是惰性的：不调用 `next` 就一行都不执行。这也意味着函数体里的异常要等到取值时才抛，调试时容易误判「函数没跑」。',
          },
          { t: 'h', text: '生成器表达式' },
          {
            t: 'p',
            text: '把列表推导式的方括号换成圆括号就是生成器表达式。它不建列表，适合直接传给 `sum`、`any`、`max` 这类消费者。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 10-3 三种写法的内存差别',
            code: `values = range(1_000_000)

total_list = sum([n * n for n in values])   # 先建 100 万个元素的列表
total_gen = sum(n * n for n in values)      # 边算边加，不建列表
print(total_list == total_gen)              # True

# any / all 在生成器上会短路
print(any(n > 10 for n in [1, 5, 20, 30]))  # True，遇到 20 就停`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '无限序列也能用',
            text: '`itertools.count()` 是无限生成器，配合 `islice` 或 `for` + `break` 才安全；直接 `list(count())` 会把内存吃光。',
          },
          { t: 'h', text: 'yield from 与管道' },
          {
            t: 'p',
            text: '`yield from iterable` 把一个可迭代对象的值原样转发出去，省掉一层循环。多个生成器可以串成流水线，每一段只做一件事。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 10-4 三段式流水线',
            code: `def lines(path):
    with open(path, encoding="utf-8") as handle:
        yield from handle


def non_empty(rows):
    for row in rows:
        if row.strip():
            yield row.rstrip("\\n")


def with_index(rows):
    for index, row in enumerate(rows, start=1):
        yield index, row


# 组装：读文件 -> 去空行 -> 编号
pipeline = with_index(non_empty(lines("notes.txt")))
print(next(pipeline))`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '生成器不能回退',
            text: '没有 `previous()`。需要回看或随机访问，就把数据落进列表；只有「顺序消费一次」才适合生成器。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 10-1：写生成器 `fib()` 无限产出斐波那契数，用 `islice` 取前 10 个。',
              '练习 10-2：写 `chunks(iterable, size)`，把任意可迭代对象切成固定大小的列表。',
              '练习 10-3：解释为什么 `print(list(zip(*matrix)))` 能转置矩阵，`zip` 在这里做了什么。',
              '练习 10-4：用生成器实现「读取 CSV 并过滤某列大于阈值」的流水线。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 10-2 参考',
            text: '维护一个临时列表，累积到 size 就 `yield` 并清空；循环结束后若还有剩余再 `yield` 一次。注意不要漏掉最后一块。',
          },
        ],
        takeaways: [
          '`for` 是 `iter()` + `next()` + 捕获 `StopIteration` 的语法包装。',
          '生成器惰性、单次、省内存；需要重复遍历就重新创建。',
          '生成器表达式传给 `sum/any/all` 可以省下一整个列表。',
        ],
      },
      {
        id: 'py-comprehensions',
        title: '推导式与函数式工具',
        lead: '推导式不是炫技：它把「建一个容器」的意图压缩成一行，前提是这一行仍然读得懂。',
        blocks: [
          {
            t: 'p',
            text: '列表、字典、集合都有推导式，语法结构一致：`[表达式 for 变量 in 可迭代 if 条件]`。生成器表达式只是把方括号换成圆括号。超过两层的嵌套，通常该写成普通循环。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '写单层与带条件的推导式，并知道什么时候不该写；',
              '用 `zip`、`enumerate`、`sorted` 的 key 解决配对与排序；',
              '分清 `map/filter` 与推导式的取舍。',
            ],
          },
          { t: 'h', text: '三种推导式' },
          {
            t: 'code',
            lang: 'python',
            title: '例 11-1 列表、字典、集合',
            code: `numbers = [1, 2, 3, 4, 5, 6]

squares = [n * n for n in numbers]
evens = [n for n in numbers if n % 2 == 0]
labels = {n: ("偶" if n % 2 == 0 else "奇") for n in numbers}
unique_mod = {n % 3 for n in numbers}

print(squares)      # [1, 4, 9, 16, 25, 36]
print(evens)        # [2, 4, 6]
print(labels[3])    # 奇
print(unique_mod)   # {0, 1, 2}`,
          },
          {
            t: 'p',
            text: '带 `if ... else` 的表达式要放在 `for` 前面，充当「值」；过滤条件的 `if` 放在 `for` 后面。位置写反语义完全不同。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 11-2 条件表达式与过滤的区别',
            code: `numbers = [1, 2, 3, 4]

# 过滤：只保留偶数，长度变短
print([n for n in numbers if n % 2 == 0])        # [2, 4]

# 映射：每个元素都保留，值被替换
print([n if n % 2 == 0 else 0 for n in numbers]) # [0, 2, 0, 4]`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '嵌套推导式的可读性红线',
            text: '两层以上、或带多个 `if` 的推导式，读起来像正则。写成普通循环并给中间变量起名，维护成本更低。',
          },
          { t: 'h', text: 'zip、enumerate 与排序键' },
          {
            t: 'p',
            text: '`zip` 把多个序列按位置配对，长度取最短；`enumerate` 给每个元素编号；`sorted(key=...)` 用函数决定排序依据。这三件套能覆盖大多数「整理数据」的需求。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 11-3 配对、编号与排序',
            code: `names = ["Ada", "Bob", "Cara"]
scores = [92, 78, 88]

pairs = list(zip(names, scores))
print(pairs)                              # [('Ada', 92), ('Bob', 78), ('Cara', 88)]

for rank, (name, score) in enumerate(sorted(pairs, key=lambda p: -p[1]), start=1):
    print(rank, name, score)              # 1 Ada 92 / 2 Cara 88 / 3 Bob 78

matrix = [[1, 2, 3], [4, 5, 6]]
print([list(col) for col in zip(*matrix)])   # [[1, 4], [2, 5], [3, 6]]`,
          },
          { t: 'h', text: 'map / filter 还要不要用' },
          {
            t: 'p',
            text: '`map(f, xs)` 与 `[f(x) for x in xs]` 等价，`filter` 与带条件的推导式等价。已有具名函数时 `map` 更短；需要条件或表达式时推导式更清楚。==团队内选一种，别混着写==。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 11-4 两种写法的取舍',
            code: `words = ["  apple ", " Banana", "cherry  "]

cleaned = list(map(str.strip, words))          # 已有函数，map 更直接
long_words = [w for w in cleaned if len(w) > 5]  # 有条件，推导式更清楚

print(cleaned)
print(long_words)`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'any / all 是隐式循环',
            text: '`any(x > 0 for x in xs)` 比手写循环加标志变量短得多，而且短路：一旦确定结果就停止迭代。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 11-1：用一行推导式把 `["a", "bb", "ccc"]` 转成 `[1, 2, 3]`（长度）。',
              '练习 11-2：给定学生字典列表，用推导式取出所有及格的姓名，按分数降序。',
              '练习 11-3：用 `zip` 实现两个列表的「点积」。',
              '练习 11-4：把一段两层嵌套的推导式改写成带中间变量的循环，比较可读性。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 11-3 参考',
            text: '`sum(a * b for a, b in zip(xs, ys))`。用生成器表达式而不是列表，省一次中间列表分配。',
          },
        ],
        takeaways: [
          '推导式里 `if` 在前是「换值」，在后是「过滤」。',
          '`zip` 按最短截断，配合 `zip(*matrix)` 可转置。',
          '团队统一用推导式或 map/filter 其中一种，别混用。',
        ],
      },
      {
        id: 'py-errors',
        title: '异常与上下文管理器',
        lead: '错误不是要「避免」的意外，而是接口的一部分。这一章讲清楚在哪一层接住它，以及 with 帮你关掉了什么。',
        blocks: [
          {
            t: 'p',
            text: '异常向上传播，直到有人接住。接得太早会吞掉上下文，接得太晚会丢掉「出错时该做什么」。判断标准是：这一层有没有能力处理它，没有就让它走。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `try/except/else/finally` 写出结构清晰的错误处理；',
              '自定义异常并保留原始异常链；',
              '用 `with` 管理文件、锁、连接，知道它等价于什么。',
            ],
          },
          { t: 'h', text: '四个子句各管什么' },
          {
            t: 'p',
            text: '`try` 放可能失败的代码；`except` 只接你认识的异常；`else` 在没有异常时执行；`finally` 无论如何都执行。把「成功路径」写进 `else`，可以让 `try` 块尽量短。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 12-1 完整结构',
            code: `def parse_age(text: str) -> int:
    try:
        value = int(text)
    except ValueError as err:
        raise ValueError(f"年龄必须是整数，收到 {text!r}") from err

    if not 0 <= value <= 150:
        raise ValueError(f"年龄超出范围: {value}")
    return value


for raw in ("18", "abc", "200"):
    try:
        print(raw, "->", parse_age(raw))
    except ValueError as err:
        print("跳过:", err)`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '不要裸写 except:',
            text: '`except:` 会连 `KeyboardInterrupt` 与 `SystemExit` 一起吞掉。至少写 `except Exception`，最好是具体异常类型。',
          },
          { t: 'h', text: '异常链：别丢掉原因' },
          {
            t: 'p',
            text: '`raise ... from err` 保留原始异常，traceback 会同时显示「直接原因」与「根本原因」。`from None` 则显式切断链条，用于把底层细节换成对外语义。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 12-2 两种链式写法',
            code: `class StorageError(Exception):
    """存储层错误：对外只暴露这一个类型。"""


def load_config(path: str) -> dict:
    import json

    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle)
    except FileNotFoundError as err:
        raise StorageError(f"配置文件不存在: {path}") from err
    except json.JSONDecodeError as err:
        raise StorageError(f"配置文件格式错误: {path}") from err`,
          },
          {
            t: 'p',
            text: '上层只需捕获 `StorageError`，不必知道底层是文件还是 JSON。这就是「按层定义异常」的价值。',
          },
          { t: 'h', text: 'with：成对操作的语法' },
          {
            t: 'p',
            text: '`with` 调用对象的 `__enter__`，退出时保证调用 `__exit__`，异常也不例外。文件、锁、数据库连接、临时目录都应该这样用。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 12-3 自定义上下文管理器',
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


with timed("读取"):
    total = sum(range(100_000))
print(total)`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: 'contextlib.suppress',
            text: '只忽略特定异常时，`with contextlib.suppress(FileNotFoundError):` 比 `try/except/pass` 更短，也更明确。',
          },
          { t: 'h', text: '该在哪一层接' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**最靠近失败处**：能加信息就加信息，然后重新抛出（`from err`）。',
              '**业务边界**：把技术异常翻译成领域异常，屏蔽实现细节。',
              '**程序入口**：打印友好信息、记日志、决定退出码。',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 12-4 入口处的兜底',
            code: `import sys
import logging


def main() -> int:
    try:
        run()
    except StorageError as err:
        logging.error("存储不可用: %s", err)
        return 2
    except Exception:
        logging.exception("未预期的错误")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())`,
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 12-1：写 `safe_div(a, b)`，除数为 0 时返回 None，其余情况返回商，不许用裸 except。',
              '练习 12-2：自定义 `ValidationError`，在解析用户输入时统一抛出，并保留原始异常。',
              '练习 12-3：用 `@contextmanager` 写一个「进入时创建临时目录、退出时删除」的工具。',
              '练习 12-4：说明 `finally` 里有 `return` 会发生什么。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 12-4 参考',
            text: '`finally` 里的 `return` 会覆盖 `try` 里的返回值，并吞掉正在传播的异常。这是明确的坏味道，静态检查通常会警告。',
          },
        ],
        takeaways: [
          '`try` 块只包可能失败的那几行，成功路径放 `else`。',
          '`raise ... from err` 保留根因；按层定义异常，上层只认领域异常。',
          '`with` 保证成对操作；文件、锁、连接一律用它。',
        ],
      },
      {
        id: 'py-modules',
        title: '模块、包与虚拟环境',
        lead: '代码一过三百行，就该分文件。这一章讲清 import 的查找顺序、__name__ 的作用，以及为什么每个项目都要有自己的虚拟环境。',
        blocks: [
          {
            t: 'p',
            text: '模块是一个 `.py` 文件，包是带 `__init__.py` 的目录（命名空间包可以没有，但初学阶段按有来处理）。`import` 做的事是：找到文件、执行一次、把结果缓存进 `sys.modules`。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '解释 `import` 的查找顺序与「只执行一次」的含义；',
              '用 `if __name__ == "__main__"` 区分脚本与库；',
              '独立虚拟环境里安装依赖，并锁定版本。',
            ],
          },
          { t: 'h', text: '查找顺序' },
          {
            t: 'p',
            text: '先看 `sys.modules` 缓存，再按 `sys.path` 顺序找：脚本所在目录、`PYTHONPATH`、标准库、`site-packages`。==同名模块谁在路径前面谁生效==，这也是「装了包却导入到旧版本」的常见原因。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 13-1 看清 sys.path',
            code: `import sys
import json

for entry in sys.path[:5]:
    print(entry)

print(json.__file__)          # 实际加载的文件位置
print("json" in sys.modules)  # True：第一次 import 后就缓存了`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '不要把自己的文件命名成 json.py',
            text: '脚本目录在 `sys.path` 最前面，一个 `json.py` 会遮蔽标准库，报错信息还会非常离奇。',
          },
          { t: 'h', text: '脚本还是模块' },
          {
            t: 'p',
            text: '`__name__` 在「直接运行」时是 `"__main__"`，被导入时是模块名。把「只有直接运行才该执行」的代码放进 `if __name__ == "__main__":`，文件就同时是脚本和可导入的库。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 13-2 一个文件两种身份',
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
          { t: 'h', text: '包的组织' },
          {
            t: 'p',
            text: '按功能分层：`app/api`、`app/services`、`app/repo`。`__init__.py` 只做「导出公共接口」，不要把业务逻辑写进去——它会在导入时执行。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '一个可维护的目录',
            code: `myapp/
├── pyproject.toml
├── src/myapp/
│   ├── __init__.py        # 只导出 __version__ 之类
│   ├── cli.py             # 入口
│   ├── services/stock.py  # 业务
│   └── repo/sqlite.py     # 存储
└── tests/test_stock.py`,
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 13-3 导入的两种写法',
            code: `# 明确来源，读代码时不用猜
from myapp.services.stock import add_item

# 别名只用于「名字太长」或「避免冲突」
import numpy as np

# 不要用 from module import *：污染命名空间，静态检查也失效`,
          },
          { t: 'h', text: '虚拟环境与依赖' },
          {
            t: 'p',
            text: '虚拟环境是一套独立的解释器链接与 `site-packages`，让项目之间的依赖互不干扰。装了依赖却不锁版本，等于把「下次能不能跑」交给运气。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 13-4 从零到可复现',
            code: `python -m venv .venv
# Windows
.venv\\Scripts\\activate
# macOS / Linux
source .venv/bin/activate

pip install requests==2.32.3
pip freeze > requirements.txt

# 换一台机器
pip install -r requirements.txt`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '把 .venv 写进 .gitignore',
            text: '虚拟环境是「可再生」的产物，不该进仓库。仓库里只留 `requirements.txt` 或 `pyproject.toml`。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 13-1：把第 11 章的练习代码拆成两个模块：`stats.py` 与 `main.py`，用 `if __name__` 保护入口。',
              '练习 13-2：创建虚拟环境，安装 `requests`，打印它的 `__file__` 确认来自 `.venv`。',
              '练习 13-3：解释为什么 `from math import *` 之后 `math.sqrt` 会报错。',
              '练习 13-4：写一个包 `wordkit`，包含 `clean.py` 与 `count.py`，并在 `__init__.py` 里只导出两个函数。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 13-3 参考',
            text: '`import *` 只把 `math` 里的名字（`sqrt`、`pi` 等）搬进当前命名空间，并没有绑定 `math` 这个名字，所以 `math.sqrt` 找不到。',
          },
        ],
        takeaways: [
          '`import` 先查缓存，再按 `sys.path` 找；同名文件会遮蔽标准库。',
          '`if __name__ == "__main__"` 让一个文件同时是脚本与库。',
          '每个项目一个虚拟环境，依赖必须锁版本。',
        ],
      },
      {
        id: 'py-classes',
        title: '类与实例',
        lead: '类不是「必须用」的东西，而是当一组数据与一组操作总是同时出现时，把边界画清楚的手段。',
        blocks: [
          {
            t: 'p',
            text: '类定义了一种对象：有哪些属性、能做什么。实例是这份定义的具体化。`self` 就是「当前这个实例」，它不是关键字，只是约定俗成的第一个参数名。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '写构造器、实例方法、类方法与静态方法，知道各自该用哪个；',
              '用 `@property` 把校验放进属性访问里；',
              '分清类属性与实例属性，避免可变类属性被所有实例共享。',
            ],
          },
          { t: 'h', text: '最小可用的类' },
          {
            t: 'code',
            lang: 'python',
            title: '例 14-1 一个带校验的账户',
            code: `class Account:
    def __init__(self, owner: str, balance: int = 0):
        if balance < 0:
            raise ValueError("初始余额不能为负")
        self.owner = owner
        self.balance = balance

    def deposit(self, amount: int) -> None:
        if amount <= 0:
            raise ValueError("存款必须为正")
        self.balance += amount

    def withdraw(self, amount: int) -> None:
        if amount > self.balance:
            raise ValueError("余额不足")
        self.balance -= amount


acc = Account("Ada", 100)
acc.deposit(50)
acc.withdraw(30)
print(acc.balance)      # 120`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '不变量写在 __init__ 里',
            text: '「余额不能为负」「金额必须为正」这类规则，在构造器与每个修改方法里守住，对象就永远处于合法状态。这比事后到处检查可靠。',
          },
          { t: 'h', text: '三种方法' },
          {
            t: 'p',
            text: '实例方法第一个参数是 `self`；类方法用 `@classmethod`、第一个参数是 `cls`，常用于「另一种构造方式」；静态方法用 `@staticmethod`，不碰实例也不碰类，只是挂在类上的普通函数。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 14-2 三种方法的分工',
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
          { t: 'h', text: 'property：把校验藏进属性' },
          {
            t: 'p',
            text: '直接暴露 `self.balance` 意味着任何代码都能写负数。用 `@property` 提供只读视图、用 setter 做校验，调用方仍然写 `acc.balance`，接口不变。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 14-3 只读属性与 setter',
            code: `class Circle:
    def __init__(self, radius: float):
        self._radius = 0
        self.radius = radius          # 走 setter 校验

    @property
    def radius(self) -> float:
        return self._radius

    @radius.setter
    def radius(self, value: float) -> None:
        if value <= 0:
            raise ValueError("半径必须为正")
        self._radius = value

    @property
    def area(self) -> float:          # 只读派生属性
        return 3.14159 * self._radius ** 2


c = Circle(2)
print(round(c.area, 2))     # 12.57
# c.area = 1                # AttributeError：没有 setter`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '类属性上的可变对象是共享的',
            text: '`class A: items = []` 里所有实例共用同一个列表。实例级状态必须在 `__init__` 里赋值。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 14-4 共享类属性的坑',
            code: `class Bad:
    tags = []


a, b = Bad(), Bad()
a.tags.append("x")
print(b.tags)        # ['x']：两个实例共用一个列表


class Good:
    def __init__(self):
        self.tags = []


c, d = Good(), Good()
c.tags.append("x")
print(d.tags)        # []`,
          },
          { t: 'h', text: '什么时候该写类' },
          {
            t: 'list',
            items: [
              '一组数据 + 一组操作，且需要维护不变量（余额、连接、状态机）；',
              '需要多态：同一接口、多种实现；',
              '需要生命周期：打开/关闭、连接池、缓存。',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '能用函数解决就别上类',
            text: '一个只装数据、没有任何方法的类，等同于字典；一个只有一个方法的类，等同于函数。类应该带来「约束」或「复用」，否则只是多一层缩进。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 14-1：写 `BankAccount`，要求余额只读、存款取款校验、提供 `history` 列表记录每笔操作。',
              '练习 14-2：写 `Duration` 类，支持 `Duration.from_seconds(3725)` 与 `str()` 输出 `01:02:05`。',
              '练习 14-3：解释为什么 `Circle.area` 用 property 比 `get_area()` 更好。',
              '练习 14-4：给例 14-1 加一个 `transfer(other, amount)` 方法，要求失败时两边余额都不变。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 14-4 参考',
            text: '先校验金额与余额，再一次性扣加；任一校验失败就抛异常，此时还没有任何修改。跨对象操作要「先检查、后修改」，不要边改边校验。',
          },
        ],
        takeaways: [
          '不变量在构造器与修改方法里守住，对象就不会进入非法状态。',
          '类方法做「另一种构造」，静态方法放与实例无关的工具函数。',
          '可变类属性会被所有实例共享，实例状态一律在 `__init__` 里建。',
        ],
      },
      {
        id: 'py-inheritance',
        title: '继承、组合与魔术方法',
        lead: '继承是耦合最紧的复用方式。这一章给出一条判断线：什么时候继承，什么时候只是「有一个」。',
        blocks: [
          {
            t: 'p',
            text: '继承表达「是一个（is-a）」，组合表达「有一个（has-a）」。前者要求子类能替换父类而不破坏调用方（里氏替换），后者只是把另一个对象当零件用。多数时候，组合更安全。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '写出正确的继承与 `super()` 调用；',
              '用组合替代「为了复用而继承」的错误设计；',
              '实现 `__repr__`、`__eq__`、`__hash__`、`__len__` 等常用魔术方法。',
            ],
          },
          { t: 'h', text: '继承与方法解析顺序' },
          {
            t: 'p',
            text: '子类自动获得父类的属性与方法，可用 `super()` 调用父类实现。多继承时按 MRO（方法解析顺序）查找，`ClassName.mro()` 可以看到顺序。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 15-1 模板方法：父类定流程，子类填细节',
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
          { t: 'h', text: '组合：把零件装进去' },
          {
            t: 'p',
            text: '当两个类之间不是「是一个」的关系时，用组合。它没有 MRO、没有父类耦合，替换实现只需要换一个对象。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 15-2 用组合代替继承',
            code: `class ConsoleWriter:
    def write(self, line: str) -> None:
        print(line)


class Service:
    def __init__(self, writer):
        self.writer = writer          # 依赖注入：换实现不用改 Service

    def run(self):
        self.writer.write("开始")
        self.writer.write("结束")


Service(ConsoleWriter()).run()`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '判断线',
            text: '子类是否需要父类的**全部**契约？能替换父类出现在任何位置吗？两个答案都是「是」才用继承，否则用组合。',
          },
          { t: 'h', text: '常用魔术方法' },
          {
            t: 'table',
            head: ['方法', '触发时机', '要点'],
            rows: [
              ['`__repr__`', '`repr(x)`、调试器、容器打印', '面向开发者，尽量能重建对象'],
              ['`__str__`', '`str(x)`、`print`', '面向用户，缺省回退到 `__repr__`'],
              ['`__eq__`', '`==`', '定义后 `__hash__` 会被置空，需要显式实现'],
              ['`__hash__`', '`hash(x)`、放进 set/dict', '相等对象必须有相同哈希'],
              ['`__len__`', '`len(x)`', '返回非负整数'],
              ['`__getitem__`', '`x[i]`、迭代回退', '越界抛 `IndexError`'],
              ['`__enter__/__exit__`', '`with x:`', '成对释放资源'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 15-3 值对象：eq 与 hash 成对',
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


print({Point(1, 2), Point(1, 2)})   # 只有一个元素`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '定义了 __eq__ 却忘了 __hash__',
            text: '此时实例不可哈希，放进 set 或当字典键会抛 `TypeError`。要么两个都实现，要么把类声明为不可变值对象。',
          },
          { t: 'h', text: 'dataclass：少写样板' },
          {
            t: 'p',
            text: '`@dataclass` 根据字段注解生成 `__init__`、`__repr__`、`__eq__`；`frozen=True` 还能生成 `__hash__` 并禁止赋值。它适合「主要是数据」的类。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 15-4 dataclass 版本',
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


deck = Deck("英语")
deck.add(Card("serendipity", "偶然的美好"))
print(deck)`,
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 15-1：用继承实现 `Shape` → `Circle` / `Rect`，各自实现 `area()`，并写一个对列表求总面积的函数。',
              '练习 15-2：把练习 15-1 改成组合：`Shape` 只持有「面积计算器」对象，比较两种设计的差异。',
              '练习 15-3：给 `Card` 加 `__post_init__`，校验 front/back 非空。',
              '练习 15-4：解释 `isinstance(other, Point)` 不成立时为什么返回 `NotImplemented` 而不是 `False`。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 15-4 参考',
            text: '返回 `NotImplemented` 会让 Python 尝试对方的 `__eq__`（可能支持与自定义类型比较）；直接返回 `False` 会切断这条协商路径。',
          },
        ],
        takeaways: [
          '继承表达 is-a 且要求可替换；其余场景优先组合。',
          '`__eq__` 与 `__hash__` 必须成对；值对象用 `frozen dataclass` 最省事。',
          '模板方法用父类定流程、子类填细节，比复制粘贴更可控。',
        ],
      },
      {
        id: 'py-typing',
        title: '类型注解与静态检查',
        lead: '注解在运行时几乎不产生开销，它换来的是：编辑器能补全、CI 能提前拦住一半的低级错误。',
        blocks: [
          {
            t: 'p',
            text: 'Python 是动态类型语言，注解只是元数据，解释器不检查。真正检查的是静态工具（mypy、pyright）。注解的最大价值不是「文档」，而是让工具在提交前发现「这里可能传了 None」。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '给函数与容器写出准确的注解，包括 `Optional`、`Union`、`Callable`；',
              '用 `TypedDict` 描述字典结构，用 `Protocol` 描述鸭子类型；',
              '知道什么时候该放宽注解，而不是用 `Any` 糊过去。',
            ],
          },
          { t: 'h', text: '基本写法' },
          {
            t: 'code',
            lang: 'python',
            title: '例 16-1 常用注解',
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
            text: '`int | None` 是 3.10 起的写法，等价于 `Optional[int]`。返回 `None` 表示「可能没有」，调用方必须处理，这比悄悄返回 -1 更明确。',
          },
          { t: 'h', text: '结构化数据' },
          {
            t: 'p',
            text: '普通 `dict` 的类型太宽。`TypedDict` 能描述「有哪些键、值是什么类型」，静态检查会检查键名拼写——这是 JSON 处理里最常见的错误来源。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 16-2 TypedDict 拦住键名拼写',
            code: `from typing import TypedDict


class CardRow(TypedDict):
    front: str
    back: str
    ease: float


def render(row: CardRow) -> str:
    return f"{row['front']} -> {row['back']}"


item: CardRow = {"front": "hi", "back": "你好", "ease": 2.5}
print(render(item))
# render({"front": "hi", "back": "你好"})  # 静态检查报缺字段`,
          },
          { t: 'h', text: 'Protocol：不继承也能匹配' },
          {
            t: 'p',
            text: '`Protocol` 描述「只要具备这些方法，就算这个类型」。它把鸭子类型写成了可检查的契约，不必为了类型而强行继承。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 16-3 用 Protocol 描述可写入对象',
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
            title: 'Any 会让检查失效',
            text: '`Any` 与未注解的参数等价：任何操作都放行。偶尔用于对接无类型的第三方库，但不要出现在业务函数签名里。',
          },
          { t: 'h', text: '在 CI 里跑一次' },
          {
            t: 'code',
            lang: 'text',
            title: '例 16-4 最小配置',
            code: `# pyproject.toml
[tool.mypy]
python_version = "3.12"
warn_unused_ignores = true
disallow_untyped_defs = true
check_untyped_defs = true

# 命令行
mypy src/`,
          },
          {
            t: 'p',
            text: '`disallow_untyped_defs` 会强制新代码写注解。老项目可以先只对新增目录开启，逐步推进，避免一次性几千条报错把人劝退。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 16-1：给第 14 章的 `Account` 全部方法补注解，并用 mypy 检查。',
              '练习 16-2：写 `pick(items: list[dict], key: str) -> list`，用 TypedDict 描述输入。',
              '练习 16-3：用 Protocol 描述「可迭代且可 len」的对象，写出一个只接受这类参数的函数。',
              '练习 16-4：解释为什么 `list[int]` 不能写成 `list[int] | None` 的默认参数 `[]`。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 16-4 参考',
            text: '默认值 `[]` 是可变对象，会被所有调用共享（第三章的坑）；应写 `items: list[int] | None = None`，函数体里再 `items = items or []`。',
          },
        ],
        takeaways: [
          '注解是给工具与编辑器看的，运行时不做检查，但能提前拦住 None 与键名错误。',
          '`TypedDict` 描述字典、`Protocol` 描述行为，比 `Any` 有信息量得多。',
          'CI 里跑 mypy/pyright，才叫「有类型」。',
        ],
      },
      {
        id: 'py-stdlib',
        title: '标准库巡礼',
        lead: '标准库是 Python 最被低估的部分：路径、时间、JSON、正则、计数，这些都不需要装包。',
        blocks: [
          {
            t: 'p',
            text: '这一章挑五个高频模块：`pathlib`、`datetime`、`json`、`re`、`collections`。每个都只讲最常用的几个接口，够写日常工具。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `pathlib` 替代字符串拼路径；',
              '正确处理带时区的时间，不做「本地时间加减」；',
              '用 `Counter`、`defaultdict`、`deque` 简化计数与队列。',
            ],
          },
          { t: 'h', text: 'pathlib：路径是对象' },
          {
            t: 'code',
            lang: 'python',
            title: '例 17-1 读目录与拼路径',
            code: `from pathlib import Path

root = Path("data")
root.mkdir(parents=True, exist_ok=True)

report = root / "report.txt"          # 用 / 拼接，跨平台
report.write_text("hello\\n", encoding="utf-8")

print(report.exists(), report.suffix, report.stem)
for path in sorted(root.glob("*.txt")):
    print(path.name, path.stat().st_size)`,
          },
          { t: 'h', text: 'datetime：带时区才算时间' },
          {
            t: 'code',
            lang: 'python',
            title: '例 17-2 时区与格式化',
            code: `from datetime import datetime, timedelta, timezone

now = datetime.now(timezone.utc)
print(now.isoformat(timespec="seconds"))

local = now.astimezone()               # 转本地时区
print(local.strftime("%Y-%m-%d %H:%M"))

deadline = now + timedelta(days=7)
print((deadline - now).total_seconds())`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'naive 时间是个陷阱',
            text: '不带时区的 `datetime` 无法比较、无法跨时区换算。存储一律用 UTC 带时区，展示时再转本地。',
          },
          { t: 'h', text: 'json 与 re' },
          {
            t: 'code',
            lang: 'python',
            title: '例 17-3 序列化与正则提取',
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
            text: '正则里 `group(0)` 是整段匹配，`group(1..n)` 是括号捕获。命名分组 `(?P<date>...)` 能让后续代码更好读。',
          },
          { t: 'h', text: 'collections 三件套' },
          {
            t: 'code',
            lang: 'python',
            title: '例 17-4 计数、默认值与双端队列',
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
            title: 'deque 的头部操作是 O(1)',
            text: '`list.pop(0)` 是 O(n)，`deque.popleft()` 是 O(1)。做队列、滑动窗口时用它。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 17-1：用 `pathlib` 统计某目录下 `.py` 文件的总行数。',
              '练习 17-2：写函数把「本地时间字符串」转成 UTC ISO 字符串，要求带时区。',
              '练习 17-3：用 `Counter` 找出字符串中出现次数最多的字符（忽略空格）。',
              '练习 17-4：用 `re` 提取一段文本里所有邮箱，并去重。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 17-2 参考',
            text: '`datetime.strptime(s, fmt).astimezone()` 先补上本地时区，再 `.astimezone(timezone.utc).isoformat()`。不要直接 `replace(tzinfo=None)`。',
          },
        ],
        takeaways: [
          '路径用 `pathlib`，不要字符串拼接。',
          '时间一律带时区，存 UTC、展示转本地。',
          '`Counter` 计数、`defaultdict` 分组、`deque` 做队列。',
        ],
      },
      {
        id: 'py-files',
        title: '文件、CSV 与 JSON 实战',
        lead: '读写文件看起来简单，出问题的地方却很集中：编码、换行、半截文件、覆盖写坏。这一章把它们逐个堵住。',
        blocks: [
          {
            t: 'p',
            text: '文本文件写入不是原子的：进程在写到一半时崩溃，磁盘上就是半份数据。重要的数据要先写临时文件，再原子替换。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `with` + 显式编码读写文本，不靠平台默认值；',
              '用 `csv` 模块处理引号与逗号，而不是 `split(",")`；',
              '用临时文件 + `os.replace` 实现原子写。',
            ],
          },
          { t: 'h', text: '读写的基本盘' },
          {
            t: 'code',
            lang: 'python',
            title: '例 18-1 读、写、追加',
            code: `from pathlib import Path

path = Path("notes.txt")
path.write_text("第一行\\n第二行\\n", encoding="utf-8")

with path.open("a", encoding="utf-8") as handle:
    handle.write("追加一行\\n")

with path.open(encoding="utf-8") as handle:
    for number, line in enumerate(handle, start=1):
        print(number, line.rstrip("\\n"))`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '换行符不要自己拼',
            text: 'Windows 上是 `\\r\\n`，其他平台是 `\\n`。文本模式打开时 Python 会做转换，所以写 `"\\n"` 就够；只有在处理二进制或协议时才需要关心。',
          },
          { t: 'h', text: 'CSV：别用 split' },
          {
            t: 'p',
            text: '逗号分隔文件里字段本身可能含逗号、引号、换行。`split(",")` 立刻失效。`csv` 模块处理引号转义与方言，`DictReader` 还能按键取值。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 18-2 写与读',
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
            title: '`newline=""` 不是可选项',
            text: '不传它，Windows 上会多出空行。官方文档明确要求：用 csv 模块时显式传 `newline=""`。',
          },
          { t: 'h', text: 'JSON：结构与容错' },
          {
            t: 'code',
            lang: 'python',
            title: '例 18-3 读写与容错',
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
        raise ValueError(f"{path} 不是合法 JSON: {err}") from err


print(load_state(Path("state.json"))["version"])`,
          },
          { t: 'h', text: '原子写：先临时，再替换' },
          {
            t: 'p',
            text: '写入时先写同目录下的临时文件，`flush` + `fsync` 之后用 `os.replace` 覆盖目标。`os.replace` 在同一文件系统内是原子的——要么是旧文件，要么是新文件，不会被读到一半。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 18-4 可恢复的写文件',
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
            title: '备份环也是这个思路',
            text: '本项目保存存档时保留三代备份，正是「临时文件 + 校验 + 轮换」的组合：任何一次写入失败，都还能退回到上一份完整数据。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 18-1：读一个 CSV，按某列排序后写到另一个文件，要求保留表头。',
              '练习 18-2：实现 `tail(path, n)`，返回文件最后 n 行，不许一次性读入整个文件。',
              '练习 18-3：把例 18-4 改成 `atomic_write_json(path, obj)`，并在写入前做一次 `json.dumps` 校验。',
              '练习 18-4：解释为什么 `open(path, "w")` 直接覆盖会有数据丢失风险。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 18-2 参考',
            text: '用 `collections.deque(maxlen=n)` 逐行塞入，读完后转成列表。内存占用是 O(n)，与文件大小无关。',
          },
        ],
        takeaways: [
          '文本读写一律显式 `encoding="utf-8"`；csv 模块必须传 `newline=""`。',
          'CSV 用 csv 模块，JSON 用 json 模块，不要手工解析。',
          '重要写入走「临时文件 + fsync + os.replace」。',
        ],
      },
      {
        id: 'py-testing',
        title: '测试与调试',
        lead: '测试不是「证明自己对」，而是「在改动时立刻知道哪里错了」。这一章写最小可用的测试与最快的定位手段。',
        blocks: [
          {
            t: 'p',
            text: '一个测试就是「给定输入、调用、断言输出」。它要快、要独立、要能重复跑。三层结构（单元、集成、端到端）里，数量最多的应该是单元测试。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 pytest 写参数化测试，覆盖边界值；',
              '用 `pdb` 与日志把「出错的那一瞬」固定下来；',
              '知道什么该测、什么不必测。',
            ],
          },
          { t: 'h', text: '第一个测试' },
          {
            t: 'code',
            lang: 'python',
            title: '例 19-1 被测函数与测试',
            code: `# calc.py
def split_evenly(total: int, parts: int) -> list[int]:
    if parts <= 0:
        raise ValueError("parts 必须为正")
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
            text: '`pytest` 自动发现 `test_*.py` 与 `test_*` 函数。断言失败时它会打印两侧的实际值，比 `unittest` 的 `assertEqual` 更直观。',
          },
          { t: 'h', text: '参数化：一张表覆盖多组输入' },
          {
            t: 'code',
            lang: 'python',
            title: '例 19-2 边界值表',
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
            title: '测试的四个必测点',
            text: '正常值、边界值（0、1、最大）、非法输入、以及「已知曾经出过 bug 的输入」。第四条最有价值——它是回归测试。',
          },
          { t: 'h', text: '调试：先缩小范围' },
          {
            t: 'p',
            text: '出错时先问三个问题：哪一行、什么输入、期望是什么。`print` 能解决一半问题；`breakpoint()` 能在现场停下来检查变量；日志适合「偶发且不能复现」。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 19-3 pdb 的五个命令',
            code: `def buggy(items):
    total = 0
    for item in items:
        breakpoint()          # 程序在这里暂停
        total += item["score"]
    return total


# 进入调试后：
# p total          打印变量
# n                下一行
# s                进入函数
# l                看附近代码
# c                继续执行`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '日志带上上下文',
            text: '`logging.info("load %s rows from %s", len(rows), path)` 比 `print("ok")` 有用得多。参数化写法还能避免无谓的字符串拼接开销。',
          },
          { t: 'h', text: '什么不必测' },
          {
            t: 'list',
            items: [
              '语言本身的行为（`len([]) == 0`）；',
              '第三方库的内部实现；',
              '纯展示的 HTML 结构（用截图或端到端测试兜住）。',
            ],
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 19-1：给第 14 章的 `Account` 写四个测试：正常存取、余额不足、金额为负、初始余额为负。',
              '练习 19-2：用参数化覆盖 `split_evenly` 的 0 与负数情况。',
              '练习 19-3：故意写一个死循环，用 `breakpoint()` 之外的另一种方式（超时/日志）定位。',
              '练习 19-4：解释为什么测试里不应该依赖「当前时间」与「随机数」。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 19-4 参考',
            text: '时间与随机数让测试不可重复：同一个断言今天过、明天挂。把它们作为参数注入，或在测试里固定（freeze time / 固定种子）。',
          },
        ],
        takeaways: [
          '测试是「输入 → 调用 → 断言」；参数化让一张表覆盖多组边界。',
          '先缩小范围再调试：哪一行、什么输入、期望什么。',
          '最该补的测试是「曾经出过 bug 的那条输入」。',
        ],
      },
      {
        id: 'py-concurrency',
        title: '并发入门',
        lead: '并发不是「更快」的同义词。先分清任务是 CPU 密集还是 IO 密集，再决定用线程、进程还是协程。',
        blocks: [
          {
            t: 'p',
            text: 'CPython 有全局解释器锁（GIL）：同一时刻只有一个线程执行字节码。所以多线程对 CPU 密集任务几乎没用，但对「等待网络/磁盘」非常有效——等待时会释放 GIL。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '按任务类型选并发模型：线程（IO）、进程（CPU）、asyncio（大量并发 IO）；',
              '用 `ThreadPoolExecutor` 写并发下载/读取；',
              '知道共享状态为什么要加锁。',
            ],
          },
          { t: 'h', text: '线程池：最简单的并发' },
          {
            t: 'code',
            lang: 'python',
            title: '例 20-1 IO 密集用线程池',
            code: `import time
from concurrent.futures import ThreadPoolExecutor


def fetch(url: str) -> int:
    time.sleep(0.5)            # 模拟网络等待
    return len(url)


urls = ["a.com", "bb.com", "ccc.com", "dddd.com"]

start = time.perf_counter()
with ThreadPoolExecutor(max_workers=4) as pool:
    results = list(pool.map(fetch, urls))
print(results, round(time.perf_counter() - start, 2))   # 约 0.5s`,
          },
          {
            t: 'p',
            text: '四个任务各等 0.5 秒，串行要 2 秒，四线程只要约 0.5 秒。这不是 CPU 变快了，而是等待被重叠了。',
          },
          { t: 'h', text: '进程池：绕开 GIL' },
          {
            t: 'code',
            lang: 'python',
            title: '例 20-2 CPU 密集用进程池',
            code: `from concurrent.futures import ProcessPoolExecutor


def count_primes(limit: int) -> int:
    return sum(1 for n in range(2, limit) if all(n % d for d in range(2, int(n ** 0.5) + 1)))


if __name__ == "__main__":        # Windows 上必须有这一行
    with ProcessPoolExecutor() as pool:
        print(list(pool.map(count_primes, [20_000, 20_000])))`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '进程之间不共享内存',
            text: '进程池的函数与参数必须可 pickle；对子进程里修改的全局变量，主进程看不到。数据要结果返回。',
          },
          { t: 'h', text: 'asyncio：一个线程处理大量等待' },
          {
            t: 'code',
            lang: 'python',
            title: '例 20-3 协程与并发等待',
            code: `import asyncio


async def fetch(name: str, delay: float) -> str:
    await asyncio.sleep(delay)
    return f"{name} done"


async def main() -> None:
    results = await asyncio.gather(
        fetch("a", 0.3), fetch("b", 0.2), fetch("c", 0.1)
    )
    print(results)             # 总耗时约 0.3s


asyncio.run(main())`,
          },
          {
            t: 'p',
            text: '`await` 只在真正让出控制权的地方切走（如 `sleep`、网络读）。一个阻塞调用（`time.sleep`、同步 `requests`）会卡住整个事件循环——这是 asyncio 最常见的性能事故。',
          },
          { t: 'h', text: '共享状态与锁' },
          {
            t: 'code',
            lang: 'python',
            title: '例 20-4 计数器为什么需要锁',
            code: `import threading

counter = 0
lock = threading.Lock()


def worker():
    global counter
    for _ in range(100_000):
        with lock:                 # 去掉这一行，结果通常小于 200000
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
            title: '`x += 1` 不是原子操作',
            text: '它包含「读、加、写」三步，线程可能在任意一步切换。要并发修改共享状态，就必须加锁，或者改用队列传递数据。',
          },
          { t: 'h', text: '怎么选' },
          {
            t: 'table',
            head: ['场景', '选择', '理由'],
            rows: [
              ['几十个 HTTP 请求', '`ThreadPoolExecutor`', '等待重叠，代码改动最小'],
              ['CPU 计算、图像处理', '`ProcessPoolExecutor`', '绕开 GIL，真并行'],
              ['上千个长连接', '`asyncio`', '单线程承载大量等待'],
              ['简单的后台任务', '线程 + 队列', '解耦生产与消费'],
            ],
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 20-1：把例 20-1 改成串行版本，对比耗时，解释差距来源。',
              '练习 20-2：用 asyncio 重写例 20-1，比较两种写法的可读性。',
              '练习 20-3：去掉例 20-4 的锁，跑十次，记录结果并解释。',
              '练习 20-4：说明为什么在协程里调用 `time.sleep` 是错误。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 20-3 参考',
            text: '结果通常小于 200000 且每次不同，因为 `counter += 1` 的读改写被打断，多个线程读到同一个旧值。',
          },
        ],
        takeaways: [
          'IO 密集用线程或 asyncio，CPU 密集用进程；先分类再选型。',
          'GIL 让多线程不加速纯计算，但等待期间会释放。',
          '共享可变状态必须加锁，或改成消息传递。',
        ],
      },
      {
        id: 'py-packaging',
        title: '打包与发布',
        lead: '写到能 `pip install` 的那一步，代码才算「交付」。这一章讲 pyproject、入口点与版本，不讲上传到 PyPI 的繁琐流程。',
        blocks: [
          {
            t: 'p',
            text: '可安装的项目有三个要素：元数据（名字、版本、依赖）、包结构（源码在哪个目录）、入口点（命令行命令指向哪个函数）。`pyproject.toml` 把这三件事写在一处。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '写出一份能 `pip install -e .` 的 `pyproject.toml`；',
              '用 `[project.scripts]` 暴露命令行命令；',
              '理解语义化版本与「锁文件」的区别。',
            ],
          },
          { t: 'h', text: '最小 pyproject' },
          {
            t: 'code',
            lang: 'text',
            title: '例 21-1 一个可安装的项目',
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
            title: 'src 布局的好处',
            text: '源码放在 `src/wordkit/`，测试必须先安装才能导入，避免「本地能跑、装完少文件」。这是社区推荐的默认布局。',
          },
          { t: 'h', text: '命令行入口' },
          {
            t: 'code',
            lang: 'python',
            title: '例 21-2 cli.py 的骨架',
            code: `import argparse
import sys


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="wordkit")
    parser.add_argument("words", nargs="*", help="要统计的词")
    args = parser.parse_args(argv)

    if not args.words:
        parser.print_help()
        return 2

    print(f"共 {len(args.words)} 个词，去重后 {len(set(args.words))} 个")
    return 0


if __name__ == "__main__":
    sys.exit(main())`,
          },
          { t: 'h', text: '版本与依赖' },
          {
            t: 'p',
            text: '版本用语义化：`1.4.2` 的主版本变更表示不兼容。依赖写范围（`>=13,<14`），锁文件记精确版本。==库写范围，应用锁精确==——这是两条不同场景的规则。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 21-3 构建与检查',
            code: `python -m build                 # 生成 dist/*.whl 与 *.tar.gz
pip install dist/wordkit-0.1.0-py3-none-any.whl
wordkit a b a                    # 共 3 个词，去重后 2 个

pip install -e ".[dev]"          # 可编辑安装 + 开发依赖`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '不要把虚拟环境打进包',
            text: '`packages.find` 只指向 `src`；把 `.venv`、`tests` 一起打进去会让包体积暴涨，还可能带上本机路径。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 21-1：把第 18 章的原子写函数做成一个包 `safewrite`，暴露 `safewrite` 命令。',
              '练习 21-2：给包加 `[project.optional-dependencies] dev = ["pytest"]`，并验证 `pip install -e ".[dev]"`。',
              '练习 21-3：解释 `0.1.0` → `0.2.0` 与 `0.1.1` 的区别，各自应该在什么时候升。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 21-3 参考',
            text: '`0.1.1` 是修 bug（补丁版本），`0.2.0` 是新增功能但不破坏兼容（次版本）。0.x 阶段语义较弱，但仍应保持一致。',
          },
        ],
        takeaways: [
          '`pyproject.toml` 一处写清元数据、依赖与入口点。',
          '`src` 布局 + `pip install -e .` 能提前暴露打包缺文件的问题。',
          '库依赖写范围，应用依赖锁精确版本。',
        ],
      },
      {
        id: 'py-performance',
        title: '性能与内存',
        lead: '先测量，再优化。凭直觉改代码，十次有八次改错了地方，还把可读性搭进去。',
        blocks: [
          {
            t: 'p',
            text: '性能问题分两类：算法复杂度错了（O(n²) 冒充 O(n)），和常数太大（同样的复杂度，写法差几倍）。前者靠改数据结构，后者靠测。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `timeit` 与 `cProfile` 找出真正的热点；',
              '认出常见的平方复杂度写法；',
              '知道 `__slots__`、生成器、局部变量缓存能省什么。',
            ],
          },
          { t: 'h', text: '先测：timeit 与 cProfile' },
          {
            t: 'code',
            lang: 'python',
            title: '例 22-1 两种测量的分工',
            code: `import timeit

# 微基准：同一段代码跑很多次，比较两种写法
print(timeit.timeit("'-'.join(str(n) for n in range(100))", number=10_000))
print(timeit.timeit("'-'.join(map(str, range(100)))", number=10_000))

# 函数级：找出哪个函数最耗时
import cProfile
import pstats

cProfile.run("sum(n * n for n in range(200_000))", "prof.out")
pstats.Stats("prof.out").sort_stats("cumulative").print_stats(5)`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '微基准容易被误导',
            text: '`timeit` 的结果受机器状态影响；一次跑得快不代表生产环境快。用它比较两种写法（相对快慢），不要用它预测绝对耗时。',
          },
          { t: 'h', text: '认出平方复杂度' },
          {
            t: 'code',
            lang: 'python',
            title: '例 22-2 列表里查存在：O(n²)',
            code: `def has_duplicates_slow(items: list[int]) -> bool:
    for i, item in enumerate(items):
        if item in items[i + 1:]:        # 每次都切片 + 线性查找
            return True
    return False


def has_duplicates_fast(items: list[int]) -> bool:
    seen = set()
    for item in items:
        if item in seen:
            return True
        seen.add(item)
    return False


# 10 万个元素：前者几秒，后者几十毫秒`,
          },
          {
            t: 'p',
            text: '`in list` 是线性查找，套在循环里就是平方。把它换成 `set` 或 `dict`，复杂度立刻降一档。这类问题在数据量小时完全看不出来，上线后才炸。',
          },
          { t: 'h', text: '字符串拼接' },
          {
            t: 'code',
            lang: 'python',
            title: '例 22-3 循环里 += 的代价',
            code: `# 慢：每次拼接都新建字符串，总代价 O(n²)
def slow(rows: list[str]) -> str:
    out = ""
    for row in rows:
        out += row + "\\n"
    return out


# 快：一次性 join
def fast(rows: list[str]) -> str:
    return "\\n".join(rows)`,
          },
          { t: 'h', text: '内存：别把整份数据读进来' },
          {
            t: 'code',
            lang: 'python',
            title: '例 22-4 生成器与 slots',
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
print(sys.getsizeof(direct) > sys.getsizeof(slot))   # True：少了 __dict__

# 大文件用生成器：内存与行数无关
def rows(path):
    with open(path, encoding="utf-8") as handle:
        yield from handle`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '优化顺序',
            text: '先降复杂度（换数据结构），再减常数（避免重复计算、用局部变量、用内置函数），最后才考虑换语言或加缓存。',
          },
          { t: 'h', text: '缓存：用空间换时间' },
          {
            t: 'code',
            lang: 'python',
            title: '例 22-5 lru_cache',
            code: `from functools import lru_cache


@lru_cache(maxsize=None)
def fib(n: int) -> int:
    return n if n < 2 else fib(n - 1) + fib(n - 2)


print(fib(80))            # 立刻返回
print(fib.cache_info())   # hits / misses 一目了然`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '缓存的前提是纯函数',
            text: '同样的输入必须得到同样的输出，且不能依赖外部状态。带副作用或依赖当前时间的函数加了缓存，只会得到过期结果。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 22-1：用 `timeit` 比较 `list.append` 与 `list.insert(0, ...)` 一万次的耗时。',
              '练习 22-2：把例 22-2 的两个版本各跑 10 万条数据，记录耗时比。',
              '练习 22-3：用 `cProfile` 找出一个自己写过的脚本最耗时的三个函数。',
              '练习 22-4：解释为什么 `lru_cache` 不能用在返回列表的函数上（提示：可变对象被共享）。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 22-4 参考',
            text: '缓存返回的是同一个列表对象，调用方修改它会影响后续所有「缓存命中」的调用。返回不可变结构（元组）或返回副本才安全。',
          },
        ],
        takeaways: [
          '先测再改：`timeit` 比相对快慢，`cProfile` 找热点函数。',
          '`in list` 套循环是平方复杂度，换成 `set` 立刻线性。',
          '循环拼字符串用 `join`；大文件用生成器；纯函数才加缓存。',
        ],
      },
      {
        id: 'py-decorators',
        title: '装饰器与高阶函数',
        lead: '装饰器是「不改函数体，给函数加行为」的标准手段：计时、重试、缓存、鉴权都用它。',
        blocks: [
          {
            t: 'p',
            text: '函数是一等对象，可以被传递与返回。装饰器就是一个「接收函数、返回函数」的函数，`@deco` 只是 `func = deco(func)` 的语法糖。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '写出保留元信息的装饰器（`functools.wraps`）；',
              '写带参数的装饰器（三层函数）；',
              '知道装饰器在导入时执行，而不是调用时。',
            ],
          },
          { t: 'h', text: '最小装饰器' },
          {
            t: 'code',
            lang: 'python',
            title: '例 23-1 计时器',
            code: `import time
from functools import wraps


def timed(func):
    @wraps(func)                    # 保留 __name__ / __doc__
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
print(work.__name__)      # work：没有 wraps 时会是 wrapper`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '没有 wraps 会丢元信息',
            text: '函数名、文档字符串、注解都会被换成 wrapper 的。调试与文档生成都会失效，所以装饰器里第一件事就是 `@wraps`。',
          },
          { t: 'h', text: '带参数的装饰器' },
          {
            t: 'code',
            lang: 'python',
            title: '例 23-2 重试装饰器',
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
                except Exception as err:       # 真实项目里收窄到具体异常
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
          { t: 'h', text: '常见用途与陷阱' },
          {
            t: 'list',
            items: [
              '**计时/日志**：包一层，不改业务代码；',
              '**缓存**：`functools.lru_cache` 是最常用的现成装饰器；',
              '**鉴权/限流**：在 Web 框架里几乎必用；',
              '**注册**：把函数登记进字典，插件系统常这么写。',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 23-3 注册表模式',
            code: `HANDLERS = {}


def handles(name: str):
    def decorator(func):
        HANDLERS[name] = func
        return func

    return decorator


@handles("ping")
def ping(payload):
    return "pong"


print(HANDLERS["ping"]({}))   # 装饰器在导入时就完成了注册`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '装饰在导入时执行',
            text: '所以装饰器里不要写耗时逻辑或网络请求；它发生在 `import` 那一刻，出错会让整个模块导入失败。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 23-1：写 `@memo` 装饰器，用字典缓存结果，支持无参函数。',
              '练习 23-2：写 `@log_calls`，打印每次调用的参数与返回值。',
              '练习 23-3：解释为什么装饰器要写成「三层函数」才能带参数。',
              '练习 23-4：给重试装饰器加「只重试指定异常类型」的参数。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 23-3 参考',
            text: '`@retry(times=3)` 会先调用 `retry(times=3)` 得到真正的装饰器，再由它接收函数。最外层负责收参数，中间层收函数，最内层收调用参数。',
          },
        ],
        takeaways: [
          '装饰器 = 接收函数、返回函数；`@deco` 就是 `f = deco(f)`。',
          '永远加 `@wraps`，否则元信息全丢。',
          '带参数的装饰器是三层：参数 → 函数 → 调用。',
        ],
      },
      {
        id: 'py-regex',
        title: '正则表达式深入',
        lead: '正则不是万能解析器，但对「从文本里捞结构化片段」这类任务，它比手写状态机短得多。',
        blocks: [
          {
            t: 'p',
            text: '正则的学习曲线在于元字符多。真正需要记住的是：字符类、量词、分组、锚点、贪婪与懒惰。其余靠查文档。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用字符类与量词写出匹配规则；',
              '用分组提取，用命名分组让代码可读；',
              '知道什么时候不该用正则（嵌套结构、HTML）。',
            ],
          },
          { t: 'h', text: '基础构件' },
          {
            t: 'table',
            head: ['写法', '含义', '例子'],
            rows: [
              ['`\\d` / `\\w` / `\\s`', '数字 / 单词字符 / 空白', '`\\d{4}` 匹配四位数字'],
              ['`[abc]`', '字符集合之一', '`[aeiou]` 元音'],
              ['`[^abc]`', '排除集合', '`[^0-9]` 非数字'],
              ['`*` `+` `?` `{n,m}`', '量词', '`a{2,4}` 两到四个 a'],
              ['`^` `$`', '行首 / 行尾', '`^ERROR` 以 ERROR 开头'],
              ['`()` / `(?:)`', '捕获组 / 非捕获组', '`(\\d+)-(\\d+)`'],
              ['`.*?`', '懒惰匹配', '尽量少地匹配'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 24-1 提取日期与级别',
            code: `import re

line = "2026-11-19 10:32:07 ERROR disk full"

pattern = re.compile(r"^(?P<date>\\d{4}-\\d{2}-\\d{2}) \\S+ (?P<level>\\w+)\\s+(?P<msg>.*)$")
match = pattern.match(line)
if match:
    print(match.group("date"), match.group("level"), match.group("msg"))

# 找出所有错误行
logs = ["ERROR a", "INFO b", "ERROR c"]
print([m.group(0) for m in re.finditer(r"^ERROR.*$", "\\n".join(logs), re.M)])`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '先 compile 再用',
            text: '同一表达式反复使用时 `re.compile` 一次，避免每次重新解析。`match` 从开头匹配，`search` 找第一个，`fullmatch` 要求整串。',
          },
          { t: 'h', text: '贪婪与懒惰' },
          {
            t: 'code',
            lang: 'python',
            title: '例 24-2 一个字符的差别',
            code: `import re

html = "<b>bold</b> and <i>italic</i>"

print(re.findall(r"<(\\w+)>.*</\\1>", html))    # 贪婪：一次吃到最后一个标签
print(re.findall(r"<(\\w+)>.*?</\\1>", html))   # 懒惰：每对标签各算一次`,
          },
          { t: 'h', text: '替换与切分' },
          {
            t: 'code',
            lang: 'python',
            title: '例 24-3 sub 与 split',
            code: `import re

text = "a1b22c333"
print(re.sub(r"\\d+", "#", text))          # a#b#c#
print(re.split(r"\\d+", text))             # ['a', 'b', 'c', '']

# 用函数做替换：保留数字但加倍
print(re.sub(r"\\d+", lambda m: str(int(m.group()) * 2), text))`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '别用正则解析 HTML/JSON',
            text: '嵌套结构需要栈，正则表达不了。HTML 用解析器，JSON 用 `json`。正则适合「扁平、格式稳定」的文本。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 24-1：写正则校验 `YYYY-MM-DD` 日期，并拒绝 `2026-13-01`。',
              '练习 24-2：从一段日志里提取所有 IP 地址并去重。',
              '练习 24-3：把 `snake_case` 转成 `camelCase`，用 `re.sub` 加回调实现。',
              '练习 24-4：解释 `.*` 与 `.*?` 在 `re.findall` 中的结果差异。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 24-1 参考',
            text: '只靠 `\\d{2}` 拦不住 13 月。用 `(?:0[1-9]|1[0-2])` 限定月份、`(?:0[1-9]|[12]\\d|3[01])` 限定日期；或先用正则取形状，再交给 `datetime.strptime` 校验语义。',
          },
        ],
        takeaways: [
          '字符类、量词、分组、锚点四件套覆盖大多数场景。',
          '命名分组让后续取值可读；反复用同一表达式先 compile。',
          '嵌套结构别用正则，交给专门的解析器。',
        ],
      },
      {
        id: 'py-http',
        title: '网络请求与 HTTP',
        lead: '调接口是日常：超时、重试、编码、错误码。这一章用标准库把请求写稳，不依赖任何第三方包。',
        blocks: [
          {
            t: 'p',
            text: '`urllib.request` 是标准库的 HTTP 客户端，够用但啰嗦；实际项目多用 `requests` 或 `httpx`。无论用哪个，超时、重试、状态码判断这三件事必须显式处理。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `urllib` 发 GET/POST，并设置超时；',
              '正确判断状态码与解析 JSON；',
              '知道什么时候该重试、什么时候不该。',
            ],
          },
          { t: 'h', text: '一个稳的 GET' },
          {
            t: 'code',
            lang: 'python',
            title: '例 25-1 带超时与错误处理',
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
        raise RuntimeError(f"网络不可用: {err.reason}") from err`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '不设超时等于随机挂起',
            text: '默认超时是「永不超时」，遇到不响应的服务，程序会一直卡着。所有网络调用都要给一个明确的超时值。',
          },
          { t: 'h', text: 'POST 与表单' },
          {
            t: 'code',
            lang: 'python',
            title: '例 25-2 提交 JSON',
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
          { t: 'h', text: '重试的边界' },
          {
            t: 'list',
            items: [
              '**该重试**：连接超时、5xx、限流（429，按 `Retry-After` 等待）；',
              '**不该重试**：4xx（参数错、无权限），重试只会放大错误；',
              '**重试要退避**：1s、2s、4s，加随机抖动，避免同时打满。',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 25-3 指数退避',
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
          { t: 'h', text: '用 requests 时也一样' },
          {
            t: 'code',
            lang: 'python',
            title: '例 25-4 同一件事的简短写法',
            code: `import requests

response = requests.get("https://httpbin.org/get", timeout=5)
response.raise_for_status()          # 4xx/5xx 直接抛，不用手写判断
data = response.json()

# 会话复用连接，批量请求时明显更快
with requests.Session() as session:
    session.headers["User-Agent"] = "wordkit/0.1"
    print(session.get("https://httpbin.org/get", timeout=5).status_code)`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '`raise_for_status()` 是必写项',
            text: '不写它，404 的错误页面也会被当成正常响应解析，最后在 `json()` 里报一个莫名其妙的错。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 25-1：用 `urllib` 请求一个返回 JSON 的地址，打印状态码与某个字段。',
              '练习 25-2：给例 25-1 加「最多重试两次」的逻辑。',
              '练习 25-3：解释为什么 404 不该重试，而 503 该。',
              '练习 25-4：用 `requests.Session` 连续请求十次，对比不复用连接的耗时。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 25-3 参考',
            text: '404 表示「资源不存在」，重试不会让它出现；503 表示「服务暂时不可用」，稍后大概率恢复。重试策略要按语义分，不按状态码区间一刀切。',
          },
        ],
        takeaways: [
          '所有网络调用都要设超时；不设超时等于随机挂起。',
          '4xx 不重试、5xx 与超时按指数退避重试，并加抖动。',
          '先 `raise_for_status()` 再解析响应体。',
        ],
      },
      {
        id: 'py-sqlite',
        title: 'SQLite 与本地持久化',
        lead: '不是所有数据都值得上 MySQL。几百兆以内的本地数据，SQLite 一个文件就够，还自带事务与 SQL。',
        blocks: [
          {
            t: 'p',
            text: 'SQLite 是嵌入式的：没有服务进程，数据库就是一个文件，标准库 `sqlite3` 直接可用。它支持事务、索引、视图，并发写入靠文件锁——单机工具、桌面应用、测试夹具都适合它。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用参数化查询杜绝 SQL 注入；',
              '把多步写入放进事务，失败一起回滚；',
              '用 `row_factory` 让查询结果像字典一样取字段。',
            ],
          },
          { t: 'h', text: '建表与参数化' },
          {
            t: 'code',
            lang: 'python',
            title: '例 26-1 建表、插入、查询',
            code: `import sqlite3

conn = sqlite3.connect("study.db")
conn.row_factory = sqlite3.Row          # 结果可按列名取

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
    ("serendipity", "偶然的美好", 2.5),   # 参数化：不要用 f-string 拼 SQL
)
conn.commit()

for row in conn.execute("SELECT id, front FROM cards WHERE ease >= ?", (2.0,)):
    print(row["id"], row["front"])`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '字符串拼 SQL 就是注入',
            text: "`f\"SELECT * FROM t WHERE name = '{name}'\"` 遇到 `' OR 1=1 --` 会把整张表交出去。参数化由驱动负责转义，唯一正确做法。",
          },
          { t: 'h', text: '事务：要么全成，要么全不成' },
          {
            t: 'p',
            text: '转账是经典例子：扣款成功、入账失败，钱就消失了。把两条语句放进一个事务，任何一步抛异常就整体回滚。`with conn:` 会自动提交或回滚。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 26-2 一次事务里的两条写入',
            code: `def transfer(conn, source_id: int, target_id: int, amount: int) -> None:
    with conn:                                   # 成功提交，异常回滚
        updated = conn.execute(
            "UPDATE accounts SET balance = balance - ? WHERE id = ? AND balance >= ?",
            (amount, source_id, amount),
        ).rowcount
        if updated != 1:
            raise ValueError("余额不足或账户不存在")

        conn.execute(
            "UPDATE accounts SET balance = balance + ? WHERE id = ?",
            (amount, target_id),
        )`,
          },
          {
            t: 'p',
            text: '注意 `UPDATE ... WHERE balance >= ?` 把校验放进了 SQL：并发下比「先查再改」更安全，因为查与改之间没有窗口。',
          },
          { t: 'h', text: '索引与查询' },
          {
            t: 'code',
            lang: 'python',
            title: '例 26-3 索引与执行计划',
            code: `conn.executescript(
    """
    CREATE INDEX IF NOT EXISTS idx_cards_ease ON cards (ease);
    CREATE INDEX IF NOT EXISTS idx_cards_front ON cards (front);
    """
)

plan = conn.execute("EXPLAIN QUERY PLAN SELECT * FROM cards WHERE ease > 2").fetchall()
for row in plan:
    print(tuple(row))        # 出现 SEARCH ... USING INDEX 才算用上索引`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '索引不是越多越好',
            text: '每个索引都会拖慢写入并占空间。只给「经常出现在 WHERE / ORDER BY / JOIN」的列建，并且先用 `EXPLAIN QUERY PLAN` 验证。',
          },
          { t: 'h', text: '迁移：给已有数据加列' },
          {
            t: 'code',
            lang: 'python',
            title: '例 26-4 用 user_version 做版本号',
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
            text: '`ALTER TABLE` 只能加列、改名，不能随便改类型。复杂迁移走「建新表 → 复制数据 → 删旧表 → 改名」，全程放进一个事务。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 26-1：建一张 `sessions` 表记录学习时长，写「插入一条」与「按天汇总」两个查询。',
              '练习 26-2：把例 26-2 改成带重试的事务，模拟目标账户被锁定的情况。',
              '练习 26-3：给 `sessions` 加索引，使「某天的记录」查询走索引，并用执行计划验证。',
              '练习 26-4：解释为什么 `conn.execute` 之后必须 `commit`，而 `with conn` 不需要手写。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 26-4 参考',
            text: 'sqlite3 默认在 DML 后开启事务但不自动提交；`with conn` 在块结束时提交、异常时回滚，所以不用手写 `commit`。',
          },
        ],
        takeaways: [
          'SQL 一律参数化，绝不字符串拼接。',
          '多步写入放进事务，校验尽量压进 WHERE 条件。',
          '迁移用 `PRAGMA user_version` 记版本，逐步执行。',
        ],
      },
      {
        id: 'py-cli',
        title: '命令行工具进阶',
        lead: '一个工具好不好用，一半在命令行接口：参数是否有帮助文本、出错是否给出下一步、输出是否可读。',
        blocks: [
          {
            t: 'p',
            text: '标准库 `argparse` 能生成帮助、校验参数、支持子命令；`pathlib` 处理路径；`shutil` 做文件操作。三者组合就能写出像样的 CLI。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用子命令组织多个功能；',
              '给每个参数写帮助文本与默认值；',
              '用退出码表达成功与失败，方便脚本串联。',
            ],
          },
          { t: 'h', text: '子命令结构' },
          {
            t: 'code',
            lang: 'python',
            title: '例 27-1 wordkit 的骨架',
            code: `import argparse
import sys


def cmd_add(args) -> int:
    print(f"add {args.word} -> {args.meaning}")
    return 0


def cmd_list(args) -> int:
    print(f"list (limit={args.limit})")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="wordkit", description="本地单词本")
    sub = parser.add_subparsers(dest="command", required=True)

    add = sub.add_parser("add", help="添加一个词")
    add.add_argument("word", help="单词本身")
    add.add_argument("-m", "--meaning", required=True, help="中文释义")
    add.set_defaults(func=cmd_add)

    ls = sub.add_parser("list", help="列出最近的词")
    ls.add_argument("-n", "--limit", type=int, default=10, help="数量，默认 10")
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
            title: '`required=True` 让子命令不能省',
            text: '不写它，用户直接敲 `wordkit` 会得到一个什么都没做的空程序。加上之后 argparse 会自动打印帮助并以退出码 2 结束。',
          },
          { t: 'h', text: '退出码与输出' },
          {
            t: 'p',
            text: '约定：0 成功；1 一般错误；2 用法错误。输出分两路——结果走标准输出，日志与错误走标准错误。这样 `wordkit list | grep x` 才不会被日志污染。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 27-2 正确的两路输出',
            code: `import sys


def report(rows: list[str]) -> None:
    for row in rows:
        print(row)                       # 结果：stdout


def warn(message: str) -> None:
    print(f"警告: {message}", file=sys.stderr)   # 诊断：stderr


report(["a", "b"])
warn("有 2 个词未同步")`,
          },
          { t: 'h', text: '进度与颜色' },
          {
            t: 'code',
            lang: 'python',
            title: '例 27-3 不依赖第三方库的进度提示',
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
            title: '非交互环境要降级',
            text: '输出被重定向到文件时，`\\r` 会写成一堆重复行。用 `sys.stdout.isatty()` 判断，不是终端就关掉进度条。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 27-1：给例 27-1 加 `search` 子命令，支持模糊匹配释义。',
              '练习 27-2：让 `add` 在重复添加时报错并以退出码 1 结束。',
              '练习 27-3：把进度提示改成「非 tty 时每 10% 打一行」。',
              '练习 27-4：解释为什么 `print(..., file=sys.stderr)` 比 `logging` 更适合「一次性脚本」。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 27-4 参考',
            text: '一次性脚本不需要日志级别、格式化器、handler 这套设施；`stderr` 已经能把诊断与结果分开。长期运行的服务才需要 `logging`。',
          },
        ],
        takeaways: [
          '用子命令组织功能，每个参数都给 help。',
          '结果走 stdout，诊断走 stderr；退出码 0/1/2 分工明确。',
          '非终端环境关掉进度条。',
        ],
      },
      {
        id: 'py-quality',
        title: '代码质量与团队协作',
        lead: '代码是写给人看的，顺便让机器执行。格式化、静态检查、提交规范，这三件事决定了三个月后你还敢不敢改。',
        blocks: [
          {
            t: 'p',
            text: '团队协作里最贵的不是写代码，是读代码。把风格问题交给工具，把评审时间留给设计问题，是最划算的投入。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 ruff 统一格式与静态检查；',
              '写出「先讲结论」的提交信息；',
              '知道一条函数多长算长、什么时候该拆。',
            ],
          },
          { t: 'h', text: '工具链：一次装齐' },
          {
            t: 'code',
            lang: 'text',
            title: '例 28-1 最小工具链',
            code: `pip install ruff mypy pytest

ruff format .          # 格式化（等价于 Black 的风格）
ruff check . --fix     # 静态检查并自动修可修的
mypy src/              # 类型检查
pytest -q              # 测试

# 提交前一次性跑完
ruff check . && mypy src/ && pytest -q`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '格式化不要争论',
            text: '风格是工具的事，不是评审的事。团队选定一个格式化器后，所有人保存时自动运行，评审只看逻辑。',
          },
          { t: 'h', text: '命名与函数长度' },
          {
            t: 'p',
            text: '名字要能被读出来：`days_until_due` 比 `d` 好，`is_ready` 比 `flag` 好。函数尽量在 30 行以内、只做一件事——超过就说明它有两个以上的理由被修改。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 28-2 拆函数的一个真实例子',
            code: `# 改前：一个函数做了四件事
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


# 改后：四件事各有名字，每件都能单独测
def read_rows(path: str) -> list[dict]:
    with open(path, encoding="utf-8") as handle:
        return [
            {"name": name, "score": int(score)}
            for name, score in (line.strip().split(",") for line in handle if line.strip())
        ]


def top_rows(rows: list[dict], limit: int = 5) -> list[dict]:
    return sorted(rows, key=lambda r: -r["score"])[:limit]`,
          },
          { t: 'h', text: '提交信息' },
          {
            t: 'p',
            text: '第一行是一句话结论（不超过 50 字），空一行，下面写「为什么」而不是「改了什么」。改了什么，diff 已经说了。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 28-3 两种提交信息',
            code: `fix: 保存时不再丢掉最后一个复习记录

原因：flush 在写盘前把 buffer 清空了，最后一批记录永远丢失。
改法：改为「先写临时文件再原子替换」，并补了一个回归测试。
影响：存档格式不变，老文件可直接读取。`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '不要把无关改动混在一个提交里',
            text: '格式化 + 功能 + 重构混在一起，评审无法分辨哪一行是行为变化。一次提交只做一件事，需要时分开提交。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 28-1：给第 18 章的文件工具跑一遍 `ruff format` 与 `ruff check`，看它改了什么。',
              '练习 28-2：把例 28-2 的「改后」版本补两个测试。',
              '练习 28-3：给你最近一次改动写一条符合规范的提交信息。',
              '练习 28-4：解释「函数只做一件事」与「函数不超过 30 行」哪个更重要。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 28-4 参考',
            text: '「只做一件事」是目的，行数是信号。一个 15 行但做了三件事的函数仍然该拆；一个 40 行但只做一件线性流程的函数可以留。',
          },
        ],
        takeaways: [
          '格式交给工具，评审只看逻辑。',
          '函数短、名字准、每件事能单独测。',
          '提交信息写「为什么」，一次提交只做一件事。',
        ],
      },
      {
        id: 'py-patterns',
        title: '三种常用设计模式',
        lead: '设计模式不是模板库，而是「这类问题别人怎么解」的词汇表。先能认出问题，再决定用不用。',
        blocks: [
          {
            t: 'p',
            text: '本项目里真正用得上的只有三种：策略（换算法）、工厂（按配置造对象）、观察者（一处变化、多处响应）。它们的共同点是「把变化点隔离出来」。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用策略替换长串 if/elif；',
              '用工厂把「选择实现」从调用方移走；',
              '用观察者解耦「发生了什么」与「谁关心」。',
            ],
          },
          { t: 'h', text: '策略：把算法做成对象' },
          {
            t: 'code',
            lang: 'python',
            title: '例 29-1 计分规则可替换',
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
    return f"得分 {scorer.score(correct, wrong)}"


print(summarize(Simple(), 8, 1))      # 78
print(summarize(Streak(), 8, 1))      # 156`,
          },
          {
            t: 'p',
            text: '换成 `if mode == "simple": ... elif mode == "streak": ...` 也能跑，但每加一种规则都要改那个函数。策略模式把「加规则」变成「加一个类」。',
          },
          { t: 'h', text: '工厂：按配置造对象' },
          {
            t: 'code',
            lang: 'python',
            title: '例 29-2 存储后端的选择',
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
    raise ValueError(f"未知存储类型: {kind}")


store = make_store("memory")
print(type(store).__name__)`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '工厂放注册表，别放长 if',
            text: '后端类型多起来时用字典 `{"memory": MemoryStore, "json": JsonStore}`，加类型只加一行。',
          },
          { t: 'h', text: '观察者：订阅变化' },
          {
            t: 'code',
            lang: 'python',
            title: '例 29-3 最小事件总线',
            code: `class Bus:
    def __init__(self):
        self.handlers = {}

    def on(self, event: str, handler) -> None:
        self.handlers.setdefault(event, []).append(handler)

    def emit(self, event: str, payload) -> None:
        for handler in self.handlers.get(event, []):
            handler(payload)


bus = Bus()
bus.on("session:done", lambda p: print("记录", p["id"]))
bus.on("session:done", lambda p: print("更新统计", p["score"]))
bus.emit("session:done", {"id": 7, "score": 92})`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '观察者别做成隐式全局状态',
            text: '事件一多就难追踪「谁改了什么」。控制订阅数量、给事件起清晰的名字，并在测试里显式构造总线，而不是用全局单例。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 29-1：把第 8 章的 `match` 计算器改成策略模式，新增「幂运算」不改原函数。',
              '练习 29-2：用工厂 + 注册表实现 `make_exporter(kind)`，支持 csv/json。',
              '练习 29-3：给事件总线加 `off` 方法，并写一个测试验证取消订阅。',
              '练习 29-4：说明为什么「到处用单例」会让测试变难。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 29-4 参考',
            text: '单例把状态藏在全局，测试之间会互相污染；也无法在测试里替换成假实现。改成「显式传入依赖」，测试就能各用各的实例。',
          },
        ],
        takeaways: [
          '策略消除长 if/elif，加规则 = 加一个类。',
          '工厂把「选实现」从调用方移走，注册表比长 if 好维护。',
          '观察者解耦生产与消费，但别做成隐式全局状态。',
        ],
      },
      {
        id: 'py-project',
        title: '综合项目：命令行单词本',
        lead: '把前面所有零件装成一台机器：SQLite 存储、argparse 命令行、间隔重复算法、JSON 导出与测试。',
        blocks: [
          {
            t: 'p',
            text: '这个项目不追求功能多，追求「每一层都能单独测」。分层是：`cli`（解析参数）→ `service`（业务规则）→ `repo`（SQL）。CLI 不写 SQL，repo 不做业务判断。',
          },
          { t: 'h', text: '需求与分层' },
          {
            t: 'list',
            ordered: true,
            items: [
              '添加单词（去重：同一个 front 只留一条，更新释义）；',
              '列出今天要复习的词（按 `due_at` 排序）；',
              '复习后打一个分（0–3），按间隔重复推进 `due_at`；',
              '导出为 JSON，便于备份与迁移。',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '目录结构',
            code: `wordbook/
├── pyproject.toml
├── src/wordbook/
│   ├── __init__.py
│   ├── cli.py          # 只解析参数、打印结果
│   ├── service.py      # 复习算法、去重规则
│   ├── repo.py         # SQLite 读写
│   └── schema.sql      # 建表语句
└── tests/
    ├── test_service.py
    └── test_repo.py`,
          },
          { t: 'h', text: '存储层' },
          {
            t: 'code',
            lang: 'python',
            title: '例 30-1 repo.py',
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
            title: '`ON CONFLICT ... DO UPDATE` 比先查再插更稳',
            text: '一次语句完成「存在则更新、不存在则插入」，没有查改之间的竞态，也少一次往返。',
          },
          { t: 'h', text: '业务层：间隔重复' },
          {
            t: 'p',
            text: '打分 0–3：0 表示完全忘记，1 勉强、2 正确、3 轻松。忘记就重置间隔，其余按 ease 累进，间隔封顶 60 天。算法简单、可解释，够用。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 30-2 service.py 的核心函数',
            code: `from datetime import datetime, timedelta, timezone


def next_state(grade: int, ease: float, streak: int) -> tuple[float, int, datetime]:
    if grade < 0 or grade > 3:
        raise ValueError("评分必须在 0-3 之间")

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
            title: '例 30-3 应用一次复习',
            code: `def review(repo, card_id: int, grade: int) -> dict:
    row = repo.get(card_id)
    ease, streak, due = next_state(grade, row["ease"], row["streak"])
    repo.update_schedule(card_id, ease, streak, due)
    return {"id": card_id, "ease": ease, "streak": streak, "due_at": due.isoformat()}`,
          },
          { t: 'h', text: '命令行层' },
          {
            t: 'code',
            lang: 'python',
            title: '例 30-4 cli.py 的子命令',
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
        print("已保存")
    elif args.cmd == "due":
        for row in repo.due():
            print(row["id"], row["front"], row["due_at"])
    else:
        print(review(repo, args.id, args.grade))
    return 0`,
          },
          { t: 'h', text: '测试' },
          {
            t: 'code',
            lang: 'python',
            title: '例 30-5 用内存库测存储层',
            code: `import sqlite3

from wordbook.repo import CardRepo


def make_repo() -> CardRepo:
    return CardRepo(sqlite3.connect(":memory:"))


def test_upsert_keeps_one_row():
    repo = make_repo()
    repo.upsert("apple", "苹果")
    repo.upsert("apple", "苹果（水果）")
    rows = repo.due()
    assert len(rows) == 1
    assert rows[0]["back"] == "苹果（水果）"`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: ':memory: 让测试飞快',
            text: 'SQLite 的内存库在连接关闭时消失，每个测试一个连接，互不干扰，也不留下临时文件。',
          },
          { t: 'h', text: '复盘' },
          {
            t: 'p',
            text: '这个项目一共不到 200 行，却用到了本书绝大部分内容：对象模型（不可变时间）、容器、异常、模块与包、类型注解、SQLite、测试、打包。真正的工程能力，就是把这些基础件按层拼好。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 30-1：实现 `export` 子命令，把全部卡片导成 JSON。',
              '练习 30-2：给 `next_state` 写参数化测试，覆盖 0/1/2/3 四种评分。',
              '练习 30-3：加一个「连续 7 天没有复习就降低 ease」的规则，并补测试。',
              '练习 30-4：把 `--db` 换成 XDG 规范的用户目录默认值，并保证目录不存在时自动创建。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 30-4 参考',
            text: '用 `pathlib.Path.home() / ".local/share/wordbook/words.db"`，`mkdir(parents=True, exist_ok=True)` 之后再连接。Windows 上用 `%APPDATA%` 更合适。',
          },
        ],
        takeaways: [
          '分层不是为了好看，是为了每层能单独测试。',
          'SQL 里做「存在则更新」，避免查改竞态。',
          '算法要可解释：简单规则 + 上限，比复杂公式更容易维护。',
        ],
      },
      {
        id: 'py-stats',
        title: '用标准库做数据分析',
        lead: '不是所有分析都要 pandas。几百兆以内的 CSV，`csv` + `statistics` + `collections` 足够，还不增加依赖。',
        blocks: [
          {
            t: 'p',
            text: '数据分析的四个动作：读、清洗、汇总、呈现。标准库能覆盖前三步，第四步交给文本表格或导出。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `csv` + 生成器流式处理大文件；',
              '用 `statistics` 算均值、中位数、标准差；',
              '用 `Counter` 做分组计数，并输出对齐的文本表。',
            ],
          },
          { t: 'h', text: '读取与清洗' },
          {
            t: 'code',
            lang: 'python',
            title: '例 31-1 流式读并跳过脏行',
            code: `import csv


def read_scores(path):
    with open(path, encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            try:
                yield {"name": row["name"].strip(), "score": float(row["score"])}
            except (KeyError, TypeError, ValueError):
                continue          # 脏行跳过，不中断整份文件`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '脏数据要计数',
            text: '静默跳过会掩盖问题。生产脚本里应同时累加 `skipped`，最后打印「读取 1000 行，跳过 12 行」，否则数据缺失会被当成正常。',
          },
          { t: 'h', text: '统计量' },
          {
            t: 'code',
            lang: 'python',
            title: '例 31-2 描述性统计',
            code: `import statistics

scores = [92, 78, 88, 100, 66]

print("均值", statistics.mean(scores))
print("中位数", statistics.median(scores))
print("标准差", round(statistics.stdev(scores), 2))
print("众数", statistics.mode(scores))
print("最高/最低", max(scores), min(scores))`,
          },
          {
            t: 'p',
            text: '均值会被极端值拉偏，中位数不会。报告里同时给出两者，读者才知道分布是否偏斜。',
          },
          { t: 'h', text: '分组与排名' },
          {
            t: 'code',
            lang: 'python',
            title: '例 31-3 按分数组分组',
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
          { t: 'h', text: '输出一张对齐的表' },
          {
            t: 'code',
            lang: 'python',
            title: '例 31-4 固定宽度文本表',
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


print(render_table(["姓名", "分数"], [["Ada", 92], ["Bob", 78]]))`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '中文字符宽度',
            text: '`len("中文")` 是 2，但显示占四个字符宽；对齐时会被中文挤歪。要么用全角空格补齐，要么限制表格里不混中英文。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 31-1：读一份成绩 CSV，输出每个分数段的人数与占比。',
              '练习 31-2：算「去掉最高最低分后的均值」。',
              '练习 31-3：把例 31-4 改成支持中文宽度的对齐函数（提示：用 `unicodedata.east_asian_width`）。',
              '练习 31-4：解释为什么用 `statistics.stdev` 而不是手写公式。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 31-4 参考',
            text: '标准库实现处理了样本标准差（n-1）与总体标准差（n）的区别、数值稳定性与空序列异常，手写很容易在边界上出错。',
          },
        ],
        takeaways: [
          '流式读 + 计数跳过行，比一次性读进内存稳。',
          '均值配中位数一起报，才能看出偏斜。',
          '文本表要按显示宽度对齐，不是按字符数。',
        ],
      },
      {
        id: 'py-async-crawl',
        title: '异步抓取与限流',
        lead: '批量抓取的核心不是「快」，而是「不把对方打挂、也不把自己写崩」。这一章用 asyncio 写出有礼貌的并发抓取器。',
        blocks: [
          {
            t: 'p',
            text: '串行抓 100 个页面，每个 200ms，要 20 秒；并发 10 个只需 2 秒。但并发过高会被限流、封 IP，也会让内存与连接数失控。正确的做法是「有限并发 + 重试 + 落盘」。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `asyncio.Semaphore` 限制并发数；',
              '用 `gather` 与 `as_completed` 处理部分失败；',
              '把结果立即落盘，而不是全存内存。',
            ],
          },
          { t: 'h', text: '有限并发' },
          {
            t: 'code',
            lang: 'python',
            title: '例 32-1 信号量控制并发',
            code: `import asyncio


async def fetch(url: str, sem: asyncio.Semaphore) -> str:
    async with sem:                       # 同时最多 N 个在跑
        await asyncio.sleep(0.2)          # 真实的 await client.get(url)
        return f"{url} ok"


async def main(urls: list[str]) -> None:
    sem = asyncio.Semaphore(5)
    results = await asyncio.gather(*(fetch(u, sem) for u in urls), return_exceptions=True)
    for item in results:
        print("失败" if isinstance(item, Exception) else item)


asyncio.run(main([f"https://example.com/{i}" for i in range(12)]))`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`return_exceptions=True` 是关键',
            text: '默认情况下任何一个任务抛异常都会让 `gather` 整体失败，其它结果全部丢失。批量任务几乎总是要它。',
          },
          { t: 'h', text: '边抓边写' },
          {
            t: 'code',
            lang: 'python',
            title: '例 32-2 完成一个写一个',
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
            handle.flush()                # 立刻可见，崩溃也不全丢
            ok += 1
    return ok`,
          },
          { t: 'h', text: '礼貌与合规' },
          {
            t: 'list',
            items: [
              '先看 `robots.txt` 与站点条款，不允许抓的不要抓；',
              '控制速率：每个域名不超过每秒 1–2 次；',
              '设置 `User-Agent` 说明身份与用途；',
              '只抓需要的字段，不整站镜像。',
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: '抓取是「别人家的服务器」',
            text: '并发调到 100 看着很爽，实际是在对别人的服务做压力测试。限流不是技术妥协，是基本礼貌，也能避免自己被封。',
          },
          { t: 'h', text: '重试与超时' },
          {
            t: 'code',
            lang: 'python',
            title: '例 32-3 每个请求自己的预算',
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
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 32-1：把例 32-1 的并发数改成 1 与 10，比较总耗时。',
              '练习 32-2：给例 32-2 加「失败行单独写一个文件」。',
              '练习 32-3：解释为什么「先 gather 全部结果再写文件」在抓取大量页面时危险。',
              '练习 32-4：写一个函数读取 robots.txt 的 `Disallow` 列表，并在抓取前检查。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 32-3 参考',
            text: '结果全在内存里，页面多时内存暴涨；中途崩溃则一条都没保存。边抓边写 + flush 才能把损失限制在单条。',
          },
        ],
        takeaways: [
          '并发用信号量封顶，不要一次性打满。',
          '批量任务用 `return_exceptions=True` 或 `as_completed`，单条失败不拖垮整体。',
          '限流与 robots.txt 是底线，不是可选项。',
        ],
      },
      {
        id: 'py-concurrency-2',
        title: '并发进阶：队列、背压与取消',
        lead: '线程池与协程只是起点。真正难的是「生产快、消费慢」时怎么办，以及任务中途要停时怎么停得干净。',
        blocks: [
          {
            t: 'p',
            text: '并发系统里最常见的故障不是「不够快」，而是「快的那一头把慢的那一头压垮」：内存涨到 OOM、队列无限增长、连接池被占满。解决办法是==有界队列 + 背压 + 可取消==。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `queue.Queue(maxsize)` 给生产消费加上界限；',
              '理解背压：队列满时让生产者等待，而不是丢数据或吃内存；',
              '用取消信号让任务在安全点停下，并做完清理。',
            ],
          },
          { t: 'h', text: '有界队列与背压' },
          {
            t: 'code',
            lang: 'python',
            title: '例 34-1 生产者 / 消费者',
            code: `import queue
import threading
import time

work: queue.Queue[int] = queue.Queue(maxsize=4)   # 有界：最多积压 4 个
done = threading.Event()


def producer():
    for item in range(20):
        work.put(item)            # 队列满时阻塞：这就是背压
        time.sleep(0.02)
    work.put(None)                # 毒丸：通知消费者结束


def consumer(name: str):
    while True:
        item = work.get()
        if item is None:
            work.put(None)        # 把毒丸传下去，其它消费者也能退出
            return
        time.sleep(0.05)          # 慢消费者
        print(name, "处理", item)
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
            title: '`maxsize` 是系统的保险丝',
            text: '无界队列在消费变慢时会让内存线性增长，直到 OOM。给它一个上限，压力会立刻传回生产者——这比崩溃好得多。',
          },
          { t: 'h', text: '取消：让任务停在安全点' },
          {
            t: 'p',
            text: '线程无法被强杀，只能「请求它停」。用 `Event` 作为取消信号，在循环里检查，并在退出前完成清理（关闭文件、提交事务、归还连接）。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 34-2 可取消的长任务',
            code: `import threading
import time

stop = threading.Event()


def worker():
    processed = 0
    while not stop.is_set():
        time.sleep(0.05)
        processed += 1
    # 清理放在 finally 里更稳
    print("处理了", processed, "条")


thread = threading.Thread(target=worker)
thread.start()
time.sleep(0.2)
stop.set()                # 请求停止
thread.join(timeout=2)    # 等它收尾，但不无限等
print("已停止", not thread.is_alive())`,
          },
          { t: 'h', text: 'asyncio 的取消' },
          {
            t: 'code',
            lang: 'python',
            title: '例 34-3 任务取消与清理',
            code: `import asyncio


async def job(name: str):
    try:
        for tick in range(100):
            await asyncio.sleep(0.1)
            print(name, tick)
    except asyncio.CancelledError:
        print(name, "被取消，清理资源")
        raise                     # 必须重新抛，否则取消会被吞掉


async def main():
    task = asyncio.create_task(job("a"))
    await asyncio.sleep(0.35)
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        print("已确认取消")


asyncio.run(main())`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '吞掉 CancelledError 会让程序关不掉',
            text: '协程里捕获 `CancelledError` 后必须重新 `raise`，否则上层永远等不到取消完成，退出时会挂住。',
          },
          { t: 'h', text: '超时与资源上限' },
          {
            t: 'list',
            items: [
              '每个外部调用都要有超时（网络、数据库、子进程）；',
              '线程池 `max_workers` 不是越大越好，受 CPU 与下游容量限制；',
              '连接池要设上限与获取超时，避免「等连接」变成新的死锁。',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 34-4 超时保护',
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
        print("超时，放弃等待")
        future.cancel()`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '`cancel()` 对已开始的任务无效',
            text: '它只能取消「还没开始」的任务。已经在跑的函数会继续跑完，所以真正的超时要在函数内部配合检查。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 34-1：把例 34-1 的队列上限改成 1 与 100，观察生产者的等待行为。',
              '练习 34-2：给消费者加「处理失败重试一次」的逻辑，失败计数写日志。',
              '练习 34-3：用 `Event` 实现「暂停 / 继续」，而不是只能停止。',
              '练习 34-4：解释为什么 `thread.join(timeout=2)` 之后还要检查 `is_alive()`。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 34-4 参考',
            text: '`join(timeout)` 只保证「最多等这么久」，超时后线程可能仍在运行。必须用 `is_alive()` 判断，再决定是记录警告还是强退。',
          },
        ],
        takeaways: [
          '有界队列把压力传回生产者，避免内存被吃空。',
          '线程用 `Event` 请求停止，协程用 `cancel()` 并在清理后重新抛异常。',
          '所有外部调用都要有超时；线程池大小受下游容量约束。',
        ],
      },
      {
        id: 'py-serialization',
        title: '序列化与数据建模',
        lead: '数据在程序里是对象，出了程序就是字节或文本。序列化就是这两者之间的翻译，翻译错了就是线上的脏数据。',
        blocks: [
          {
            t: 'p',
            text: 'JSON 是通用语，CSV 是表格语，Pickle 是 Python 方言。选错格式的代价通常不是「跑不通」，而是「半年后发现数据没法迁移」。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 dataclass 定义领域对象，并显式控制序列化；',
              '处理日期、Decimal、枚举这些 JSON 不直接支持的类型；',
              '知道 Pickle 为什么不能用于跨语言或不可信数据。',
            ],
          },
          { t: 'h', text: '显式转换，不靠魔法' },
          {
            t: 'code',
            lang: 'python',
            title: '例 35-1 dataclass 与 JSON 互转',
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
            text: '不要依赖 `default=str` 之类的兜底：它会把时间变成难解析的字符串，把 Decimal 变成 float。显式转换多写三行，换来的是可回读。',
          },
          { t: 'h', text: 'JSON 不支持的类型' },
          {
            t: 'table',
            head: ['类型', '推荐表示', '注意'],
            rows: [
              ['`datetime`', 'ISO 8601 字符串（带时区）', '读回时 `fromisoformat`'],
              ['`Decimal`', '字符串，或整数分', '用 float 会丢精度'],
              ['`set`', '排序后的列表', '顺序稳定便于比较'],
              ['`bytes`', 'base64 字符串', '不要直接 `str(b)`'],
              ['枚举', '`.value`', '存名字更抗重构'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 35-2 自定义编码器',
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
            title: '`json.dumps` 的 `default` 是最后一道网',
            text: '它只对「不认识的类型」生效，容易被当成万能转换。类型映射应该写在模型里（`to_dict`），而不是散落在各处。',
          },
          { t: 'h', text: 'Pickle 的边界' },
          {
            t: 'p',
            text: 'Pickle 能序列化几乎任何对象，但==反序列化等于执行任意代码==。它只适合「自己写、自己读、不出本机」的临时缓存，绝不能用于网络传输或用户上传的文件。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 35-3 安全与不安全的边界',
            code: `import pickle

data = {"a": 1}
blob = pickle.dumps(data)
print(pickle.loads(blob))          # 本机缓存：可以

# 下面这行如果真的执行，可能在任何一台读取该文件的机器上运行任意代码
# pickle.loads(untrusted_bytes)    # 绝对不要

import json

print(json.loads('{"a": 1}'))      # 跨进程 / 跨语言：用 JSON`,
          },
          { t: 'h', text: '版本与兼容' },
          {
            t: 'list',
            items: [
              '每条记录带 `version` 字段，读到旧版本时走迁移函数；',
              '新增字段给默认值，删除字段先保留读取逻辑一个版本；',
              '不要复用字段名表达新含义——历史数据会立刻错。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '格式是契约',
            text: '一旦写进磁盘或发给别人，字段名与含义就成了契约。改它需要迁移方案，而不是「改一下就行」。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 35-1：给 `Session` 加 `version` 字段，并写一个能读旧版 JSON 的 `from_json`。',
              '练习 35-2：把 `Decimal` 金额写进 JSON 再读回，验证没有精度损失。',
              '练习 35-3：解释为什么「用户上传的 pickle 文件」是严重安全问题。',
              '练习 35-4：设计一个 CSV 导出格式，要求能表达嵌套的标签列表。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 35-4 参考',
            text: '把标签用分号连接成单个字段，或导出两张表（主表 + 标签表）用 id 关联。前者简单但难查询，后者更规范。',
          },
        ],
        takeaways: [
          '序列化写在模型里，别依赖 JSON 的兜底转换。',
          '日期用带时区的 ISO 字符串，金额用字符串或整数分。',
          'Pickle 只用于本机缓存；跨进程一律 JSON。',
        ],
      },
      {
        id: 'py-debugging',
        title: '排查真实故障',
        lead: '线上问题不会给你 traceback。这一章讲三类典型故障：内存涨、程序卡、结果慢——以及各自的定位顺序。',
        blocks: [
          {
            t: 'p',
            text: '排查的第一步永远是「缩小范围」：哪个进程、哪个函数、哪一类输入。第二步是「可复现」：能稳定复现的问题，剩下只是时间。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `tracemalloc` 定位内存增长点；',
              '用线程栈与超时判断「卡在哪」；',
              '用日志与计时把「慢」拆到具体阶段。',
            ],
          },
          { t: 'h', text: '内存持续上涨' },
          {
            t: 'code',
            lang: 'python',
            title: '例 36-1 tracemalloc 找增长点',
            code: `import tracemalloc

tracemalloc.start(10)          # 保留 10 层调用栈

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
            title: '常见内存增长源',
            text: '全局缓存没有上限、事件监听没有解绑、循环里不断 append、闭包持有大对象、日志 handler 累积。先怀疑「无界容器」，再怀疑泄漏。',
          },
          { t: 'h', text: '程序卡住' },
          {
            t: 'code',
            lang: 'python',
            title: '例 36-2 打印所有线程的栈',
            code: `import faulthandler

faulthandler.dump_traceback_later(10, repeat=False)   # 10 秒后自动打印

# 也可以用信号：faulthandler.register(signal.SIGUSR1)
# 卡住时给进程发信号，就会把每个线程的栈打到 stderr`,
          },
          {
            t: 'p',
            text: '栈里如果多个线程都停在 `lock.acquire`，基本可以判定死锁；如果都在 `socket.recv`，大概率是没设超时的网络等待。',
          },
          { t: 'h', text: '结果慢' },
          {
            t: 'code',
            lang: 'python',
            title: '例 36-3 分段计时',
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
with stage("读取", timings):
    time.sleep(0.05)
with stage("解析", timings):
    time.sleep(0.12)
with stage("写库", timings):
    time.sleep(0.03)

print(timings)      # [('读取', 50.1), ('解析', 120.3), ('写库', 30.2)]`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '先看 IO 还是 CPU',
            text: '同一份数据跑两次：第二次明显快，多半是缓存/IO；两次一样慢，多半是 CPU。这一步能省掉一半的猜测。',
          },
          { t: 'h', text: '日志：写给未来的自己' },
          {
            t: 'code',
            lang: 'python',
            title: '例 36-4 带上下文的日志',
            code: `import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
log = logging.getLogger("import")


def import_rows(path: str) -> int:
    log.info("开始导入 %s", path)
    try:
        rows = read_rows(path)
    except Exception:
        log.exception("导入失败: %s", path)     # 带堆栈
        raise
    log.info("导入完成 rows=%d", len(rows))
    return len(rows)`,
          },
          { t: 'h', text: '固定流程' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**确认现象**：哪个功能、什么输入、多大概率；',
              '**缩小范围**：二分注释代码、二分数据量；',
              '**做假设并验证**：一次只改一个变量；',
              '**留下证据**：日志、测试、监控，让下次不用重查。',
            ],
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 36-1：写一个「无上限缓存」的程序，用 `tracemalloc` 观察增长。',
              '练习 36-2：故意制造两个线程的死锁，用 `faulthandler` 打印栈并读懂。',
              '练习 36-3：给一段慢函数加分段计时，找出真正的瓶颈。',
              '练习 36-4：解释为什么「先加日志再猜」比「直接改代码」更快。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 36-4 参考',
            text: '猜测会引入新变量，让问题更难复现；日志把「现场」固定下来，改动才能被验证。排查的本质是控制变量。',
          },
        ],
        takeaways: [
          '内存问题先找无界容器；`tracemalloc` 能指到行。',
          '卡住时打印线程栈：锁等待与无超时 IO 是两大嫌疑。',
          '慢就分段计时；把「哪一段慢」变成事实，而不是感觉。',
        ],
      },
      {
        id: 'py-datetime',
        title: '日期、时间与时区',
        lead: '时间是最容易写错的类型：本地时间、UTC、夏令时、跨月加一天。这一章把规则钉死。',
        blocks: [
          {
            t: 'p',
            text: '三条铁律：存储用 UTC 且带时区；计算用带时区的 `datetime`；展示时再转本地。任何「naive（不带时区）」的时间参与比较，都是在赌运行环境的时区。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '分清 aware 与 naive，知道 `astimezone()` 与 `replace(tzinfo=)` 的区别；',
              '用 `timedelta` 做加减，避免手动算月份天数；',
              '把「某地某时」正确转换成 UTC。',
            ],
          },
          { t: 'h', text: 'aware 与 naive' },
          {
            t: 'code',
            lang: 'python',
            title: '例 37-1 两种时间不能混用',
            code: `from datetime import datetime, timezone

naive = datetime(2026, 11, 19, 10, 0)
aware = datetime(2026, 11, 19, 10, 0, tzinfo=timezone.utc)

try:
    print(naive < aware)
except TypeError as err:
    print("不能比较:", err)

print(aware.astimezone().isoformat())     # 转成本地时区，带偏移`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`replace(tzinfo=...)` 不是转换',
            text: '它只是给时间贴一个标签，不改变数值。要把「北京时间 10 点」变成 UTC，必须用 `astimezone`，或用 `ZoneInfo` 构造再转换。',
          },
          { t: 'h', text: '时区转换' },
          {
            t: 'code',
            lang: 'python',
            title: '例 37-2 用 ZoneInfo 表示某地时间',
            code: `from datetime import datetime, timezone
from zoneinfo import ZoneInfo

beijing = ZoneInfo("Asia/Shanghai")
local_time = datetime(2026, 11, 19, 10, 0, tzinfo=beijing)

utc = local_time.astimezone(timezone.utc)
print(utc.isoformat())          # 2026-11-19T02:00:00+00:00

back = utc.astimezone(beijing)
print(back.strftime("%Y-%m-%d %H:%M %Z"))`,
          },
          { t: 'h', text: '加减与边界' },
          {
            t: 'code',
            lang: 'python',
            title: '例 37-3 加天数与月份边界',
            code: `from datetime import datetime, timedelta, timezone

now = datetime(2026, 1, 31, 12, 0, tzinfo=timezone.utc)
print((now + timedelta(days=1)).date())     # 2026-02-01：自动进位

# 没有「加一个月」的标准函数：月份长度不一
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
            text: '闰年判断只写 `year % 4` 会在 2100 年出错。生产代码请用 `calendar.monthrange(year, month)`，不要手写月份长度表。',
          },
          { t: 'h', text: '解析用户输入' },
          {
            t: 'code',
            lang: 'python',
            title: '例 37-4 宽松解析的边界',
            code: `from datetime import datetime

for text in ("2026-11-19", "2026/11/19", "19-11-2026"):
    for fmt in ("%Y-%m-%d", "%Y/%m/%d", "%d-%m-%Y"):
        try:
            print(text, "->", datetime.strptime(text, fmt).date())
            break
        except ValueError:
            continue
    else:
        print(text, "无法识别")`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '别猜格式',
            text: '「01/02/2026」是 1 月 2 日还是 2 月 1 日，取决于地区。接口里一律用 ISO 8601；面向用户时明确提示格式。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 37-1：把「北京时间 2026-11-19 23:30」转成 UTC 与纽约时间。',
              '练习 37-2：算两个日期之间相差多少个完整工作日。',
              '练习 37-3：用 `calendar.monthrange` 重写例 37-3 的月末处理。',
              '练习 37-4：解释为什么「把本地时间直接 `replace(tzinfo=utc)`」会产生 8 小时误差。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 37-4 参考',
            text: '`replace` 只改标签不改数值，本来表示 10 点的时间被标成 UTC 10 点，而真实 UTC 是 2 点，于是整体偏了 8 小时。',
          },
        ],
        takeaways: [
          '存 UTC、算用 aware、展示转本地——三条铁律。',
          '`replace(tzinfo=)` 不转换，只贴标签。',
          '月份长度用 `calendar`，别手写。',
        ],
      },
      {
        id: 'py-encoding',
        title: '多语言文本与编码',
        lead: '中文乱码不是「显示问题」，而是「用错了编码」。这一章从字节讲起，把 UTF-8、BOM、规范化一次说清。',
        blocks: [
          {
            t: 'p',
            text: '字符是抽象符号，字节是存储单位，编码是两者之间的映射。UTF-8 用 1–4 个字节表示一个码点，ASCII 范围与旧编码兼容，所以英文文件看起来「没变化」。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '解释「一个汉字三个字节」，并知道 `len()` 数的是码点；',
              '处理 BOM、CRLF 与不合法字节；',
              '用 NFC/NFD 规范化解决「看起来一样却不相等」。',
            ],
          },
          { t: 'h', text: '字节与字符' },
          {
            t: 'code',
            lang: 'python',
            title: '例 38-1 三种长度',
            code: `text = "中文A"

print(len(text))                       # 3 个码点
raw = text.encode("utf-8")
print(len(raw))                        # 7 个字节：3 + 3 + 1
print(raw.hex())                       # e4b8ad e69687 41

print(raw.decode("utf-8"))             # 中文A
print(b"\\xe4\\xb8\\xad".decode("utf-8"))  # 中`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'GBK 解码 UTF-8 会报错或乱码',
            text: 'Windows 上 `open()` 不写 `encoding` 会用本地代码页。读取别人给的 CSV 时必写 `encoding="utf-8"`，必要时先探测（`charset-normalizer`）。',
          },
          { t: 'h', text: 'BOM 与换行' },
          {
            t: 'code',
            lang: 'python',
            title: '例 38-2 处理 Excel 导出的 BOM',
            code: `from pathlib import Path

path = Path("from_excel.csv")
text = path.read_text(encoding="utf-8-sig")   # 自动去掉 BOM
print(text.splitlines()[0])                   # 首行不会带 \\ufeff`,
          },
          {
            t: 'p',
            text: '带 BOM 的文件用 `utf-8` 打开，第一行开头会多一个不可见字符，导致「表头明明一样却匹配不上」。写文件给 Excel 看时用 `utf-8-sig`，其余场景用 `utf-8`。',
          },
          { t: 'h', text: '规范化：看起来一样但不相等' },
          {
            t: 'code',
            lang: 'python',
            title: '例 38-3 NFC 与 NFD',
            code: `import unicodedata

a = "é"                      # 单码点 U+00E9
b = "e\\u0301"               # e + 组合重音符

print(a == b)                # False
print(len(a), len(b))        # 1 2

print(unicodedata.normalize("NFC", a) == unicodedata.normalize("NFC", b))  # True`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '比较前先规范化',
            text: '用户名、搜索关键词、标签去重，都应先 `NFC` 再比较。否则「同一个字」在数据库里会变成两条记录。',
          },
          { t: 'h', text: '截断与宽度' },
          {
            t: 'code',
            lang: 'python',
            title: '例 38-4 按显示宽度截断',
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
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 38-1：读一个带 BOM 的 CSV，输出表头字段名与长度。',
              '练习 38-2：写函数判断两个字符串在 NFC 规范化后是否相等。',
              '练习 38-3：按「显示宽度」把一列中文对齐成表格。',
              '练习 38-4：解释 `b"\\xff".decode("utf-8", errors="ignore")` 的结果与风险。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 38-4 参考',
            text: '结果为空字符串：非法字节被丢弃。`ignore` 会静默丢数据，除日志脱敏外不建议使用；`replace` 至少留下可见标记。',
          },
        ],
        takeaways: [
          '`len()` 数码点，字节数要 `encode` 之后再看。',
          '读 Excel 导出用 `utf-8-sig`，其余用 `utf-8`。',
          '比较文本前先 `NFC` 规范化。',
        ],
      },
      {
        id: 'py-idempotency',
        title: '缓存、幂等与重试',
        lead: '分布式系统里没有「只执行一次」，只有「重复执行也安全」。这一章讲怎么让操作可以安全重放。',
        blocks: [
          {
            t: 'p',
            text: '幂等（idempotency）指同样的请求执行一次与执行多次结果相同。重试、消息重投、用户连点，都会让「执行多次」成为常态。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用幂等键把「插入」变成「存在则忽略」；',
              '设计可安全重试的写操作；',
              '知道缓存失效的三种策略与各自的坑。',
            ],
          },
          { t: 'h', text: '幂等键' },
          {
            t: 'code',
            lang: 'python',
            title: '例 39-1 用唯一键去重',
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
        return "already charged"      # 重复请求：不重复扣款`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '幂等键由调用方生成',
            text: '由客户端为「一次业务意图」生成 UUID，重试时复用同一个键。服务端只负责「见过就返回旧结果」，不需要猜。',
          },
          { t: 'h', text: '让写操作可重放' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**用状态机代替计数**：`status = "paid"` 而不是 `balance += 1`；',
              '**带版本号**：`UPDATE ... WHERE version = ?`，冲突就重读；',
              '**先写日志再执行**：崩溃后能根据日志补做（outbox 模式）。',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 39-2 乐观锁重试',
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
          { t: 'h', text: '缓存三件事' },
          {
            t: 'table',
            head: ['问题', '做法', '坑'],
            rows: [
              ['什么时候写缓存', '读多写少、计算昂贵', '写多时缓存反而拖慢'],
              ['什么时候失效', '写后删缓存（不是更新）', '更新缓存会与并发读打架'],
              ['过期时间', '一律设 TTL', '永不过期的缓存最终一定不一致'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 39-3 带 TTL 的简单缓存',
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
            title: '缓存雪崩',
            text: '同一时刻大量键一起过期，会把压力瞬间打回数据库。给 TTL 加随机抖动（±10%），能把这个尖峰摊平。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 39-1：把例 39-1 改成「重复请求返回第一次的结果」，而不只是提示已存在。',
              '练习 39-2：给 `TtlCache` 加容量上限与「最少使用淘汰」。',
              '练习 39-3：解释为什么「先更新数据库再删除缓存」仍可能出现不一致。',
              '练习 39-4：为一次「发送邮件」设计幂等方案。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 39-3 参考',
            text: '删除缓存失败、或读请求在删除前把旧值写回缓存，都会留下脏数据。常见补救是延迟双删 + TTL 兜底，并接受短时间不一致。',
          },
        ],
        takeaways: [
          '幂等键由调用方生成，服务端只认「见过没有」。',
          '写操作尽量用状态与版本号，别用累加。',
          '缓存必须设 TTL，TTL 要加抖动；写后删缓存而不是更新。',
        ],
      },
      {
        id: 'py-config',
        title: '配置与环境变量',
        lead: '把配置写死在代码里，等于每次改端口都要重新发版。这一章讲怎么让同一份代码在不同环境跑起来。',
        blocks: [
          {
            t: 'p',
            text: '配置的来源有优先级：命令行参数 > 环境变量 > 配置文件 > 默认值。优先级固定，排查「为什么连的是测试库」才有据可查。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用环境变量覆盖默认配置，并在启动时校验；',
              '把敏感信息与代码分开，绝不提交到仓库；',
              '让配置错误在启动时立刻失败，而不是运行到一半才炸。',
            ],
          },
          { t: 'h', text: '分层读取' },
          {
            t: 'code',
            lang: 'python',
            title: '例 40-1 一份可校验的配置',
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
            raise ValueError(f"APP_PORT 不是整数: {port_text!r}") from err

        if not 1 <= port <= 65535:
            raise ValueError(f"端口超出范围: {port}")
        if not token:
            raise ValueError("缺少 APP_TOKEN")

        return cls(db_path=db_path, port=port, debug=os.environ.get("APP_DEBUG") == "1", token=token)`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '启动时校验，快速失败',
            text: '配置错误留到运行中期才暴露，排查成本是启动时报错的十倍。把所有校验集中在 `from_env()`，程序一启动就知道能不能跑。',
          },
          { t: 'h', text: '密钥不进仓库' },
          {
            t: 'code',
            lang: 'text',
            title: '例 40-2 三个文件的角色',
            code: `# .env.example（提交到仓库，只有占位）
APP_DB=data/app.db
APP_PORT=8000
APP_TOKEN=change-me

# .env（本地真实值，写进 .gitignore）
APP_TOKEN=sk-live-xxxxx

# 代码里读：os.environ，不要读 .env 文件本身
# 加载器（python-dotenv / 启动脚本）负责把 .env 灌进环境变量`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '日志里不要打印配置对象',
            text: '`print(config)` 会把 token 一起打出来。给密钥字段加 `repr=False`（dataclass 支持 `field(repr=False)`），或打印前脱敏。',
          },
          { t: 'h', text: '多环境' },
          {
            t: 'code',
            lang: 'python',
            title: '例 40-3 一份代码三种环境',
            code: `PROFILES = {
    "dev": {"debug": True, "db": "data/dev.db"},
    "test": {"debug": False, "db": ":memory:"},
    "prod": {"debug": False, "db": "/var/lib/app/app.db"},
}


def load(profile: str) -> dict:
    if profile not in PROFILES:
        raise ValueError(f"未知环境: {profile}，可选 {list(PROFILES)}")
    return dict(PROFILES[profile])`,
          },
          {
            t: 'p',
            text: '环境差异用同一份 schema 表达，测试里可以整体替换。不要在业务代码里写 `if os.environ["APP_ENV"] == "prod"`——那会把环境判断散落各处。',
          },
          { t: 'h', text: '命令行覆盖' },
          {
            t: 'code',
            lang: 'python',
            title: '例 40-4 参数优先级',
            code: `import argparse
import os


def resolve_port(argv=None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, help="覆盖 APP_PORT")
    args = parser.parse_args(argv)

    if args.port:
        return args.port
    return int(os.environ.get("APP_PORT", "8000"))


print(resolve_port([]))                    # 环境变量或默认
print(resolve_port(["--port", "9000"]))    # 命令行最高`,
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 40-1：给 `Config` 加 `log_level`，只接受 DEBUG/INFO/WARN/ERROR。',
              '练习 40-2：写一个 `.env` 加载器（30 行内），支持 `#` 注释与引号。',
              '练习 40-3：解释为什么「默认值里写生产地址」是危险的设计。',
              '练习 40-4：给配置对象加脱敏的 `__repr__`。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 40-3 参考',
            text: '默认值会在「忘了配」时静默连到生产，造成误操作。默认值应当是「本地、安全、会明显报错」的，比如 `localhost` 或空值。',
          },
        ],
        takeaways: [
          '优先级：命令行 > 环境变量 > 配置文件 > 默认值。',
          '配置在启动时集中校验，错了立刻退出。',
          '密钥只放环境变量，`.env.example` 只写占位。',
        ],
      },
      {
        id: 'py-logging',
        title: '日志与可观测性',
        lead: '出了问题才想起日志，通常已经晚了。日志要在写代码时就设计：谁会读、读它想回答什么问题。',
        blocks: [
          {
            t: 'p',
            text: '可观测性三件套：日志（发生了什么）、指标（有多少）、追踪（一次请求走了哪条路）。单机工具至少要把日志写对。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 logging 的层级与 handler，而不是满地 print；',
              '日志里带上下文（请求 id、用户、耗时）；',
              '知道什么不该写进日志（密码、token、完整身份证号）。',
            ],
          },
          { t: 'h', text: '层级与输出' },
          {
            t: 'code',
            lang: 'python',
            title: '例 41-1 两个 handler：控制台 + 文件',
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

logger.info("启动完成 port=%s", 8000)`,
          },
          {
            t: 'p',
            text: '`%s` 占位而不是 f-string：只有真的要输出时才会格式化，日志级别被过滤时省下字符串拼接的开销。',
          },
          { t: 'h', text: '上下文与请求 id' },
          {
            t: 'code',
            lang: 'python',
            title: '例 41-2 用 LoggerAdapter 带上请求 id',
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
log.info("开始同步")
log.info("同步完成 rows=%d", 12)`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '一条日志要能回答三个问题',
            text: '发生了什么、在哪个对象上、结果如何。`同步完成 rows=12` 比 `done` 有用一百倍。',
          },
          { t: 'h', text: '不该记的东西' },
          {
            t: 'list',
            items: [
              '密码、token、cookie、完整卡号；',
              '完整身份证号、手机号（需要时脱敏保留后四位）；',
              '大段二进制内容（改为记录长度与哈希）。',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 41-3 脱敏函数',
            code: `def mask(value: str, keep: int = 4) -> str:
    if len(value) <= keep:
        return "*" * len(value)
    return "*" * (len(value) - keep) + value[-keep:]


print(mask("13800138000"))     # ********8000
print(mask("sk-live-abcd1234"))`,
          },
          { t: 'h', text: '从日志到指标' },
          {
            t: 'p',
            text: '日志适合追因，指标适合看趋势。哪怕不上监控系统，也可以在进程内累计几个计数：请求数、失败数、平均耗时，退出时打印一行摘要。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 41-4 极简指标',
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
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 41-1：把项目里所有 `print` 换成 `logger.info`，并区分 info/warning/error。',
              '练习 41-2：给日志加 `%(process)d` 与 `%(threadName)s`，观察并发时的输出。',
              '练习 41-3：写一个 `mask_email`，保留 @ 前首字母与域名。',
              '练习 41-4：解释为什么「日志里打印完整请求体」在多数业务里是风险。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 41-4 参考',
            text: '请求体常含密码、token、个人身份信息；日志会被复制、导出、长期保存，泄漏面远大于数据库。默认不记，需要时按字段白名单记录。',
          },
        ],
        takeaways: [
          '用 logging 的分层与 handler，别满地 print。',
          '日志带上下文：请求 id、对象、结果。',
          '敏感字段默认不记；需要时先脱敏。',
        ],
      },
      {
        id: 'py-refactor',
        title: '读代码与重构',
        lead: '大多数时间你不在写新代码，而在读旧代码。会读，才会改；会改，才叫重构。',
        blocks: [
          {
            t: 'p',
            text: '重构的定义是：不改变外部行为的前提下，改善内部结构。关键词是「不改变行为」——所以重构前要有测试，重构后要能证明行为没变。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用「入口 → 数据流 → 边界」三步读陌生代码；',
              '认出五种常见的坏味道并知道对应手法；',
              '用「小步 + 测试」的方式安全重构。',
            ],
          },
          { t: 'h', text: '读代码的三步' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**找入口**：`__main__`、`main()`、路由注册、命令行子命令——从哪儿开始执行；',
              '**跟数据**：一份输入从哪来、经过哪些函数、变成什么结构、最后写到哪；',
              '**看边界**：哪里读外部（文件、网络、时间、随机），哪里写外部。边界之外都是可测的纯逻辑。',
            ],
          },
          {
            t: 'p',
            text: '不要从第一个文件开始逐行读。先画出上面三条线，再回头看细节；否则容易陷进一个与主线无关的工具函数里。',
          },
          { t: 'h', text: '五种坏味道' },
          {
            t: 'table',
            head: ['坏味道', '症状', '手法'],
            rows: [
              ['过长函数', '一屏看不完、注释分节', '提取函数，每段一个名字'],
              ['重复代码', '同样三行出现四次', '提取函数或参数化'],
              ['长参数表', '六个以上参数', '引入配置对象 / dataclass'],
              ['可变全局状态', '模块级 dict 到处改', '装进类，显式传参'],
              ['注释解释代码', '「这里减一是因为…」', '改名或提取，让代码自解释'],
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 42-1 一次小重构',
            code: `# 改前：一个函数混了读、算、写
def run(path):
    lines = open(path).read().splitlines()
    total = 0
    for line in lines:
        if line and not line.startswith("#"):
            total += int(line.split(",")[1])
    print(total)


# 改后：三步各有名字，且能单独测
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
            title: '重构的验收标准',
            text: '重构前后，同一组测试必须全绿；外部可见的接口、输出、副作用不能变。做不到这两条，那叫「重写」。',
          },
          { t: 'h', text: '小步前进' },
          {
            t: 'code',
            lang: 'text',
            title: '例 42-2 一次只改一件事',
            code: `1. 加测试，覆盖现有行为（哪怕写得丑）
2. 提取一个函数，跑测试
3. 改名，跑测试
4. 移动文件，跑测试
5. 删旧代码，跑测试

# 每一步都能回退，才不会在第三步发现全盘错了`,
          },
          {
            t: 'p',
            text: '重构最怕「顺手改个需求」。需求改动会让测试同时失真，出了问题分不清是重构引入还是需求引入。先重构、提交，再改需求。',
          },
          { t: 'h', text: '删代码的勇气' },
          {
            t: 'list',
            items: [
              '没人调用的函数直接删，版本控制会记得它；',
              '注释掉的代码块删掉，别留「以防万一」；',
              '"TODO: 以后优化" 写成 issue，而不是留在代码里。',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '被注释的代码是负债',
            text: '它不会被测试覆盖，也不会被格式化，半年后没人敢删。需要它时从历史里取回来，成本很低。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 42-1：找一段自己写过的、超过 50 行的函数，按例 42-1 的方式拆成三个。',
              '练习 42-2：给拆完的每个函数写一个测试，证明行为未变。',
              '练习 42-3：在项目里找出三处重复代码，评估是否值得提取。',
              '练习 42-4：解释为什么「重构前先加测试」比「重构后再补测试」可靠。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 42-4 参考',
            text: '重构后再补的测试，只能证明「重构后的行为」，无法证明与原行为一致；重构前的测试是唯一的行为基线。',
          },
        ],
        takeaways: [
          '读代码先找入口、跟数据、看边界，别从第一行读。',
          '重构 = 行为不变 + 结构变好，验收靠测试。',
          '小步提交，一次只改一件事。',
        ],
      },
      {
        id: 'py-service',
        title: '从脚本到服务',
        lead: '脚本跑完就结束，服务要一直活着：接收请求、优雅退出、能被监控、坏了能回滚。这一章讲清这条界线。',
        blocks: [
          {
            t: 'p',
            text: '把脚本变成服务，需要补上五件事：常驻进程、健康检查、配置与日志、优雅停机、可回滚的部署。缺任何一件，线上就会在某个夜里出问题。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用标准库起一个最小 HTTP 服务，理解请求/响应模型；',
              '实现 `/health` 与 `/ready`，让外部能判断服务状态；',
              '写出收到退出信号时「先停止接新请求、再处理完手头的」的停机逻辑。',
            ],
          },
          { t: 'h', text: '最小 HTTP 服务' },
          {
            t: 'code',
            lang: 'python',
            title: '例 44-1 http.server 讲原理',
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
        # 默认实现直接写 stderr，生产里应换成 logging
        return


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8000), Handler)
    server.serve_forever()`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'http.server 只适合演示',
            text: '它没有路由、没有中间件、没有请求体解析、没有超时保护。真实服务用 FastAPI / Flask / Django；但先用它跑通一次，能看清 WSGI/ASGI 到底在做什么。',
          },
          { t: 'h', text: '健康检查分两种' },
          {
            t: 'table',
            head: ['端点', '回答什么', '失败时'],
            rows: [
              ['`/health`（liveness）', '进程还活着吗', '重启进程'],
              ['`/ready`（readiness）', '依赖都通吗，能接流量吗', '从负载均衡摘掉，不重启'],
            ],
          },
          {
            t: 'p',
            text: '把两者混成一个端点是常见错误：数据库暂时连不上时，负载均衡应该把流量切走，而不是把进程杀掉重启——重启解决不了下游故障，只会让恢复更慢。',
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 44-2 带依赖检查的 ready',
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
          { t: 'h', text: '优雅停机' },
          {
            t: 'code',
            lang: 'python',
            title: '例 44-3 收到信号后有序退出',
            code: `import signal
import threading
import time

stopping = threading.Event()


def handle_signal(signum, _frame):
    print("收到信号", signum, "开始停机")
    stopping.set()


signal.signal(signal.SIGINT, handle_signal)
signal.signal(signal.SIGTERM, handle_signal)

# 主循环：不再接新任务，把手上的处理完
while not stopping.is_set():
    time.sleep(0.1)

print("停止接收新请求，等待在途任务…")
# 这里等线程池 / 连接池收尾，再关闭数据库
print("已退出")`,
          },
          {
            t: 'p',
            text: '这个顺序也可以用一句话记：**先关门，再送客，最后关灯**。门是监听端口，客是正在处理的请求，灯是数据库连接与日志管道。顺序错了，送客时门还开着，新客会涌进来；关灯太早，客人摸黑出门，留下一串本不该出现的异常。',
          },

          {
            t: 'note',
            tone: 'key',
            title: '停机顺序很重要',
            text: '先停止接新请求 → 等在手任务完成（有上限）→ 关闭连接池 → 刷日志。反过来会让在途请求拿到已关闭的连接，报一堆无关的错误。',
          },
          { t: 'h', text: '部署：可回滚才算上线' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**版本化产物**：构建出带版本号的包/镜像，服务器上不现场改代码；',
              '**启动前置校验**：配置、迁移、端口占用，任何一项失败就退出；',
              '**灰度或分批**：先一台，观察 error 率与延迟，再全量；',
              '**回滚演练**：上线前先确认「回滚到上一版」是一条命令，而不是一场事故。',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 44-4 一个最小启动脚本',
            code: `#!/usr/bin/env bash
set -euo pipefail

APP_DIR=/opt/wordbook
VERSION=$(cat "$APP_DIR/CURRENT")

cd "$APP_DIR/releases/$VERSION"
python -m venv .venv
.venv/bin/pip install --no-cache-dir -r requirements.txt

.venv/bin/python -m wordbook.server --check   # 配置与迁移预检，失败则退出
exec .venv/bin/python -m wordbook.server`,
          },
          {
            t: 'p',
            text: '`--check` 是一个廉价但极有效的开关：连一次数据库、跑一次迁移、校验配置，任何一步失败就以非零码退出。它把「启动到一半才炸」提前到了启动瞬间。',
          },
          { t: 'h', text: '日志轮转与磁盘' },
          {
            t: 'code',
            lang: 'python',
            title: '例 44-5 别让日志写满磁盘',
            code: `import logging
from logging.handlers import RotatingFileHandler

handler = RotatingFileHandler(
    "logs/app.log",
    maxBytes=10 * 1024 * 1024,     # 10 MB 一份
    backupCount=5,                 # 最多保留 5 份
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
            title: '磁盘满是最常见的线上故障',
            text: '日志不轮转、临时文件不清理、备份无限增长，最终都会把磁盘写满。监控磁盘水位，比监控 CPU 更能提前发现问题。',
          },
          { t: 'h', text: '备份与恢复' },
          {
            t: 'list',
            items: [
              '数据库每天全量 + 每小时增量，备份文件要异地存一份；',
              '备份必须能恢复：定期在空环境里演练一次，否则等于没有；',
              '保留三代，防止「最新备份也是坏的」。',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '例 44-6 备份前先校验',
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
            text: '备份写一份摘要，恢复前先比对。看起来多此一举，直到某次磁盘故障后你发现备份文件只有一半——那时摘要就是唯一能救你的证据。',
          },
          {
            t: 'p',
            text: '还有一个前置判断：这件事到底该不该做成服务。如果只是每天跑一次的批处理，定时任务（cron / 计划任务）比常驻服务简单得多——没有端口、没有并发、没有健康检查，出问题看日志重跑即可。服务是为「持续接收请求」付的代价，不该为了「显得正式」而付。',
          },
          { t: 'h', text: '监控三条线' },
          {
            t: 'table',
            head: ['看什么', '阈值示例', '说明'],
            rows: [
              ['错误率', '5xx 占比 > 1%（5 分钟）', '先于用户投诉发现故障'],
              ['延迟', 'p95 > 800ms', '平均值会掩盖长尾'],
              ['饱和度', 'CPU > 80% 或磁盘 > 85%', '资源耗尽前有窗口处理'],
              ['积压', '队列长度持续增长', '消费能力不足或下游变慢'],
              ['存活', '`/health` 连续失败 3 次', '进程卡死，重启可解'],
            ],
          },
          {
            t: 'p',
            text: '告警宁少勿多：每一条都要对应一个「收到后该做什么」。没有处置动作的告警只会让人麻木，最后连真的故障也没人看。',
          },
          { t: 'h', text: '反向代理与 HTTPS' },
          {
            t: 'p',
            text: 'Python 服务几乎不会直接暴露在公网：前面放一层 Nginx 或 Caddy 负责 TLS、静态文件、限流与请求大小限制，应用只监听 `127.0.0.1`。这样证书轮换、gzip、慢连接防护都不用写进业务代码。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 44-7 Nginx 的最小配置',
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
            text: '`X-Forwarded-*` 三个头必须传：应用要靠它们还原真实客户端 IP 与协议，否则日志里全是 127.0.0.1，生成的重定向链接也会退回 http。反过来，应用不能无条件相信这些头——只有来自代理的请求才可信。',
          },
          {
            t: 'note',
            tone: 'warn',
            title: '只监听回环地址',
            text: '应用绑定 `0.0.0.0` 而防火墙又开着端口，等于绕过代理直接暴露明文 HTTP。绑定 `127.0.0.1`，让代理成为唯一入口。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 44-1：用 `http.server` 实现 `/health` 与 `/ready`，并让 `/ready` 检查一个不存在的文件时返回 503。',
              '练习 44-2：给例 44-3 加上「最多等 10 秒，超时就强退」的逻辑。',
              '练习 44-3：写一个 `--check` 子命令，校验配置与数据库连接。',
              '练习 44-4：为你的项目设计一份「上线检查清单」，至少 8 条。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 44-4 参考',
            text: '配置项齐全、迁移已跑、磁盘余量、日志可写、健康检查通过、回滚命令演练过、监控与告警已接入、值班人知道这次上线。',
          },
        ],
        takeaways: [
          'liveness 与 readiness 分开：一个决定重启，一个决定摘流量。',
          '停机顺序：停接新请求 → 等在手任务 → 关连接 → 刷日志。',
          '可回滚、可预检、可监控，才算真正上线。',
        ],
      },
      {
        id: 'py-appendix',
        title: '附录：术语表与错误速查',
        lead: '卡住时按症状查。这一章不按知识顺序，按「你看到什么」排列。',
        blocks: [
          { t: 'h', text: '错误速查' },
          {
            t: 'table',
            head: ['症状', '多半是', '先做什么'],
            rows: [
              ['`NameError`', '名字拼错，或用前没赋值', '看拼写与作用域，`print(dir())`'],
              [
                '`TypeError: can only concatenate str`',
                '字符串与数字相加',
                '`print(type(x))`，显式 `str()`',
              ],
              [
                '`ValueError: invalid literal for int()`',
                '`int("abc")`',
                '检查输入，用 `try/except` 兜',
              ],
              ['`IndexError`', '下标越界', '`len()` 与边界，切片不报错但索引会'],
              ['`KeyError`', '字典没这个键', '`get` 或 `in` 判断'],
              ['`AttributeError`', '对象没这个方法', '可能拿到了 `None`，先打印类型'],
              ['`UnboundLocalError`', '函数内赋值让名字变局部', '看是否缺 `global`/`nonlocal`'],
              [
                '`ModuleNotFoundError`',
                '包没装，或虚拟环境不对',
                '`pip show 包名`，确认解释器路径',
              ],
              ['`RecursionError`', '递归没有出口', '检查基准情形'],
              ['`StopIteration` 逃逸', '手动 `next()` 没兜异常', '用 `next(it, default)`'],
            ],
          },
          { t: 'h', text: '行为速查' },
          {
            t: 'table',
            head: ['写法', '结果', '提醒'],
            rows: [
              ['`a = b`（列表）', '两个名字一个对象', '要副本就 `b.copy()`'],
              ['`def f(x, box=[])`', '默认值只建一次', '改用 `None`'],
              ['`x = lst.sort()`', '`x` 是 `None`', '用 `sorted`'],
              ['`0.1 + 0.2 == 0.3`', '`False`', '用 `math.isclose`'],
              ['`"a" * 3`', '`"aaa"`', '列表同理，但共享引用要小心'],
              ['`dict.fromkeys(words)`', '去重且保序', '值都是 `None`'],
              ['`list(range(3))`', '`[0, 1, 2]`', '左闭右开'],
              ['`it = iter(xs)`', '只能遍历一次', '需要复用就重建'],
            ],
          },
          { t: 'h', text: '术语表' },
          {
            t: 'table',
            head: ['术语', '解释', '章'],
            rows: [
              ['对象 / 名字', '内存里的值 / 指向它的标签', '3'],
              ['可变性', '状态能否原地改变', '3'],
              ['迭代协议', '`__iter__` + `__next__`', '10'],
              ['生成器', '用 `yield` 暂停的函数', '10'],
              ['上下文管理器', '`with` 背后成对调用的对象', '12'],
              ['装饰器', '接收函数返回函数的高阶函数', '23'],
              ['闭包', '函数 + 它捕获的环境', '9'],
              ['鸭子类型', '看行为不看类型', '14'],
              ['MRO', '多继承的方法查找顺序', '15'],
              ['GIL', 'CPython 的全局解释器锁', '20'],
              ['原子写', '临时文件 + 替换，避免半份数据', '18'],
              ['幂等', '重复执行结果一致', '21'],
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '真的卡住时',
            text: '把问题缩到三行：最小可复现输入、最小代码、期望与实际。能缩到三行，答案通常自己就出现了。',
          },
        ],
        takeaways: [
          '错误类型决定了排查方向，先认类型再读堆栈。',
          '「看起来对但结果错」的，多半是可变对象或整数除法。',
          '把问题缩到三行，是最有效的调试方法。',
        ],
      },
      {
        id: 'py-reference',
        title: '附录 B：标准库速查与学习路径',
        lead: '这一章是工具书：写代码时按需查表，不必背。',
        blocks: [
          { t: 'h', text: '标准库速查' },
          {
            t: 'table',
            head: ['模块', '常用接口', '典型用途'],
            rows: [
              ['`pathlib`', '`Path`、`glob`、`read_text`', '路径与文件操作'],
              ['`os`', '`environ`、`replace`、`makedirs`', '环境变量、原子替换'],
              ['`sys`', '`argv`、`path`、`exit`、`stdout`', '解释器与进程'],
              ['`json`', '`dumps`、`loads`', '结构化文本'],
              ['`csv`', '`DictReader`、`DictWriter`', '表格读写'],
              ['`datetime`', '`datetime`、`timedelta`、`timezone`', '时间与日期'],
              ['`zoneinfo`', '`ZoneInfo`', '时区'],
              ['`re`', '`compile`、`search`、`sub`', '文本匹配'],
              ['`collections`', '`Counter`、`defaultdict`、`deque`', '计数、分组、队列'],
              ['`itertools`', '`islice`、`chain`、`groupby`', '迭代器组合'],
              ['`functools`', '`wraps`、`lru_cache`、`partial`', '高阶函数工具'],
              ['`dataclasses`', '`dataclass`、`field`', '数据类'],
              ['`typing`', '`Optional`、`Protocol`、`TypedDict`', '类型注解'],
              ['`sqlite3`', '`connect`、`Row`', '本地数据库'],
              ['`argparse`', '`ArgumentParser`、`add_subparsers`', '命令行'],
              ['`logging`', '`getLogger`、`Handler`、`Formatter`', '日志'],
              ['`unittest` / `pytest`', '`TestCase` / `assert`、`raises`', '测试'],
              ['`unittest.mock`', '`patch`、`MagicMock`', '测试替身'],
              ['`threading`', '`Thread`、`Lock`、`Event`', '线程'],
              ['`multiprocessing`', '`Pool`、`Process`', '多进程'],
              ['`asyncio`', '`run`、`gather`、`Semaphore`', '异步 IO'],
              [
                '`concurrent.futures`',
                '`ThreadPoolExecutor`、`ProcessPoolExecutor`',
                '线程/进程池',
              ],
              ['`queue`', '`Queue`、`PriorityQueue`', '生产消费'],
              ['`tempfile`', '`mkstemp`、`TemporaryDirectory`', '临时文件'],
              ['`shutil`', '`copy`、`move`、`rmtree`', '文件操作'],
              ['`hashlib`', '`sha256`、`md5`', '摘要'],
              ['`secrets`', '`token_urlsafe`、`choice`', '安全随机'],
              ['`statistics`', '`mean`、`median`、`stdev`', '统计量'],
              ['`decimal`', '`Decimal`、`getcontext`', '精确十进小数'],
              ['`fractions`', '`Fraction`', '有理数'],
              ['`unicodedata`', '`normalize`、`east_asian_width`', '文本规范化'],
              ['`textwrap`', '`fill`、`shorten`', '文本排版'],
              ['`time`', '`perf_counter`、`sleep`', '计时与等待'],
              ['`random`', '`Random`、`choices`、`seed`', '随机'],
              ['`enum`', '`Enum`、`auto`', '枚举'],
              ['`abc`', '`ABC`、`abstractmethod`', '抽象基类'],
              ['`contextlib`', '`contextmanager`、`suppress`', '上下文工具'],
              ['`io`', '`StringIO`、`BytesIO`', '内存流'],
              ['`subprocess`', '`run`、`Popen`', '调用外部命令'],
              ['`platform`', '`system`、`python_version`', '平台信息'],
            ],
          },
          { t: 'h', text: '内置函数速查' },
          {
            t: 'table',
            head: ['函数', '作用', '常见误用'],
            rows: [
              ['`enumerate`', '带下标遍历', '忘记 `start=1`'],
              ['`zip`', '并行遍历', '长度不等时静默截断'],
              ['`sorted`', '返回新列表', '误以为原地排序'],
              ['`reversed`', '反向迭代器', '对已耗尽的迭代器无效'],
              ['`any/all`', '短路判断', '传了生成器后无法复用'],
              ['`map/filter`', '惰性转换', '在 Python 3 返回迭代器'],
              ['`sum`', '求和', '对字符串求和报错'],
              ['`min/max`', '最值', '空序列要 `default=`'],
              ['`isinstance`', '类型判断', '与 `type()==` 混用'],
              ['`getattr`', '动态取属性', '拼错属性名静默失败'],
              ['`vars`', '取 `__dict__`', '对 `__slots__` 类无效'],
              ['`callable`', '是否可调用', '类也可调用'],
            ],
          },
          { t: 'h', text: '值得装的第三方库' },
          {
            t: 'table',
            head: ['包', '解决什么', '什么时候才装'],
            rows: [
              ['`requests` / `httpx`', 'HTTP 客户端', '标准库太啰嗦、需要连接池时'],
              ['`pydantic`', '数据校验与序列化', '接口边界要严格校验时'],
              ['`fastapi` / `flask`', 'Web 服务', '确实要对外提供接口时'],
              ['`sqlalchemy`', 'ORM 与连接池', '表多、查询复杂，或要换数据库时'],
              ['`pandas`', '表格计算', '数据超过几十万行、需要分组聚合时'],
              ['`pytest`', '测试', '任何超过 200 行的项目'],
              ['`ruff`', '格式化 + 静态检查', '第一个项目就该有'],
              ['`mypy` / `pyright`', '类型检查', '多人协作前'],
              ['`rich`', '终端美化与表格', 'CLI 要给人看时'],
              ['`tenacity`', '重试策略', '手写退避逻辑超过两处时'],
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '先写出来，再决定装什么',
            text: '不要一开始就选框架。用标准库把核心逻辑写通，你会更清楚自己需要哪一层抽象，也更容易判断一个库值不值得引入。',
          },
          { t: 'h', text: '学习路径' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**第 1 周**：装环境、跑通例子、写 20 个小脚本（文件改名、批量统计、格式转换）；',
              '**第 2–3 周**：把脚本拆成模块，学会写测试，给每个脚本加 `if __name__`；',
              '**第 4–6 周**：选一个方向深入——数据处理、Web 后端、自动化运维、爬虫；',
              '**第 7–8 周**：读一个真实开源项目的源码，按第 42 章的三步走；',
              '**长期**：每写一个新功能，同时写一个测试；每修一个 bug，补一条回归测试。',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '怎么练最有效',
            text: '不要抄教程。定一个自己真的需要的小工具（记账、单词本、日志分析），从空目录写到能安装，遇到问题再查。卡住的地方才是学习发生的地方。',
          },
          {
            t: 'p',
            text: '查文档的顺序：先在 REPL 里 `help(对象)` 看签名与说明，再搜官方文档的教程章节，最后才看博客。博客可能写于 Python 2 时代，签名早就变了；`help()` 反映的是你机器上这一版解释器的真实行为，永远最新。',
          },
          { t: 'h', text: '常见误区' },
          {
            t: 'table',
            head: ['误区', '实际情况'],
            rows: [
              ['「先学完语法再写项目」', '语法永远学不完，项目会逼你学对的部分'],
              ['「用框架就不用懂语言」', '框架报错时，还是要回到对象与作用域'],
              ['「性能靠猜」', '先测量；九成瓶颈不在你猜的地方'],
              ['「测试是额外工作」', '测试是让你敢改代码的前提'],
              ['「代码越短越好」', '可读性优先于行数；一行嵌套三层不如三行直白'],
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '最后一句话',
            text: 'Python 的语法两周就能学完，工程能力要几年。区别不在知道多少库，而在「能不能把一个想法稳定地做成别人可用的工具」。这门课的每一章，都是朝这个方向走一步。',
          },
        ],
        takeaways: [
          '标准库覆盖了八成的日常需求，先查再装包。',
          '学习路径：小脚本 → 模块与测试 → 方向深入 → 读源码。',
          '能力的分水岭是「能交付」，不是「知道」。',
        ],
      },
      {
        id: 'py-traps',
        title: '附录 C：五十个常见陷阱与修法',
        lead: '按「症状 → 原因 → 改法」排列，可以当查错表用。每一条都来自真实代码里的坑。',
        blocks: [
          {
            t: 'p',
            text: '下面这五十条不按难度排，按「你最容易在哪一步踩到」排：数据、控制流、函数、对象、文件、并发、工程。看到熟悉的症状，直接跳到对应条目。',
          },
          { t: 'h', text: '数据与类型' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              [
                '`0.1 + 0.2 != 0.3`',
                '二进制浮点无法精确表示十进制小数',
                '金额用 `Decimal` 或整数分，比较用 `isclose`',
              ],
              ['`-7 // 2` 得 -4', '`//` 是向下取整，不是向零取整', '需要向零取整用 `int(-7 / 2)`'],
              ['`int("1.5")` 报错', '`int` 只接受整数字面量', '先 `float` 再 `int`，或 `Decimal`'],
              ['`True + True` 得 2', '`bool` 是 `int` 子类', '别把布尔当整数运算'],
              [
                '`round(2.5)` 得 2',
                '银行家舍入（四舍六入五取偶）',
                '需要四舍五入用 `Decimal(...).quantize()`',
              ],
              ['大整数运算变慢', '超出机器字长后变成多字长算法', '极端场景用 `numpy` 或换算法'],
              ['`"1" + 1` 报错', '类型不匹配', '显式 `str()` 或 `int()`，别指望自动转换'],
            ],
          },
          { t: 'h', text: '容器与可变性' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              ['改 b 影响了 a', '`b = a` 只是别名', '`a.copy()` / `list(a)` / `deepcopy`'],
              [
                '二维列表改一格全变',
                '`[[0]*3]*3` 三行是同一列表',
                '用推导式 `[[0]*3 for _ in range(3)]`',
              ],
              ['默认参数 `[]` 越用越多', '默认值定义时求值一次', '`None` + 函数体内初始化'],
              ['`sort()` 之后变量变 `None`', '原地排序返回 `None`', '要新列表用 `sorted()`'],
              ['`in` 判断很慢', '在列表上是 O(n)', '换成 `set` / `dict`'],
              ['字典遍历时改大小报错', '迭代器失效', '遍历 `list(d)` 或生成新字典'],
              ['集合顺序每次都不同', '集合不保序', '需要顺序用 `dict.fromkeys`'],
              ['`[[1,2]] * 2` 改一个都变', '浅拷贝共享内层', '`copy.deepcopy` 或逐项构造'],
            ],
          },
          { t: 'h', text: '控制流' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              [
                '`for ... else` 不按预期执行',
                '`else` 只在没 `break` 时执行',
                '检查循环里是否有 `break` 或 `return`',
              ],
              ['循环删元素漏掉一半', '删除后索引前移', '倒序遍历或生成新列表'],
              ['`while` 不退出', '条件变量没更新', '在循环体内显式更新，或加计数上限'],
              ['`range(1, 10)` 少一个 10', '左闭右开', '需要含尾用 `range(1, 11)`'],
              ['`match` 全都不匹配也不报错', '缺少 `case _`', '补兜底分支'],
              ['`if x:` 把 0 当假', '真值规则', '要区分 0 与 None 时显式判断'],
              ['`and` 返回的不是布尔', '返回操作数本身', '需要布尔时套 `bool(...)`'],
            ],
          },
          { t: 'h', text: '函数与作用域' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              [
                '`UnboundLocalError`',
                '函数内赋值让名字变局部',
                '用 `global`/`nonlocal`，或改成参数传递',
              ],
              [
                '闭包里的变量都是最后一个值',
                '捕获变量而非当时的值',
                '默认参数固定：`lambda i=i: i`',
              ],
              ['装饰器后函数名变成 wrapper', '没加 `functools.wraps`', '加 `@wraps(func)`'],
              ['参数传进去改了，外面没变', '函数内重新赋值而非改对象', '改对象内容，或返回新值'],
              ['`*args` 传列表变成嵌套', '忘记解包', '调用时 `f(*items)`'],
              ['递归报 `RecursionError`', '没有基准情形或深度太大', '补基准；深递归改迭代'],
            ],
          },
          { t: 'h', text: '对象与类' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              ['类属性被所有实例共享', '可变类属性只有一份', '在 `__init__` 里创建实例属性'],
              [
                '`==` 为 True 但 set 里有两个',
                '定义了 `__eq__` 没定义 `__hash__`',
                '成对实现，或用 `frozen dataclass`',
              ],
              ['`self` 忘了写', '方法定义少了参数', '补 `self`，或用静态方法'],
              ['继承后 `super()` 报错', '父类构造参数不匹配', '统一构造签名，或显式传参'],
              [
                '`isinstance` 对协议对象为 False',
                '`isinstance` 看继承，不看行为',
                '用 `Protocol` + 结构化检查',
              ],
              ['属性赋值没校验', '直接暴露字段', '`@property` + setter'],
            ],
          },
          { t: 'h', text: '文件与 IO' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              ['中文乱码', '编码不匹配', '读写都写 `encoding="utf-8"`'],
              ['CSV 多出空行', 'Windows 换行转换', '`newline=""`'],
              ['第一行多个不可见字符', 'UTF-8 BOM', '用 `utf-8-sig` 读'],
              ['写完文件进程崩了，文件是半截', '非原子写', '临时文件 + `os.replace`'],
              ['读大文件内存爆掉', '一次性 `read()`', '逐行或用生成器'],
              ['路径拼接出错', '手写分隔符', '用 `pathlib` 的 `/`'],
              ['删文件时文件被占用', '句柄没关', '`with open` 或用完显式关闭'],
            ],
          },
          { t: 'h', text: '并发' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              ['多线程不加锁结果偏小', '`+=` 不是原子操作', '加锁或用队列'],
              ['多线程算得没更快', 'GIL 限制 CPU 密集', '改用进程池'],
              [
                'asyncio 里 `time.sleep` 卡住全部',
                '阻塞调用没让出控制权',
                '用 `await asyncio.sleep`',
              ],
              ['`gather` 一个失败全丢', '默认传播异常', '`return_exceptions=True`'],
              ['程序关不掉', '协程吞了 `CancelledError`', '捕获后必须重新 `raise`'],
              ['队列内存一直涨', '无界队列 + 消费慢', '`maxsize` + 背压'],
              ['线程池任务永远不结束', '没有超时', '`future.result(timeout=...)`'],
            ],
          },
          { t: 'h', text: '工程与依赖' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              [
                '`ModuleNotFoundError` 但明明装了',
                '解释器/虚拟环境不对',
                '`sys.executable` 与 `pip -V` 对照',
              ],
              ['本地能跑、线上找不到模块', '打包漏了包，或没装依赖', '`src` 布局 + 干净环境安装测'],
              ['改了代码没生效', '跑的是旧字节码/旧进程', '删 `__pycache__`，重启进程'],
              ['测试互相污染', '共享全局状态或数据库', '每个测试独立夹具'],
              ['CI 通过本地失败', '环境差异（版本、时区、换行）', '锁定版本，固定时区'],
              ['日志写满磁盘', '没轮转', '`RotatingFileHandler`'],
            ],
          },
          {
            t: 'p',
            text: '这张表不是用来背的，也不该从头读到尾。它的正确用法是：出错时先扫一眼「症状」列，找到最像的那一行，再按「改法」验证。验证通过后，把这条补进自己的笔记——下一次就不用再查了，而且这份笔记会越来越贴合你实际写的东西。',
          },
          {
            t: 'note',
            tone: 'key',
            title: '遇到没列出来的问题',
            text: '按这个顺序问四个问题：输入是什么、期望是什么、实际是什么、最小复现是什么。四问答完，八成问题已经定位；剩下两成，加一行日志就能看出来。这四步不跳步，排查就从碰运气变成了流程。',
          },
        ],
        takeaways: [
          '绝大多数「灵异问题」来自可变对象共享、整数除法与编码。',
          '症状表能省掉一半搜索时间；但根因永远要看最小复现。',
          '把踩过的坑补进这张表，它就成了你自己的经验库。',
        ],
      },
      {
        id: 'py-review',
        title: '附录 D：一小时复习卡',
        lead: '面试前、接手新项目前，或者只是三个月没写 Python 想找回手感——按顺序过一遍就够了。',
        blocks: [
          {
            t: 'p',
            text: '每一节给自己 5 分钟：先看「要点」，再合上屏幕默写一个最小例子，最后对照示例改错。只看不写，等于没复习。',
          },
          { t: 'h', text: '1. 对象与名字' },
          {
            t: 'list',
            items: [
              '赋值只改名字指向，不复制对象；',
              '可变对象被共享时会互相影响，复制要显式；',
              '`is` 比身份，`==` 比值；与 `None` 比较用 `is`。',
            ],
          },
          {
            t: 'code',
            lang: 'python',
            title: '五分钟默写',
            code: `a = [1, 2]
b = a
b.append(3)
print(a)          # [1, 2, 3]

c = a.copy()
c.append(4)
print(a, c)       # [1, 2, 3] [1, 2, 3, 4]
print(a is b, a == c)`,
          },
          { t: 'h', text: '2. 字符串与格式化' },
          {
            t: 'code',
            lang: 'python',
            title: '要能顺手写出',
            code: `name, score = "Ada", 0.873
print(f"{name:<6}|{score:>6.1%}|{1234567:,}")
print("a,b,c".split(","), "-".join(["x", "y"]))
print(" hello ".strip(), "AbC".casefold())`,
          },
          { t: 'h', text: '3. 容器四件套' },
          {
            t: 'table',
            head: ['容器', '什么时候用', '一个必须记住的操作'],
            rows: [
              ['`list`', '有序、可重复、频繁尾部操作', '`sort(key=...)` 原地、稳定'],
              ['`tuple`', '固定记录、可哈希', '解包 `a, *rest = xs`'],
              ['`dict`', '按键查找、计数、分组', '`d.get(k, 0)`、`items()`'],
              ['`set`', '去重、存在性判断', '`a & b`、`a - b`'],
            ],
          },
          { t: 'h', text: '4. 函数三件事' },
          {
            t: 'list',
            items: [
              '参数：位置 / 关键字 / `*args` / `**kwargs`，默认值别用可变对象；',
              '作用域：LEGB，函数内赋值会变局部；',
              '返回值：优先返回数据，别在函数里 `print` 了事。',
            ],
          },
          { t: 'h', text: '5. 迭代与推导' },
          {
            t: 'code',
            lang: 'python',
            title: '三个高频写法',
            code: `rows = [{"name": "Ada", "score": 92}, {"name": "Bob", "score": 78}]

names = [row["name"] for row in rows if row["score"] >= 80]
by_score = sorted(rows, key=lambda r: -r["score"])
total = sum(row["score"] for row in rows)
print(names, [r["name"] for r in by_score], total)`,
          },
          { t: 'h', text: '6. 异常与资源' },
          {
            t: 'code',
            lang: 'python',
            title: '标准骨架',
            code: `try:
    value = int(text)
except ValueError as err:
    raise ValueError(f"不是整数: {text!r}") from err
else:
    print("解析成功", value)
finally:
    print("无论如何都执行")

with open("a.txt", encoding="utf-8") as handle:
    print(handle.read())`,
          },
          { t: 'h', text: '7. 类的最小形态' },
          {
            t: 'code',
            lang: 'python',
            title: '能背出这四行就够',
            code: `class Account:
    def __init__(self, owner: str, balance: int = 0):
        self.owner = owner
        self.balance = balance

    def __repr__(self) -> str:
        return f"Account({self.owner!r}, {self.balance})"`,
          },
          { t: 'h', text: '8. 文件与 JSON' },
          {
            t: 'code',
            lang: 'python',
            title: '最常见的三行',
            code: `import json
from pathlib import Path

data = json.loads(Path("config.json").read_text(encoding="utf-8"))
Path("out.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")`,
          },
          { t: 'h', text: '9. 测试' },
          {
            t: 'code',
            lang: 'python',
            title: '最小测试',
            code: `import pytest


def test_split():
    assert split(10, 2) == [5, 5]


def test_invalid():
    with pytest.raises(ValueError):
        split(10, 0)`,
          },
          { t: 'h', text: '10. 工程清单' },
          {
            t: 'table',
            head: ['项目里必须有', '为什么'],
            rows: [
              ['虚拟环境 + 锁定依赖', '换机器能跑'],
              ['`pyproject.toml`', '可安装、可构建'],
              ['测试 + CI', '改动有底'],
              ['配置走环境变量', '同一份代码多环境'],
              ['日志带上下文', '出事能查'],
              ['备份与回滚', '坏的时候能退'],
            ],
          },
          {
            t: 'p',
            text: '把整本书压缩成三句话：**名字只是标签，对象才是数据**；**错误要在能处理它的那一层被接住**；**能跑、能测、能回滚，才算完成**。其余所有细节，都是这三句话在不同场景下的展开。忘了某个方法名不要紧，忘了这三条，写出来的代码就会反复踩同一类坑。',
          },
          { t: 'h', text: '复习节奏' },
          {
            t: 'p',
            text: '记忆会衰减，复习要按间隔来：当天、第二天、第四天、第七天、第十五天。每次只做两件事——默写最小例子、给上次的错处补一行注释。五轮之后，这些写法会变成肌肉记忆，遇到问题先想到「用哪个结构」，而不是「语法是什么」。',
          },
          {
            t: 'p',
            text: '如果只有十分钟，就只复习第 1、6、9 三节：对象与名字（最容易错）、异常与资源（最容易漏）、测试（最容易被跳过）。这三处稳了，代码的下限就不会低。',
          },
          {
            t: 'p',
            text: '最后给自己留一份速查表：把最近三次踩过的坑各写一行，贴在项目 README 里。别人的清单再全，也不如「你自己犯过的错」记得牢。',
          },
          {
            t: 'note',
            tone: 'key',
            title: '复习的验收方式',
            text: '合上这本书，从空文件写出一个「读 CSV、统计、输出 JSON、带两个测试」的小工具。能在 40 分钟内跑通，这门课就算真的学会了。',
          },
        ],
        takeaways: [
          '复习要动手：合上屏幕默写，比读十遍有效。',
          '对象与名字、可变性、异常边界，是最常考也最常用的三点。',
          '工程清单比语法更能区分「会写」与「能交付」。',
        ],
      },
      // __CHAPTERS__
    ],
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
