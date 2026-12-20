# Property Visibility for Logseq DB

![Property Visibility showing, hiding, and revealing two properties on the same node](demo.gif)

Configure property display names under **Settings → Plugin Settings → Property Visibility**. Enter one name per line, for example:

```text
Original Source
Source URL
```

Matching is exact and case-sensitive. Surrounding whitespace, blank lines and duplicate names are ignored. A matching name applies to both user and plugin properties. Update the list if you rename a property. An empty list leaves all properties visible according to Logseq's own settings.

Click the eye button in the toolbar to cycle through **Show** (eye), **Hide** (crossed-out eye), and **On hover** (eye with magnifier). The first launch starts in **Show**. Later launches restore the last mode, and the tooltip identifies the current one. In hover mode, point at a node to see all its matching properties in one popup, then move into it to click links. The same mode applies to ordinary nodes in the main outliner and nodes shown via **/Node embed**.

Logseq decides which property rows to render. The plugin uses those native rows and respects **Hide by default**. The plugin targets rows in the block properties panel.

In **Hide** and **On hover**, a dot at the right of a node indicates that the plugin has tucked away one or more of its property rows. The popup follows Logseq's theme colors, corner radius, and spacing scale while keeping its native property row spacing.

On Logseq DB desktop, enable developer mode and select **Load unpacked plugin**. Choose the directory containing `package.json`. No build is needed. The plugin loads the Logseq SDK from a CDN.

Parts of the implementation are based on [Style Carousel](https://github.com/mlanza/logseq-style-carousel). See the [MIT license](LICENSE.md).
