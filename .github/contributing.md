# Ri-Nai/Knote 反馈与贡献指南

本仓库的 Issues 和 Discussions 尚未开启。与特定改动有关的问题，可在[预览分支的提交记录](https://github.com/Ri-Nai/Knote/commits/feat/mac-player-polish)中打开对应提交，留下公开评论。

## 报告问题

- 在「设置 → 关于」中确认版本和构建号，注明系统版本、处理器类型和界面语言。
- 提供最短复现步骤、预期和实际结果。播放问题请注明本地或在线来源，歌词问题请说明时间戳类型。
- 仅附必要的脱敏截图或日志。请勿公开密钥、Cookie、账号、用户目录、私人歌单或完整的诊断包。
- 可参考[缺陷模板](ISSUE_TEMPLATE/bug_report.yml)和[功能建议模板](ISSUE_TEMPLATE/feature_request.md)。

## 验证改动

请从对应分支创建工作分支，保持修改范围集中。运行 `pnpm install --frozen-lockfile`、`pnpm run typecheck` 和 `pnpm test`。界面改动需在实际窗口检查键盘操作、浅色与深色模式及小窗口布局。注明已验证的平台及限制。

Apple Silicon 构建与隔离测试见 [macOS 预览说明](../docs/mac-preview.md)。
