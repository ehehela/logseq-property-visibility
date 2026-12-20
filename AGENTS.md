# Property Visibility 开发与测试

只在隔离 Logseq 会话中运行集成测试。启动、调试和清理会话时，遵循`logseq-test-env`的[自动化指南](../logseq-test-env/AUTOMATION.md)。

## 自动化回归

1. 从本仓库根目录启动，会话会自动加载本插件。

   ```powershell
   $run = & ../logseq-test-env/logseq-test.ps1 -Name property-visibility -PluginPath (Get-Location).Path
   ```

2. 按自动化指南在该会话中导入 [tests/fixtures/Demo.zip](tests/fixtures/Demo.zip)，打开导入的图谱。
3. 用 Node.js 22 或更新版本运行回归。

   ```powershell
   node tests/verify.cjs $run.DebugLog
   ```

需要观察测试时，在启动命令中加 `-ShowWindow`。

## 重新录制功能演示

只在隔离 Logseq 会话中录制演示。操作步骤见 [scripts/README.md](scripts/README.md)。

## 提交消息

使用约定式提交（Conventional Commits）。标题采用 `<type>: <description>`，需要注明范围时使用 `<type>(<scope>): <description>`。例如 `test: migrate regression tests to the shared Logseq environment`。
