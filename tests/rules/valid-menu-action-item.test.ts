import dedent from 'dedent';

import rule from '../../src/rules/valid-menu-action-item';

import { createTypedRuleTester } from '../typed-rule-tester';

const ruleTester = createTypedRuleTester();

ruleTester.run('valid-menu-action-item', rule, {
    valid: [
        // no style means Default
        dedent`
            import { MenuActionItemBuilder } from 'discord.js';
            new MenuActionItemBuilder().setCustomId('mod:kick').setLabel('Kick');
        `,
        // a danger item
        dedent`
            import { MenuActionItemBuilder, MenuActionItemStyle, OverflowMenuGroupBuilder } from 'discord.js';
            new MenuActionItemBuilder().setCustomId('mod:ban').setLabel('Ban').setStyle(MenuActionItemStyle.Danger);
        `,
        // a link item
        dedent`
            import { MenuActionItemBuilder, MenuActionItemStyle, OverflowMenuGroupBuilder } from 'discord.js';
            new MenuActionItemBuilder().setLabel('Docs').setStyle(MenuActionItemStyle.Link).setURL('https://example.com');
        `,
        // constructor data, both key forms
        dedent`
            import { MenuActionItemBuilder, MenuActionItemStyle, OverflowMenuGroupBuilder } from 'discord.js';
            new MenuActionItemBuilder({ custom_id: 'mod:kick', label: 'Kick' });
        `,
        // completed on a later line
        dedent`
            import { MenuActionItemBuilder, MenuActionItemStyle, OverflowMenuGroupBuilder } from 'discord.js';
            const item = new MenuActionItemBuilder().setLabel('Kick');
            item.setCustomId('mod:kick');
            new OverflowMenuGroupBuilder().addComponents(item);
        `,
        // completed somewhere this rule cannot see
        dedent`
            import { MenuActionItemBuilder, MenuActionItemStyle, OverflowMenuGroupBuilder } from 'discord.js';
            declare function finish(item: MenuActionItemBuilder): void;
            const item = new MenuActionItemBuilder();
            finish(item);
        `,
        // a style only known at runtime
        dedent`
            import { MenuActionItemBuilder, MenuActionItemStyle, OverflowMenuGroupBuilder } from 'discord.js';
            declare const style: MenuActionItemStyle;
            new MenuActionItemBuilder().setLabel('Open').setStyle(style).setURL('https://example.com');
        `,
        // a local class with the same name
        dedent`
            class MenuActionItemBuilder {}
            new MenuActionItemBuilder();
        `
    ],
    invalid: [
        {
            code: dedent`
                import { MenuActionItemBuilder } from 'discord.js';
                new MenuActionItemBuilder().setLabel('Kick');
            `,
            errors: [{ messageId: 'missingCustomId' }]
        },
        // nothing set
        {
            code: dedent`
                import { MenuActionItemBuilder, MenuActionItemStyle, OverflowMenuGroupBuilder } from 'discord.js';
                new OverflowMenuGroupBuilder().addComponents(new MenuActionItemBuilder());
            `,
            errors: [{ messageId: 'missingLabel' }, { messageId: 'missingCustomId' }]
        },
        // a link item without its url
        {
            code: dedent`
                import { MenuActionItemBuilder, MenuActionItemStyle, OverflowMenuGroupBuilder } from 'discord.js';
                new MenuActionItemBuilder().setLabel('Docs').setStyle(MenuActionItemStyle.Link);
            `,
            errors: [{ messageId: 'missingUrl' }]
        },
        // a link item with a customId
        {
            code: dedent`
                import { MenuActionItemBuilder, MenuActionItemStyle, OverflowMenuGroupBuilder } from 'discord.js';
                new MenuActionItemBuilder().setLabel('Docs').setStyle(MenuActionItemStyle.Link).setURL('https://example.com').setCustomId('mod:docs');
            `,
            errors: [{ messageId: 'customIdOnLink' }]
        },
        // a url without the link style
        {
            code: dedent`
                import { MenuActionItemBuilder, MenuActionItemStyle, OverflowMenuGroupBuilder } from 'discord.js';
                new MenuActionItemBuilder().setLabel('Docs').setCustomId('mod:docs').setURL('https://example.com');
            `,
            errors: [{ messageId: 'urlWithoutLink' }]
        }
    ]
});
