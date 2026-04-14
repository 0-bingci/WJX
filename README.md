# 问卷星批量填写工具

基于 Electron + Playwright 的问卷星自动化批量填写桌面应用。

## 功能

- **自动识别题目**：输入问卷链接，一键解析所有题目及选项
- **比例控制**：为每个选项设置填写概率，模拟真实分布
- **支持题型**：单选、多选、填空、量表
- **实时进度**：填写过程中展示成功/失败数量与进度条
- **随机延迟**：模拟人工操作节奏，降低被识别风险
- **浏览器兼容**：自动检测系统 Chrome 或 Edge，无需额外安装浏览器

## 使用方法

1. 在「问卷链接」栏粘贴问卷星链接
2. 点击「自动识别题目」，等待识别完成
3. 检查并调整各题目选项的填写比例（默认均分）
4. 填写「填写份数」
5. 点击「开始填写」

> 如需手动配置题目，点击「手动添加」按钮自行设置题号、题型和选项。

## 环境要求

- Windows 10 / 11（x64）
- 已安装 **Chrome** 或 **Microsoft Edge**

## 开发

### 依赖

- [Electron](https://electronjs.org/) v28
- [electron-vite](https://electron-vite.org/) v2
- [Playwright Core](https://playwright.dev/) v1.40
- [React](https://react.dev/) v18

### 本地运行

```bash
pnpm install
pnpm run dev
```

### 打包

```bash
pnpm run dist
```

输出在 `dist/` 目录，生成 Windows NSIS 安装包。

> 打包时需要 Clash 等代理工具处于运行状态（用于下载 electron-builder 依赖），并在终端中设置：
> ```
> set HTTPS_PROXY=http://127.0.0.1:7897
> set HTTP_PROXY=http://127.0.0.1:7897
> set CSC_IDENTITY_AUTO_DISCOVERY=false
> pnpm run dist
> ```

## 注意事项

- 本工具仅供学习和研究目的使用
- 请勿用于干扰正常调研或产生虚假数据
- 部分问卷有防刷机制，识别失败属正常现象
