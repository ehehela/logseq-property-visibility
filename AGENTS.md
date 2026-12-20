# Property Visibility 开发与 Logseq DB 测试

## 测试范围

本插件仅支持 Logseq DB。使用隔离 DB 实例进行测试和验证。

## 搭建隔离环境

在仓库根目录用 PowerShell 执行：

```powershell
./scripts/logseq-db-test.ps1 -Action Prepare
```

脚本默认读取当前用户的 `AppData/Local/Programs/Logseq`。安装在其他位置时，用 `-LogseqInstall '安装目录'` 指定包含 `Logseq.exe` 的目录。更新 Logseq 或引导脚本后，先退出隔离实例，再重新运行准备命令。

测试环境保存在被 Git 忽略的 `.test-env/logseq`。启动程序副本位于 `runtime`，运行时只读引用已安装的 Logseq 程序资源。隔离实例的配置和缓存位于 `profile` 和 `home`，DB 图谱位于 `home/logseq/graphs`，测试样本可放在 `fixtures`。只在隔离实例和隔离图谱内操作。

## 启动和测试

```powershell
./scripts/logseq-db-test.ps1 -Action Start
```

1. 在标题为 **Logseq Property Visibility DB Test** 的窗口中打开或新建 DB 测试图谱。重启前先正常关闭该窗口，并等待对应进程退出。
2. 在隔离窗口内启用开发者模式，在插件管理页选择 **Load unpacked plugin**，选中包含 `package.json` 的仓库根目录。插件入口是 `index.html`，直接加载 `index.js`，无需构建。首次加载时需能访问入口页引用的 SDK CDN。
3. 修改代码后，在隔离窗口重载插件并执行本次开发所需的测试。也可在启动前运行 `node --check index.js` 检查语法。

## 调试

启动命令在回环地址上分配临时 DevTools 端口。从 `.test-env/logseq/isolated-err.log` 中的 `DevTools listening on` 行读取本次启动的端点，通过 CDP 连接。标准输出在同目录的 `isolated-out.log`，引导和主窗口导航事件在 `lifecycle-trace.ndjson`。日志排查时以本次启动时间为准。
