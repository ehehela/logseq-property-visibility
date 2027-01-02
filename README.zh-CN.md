# Property Visibility：隐藏 Logseq DB 属性

[English](README.md)

Property Visibility 是一款 Logseq DB 插件，可以显示或隐藏选定的属性，也可以在鼠标悬停时显示属性，让界面更简洁，同时方便随时查看属性。

![Property Visibility 在同一个节点上显示、隐藏两项属性，并在悬停时将它们弹出](demo.gif)

在 **设置 → 插件设置 → Property Visibility** 中填写要控制的属性显示名称，每行一个。例如：

```text
Original Source
Source URL
```

名称必须完全匹配，且区分大小写。插件会忽略首尾空格、空行和重复名称。同名的用户属性和插件属性会一起匹配。重命名属性后，请同步更新列表。列表留空时，属性按 Logseq 自身的设置显示。

点击工具栏的眼睛按钮，可在 **显示（Show）**、**隐藏（Hide）** 和 **悬停显示（On hover）** 之间切换。首次启动时使用显示模式，之后会恢复上次使用的模式。将鼠标停在按钮上可以查看当前模式。

在悬停显示模式下，把鼠标移到节点上，就能在一个弹窗里查看该节点的所有匹配属性。鼠标可以移入弹窗并点击其中的链接。主大纲中的普通节点和通过 **/Node embed** 插入的节点使用同一种模式。

插件使用 Logseq 在区块属性面板中渲染的原生属性行，并遵循 **默认隐藏（Hide by default）** 设置。在隐藏和悬停显示模式下，节点右侧的小圆点表示有匹配的属性行被隐藏。弹窗沿用 Logseq 的主题颜色、圆角和间距，并保留原生属性行的间距。

本插件仅支持 Logseq DB 图谱。在 Logseq DB 桌面版中开启开发者模式，选择 **加载未打包插件（Load unpacked plugin）**，然后选中包含 `package.json` 的目录。无需构建，插件通过 CDN 加载 Logseq SDK。

工具栏交互受到 [Style Carousel](https://github.com/mlanza/logseq-style-carousel) 的启发。Property Visibility 采用 [MIT 许可证](LICENSE.md)。
