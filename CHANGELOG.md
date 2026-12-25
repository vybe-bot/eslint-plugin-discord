# Changelog

## 1.3.0

Support for the components discord.js 14.29 added.

- New rule `valid-menu-action-item`: an overflow menu item needs a label and either a `customId` or, for the Link style, a `url`, never both.
- `require-components-v2-flag` and `no-mixed-message-format` know `CollapsibleBuilder`, and `OverflowMenuBuilder` inside an action row.
- `no-discord-limit-exceeded` checks collapsible items (10), overflow menu groups and items (8), and the file types of uploads and attachment options (10).
- `valid-text-length` checks collapsible item, overflow menu group and menu action item text.
- `no-unbounded-v2-components` also covers collapsibles, and components added inside a collapsible item.
- `discord-check --version` and the plugin's `meta.version` now always match the package.

discord.js versions before 14.29 keep working. Nothing in this release applies to them.
