# taro-repro-textcontent

最小复现：Taro 4.3.3 支付宝小程序端，`TaroElement.textContent` setter 无限递归，
启动即 `RangeError: Maximum call stack size exceeded`。

## 现象

支付宝小程序端启动即爆栈，`onLaunch` 尚未执行。堆栈为同一个 setter 无限自调用：

```
RangeError: Maximum call stack size exceeded
    at lt.set (taro.js:1:70574)
    at lt.set (taro.js:1:70574)
    at lt.set (taro.js:1:70574)
    ...（重复数十帧）
```

同一份代码编译到 H5、微信小程序均正常。

### 已验证的复现环境

| 项 | 值 |
|---|---|
| 支付宝开发者工具 | 模拟器 iPhone 13 |
| 小程序基础库（SDKVersion） | **2.10.36** |
| Taro | 4.3.3 |
| 框架 | Vue3 |
| 编译器 | webpack5 + babel-loader |

**本工程已实测复现**，无需任何额外配置。

## 复现步骤

```bash
pnpm install
pnpm run build:alipay
```

用支付宝小程序开发者工具打开 `dist/`，启动即复现。

> **appid 说明**：`project.alipay.json` 里填的是占位值 `2021000000000000`。
> 支付宝开发者工具打开时会提示 appid 不属于你——**换成你自己的 appid 即可**
> （或者在工具里选「无 appid 预览」）。
> 这个 bug 与 appid 无关，`miniprogramRoot` 和 `compileType` 保持不动就行。

## 根因

`@tarojs/runtime` 的 `dist/dom/element.js:72`：

```js
class TaroElement extends TaroNode {
  get textContent() {
    let text = '';
    const childNodes = this.childNodes;
    for (let i = 0; i < childNodes.length; i++) {
      text += childNodes[i].textContent;
    }
    return text;
  }
  set textContent(text) {
    super.textContent = text;   // ← 解析回了自身的 setter
  }
}
```

父类 `TaroNode`（`dist/dom/node.js:104`）有正确实现，但堆栈里只有 `TaroElement.set`、
没有 `TaroNode.set` —— `super.textContent` 在支付宝端运行时里没有解析到父类原型。

## 修复

```js
set textContent(text) {
  Object.getOwnPropertyDescriptor(TaroNode.prototype, 'textContent').set.call(this, text);
}
```

需要同时改三个文件：`dist/dom/element.js`、`dist/index.cjs.js`、`dist/runtime.esm.js`。

## 影响版本

- `4.3.3`（latest 稳定版）
- `4.3.4-beta.3`

两者均为原样，未修复。

## 本工程刻意保持最小

- 只有 1 个页面，页面里只有 1 个 `<text>`
- **没有** tabBar
- **没有** 自定义导航栏（不用 `navigationStyle: custom` / `transparentTitle` / `titlePenetrate`）
- **没有** 任何网络请求、状态管理、第三方组件库
- `app.ts` 里 `onLaunch` / `onShow` 都是空函数
- **没有** patch（不要从别的项目把 patch 复制过来，否则不复现）

如果这个最小工程仍然复现，说明触发条件在 Taro runtime 初始化阶段，与业务代码无关。

## 环境

```
👽 Taro v4.3.3

  Taro CLI 4.3.3 environment info:
    System:
      OS: macOS 27.2.1
      Shell: 5.9 - /bin/zsh
    Binaries:
      Node: 22.23.4
      Yarn: 1.22.22
      npm: 10.9.9
    npmPackages:
      @tarojs/cli: 4.3.3 => 4.3.3
      @tarojs/components: 4.3.3 => 4.3.3
      @tarojs/helper: 4.3.3 => 4.3.3
      @tarojs/plugin-framework-vue3: 4.3.3 => 4.3.3
      @tarojs/plugin-platform-alipay: 4.3.3 => 4.3.3
      @tarojs/plugin-platform-h5: 4.3.3 => 4.3.3
      @tarojs/plugin-platform-weapp: 4.3.3 => 4.3.3
      @tarojs/runtime: 4.3.3 => 4.3.3
      @tarojs/shared: 4.3.3 => 4.3.3
      @tarojs/taro: 4.3.3 => 4.3.3
      @tarojs/taro-loader: 4.3.3 => 4.3.3
      @tarojs/webpack5-runner: 4.3.3 => 4.3.3
      babel-preset-taro: 4.3.3 => 4.3.3
```
