import { constructorData, enclosingChainTop, extendsDjsType, isFromDiscordJs, staticNumber } from '../utils';
import { AST_NODE_TYPES, ESLintUtils } from '@typescript-eslint/utils';

import { reachableCalls } from '../builderCalls';
import { gatherFacts, knownStyle, LINK, PREMIUM, STYLE_NAMES } from '../buttons';
import { createRule } from '../createRule';

import type { TypeInfo } from '../builderCalls';
import type { ButtonFacts } from '../buttons';
import type { TSESTree } from '@typescript-eslint/utils';

export default createRule({
    name: 'require-button-props',
    meta: {
        type: 'problem',
        docs: {
            description: 'Require every prop the button style must carry before the payload reaches Discord.'
        },
        messages: {
            missingStyle: 'A button requires a style. Discord rejects one without it.',
            missingUrl: 'A Link button requires a url.',
            missingSkuId: 'A Premium button requires a skuId.',
            missingCustomId: 'A {{style}} button requires a customId.',
            missingLabel: 'A {{style}} button requires a label or an emoji.'
        },
        schema: []
    },
    defaultOptions: [],
    create(context) {
        const services = ESLintUtils.getParserServices(context);
        const info: TypeInfo = {
            builder: 'ButtonBuilder',
            services,
            checker: services.program.getTypeChecker(),
            sourceCode: context.sourceCode
        };

        function reportMissing(anchor: TSESTree.Node, style: number, facts: ButtonFacts): void {
            const { props } = facts;
            if (style === PREMIUM) {
                if (!props.has('skuId')) context.report({ node: anchor, messageId: 'missingSkuId' });
                return;
            }
            if (style === LINK && !props.has('url')) {
                context.report({ node: anchor, messageId: 'missingUrl' });
            }
            if (style < LINK && !props.has('customId')) {
                context.report({ node: anchor, messageId: 'missingCustomId', data: { style: STYLE_NAMES[style] } });
            }
            // builders reject a label-less, emoji-less non-premium button at toJSON
            if (!props.has('label') && !props.has('emoji')) {
                context.report({ node: anchor, messageId: 'missingLabel', data: { style: STYLE_NAMES[style] } });
            }
        }

        return {
            NewExpression(node) {
                const type = services.getTypeAtLocation(node);
                if (!isFromDiscordJs(type.getSymbol()) || !extendsDjsType(info.checker, type, 'ButtonBuilder')) return;

                // an unreadable data argument can carry any prop, and so can a spread inside it
                const data = constructorData(node);
                if (node.arguments.length > 0 && data === undefined) return;
                if (data?.properties.some((p) => p.type === AST_NODE_TYPES.SpreadElement) === true) return;

                const top = enclosingChainTop(node);
                const calls = reachableCalls(top, info);
                if (calls === undefined) return;

                const facts = gatherFacts(calls, data);
                if (facts.styleSource === undefined) {
                    context.report({ node: top, messageId: 'missingStyle' });
                    return;
                }
                // nothing to require when the style is not a static wire value
                const style = knownStyle(staticNumber(facts.styleSource, services));
                if (style === undefined) return;

                reportMissing(top, style, facts);
            }
        };
    }
});
