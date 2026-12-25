import { AST_NODE_TYPES } from '@typescript-eslint/utils';

import { collectChain, enclosingChainTop, extendsDjsType, isFromDiscordJs, methodName, outermostAssertion } from './utils';

import type { ParserServicesWithTypeInformation, TSESLint, TSESTree } from '@typescript-eslint/utils';
import type * as ts from 'typescript';

export interface TypeInfo {
    // the builder class whose calls are followed
    builder: string;
    services: ParserServicesWithTypeInformation;
    checker: ts.TypeChecker;
    sourceCode: TSESLint.SourceCode;
}

// discord.js's own methods read a builder argument without adding props to it
function isDjsConsumption(call: TSESTree.CallExpression, arg: TSESTree.Expression, info: TypeInfo): boolean {
    if (call.callee.type !== AST_NODE_TYPES.MemberExpression) return false;
    if (!call.arguments.includes(arg)) return false;
    return isFromDiscordJs(info.services.getTypeAtLocation(call.callee.object).getSymbol());
}

// undefined when the builder escapes somewhere props can still be added. an empty array means it
// was tracked and nothing was added.
type TrackedCalls = TSESTree.CallExpression[] | undefined;

function referenceCalls(id: TSESTree.Identifier, info: TypeInfo): TrackedCalls {
    const top = enclosingChainTop(id);
    if (top !== id && top.type === AST_NODE_TYPES.CallExpression) {
        const calls = collectChain(top);
        // a setter chain returns the builder itself
        if (!extendsDjsType(info.checker, info.services.getTypeAtLocation(top), info.builder)) return calls;
        const sealed = outermostAssertion(top);
        if (sealed.parent.type === AST_NODE_TYPES.ExpressionStatement) return calls;
        if (sealed.parent.type === AST_NODE_TYPES.CallExpression && isDjsConsumption(sealed.parent, sealed, info)) {
            return calls;
        }
        return undefined;
    }
    const wrapped = outermostAssertion(id);
    if (wrapped.parent.type === AST_NODE_TYPES.CallExpression && isDjsConsumption(wrapped.parent, wrapped, info)) {
        // a from() source is a template, and its copies carry the completion
        return methodName(wrapped.parent) === 'from' ? undefined : [];
    }
    // an exported builder is flagged because completing it in another module is out of scope
    if (
        id.parent.type === AST_NODE_TYPES.ExportSpecifier ||
        id.parent.type === AST_NODE_TYPES.ExportDefaultDeclaration
    ) {
        return [];
    }
    return undefined;
}

function completionCalls(declarator: TSESTree.VariableDeclarator, info: TypeInfo): TrackedCalls {
    const variable = info.sourceCode.getDeclaredVariables(declarator)[0];
    if (variable === undefined) return undefined;

    const chains: TSESTree.CallExpression[][] = [];
    for (const ref of variable.references) {
        if (ref.init) continue;
        if (ref.isWrite() || ref.identifier.type !== AST_NODE_TYPES.Identifier) return undefined;
        const calls = referenceCalls(ref.identifier, info);
        if (calls === undefined) return undefined;
        chains.push(calls);
    }
    // reversed so gatherFacts reads the last statement's calls first, matching run order
    return chains.reverse().flat();
}

// every call that can still add a prop to the builder, or undefined when that cannot be known
export function reachableCalls(
    top: TSESTree.CallExpression | TSESTree.NewExpression,
    info: TypeInfo
): TrackedCalls {
    const calls = top.type === AST_NODE_TYPES.CallExpression ? collectChain(top) : [];
    const sealed = outermostAssertion(top);
    const parent = sealed.parent;
    if (parent.type === AST_NODE_TYPES.VariableDeclarator && parent.id.type === AST_NODE_TYPES.Identifier) {
        const later = completionCalls(parent, info);
        return later === undefined ? undefined : [...later, ...calls];
    }
    if (parent.type === AST_NODE_TYPES.ExpressionStatement) return calls;
    if (parent.type === AST_NODE_TYPES.CallExpression && isDjsConsumption(parent, sealed, info)) return calls;
    return undefined;
}
