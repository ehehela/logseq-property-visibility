# Property Visibility: Hide Properties in Logseq DB

[简体中文](README.zh-CN.md)

Property Visibility is a Logseq DB plugin that lets you show or hide selected properties, or reveal them on hover. It helps reduce visual clutter while keeping properties accessible when you need them.

![Property Visibility showing, hiding, and revealing two properties on the same node](demo.gif)

Configure property display names under **Settings → Plugin Settings → Property Visibility**. Enter one name per line, for example:

```text
Original Source
Source URL
```

Matching is exact and case-sensitive. Surrounding whitespace, blank lines and duplicate names are ignored. A matching name applies to both user and plugin properties. Update the list if you rename a property. An empty list leaves all properties visible according to Logseq's own settings.

Click the eye button in the toolbar to cycle through <img src="https://cdn.jsdelivr.net/npm/@tabler/icons@3.34.1/icons/outline/eye.svg" width="16" height="16" alt=""> **Show**, <img src="https://cdn.jsdelivr.net/npm/@tabler/icons@3.34.1/icons/outline/eye-off.svg" width="16" height="16" alt=""> **Hide**, and <img src="https://cdn.jsdelivr.net/npm/@tabler/icons@3.34.1/icons/outline/eye-search.svg" width="16" height="16" alt=""> **On hover**. The first launch starts in **Show**. Later launches restore the last mode, and the tooltip identifies the current one. In hover mode, point at a node to see all its matching properties in one popup, then move into it to click links. The same mode applies to ordinary nodes in the main outliner and nodes shown via **/Node embed**.

Logseq decides which property rows to render. The plugin uses those native rows and respects **Hide by default**. The plugin targets rows in the block properties panel.

In **Hide** and **On hover**, a dot at the right of a node indicates that the plugin has tucked away one or more of its property rows. The popup follows Logseq's theme colors, corner radius, and spacing scale while keeping its native property row spacing.

This plugin supports Logseq DB graphs only.

On Logseq DB desktop, enable developer mode and select **Load unpacked plugin**. Choose the directory containing `package.json`. No build is needed. The plugin loads the Logseq SDK from a CDN.

The toolbar interaction was inspired by [Style Carousel](https://github.com/mlanza/logseq-style-carousel). Property Visibility is licensed under the [MIT License](LICENSE.md).
