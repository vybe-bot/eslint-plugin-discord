import dedent from 'dedent';

import rule from '../../src/rules/valid-text-length';

import { createTypedRuleTester } from '../typed-rule-tester';

const text = (n: number): string => 'a'.repeat(n);

const ruleTester = createTypedRuleTester();

ruleTester.run('valid-text-length', rule, {
    valid: [
        // exactly at the caps
        dedent`
            import { EmbedBuilder } from 'discord.js';
            new EmbedBuilder().setTitle('${text(256)}').setFooter({ text: '${text(2048)}' });
        `,
        dedent`
            import { ButtonBuilder } from 'discord.js';
            new ButtonBuilder().setLabel('${text(80)}');
        `,
        // dynamic text, the length is a runtime value
        dedent`
            import { EmbedBuilder } from 'discord.js';
            declare const description: string;
            new EmbedBuilder().setDescription(description);
        `,
        // a template whose fixed text fits, interpolations are unknown
        dedent`
            import { TextDisplayBuilder } from 'discord.js';
            declare const user: string;
            new TextDisplayBuilder().setContent(\`Welcome \${user}!\`);
        `,
        // same method name on a non-discord.js class
        dedent`
            class Thing { setTitle(_: string) { return this; } }
            new Thing().setTitle('${text(300)}');
        `,
        dedent`
            import { EmbedBuilder } from 'discord.js';
            new EmbedBuilder().addFields({ name: 'Name', value: '${text(1024)}' });
        `,
        // new builders exactly at their caps
        dedent`
            import { CollapsibleItemBuilder, MenuActionItemBuilder, OverflowMenuGroupBuilder } from 'discord.js';
            new CollapsibleItemBuilder().setLabel('${text(100)}').setDescription('${text(100)}');
            new MenuActionItemBuilder().setLabel('${text(80)}').setDescription('${text(100)}');
            new OverflowMenuGroupBuilder().setLabel('${text(80)}');
        `
    ],
    invalid: [
        {
            code: dedent`
                import { EmbedBuilder } from 'discord.js';
                new EmbedBuilder().setTitle('${text(257)}');
            `,
            errors: [{ messageId: 'tooLong' }]
        },
        {
            code: dedent`
                import { ButtonBuilder } from 'discord.js';
                new ButtonBuilder().setLabel('${text(81)}');
            `,
            errors: [{ messageId: 'tooLong' }]
        },
        {
            code: dedent`
                import { ModalBuilder } from 'discord.js';
                new ModalBuilder().setTitle('${text(46)}');
            `,
            errors: [{ messageId: 'tooLong' }]
        },
        {
            code: dedent`
                import { EmbedBuilder } from 'discord.js';
                new EmbedBuilder().setFooter({ text: '${text(2049)}' });
            `,
            errors: [{ messageId: 'tooLong' }]
        },
        // an embed field value over 1024 inside an array
        {
            code: dedent`
                import { EmbedBuilder } from 'discord.js';
                new EmbedBuilder().addFields([{ name: 'ok', value: '${text(1025)}' }]);
            `,
            errors: [{ messageId: 'tooLong' }]
        },
        {
            code: dedent`
                import { StringSelectMenuBuilder } from 'discord.js';
                new StringSelectMenuBuilder().addOptions({ label: '${text(101)}', value: 'v' });
            `,
            errors: [{ messageId: 'tooLong' }]
        },
        // the fixed part of a template alone is already over the cap
        {
            code: dedent`
                import { TextDisplayBuilder } from 'discord.js';
                declare const user: string;
                new TextDisplayBuilder().setContent(\`\${user} ${text(4001)}\`);
            `,
            errors: [{ messageId: 'tooLong' }]
        },
        // a const string resolved through its literal type
        {
            code: dedent`
                import { TextInputBuilder } from 'discord.js';
                const LABEL = '${text(46)}';
                new TextInputBuilder().setLabel(LABEL);
            `,
            errors: [{ messageId: 'tooLong' }]
        },
        // collapsible item label and description
        {
            code: dedent`
                import { CollapsibleItemBuilder } from 'discord.js';
                new CollapsibleItemBuilder().setLabel('${text(101)}').setDescription('${text(101)}');
            `,
            errors: [{ messageId: 'tooLong' }, { messageId: 'tooLong' }]
        },
        // menu action item label and description
        {
            code: dedent`
                import { MenuActionItemBuilder } from 'discord.js';
                new MenuActionItemBuilder().setLabel('${text(81)}').setDescription('${text(101)}');
            `,
            errors: [{ messageId: 'tooLong' }, { messageId: 'tooLong' }]
        },
        // overflow menu group label
        {
            code: dedent`
                import { OverflowMenuGroupBuilder } from 'discord.js';
                new OverflowMenuGroupBuilder().setLabel('${text(81)}');
            `,
            errors: [{ messageId: 'tooLong' }]
        }
    ]
});
