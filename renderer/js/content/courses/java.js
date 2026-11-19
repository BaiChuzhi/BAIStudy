'use strict';

/**
 * courses/java.js — Java 编程
 *
 * 与 python.js 同规格的出版级长课：24 章，目标 10 万字以上。
 * 进度用 `node tools/course-stats.js java` 核对；章节写在 `// __CHAPTERS__` 之前。
 */

(function (root) {
  const course = {
    id: 'java',
    title: 'Java 编程',
    subtitle: '从 JVM 字节码写到能交付的服务',
    tagline:
      '按工程顺序学 Java：先把类型与对象讲透，再进集合、泛型、Stream，最后落到并发、构建与测试——每一步都有能跑的代码和章末题。',
    level: '基础',
    icon: 'gear',
    accent: 'rose',
    hours: 56,
    target: 100000, // 中文正文字符目标，tools/course-stats.js 用它判定是否达标
    chapters: [
      {
        id: 'jv-index',
        title: '导读与全课程索引',
        lead: 'Java 的语法不难，难在概念层次：JVM、字节码、类型系统、集合契约。先看清地图，再逐章推进。',
        blocks: [
          {
            t: 'p',
            text: '这门课从「装 JDK、跑第一个类」开始，到「用 Maven 构建、用 JUnit 测试、用线程池处理并发」结束。中间不会跳过任何一次编译错误——==读懂 javac 的报错，是 Java 学习速度的分水岭==。',
          },
          { t: 'h', text: '四个阶段' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**第 1–6 章 · 语言地基**：JDK 与 JVM、基本类型、运算符、流程控制、方法、数组。',
              '**第 7–12 章 · 对象与契约**：类与对象、继承与多态、接口、枚举与记录、异常、集合框架。',
              '**第 13–18 章 · 现代 Java**：泛型、Lambda 与 Stream、Optional、字符串与 IO、并发、JVM 与性能。',
              '**第 19–24 章 · 交付**：Maven/Gradle、JUnit 5、综合项目、附录。',
            ],
          },
          { t: 'h', text: '环境约定' },
          {
            t: 'p',
            text: '全书使用 Java 21（LTS）。`record`、`switch` 模式匹配、文本块等新特性会标注最低版本；Java 8 用户可跳过对应小节，主线仍然成立。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '确认工具链',
            code: `java -version      # openjdk 21.0.x
javac -version     # javac 21.0.x
java --list-modules | head

# 单文件源码可以直接运行（Java 11+）
java Hello.java`,
          },
          { t: 'h', text: '章节索引' },
          {
            t: 'table',
            head: ['章', '标题', '这一章真正解决什么'],
            rows: [
              ['1', '导读与全课程索引', '四阶段路线、章节索引、术语索引'],
              ['2', '从零开始：JDK、JVM 与第一个类', '字节码怎么跑起来，读懂 javac 报错'],
              ['3', '变量、基本类型与字面量', '八种基本类型、装箱与溢出'],
              ['4', '运算符、类型转换与精度', '整数除法、浮点误差、BigDecimal'],
              ['5', '流程控制', 'if/switch 表达式、循环与标签'],
              ['6', '方法与参数传递', '值传递意味着什么、重载解析'],
              ['7', '数组与可变参数', '定长容器、复制语义、可变参数'],
              ['8', '类与对象', '构造器校验、封装、不可变类'],
              ['9', '继承、多态与 Object 契约', 'super、多态、equals/hashCode 契约'],
              ['10', '接口、抽象类与默认方法', '面向接口、默认方法、is-a 判断'],
              ['11', '枚举、记录类与不可变设计', '枚举带数据、record 做值对象'],
              ['12', '异常体系与资源关闭', '受检异常、try-with-resources、异常链'],
              ['13', '集合框架', 'ArrayList/HashMap 选择与复杂度'],
              ['14', '泛型与类型擦除', 'PECS、类型擦除的四个后果'],
              ['15', 'Lambda、函数式接口与 Stream', '惰性流水线、分组汇总、副作用边界'],
              ['16', 'Optional 与空值处理', 'Optional 的用法与四个禁区'],
              ['17', '字符串、格式化与文本块', '拼接、格式化、文本块、码点'],
              ['18', 'IO、NIO 与文件编码', '显式编码、逐行读、原子移动'],
              ['19', '并发基础', '线程池、竞态、synchronized、volatile'],
              ['20', '并发进阶：锁、原子类与并发容器', 'ReentrantLock、读写锁、BlockingQueue'],
              ['21', 'JVM 内存与垃圾回收', '堆/栈/元空间、G1、五种 OOM'],
              ['22', '构建与依赖管理', 'Maven 生命周期、依赖冲突、多模块'],
              ['23', '测试：JUnit 5', '断言、参数化、测试替身'],
              ['24', 'JDBC 与数据库访问', '参数化查询、事务、连接池'],
              ['25', '网络编程与 HTTP 客户端', 'HttpClient、超时、重试边界'],
              ['26', '性能与基准测试', '预热与中位数、JMH、JFR'],
              ['27', '代码质量与重构', '静态检查、坏味道、分层依赖'],
              ['28', '三种常用设计模式', '策略、工厂、观察者'],
              ['29', '综合项目：命令行任务清单', 'record 建模、原子写、幂等、测试'],
              ['30', '虚拟线程与结构化并发', '虚拟线程、pin、结构化并发'],
              ['31', '日志、指标与线上排查', 'SLF4J、级别、MDC、指标'],
              ['32', '附录 A：术语与错误速查', '按报错查、按术语查'],
              ['33', '附录 B：标准库速查', '40 个常用类与时序速查'],
              ['34', '附录 C：四十八个常见陷阱与修法', '四十八个陷阱的症状与改法'],
              ['35', '附录 D：一小时复习卡', '十节速查与验收方式'],
            ],
          },
          { t: 'h', text: '术语索引' },
          {
            t: 'table',
            head: ['术语', '一句话解释', '章'],
            rows: [
              ['字节码（bytecode）', 'javac 生成、JVM 执行的中间指令', '2'],
              ['装箱（boxing）', '基本类型与其包装类之间的自动转换', '3'],
              ['类型擦除（type erasure）', '泛型在编译后被替换为上界', '14'],
              ['受检异常（checked exception）', '编译器强制处理的异常', '12'],
              ['方法区 / 元空间', '存放类元数据的区域', '20'],
              ['可见性（visibility）', '一个线程的写入何时对另一个线程可见', '19'],
              ['不可变对象', '状态构造后不再改变，天然线程安全', '11'],
              ['函数式接口', '只有一个抽象方法的接口，可写成 lambda', '15'],
              ['依赖仲裁（dependency mediation）', 'Maven 决定用哪个版本的过程', '21'],
              ['JIT', '运行时把热点字节码编译成本地代码', '20'],
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '学 Java 的两条纪律',
            text: '第一，任何「它能自动处理」的结论都用一段程序验证；第二，看到 `NullPointerException` 先找「谁允许 null 进来」。',
          },
        ],
        takeaways: [
          '课程分四阶段：地基、对象、现代 Java、交付。',
          'Java 21 是全书基准，新语法会标注最低版本。',
          '读懂 javac 报错比背语法重要。',
        ],
      },
      {
        id: 'jv-start',
        title: '从零开始：JDK、JVM 与第一个类',
        lead: '一次编译、到处运行这句话，只有在自己跑过 javac 与 java 两个命令之后才具体。',
        blocks: [
          {
            t: 'p',
            text: 'JDK 是开发工具包（含 javac），JRE 是运行环境，JVM 是执行字节码的虚拟机。装 JDK 就够了；装 JRE 只能跑、不能编译。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '装好 JDK 21，`java -version` 与 `javac -version` 版本一致；',
              '手写、编译、运行一个类，知道 `.class` 文件是什么；',
              '读懂 `NullPointerException` 与 `cannot find symbol` 两类报错。',
            ],
          },
          { t: 'h', text: '安装与 PATH' },
          {
            t: 'p',
            text: 'Windows 建议用 Eclipse Temurin 或 Oracle JDK 的安装包，勾选「Set JAVA_HOME」。`JAVA_HOME` 指向 JDK 根目录，`PATH` 里加 `%JAVA_HOME%\\bin`。macOS 用 `brew install openjdk@21`，再按提示把 `bin` 加进 PATH。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '版本必须对齐',
            code: `java -version
# openjdk version "21.0.4" 2024-07-16 LTS

javac -version
# javac 21.0.4

# 两者不一致说明 PATH 上还有旧 JDK，后面会出现
# "class file has wrong version" 这类报错`,
          },
          { t: 'h', text: '第一个类' },
          {
            t: 'p',
            text: 'Java 的每个方法都必须写在类里，入口是 `public static void main(String[] args)`。文件名必须与 `public class` 同名，区分大小写。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 2-1 Hello.java',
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
            title: '编译与运行',
            code: `javac Hello.java      # 生成 Hello.class（字节码）
java Hello Ada        # Hello, Ada!

# 单文件源码也可以直接跑，不落地 .class（Java 11+）
java Hello.java`,
          },
          {
            t: 'p',
            text: '`.class` 里不是机器码，而是 JVM 指令。运行时 JVM 解释执行，热点代码再由 JIT 编译成本地机器码——这就是「一次编译、到处运行」的实现方式。',
          },
          { t: 'h', text: '读懂两类报错' },
          {
            t: 'code',
            lang: 'text',
            title: 'cannot find symbol：名字写错或没导入',
            code: `Hello.java:5: error: cannot find symbol
        System.out.println(nmae);
                           ^
  symbol:   variable nmae
  location: class Hello
1 error`,
          },
          {
            t: 'p',
            text: '`^` 指向出错的符号，下面两行说明它在哪找不到。绝大多数情况是拼写错误、少 `import`、或变量超出作用域。',
          },
          {
            t: 'code',
            lang: 'text',
            title: 'NullPointerException：空引用上调用方法',
            code: `public class Npe {
    public static void main(String[] args) {
        String s = null;
        System.out.println(s.length());   // 运行时才报错
    }
}

// Exception in thread "main" java.lang.NullPointerException:
//     Cannot invoke "String.length()" because "s" is null`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '编译期与运行期的分工',
            text: '编译期只检查语法与类型，==null 是运行期才暴露的==。所以 Java 的很多防御写在运行期：判空、`Optional`、注解检查。',
          },
          { t: 'h', text: '包与目录' },
          {
            t: 'p',
            text: '类多起来要分包：`package com.example.app;` 必须与目录结构一致。编译时用 `-d` 指定输出目录，运行时用全限定类名。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '一个最小的包结构',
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
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 2-1：写 `Sum.java`，把命令行参数全部转成整数并求和，遇到非数字打印提示并跳过。',
              '练习 2-2：故意制造 `cannot find symbol` 与 `NullPointerException` 各一次，抄下完整报错。',
              '练习 2-3：把例 2-1 放进 `com.example.hello` 包，用 `-d` 编译后从 `out` 目录运行。',
              '练习 2-4：用 `javap -c Hello` 看反编译的字节码，找到 `println` 对应的指令。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 2-1 参考',
            text: '`Integer.parseInt(arg)` 会抛 `NumberFormatException`，用 `try/catch` 接住并 `continue`。求和用 `long` 起步，避免大数溢出。',
          },
        ],
        takeaways: [
          'JDK 含 javac；JRE 只能运行；JVM 执行的是字节码。',
          '文件名与 public 类名必须一致，包名与目录结构必须一致。',
          '编译期查类型，运行期才暴露 null。',
        ],
      },
      {
        id: 'jv-types',
        title: '变量、基本类型与字面量',
        lead: 'Java 是静态类型语言：变量一旦声明就有确定宽度。八种基本类型各自的边界，决定了什么时候会溢出、什么时候会装箱。',
        blocks: [
          {
            t: 'p',
            text: 'Java 的类型分两类：八种基本类型（primitive）与引用类型（对象、数组）。基本类型直接存值，引用类型存的是「指向对象的引用」。这个区别决定了内存布局、比较语义与默认值。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '记住八种基本类型的宽度与取值范围；',
              '分清 `int` 除法、溢出与 `long` 的边界；',
              '知道自动装箱在什么时候发生、为什么会踩坑。',
            ],
          },
          { t: 'h', text: '八种基本类型' },
          {
            t: 'table',
            head: ['类型', '宽度', '范围 / 说明', '默认值'],
            rows: [
              ['`byte`', '8 位', '-128 ~ 127', '0'],
              ['`short`', '16 位', '-32768 ~ 32767', '0'],
              ['`int`', '32 位', '约 ±21 亿', '0'],
              ['`long`', '64 位', '约 ±9.2×10^18，字面量加 `L`', '0L'],
              ['`float`', '32 位', '约 7 位有效数字，字面量加 `f`', '0.0f'],
              ['`double`', '64 位', '约 15 位有效数字，默认浮点类型', '0.0d'],
              ['`char`', '16 位', 'Unicode 码元 0 ~ 65535', '`\\u0000`'],
              ['`boolean`', 'JVM 相关', '`true` / `false`，不参与数值运算', 'false'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 3-1 声明与字面量',
            code: `public class Types {
    public static void main(String[] args) {
        int count = 42;
        long big = 9_000_000_000L;      // 超出 int 范围，必须加 L
        double ratio = 0.75;            // 默认就是 double
        float weight = 62.5f;           // 必须加 f
        char grade = 'A';               // 单引号，单个字符
        boolean ready = true;

        System.out.println(count + " " + big + " " + ratio);
        System.out.println(weight + " " + grade + " " + ready);

        // 下划线只是可读性，等价于 9000000000L
        long budget = 1_000_000L;
        System.out.println(budget);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`char` 是 16 位，不是「一个汉字」',
            text: '`char` 存的是 UTF-16 码元。多数汉字占一个码元，但 emoji 等补充平面字符占两个（代理对）。要处理任意 Unicode，用 `int` 存码点或 `String.codePointAt`。',
          },
          { t: 'h', text: '整数除法与溢出' },
          {
            t: 'p',
            text: '两个 `int` 相除，结果还是 `int`：小数部分直接丢弃，不是四舍五入。溢出不会抛异常，而是悄悄回绕到负数——这是 Java 最危险的一类 bug。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 3-2 三个必踩的坑',
            code: `public class Arithmetic {
    public static void main(String[] args) {
        System.out.println(7 / 2);          // 3，不是 3.5
        System.out.println(7 % 2);          // 1
        System.out.println(-7 / 2);         // -3：向零取整，不是向下取整
        System.out.println(-7 % 2);         // -1：符号跟随被除数

        int max = Integer.MAX_VALUE;
        System.out.println(max + 1);        // -2147483648：悄悄回绕

        // 正确做法：先转 long，或用 Math.addExact 显式检查
        System.out.println((long) max + 1);
        try {
            Math.addExact(max, 1);
        } catch (ArithmeticException e) {
            System.out.println("溢出被捕获: " + e.getMessage());
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '金额别用 double',
            text: '`0.1 + 0.2` 在 `double` 上是 `0.30000000000000004`。金额用 `BigDecimal`（构造时传字符串），或以「分」为单位的 `long`。',
          },
          { t: 'h', text: '装箱：基本类型与包装类' },
          {
            t: 'p',
            text: '每个基本类型都有包装类（`Integer`、`Long`……）。集合只能装对象，所以会自动装箱；拆箱时如果对象是 `null`，会抛 `NullPointerException`。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 3-3 装箱的代价与陷阱',
            code: `import java.util.ArrayList;
import java.util.List;

public class Boxing {
    public static void main(String[] args) {
        List<Integer> numbers = new ArrayList<>();
        numbers.add(1);                     // 自动装箱：int -> Integer
        int first = numbers.get(0);         // 自动拆箱

        Integer a = 127;
        Integer b = 127;
        System.out.println(a == b);         // true：-128~127 有缓存

        Integer c = 128;
        Integer d = 128;
        System.out.println(c == d);         // false：超出缓存，是两个对象
        System.out.println(c.equals(d));    // true：比较值

        Integer empty = null;
        try {
            int boom = empty;               // 拆箱 NPE
        } catch (NullPointerException e) {
            System.out.println("拆箱空指针");
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '包装类比较一律用 `equals`',
            text: '`==` 比的是引用。缓存范围（-128~127）内碰巧相等，超出就变成 `false`，于是测试在小数据下通过、上线后失败。',
          },
          { t: 'h', text: '类型转换' },
          {
            t: 'table',
            head: ['转换方向', '是否自动', '风险'],
            rows: [
              ['小范围 → 大范围（`int`→`long`）', '自动', '无'],
              ['大范围 → 小范围（`long`→`int`）', '必须强转', '高位截断，值可能变负'],
              ['整数 → 浮点', '自动', '超过 2^53 后丢精度'],
              ['浮点 → 整数', '必须强转', '直接截断小数，不是四舍五入'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 3-4 强转的边界',
            code: `public class Casting {
    public static void main(String[] args) {
        long big = 3_000_000_000L;
        int cut = (int) big;                 // 截断后是负数
        System.out.println(cut);

        double pi = 3.99;
        int truncated = (int) pi;            // 3，不是 4
        System.out.println(truncated);

        int rounded = (int) Math.round(pi);  // 4
        System.out.println(rounded);

        byte b = (byte) 200;                 // -56：超出范围回绕
        System.out.println(b);
    }
}`,
          },
          { t: 'h', text: '`var`：类型推断' },
          {
            t: 'p',
            text: 'Java 10 起可以用 `var` 声明局部变量，编译器按初始化表达式推断类型。它只是少写类型名，不是动态类型——一旦推断完成，类型就固定了。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 3-5 什么时候该用 var',
            code: `import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class VarDemo {
    public static void main(String[] args) {
        // 右侧已经写明类型，左侧重复没有信息量
        var names = new ArrayList<String>();
        var ages = new HashMap<String, Integer>();

        // 工厂方法返回的长泛型，用 var 更清楚
        var grouped = Map.of("a", List.of(1, 2));

        // 不要这样：右侧看不出类型
        // var result = service.handle(input);
    }
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '`var` 的三条边界',
            text: '只能用于局部变量（含 for 与 try-with-resources）；必须有初始值；不能初始化为 `null`（推断不出类型）。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 3-1：写程序打印八种基本类型的默认值（用类的字段，不是局部变量）。',
              '练习 3-2：计算 `Integer.MAX_VALUE + 1` 与 `Long.MAX_VALUE + 1`，解释结果。',
              '练习 3-3：用 `BigDecimal` 计算 `0.1 + 0.2`，打印结果并比较 `double` 版本。',
              '练习 3-4：解释为什么 `Integer a = 128; Integer b = 128; a == b` 是 `false`。',
              '练习 3-5：把 `double 3.99` 转成 `int`，分别用强转与 `Math.round`，比较结果。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 3-1 参考',
            text: '局部变量没有默认值，必须先赋值；只有字段才有默认值（0 / 0L / 0.0 / false / null）。用 `static int a;` 这种字段声明再打印。',
          },
        ],
        takeaways: [
          '`int` 除法丢小数、溢出静默回绕；需要精度就用 `long`/`BigDecimal`。',
          '包装类型比较用 `equals`，`==` 只在缓存范围内「碰巧」为真。',
          '`var` 只是省略左侧类型，推断后类型固定。',
        ],
      },
      {
        id: 'jv-operators',
        title: '运算符、类型转换与精度',
        lead: '运算符优先级可以查表，但「先算谁、结果是什么类型」决定了隐藏的精度损失与溢出。',
        blocks: [
          {
            t: 'p',
            text: 'Java 的算术运算会做「二元数值提升」：只要有一个操作数是 `double`，结果就是 `double`；`int` 与 `long` 混算得 `long`。这个规则是精度问题的根源。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '预测表达式的类型与结果，不靠运行才发现；',
              '分清 `==` 与 `equals`、`&&` 与 `&` 的差别；',
              '用 `BigDecimal` 处理金额并知道它的坑。',
            ],
          },
          { t: 'h', text: '数值提升' },
          {
            t: 'code',
            lang: 'text',
            title: '例 4-1 结果类型由谁决定',
            code: `public class Promotion {
    public static void main(String[] args) {
        int a = 5, b = 2;

        System.out.println(a / b);              // 2：int/int
        System.out.println(a / (double) b);     // 2.5：有一个是 double
        System.out.println(1.0 * a / b);        // 2.5

        long total = 1_000_000L;
        System.out.println(total + 1);          // long

        byte x = 10, y = 20;
        byte sum = (byte) (x + y);              // byte 相加先提升为 int
        System.out.println(sum);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`byte`/`short` 运算会提升为 `int`',
            text: '所以 `byte + byte` 的结果是 `int`，赋回 `byte` 必须强转。这也是「为什么我的 `byte` 加法编译不过」的答案。',
          },
          { t: 'h', text: '比较：`==` 与 `equals`' },
          {
            t: 'code',
            lang: 'text',
            title: '例 4-2 字符串比较的经典错误',
            code: `public class Equality {
    public static void main(String[] args) {
        String a = "hello";                  // 字符串常量池
        String b = "hello";                  // 复用池中对象
        String c = new String("hello");       // 新对象

        System.out.println(a == b);           // true：同一对象
        System.out.println(a == c);           // false：不同对象
        System.out.println(a.equals(c));      // true：内容相同

        // 常量拼接在编译期完成，也会进池
        String d = "hel" + "lo";
        System.out.println(a == d);           // true

        // 运行期拼接是新对象
        String e = "hel";
        System.out.println(a == (e + "lo"));  // false
    }
}`,
          },
          {
            t: 'p',
            text: '结论很简单：==字符串一律用 `equals`==（更稳妥的是 `Objects.equals(a, b)`，能处理 `null`）。`==` 只用于基本类型与「是否为同一个对象」的判断。',
          },
          { t: 'h', text: '逻辑运算与短路' },
          {
            t: 'table',
            head: ['运算符', '是否短路', '用途'],
            rows: [
              ['`&&`', '是', '左侧为假就不算右侧，最常用'],
              ['`||`', '是', '左侧为真就不算右侧'],
              ['`&` / `|`', '否', '按位运算；用在布尔上会强制两边都算'],
              ['`^`', '否', '异或：两边不同为真'],
              ['`!`', '—', '取反'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 4-3 短路救了一次空指针',
            code: `public class ShortCircuit {
    public static void main(String[] args) {
        String name = null;

        // 短路：左边为 false，右边不执行
        if (name != null && name.length() > 3) {
            System.out.println("长名字");
        } else {
            System.out.println("空或太短");
        }

        // 反过来写就会 NPE
        // if (name.length() > 3 && name != null) { ... }
    }
}`,
          },
          { t: 'h', text: '金额：`BigDecimal` 的正确用法' },
          {
            t: 'code',
            lang: 'text',
            title: '例 4-4 三个必须知道的细节',
            code: `import java.math.BigDecimal;
import java.math.RoundingMode;

public class Money {
    public static void main(String[] args) {
        BigDecimal a = new BigDecimal("0.1");
        BigDecimal b = new BigDecimal("0.2");
        System.out.println(a.add(b));                     // 0.3

        // 用 double 构造会带入误差：BigDecimal(0.1) 是 0.1000000000000000055...
        System.out.println(new BigDecimal(0.1));

        BigDecimal price = new BigDecimal("19.90");
        BigDecimal qty = new BigDecimal("3");
        BigDecimal total = price.multiply(qty).setScale(2, RoundingMode.HALF_UP);
        System.out.println(total);                        // 59.70

        // 比较用 compareTo，不要用 equals：equals 连 scale 一起比
        System.out.println(new BigDecimal("1.0").equals(new BigDecimal("1.00")));     // false
        System.out.println(new BigDecimal("1.0").compareTo(new BigDecimal("1.00")));  // 0
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '三个雷区',
            text: '`new BigDecimal(double)` 会带入二进制误差；`equals` 会比较小数位数；除法不指定 scale 时，除不尽会抛 `ArithmeticException`。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 4-5 除法必须给精度',
            code: `BigDecimal one = new BigDecimal("1");
BigDecimal three = new BigDecimal("3");

// one.divide(three);                     // ArithmeticException：除不尽
System.out.println(one.divide(three, 4, RoundingMode.HALF_UP));   // 0.3333
System.out.println(one.divide(three, 2, RoundingMode.CEILING));   // 0.34`,
          },
          { t: 'h', text: '位运算与移位' },
          {
            t: 'code',
            lang: 'text',
            title: '例 4-6 标志位',
            code: `public class Flags {
    static final int READ = 1;        // 0b001
    static final int WRITE = 1 << 1;  // 0b010
    static final int EXEC = 1 << 2;   // 0b100

    public static void main(String[] args) {
        int role = READ | WRITE;
        System.out.println((role & READ) != 0);    // true
        System.out.println((role & EXEC) != 0);    // false

        role |= EXEC;                              // 加权限
        role &= ~WRITE;                            // 去权限
        System.out.println(Integer.toBinaryString(role));   // 101
    }
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '有符号右移与无符号右移',
            text: '`>>` 保留符号位（负数右移仍为负），`>>>` 高位补 0。处理哈希或二进制协议时，通常要 `>>>`。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 4-1：计算 `5 / 2`、`5 / 2.0`、`5 % 2`、`-5 % 2`，先写答案再运行。',
              '练习 4-2：用 `BigDecimal` 实现「单价 × 数量 + 8% 税」并按分四舍五入。',
              '练习 4-3：解释 `new BigDecimal("1.0").equals(new BigDecimal("1.00"))` 为 `false` 的原因。',
              '练习 4-4：用位运算实现「判断某权限是否存在」与「切换权限」两个方法。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 4-1 参考',
            text: '`5/2=2`、`5/2.0=2.5`、`5%2=1`、`-5%2=-1`。Java 的 `%` 结果符号跟随被除数，这一点与 Python 相反。',
          },
        ],
        takeaways: [
          '表达式类型由「最宽的那个操作数」决定，整数除法丢小数。',
          '字符串比较用 `equals`；`==` 比引用。',
          '金额用 `BigDecimal(String)`，比较用 `compareTo`，除法必须给 scale。',
        ],
      },
      {
        id: 'jv-flow',
        title: '流程控制',
        lead: 'Java 的分支与循环与 C 类似，但 `switch` 在近几个版本变化最大：从穿透的语句块变成了可返回值的表达式。',
        blocks: [
          {
            t: 'p',
            text: '写流程控制时最容易出错的不是语法，而是边界：`<` 还是 `<=`、`break` 出哪一层、`switch` 少写 `break` 会怎样。这一章把这些点逐个钉住。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '写出不漏边界的循环与分支；',
              '用 `switch` 表达式替代长串 `if/else`；',
              '知道带标签的 `break`/`continue` 什么时候值得用。',
            ],
          },
          { t: 'h', text: 'if 与三元' },
          {
            t: 'code',
            lang: 'text',
            title: '例 5-1 条件链与三元表达式',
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
            title: '提前返回比嵌套更清楚',
            text: '把「不满足条件」的分支先 `return`，主逻辑保持在最外层缩进。三层 `if` 嵌套基本都可以这样拆开。',
          },
          { t: 'h', text: 'switch：语句与表达式' },
          {
            t: 'code',
            lang: 'text',
            title: '例 5-2 传统 switch 的穿透陷阱',
            code: `public class OldSwitch {
    public static void main(String[] args) {
        int day = 3;
        switch (day) {
            case 1:
            case 2:
            case 3:
            case 4:
            case 5:
                System.out.println("工作日");
                break;                    // 少了它就会继续执行 case 6
            case 6:
            case 7:
                System.out.println("周末");
                break;
            default:
                System.out.println("非法");
        }
    }
}`,
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 5-3 箭头写法（Java 14+）',
            code: `public class NewSwitch {
    public static String typeOf(int day) {
        return switch (day) {
            case 1, 2, 3, 4, 5 -> "工作日";      // 不会穿透
            case 6, 7 -> "周末";
            default -> throw new IllegalArgumentException("非法日期: " + day);
        };
    }

    public static void main(String[] args) {
        System.out.println(typeOf(3));
    }
}`,
          },
          {
            t: 'p',
            text: '箭头形式没有穿透，`case` 可以列多个值，整个 `switch` 可以直接当表达式返回值。分支没覆盖全时，编译器会报错——这比运行期才发现好得多。',
          },
          {
            t: 'note',
            tone: 'key',
            title: '`yield` 用于代码块分支',
            text: '分支需要多行语句时写 `case X -> { ... yield 值; }`。`yield` 是「这个分支的值」，不是退出方法。',
          },
          { t: 'h', text: '循环三种' },
          {
            t: 'code',
            lang: 'text',
            title: '例 5-4 for / while / do-while',
            code: `public class Loops {
    public static void main(String[] args) {
        for (int i = 0; i < 3; i++) {
            System.out.print(i + " ");            // 0 1 2
        }
        System.out.println();

        int[] scores = {90, 80, 70};
        for (int score : scores) {                // 增强 for：只读遍历
            System.out.print(score + " ");
        }
        System.out.println();

        int n = 3;
        while (n > 0) {                           // 先判断
            n--;
        }

        int m = 0;
        do {                                      // 至少执行一次
            m++;
        } while (m < 0);

        System.out.println(n + " " + m);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '增强 for 里不要改集合',
            text: '`for (String s : list) list.remove(s)` 会抛 `ConcurrentModificationException`。要删就用 `Iterator.remove()` 或 `removeIf`。',
          },
          { t: 'h', text: '带标签的跳转' },
          {
            t: 'code',
            lang: 'text',
            title: '例 5-5 从两层循环里直接跳出',
            code: `public class Labeled {
    public static void main(String[] args) {
        int[][] grid = {{1, 2}, {3, 4}, {5, 6}};
        int target = 4;
        boolean found = false;

        outer:
        for (int row = 0; row < grid.length; row++) {
            for (int col = 0; col < grid[row].length; col++) {
                if (grid[row][col] == target) {
                    System.out.println("找到: (" + row + "," + col + ")");
                    found = true;
                    break outer;                 // 直接跳出两层
                }
            }
        }

        System.out.println(found);
    }
}`,
          },
          {
            t: 'p',
            text: '标签滥用会让控制流难以追踪，只推荐在「嵌套两层以上、只想跳出」时使用。能用一个布尔标志加 `return` 解决时，优先那样写。',
          },
          { t: 'h', text: '模式匹配（Java 21）' },
          {
            t: 'code',
            lang: 'text',
            title: '例 5-6 按类型分支',
            code: `public class PatternSwitch {
    public static String describe(Object value) {
        return switch (value) {
            case null -> "空值";
            case Integer i when i < 0 -> "负整数 " + i;
            case Integer i -> "整数 " + i;
            case String s -> "字符串，长度 " + s.length();
            default -> "其它类型: " + value.getClass().getSimpleName();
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
            title: '`when` 是守卫条件',
            text: '`case Integer i when i < 0` 先匹配类型，再判断条件。顺序很重要：更具体的分支要写在前面。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 5-1：用 `switch` 表达式把 1–12 转成对应季度，非法月份抛异常。',
              '练习 5-2：打印 1–100 中能被 3 整除但不能被 5 整除的数。',
              '练习 5-3：用带标签的 `break` 在二维数组里查找目标值，找不到返回 `(-1,-1)`。',
              '练习 5-4：解释传统 `switch` 少写 `break` 会发生什么，用代码演示。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 5-1 参考',
            text: '`case 1,2,3 -> "Q1"` 这种写法比 `month / 3` 的取整技巧更直观；非法值走 `default -> throw`，让错误尽早暴露。',
          },
        ],
        takeaways: [
          '箭头 `switch` 不穿透、可返回值，且编译器检查覆盖是否完整。',
          '增强 for 里不能改集合；要删用 `removeIf`。',
          '标签跳转只在「嵌套两层且只想跳出」时用。',
        ],
      },
      {
        id: 'jv-methods',
        title: '方法与参数传递',
        lead: '「Java 只有值传递」这句话常被误解。真正要弄清的是：传的是值的副本，而对象变量的值是引用。',
        blocks: [
          {
            t: 'p',
            text: '方法签名由「方法名 + 参数类型列表」决定，与返回值无关。所以不能写两个只有返回值不同的同名方法；但可以重载（overload）参数不同的同名方法。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '说清「值传递」在对象上意味着什么；',
              '正确使用重载与可变参数；',
              '知道方法该多长、参数该多少个。',
            ],
          },
          { t: 'h', text: '定义与调用' },
          {
            t: 'code',
            lang: 'text',
            title: '例 6-1 一个完整的方法',
            code: `public class Methods {
    /** 把秒格式化成 hh:mm:ss。 */
    static String formatDuration(int seconds) {
        if (seconds < 0) {
            throw new IllegalArgumentException("秒数不能为负: " + seconds);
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
          { t: 'h', text: '值传递到底传了什么' },
          {
            t: 'p',
            text: '调用方法时，实参的值被复制一份给形参。基本类型复制的是数值；对象变量复制的是「引用」——所以方法内能改对象的内容，但让形参指向新对象，调用方看不到。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 6-2 两种「修改」的结果不同',
            code: `import java.util.ArrayList;
import java.util.List;

public class PassByValue {
    static void addItem(List<String> items) {
        items.add("new");            // 改对象内容：调用方可见
    }

    static void reassign(List<String> items) {
        items = new ArrayList<>();   // 只改形参指向：调用方看不到
        items.add("other");
    }

    static void tryChange(int value) {
        value = 99;                  // 改副本：调用方看不到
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
            title: '一句话记住',
            text: '==Java 传的是引用的副本：能改对象，不能换对象==。想在方法里「换掉」调用方的对象，只能让它改内容，或返回新对象由调用方接收。',
          },
          { t: 'h', text: '重载与可变参数' },
          {
            t: 'code',
            lang: 'text',
            title: '例 6-3 重载的解析规则',
            code: `public class Overload {
    static String describe(int value) { return "int " + value; }
    static String describe(long value) { return "long " + value; }
    static String describe(String value) { return "String " + value; }
    static String describe(int... values) { return "varargs " + values.length; }

    public static void main(String[] args) {
        System.out.println(describe(1));          // int：精确匹配优先
        System.out.println(describe(1L));         // long
        System.out.println(describe("x"));        // String
        System.out.println(describe(1, 2));       // varargs
    }
}`,
          },
          {
            t: 'p',
            text: '重载解析顺序：精确匹配 → 自动提升（`int`→`long`→`double`）→ 装箱 → 可变参数。`null` 字面量会优先匹配最具体的引用类型，容易产生歧义，实际项目中尽量避免。',
          },
          {
            t: 'note',
            tone: 'warn',
            title: '重载不要「靠返回值区分」',
            text: 'Java 不允许仅返回值不同。另外重载过多会让「调用的到底是哪个」变成智力题；参数超过三个时，考虑用配置对象。',
          },
          { t: 'h', text: '返回值的约定' },
          {
            t: 'list',
            items: [
              '返回 `null` 表示「没有」，调用方必须判空——能用 `Optional` 就用；',
              '返回集合时，空集合优于 `null`，调用方不必特判；',
              '不要在方法里打印结果，返回数据，由调用方决定怎么展示。',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 6-4 空集合而不是 null',
            code: `import java.util.Collections;
import java.util.List;

public class EmptyResult {
    static List<String> findNames(String prefix) {
        if (prefix == null || prefix.isEmpty()) {
            return Collections.emptyList();      // 调用方可以直接 for-each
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
          { t: 'h', text: '方法该多长' },
          {
            t: 'p',
            text: '一个方法只做一件事：要么算一个值，要么改一个状态，要么发起一个动作。超过 30 行通常说明它有三个以上的理由被修改；参数超过四个，通常说明需要一个参数对象。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 6-1：写 `clamp(int value, int low, int high)`，参数非法时抛 `IllegalArgumentException`。',
              '练习 6-2：写两个重载的 `sum`，一个接收两个 `int`，一个接收 `int...`，验证调用解析结果。',
              '练习 6-3：解释为什么 `tryChange(int)` 改不了调用方的变量，而 `addItem(List)` 能改。',
              '练习 6-4：把一段 40 行的 `main` 拆成三个方法，每个不超过 15 行。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 6-3 参考',
            text: '基本类型传的是数值副本；`List` 变量传的是引用的副本，两个引用指向同一个对象，所以改对象内容双方都能看到。',
          },
        ],
        takeaways: [
          'Java 只有值传递：对象传的是引用的副本，能改内容不能换对象。',
          '重载看参数列表，与返回值无关；解析顺序是精确 → 提升 → 装箱 → 可变参数。',
          '返回空集合而不是 `null`，让调用方少一层判断。',
        ],
      },
      {
        id: 'jv-arrays',
        title: '数组与可变参数',
        lead: '数组是 Java 唯一的定长容器，也是所有集合的底层。理解它的边界与复制语义，才能解释集合为什么要扩容。',
        blocks: [
          {
            t: 'p',
            text: '数组的长度在创建时固定，之后不能改；元素有默认值（数值 0、布尔 false、引用 null）。数组本身是对象，`length` 是字段而不是方法——这一点和 `String.length()` 不同。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '正确创建、初始化、遍历一维与二维数组；',
              '用 `Arrays` 工具类排序、查找、复制；',
              '知道可变参数在底层就是一个数组。',
            ],
          },
          { t: 'h', text: '创建与初始化' },
          {
            t: 'code',
            lang: 'text',
            title: '例 7-1 三种写法',
            code: `import java.util.Arrays;

public class ArrayBasics {
    public static void main(String[] args) {
        int[] fixed = new int[3];            // [0, 0, 0]
        int[] literal = {90, 80, 70};         // 声明时直接赋值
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
            title: '越界是运行期异常',
            text: '编译器不检查下标，`arr[arr.length]` 到运行时才抛 `ArrayIndexOutOfBoundsException`。遍历一律用 `arr.length` 或增强 for，别写死数字。',
          },
          { t: 'h', text: '二维数组是「数组的数组」' },
          {
            t: 'code',
            lang: 'text',
            title: '例 7-2 不规则的二维数组',
            code: `public class Matrix {
    public static void main(String[] args) {
        int[][] grid = new int[2][3];         // 2 行 3 列，全 0
        grid[1][2] = 5;

        int[][] jagged = {{1}, {2, 3}, {4, 5, 6}};   // 每行长度可以不同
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
          { t: 'h', text: '复制：引用与内容' },
          {
            t: 'p',
            text: '`int[] b = a` 只复制引用，两个变量指向同一个数组。要独立副本，用 `Arrays.copyOf` 或 `clone()`；二维数组的浅拷贝只复制外层，内层仍共享。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 7-3 浅拷贝的坑',
            code: `import java.util.Arrays;

public class ArrayCopy {
    public static void main(String[] args) {
        int[] a = {1, 2, 3};
        int[] alias = a;
        alias[0] = 99;
        System.out.println(a[0]);                 // 99：同一个数组

        int[] copy = Arrays.copyOf(a, a.length);
        copy[1] = 0;
        System.out.println(Arrays.toString(a));   // [99, 2, 3]

        int[][] grid = {{1, 2}, {3, 4}};
        int[][] shallow = grid.clone();
        shallow[0][0] = 7;
        System.out.println(grid[0][0]);           // 7：内层共享
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '扩容就是「新建 + 复制」',
            text: '`ArrayList` 的 `grow()` 做三件事：申请更大的数组、`System.arraycopy`、替换引用。理解这一点，就明白为什么预估容量能省掉多次复制。',
          },
          { t: 'h', text: 'Arrays 工具类' },
          {
            t: 'code',
            lang: 'text',
            title: '例 7-4 排序、查找、比较',
            code: `import java.util.Arrays;

public class ArraysTool {
    public static void main(String[] args) {
        int[] scores = {88, 92, 70, 92};

        Arrays.sort(scores);                        // 原地升序
        System.out.println(Arrays.toString(scores));

        int index = Arrays.binarySearch(scores, 88); // 必须先排序
        System.out.println("88 在 " + index);

        int[] padded = Arrays.copyOf(scores, 6);     // 补 0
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
            title: '对象数组排序要传 Comparator',
            text: '`Arrays.sort(objects)` 要求元素实现 `Comparable`；否则用 `Arrays.sort(objs, comparator)`。基本类型数组只支持自然序。',
          },
          { t: 'h', text: '可变参数' },
          {
            t: 'code',
            lang: 'text',
            title: '例 7-5 `int...` 就是 `int[]`',
            code: `import java.util.Arrays;

public class Varargs {
    static int sum(int... values) {          // 编译后就是 int[]
        int total = 0;
        for (int value : values) {
            total += value;
        }
        return total;
    }

    public static void main(String[] args) {
        System.out.println(sum());                 // 0
        System.out.println(sum(1, 2, 3));           // 6
        System.out.println(sum(new int[] {4, 5})); // 也可以直接传数组

        // 可变参数必须是最后一个参数
        // static void bad(int... xs, String name) {}
        System.out.println(Arrays.toString(args));
    }
}`,
          },
          {
            t: 'p',
            text: '可变参数方便，但有两个代价：每次调用可能新建数组；参数校验变弱（传 0 个也合法）。参数本来就固定时，别为了「看起来灵活」改成可变参数。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 7-1：写 `max(int[] values)`，空数组时抛 `IllegalArgumentException`。',
              '练习 7-2：把二维数组转置（3×2 → 2×3），不修改原数组。',
              '练习 7-3：用 `Arrays.sort` 与 `Comparator` 对字符串数组按长度排序。',
              '练习 7-4：写 `concat(int[] a, int[] b)`，返回新数组，不修改入参。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 7-2 参考',
            text: '先 `new int[cols][rows]`，再双层循环 `result[c][r] = grid[r][c]`。注意先取原数组的行列数，不要假设方阵。',
          },
        ],
        takeaways: [
          '数组定长，越界是运行期异常；`length` 是字段。',
          '`b = a` 复制引用；独立副本用 `Arrays.copyOf`，二维要深拷贝。',
          '`int...` 编译后就是 `int[]`，必须是最后一个参数。',
        ],
      },
      {
        id: 'jv-classes',
        title: '类与对象',
        lead: '类是 Java 的基本组织单位。构造器、this、访问控制、不可变，这四件事决定了对象「能不能被用错」。',
        blocks: [
          {
            t: 'p',
            text: '一个类由字段（状态）与方法（行为）组成。对象创建用 `new`，构造器负责把对象初始化到合法状态；构造器名与类名相同，没有返回值。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '写构造器、重载构造器、用 `this` 区分同名参数；',
              '用 `private` + 方法维护不变量；',
              '写出真正的不可变类，并知道它为什么线程安全。',
            ],
          },
          { t: 'h', text: '第一个完整的类' },
          {
            t: 'code',
            lang: 'text',
            title: '例 8-1 带不变量的账户',
            code: `public class Account {
    private final String owner;
    private long balanceInCents;

    public Account(String owner) {
        this(owner, 0L);                  // 调用另一个构造器，必须第一行
    }

    public Account(String owner, long balanceInCents) {
        if (owner == null || owner.isBlank()) {
            throw new IllegalArgumentException("owner 不能为空");
        }
        if (balanceInCents < 0) {
            throw new IllegalArgumentException("初始余额不能为负");
        }
        this.owner = owner;
        this.balanceInCents = balanceInCents;
    }

    public void deposit(long cents) {
        if (cents <= 0) throw new IllegalArgumentException("存款必须为正");
        balanceInCents += cents;
    }

    public void withdraw(long cents) {
        if (cents <= 0 || cents > balanceInCents) {
            throw new IllegalArgumentException("金额非法或余额不足");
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
            title: '构造器是唯一的入口',
            text: '所有校验放在构造器与修改方法里，对象就不可能处于非法状态。这比在每个使用点判断「余额是否为负」可靠得多。',
          },
          { t: 'h', text: '访问控制' },
          {
            t: 'table',
            head: ['修饰符', '可见范围', '什么时候用'],
            rows: [
              ['`private`', '本类', '字段默认；内部实现'],
              ['包私有（不写）', '同包', '包内协作的辅助类'],
              ['`protected`', '同包 + 子类', '为继承设计的钩子'],
              ['`public`', '全部', '对外 API，改动要谨慎'],
            ],
          },
          {
            t: 'p',
            text: '字段一律 `private`，需要暴露就用方法。不是为了「封装」这个说法，而是因为方法里能加校验、能改实现、能在未来加日志，而公开字段一改就破坏所有调用方。',
          },
          { t: 'h', text: '不可变类' },
          {
            t: 'code',
            lang: 'text',
            title: '例 8-2 一个真正不可变的类',
            code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public final class Card {                 // final：禁止被继承改写行为
    private final String front;
    private final String back;
    private final List<String> tags;      // 集合字段要防外部修改

    public Card(String front, String back, List<String> tags) {
        this.front = front;
        this.back = back;
        this.tags = List.copyOf(tags);    // 防御性拷贝
    }

    public String getFront() { return front; }
    public String getBack() { return back; }

    public List<String> getTags() {
        return tags;                      // List.copyOf 返回的本身不可改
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
              '类 `final`，字段 `final` 且 `private`；',
              '构造器里对可变入参做**防御性拷贝**；',
              '不提供任何 setter，返回集合时给不可变视图或副本。',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '不可变 = 天然线程安全',
            text: '没有可改的状态，就不存在并发修改的问题。这也是为什么 `String`、`LocalDate`、`BigDecimal` 都是不可变的。',
          },
          { t: 'h', text: 'static 成员' },
          {
            t: 'code',
            lang: 'text',
            title: '例 8-3 工具方法与常量',
            code: `public final class Durations {
    public static final int SECONDS_PER_MINUTE = 60;   // 常量：static final
    private static int calls = 0;                      // 类级状态，谨慎使用

    private Durations() {}                             // 禁止实例化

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
            text: '`static` 方法属于类，不依赖实例；`static` 字段被所有实例共享。工具类用 `private` 构造器阻止实例化，是最常见的写法。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 8-1：写 `Temperature` 类，字段为摄氏度，构造时校验不小于 -273.15。',
              '练习 8-2：给 `Card` 加静态工厂 `Card.of(front, back)`，标签为空列表。',
              '练习 8-3：解释为什么 `Account.owner` 用 `final`，而余额不用。',
              '练习 8-4：把一段「公开字段 + 直接赋值」的代码改成私有字段加方法。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 8-3 参考',
            text: '`owner` 创建后不该变，`final` 让编译器帮忙保证；余额需要修改，但只能在方法里改，且必须经过校验。',
          },
        ],
        takeaways: [
          '构造器把对象初始化到合法状态，校验只写一处。',
          '字段私有、方法暴露；`public` 字段一改就破坏调用方。',
          '不可变类：`final` 类 + `final` 字段 + 防御性拷贝 + 无 setter。',
        ],
      },
      {
        id: 'jv-inheritance',
        title: '继承、多态与 Object 契约',
        lead: '继承能让子类替换父类，代价是强耦合。这一章讲清 `super`、重写规则，以及 `equals/hashCode` 为什么必须成对。',
        blocks: [
          {
            t: 'p',
            text: '继承表达「是一个」。子类自动拥有父类的可见成员，可以重写（override）方法改变行为；调用时按对象的实际类型决定执行哪个版本，这就是多态。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '正确使用 `super` 与 `@Override`；',
              '说出重写与重载的区别；',
              '实现符合契约的 `equals` / `hashCode` / `toString`。',
            ],
          },
          { t: 'h', text: '继承与重写' },
          {
            t: 'code',
            lang: 'text',
            title: '例 9-1 模板方法',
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
            title: '`final` 方法就是「不许改的步骤」',
            text: '`export` 标 `final`，子类只能填 `header`/`line` 两个空，流程骨架改不了。这是模板方法最实用的形态。',
          },
          { t: 'h', text: '多态：编译期看类型，运行期看对象' },
          {
            t: 'code',
            lang: 'text',
            title: '例 9-2 一个数组装不同子类',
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
            System.out.printf("%.2f%n", shape.area());   // 按实际类型调用
        }
    }
}`,
          },
          { t: 'h', text: '重写规则' },
          {
            t: 'table',
            head: ['规则', '说明'],
            rows: [
              ['签名相同', '方法名与参数列表必须一致'],
              ['返回类型可协变', '可以是父类返回类型的子类'],
              ['不能更封闭', '父类 `public`，子类不能改成 `protected`'],
              ['不能抛更宽的受检异常', '只能相同或更窄'],
              ['`static`/`private`/`final` 不能重写', '`static` 是隐藏，不是重写'],
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: '一定写 `@Override`',
            text: '参数写错时它能让编译失败，否则你会得到一个「看起来重写了、其实新增了」的方法，行为莫名其妙。',
          },
          { t: 'h', text: 'Object 的三个契约' },
          {
            t: 'code',
            lang: 'text',
            title: '例 9-3 equals / hashCode / toString',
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
        if (!(other instanceof Point point)) return false;   // 模式匹配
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
            text: '契约是：`equals` 为真的两个对象，`hashCode` 必须相同；反之不要求。违反它，对象放进 `HashSet` 或当 `HashMap` 的键时会「找不到自己」。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 9-4 违反契约的后果',
            code: `import java.util.HashSet;
import java.util.Set;

class BadPoint {
    final int x;
    BadPoint(int x) { this.x = x; }
    @Override public boolean equals(Object o) {
        return o instanceof BadPoint p && p.x == x;
    }
    // 没有重写 hashCode：两个相等对象哈希不同
}

public class Contract {
    public static void main(String[] args) {
        Set<BadPoint> set = new HashSet<>();
        set.add(new BadPoint(1));
        System.out.println(set.contains(new BadPoint(1)));   // false
    }
}`,
          },
          { t: 'h', text: '什么时候不用继承' },
          {
            t: 'list',
            items: [
              '只是想复用几个方法：用组合（持有对象）；',
              '子类不需要父类的全部契约：说明关系不成立；',
              '父类会频繁变化：子类会被迫跟着改。',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '优先组合',
            text: '继承是编译期绑定、强耦合；组合是运行期可替换。除非确实是 is-a 且需要多态，否则把对象装进字段更安全。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 9-1：写 `Animal`（抽象 `speak`）与 `Dog`/`Cat`，用一个数组多态调用。',
              '练习 9-2：给 `Point` 加 `equals`，验证放进 `HashSet` 后能去重。',
              '练习 9-3：解释为什么子类重写方法时不能把 `public` 改成 `protected`。',
              '练习 9-4：把一段继承改成组合，说明改动后的好处。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 9-3 参考',
            text: '那会破坏里氏替换：调用方持有父类引用按 `public` 调用，实际却访问不到。可见性只能放宽不能收紧。',
          },
        ],
        takeaways: [
          '`@Override` 必写；重写不能收紧可见性、不能抛更宽的受检异常。',
          '`equals` 与 `hashCode` 成对实现，否则哈希容器里找不到对象。',
          '继承是 is-a 且需要多态时才用，其余优先组合。',
        ],
      },
      {
        id: 'jv-interfaces',
        title: '接口、抽象类与默认方法',
        lead: '接口定义「能做什么」，抽象类定义「是什么的一半」。选错会让继承树越来越难改。',
        blocks: [
          {
            t: 'p',
            text: '接口只描述能力，一个类可以实现多个接口；抽象类是「不完整的类」，只能单继承，但可以有字段与构造器。Java 8 之后接口也能有默认方法与静态方法。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '写出面向接口的代码，让实现可替换；',
              '用默认方法在不破坏兼容的前提下扩展接口；',
              '判断该用接口还是抽象类。',
            ],
          },
          { t: 'h', text: '面向接口编程' },
          {
            t: 'code',
            lang: 'text',
            title: '例 10-1 一个接口两种实现',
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

        Store disabled = new NullStore();          // 测试里常用的空实现
        System.out.println(disabled.load("a"));
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '调用方只依赖接口',
            text: '业务代码写 `Store`，不写 `MemoryStore`。换实现只改一行构造，测试可以塞一个假实现，不需要数据库。',
          },
          { t: 'h', text: '默认方法' },
          {
            t: 'code',
            lang: 'text',
            title: '例 10-2 给接口加方法而不破坏实现',
            code: `interface Greeter {
    String name();

    default String greet() {
        return "Hello, " + name() + "!";
    }

    static Greeter of(String name) {
        return () -> name;                 // 函数式接口：只有一个抽象方法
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
            text: '默认方法的用途是「向后兼容地扩展接口」：老实现不用改就能获得新行为。代价是接口开始承载逻辑，接口与实现的边界变模糊，别把它当工具方法仓库。',
          },
          { t: 'h', text: '抽象类：共享状态与骨架' },
          {
            t: 'code',
            lang: 'text',
            title: '例 10-3 抽象类持有公共状态',
            code: `abstract class Job {
    private final String name;              // 接口不能有实例字段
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
    @Override protected void run() { System.out.println("打印一次"); }
}`,
          },
          { t: 'h', text: '怎么选' },
          {
            t: 'table',
            head: ['需求', '接口', '抽象类'],
            rows: [
              ['多个不相关的类共享能力', '是', '否（单继承）'],
              ['需要实例字段与构造器', '否', '是'],
              ['定义模板流程', '勉强', '是 更自然'],
              ['将来要加方法又不破坏实现', '是 默认方法', '是 加具体方法'],
              ['要表达「是一种」', '可以', '更贴切'],
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '拿不准就用接口',
            text: '接口不会占掉唯一的继承名额，也更容易测试。等确实需要共享状态时，再引入抽象类。',
          },
          { t: 'h', text: '函数式接口' },
          {
            t: 'code',
            lang: 'text',
            title: '例 10-4 自己能写，也能直接用现成的',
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
            text: '`@FunctionalInterface` 让编译器检查「只有一个抽象方法」，多写一个就编译失败。`String::length` 是方法引用，等价于 `s -> s.length()`。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 10-1：定义 `Notifier` 接口，实现 `ConsoleNotifier` 与 `CollectingNotifier`。',
              '练习 10-2：给 `Store` 加默认方法 `saveAll(Map)`，用循环调用 `save`。',
              '练习 10-3：写一个抽象类 `Report`，子类只实现「取数据」与「渲染」。',
              '练习 10-4：解释为什么「接口里加默认方法」比「在实现类里各写一遍」更好。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 10-4 参考',
            text: '默认方法让所有实现自动获得新行为，且不破坏已有代码；各写一遍会出现多份可能不一致的逻辑，改一处漏一处。',
          },
        ],
        takeaways: [
          '接口描述能力，可多实现；抽象类可持有状态，只能单继承。',
          '默认方法用于向后兼容地扩展接口，不是工具箱。',
          '调用方依赖接口，实现可替换，测试可塞假对象。',
        ],
      },
      {
        id: 'jv-records',
        title: '枚举、记录类与不可变设计',
        lead: 'Java 里表达「一组固定值」用枚举，表达「一组数据的载体」用 record。两者都能替你写掉大量样板代码。',
        blocks: [
          {
            t: 'p',
            text: '枚举不是常量集合的语法糖：它是完整的类，可以有字段、方法、构造器，并且天然单例、可安全比较、可放进 `switch`。record 则是不可变数据载体的简写。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '写带字段与方法的枚举，并知道 `values()`、`valueOf` 的代价；',
              '用 record 替代手写的值对象；',
              '理解「不可变」带来的线程安全与缓存友好。',
            ],
          },
          { t: 'h', text: '枚举：带数据的常量' },
          {
            t: 'code',
            lang: 'text',
            title: '例 11-1 状态机里的枚举',
            code: `public enum Status {
    DRAFT("草稿", false),
    PUBLISHED("已发布", true),
    ARCHIVED("已归档", false);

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
            title: '例 11-2 用枚举替代魔法字符串',
            code: `public class StatusDemo {
    public static void main(String[] args) {
        Status status = Status.valueOf("PUBLISHED");
        System.out.println(status.label() + " " + status.visible());

        for (Status value : Status.values()) {          // 每次调用都复制数组
            System.out.println(value.ordinal() + " " + value.name());
        }

        switch (status) {
            case DRAFT -> System.out.println("可编辑");
            case PUBLISHED -> System.out.println("只读");
            case ARCHIVED -> System.out.println("已归档");
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '不要依赖 `ordinal()`',
            text: '它随声明顺序变化，一旦调整顺序或插值，存进数据库的数字就全错。需要持久化就存 `name()`，并显式处理未知值。',
          },
          { t: 'h', text: 'record：一行写完值对象' },
          {
            t: 'code',
            lang: 'text',
            title: '例 11-3 等价的两种写法',
            code: `// 手写：40 行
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

// record：一行
record Point(int x, int y) { }`,
          },
          {
            t: 'p',
            text: 'record 自动生成：全参构造器、访问器 `x()`、`equals`、`hashCode`、`toString`。字段是 `private final`，没有 setter——它是值，不是可变实体。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 11-4 紧凑构造器做校验',
            code: `public record Range(int low, int high) {
    public Range {
        if (low > high) {
            throw new IllegalArgumentException("low 不能大于 high: " + low + " > " + high);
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
            title: '紧凑构造器没有参数列表',
            text: '`public Range { ... }` 里可以直接给参数重新赋值（会用于字段初始化），校验写在这里，所有构造路径都会经过。',
          },
          { t: 'h', text: 'record 不能做什么' },
          {
            t: 'list',
            items: [
              '不能被继承（隐式 `final`），也不能继承别的类；',
              '字段不可变，需要可变状态就用普通类；',
              '可以有静态字段、静态方法、实例方法，但不能声明额外实例字段；',
              '实现了 `equals`/`hashCode`，可以直接当 `HashMap` 的键。',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 11-5 record 当集合键',
            code: `import java.util.HashMap;
import java.util.Map;

public class RecordKey {
    record Coord(int x, int y) { }

    public static void main(String[] args) {
        Map<Coord, String> labels = new HashMap<>();
        labels.put(new Coord(1, 2), "起点");
        System.out.println(labels.get(new Coord(1, 2)));   // 起点
    }
}`,
          },
          { t: 'h', text: '不可变的收益' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**线程安全**：没有可改状态，不需要加锁；',
              '**可缓存**：值不变，哈希不变；',
              '**易推理**：传出去的对象不会被别人偷偷改；',
              '**可做键**：`equals`/`hashCode` 稳定。',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '什么时候用 record',
            text: '「一组值放一起传」就用 record：坐标、金额区间、API 返回体、配置快照。需要身份与生命周期（连接、缓存项、可变实体）时才用普通类。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 11-1：写枚举 `Plan`（FREE/PRO/TEAM），带价格与额度字段，以及 `isPaid()`。',
              '练习 11-2：用 record 表示 `Money(long cents, String currency)`，并在构造器里校验币种非空。',
              '练习 11-3：解释为什么枚举里不要用 `ordinal()` 持久化。',
              '练习 11-4：把第 9 章的 `Point` 改成 record，验证 `HashSet` 去重仍然有效。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 11-2 参考',
            text: '`public Money { if (currency == null || currency.isBlank()) throw ...; cents = Math.max(0, cents); }`。注意别在紧凑构造器里再写 `this.cents = ...`。',
          },
        ],
        takeaways: [
          '枚举是完整类，有价值也有方法；持久化存 `name()`，别存 `ordinal()`。',
          'record 自动生成构造器、访问器与三个 Object 方法，适合值对象。',
          '不可变带来线程安全、可缓存、可做键。',
        ],
      },
      {
        id: 'jv-exceptions',
        title: '异常体系与资源关闭',
        lead: 'Java 把异常分成受检与非受检两类。分界线决定「编译器会不会逼你处理」，也决定你的 API 好不好用。',
        blocks: [
          {
            t: 'p',
            text: '`Throwable` 下分 `Error`（JVM 级问题，不该捕获）与 `Exception`。`Exception` 又分受检（必须处理）与运行时异常（可以不处理）。选择哪一种，是 API 设计问题。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '分清受检异常与运行时异常的适用场景；',
              '用 try-with-resources 保证资源关闭；',
              '保留异常链，不吞掉根因。',
            ],
          },
          { t: 'h', text: '两类异常' },
          {
            t: 'table',
            head: ['类型', '例子', '编译器要求', '建议'],
            rows: [
              [
                '受检 `Exception`',
                '`IOException`、`SQLException`',
                '必须捕获或声明',
                '调用方能合理恢复时用',
              ],
              [
                '运行时 `RuntimeException`',
                '`IllegalArgumentException`、`NullPointerException`',
                '不强制',
                '参数错误、状态非法',
              ],
              ['`Error`', '`OutOfMemoryError`', '不强制', '不捕获，让它退出'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 12-1 受检异常的处理',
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
        return Files.readString(path);        // 声明抛出，交给调用方
    }

    public static void main(String[] args) {
        System.out.println(readOrEmpty(Path.of("missing.txt")).isEmpty());
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '不要把所有异常都变成运行时异常',
            text: '「包一层 RuntimeException」看着省事，实际把「必须处理」的信息删掉了。要么让调用方处理，要么在边界处翻译成领域异常并保留原因。',
          },
          { t: 'h', text: 'try-with-resources' },
          {
            t: 'code',
            lang: 'text',
            title: '例 12-2 自动关闭',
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
        }                                    // 自动 close，异常也不会漏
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
            text: '只要实现了 `AutoCloseable`，就能放进 try 的括号里。多个资源按「后开先关」顺序关闭；关闭时的异常会作为「被抑制异常」挂在主异常上，不会覆盖原来的错误。',
          },
          { t: 'h', text: '自定义异常与异常链' },
          {
            t: 'code',
            lang: 'text',
            title: '例 12-3 按层定义异常',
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
            throw new StorageException("读取配置失败: " + path, e);   // 保留根因
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`cause` 不是可选的',
            text: '构造时把原始异常传进去，堆栈里才会同时出现「直接原因」与「根因」。丢了 cause，排查时只能看到最后一层，等于把线索扔了。',
          },
          { t: 'h', text: '什么时候不该抛异常' },
          {
            t: 'list',
            items: [
              '正常的业务分支（找不到就是空），用返回值表达；',
              '循环里用异常做控制流——创建异常对象要填堆栈，很贵；',
              '可以预先校验的输入，先校验再执行。',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 12-4 异常不该用于流程控制',
            code: `import java.util.List;

public class AvoidExceptions {
    static int indexOf(List<String> names, String target) {
        // 不要用 try { return names.indexOf(target); } catch ... 
        for (int i = 0; i < names.size(); i++) {
            if (names.get(i).equals(target)) return i;
        }
        return -1;                            // 约定：找不到返回 -1
    }

    public static void main(String[] args) {
        System.out.println(indexOf(List.of("a", "b"), "b"));
    }
}`,
          },
          { t: 'h', text: 'finally 的边界' },
          {
            t: 'p',
            text: '`finally` 一定执行（除非 JVM 退出）。但不要在 `finally` 里 `return` 或抛异常——它会覆盖 `try` 里的返回值与异常，让问题变得不可见。',
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`finally` 里别写业务逻辑',
            text: '它适合释放资源。`try-with-resources` 已经覆盖了大多数场景，手写 `finally` 反而容易漏。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 12-1：写 `parseIntOr(String s, int fallback)`，非法输入返回 fallback。',
              '练习 12-2：自定义 `ValidationException`，在参数校验失败时抛出，并保留原始 `NumberFormatException`。',
              '练习 12-3：用 try-with-resources 读一个文件并统计行数，确保异常时也关闭。',
              '练习 12-4：解释为什么在 `finally` 里 `return` 会吞掉异常。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 12-4 参考',
            text: '`finally` 的 `return` 会替换方法的返回值，正在传播的异常被丢弃，调用方只看到「正常返回」，故障被隐藏。',
          },
        ],
        takeaways: [
          '受检异常用于「调用方能恢复」的场景，其余用运行时异常。',
          '实现了 `AutoCloseable` 就用 try-with-resources，别手写 `finally`。',
          '自定义异常必须传 cause，`finally` 里不要 `return`。',
        ],
      },
      {
        id: 'jv-collections',
        title: '集合框架',
        lead: 'ArrayList 与 LinkedList 的差距不在「谁更快」，而在「怎么用」。选错结构，复杂度直接差一个量级。',
        blocks: [
          {
            t: 'p',
            text: '集合分三大类：`List`（有序可重复）、`Set`（不重复）、`Map`（键值）。每个接口下都有多种实现，差别在底层结构与复杂度。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '按访问模式选实现，而不是凭印象；',
              '用 `Map` 的 `getOrDefault`、`computeIfAbsent` 简化代码；',
              '知道 `HashMap` 的键为什么要重写 `equals/hashCode`。',
            ],
          },
          { t: 'h', text: '三种 List' },
          {
            t: 'table',
            head: ['实现', '底层', '随机访问', '头部插入/删除', '适用'],
            rows: [
              ['`ArrayList`', '动态数组', 'O(1)', 'O(n)', '绝大多数场景'],
              ['`LinkedList`', '双向链表', 'O(n)', 'O(1)', '频繁头尾进出，兼作队列'],
              ['`CopyOnWriteArrayList`', '写时复制', 'O(1)', 'O(n)', '读多写极少的监听器列表'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 13-1 ArrayList 的扩容代价',
            code: `import java.util.ArrayList;
import java.util.List;

public class ListGrowth {
    public static void main(String[] args) {
        List<Integer> slow = new ArrayList<>();       // 默认容量 10，反复扩容
        long start = System.nanoTime();
        for (int i = 0; i < 200_000; i++) slow.add(i);
        System.out.println("默认容量: " + (System.nanoTime() - start) / 1_000_000 + "ms");

        List<Integer> fast = new ArrayList<>(200_000); // 预估容量，一次分配
        start = System.nanoTime();
        for (int i = 0; i < 200_000; i++) fast.add(i);
        System.out.println("预估容量: " + (System.nanoTime() - start) / 1_000_000 + "ms");
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '能预估就传容量',
            text: '扩容是「申请更大数组 + 复制全部元素」，1.5 倍增长意味着总量约 2 倍复制。知道大概数量时，`new ArrayList<>(n)` 几乎零成本。',
          },
          { t: 'h', text: 'Set 与 Map 的选择' },
          {
            t: 'code',
            lang: 'text',
            title: '例 13-2 HashSet / TreeSet / LinkedHashSet',
            code: `import java.util.LinkedHashSet;
import java.util.Set;
import java.util.TreeSet;

public class Sets {
    public static void main(String[] args) {
        Set<String> hash = Set.of("b", "a", "c");            // 不可变，不保证顺序
        Set<String> linked = new LinkedHashSet<>(java.util.List.of("b", "a", "c"));
        Set<String> tree = new TreeSet<>(java.util.List.of("b", "a", "c"));

        System.out.println(hash);
        System.out.println(linked);      // [b, a, c]：插入顺序
        System.out.println(tree);        // [a, b, c]：自然序
    }
}`,
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 13-3 Map 的三个常用技巧',
            code: `import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class MapTips {
    public static void main(String[] args) {
        Map<String, Integer> counts = new HashMap<>();
        for (String word : List.of("a", "b", "a")) {
            counts.merge(word, 1, Integer::sum);              // 计数一行搞定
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
            text: '`merge` 适合「累加/合并」，`computeIfAbsent` 适合「分组/索引」。它们比 `if (map.containsKey(...))` 少一次查找，也更不容易漏掉空值分支。',
          },
          { t: 'h', text: '不可变集合与视图' },
          {
            t: 'code',
            lang: 'text',
            title: '例 13-4 `List.of` 与 `unmodifiableList`',
            code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Immutable {
    public static void main(String[] args) {
        List<String> fixed = List.of("a", "b");     // 不可变，元素不能为 null
        // fixed.add("c");                          // UnsupportedOperationException

        List<String> mutable = new ArrayList<>(List.of("a"));
        List<String> view = Collections.unmodifiableList(mutable);
        mutable.add("b");                            // 原集合变，视图跟着变
        System.out.println(view);                    // [a, b]
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`unmodifiableList` 是视图，不是快照',
            text: '它只是禁止通过该引用修改，原集合仍可变。要真正的快照用 `List.copyOf(mutable)`。',
          },
          { t: 'h', text: '遍历时删除' },
          {
            t: 'code',
            lang: 'text',
            title: '例 13-5 正确删除元素',
            code: `import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

public class RemoveWhileIterating {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>(List.of("a", "bb", "c"));

        // 方式一：removeIf（最推荐）
        names.removeIf(name -> name.length() > 1);
        System.out.println(names);                  // [a, c]

        // 方式二：显式迭代器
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
            text: '直接用增强 for 删除会抛 `ConcurrentModificationException`（fail-fast）。要么用 `removeIf`，要么用迭代器，要么先收集再统一删。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 13-1：统计一段文本的词频，输出前三个（用 `Map.merge`）。',
              '练习 13-2：用 `computeIfAbsent` 把学生按首字母分组。',
              '练习 13-3：比较 `ArrayList` 与 `LinkedList` 在 10 万次头部插入下的耗时。',
              '练习 13-4：解释为什么 `HashMap` 的键必须正确实现 `hashCode`。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 13-3 参考',
            text: '`ArrayList` 头部插入是 O(n)，10 万次约 50 亿次搬移；`LinkedList` 是 O(1)，差距通常几个数量级。但 `LinkedList` 随机访问很慢，别一刀切。',
          },
        ],
        takeaways: [
          'ArrayList 默认场景；频繁头尾进出才用 LinkedList；读多写极少用 CopyOnWrite。',
          '能预估容量就传给 ArrayList / HashMap。',
          '遍历删除用 `removeIf`；`unmodifiableList` 是视图不是快照。',
        ],
      },
      {
        id: 'jv-generics',
        title: '泛型与类型擦除',
        lead: '泛型让你在编译期发现类型错误，但它只在编译期存在——运行时类型信息被「擦除」了。理解这一点，才能解释那些奇怪的限制。',
        blocks: [
          {
            t: 'p',
            text: '`List<String>` 与 `List<Integer>` 在运行时是同一个类 `List`。编译器插入强制转换，保证你取出来的是 `String`；但 JVM 看不到泛型参数，所以不能 `new T[]`、不能 `instanceof List<String>`。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '写泛型类与泛型方法，并正确设置上界；',
              '分清 `? extends T` 与 `? super T` 的用途；',
              '解释类型擦除带来的四个限制。',
            ],
          },
          { t: 'h', text: '泛型类与方法' },
          {
            t: 'code',
            lang: 'text',
            title: '例 14-1 一个类型安全的容器',
            code: `import java.util.ArrayList;
import java.util.List;

public class Box<T> {
    private final List<T> items = new ArrayList<>();

    public void add(T item) { items.add(item); }

    public T first() {
        if (items.isEmpty()) throw new IllegalStateException("盒子是空的");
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
            title: '`extends` 在这里是「上界」',
            text: '`<U extends Comparable<U>>` 表示「U 必须实现 Comparable」，不是继承关系。上界决定了你能调用哪些方法。',
          },
          { t: 'h', text: '通配符：PECS' },
          {
            t: 'p',
            text: '记住一句话：**Producer extends, Consumer super**。只从容器里读（生产者）用 `? extends T`；只往里写（消费者）用 `? super T`。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 14-2 两种通配符的用途',
            code: `import java.util.ArrayList;
import java.util.List;

public class Wildcards {
    static double sum(List<? extends Number> values) {   // 只读
        double total = 0;
        for (Number value : values) total += value.doubleValue();
        return total;
    }

    static void addInts(List<? super Integer> target) {  // 只写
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
            head: ['写法', '能读吗', '能写吗', '典型用途'],
            rows: [
              ['`List<T>`', '能', '能', '明确同一个类型'],
              ['`List<? extends T>`', '能（当作 T）', '不能（除 null）', '只读汇总、遍历'],
              ['`List<? super T>`', '只能当 Object', '能写 T', '收集结果'],
              ['`List<?>`', '只能当 Object', '不能', '不关心类型'],
            ],
          },
          { t: 'h', text: '类型擦除的四个后果' },
          {
            t: 'list',
            ordered: true,
            items: [
              '不能 `new T[]`——运行时不知道 T 是什么，用 `Object[]` 或传入 `Class<T>`；',
              '不能 `instanceof List<String>`——只能判断 `List`；',
              '不能重载 `f(List<String>)` 与 `f(List<Integer>)`——擦除后签名相同；',
              '静态成员不能用类的类型参数。',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 14-3 需要类型时把 Class 传进来',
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
            title: '`@SuppressWarnings` 要写明理由',
            text: '它是「我知道这里不安全，但我保证过了」。宁可在方法上加注释说明为什么不变量成立，也不要整类压制——那会把真正的问题一起藏起来。',
          },
          { t: 'h', text: '泛型与继承的边界' },
          {
            t: 'p',
            text: '`List<Integer>` 不是 `List<Number>` 的子类型，否则就能往里塞 `Double` 了。这正是需要通配符的原因。数组则相反（协变），所以 `Object[] arr = new String[1]; arr[0] = 1;` 会在运行期抛 `ArrayStoreException`——泛型选择在编译期拦住它。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 14-1：写泛型方法 `firstOrNull(List<T>)`，空列表返回 `null`。',
              '练习 14-2：写 `copy(List<? extends T> src, List<? super T> dst)`。',
              '练习 14-3：解释为什么不能 `new ArrayList<T>()` 里的 `T[]`，以及两种替代方案。',
              '练习 14-4：说明 `List<Integer>` 为什么不能赋给 `List<Number>`。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 14-2 参考',
            text: '这正是 `Collections.copy` 的签名：源是生产者（extends），目标是消费者（super），两边类型一致时才能安全搬运。',
          },
        ],
        takeaways: [
          '泛型只在编译期存在，运行时被擦除。',
          'PECS：生产者 `extends`，消费者 `super`。',
          '需要运行时类型就传 `Class<T>`，别用未检查转换硬撑。',
        ],
      },
      {
        id: 'jv-streams',
        title: 'Lambda、函数式接口与 Stream',
        lead: 'Stream 不是集合，而是一条「流水线」：声明要做什么，不写怎么做。用对了代码短一半，用错了调试变困难。',
        blocks: [
          {
            t: 'p',
            text: 'Lambda 是「一个函数的简写」，只能赋给函数式接口。Stream 把「遍历 + 过滤 + 转换 + 汇总」拆成链式调用，每一步都返回新的流，直到终止操作才真正执行。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '写出可读的 Lambda 与方法引用；',
              '用 `filter`/`map`/`sorted`/`collect` 完成常见数据处理；',
              '知道什么时候该放弃 Stream，回到普通循环。',
            ],
          },
          { t: 'h', text: 'Lambda 与方法引用' },
          {
            t: 'code',
            lang: 'text',
            title: '例 15-1 三种写法',
            code: `import java.util.List;
import java.util.function.Function;
import java.util.function.Predicate;

public class Lambdas {
    public static void main(String[] args) {
        Predicate<String> blank = s -> s == null || s.isBlank();     // Lambda
        Function<String, Integer> length = String::length;            // 方法引用
        Runnable task = () -> System.out.println("跑一次");

        System.out.println(blank.test("  "));
        System.out.println(length.apply("hello"));
        task.run();

        List.of("a", "b").forEach(System.out::println);              // 绑定方法引用
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '方法引用有四种形态',
            text: '`String::length`（实例方法，作用于参数）、`list::add`（绑定实例）、`Integer::parseInt`（静态方法）、`ArrayList::new`（构造器）。能用方法引用就别写 `x -> f(x)`。',
          },
          { t: 'h', text: 'Stream 的四个阶段' },
          {
            t: 'code',
            lang: 'text',
            title: '例 15-2 filter / map / sorted / collect',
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
            .filter(s -> s.score() >= 85)              // 中间操作：惰性
            .sorted(Comparator.comparingInt(Student::score).reversed())
            .map(Student::name)
            .collect(Collectors.toList());             // 终止操作：触发执行

        System.out.println(top);                       // [Ada, Cara]
    }
}`,
          },
          {
            t: 'p',
            text: '中间操作（`filter`/`map`/`sorted`/`distinct`/`limit`）只是记录，不会遍历；终止操作（`collect`/`forEach`/`count`/`reduce`/`anyMatch`）才会真正跑一遍，而且元素只遍历一次。',
          },
          { t: 'h', text: '常用汇总' },
          {
            t: 'table',
            head: ['需求', '写法'],
            rows: [
              ['计数', '`stream.count()`'],
              ['求和', '`stream.mapToInt(Student::score).sum()`'],
              ['平均', '`mapToInt(...).average().orElse(0)`'],
              ['最大值', '`max(Comparator.naturalOrder())`'],
              ['拼接', '`collect(Collectors.joining(", "))`'],
              ['分组', '`collect(Collectors.groupingBy(Student::name))`'],
              ['转 Map', '`collect(Collectors.toMap(Student::name, Student::score))`'],
              ['分区', '`collect(Collectors.partitioningBy(s -> s.score() >= 60))`'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 15-3 分组与统计',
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
          { t: 'h', text: '懒加载与副作用' },
          {
            t: 'code',
            lang: 'text',
            title: '例 15-4 没有终止操作就什么都不发生',
            code: `import java.util.List;

public class Laziness {
    public static void main(String[] args) {
        List<String> names = List.of("a", "bb", "ccc");

        names.stream().map(name -> {
            System.out.println("处理 " + name);
            return name.length();
        });                                        // 没有输出：没有终止操作

        long total = names.stream().mapToInt(String::length).sum();
        System.out.println(total);                 // 6：这时才执行
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '不要在流里改外部状态',
            text: '`stream().forEach(list::add)` 既不可并行也不安全。用 `collect` 生成新集合；需要副作用（写文件、发请求）时，明确用 for 循环更清楚。',
          },
          { t: 'h', text: '什么时候不用 Stream' },
          {
            t: 'list',
            items: [
              '需要 `break`/`continue` 或复杂控制流：普通循环更直白；',
              '需要访问索引：`IntStream.range` 不如 for 直观；',
              '链超过五步：拆成几个具名方法，或退回循环；',
              '性能极端敏感：流有额外分配，基准测试后再决定。',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '可读性优先',
            text: 'Stream 的价值是「意图清楚」。一段要读三遍才懂的链式调用，不如五行循环。',
          },
          { t: 'h', text: '并行流要谨慎' },
          {
            t: 'code',
            lang: 'text',
            title: '例 15-5 `parallelStream` 的代价',
            code: `import java.util.stream.IntStream;

public class Parallel {
    public static void main(String[] args) {
        long start = System.nanoTime();
        long sum = IntStream.rangeClosed(1, 10_000_000).parallel().asLongStream().sum();
        System.out.println(sum + " in " + (System.nanoTime() - start) / 1_000_000 + "ms");

        // 小数据、IO 密集、有共享状态时，并行流往往更慢甚至出错
    }
}`,
          },
          {
            t: 'p',
            text: '并行流用的是公共 ForkJoinPool，会影响同进程里的其它任务；结果顺序、线程安全都要自己保证。除非数据量大且是纯计算，否则用顺序流。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 15-1：用 Stream 取出成绩前两名，只保留姓名。',
              '练习 15-2：按分类分组求总价，并输出成 `分类: 总价` 的字符串。',
              '练习 15-3：解释为什么 `stream().map(...)` 单独调用没有任何效果。',
              '练习 15-4：把一段带 `break` 的循环改成 Stream，比较可读性。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 15-2 参考',
            text: '`items.stream().collect(groupingBy(Item::category, summingInt(Item::price))).entrySet().stream().map(e -> e.getKey() + ": " + e.getValue()).collect(joining(", "))`，注意 Map 顺序不保证，需要顺序就 `TreeMap`。',
          },
        ],
        takeaways: [
          'Stream 是惰性流水线，没有终止操作就什么都不做。',
          '`filter/map/sorted` 是中间操作，`collect/count/reduce` 才触发执行。',
          '复杂控制流、索引、副作用场景用普通循环更清楚。',
        ],
      },
      {
        id: 'jv-optional',
        title: 'Optional 与空值处理',
        lead: '`Optional` 不是为了「消灭 null」，而是让「可能没有」这件事出现在方法签名里，逼调用方处理。',
        blocks: [
          {
            t: 'p',
            text: '`NullPointerException` 是 Java 最常见的运行时异常。`Optional<T>` 是一个容器：要么装着值，要么是空的。它把「缺失」变成类型的一部分。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `map`/`flatMap`/`orElse` 写出无分支的空值处理；',
              '知道 `Optional` 不该出现在字段、参数与集合里；',
              '区分 `orElse` 与 `orElseGet` 的求值时机。',
            ],
          },
          { t: 'h', text: '创建与消费' },
          {
            t: 'code',
            lang: 'text',
            title: '例 16-1 三种创建方式',
            code: `import java.util.Optional;

public class Create {
    public static void main(String[] args) {
        Optional<String> present = Optional.of("ada");
        Optional<String> nullable = Optional.ofNullable(null);
        Optional<String> empty = Optional.empty();

        System.out.println(present.isPresent() + " " + nullable.isPresent() + " " + empty.isEmpty());

        // Optional.of(null) 直接 NPE——这是刻意的：不确定就用 ofNullable
        try {
            Optional.of(null);
        } catch (NullPointerException e) {
            System.out.println("of(null) 抛 NPE");
        }
    }
}`,
          },
          { t: 'h', text: '链式处理' },
          {
            t: 'code',
            lang: 'text',
            title: '例 16-2 从嵌套结构里取一个字段',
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
        System.out.println(cityOf(new User("Ada", new Address("北京"))));
        System.out.println(cityOf(new User("Bob", null)));
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`map` 遇到空就短路',
            text: '中间任何一步是空，整条链直接返回 `Optional.empty()`，不会再调用后面的方法。所以 `.map(Address::city)` 里不用担心 `address` 为 null。',
          },
          { t: 'h', text: '取值的四种方式' },
          {
            t: 'table',
            head: ['方法', '空时行为', '何时用'],
            rows: [
              ['`orElse(value)`', '返回给定值（**一定会求值**）', '默认值是常量'],
              ['`orElseGet(supplier)`', '调用函数生成（惰性）', '默认值要计算/有副作用'],
              ['`orElseThrow()`', '抛 `NoSuchElementException`', '缺失即错误'],
              ['`ifPresentOrElse(...)`', '分别执行两个分支', '需要区分处理'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 16-3 orElse 与 orElseGet 的差别',
            code: `import java.util.Optional;

public class Defaults {
    static String expensive() {
        System.out.println("计算默认值…");
        return "fallback";
    }

    public static void main(String[] args) {
        Optional<String> present = Optional.of("value");

        System.out.println(present.orElse(expensive()));      // 即使有值也会打印
        System.out.println(present.orElseGet(Defaults::expensive));  // 不会打印
    }
}`,
          },
          {
            t: 'p',
            text: '`orElse` 的参数在调用前就求值了，所以「有值」时那笔开销白花。默认值需要计算、查库、创建对象时，一律用 `orElseGet`。',
          },
          { t: 'h', text: '不该用 Optional 的地方' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**字段**：`Optional` 不能序列化，很多框架也不支持；字段用 `null` + 校验。',
              '**方法参数**：参数「可以没有」应该重载，而不是让调用方包一层。',
              '**集合元素**：`List<Optional<T>>` 没有意义，直接不放入即可。',
              '**返回集合**：返回空集合，而不是 `Optional<List<T>>`。',
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`Optional.get()` 少用',
            text: '它等价于「我确定有值」，没有比直接判空更安全。用 `orElseThrow`、`map`、`ifPresent` 表达意图。',
          },
          { t: 'h', text: '和 null 共存的现实' },
          {
            t: 'code',
            lang: 'text',
            title: '例 16-4 边界处转换',
            code: `import java.util.Objects;
import java.util.Optional;

public class Boundary {
    static Optional<String> findName(long id) {
        String raw = id > 0 ? "ada" : null;      // 假装来自数据库
        return Optional.ofNullable(raw);
    }

    public static void main(String[] args) {
        String name = findName(1).orElse("匿名");
        System.out.println(name);

        System.out.println(Objects.equals(findName(-1).orElse(null), null));
    }
}`,
          },
          {
            t: 'p',
            text: '实用的分工：内部用 `Optional` 表达「可能没有」，边界（JSON、数据库、第三方 API）用 `null` 并在进出时转换。别让 `Optional` 泄漏到序列化格式里。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 16-1：写 `parseInt(String)` 返回 `Optional<Integer>`，非法输入返回空。',
              '练习 16-2：用 `map` 链从「订单 → 用户 → 地址 → 城市」取值，任一层缺失返回空。',
              '练习 16-3：解释 `orElse` 与 `orElseGet` 在性能上的差别。',
              '练习 16-4：说明为什么字段不该声明成 `Optional`。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 16-4 参考',
            text: '`Optional` 没有实现 `Serializable`，序列化框架与 ORM 支持不一；字段应当由构造器/校验维护不变量，用 `null` 或空对象表达缺失。',
          },
        ],
        takeaways: [
          '`Optional` 让「可能没有」出现在签名里，逼调用方处理。',
          '默认值要计算时用 `orElseGet`，`orElse` 会先求值。',
          '字段、参数、集合元素、序列化边界都不该用 `Optional`。',
        ],
      },
      {
        id: 'jv-strings',
        title: '字符串、格式化与文本块',
        lead: '`String` 不可变、进常量池、拼接有代价。这一章讲清 StringBuilder 的场合、格式化语法与文本块的缩进规则。',
        blocks: [
          {
            t: 'p',
            text: '`String` 是不可变对象：任何「修改」都返回新串。这带来两个后果——可以安全共享、可以进常量池；但循环里用 `+=` 会不断创建对象。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '在循环里用 `StringBuilder`，在简单拼接里用 `+`；',
              '用 `String.format` 控制宽度、精度、对齐；',
              '用文本块写多行字符串，并知道缩进是怎么被去掉的。',
            ],
          },
          { t: 'h', text: '拼接的三种方式' },
          {
            t: 'code',
            lang: 'text',
            title: '例 17-1 什么时候用哪个',
            code: `public class Concat {
    public static void main(String[] args) {
        String a = "hello";
        String b = a + " world";               // 少量拼接：编译器会优化成 StringBuilder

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
            title: '循环里别用 `+=`',
            text: '`s += x` 每轮都新建字符串并复制，总代价 O(n²)。用 `StringBuilder`（单线程）或 `StringBuffer`（多线程，实际很少需要）。',
          },
          { t: 'h', text: '常用方法' },
          {
            t: 'table',
            head: ['需求', '方法', '注意'],
            rows: [
              ['去空白', '`strip()`', '`trim()` 只处理 ASCII 空白'],
              ['判空', '`isEmpty()` / `isBlank()`', '`isBlank` 把全空白也当空'],
              ['拆分', '`split(regex)`', '参数是正则，`.` 要转义'],
              ['替换', '`replace` / `replaceAll`', '后者用正则'],
              ['查找', '`indexOf` / `contains`', '找不到返回 -1'],
              ['取子串', '`substring(begin, end)`', '左闭右开'],
              ['大小写', '`toLowerCase(Locale)`', '不带 Locale 会受系统语言影响'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 17-2 清洗一行日志',
            code: `public class Clean {
    public static void main(String[] args) {
        String line = "  ERROR   2026-11-19   disk full  ";
        String[] parts = line.strip().split("\\\\s+", 3);
        System.out.println(parts[0] + " | " + parts[1] + " | " + parts[2]);

        System.out.println("a.b.c".split("\\\\.").length);   // 3：点是正则元字符
        System.out.println("Hello".toLowerCase(java.util.Locale.ROOT));
    }
}`,
          },
          { t: 'h', text: '格式化' },
          {
            t: 'code',
            lang: 'text',
            title: '例 17-3 常用占位符',
            code: `public class Format {
    public static void main(String[] args) {
        System.out.printf("%-8s|%8s|%n", "left", "right");
        System.out.printf("%05d %,.2f%n", 42, 1234567.891);
        System.out.printf("%.1f%%%n", 87.34);
        System.out.printf("%s 共 %d 项%n", "清单", 3);

        String row = String.format("%-6s %3d", "Ada", 92);
        System.out.println(row);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`String.format` 比拼接慢',
            text: '它要解析格式串、装箱参数。日志、循环里大量格式化时，先判断级别再格式化（`if (log.isDebugEnabled())`），或用占位符 API。',
          },
          { t: 'h', text: '文本块（Java 15+）' },
          {
            t: 'code',
            lang: 'text',
            title: '例 17-4 写 SQL 与 JSON 片段',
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
            text: '文本块以 `"""` 开始，换行后写内容。缩进按「所有行中最小的公共缩进」去掉，所以上面每行都缩进了 12 个空格，输出时对齐到左边界。结尾的 `"""` 位置决定最后有没有换行。',
          },
          {
            t: 'note',
            tone: 'tip',
            title: '文本块里的 `\\` 是行连接',
            text: '行尾写 `\\` 会把下一行接上来（不产生换行），适合写很长的 JSON 或 SQL，又不希望它影响排版。',
          },
          { t: 'h', text: '字符与码点' },
          {
            t: 'code',
            lang: 'text',
            title: '例 17-5 别用 `char` 遍历任意文本',
            code: `public class CodePoints {
    public static void main(String[] args) {
        String text = "中文A";
        System.out.println(text.length());              // 3 个 char
        System.out.println(text.codePointCount(0, text.length()));  // 3 个码点

        text.codePoints().forEach(cp -> System.out.print(cp + " "));
        System.out.println();
        System.out.println(text.substring(0, 1));       // 中
    }
}`,
          },
          {
            t: 'p',
            text: '补充平面字符（很多 emoji）占两个 `char`，`length()` 会把它们算成两个。需要按「用户看到的字符」处理时，用 `codePointCount` 与 `offsetByCodePoints`。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 17-1：把一段用逗号分隔的字符串转成 `List<String>`，去掉空白项。',
              '练习 17-2：用 `String.format` 输出一张对齐的成绩表。',
              '练习 17-3：用文本块写一段三行的 SQL，并保证缩进正确。',
              '练习 17-4：解释 `"a.b".split(".")` 为什么返回空数组。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 17-4 参考',
            text: '`split` 的参数是正则，`.` 匹配任意字符，于是每个位置都被当成分隔符，结果全是空串。要按字面点分割就写 `split("\\\\.")`。',
          },
        ],
        takeaways: [
          '循环拼接用 `StringBuilder`；少量拼接用 `+` 即可。',
          '`strip` 比 `trim` 更全；`split` 的参数是正则。',
          '文本块按最小公共缩进去缩进；补充平面字符占两个 `char`。',
        ],
      },
      {
        id: 'jv-io',
        title: 'IO、NIO 与文件编码',
        lead: 'Java 的 IO 分两条线：字节流处理二进制，字符流处理文本。选错的那条，乱码就来了。',
        blocks: [
          {
            t: 'p',
            text: '`InputStream`/`OutputStream` 面向字节，`Reader`/`Writer` 面向字符。字符流内部要指定编码，默认用平台编码——这正是跨平台乱码的根源。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `Files` 工具类完成常见读写，避免手写流嵌套；',
              '读写文本时显式指定 `StandardCharsets.UTF_8`；',
              '用缓冲与 NIO 处理大文件。',
            ],
          },
          { t: 'h', text: 'Files 的常用方法' },
          {
            t: 'code',
            lang: 'text',
            title: '例 18-1 一次读完、逐行读、追加',
            code: `import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.List;

public class FilesDemo {
    public static void main(String[] args) throws IOException {
        Path path = Path.of("notes.txt");
        Files.writeString(path, "第一行\\n第二行\\n", StandardCharsets.UTF_8);

        String all = Files.readString(path, StandardCharsets.UTF_8);
        System.out.println(all.length());

        List<String> lines = Files.readAllLines(path, StandardCharsets.UTF_8);
        System.out.println(lines.size());

        Files.writeString(path, "追加\\n", StandardOpenOption.APPEND);

        Files.deleteIfExists(path);
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '一律显式指定编码',
            text: '不写编码时用 `Charset.defaultCharset()`，Windows 上可能是 GBK。同一份文件在不同机器上读出不同结果，是「本地正常、线上乱码」的典型原因。',
          },
          { t: 'h', text: '流式读取大文件' },
          {
            t: 'code',
            lang: 'text',
            title: '例 18-2 按行处理，内存恒定',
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
            text: '`readAllLines` 会把整个文件读进内存；日志动辄几个 G，必须逐行读。`Files.lines(path)` 也返回流，但要注意它需要关闭（用 try-with-resources）。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 18-3 用 Files.lines 统计',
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
          { t: 'h', text: '字节流：复制与二进制' },
          {
            t: 'code',
            lang: 'text',
            title: '例 18-4 复制文件与路径操作',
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

        // 临时目录：用完即删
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
            title: '原子写要自己保证',
            text: '`Files.write` 不是原子的：写到一半崩溃会留下半截文件。重要数据先写临时文件，再 `Files.move(tmp, target, ATOMIC_MOVE)`。',
          },
          { t: 'h', text: '序列化与 JSON' },
          {
            t: 'p',
            text: 'Java 的 `Serializable` 是私有格式，跨语言不可读、反序列化有安全风险。对外一律用 JSON（Jackson/Gson），`record` 与 `enum` 都能直接映射。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 18-5 不要用原生序列化做存储',
            code: `import java.io.Serializable;

// 能编译，但不建议作为持久化格式
class OldStyle implements Serializable {
    private static final long serialVersionUID = 1L;
    String name;
}

// 推荐：record + JSON
record Card(String front, String back) { }`,
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 18-1：统计一个文件的行数与空行数，用 `Files.lines` 实现。',
              '练习 18-2：写 `copyAtomic(Path src, Path dst)`，用临时文件 + `ATOMIC_MOVE`。',
              '练习 18-3：解释为什么不写编码时会出现乱码，给出两种修复方式。',
              '练习 18-4：把一段用 `FileInputStream` 手写的代码改成 `Files` 工具类。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 18-2 参考',
            text: '先 `Files.createTempFile(dir)`，`Files.copy(src, tmp, REPLACE_EXISTING)`，再 `Files.move(tmp, dst, ATOMIC_MOVE, REPLACE_EXISTING)`；失败时删掉临时文件。',
          },
        ],
        takeaways: [
          '字节流处理二进制，字符流处理文本；字符流必须显式指定编码。',
          '大文件逐行读，别用 `readAllLines`。',
          '重要写入走临时文件 + 原子移动。',
        ],
      },
      {
        id: 'jv-threads',
        title: '并发基础',
        lead: '线程不是越多越好。先分清任务是 CPU 密集还是 IO 密集，再决定用线程、线程池还是异步。',
        blocks: [
          {
            t: 'p',
            text: 'Java 的并发原语比 Python 强：没有 GIL，多线程能真正并行。代价是共享状态需要同步，否则会出现「读数正确、结果错误」的隐蔽 bug。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `ExecutorService` 管理线程，而不是手动 `new Thread`；',
              '知道 `synchronized` 保护的是什么；',
              '理解可见性、原子性与有序性三件事。',
            ],
          },
          { t: 'h', text: '创建线程的三种方式' },
          {
            t: 'code',
            lang: 'text',
            title: '例 19-1 Runnable 与线程池',
            code: `import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

public class Start {
    public static void main(String[] args) throws InterruptedException {
        Runnable task = () -> System.out.println(Thread.currentThread().getName() + " 干活");

        Thread thread = new Thread(task, "worker-1");
        thread.start();
        thread.join();                       // 等它结束

        ExecutorService pool = Executors.newFixedThreadPool(2);
        for (int i = 0; i < 4; i++) pool.submit(task);
        pool.shutdown();                      // 不再接新任务
        pool.awaitTermination(2, TimeUnit.SECONDS);
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '线程池优先',
            text: '手动 `new Thread` 无法复用、无法限流、无法统一关停。生产代码一律用 `ExecutorService`，并显式 `shutdown()`，否则 JVM 不会退出。',
          },
          { t: 'h', text: '竞态：为什么结果少了一半' },
          {
            t: 'code',
            lang: 'text',
            title: '例 19-2 `count++` 不是原子操作',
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

        System.out.println(count);   // 通常小于 200000
    }
}`,
          },
          {
            t: 'p',
            text: '`count++` 是「读 → 加 → 写」三步，两个线程可能读到同一个旧值。修法有三种：`synchronized`、`AtomicInteger`、或干脆不共享（每个线程算自己的，最后合并）。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 19-3 三种修法',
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
          { t: 'h', text: 'synchronized 保护什么' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**互斥**：同一把锁同一时刻只有一个线程能进入；',
              '**可见性**：退出同步块会把修改刷给其它线程；',
              '**不保证什么**：它不保证顺序，也不保证多个字段之间的一致（除非都在同一把锁里改）。',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 19-4 锁要保护「同一组」状态',
            code: `public class Account {
    private long balance;

    public synchronized void deposit(long cents) {
        balance += cents;
    }

    public synchronized void withdraw(long cents) {
        if (cents > balance) throw new IllegalStateException("余额不足");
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
            title: '锁对象不能是可变的',
            text: '`synchronized(this)` 在对象被替换或外部可访问时不可靠；用 `private final Object lock` 或 `ReentrantLock`，边界更清楚。',
          },
          { t: 'h', text: 'volatile 解决什么' },
          {
            t: 'p',
            text: '`volatile` 保证「写之后立刻对其它线程可见」，并禁止指令重排。它**不保证原子性**——`volatile int count; count++` 依然会丢更新。它适合「一个线程写、多个线程读」的标志位。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 19-5 停止标志',
            code: `public class StopFlag {
    private static volatile boolean running = true;

    public static void main(String[] args) throws InterruptedException {
        Thread worker = new Thread(() -> {
            long sum = 0;
            while (running) {
                sum++;
            }
            System.out.println("退出，sum=" + sum);
        });
        worker.start();
        Thread.sleep(100);
        running = false;              // 没有 volatile 时，工作线程可能永远看不到
        worker.join();
    }
}`,
          },
          { t: 'h', text: '线程池的参数' },
          {
            t: 'table',
            head: ['参数', '含义', '选错会怎样'],
            rows: [
              ['`corePoolSize`', '常驻线程数', '太小：任务排队；太大：空闲占资源'],
              ['`maxPoolSize`', '峰值线程数', '无界：线程爆炸'],
              ['`keepAlive`', '超出核心的线程空闲存活时间', '太长：资源不释放'],
              ['`queue`', '等待队列', '无界队列会让 `maxPoolSize` 失效'],
              ['`handler`', '拒绝策略', '默认抛异常，可能悄悄丢任务'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 19-6 自定义线程池',
            code: `import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

public class Pools {
    public static void main(String[] args) {
        ThreadPoolExecutor pool = new ThreadPoolExecutor(
            4, 8, 60, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(100),                 // 有界队列
            new ThreadPoolExecutor.CallerRunsPolicy()      // 满了让调用方自己跑
        );

        pool.execute(() -> System.out.println("任务"));
        pool.shutdown();
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '`Executors` 的快捷方法有坑',
            text: '`newFixedThreadPool` 用无界队列，`newCachedThreadPool` 的线程数无上限。生产建议直接用 `ThreadPoolExecutor`，把队列与策略写清楚。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 19-1：复现例 19-2 的丢更新，再用 `AtomicInteger` 修好。',
              '练习 19-2：给 `Account` 加一个「转账」方法，要求两个账户的余额同时正确。',
              '练习 19-3：用 `volatile` 实现「开关」，验证没有它时会卡住。',
              '练习 19-4：解释为什么无界队列会让 `maxPoolSize` 形同虚设。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 19-4 参考',
            text: '线程池只有在队列满时才创建超出核心的线程；无界队列永远不满，于是线程数一直停在 `corePoolSize`，任务无限排队。',
          },
        ],
        takeaways: [
          '`count++` 不是原子操作，共享计数用 `AtomicInteger` 或加锁。',
          '`synchronized` 兼管互斥与可见性；`volatile` 只管可见性。',
          '线程池用有界队列 + 明确拒绝策略，别用无界队列。',
        ],
      },
      {
        id: 'jv-concurrency-2',
        title: '并发进阶：锁、原子类与并发容器',
        lead: '`synchronized` 够用，但不够灵活。需要超时、可中断、读写分离时，`java.util.concurrent` 提供了更细的工具。',
        blocks: [
          {
            t: 'p',
            text: '并发工具的选择顺序：能不用锁就不用（不可变、线程封闭、消息传递）→ 用原子类 → 用并发容器 → 最后才自己加锁。锁是最后手段，不是第一反应。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `ReentrantLock` 做带超时的加锁；',
              '用 `ConcurrentHashMap` 替代「自己加锁的 HashMap」；',
              '知道 `CountDownLatch`、`CompletableFuture` 各自解决什么。',
            ],
          },
          { t: 'h', text: 'ReentrantLock' },
          {
            t: 'code',
            lang: 'text',
            title: '例 20-1 可超时的锁',
            code: `import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

public class TryLock {
    private final ReentrantLock lock = new ReentrantLock();

    public boolean work() throws InterruptedException {
        if (!lock.tryLock(200, TimeUnit.MILLISECONDS)) {
            return false;                    // 拿不到就放弃，避免无限等待
        }
        try {
            Thread.sleep(50);
            return true;
        } finally {
            lock.unlock();                   // 必须放在 finally
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '`unlock()` 写在 `finally` 里',
            text: '中间抛异常而没解锁，锁就永远不释放，后续线程全部卡死。这是 `ReentrantLock` 最常见的事故。',
          },
          { t: 'h', text: '读写锁' },
          {
            t: 'code',
            lang: 'text',
            title: '例 20-2 读多写少',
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
            text: '读锁之间不互斥，写锁独占。适合「读远多于写」的场景。写多时它会比 `synchronized` 更慢，因为维护两把锁本身有开销。',
          },
          { t: 'h', text: '并发容器' },
          {
            t: 'table',
            head: ['场景', '容器', '说明'],
            rows: [
              ['高并发键值', '`ConcurrentHashMap`', '分段/CAS，读不加锁'],
              ['写少读多的列表', '`CopyOnWriteArrayList`', '写时复制，遍历安全'],
              ['生产者消费者', '`BlockingQueue`', '`put`/`take` 自动阻塞'],
              ['计数', '`LongAdder`', '比 `AtomicLong` 更适合高并发累加'],
              ['一次性汇总', '`CountDownLatch`', '等 N 个任务完成'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 20-3 用阻塞队列做生产消费',
            code: `import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;

public class Pipeline {
    public static void main(String[] args) throws InterruptedException {
        BlockingQueue<Integer> queue = new ArrayBlockingQueue<>(4);

        Thread producer = new Thread(() -> {
            try {
                for (int i = 0; i < 10; i++) queue.put(i);   // 满了就等
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });

        Thread consumer = new Thread(() -> {
            try {
                for (int i = 0; i < 10; i++) {
                    Integer value = queue.take();            // 空了就等
                    System.out.println("消费 " + value);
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
            title: '别自己用 `wait/notify` 写队列',
            text: '`wait/notify` 容易漏信号、误唤醒、忘记在循环里检查条件。`BlockingQueue` 已经把边界情况处理完了。',
          },
          { t: 'h', text: 'CompletableFuture 做组合' },
          {
            t: 'code',
            lang: 'text',
            title: '例 20-4 并行取两个结果再合并',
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
            text: '`thenCombine` 等两个都完成再合并；`thenApply` 是同步转换；`exceptionally` / `handle` 处理异常。默认用公共 ForkJoinPool，IO 密集任务要传自己的线程池。',
          },
          { t: 'h', text: '并发问题的排查顺序' },
          {
            t: 'list',
            ordered: true,
            items: [
              '先确认是否真的共享了可变状态（多数「并发 bug」其实是逻辑 bug）；',
              '`jstack` 看线程栈：全部停在 `park`/`wait` 多为死锁或等待；',
              '缩小临界区，再看问题是否消失；',
              '最后才考虑换更复杂的数据结构。',
            ],
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 20-1：用 `ReentrantLock` 重写例 19-4 的 `Account`，并加 `tryLock` 超时。',
              '练习 20-2：用 `BlockingQueue` 实现「两个生产者、一个消费者」。',
              '练习 20-3：用 `CompletableFuture` 并行调用两个模拟接口并合并结果。',
              '练习 20-4：解释为什么 `ConcurrentHashMap` 不允许 `null` 键值。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 20-4 参考',
            text: '并发场景下 `null` 有歧义：`get` 返回 `null` 可能是「没有这个键」也可能是「值就是 null」，无法区分，所以直接禁止。',
          },
        ],
        takeaways: [
          '优先避免共享可变状态，其次原子类与并发容器，最后才是锁。',
          '`ReentrantLock` 的 `unlock` 必须在 `finally`；读写锁适合读多写少。',
          '生产消费用 `BlockingQueue`，组合异步用 `CompletableFuture`。',
        ],
      },
      {
        id: 'jv-jvm',
        title: 'JVM 内存与垃圾回收',
        lead: '不理解内存分区，就解释不了 OutOfMemoryError 的五种类型，也调不好一次 GC。',
        blocks: [
          {
            t: 'p',
            text: 'JVM 把内存分成几块：堆（对象）、虚拟机栈（栈帧与局部变量）、方法区/元空间（类元数据）、程序计数器、本地方法栈。绝大多数问题发生在堆与元空间。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '分清堆、栈、元空间各存什么；',
              '认得五种 `OutOfMemoryError` 的成因；',
              '知道 G1 与 ZGC 的取舍，会用基础参数。',
            ],
          },
          { t: 'h', text: '运行时数据区' },
          {
            t: 'table',
            head: ['区域', '存什么', '线程共享', '溢出表现'],
            rows: [
              ['堆 Heap', '对象、数组', '共享', '`Java heap space`'],
              ['虚拟机栈', '栈帧：局部变量、操作数栈', '每线程私有', '`StackOverflowError`'],
              ['元空间 MetaSpace', '类结构、方法字节码', '共享', '`Metaspace`'],
              ['程序计数器', '当前字节码位置', '私有', '不会溢出'],
              ['直接内存', '`ByteBuffer.allocateDirect`', '共享', '`Direct buffer memory`'],
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '「栈溢出」和「堆溢出」不是一回事',
            text: '递归太深是 `StackOverflowError`（栈帧压满）；对象太多且无法回收是 `OutOfMemoryError: Java heap space`。处理方式完全不同：前者改递归，后者查泄漏或加堆。',
          },
          { t: 'h', text: '对象的一生' },
          {
            t: 'code',
            lang: 'text',
            title: '例 21-1 一段代码里的分配与失效',
            code: `import java.util.ArrayList;
import java.util.List;

public class Lifecycle {
    public static void main(String[] args) {
        List<byte[]> keep = new ArrayList<>();

        for (int i = 0; i < 3; i++) {
            byte[] temp = new byte[10 * 1024 * 1024];   // 10 MB，只在循环内可见
            if (i == 0) keep.add(temp);                 // 只有第一块被长期引用
        }

        System.gc();                                    // 只是建议，不保证立即执行
        System.out.println("存活块数: " + keep.size());
    }
}`,
          },
          {
            t: 'p',
            text: '垃圾回收的判断依据是「可达性」：从 GC Roots（栈上的引用、静态字段、JNI 引用）出发，能到达的对象才算存活。循环引用在 Java 里不会造成泄漏——这与引用计数不同。',
          },
          { t: 'h', text: '五种 OOM' },
          {
            t: 'table',
            head: ['错误信息', '常见原因', '怎么查'],
            rows: [
              ['`Java heap space`', '对象太多或泄漏', '`-XX:+HeapDumpOnOutOfMemoryError` 看堆转储'],
              ['`GC overhead limit exceeded`', 'GC 花了 98% 时间只回收 2%', '同样是堆太小或泄漏'],
              ['`Metaspace`', '动态生成类太多（代理、脚本引擎）', '查反射/字节码生成'],
              ['`unable to create native thread`', '线程数超限', '查线程池是否无界'],
              ['`Direct buffer memory`', '直接内存未释放', '查 NIO 缓冲的释放'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 21-2 复现堆溢出（务必限制堆）',
            code: `import java.util.ArrayList;
import java.util.List;

public class HeapOom {
    public static void main(String[] args) {
        List<long[]> sink = new ArrayList<>();
        while (true) {
            sink.add(new long[1024 * 1024]);   // 每块 8 MB
        }
    }
}

// 运行：java -Xmx64m HeapOom
// Exception in thread "main" java.lang.OutOfMemoryError: Java heap space`,
          },
          { t: 'h', text: 'GC 家族' },
          {
            t: 'table',
            head: ['收集器', '特点', '适用'],
            rows: [
              ['Serial', '单线程，停顿明显', '小堆、客户端'],
              ['Parallel', '多线程吞吐优先，JDK 8 默认', '批处理、离线任务'],
              ['G1', '分区域、可预测停顿，JDK 9+ 默认', '通用服务端'],
              ['ZGC', '超低停顿（<1ms），JDK 21 可用', '大堆、低延迟服务'],
              ['Shenandoah', '低停顿，非 Oracle JDK 常见', '同类场景'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 21-3 常用启动参数',
            code: `java -Xms512m -Xmx512m \\                 # 初始=最大，避免反复扩容
     -XX:+UseG1GC \\
     -XX:MaxGCPauseMillis=200 \\
     -XX:+HeapDumpOnOutOfMemoryError \\
     -XX:HeapDumpPath=/var/log/app \\
     -Xlog:gc*:file=gc.log:time,uptime:filecount=5,filesize=10M \\
     -jar app.jar

# 查看默认收集器与堆配置
java -XX:+PrintFlagsFinal -version | grep -E "UseG1GC|MaxHeapSize"`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '先把 Xms 与 Xmx 设成一样',
            text: '堆反复扩容会带来额外停顿与内存碎片。容器里更要显式设置，否则 JVM 可能按宿主机内存算，被 OOMKilled。',
          },
          { t: 'h', text: 'G1 是怎么工作的' },
          {
            t: 'p',
            text: 'G1 把堆切成大小相等的 Region（默认约 2048 块），不再要求连续的新生代/老年代。它先回收「垃圾最多」的 Region（Garbage First 得名于此），并按 `MaxGCPauseMillis` 估算这一次能回收几块，从而把停顿控制在目标附近。',
          },
          {
            t: 'table',
            head: ['阶段', '做什么', '是否停顿'],
            rows: [
              ['Young GC', '回收 Eden 与 Survivor，存活对象晋升', '是，通常几十毫秒'],
              ['并发标记', '与应用线程并行找出存活对象', '基本不停顿'],
              ['混合回收', '同时回收新生代与部分老年代 Region', '是，可预测'],
              ['Full GC', '退化到整堆回收', '是，通常很长，应尽量避免'],
            ],
          },
          {
            t: 'p',
            text: '触发 Full GC 的常见原因：晋升过快导致老年代塞满、Humongous 对象（超过 Region 一半的大数组）过多、元空间不足。看到 GC 日志里出现 `Pause Full (G1 Compaction Pause)`，就要按这三条去查，而不是直接把堆调大。',
          },
          {
            t: 'note',
            tone: 'key',
            title: '停顿目标不是越小越好',
            text: '`MaxGCPauseMillis` 设得过小，G1 每次只回收很少的 Region，回收速度赶不上分配速度，反而更频繁地触发 GC。先设 200ms，用压测结果再调。',
          },
          { t: 'h', text: '类加载与元空间' },
          {
            t: 'p',
            text: '类加载分三步：加载（读字节码）、链接（验证/准备/解析）、初始化（执行静态块）。双亲委派保证核心类不会被同名类替换；自定义类加载器常用于热部署与插件隔离。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 21-4 看一眼类的来源',
            code: `public class Where {
    public static void main(String[] args) {
        Class<?> type = String.class;
        System.out.println(type.getClassLoader());          // null：引导类加载器
        System.out.println(java.util.List.class.getModule()); // java.base
    }
}`,
          },
          { t: 'h', text: '排查内存问题的顺序' },
          {
            t: 'list',
            ordered: true,
            items: [
              '先看错误类型：heap / metaspace / direct / thread；',
              '拿堆转储（`jmap -dump` 或 OOM 自动导出），用 MAT 或 VisualVM 看「谁占了最多」；',
              '对比两次快照，找出只增不减的集合；',
              '确认是泄漏（引用没释放）还是容量不足（确实需要更多内存）。',
            ],
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 21-1：用 `-Xmx64m` 跑例 21-2，记录错误信息与堆转储路径。',
              '练习 21-2：写一段无限递归，观察 `StackOverflowError` 与堆溢出的区别。',
              '练习 21-3：用 `jcmd <pid> VM.flags` 查看一个运行中进程的堆参数。',
              '练习 21-4：解释为什么「循环里不断往静态 List 里加对象」是最常见的泄漏。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 21-4 参考',
            text: '静态字段是 GC Root，只要类不卸载，集合里的对象永远可达，回收器无法释放，最终耗尽堆。',
          },
        ],
        takeaways: [
          '堆存对象、栈存栈帧、元空间存类元数据；溢出表现各不相同。',
          'G1 是默认选择，ZGC 适合大堆低延迟；`Xms` 与 `Xmx` 设为相同。',
          '内存问题先分类，再看堆转储，最后判断是泄漏还是不够用。',
        ],
      },
      {
        id: 'jv-build',
        title: '构建与依赖管理',
        lead: '手写 `javac` 只能应付一个文件。真实项目需要依赖下载、编译、测试、打包一条龙，这就是构建工具。',
        blocks: [
          {
            t: 'p',
            text: 'Maven 用约定优于配置（标准目录结构 + 生命周期），Gradle 用脚本 + 增量构建。两者都能管依赖、跑测试、打 jar。选一个团队统一的即可。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '看懂 `pom.xml` 的坐标与依赖范围；',
              '知道 Maven 生命周期各阶段做什么；',
              '能排查依赖冲突（同一个库出现两个版本）。',
            ],
          },
          { t: 'h', text: '标准目录结构' },
          {
            t: 'code',
            lang: 'text',
            title: '例 22-1 Maven 的约定',
            code: `wordbook/
├── pom.xml
├── src/main/java/com/example/App.java
├── src/main/resources/application.properties
├── src/test/java/com/example/AppTest.java
└── target/                     # 构建产物，不进版本库`,
          },
          { t: 'h', text: '一份可用的 pom.xml' },
          {
            t: 'code',
            lang: 'text',
            title: '例 22-2 坐标、属性、依赖',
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
            title: '`scope` 决定「什么时候可见」',
            text: '`compile`（默认）参与编译与运行；`test` 只在测试期可见；`provided` 由运行环境提供（如 Servlet API）；`runtime` 编译不需要、运行需要（如 JDBC 驱动）。',
          },
          { t: 'h', text: '生命周期' },
          {
            t: 'table',
            head: ['阶段', '做什么', '常用命令'],
            rows: [
              ['`validate`', '校验项目信息', ''],
              ['`compile`', '编译主代码', '`mvn compile`'],
              ['`test`', '跑单元测试', '`mvn test`'],
              ['`package`', '打成 jar/war', '`mvn package`'],
              ['`verify`', '跑集成测试与检查', '`mvn verify`'],
              ['`install`', '装进本地仓库', '`mvn install`'],
              ['`deploy`', '发布到远程仓库', '`mvn deploy`'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 22-3 常用命令',
            code: `mvn -q clean package                 # 清理后打包，-q 少打印
mvn test -Dtest=AppTest              # 只跑一个测试类
mvn dependency:tree                  # 看依赖树
mvn dependency:tree -Dincludes=com.fasterxml.jackson.core
mvn -o package                        # 离线构建（依赖已在本地）`,
          },
          { t: 'h', text: '依赖冲突怎么查' },
          {
            t: 'p',
            text: '两个库分别依赖同一个库的不同版本时，Maven 采用「最短路径优先，同深度先声明者优先」。结果可能是运行期 `NoSuchMethodError`——编译通过，运行才炸。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 22-4 排除与统一版本',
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

<!-- 或者用 dependencyManagement 统一版本 -->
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
            title: '`NoSuchMethodError` 先看依赖树',
            text: '它几乎总是「编译时是一个版本，运行时是另一个版本」。`mvn dependency:tree` 找同一 artifact 的多条记录，用 `dependencyManagement` 或 exclusion 收敛。',
          },
          { t: 'h', text: 'Gradle 对照' },
          {
            t: 'code',
            lang: 'text',
            title: '例 22-5 同样的事，Gradle 写法',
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
            text: '`implementation` 不会把依赖暴露给使用方，`api` 会（用于库项目）。Gradle 的增量构建与守护进程让重复构建更快，但脚本是代码，写复杂了同样难维护。',
          },
          { t: 'h', text: '多模块项目' },
          {
            t: 'p',
            text: '项目变大后，把「模型、存储、业务、接口」拆成 Maven 子模块：父 `pom` 只声明依赖版本与插件，子模块各自构建。好处是编译可以增量、依赖边界清晰、单个模块能独立发布。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 22-7 父子结构',
            code: `<modules>
  <module>model</module>
  <module>repo</module>
  <module>service</module>
  <module>cli</module>
</modules>

<!-- 子模块的 pom 里声明父级 -->
<parent>
  <groupId>com.example</groupId>
  <artifactId>wordbook</artifactId>
  <version>0.1.0</version>
</parent>

<!-- 模块之间靠坐标依赖，而不是相对路径 -->
<dependency>
  <groupId>com.example</groupId>
  <artifactId>model</artifactId>
  <version>\${project.version}</version>
</dependency>`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '依赖方向一旦乱了，拆模块就没意义',
            text: '`model` 不依赖任何模块，`repo` 依赖 `model`，`service` 依赖 `repo` 与 `model`，`cli` 依赖 `service`。出现反向依赖时 `mvn` 会直接报循环，这反而是好事。',
          },
          { t: 'h', text: '可执行 jar' },
          {
            t: 'code',
            lang: 'text',
            title: '例 22-6 打一个能 java -jar 的包',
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
            text: '构建产物要能对上源码：每次发布把 `artifactId-version.jar` 与 Git 提交号一起归档，线上出问题时才能确认「跑的是哪一版」。版本号用 `0.1.0-SNAPSHOT` 表示开发中，发布时去掉 SNAPSHOT 并打 tag，这是最低限度的发布纪律。',
          },
          {
            t: 'p',
            text: '另外，构建要能在一台空机器上从零跑通。依赖私有仓库、需要本地配置文件、依赖某个已经装好的插件——这些都会让「换个人就构建不出来」，而这类问题通常在你最需要发版的那天才暴露。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 22-1：用 Maven 建一个项目，加 Jackson，写一个把对象转 JSON 的 `main`。',
              '练习 22-2：用 `mvn dependency:tree` 找出一个间接依赖，并把它排除。',
              '练习 22-3：解释 `test` 与 `provided` 两种 scope 的区别。',
              '练习 22-4：把例 22-2 改成 Gradle 版本，比较两份配置的行数。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 22-3 参考',
            text: '`test` 只在测试编译/运行可见，不会进入产物；`provided` 参与编译但不打包，假定运行环境（如 Tomcat）已提供。',
          },
        ],
        takeaways: [
          'Maven 靠约定：`src/main/java` + `pom.xml`，坐标是 groupId/artifactId/version。',
          '依赖冲突看 `dependency:tree`，用 exclusion 或 `dependencyManagement` 收敛。',
          '`NoSuchMethodError` 先怀疑版本，不是代码。',
        ],
      },
      {
        id: 'jv-testing',
        title: '测试：JUnit 5',
        lead: '测试不是证明你对，而是让你敢改。JUnit 5 的断言、参数化与生命周期，够撑起一个项目的单元测试。',
        blocks: [
          {
            t: 'p',
            text: '一个测试 = 准备（arrange）+ 执行（act）+ 断言（assert）。好的测试只验证一个行为，失败时能立刻看出哪里错了。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '写 `@Test`、`@BeforeEach`、`@ParameterizedTest`；',
              '用 `assertThrows` 验证异常；',
              '知道什么该用测试替身，什么该真的跑。',
            ],
          },
          { t: 'h', text: '第一个测试' },
          {
            t: 'code',
            lang: 'text',
            title: '例 23-1 被测类与测试类',
            code: `// src/main/java/com/example/Calc.java
public class Calc {
    public static int split(int total, int parts) {
        if (parts <= 0) throw new IllegalArgumentException("parts 必须为正");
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
          { t: 'h', text: '生命周期与命名' },
          {
            t: 'code',
            lang: 'text',
            title: '例 23-2 每个测试独立的夹具',
            code: `import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

class StackTest {
    private List<String> stack;

    @BeforeEach
    void setUp() {
        stack = new ArrayList<>();          // 每个测试都是新实例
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
            title: '测试之间不能有顺序依赖',
            text: 'JUnit 默认每个测试方法都新建测试类实例，`@BeforeEach` 都会再跑一次。依赖上一个测试留下的状态，是「单独跑过、一起跑挂」的根源。',
          },
          { t: 'h', text: '参数化测试' },
          {
            t: 'code',
            lang: 'text',
            title: '例 23-3 一张表覆盖多组输入',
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
          { t: 'h', text: '断言与失败信息' },
          {
            t: 'table',
            head: ['断言', '用途'],
            rows: [
              ['`assertEquals(expected, actual)`', '值相等（注意参数顺序）'],
              ['`assertTrue/assertFalse`', '布尔条件'],
              ['`assertNull/assertNotNull`', '空值检查'],
              ['`assertThrows(Type.class, () -> ...)`', '异常类型'],
              ['`assertAll(...)`', '一次报告所有失败'],
              ['`assertTimeout(Duration, ...)`', '执行时间上限'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 23-4 assertAll：一次看清所有问题',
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
            title: '断言顺序：期望在前，实际在后',
            text: '`assertEquals(expected, actual)` 失败信息才可读。写反了会得到「期望 5 但实际 10」的镜像描述，排查时容易看错。',
          },
          { t: 'h', text: '测试替身' },
          {
            t: 'p',
            text: '依赖数据库、网络、时间时，用替身隔离：假对象（fake）实现同一接口但用内存；桩（stub）返回固定值；mock 断言「是否被调用」。优先用手写的假实现，可读性比框架更好。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 23-5 手写假实现',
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
          { t: 'h', text: '该测什么' },
          {
            t: 'list',
            items: [
              '正常路径：输入合法、结果正确；',
              '边界：0、1、最大值、空集合；',
              '异常路径：非法输入、依赖失败；',
              '回归：曾经出过 bug 的那条输入（最有价值）。',
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: '不要为了覆盖率写空测试',
            text: '`assertNotNull(service)` 这种测试只增加数字，不增加信心。覆盖率是「漏了哪里」的提示，不是目标。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 23-1：给第 8 章的 `Account` 写四个测试（正常存取、余额不足、金额为负、初始余额为负）。',
              '练习 23-2：用 `@ParameterizedTest` 覆盖 `split` 的四组边界。',
              '练习 23-3：写一个 `FixedClock`，测试「过期判断」在时间推进前后的结果。',
              '练习 23-4：解释为什么测试里不应该依赖真实时间和随机数。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 23-4 参考',
            text: '真实时间与随机数让结果不可重复：同一个断言今天过、明天挂。把时间/随机源作为构造参数注入，测试里给固定值。',
          },
        ],
        takeaways: [
          '每个测试独立，`@BeforeEach` 重建夹具，不依赖执行顺序。',
          '参数化测试用一张表覆盖边界；`assertAll` 一次报出全部失败。',
          '依赖外部时用手写假实现，别让测试连数据库。',
        ],
      },
      {
        id: 'jv-jdbc',
        title: 'JDBC 与数据库访问',
        lead: 'JDBC 是 Java 访问数据库的标准接口。理解它的连接、语句、结果集与事务，用不用 ORM 都不会慌。',
        blocks: [
          {
            t: 'p',
            text: 'JDBC 的流程固定：加载驱动（现代驱动自动注册）→ 获取连接 → 创建 `PreparedStatement` → 执行 → 处理 `ResultSet` → 关闭。顺序错了或漏关闭，迟早出事。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `PreparedStatement` 杜绝 SQL 注入；',
              '正确管理事务与连接关闭；',
              '知道连接池为什么必需。',
            ],
          },
          { t: 'h', text: '查询与更新' },
          {
            t: 'code',
            lang: 'text',
            title: '例 24-1 一次完整查询',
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
            title: '连接、语句、结果集都要关',
            text: '三者都实现 `AutoCloseable`，用 try-with-resources 嵌套。漏关连接最致命：连接池很快被占满，整个服务挂起。',
          },
          { t: 'h', text: '为什么必须用 PreparedStatement' },
          {
            t: 'code',
            lang: 'text',
            title: '例 24-2 拼接 SQL 的灾难',
            code: `// 危险：字符串拼接
String unsafe = "SELECT * FROM users WHERE name = '" + name + "'";
// name 传入  ' OR '1'='1  就变成：
// SELECT * FROM users WHERE name = '' OR '1'='1'

// 正确：参数占位
PreparedStatement ps = conn.prepareStatement("SELECT * FROM users WHERE name = ?");
ps.setString(1, name);`,
          },
          {
            t: 'p',
            text: '`PreparedStatement` 由驱动负责转义与类型处理，还能复用执行计划。除了动态表名/列名（不能参数化，必须白名单校验），其余一律用占位符。',
          },
          { t: 'h', text: '事务' },
          {
            t: 'code',
            lang: 'text',
            title: '例 24-3 转账：要么全成，要么全不成',
            code: `static void transfer(Connection conn, long from, long to, long cents) throws SQLException {
    boolean oldAutoCommit = conn.getAutoCommit();
    conn.setAutoCommit(false);                 // 开启事务
    try {
        try (PreparedStatement take = conn.prepareStatement(
                "UPDATE accounts SET balance = balance - ? WHERE id = ? AND balance >= ?")) {
            take.setLong(1, cents);
            take.setLong(2, from);
            take.setLong(3, cents);
            if (take.executeUpdate() != 1) throw new SQLException("余额不足");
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
            title: '`finally` 里别忘了还原 autoCommit',
            text: '连接会回池复用，留着 `autoCommit=false` 会让下一个使用者莫名其妙地「写了不生效」。',
          },
          { t: 'h', text: '连接池' },
          {
            t: 'p',
            text: '每次 `DriverManager.getConnection` 都要建 TCP、握手、认证，开销远大于查询本身。连接池（HikariCP 等）预先建好一批连接，用完归还，是生产环境的必需品。',
          },
          {
            t: 'table',
            head: ['参数', '含义', '经验值'],
            rows: [
              ['`maximumPoolSize`', '最大连接数', '通常 10–20，按数据库上限反推'],
              ['`connectionTimeout`', '拿不到连接等多久', '1–3 秒，宁可快速失败'],
              ['`idleTimeout`', '空闲多久回收', '10 分钟'],
              ['`maxLifetime`', '连接最长寿命', '小于数据库的 wait_timeout'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 24-4 HikariCP 的最小配置',
            code: `HikariConfig config = new HikariConfig();
config.setJdbcUrl("jdbc:mysql://127.0.0.1:3306/app");
config.setUsername("app");
config.setPassword(System.getenv("APP_DB_PASSWORD"));
config.setMaximumPoolSize(12);
config.setConnectionTimeout(2000);

try (HikariDataSource ds = new HikariDataSource(config);
     Connection conn = ds.getConnection()) {
    // 用完自动归还
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '连接池不是越大越好',
            text: '数据库的连接是有限资源，连接过多会让它上下文切换变慢。按「CPU 核数 × 2 + 磁盘数」估算，再用压测验证。',
          },
          { t: 'h', text: '批量操作' },
          {
            t: 'code',
            lang: 'text',
            title: '例 24-5 addBatch 一次提交',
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
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 24-1：用 JDBC 建表、插入三条、查询并按某列排序。',
              '练习 24-2：写一个 `transfer` 事务，故意让第二步失败，验证余额回滚。',
              '练习 24-3：把拼接 SQL 的代码改成 `PreparedStatement`，并解释为什么表名不能参数化。',
              '练习 24-4：用 `addBatch` 插入 1000 行，比较单条插入的耗时。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 24-3 参考',
            text: '占位符只能替换「值」，不能替换标识符（表名/列名），因为预编译阶段就要确定 SQL 结构。动态标识符必须用白名单校验。',
          },
        ],
        takeaways: [
          'JDBC 三件套都要 try-with-resources 关闭。',
          'SQL 一律参数化；事务里记得还原 autoCommit。',
          '生产必须用连接池，并给获取连接设超时。',
        ],
      },
      {
        id: 'jv-network',
        title: '网络编程与 HTTP 客户端',
        lead: '调接口是日常：超时、重试、编码、状态码。JDK 自带 `HttpClient`，不用第三方库也能写稳。',
        blocks: [
          {
            t: 'p',
            text: 'Java 11 起标准库有 `java.net.http.HttpClient`，支持 HTTP/2、异步、连接池。它比 `HttpURLConnection` 好用，又不像第三方库那样增加依赖。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 `HttpClient` 发同步与异步请求；',
              '设置超时并正确判断状态码；',
              '知道什么时候该重试、什么时候不该。',
            ],
          },
          { t: 'h', text: '同步请求' },
          {
            t: 'code',
            lang: 'text',
            title: '例 25-1 带超时的 GET',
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
            title: '两种超时都要设',
            text: '`connectTimeout` 管建连，`request.timeout` 管整个请求。只设一个，另一种情况仍会无限等下去。',
          },
          { t: 'h', text: 'POST JSON' },
          {
            t: 'code',
            lang: 'text',
            title: '例 25-2 提交 JSON 体',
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
          { t: 'h', text: '异步与并发' },
          {
            t: 'code',
            lang: 'text',
            title: '例 25-3 sendAsync 组合多个请求',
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
            title: '`join` 会包装异常',
            text: '它抛 `CompletionException`，真正的错误在 `getCause()` 里。要原始异常用 `get()`（抛 `ExecutionException`）并解包。',
          },
          { t: 'h', text: '重试的边界' },
          {
            t: 'table',
            head: ['情况', '是否重试', '说明'],
            rows: [
              ['连接超时 / 读超时', '是', '网络抖动，退避后重试'],
              ['5xx', '是', '服务端临时故障'],
              ['429', '是，按 Retry-After', '限流，别硬冲'],
              ['4xx（除 429）', '否', '参数或权限问题，重试无用'],
              ['非幂等 POST', '谨慎', '可能重复下单，需要幂等键'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 25-4 指数退避',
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
          { t: 'h', text: '编码与解压' },
          {
            t: 'p',
            text: '`BodyHandlers.ofString()` 默认按响应头里的 charset 解码，没有则用 UTF-8。返回 JSON 时更稳的做法是取字节再用 Jackson 解析——避免自己判断编码。',
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 25-5 直接吃字节',
            code: `HttpResponse<byte[]> raw = client.send(request, HttpResponse.BodyHandlers.ofByteArray());
String json = new String(raw.body(), java.nio.charset.StandardCharsets.UTF_8);`,
          },
          { t: 'h', text: '服务端：一次 Socket 对话' },
          {
            t: 'code',
            lang: 'text',
            title: '例 25-6 最小服务端（仅用于理解）',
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
            title: '理解协议就够了，别自己写服务器',
            text: '真实服务用 Netty / Tomcat / Spring Boot。手写 Socket 只用于理解「请求是一段文本、响应也是一段文本」。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 25-1：用 `HttpClient` 请求一个返回 JSON 的地址，打印状态码与某个字段。',
              '练习 25-2：给请求加 3 秒超时，并处理 `HttpTimeoutException`。',
              '练习 25-3：用 `sendAsync` 并发请求三个地址，收集状态码。',
              '练习 25-4：解释为什么 404 不该重试，而 503 该。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 25-4 参考',
            text: '404 表示资源不存在，重试不会改变结果；503 表示服务暂时不可用，稍后大概率恢复。重试要按语义分类，不是按状态码区间。',
          },
        ],
        takeaways: [
          '`HttpClient` 要同时设连接超时与请求超时。',
          '5xx 与超时退避重试，4xx 不重试；非幂等请求要幂等键。',
          '状态码 >= 400 时显式抛错，别把错误页当正常响应解析。',
        ],
      },
      {
        id: 'jv-performance',
        title: '性能与基准测试',
        lead: '「我觉得这里慢」不是结论。JMH 之前，先学会用最朴素的方式定位：计时、采样、找热点。',
        blocks: [
          {
            t: 'p',
            text: 'JVM 有 JIT 与分层编译：同一段代码跑得越久越快。这意味着「跑一次计时」几乎必然得出错误结论——前几轮是解释执行，后面才是编译后的结果。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用预热 + 多次取样做一次靠谱的微基准；',
              '用 `jcmd`/`jstack` 找热点与阻塞；',
              '知道什么时候不该优化。',
            ],
          },
          { t: 'h', text: '朴素基准的写法' },
          {
            t: 'code',
            lang: 'text',
            title: '例 26-1 预热与中位数',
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
        return samples[rounds / 2];              // 中位数，抗抖动
    }

    public static void main(String[] args) {
        long join = timeOf(() -> {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 10_000; i++) sb.append(i);
            sb.toString();
        }, 200, 20);

        System.out.println("中位耗时: " + join / 1000 + " µs");
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '为什么要中位数',
            text: '平均值会被偶发的 GC 停顿拉高。中位数反映「典型情况」，配合最大值看长尾，才不会被单次抖动带偏。',
          },
          { t: 'h', text: 'JMH：认真测就用它' },
          {
            t: 'code',
            lang: 'text',
            title: '例 26-2 一个 JMH 基准',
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
            text: 'JMH 处理了预热、死代码消除、常量折叠这些坑。结论通常很直白：循环里 `+=` 比 `StringBuilder` 慢几十倍，数据越大差距越大。',
          },
          { t: 'h', text: '线上：看线程与采样' },
          {
            t: 'code',
            lang: 'text',
            title: '例 26-3 三条常用命令',
            code: `jcmd <pid> Thread.print            # 线程栈：找阻塞与死锁
jcmd <pid> GC.heap_info            # 堆使用情况
jcmd <pid> JFR.start duration=60s filename=rec.jfr   # 飞行记录
jfr print --events jdk.ExecutionSample rec.jfr        # 热点方法

# 或者用 async-profiler 生成火焰图
# ./profiler.sh -d 30 -f flame.html <pid>`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '先看是 CPU 还是等待',
            text: 'CPU 100% → 找热点方法；CPU 不高但吞吐低 → 多半在等 IO 或锁。这两条判断能省掉一半的排查时间。',
          },
          { t: 'h', text: '常见的「假优化」' },
          {
            t: 'list',
            items: [
              '把 `for` 改成 `stream` 就以为更快——多数情况更慢；',
              '盲目加缓存，结果缓存键设计错误，命中率极低；',
              '把连接池从 10 调到 200，数据库反而更慢；',
              '用 `String.format` 拼日志，在热路径上开销明显。',
            ],
          },
          {
            t: 'note',
            tone: 'warn',
            title: '别在不懂的地方优化',
            text: '优化前先回答三个问题：这里占了多少时间、改动会影响什么、怎么验证变快了。答不上来就先别改。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 26-1：用例 26-1 的框架比较 `String +=` 与 `StringBuilder`（1000 次拼接）。',
              '练习 26-2：给一段代码加预热，比较「第一次」与「第 100 次」的耗时差。',
              '练习 26-3：用 `jcmd Thread.print` 看一个死锁程序，找出互相等待的两个线程。',
              '练习 26-4：说明为什么「跑一次 `System.nanoTime()`」不能作为性能结论。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 26-4 参考',
            text: '首次执行包含类加载、解释执行、JIT 编译；还有 GC、CPU 调频、缓存冷启动等干扰。单次测量噪声远大于信号。',
          },
        ],
        takeaways: [
          'JVM 需要预热；微基准至少要做多轮取样并看中位数。',
          '认真测用 JMH；线上用 JFR / async-profiler 找热点。',
          'CPU 高找方法，CPU 低吞吐差找等待。',
        ],
      },
      {
        id: 'jv-quality',
        title: '代码质量与重构',
        lead: 'Java 项目最容易烂在「什么都往一个类里塞」。分层、命名、静态检查，三件事决定了半年后还能不能改。',
        blocks: [
          {
            t: 'p',
            text: '质量不是「写得漂亮」，而是「改动成本低」。可读性、可测试性、边界清晰，三者互相支撑。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 Checkstyle/SpotBugs/ErrorProne 把风格与常见 bug 自动化；',
              '认出「上帝类」「长参数表」等坏味道；',
              '用组合与小类替代巨型类。',
            ],
          },
          { t: 'h', text: '静态检查三件套' },
          {
            t: 'code',
            lang: 'text',
            title: '例 27-1 Maven 里接入检查',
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
            text: 'Checkstyle 管格式与命名，SpotBugs 管潜在 bug（空指针、资源未关、错误的 equals），ErrorProne 在编译期就能拦住一批典型错误。三者互补，不必一次全上，先选一个能落地的。',
          },
          { t: 'h', text: '坏味道与改法' },
          {
            t: 'table',
            head: ['坏味道', '症状', '手法'],
            rows: [
              ['上帝类', '一个类 1000 行、20 个方法', '按职责拆成服务/仓储/校验'],
              ['长参数表', '方法 6 个以上参数', '引入参数对象（record）'],
              ['重复代码', '同样的校验出现四次', '提取方法或工具类'],
              ['可变全局状态', '`public static` 集合被到处改', '收敛到一个类，提供方法'],
              ['异常吞掉', '`catch (Exception e) {}`', '至少记录并保留 cause'],
              ['布尔参数', '`render(true, false, true)`', '改枚举或拆方法'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 27-2 布尔参数改成枚举',
            code: `// 调用方完全看不懂这三个 true/false
// export(rows, true, false, true);

enum Format { CSV, JSON }
enum Scope { ALL, VISIBLE }

record ExportOptions(Format format, Scope scope, boolean includeHeader) { }

void export(List<String[]> rows, ExportOptions options) {
    // 调用方写：new ExportOptions(Format.CSV, Scope.VISIBLE, true)
}`,
          },
          { t: 'h', text: '分层与依赖方向' },
          {
            t: 'code',
            lang: 'text',
            title: '例 27-3 依赖只能朝一个方向',
            code: `cli        →  service        →  repo         →  db
（解析参数）   （业务规则）      （SQL）        （驱动）

禁止反向：repo 不能 import service，
service 不能 import cli。
好处：换 UI 不动业务，换数据库不动业务。`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '单测能覆盖的层，才是好分层',
            text: 'service 依赖 repo 的接口而不是实现，测试里换成内存实现。如果业务代码直接 `new JdbcRepo()`，这层就没法单测。',
          },
          { t: 'h', text: '命名' },
          {
            t: 'list',
            items: [
              '类名是名词（`CardRepo`、`ExportService`），方法名是动词（`save`、`findDue`）；',
              '布尔方法用 `is`/`has`/`can` 开头；',
              '不要用 `data`、`info`、`manager` 这种什么都装得下的词；',
              '缩写只在团队通用时使用（`url` 可以，`cstmr` 不行）。',
            ],
          },
          { t: 'h', text: '重构的节奏' },
          {
            t: 'p',
            text: '先补测试（覆盖当前行为），再小步改结构，每步跑测试。一次提交只做一件事：改结构就不改需求，改需求就不顺手重构。',
          },
          {
            t: 'note',
            tone: 'warn',
            title: '没有测试的大重构等于赌博',
            text: '行为基线缺失时，你无法判断「改完还是原来的逻辑吗」。先把关键路径的测试补齐，再动手。',
          },
          {
            t: 'p',
            text: '代码评审也一样：评审该看「这段逻辑是否成立、边界是否覆盖、命名是否说清意图」，而不是「这里少个空格」。风格交给工具之后，人才有精力看真正会出事的地方。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 27-1：给项目接入 Checkstyle，修掉所有命名与格式问题。',
              '练习 27-2：把一个 6 个参数的方法改成参数对象。',
              '练习 27-3：把一段 `catch (Exception e) {}` 改成「记录 + 保留 cause + 重新抛」。',
              '练习 27-4：为项目画一张分层依赖图，检查有没有反向依赖。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 27-3 参考',
            text: '`catch (Exception e) { log.error("保存失败 id={}", id, e); throw new StorageException("保存失败", e); }`，日志要带上下文，异常要带 cause。',
          },
        ],
        takeaways: [
          '格式交给 Checkstyle，潜在 bug 交给 SpotBugs/ErrorProne。',
          '坏味道集中在「大类、长参数、重复、全局状态、吞异常」。',
          '依赖单向：cli → service → repo；测试依赖接口。',
        ],
      },
      {
        id: 'jv-patterns',
        title: '三种常用设计模式',
        lead: '设计模式是「这类问题别人怎么解」的词汇表。Java 里最实用的三个：策略、工厂、观察者。',
        blocks: [
          {
            t: 'p',
            text: '模式不是目标，是手段。判断标准只有一条：加一个新需求时，要改几处代码。改一处说明结构对了，改五处说明还欠一层抽象。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用策略消灭长 `if/else`；',
              '用工厂把「选实现」集中到一处；',
              '用观察者解耦「发生了什么」与「谁关心」。',
            ],
          },
          { t: 'h', text: '策略' },
          {
            t: 'code',
            lang: 'text',
            title: '例 28-1 计分规则可替换',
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
            title: 'Java 17+ 可以更简洁',
            text: '策略只有一个方法时，接口就是函数式接口：`Scorer s = (c, w) -> c * 10 - w * 2;`。不必为每个规则建一个类。',
          },
          { t: 'h', text: '工厂' },
          {
            t: 'code',
            lang: 'text',
            title: '例 28-2 注册表 + 工厂',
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
        if (supplier == null) throw new IllegalArgumentException("未知存储: " + kind);
        return supplier.get();
    }
}`,
          },
          { t: 'h', text: '观察者' },
          {
            t: 'code',
            lang: 'text',
            title: '例 28-3 事件总线',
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
        bus.on("session:done", p -> System.out.println("记录 " + p));
        bus.on("session:done", p -> System.out.println("更新统计 " + p));
        bus.emit("session:done", 92);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: '观察者容易变成隐式全局状态',
            text: '订阅散落各处、事件名拼错、执行顺序不确定，都会让排查变难。控制订阅数量，事件名用常量，测试里显式构造总线。',
          },
          { t: 'h', text: '什么时候不用模式' },
          {
            t: 'list',
            items: [
              '只有一种实现、也不预期增加：直接写类，别为「将来可能」加接口；',
              '逻辑只有三行：提取反而增加跳转；',
              '团队不熟：模式名不能代替清晰的命名。',
            ],
          },
          {
            t: 'p',
            text: '判断一个模式该不该用，还有一个朴素的标准：把它删掉，代码会不会变难读。删掉之后更清楚，说明它本来就不需要。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 28-1：把第 5 章的计算器 `switch` 改成策略 + 注册表。',
              '练习 28-2：给事件总线加 `off` 方法，并写测试验证取消订阅。',
              '练习 28-3：用工厂实现 `makeExporter("csv"|"json")`。',
              '练习 28-4：说明为什么「为每个可能的变化都先加接口」会让代码变差。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 28-4 参考',
            text: '抽象有成本：多一层跳转、多一个文件、调试多一步。没有第二个实现时，接口只是猜测，猜错了还要维护两套。',
          },
        ],
        takeaways: [
          '策略消除长分支；函数式接口能让它只有一行。',
          '工厂把「选实现」集中，注册表比长 `if` 好扩展。',
          '模式是手段：加一个需求改一处，才算结构对。',
        ],
      },
      {
        id: 'jv-project',
        title: '综合项目：命令行任务清单',
        lead: '把前面所有零件装成一台机器：record 建模、集合索引、JSON 持久化、命令行解析、JUnit 测试。',
        blocks: [
          {
            t: 'p',
            text: '这个项目只有一个文件存储、四五个命令，但每一层都能单独测：`model` 是纯数据，`repo` 管读写，`service` 管规则，`cli` 只解析参数。',
          },
          { t: 'h', text: '需求' },
          {
            t: 'list',
            ordered: true,
            items: [
              '`add <标题>` 新增任务，自动分配 id；',
              '`list [--done]` 列出全部或未完成；',
              '`done <id>` 标记完成，重复标记不报错；',
              '`remove <id>` 删除；',
              '数据存 `tasks.json`，写入要原子。',
            ],
          },
          { t: 'h', text: '模型' },
          {
            t: 'code',
            lang: 'text',
            title: '例 29-1 用 record 表达任务',
            code: `import java.time.Instant;

public record Task(long id, String title, boolean done, Instant createdAt) {
    public Task {
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("title 不能为空");
        }
    }

    public Task markDone() {
        return new Task(id, title, true, createdAt);   // 返回新对象，不改原值
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '不可变对象让规则变简单',
            text: '`markDone()` 返回新对象，调用方不会「不小心改了别处引用的同一个任务」。这在并发与缓存场景里尤其省心。',
          },
          { t: 'h', text: '存储层' },
          {
            t: 'code',
            lang: 'text',
            title: '例 29-2 JSON 读写 + 原子替换',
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
          { t: 'h', text: '业务层' },
          {
            t: 'code',
            lang: 'text',
            title: '例 29-3 规则集中在这里',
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
                if (tasks.get(i).done()) return true;      // 幂等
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
            text: '`done` 是幂等的：重复调用不会报错、不会重复写盘。这类「重复执行也安全」的设计，让脚本和重试都变得简单。',
          },
          { t: 'h', text: '命令行' },
          {
            t: 'code',
            lang: 'text',
            title: '例 29-4 解析与分发',
            code: `import java.nio.file.Path;
import java.util.List;

public class Cli {
    public static void main(String[] args) throws Exception {
        if (args.length == 0) {
            System.out.println("用法: tasks add <标题> | list [--done] | done <id> | remove <id>");
            System.exit(2);
        }

        TaskService service = new TaskService(new TaskRepo(Path.of("tasks.json")));

        switch (args[0]) {
            case "add" -> System.out.println("已添加: " + service.add(String.join(" ", java.util.Arrays.copyOfRange(args, 1, args.length))).id());
            case "list" -> {
                boolean onlyOpen = args.length > 1 && "--done".equals(args[1]);
                for (Task task : service.list(onlyOpen)) {
                    System.out.printf("%d [%s] %s%n", task.id(), task.done() ? "x" : " ", task.title());
                }
            }
            case "done" -> System.out.println(service.done(Long.parseLong(args[1])) ? "已完成" : "没有这个 id");
            default -> {
                System.out.println("未知命令: " + args[0]);
                System.exit(2);
            }
        }
    }
}`,
          },
          { t: 'h', text: '测试' },
          {
            t: 'code',
            lang: 'text',
            title: '例 29-5 存储用临时目录，业务用内存实现',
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
        assertEquals(1, service.add("写文档").id());
        assertEquals(2, service.add("跑测试").id());
    }

    @Test
    void doneIsIdempotent() throws Exception {
        TaskService service = new TaskService(new TaskRepo(dir.resolve("tasks.json")));
        long id = service.add("复习").id();
        assertTrue(service.done(id));
        assertTrue(service.done(id));
        assertEquals(List.of(), service.list(true));
    }
}`,
          },
          {
            t: 'note',
            tone: 'tip',
            title: '`@TempDir` 让文件测试互不干扰',
            text: 'JUnit 为每个测试创建独立临时目录，跑完自动删除。不要用固定的 `tasks.json`，否则并行跑测试会互相覆盖。',
          },
          { t: 'h', text: '复盘' },
          {
            t: 'p',
            text: '不到 200 行，覆盖了 record、集合、Stream、异常、NIO、原子写、Maven 目录、JUnit。真实项目就是这些零件按层拼装，复杂度来自边界情况，不来自语法。',
          },
          {
            t: 'p',
            text: '如果继续做下去，下一步是把 `tasks.json` 换成真正的数据库（第 24 章的 JDBC），再加一个 `--due` 参数按截止时间筛选。你会发现：换了存储，业务层一行都不用改——这正是分层的回报。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 29-1：加 `remove <id>`，删除不存在的 id 返回非零退出码。',
              '练习 29-2：加 `--json` 参数，把列表以 JSON 输出。',
              '练习 29-3：给 `add` 加去重：标题相同且未完成时不重复添加。',
              '练习 29-4：把 `TaskService` 的存储换成接口，测试时用内存实现。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 29-4 参考',
            text: '定义 `TaskStore { List<Task> load(); void save(List<Task>); }`，`TaskRepo` 与 `InMemoryStore` 各实现一份；`TaskService` 只依赖接口。',
          },
        ],
        takeaways: [
          'record 表达不可变数据，修改返回新对象。',
          '存储层管读写与原子替换，业务层管规则。',
          '幂等让重试安全；测试用临时目录隔离。',
        ],
      },
      {
        id: 'jv-virtual',
        title: '虚拟线程与结构化并发',
        lead: 'Java 21 把「一个请求一个线程」重新变成可行方案：虚拟线程由 JVM 调度，阻塞时自动让出载体线程，成本只有几百字节。',
        blocks: [
          {
            t: 'p',
            text: '平台线程（platform thread）一一对应操作系统线程，创建成本高、数量有限（几千个就到顶）。虚拟线程（virtual thread）是 JVM 管理的轻量线程，可以创建几十万个；遇到阻塞 IO 时自动卸载，不占用载体线程。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用虚拟线程替代「线程池 + 回调」处理大量 IO；',
              '知道虚拟线程的适用边界（不能加速 CPU 计算）；',
              '用 `StructuredTaskScope` 表达「一起成功或一起失败」。',
            ],
          },
          { t: 'h', text: '创建与对比' },
          {
            t: 'code',
            lang: 'text',
            title: '例 34-1 十万个任务',
            code: `import java.time.Duration;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;

public class VirtualDemo {
    public static void main(String[] args) throws Exception {
        long start = System.nanoTime();

        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            IntStream.range(0, 100_000).forEach(i ->
                executor.submit(() -> {
                    Thread.sleep(Duration.ofMillis(10));   // 模拟 IO
                    return i;
                })
            );
        }                                      // 关闭时等待全部完成

        System.out.println("耗时: " + (System.nanoTime() - start) / 1_000_000 + "ms");
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '阻塞不再是问题',
            text: '`Thread.sleep` 与阻塞 IO 会让虚拟线程「卸载」，载体线程去跑别的任务。所以「一个请求一个线程 + 同步写法」又能撑住高并发了。',
          },
          { t: 'h', text: '什么时候不该用' },
          {
            t: 'table',
            head: ['场景', '虚拟线程', '原因'],
            rows: [
              ['HTTP / 数据库等 IO 等待', '合适', '阻塞时让出载体线程'],
              ['CPU 密集计算', '无收益', '不会比平台线程快'],
              ['`synchronized` 里长时间阻塞', '谨慎', '会钉住载体线程（pin）'],
              ['需要线程本地缓存', '谨慎', '数量太多，缓存会爆'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 34-2 被 pin 住的写法',
            code: `public class Pinning {
    private static final Object LOCK = new Object();

    static void bad() throws Exception {
        synchronized (LOCK) {
            Thread.sleep(1000);        // 虚拟线程被钉在载体线程上
        }
    }

    // 改成 ReentrantLock，阻塞时能正常卸载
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
            title: '别把虚拟线程池化',
            text: '虚拟线程很便宜，用完就丢。`newVirtualThreadPerTaskExecutor()` 每次任务一个新线程是正确用法；再套一层固定大小池等于把它们变回平台线程。',
          },
          { t: 'h', text: '结构化并发' },
          {
            t: 'code',
            lang: 'text',
            title: '例 34-3 两个请求一起发，任一失败全失败',
            code: `import java.util.concurrent.StructuredTaskScope;

public class Scope {
    static String fetch(String name) throws InterruptedException {
        Thread.sleep(100);
        if (name.equals("bad")) throw new IllegalStateException("失败");
        return name + "!";
    }

    public static void main(String[] args) throws Exception {
        try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
            var a = scope.fork(() -> fetch("a"));
            var b = scope.fork(() -> fetch("b"));

            scope.join();                 // 等两个都结束（或任一失败）
            scope.throwIfFailed();        // 有失败就抛

            System.out.println(a.get() + " " + b.get());
        }
    }
}`,
          },
          {
            t: 'p',
            text: '`ShutdownOnFailure` 的语义是「任一子任务失败就取消其它」；还有 `ShutdownOnSuccess`（任一成功就取消其余）。相比手工 `CompletableFuture`，它的生命周期与错误传播更清楚。',
          },
          { t: 'h', text: '迁移建议' },
          {
            t: 'list',
            ordered: true,
            items: [
              '先把「每请求一线程」的同步代码跑在虚拟线程执行器上，通常不用改业务逻辑；',
              '把长临界区的 `synchronized` 换成 `ReentrantLock`；',
              '去掉 `ThreadLocal` 缓存大对象，改用显式传参；',
              '压测确认吞吐与延迟，别只看「线程数变多了」。',
            ],
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 34-1：用虚拟线程执行器跑 10 万个 10ms 的模拟 IO，记录总耗时。',
              '练习 34-2：把同样的任务换成 `newFixedThreadPool(200)`，比较耗时与内存。',
              '练习 34-3：构造一个 `synchronized` 里的阻塞，观察吞吐下降，再换 `ReentrantLock`。',
              '练习 34-4：用 `ShutdownOnFailure` 实现「两个接口都成功才返回」。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 34-2 参考',
            text: '200 个平台线程跑 10 万个 10ms 任务，至少需要 10 万/200×10ms = 5 秒；虚拟线程因为有几十万并发，理论上 10ms 级完成，差距是数量级的。',
          },
        ],
        takeaways: [
          '虚拟线程让「同步写法 + 高并发」重新可行，成本约几百字节。',
          'CPU 密集无收益；`synchronized` 里长阻塞会 pin 住载体线程。',
          '结构化并发用作用域表达「一起成功或一起失败」。',
        ],
      },
      {
        id: 'jv-observability',
        title: '日志、指标与线上排查',
        lead: '线上出问题时，能救你的不是代码，是日志与指标。这一章讲怎么让系统「自己说出发生了什么」。',
        blocks: [
          {
            t: 'p',
            text: '可观测性三件套：日志（离散事件）、指标（聚合数值）、追踪（一次请求的完整链路）。单机应用至少要把前两个做好。',
          },
          { t: 'h', text: '目标' },
          {
            t: 'list',
            items: [
              '用 SLF4J + Logback 写出带上下文的日志；',
              '区分日志级别，避免「全是 INFO 等于没有日志」；',
              '用 MDC 把请求 id 串起来。',
            ],
          },
          { t: 'h', text: '门面与实现' },
          {
            t: 'code',
            lang: 'text',
            title: '例 35-1 用 SLF4J，不直接依赖实现',
            code: `import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class OrderService {
    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    public void submit(long orderId, int items) {
        log.info("提交订单 id={} items={}", orderId, items);
        try {
            // 业务
        } catch (RuntimeException e) {
            log.error("提交失败 id={}", orderId, e);   // 最后一个参数是异常
            throw e;
        }
    }
}`,
          },
          {
            t: 'note',
            tone: 'key',
            title: '占位符不要用字符串拼接',
            text: '`log.debug("x=" + x)` 在 INFO 级别也会先拼字符串；`log.debug("x={}", x)` 只有真的要输出时才格式化。',
          },
          { t: 'h', text: '级别怎么用' },
          {
            t: 'table',
            head: ['级别', '什么时候用', '线上是否输出'],
            rows: [
              ['`ERROR`', '需要人介入的故障', '是'],
              ['`WARN`', '可自愈但值得关注（重试成功、降级）', '是'],
              ['`INFO`', '关键业务节点（启动、任务完成）', '是'],
              ['`DEBUG`', '排查用的细节（入参、分支）', '平时关'],
              ['`TRACE`', '极细粒度', '几乎不用'],
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '例 35-2 一次任务的三条日志',
            code: `log.info("开始同步 source={} since={}", source, since);
// ... 处理
log.info("同步完成 source={} rows={} skipped={} costMs={}",
    source, rows, skipped, cost);
// 失败时
log.error("同步失败 source={} 已处理={}", source, done, e);`,
          },
          { t: 'h', text: 'MDC：给日志加请求 id' },
          {
            t: 'code',
            lang: 'text',
            title: '例 35-3 一次请求内所有日志都带 traceId',
            code: `import org.slf4j.MDC;

public class TraceFilter {
    static void handle(String path) {
        String traceId = java.util.UUID.randomUUID().toString().substring(0, 8);
        MDC.put("traceId", traceId);
        try {
            handleInner(path);
        } finally {
            MDC.clear();                  // 线程复用，必须清理
        }
    }

    static void handleInner(String path) {
        org.slf4j.LoggerFactory.getLogger(TraceFilter.class).info("处理 {}", path);
    }
}`,
          },
          {
            t: 'note',
            tone: 'warn',
            title: 'MDC 必须 clear',
            text: '线程池会复用线程，不清理会让下一个请求带着上一个的 traceId，日志彻底对不上。',
          },
          { t: 'h', text: '指标' },
          {
            t: 'code',
            lang: 'text',
            title: '例 35-4 三行埋点',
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
            text: '生产环境用 Micrometer 把指标导出到 Prometheus。自己实现时只需记三类：请求数、失败数、耗时分布（p50/p95/p99 比平均值有用）。',
          },
          { t: 'h', text: '排查顺序' },
          {
            t: 'list',
            ordered: true,
            items: [
              '看错误率与延迟：是整体故障还是个别接口；',
              '按 traceId 找一次失败请求的完整日志；',
              '看线程栈与 GC 日志：是否卡死或频繁 Full GC；',
              '最后才怀疑代码逻辑，先排除资源与依赖。',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '日志要能回答「哪个对象」',
            text: '`保存失败` 没有信息量；`保存失败 cardId=42 userId=7 retry=2` 才能直接定位。写日志时假设读它的人不知道上下文。',
          },
          {
            t: 'p',
            text: '还有一个便宜但有效的习惯：给每个外部依赖都加一条「耗时」指标。数据库慢、下游接口慢、缓存命中率低，这三类问题占了线上性能问题的大半；有了耗时曲线，定位从「猜」变成「看」。',
          },
          {
            t: 'p',
            text: '最后一点：日志与指标的价值在「被真正看过」。如果从不打开看板，再多埋点也只是磁盘占用。把「每周扫一遍错误率与慢请求」写进值班流程，比堆工具更有用。',
          },
          { t: 'h', text: '章末练习' },
          {
            t: 'list',
            ordered: true,
            items: [
              '练习 35-1：把项目里的 `System.out.println` 全部换成 SLF4J，并区分级别。',
              '练习 35-2：用 MDC 给一次请求的所有日志加 traceId，验证清理后不串号。',
              '练习 35-3：给一个接口加「请求数 / 失败数 / 平均耗时」三个指标。',
              '练习 35-4：说明为什么「日志打印完整请求体」在多数业务里是风险。',
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '练习 35-4 参考',
            text: '请求体常含密码、token、身份证号；日志会被复制、导出、长期保存，泄漏面远大于数据库。默认只记字段名与长度，必要时脱敏。',
          },
        ],
        takeaways: [
          '日志走 SLF4J 门面，用占位符而不是拼接。',
          '级别要有区分，`INFO` 只记关键节点；MDC 用完必须 `clear`。',
          '指标记请求数、失败数、耗时分布，比平均值有信息量。',
        ],
      },
      // __CHAPTERS__
      {
        id: 'jv-reference',
        title: '附录 A：术语与错误速查',
        lead: '按症状查。看到熟悉的报错，直接跳到对应条目，不用从头读。',
        blocks: [
          { t: 'h', text: '编译错误' },
          {
            t: 'table',
            head: ['报错', '原因', '改法'],
            rows: [
              [
                '`cannot find symbol`',
                '名字拼错、少 import、超出作用域',
                '看 `^` 指的位置，检查 import',
              ],
              ['`incompatible types`', '类型不匹配', '显式转换或改签名'],
              ['`missing return statement`', '有分支没返回值', '补 return 或抛异常'],
              [
                '`non-static variable ... cannot be referenced`',
                '在静态方法里用了实例成员',
                '改静态，或先创建实例',
              ],
              [
                '`unreported exception ... must be caught or declared`',
                '受检异常没处理',
                'try-catch 或 `throws`',
              ],
              [
                '`class file has wrong version`',
                'JDK 版本不一致',
                '统一 `maven.compiler.release` 与运行 JDK',
              ],
              ['`duplicate class`', '同名类在多个源集/依赖里', '查依赖树，排除重复'],
            ],
          },
          { t: 'h', text: '运行期异常' },
          {
            t: 'table',
            head: ['异常', '典型原因', '第一反应'],
            rows: [
              [
                '`NullPointerException`',
                '在 null 上调用方法/拆箱',
                '看堆栈里 `because ... is null` 那句',
              ],
              ['`ClassCastException`', '强转错类型', '打印 `getClass()`'],
              ['`ArrayIndexOutOfBoundsException`', '下标越界', '检查长度与循环边界'],
              ['`ConcurrentModificationException`', '遍历时修改集合', '`removeIf` 或迭代器'],
              ['`UnsupportedOperationException`', '改了不可变集合', '`List.of` 返回的不能改'],
              ['`NumberFormatException`', '字符串不是数字', '先校验再解析'],
              ['`StackOverflowError`', '递归太深', '加基准或改迭代'],
              ['`OutOfMemoryError`', '堆/元空间不足', '看具体类型与堆转储'],
            ],
          },
          { t: 'h', text: '行为速查' },
          {
            t: 'table',
            head: ['写法', '结果', '提醒'],
            rows: [
              ['`7 / 2`', '`3`', '整数除法丢小数'],
              ['`0.1 + 0.2 == 0.3`', '`false`', '用 `BigDecimal`'],
              ['`"a" == "a"`', '`true`（常量池）', '字符串比较用 `equals`'],
              ['`Integer(127) == Integer(127)`', '`true`', '缓存范围，超出为 false'],
              ['`list.sort()` 后接变量', '`void`', '`List.sort` 无返回值'],
              ['`Map.of(...).put(...)`', '抛异常', '不可变集合'],
              ['`switch` 少 `break`', '穿透', '用箭头形式'],
              ['`try` 里 `return`，`finally` 也 `return`', '后者覆盖', 'finally 别 return'],
            ],
          },
          { t: 'h', text: '术语表' },
          {
            t: 'table',
            head: ['术语', '解释', '章'],
            rows: [
              ['字节码', 'javac 生成、JVM 执行的中间指令', '2'],
              ['装箱/拆箱', '基本类型与包装类的自动转换', '3'],
              ['类型擦除', '泛型在编译后被替换为上界', '14'],
              ['受检异常', '编译器强制处理的异常', '12'],
              ['不可变对象', '状态构造后不再改变', '11'],
              ['fail-fast', '迭代时检测到并发修改立即抛错', '13'],
              ['PECS', 'Producer extends, Consumer super', '14'],
              ['JIT', '运行时把热点字节码编译为本机代码', '21'],
              ['GC Root', '可达性分析的起点', '21'],
              ['幂等', '重复执行结果一致', '29'],
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '看堆栈的顺序',
            text: '从上往下找「第一个属于自己代码的帧」，那里才是问题起点；下面的帧是框架调用，通常不用看。',
          },
        ],
        takeaways: [
          '编译错误先看 `^` 指的位置与 import；运行期先看 null 提示。',
          '字符串比较、整数除法、包装类缓存是最常见的三个「看起来对」的坑。',
          '堆栈从自己代码的第一帧开始读。',
        ],
      },
      {
        id: 'jv-stdlib',
        title: '附录 B：标准库速查',
        lead: '写代码时按需查表，不必背。列的都是日常八成场景会用到的类。',
        blocks: [
          { t: 'h', text: '核心包' },
          {
            t: 'table',
            head: ['包 / 类', '用途', '注意'],
            rows: [
              ['`java.lang`', 'String、Math、System、包装类', '自动导入'],
              ['`java.util`', '集合、日期、随机、Optional', '最常用'],
              ['`java.util.concurrent`', '线程池、并发容器、原子类', '别自己造轮子'],
              ['`java.util.stream`', 'Stream API', '惰性，注意终止操作'],
              ['`java.io`', '传统流', '优先用 NIO'],
              ['`java.nio.file`', 'Files、Path', '显式编码'],
              ['`java.time`', 'LocalDate、Duration、Instant', '不可变，线程安全'],
              ['`java.math`', 'BigDecimal、BigInteger', '金额必用'],
              ['`java.net.http`', 'HttpClient', '11+'],
              ['`java.sql`', 'JDBC', '配合连接池'],
            ],
          },
          { t: 'h', text: '集合常用操作' },
          {
            t: 'table',
            head: ['需求', '写法'],
            rows: [
              ['不可变列表', '`List.of(a, b)`'],
              ['可变列表', '`new ArrayList<>(List.of(a))`'],
              ['不可变映射', '`Map.of(k1, v1, k2, v2)`'],
              ['分组计数', '`collect(groupingBy(f, counting()))`'],
              ['转 Map', '`collect(toMap(k, v))`'],
              ['取前 N', '`stream.limit(n).toList()`'],
              ['去重保序', '`distinct()`（依赖 equals）'],
              ['拼接', '`collect(joining(", "))`'],
              ['安全删除', '`removeIf(predicate)`'],
              ['最大/最小', '`max(Comparator.naturalOrder())`'],
            ],
          },
          { t: 'h', text: '字符串与数字' },
          {
            t: 'table',
            head: ['需求', '写法'],
            rows: [
              ['格式化', '`String.format("%05d", 42)`'],
              ['判空', '`s == null || s.isBlank()`'],
              ['拆分', '`s.split("\\\\s+")`'],
              ['转数字', '`Integer.parseInt(s)`'],
              ['数字转串', '`Integer.toString(n)` / `String.valueOf(n)`'],
              ['保留两位', '`bd.setScale(2, RoundingMode.HALF_UP)`'],
              ['比较大小', '`bd.compareTo(other)`'],
            ],
          },
          { t: 'h', text: '日期时间' },
          {
            t: 'table',
            head: ['需求', '写法'],
            rows: [
              ['当前时刻', '`Instant.now()`'],
              ['当前日期', '`LocalDate.now()`'],
              ['解析', '`LocalDate.parse("2026-11-19")`'],
              ['格式化', '`DateTimeFormatter.ofPattern("yyyy-MM-dd")`'],
              ['加七天', '`date.plusDays(7)`'],
              ['时间差', '`Duration.between(a, b).toMinutes()`'],
              ['带时区', '`ZonedDateTime.now(ZoneId.of("Asia/Shanghai"))`'],
            ],
          },
          { t: 'h', text: '文件与进程' },
          {
            t: 'table',
            head: ['需求', '写法'],
            rows: [
              ['读全部', '`Files.readString(path, UTF_8)`'],
              ['逐行读', '`Files.lines(path, UTF_8)`（记得关）'],
              ['写文件', '`Files.writeString(path, text, UTF_8)`'],
              ['原子移动', '`Files.move(tmp, dst, ATOMIC_MOVE)`'],
              ['建目录', '`Files.createDirectories(path)`'],
              ['临时目录', '`Files.createTempDirectory("x")`'],
              ['执行命令', '`new ProcessBuilder("ls").start()`'],
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '优先用 `java.time`',
            text: '`Date` 与 `Calendar` 是可变的、线程不安全的、API 别扭。新代码一律用 `java.time` 里的不可变类型。',
          },
          { t: 'h', text: 'JVM 常用参数' },
          {
            t: 'table',
            head: ['参数', '作用'],
            rows: [
              ['`-Xms512m -Xmx512m`', '堆初始=最大，避免扩容'],
              ['`-XX:+UseG1GC`', '使用 G1（默认）'],
              ['`-XX:MaxGCPauseMillis=200`', '目标停顿时间'],
              ['`-XX:+HeapDumpOnOutOfMemoryError`', 'OOM 时导出堆'],
              ['`-Xlog:gc*:file=gc.log`', 'GC 日志'],
              ['`-Dfile.encoding=UTF-8`', '默认字符集（18 之前有用）'],
            ],
          },
          { t: 'h', text: '学习路径' },
          {
            t: 'list',
            ordered: true,
            items: [
              '**第 1–2 周**：语法、集合、异常，写 20 个小程序；',
              '**第 3–4 周**：Stream、Optional、泛型，把循环改写成流；',
              '**第 5–6 周**：JUnit、Maven、JDBC，做一个能跑的小工具；',
              '**第 7–8 周**：并发与 JVM 基础，读一份真实项目的源码；',
              '**长期**：每个功能配一个测试；每次故障补一条回归用例。',
            ],
          },
          {
            t: 'note',
            tone: 'tip',
            title: '别先学框架',
            text: 'Spring 的报错最终都要回到 Java 的对象、代理、泛型、异常。语言与标准库扎实了，框架只是配置。',
          },
        ],
        takeaways: [
          '集合、Stream、`java.time`、`Files` 覆盖日常八成需求。',
          '金额用 `BigDecimal`，时间用 `java.time`，IO 用 `Files`。',
          '先学语言与标准库，再学框架。',
        ],
      },
      {
        id: 'jv-traps',
        title: '附录 C：四十八个常见陷阱与修法',
        lead: '按「症状 → 原因 → 改法」排列。Java 的坑往往不报错，只是结果不对——这张表用来对症状。',
        blocks: [
          {
            t: 'p',
            text: '下面按主题分组：类型与运算、对象与相等、集合、字符串、流与 Lambda、异常与资源、并发、构建与运行。看到熟悉的症状，直接查对应分组。',
          },
          { t: 'h', text: '类型与运算' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              ['`7 / 2` 得 3', '整数除法截断', '乘 `1.0` 或转 `double`'],
              ['`Integer.MAX_VALUE + 1` 变负', '溢出静默回绕', '用 `long` 或 `Math.addExact`'],
              ['`0.1 + 0.2` 不等于 0.3', '二进制浮点近似', '`BigDecimal` 或整数分'],
              ['`(int) 3.99` 得 3', '强转截断', '`Math.round`'],
              ['`byte + byte` 编译不过', '运算提升为 int', '`(byte) (a + b)`'],
              ['`char + char` 得到 int', '字符当整数相加', '`"" + c1 + c2` 或 `String.valueOf`'],
              ['`-7 % 2` 得 -1', '符号跟随被除数', '需要非负用 `Math.floorMod`'],
            ],
          },
          { t: 'h', text: '对象与相等' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              ['字符串 `==` 时对时错', '比较引用，常量池恰好相同', '`equals` / `Objects.equals`'],
              ['`128 == 128` 的 Integer 为 false', '缓存只到 127', '`equals` 或先转 `int`'],
              ['重写 equals 后 HashSet 去重失败', '没重写 `hashCode`', '两个一起重写'],
              ['改了一个对象，另一个也变了', '同一引用的别名', '创建新对象（record 更安全）'],
              ['`List.of(...).add()` 抛异常', '不可变集合', '`new ArrayList<>(List.of(...))`'],
              ['`Arrays.asList(...)` 不能 add', '返回定长视图', '包一层 `new ArrayList<>`'],
              ['子类重写后调用没生效', '参数列表不同，没真正重写', '加 `@Override`'],
            ],
          },
          { t: 'h', text: '集合' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              ['遍历时删除抛异常', 'fail-fast', '`removeIf` 或迭代器'],
              ['`HashMap` 取不到刚放的对象', '键没实现 `equals/hashCode`', '用 record 或手写一对'],
              [
                '`subList` 改了影响原列表',
                '它是视图不是副本',
                '`new ArrayList<>(list.subList(...))`',
              ],
              ['`LinkedList` 随机访问很慢', '链表要遍历', '改 `ArrayList`'],
              [
                '`Map.get` 返回 null 分不清',
                '键不存在或值就是 null',
                '`containsKey` 或 `getOrDefault`',
              ],
              ['并发下 `HashMap` 死循环', '非线程安全', '`ConcurrentHashMap`'],
            ],
          },
          { t: 'h', text: '字符串' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              ['`split(".")` 返回空数组', '参数是正则，`.` 匹配任意字符', '`split("\\\\.")`'],
              ['`trim()` 去不掉全角空格', '只处理 ASCII 空白', '`strip()`'],
              ['循环 `+=` 很慢', '每次新建字符串', '`StringBuilder`'],
              ['中文乱码', '默认编码不一致', '显式 `StandardCharsets.UTF_8`'],
              ['`length()` 和字数不一致', '补充平面字符占两个 char', '`codePointCount`'],
              ['`substring` 截断字符', '按 char 切分', '`offsetByCodePoints`'],
            ],
          },
          { t: 'h', text: '流与 Lambda' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              ['`stream().map(...)` 没执行', '缺终止操作', '`collect` / `forEach` / `count`'],
              ['流里改外部集合出错', '副作用 + 并发', '`collect` 生成新集合'],
              ['`orElse` 每次都执行', '参数先求值', '`orElseGet`'],
              ['`parallelStream` 结果顺序乱', '并行不保证顺序', '`forEachOrdered` 或顺序流'],
              ['Lambda 里不能用非 final 变量', '捕获要求 effectively final', '抽成局部变量或字段'],
            ],
          },
          { t: 'h', text: '异常与资源' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              ['异常堆栈只有最外层', '没传 cause', '`super(msg, cause)`'],
              ['文件句柄泄漏', '流没关', 'try-with-resources'],
              ['`finally` 里的 return 吞了异常', 'finally 覆盖返回值', '别在 finally 里 return'],
              ['`catch (Exception e) {}` 之后问题更怪', '吞掉异常', '记录 + 保留 cause + 重新抛'],
              [
                '事务没回滚',
                'autoCommit 没关或没 rollback',
                '显式 `setAutoCommit(false)` + rollback',
              ],
            ],
          },
          { t: 'h', text: '并发' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              ['计数总是少一点', '`++` 非原子', '`AtomicInteger` 或加锁'],
              ['程序退不出', '线程池没 shutdown', '`shutdown()` / daemon 线程'],
              ['线程池任务排队不动', '无界队列 + 核心数太小', '有界队列 + 调整核心数'],
              ['`volatile` 计数仍丢', '它不保证原子性', '原子类'],
              ['死锁', '两把锁顺序相反', '统一加锁顺序或`tryLock`超时'],
              [
                '`ConcurrentModificationException` 在并发集合上',
                '遍历时结构性修改',
                '用 `compute`/`merge` 原子操作',
              ],
            ],
          },
          { t: 'h', text: '构建与运行' },
          {
            t: 'table',
            head: ['症状', '原因', '改法'],
            rows: [
              ['`NoSuchMethodError`', '运行期依赖版本与编译期不同', '`dependency:tree` 收敛版本'],
              ['`NoClassDefFoundError`', '类在编译期有、运行期缺', '检查 scope 与打包'],
              ['`class file has wrong version`', 'JDK 版本不一致', '统一 release 与运行 JDK'],
              [
                '容器里被 OOMKilled',
                'JVM 按宿主机内存算堆',
                '显式 `-Xmx` 与 `-XX:MaxRAMPercentage`',
              ],
              ['本地正常、线上乱码', '默认字符集不同', '显式 UTF-8'],
              ['时间差 8 小时', '用了默认时区', '`ZoneId.of("Asia/Shanghai")` 或统一 UTC'],
            ],
          },
          {
            t: 'note',
            tone: 'key',
            title: '遇到没列出的问题',
            text: '按四步走：最小复现 → 打日志看实际值 → 二分注释代码 → 查版本与配置。四步里最容易被跳过的是「看实际值」，而它往往一眼就能看出问题：类型不对、值为 null、顺序反了，都是打印一次就能发现的东西。',
          },
        ],
        takeaways: [
          'Java 的坑多数不报错，只是结果不对——先打印实际值。',
          '相等、整数除法、可变共享、编码，是四类高频根因。',
          '把你踩过的坑补进这张表，注上出现过的版本与场景，它就变成你自己的经验库，比任何一本手册都贴合你的项目。',
        ],
      },
      {
        id: 'jv-review',
        title: '附录 D：一小时复习卡',
        lead: '面试前、接手新项目前，或者三个月没写 Java 想找回手感——按顺序过一遍。',
        blocks: [
          {
            t: 'p',
            text: '每节五分钟：先看要点，再合上屏幕默写一个最小例子，最后对照修改。只看不写，等于没复习。',
          },
          { t: 'h', text: '1. 类型与对象' },
          {
            t: 'code',
            lang: 'text',
            title: '五分钟默写',
            code: `int a = 7, b = 2;
System.out.println(a / b);          // 3
System.out.println(a / (double) b); // 3.5

Integer x = 128, y = 128;
System.out.println(x == y);         // false
System.out.println(x.equals(y));    // true`,
          },
          { t: 'h', text: '2. 集合三件套' },
          {
            t: 'table',
            head: ['结构', '什么时候用', '必记操作'],
            rows: [
              ['`ArrayList`', '默认选择，随机访问多', '`new ArrayList<>(容量)`'],
              ['`HashMap`', '按键查找、分组、计数', '`merge` / `computeIfAbsent`'],
              ['`HashSet`', '去重、存在性判断', '`add` 返回是否新增'],
            ],
          },
          { t: 'h', text: '3. 对象契约' },
          {
            t: 'code',
            lang: 'text',
            title: '值对象的标准写法',
            code: `public record Card(String front, String back) {
    public Card {
        if (front == null || front.isBlank()) throw new IllegalArgumentException("front");
    }
}`,
          },
          { t: 'h', text: '4. 异常与资源' },
          {
            t: 'code',
            lang: 'text',
            title: '骨架',
            code: `try (var reader = Files.newBufferedReader(path)) {
    return reader.readLine();
} catch (IOException e) {
    throw new StorageException("读取失败: " + path, e);
}`,
          },
          { t: 'h', text: '5. Stream 常用链' },
          {
            t: 'code',
            lang: 'text',
            title: '三条最常用',
            code: `var names = students.stream()
    .filter(s -> s.score() >= 85)
    .sorted(Comparator.comparingInt(Student::score).reversed())
    .map(Student::name)
    .toList();

var total = items.stream().mapToInt(Item::price).sum();
var byCategory = items.stream().collect(Collectors.groupingBy(Item::category, Collectors.counting()));`,
          },
          { t: 'h', text: '6. 并发' },
          {
            t: 'list',
            items: [
              '共享可变状态要加锁或用原子类；',
              '线程池用有界队列 + 明确拒绝策略；',
              '能不用共享就不用（不可变、线程封闭）。',
            ],
          },
          {
            t: 'code',
            lang: 'text',
            title: '最小线程池',
            code: `var pool = new ThreadPoolExecutor(
    4, 8, 60, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(100),
    new ThreadPoolExecutor.CallerRunsPolicy());
try { pool.submit(task); } finally { pool.shutdown(); }`,
          },
          { t: 'h', text: '7. 日期与金额' },
          {
            t: 'code',
            lang: 'text',
            title: '两条铁律',
            code: `var due = LocalDate.now().plusDays(7);                 // 日期用 java.time
var total = new BigDecimal("19.90").multiply(new BigDecimal("3"))
    .setScale(2, RoundingMode.HALF_UP);                     // 金额用 BigDecimal`,
          },
          { t: 'h', text: '8. 文件与 JSON' },
          {
            t: 'code',
            lang: 'text',
            title: '最常见的三行',
            code: `var text = Files.readString(path, StandardCharsets.UTF_8);
Files.writeString(path, text, StandardCharsets.UTF_8);
Files.move(tmp, target, StandardCopyOption.ATOMIC_MOVE);`,
          },
          { t: 'h', text: '9. 测试' },
          {
            t: 'code',
            lang: 'text',
            title: '最小测试',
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
          { t: 'h', text: '10. 交付清单' },
          {
            t: 'table',
            head: ['项目里必须有', '为什么'],
            rows: [
              ['`pom.xml` / `build.gradle`', '可复现构建'],
              ['统一 JDK 版本', '避免 `wrong version`'],
              ['单元测试 + CI', '改动有底'],
              ['`-Xmx` 与 GC 日志', '线上能定位'],
              ['配置走环境变量', '同一份包多环境'],
              ['回滚方案', '坏的时候能退'],
            ],
          },
          {
            t: 'p',
            text: '如果只有十分钟，就只过第 1、3、6 三节：类型与相等（最容易错）、对象契约（面试必问）、并发（线上最容易出事）。这三处稳了，代码的下限就不会低；剩下的细节，等项目里真的用到时再查也不迟。',
          },
          {
            t: 'p',
            text: '最后提醒一句：这套复习卡只是索引，真正的记忆来自「用它解决过一个具体问题」。面试前背十遍，不如写一个小工具把它用上三处；用过的知识才会留下来。',
          },
          {
            t: 'note',
            tone: 'key',
            title: '验收方式',
            text: '从空目录建一个 Maven 项目，写一个读文件、统计、输出 JSON 的命令行工具，配两个测试，能 `mvn package` 出可执行 jar。40 分钟内跑通，这门课就算真的会了。',
          },
        ],
        takeaways: [
          '复习要动手：合上屏幕默写，比读十遍有效；把默错的那一条写下来并注明原因，下次就不会再错第二次。',
          '类型与相等、集合、异常边界，是最常考也最常用的三点。',
          '交付清单比语法更能区分「会写」与「能上线」。',
        ],
      },
    ],
  };

  if (typeof module === 'object' && module.exports) module.exports = course;
  else (root.CourseData = root.CourseData || { courses: [] }).courses.push(course);
})(typeof window !== 'undefined' ? window : null);
