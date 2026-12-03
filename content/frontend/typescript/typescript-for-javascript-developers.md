---
path: "/frontend/typescript-best-practices"
title: "从 JavaScript 彻底掌握 TypeScript 开发"
description: "从购物车的一次价格错误出发，掌握类型推断、数据建模、缩小类型、泛型、运行时校验与严格模式。"
date: "2025-02-20"
category: "frontend"
topic: "web-basics"
tags: ["typescript", "javascript", "best-practices"]
featured: true
---

购物车里有两件商品，一件 9 元，一件 15 元。结算页却显示了 0915 元。打开控制台，发现接口把两笔金额都返回成了字符串。JavaScript 执行第一笔加法时，把数字 0 和字符串 "9" 拼成了 "09"，接着又拼上 "15"。

这篇文章从这一次错误开始。先让 TypeScript 帮你抓住写代码时就能发现的错误，再让程序在运行时拦下格式不对的数据。最后做出一个能读取接口数据、计算金额并表示加载状态的购物车模块。前提是会写 JavaScript 对象、数组、函数和 async/await。

## 先弄清 TypeScript 在什么时候起作用

```js
const total = [900, '1500'].reduce((sum, price) => sum + price, 0)
console.log(total) // "9001500"
```

把价格和数量的含义写进类型，编译器就知道这项业务期待什么。

```ts
function lineTotal(unitCents: number, quantity: number) {
  return unitCents * quantity
}

lineTotal(900, 2)    // 1800
// lineTotal('900', 2) // 取消注释，检查器报错
```

参数上的 `number` 会在编译时擦除。实际运行的仍是 JavaScript，传入字符串时 JavaScript 仍按自己的规则运行。金额以整数分表示，可以避免直接累加小数货币时常见的精度误差。若金额可能超过 JavaScript 的安全整数范围，还需要业务上限或合适的金额库。

一条数据的路径可以这样读：

```text
代码里的函数调用 ── 类型检查 ──> 生成的 JavaScript
                                      │
HTTP 返回的数据 ── 运行时校验 ──> 已验证的购物车 ──> 计算金额
```

类型检查负责左上角的代码契约，运行时校验负责外面真正送来的数据。两边都要能独立说清楚。

## 推断、注解和对象类型

```ts
const currency = 'CNY'             // 推断为字面量类型 "CNY"
let quantity = 1                   // 推断为 number
const prices = [900, 1500]         // 推断为 number[]
const item = { id: 'tea', quantity: 1 } // quantity 仍可修改
```

TypeScript 会从初始值、函数返回值和调用上下文推断类型。`prices.map(price => price / 100)` 里的 price 会被推断为 number。简单局部变量通常可以交给推断；函数参数、跨文件的数据结构和需要长期维护的公开返回值，写出契约更容易读懂。

```ts
interface CartLine {
  id: string
  unitCents: number
  quantity: number
  note?: string
}

function subtotal(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0)
}
```

`note?: string` 允许整项缺失，读取时要考虑 undefined。`readonly CartLine[]` 表示这个函数不能通过该参数 push 或替换数组元素。元素本身仍然可变，要连字段一起约束时需要额外声明。readonly 也是编译期约束。

接口检查的是**结构**。只要对象有必需字段且类型兼容，就能传给 subtotal，即使它另外带有商品标题。直接传一个对象字面量时，编译器还会检查多余属性，能抓到一些拼写错误。interface 适合描述可扩展对象，type 也能描述对象，此外还能表达联合、元组和从现有类型推导出的类型。

| 写法 | 购物车里的含义 |
| --- | --- |
| `CartLine[]` | 任意长度的购物车条目 |
| `[string, number]` | 两个位置各有固定含义，例如商品 ID 和数量 |
| `'CNY' \| 'USD'` | 允许的币种选项 |
| `number \| undefined` | 可能取不到值的金额 |
| `Record<string, CartLine>` | 按字符串键组织的条目表，读取陌生键仍要考虑缺失 |

## 用联合类型表示页面真的会发生的事

页面有加载中、成功、失败三种状态。如果用 `loading: boolean`、可选 `data` 和可选 `error` 各写一个字段，就能拼出“成功、有数据、还在加载、又有错误”这样的组合。把三种状态写成互斥形状：

```ts
type CartState =
  | { status: 'loading' }
  | { status: 'ready'; lines: CartLine[] }
  | { status: 'failed'; message: string }

function unreachable(value: never): never {
  throw new Error('Unhandled cart state: ' + JSON.stringify(value))
}

function label(state: CartState): string {
  switch (state.status) {
    case 'loading': return '正在读取购物车'
    case 'ready': return '共 ' + state.lines.length + ' 种商品'
    case 'failed': return state.message
    default: return unreachable(state)
  }
}
```

在 ready 分支里，编译器知道 lines 存在。这叫**类型缩小**，status 是区分各分支的字段。加一个 cancelled 状态后，default 里的 state 就无法再赋给 never，编译器会提醒你补上显示逻辑。类似的缩小还可以来自 typeof、属性存在性检查和普通判断。处理数量时用 `quantity != null` 判断是否缺值，可以保留合法的 0。[TypeScript 类型缩小](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)

## 泛型解决的是类型之间的关系

想从商品数组或优惠券数组里按 ID 查找。输入商品数组，要得到商品；输入优惠券数组，要得到优惠券。函数共用一份查找逻辑，返回类型应跟随输入。

```ts
function findById<T extends { id: string }>(
  items: readonly T[],
  id: string,
): T | undefined {
  return items.find(item => item.id === id)
}

const found = findById([{ id: 'coupon', discountCents: 300 }], 'coupon')
const discount = found?.discountCents ?? 0
```

T 保留了输入项的具体结构，extends 则告诉编译器每项至少有 id。undefined 来自找不到条目的情况。泛型适合表达这种输入与输出的关系；一个函数只接收两个数字并计算总价，普通 number 参数就够了。

再看一个按字段读取的函数：

```ts
function readField<T extends object, K extends keyof T>(
  object: T,
  key: K,
): T[K] {
  return object[key]
}

const product = { id: 'tea', unitCents: 900 }
const price = readField(product, 'unitCents') // number
// readField(product, 'unitPrice')             // 字段名不合法
```

`keyof T` 取出对象的键，`T[K]` 取出这个键对应的值类型。日常工具类型也沿用这个思路：

- `Pick<CartLine, 'id' | 'quantity'>` 适合给修改数量的请求复用必要字段。
- `Partial<Pick<CartLine, 'quantity' | 'note'>>` 适合表达只改部分字段的补丁。接口仍要决定空补丁是否合法。
- `Omit<CartLine, 'note'>` 得到一个类型视图。原对象要真的去掉字段，需要运行时重新组装。
- `typeof` 可以从已有值取得类型，`as const` 能保留字面量并把字面量里的字段标记为只读。它不会冻结运行时对象。

例如下面的配置会同时检查键是否写全，并保留具体值的推断：

```ts
type Currency = 'CNY' | 'USD'
const currencyLabels = {
  CNY: '人民币',
  USD: '美元',
} as const satisfies Record<Currency, string>
```

`satisfies` 用来检查已有表达式满足约束。`as CartLine` 则是向编译器断言你已经知道它的形状，二者都不会检查接口返回的数据。

## 让陌生的数据先经过校验

接口可能返回旧版本字段，表单输入通常是字符串，JSON 文件也可能手工改坏。边界上先把值视为 unknown。any 会让后续操作跳过检查，unknown 会要求你先判断，再读取字段。类型守卫要验证它承诺的每项条件。

```ts
function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== 'object' || value === null) return false
  if (!('id' in value) || typeof value.id !== 'string' || !value.id.trim()) return false

  if (!('unitCents' in value) || typeof value.unitCents !== 'number'
    || !Number.isSafeInteger(value.unitCents) || value.unitCents < 0) return false

  if (!('quantity' in value) || typeof value.quantity !== 'number'
    || !Number.isSafeInteger(value.quantity) || value.quantity < 1) return false

  return !('note' in value) || typeof value.note === 'string'
}

function parseCart(raw: unknown): CartLine[] {
  if (!Array.isArray(raw) || !raw.every(isCartLine)) {
    throw new Error('购物车接口返回了无法识别的数据')
  }
  return raw
}
```

对接口调用，可以先检查 HTTP 状态，再把 JSON 送进解析函数：

```ts
async function loadCart(url: string): Promise<CartState> {
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error('请求失败：HTTP ' + response.status)
    const raw: unknown = await response.json()
    return { status: 'ready', lines: parseCart(raw) }
  } catch (error) {
    return {
      status: 'failed',
      message: error instanceof Error ? error.message : '读取购物车失败',
    }
  }
}
```

页面发请求前使用 loading，完成后用返回值整体替换状态。成功但 lines 是空数组时显示「购物车为空」。失败时显示错误和重试入口。多个请求可能并发时，还要用请求标识或 AbortController 避免旧结果覆盖新结果。

项目的接口越来越多时，可以用 schema 校验工具同时维护运行时规则和推断类型。无论用库还是手写，检查都应放在第一次接触外部数据的边界。若接口约定价格是字符串，可以在这里做明确转换和验证，内部继续只处理整数分。

## 把这些约束放进项目

新建一个练习目录，初始化 package.json 后安装 TypeScript：

```sh
pnpm init
pnpm add -D typescript
pnpm exec tsc --noEmit
```

最后一条要在创建下面的 tsconfig.json 和 cart.ts 以后执行。把文中的 CartLine、CartState、subtotal、isCartLine、parseCart、loadCart 按顺序放进 cart.ts。配置如下：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noEmit": true
  },
  "include": ["cart.ts"]
}
```

这里的 DOM 提供 fetch 等浏览器全局类型。strict 是一组严格检查，后两项是单独启用的。打开索引检查后，`lines[0]` 的类型会包含 undefined，因为数组可能为空。开启精确可选属性检查后，`note?: string` 表示可以省略 note；若要允许显式赋 undefined，应把 undefined 写进属性类型。上面的解析函数也据此拒绝显式传入 undefined 的 note。[TypeScript 索引检查配置](https://www.typescriptlang.org/tsconfig/noUncheckedIndexedAccess.html)

在 Vue 项目中，保留框架生成的配置并使用对应的 Vue 类型检查命令。开发服务器能显示页面，只能说明当前代码可以运行。把类型检查接进提交或 CI，才能稳定发现未走到页面的错误。多个文件之间可以用 `import type` 导入纯类型，运行时模块图里不会为它保留导入。

## 验收：你能独立接入另一份数据吗

先用下面几组数据核对行为，再给购物车加入优惠券。

| 输入或操作 | 预期行为 |
| --- | --- |
| 两条合法记录，分别是 900 分 × 2、1500 分 × 1 | subtotal 得到 3300 分 |
| 金额是字符串 "900" | 解析拒绝，页面可进入失败状态 |
| 数量为 0，或条目是 null | 解析拒绝 |
| 合法空数组 | 计算得到 0，界面可单独显示空购物车 |
| 给 CartState 加一种新状态 | 类型检查提醒补齐 label 的分支 |
| 尝试读取第一条后直接访问它的 id | 严格索引检查提醒先判断元素是否存在 |

优惠券先支持两种：固定减金额和按比例折扣。用带 kind 字段的联合类型建模，让每种优惠券只携带自己需要的参数。写一个函数接受购物车小计和优惠券，输出非负整数分。最后从 unknown 开始解析优惠券，分别检查不认识的 kind、缺字段、折扣超过总价和计算舍入。完成之后，试着说明每项错误由类型检查、运行时解析还是业务算式捕获。这三者的分工也适用于表单、分页、组件属性和绝大多数前端接口。
