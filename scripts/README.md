# 重新录制功能演示

准备 Node.js 22 或更新版本，以及安装了 Pillow 的 Python。从插件仓库根目录启动隔离会话：

```powershell
$run = & ../logseq-test-env/logseq-test.ps1 -Name property-visibility-demo -PluginPath (Get-Location).Path
```

按照 [Logseq 测试环境的自动化指南](../../logseq-test-env/AUTOMATION.md)，导入 [Demo.zip](../tests/fixtures/Demo.zip) 并打开导入的图谱。然后从插件仓库根目录运行：

```powershell
node scripts/record-demo.cjs $run.DebugLog
```

脚本会覆盖仓库根目录的 [demo.gif](../demo.gif)。录制完毕后，按自动化指南关闭会话。
