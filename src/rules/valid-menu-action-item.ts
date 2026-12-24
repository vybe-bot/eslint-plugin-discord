import { constructorData, enclosingChainTop, extendsDjsType, isFromDiscordJs, staticNumber } from '../utils';
import { AST_NODE_TYPES, ESLintUtils } from '@typescript-eslint/utils';

import { reachableCalls } from '../builderCalls';
import { gatherFacts } from '../buttons';
import { createRule } from '../createRule';

import type { TypeInfo } from '../builderCalls';

// stable Discord wire values of MenuActionItemStyle, 1 applies when none is set
const DEFAULT_STYLE = 1;
const DANGER = 2;
const LINK = 3;

export default createRule({
    name: 'valid-menu-action-item',
    meta: {
        type: 'problem',
        docs: {
            description: 'Require a label and the prop its style needs on an overflow menu item, and disallow the one it rejects.'
        },
        messages: {
            missingLabel: 'A menu action item requires a label.',
            missingUrl: 'A Link menu action item requires a url.',
            missingCustomId: 'A menu action item requires a customId, unless its style is Link.',
            customIdOnLink: 'A Link menu action item cannot have a customId. It opens its url and sends no interaction.',
            urlWithoutLink: 'Only a Link menu action item can have a url. Use setStyle(MenuActionItemStyle.Link).'
        },
        schema: []
    },
    defaultOptions: [],
    create(context) {
        const services = ESLintUtils.getParserServices(context);
        const info: TypeInfo = {
            builder: 'MenuActionItemBuilder',
            services,
            checker: services.program.getTypeChecker(),
            sourceCode: context.sourceCode
        };

        return {
            NewExpression(node) {
                const type = services.getTypeAtLocation(node);
                if (!isFromDiscordJs(type.getSymbol()) || !extendsDjsType(info.checker, type, info.builder)) return;

                // an unreadable data argument can carry any prop, and so can a spread inside it
                const data = constructorData(node);
                if (node.arguments.length > 0 && data === undefined) return;
                if (data?.properties.some((p) => p.type === AST_NODE_TYPES.SpreadElement) === true) return;

                const top = enclosingChainTop(node);
                const calls = reachableCalls(top, info);
                if (calls === undefined) return;

                const { props, styleSource } = gatherFacts(calls, data);
                if (!props.has('label')) context.report({ node: top, messageId: 'missingLabel' });

                const style = styleSource === undefined ? DEFAULT_STYLE : staticNumber(styleSource, services);
                if (style === LINK) {
                    if (!props.has('url')) context.report({ node: top, messageId: 'missingUrl' });
                    const customId = props.get('customId');
                    if (customId !== undefined) context.report({ node: customId, messageId: 'customIdOnLink' });
                } else if (style === DEFAULT_STYLE || style === DANGER) {
                    if (!props.has('customId')) context.report({ node: top, messageId: 'missingCustomId' });
                    const url = props.get('url');
                    if (url !== undefined) context.report({ node: url, messageId: 'urlWithoutLink' });
                }
            }
        };
    }
});
