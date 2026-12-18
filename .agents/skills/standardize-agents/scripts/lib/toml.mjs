/** 最小 TOML 解析器，遵循 TOML 1.0。

Node 没有内置的 TOML 支持，所以自己实现，零依赖。
覆盖 standard.toml、standardize-agents.toml 会用到的全部写法：
注释、四种字符串、整数、浮点数、布尔值、数组、内联表、表、表数组、点分键。
日期时间原样返回字符串（这个工具用不到它的值）。

解析失败时抛出 TomlError，消息里带行号和列号。
 */

export class TomlError extends Error {
  constructor(message, line, col) {
    super(`第 ${line} 行第 ${col} 列：${message}`);
    this.name = "TomlError";
  }
}

const isBareKeyChar = (c) => c !== undefined && /[A-Za-z0-9_-]/.test(c);
const isTable = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const table = () => ({});

class Parser {
  constructor(source) {
    this.s = source;
    this.i = 0;
    this.root = table();
    this.cur = this.root;
    this.defined = new Set();   // 用 [table] 明确声明过的表，用来发现重复定义
  }

  fail(message) {
    const before = this.s.slice(0, this.i);
    const line = before.split("\n").length;
    throw new TomlError(message, line, this.i - before.lastIndexOf("\n"));
  }

  peek(n = 0) {
    return this.s[this.i + n];
  }

  eof() {
    return this.i >= this.s.length;
  }

  skipWs() {
    while (this.peek() === " " || this.peek() === "\t") this.i++;
  }

  skipBlank() {
    for (;;) {
      const c = this.peek();
      if (c === " " || c === "\t" || c === "\n" || c === "\r") this.i++;
      else if (c === "#") {
        while (!this.eof() && this.peek() !== "\n") this.i++;
      } else {
        return;
      }
    }
  }

  parse() {
    this.skipBlank();
    while (!this.eof()) {
      if (this.peek() === "[") {
        if (this.peek(1) === "[") this.parseArrayTable();
        else this.parseTable();
      } else {
        this.parseKeyval(this.cur);
      }
      this.skipWs();
      if (this.peek() === "#") {
        while (!this.eof() && this.peek() !== "\n") this.i++;
      }
      if (!this.eof() && this.peek() !== "\n" && this.peek() !== "\r") this.fail("这一行末尾有多余的内容");
      this.skipBlank();
    }
    return this.root;
  }

  parseKey() {
    const keys = [];
    for (;;) {
      this.skipWs();
      const c = this.peek();
      if (c === '"' || c === "'") {
        if (this.s.startsWith(c.repeat(3), this.i)) this.fail("键名里不能用多行字符串");
        keys.push(this.parseString(c));
      } else {
        const start = this.i;
        while (isBareKeyChar(this.peek())) this.i++;
        if (this.i === start) this.fail("缺少键名");
        keys.push(this.s.slice(start, this.i));
      }
      this.skipWs();
      if (this.peek() === ".") {
        this.i++;
        continue;
      }
      return keys;
    }
  }

  parseKeyval(target) {
    const keys = this.parseKey();
    this.skipWs();
    if (this.peek() !== "=") this.fail("键名后面缺少 =");
    this.i++;
    this.skipWs();
    const value = this.parseValue();
    let node = target;
    for (const key of keys.slice(0, -1)) {
      if (!Object.hasOwn(node, key)) node[key] = table();
      else if (!isTable(node[key])) this.fail(`键 ${key} 已经有一个值，不能再当表用`);
      node = node[key];
    }
    const last = keys[keys.length - 1];
    if (Object.hasOwn(node, last)) this.fail(`键 ${keys.join(".")} 重复定义`);
    node[last] = value;
  }

  parseTable() {
    this.i++;
    const keys = this.parseKey();
    this.skipWs();
    if (this.peek() !== "]") this.fail("表名后面缺少 ]");
    this.i++;
    this.cur = this.navigate(keys, false);
  }

  parseArrayTable() {
    this.i += 2;
    const keys = this.parseKey();
    this.skipWs();
    if (!(this.peek() === "]" && this.peek(1) === "]")) this.fail("表名后面缺少 ]]");
    this.i += 2;
    this.cur = this.navigate(keys, true);
  }

  /** 沿着键路径找到（必要时创建）目标表。 */
  navigate(keys, arrayTable) {
    let node = this.root;
    const lastElement = (arr) => {
      if (!arr.length) this.fail(`表 ${keys.join(".")} 还没有元素`);
      return arr[arr.length - 1];
    };
    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      const last = k === keys.length - 1;
      const has = Object.hasOwn(node, key);
      if (last && arrayTable) {
        // [[a]]：每次都往数组里追加一个新表
        if (!has) node[key] = [];
        else if (!Array.isArray(node[key])) this.fail(`键 ${key} 已经有一个值，不能再当表数组用`);
        const element = table();
        node[key].push(element);
        node = element;
      } else if (Array.isArray(node[key])) {
        node = lastElement(node[key]);
      } else if (!last) {
        if (!has) node[key] = table();
        else if (!isTable(node[key])) this.fail(`键 ${key} 已经有一个值，不能再当表用`);
        node = node[key];
      } else {
        if (!has) node[key] = table();
        else if (!isTable(node[key])) this.fail(`键 ${key} 已经有一个值，不能再当表用`);
        else if (this.defined.has(node[key])) this.fail(`表 ${keys.join(".")} 重复定义`);
        this.defined.add(node[key]);
        node = node[key];
      }
    }
    return node;
  }

  parseValue() {
    const c = this.peek();
    if (c === '"' || c === "'") return this.parseString(c);
    if (c === "[") return this.parseArray();
    if (c === "{") return this.parseInlineTable();
    const start = this.i;
    while (!this.eof() && !/[\s,#[\]{}]/.test(this.peek())) this.i++;
    // 日期和时间之间可以有一个空格：1979-05-27 07:32:00
    if (/^\d{4}-\d{2}-\d{2}$/.test(this.s.slice(start, this.i)) && this.peek() === " " && /^\d{2}:/.test(this.s.slice(this.i + 1, this.i + 4))) {
      this.i++;
      while (!this.eof() && !/[\s,#[\]{}]/.test(this.peek())) this.i++;
    }
    const token = this.s.slice(start, this.i);
    if (token === "true") return true;
    if (token === "false") return false;
    if (/^[+-]?(inf|nan)$/.test(token)) return token.endsWith("nan") ? NaN : (token[0] === "-" ? -Infinity : Infinity);
    if (/^[+-]?(0x[0-9A-Fa-f_]+|0o[0-7_]+|0b[01_]+)$/.test(token)) {
      const sign = token[0] === "-" ? -1 : 1;
      const body = token.replace(/^[+-]/, "").replace(/_/g, "");
      return sign * parseInt(body.slice(2), { b: 2, o: 8, x: 16 }[body[1]]);
    }
    if (/^[+-]?[0-9_]+$/.test(token)) return Number(token.replace(/_/g, ""));
    if (/^[+-]?(\d[\d_]*(\.\d[\d_]*)?([eE][+-]?\d+)?|\.\d[\d_]*([eE][+-]?\d+)?)$/.test(token)) return parseFloat(token.replace(/_/g, ""));
    if (/^\d{4}-\d{2}-\d{2}([Tt ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?([Zz]|[+-]\d{2}:\d{2})?)?$/.test(token)) return token;
    if (/^\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(token)) return token;
    this.i = start;
    this.fail(token ? `无法识别的值 ${token}` : "缺少值");
  }

  parseString(quote) {
    if (this.s.startsWith(quote.repeat(3), this.i)) return this.parseMultiline(quote);
    this.i++;
    let out = "";
    for (;;) {
      if (this.eof() || this.peek() === "\n" || this.peek() === "\r") this.fail("字符串没有闭合");
      const c = this.s[this.i++];
      if (c === quote) return out;
      out += c === "\\" && quote === '"' ? this.parseEscape() : c;
    }
  }

  parseEscape() {
    const simple = { b: "\b", t: "\t", n: "\n", f: "\f", r: "\r", '"': '"', "\\": "\\" };
    const c = this.s[this.i++];
    if (Object.hasOwn(simple, c)) return simple[c];
    if (c === "u" || c === "U") {
      const width = c === "u" ? 4 : 8;
      const hex = this.s.slice(this.i, this.i + width);
      if (hex.length < width || !/^[0-9A-Fa-f]+$/.test(hex)) this.fail("无效的转义序列");
      this.i += width;
      return String.fromCodePoint(parseInt(hex, 16));
    }
    this.fail("无效的转义序列");
  }

  parseMultiline(quote) {
    this.i += 3;
    if (this.peek() === "\r" && this.peek(1) === "\n") this.i += 2;
    else if (this.peek() === "\n") this.i++;
    const close = quote.repeat(3);
    let out = "";
    for (;;) {
      if (this.eof()) this.fail("多行字符串没有闭合");
      if (this.s.startsWith(close, this.i)) {
        let extra = 0;
        while (extra < 2 && this.s[this.i + 3 + extra] === quote) extra++;
        out += quote.repeat(extra);
        this.i += 3 + extra;
        return out;
      }
      const c = this.s[this.i++];
      if (c !== "\\" || quote !== "'") {
        out += c;
        continue;
      }
      let j = this.i;
      while (this.s[j] === " " || this.s[j] === "\t") j++;
      if (this.s[j] === "\n" || this.s[j] === "\r") {
        // 行尾的反斜杠：连同换行和下一行开头的空白一起去掉
        this.i = j;
        while (/[\s]/.test(this.s[this.i] || "")) this.i++;
      } else {
        out += this.parseEscape();
      }
    }
  }

  parseArray() {
    this.i++;
    const out = [];
    for (;;) {
      this.skipBlank();
      if (this.eof()) this.fail("数组没有闭合");
      if (this.peek() === "]") {
        this.i++;
        return out;
      }
      out.push(this.parseValue());
      this.skipBlank();
      if (this.peek() === ",") {
        this.i++;
        continue;
      }
      if (this.peek() === "]") {
        this.i++;
        return out;
      }
      this.fail("数组里缺少逗号或右括号");
    }
  }

  parseInlineTable() {
    this.i++;
    const out = table();
    this.skipWs();
    if (this.peek() === "}") {
      this.i++;
      return out;
    }
    for (;;) {
      this.parseKeyval(out);
      this.skipWs();
      if (this.peek() === ",") {
        this.i++;
        this.skipWs();
        continue;
      }
      if (this.peek() === "}") {
        this.i++;
        return out;
      }
      this.fail("内联表里缺少逗号或右花括号");
    }
  }
}

/** 把 TOML 文本解析成普通对象。 */
export function parseToml(source) {
  return new Parser(source).parse();
}
