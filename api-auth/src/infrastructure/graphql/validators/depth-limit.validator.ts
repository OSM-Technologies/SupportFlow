import type { ASTVisitor, ValidationContext } from 'graphql';
import { GraphQLError } from 'graphql';

const MAX_DEPTH = 8;

export function depthLimitValidator(context: ValidationContext): ASTVisitor {
  return {
    Field: {
      enter(node) {
        const depth = computeDepth(context, node);
        if (depth > MAX_DEPTH) {
          context.reportError(
            new GraphQLError(
              `Query depth ${depth} exceeds maximum allowed depth of ${MAX_DEPTH}`,
              { nodes: [node] },
            ),
          );
        }
      },
    },
    FragmentSpread(node) {
      const depth = computeDepth(context, node);
      if (depth > MAX_DEPTH) {
        context.reportError(
          new GraphQLError(
            `Fragment depth ${depth} exceeds maximum allowed depth of ${MAX_DEPTH}`,
            { nodes: [node] },
          ),
        );
      }
    },
  };
}

function computeDepth(
  context: ValidationContext,
  node: { kind: string },
  visitedFragments: Set<string> = new Set(),
): number {
  let depth = 0;
  const parentType = context.getParentType();
  if (!parentType) return 0;

  const selectionSet = (
    node as { selectionSet?: { selections: ReadonlyArray<{ kind: string }> } }
  ).selectionSet;

  if (!selectionSet) return 1;

  for (const selection of selectionSet.selections) {
    let childDepth = 1;

    if (selection.kind === 'Field') {
      const fieldSelection = selection as {
        selectionSet?: { selections: ReadonlyArray<{ kind: string }> };
      };
      if (fieldSelection.selectionSet) {
        childDepth += computeNodeDepth(context, selection, visitedFragments);
      }
    } else if (selection.kind === 'FragmentSpread') {
      const spread = selection as unknown as { name: { value: string } };
      const fragmentName = spread.name.value;

      if (!visitedFragments.has(fragmentName)) {
        visitedFragments.add(fragmentName);
        const fragment = context.getFragment(fragmentName);
        if (fragment) {
          childDepth += computeNodeDepth(context, fragment, visitedFragments);
        }
      }
    } else if (selection.kind === 'InlineFragment') {
      childDepth += computeNodeDepth(context, selection, visitedFragments);
    }

    depth = Math.max(depth, childDepth);
  }

  return depth;
}

function computeNodeDepth(
  context: ValidationContext,
  node: { kind: string },
  visitedFragments: Set<string>,
): number {
  const selectionSet = (
    node as { selectionSet?: { selections: ReadonlyArray<{ kind: string }> } }
  ).selectionSet;
  if (!selectionSet) return 0;

  let depth = 0;
  for (const selection of selectionSet.selections) {
    let childDepth = 1;
    if (selection.kind === 'Field') {
      const fieldSelection = selection as {
        selectionSet?: { selections: ReadonlyArray<{ kind: string }> };
      };
      if (fieldSelection.selectionSet) {
        childDepth += computeNodeDepth(context, selection, visitedFragments);
      }
    } else if (selection.kind === 'FragmentSpread') {
      const spread = selection as unknown as { name: { value: string } };
      const fragmentName = spread.name.value;
      if (!visitedFragments.has(fragmentName)) {
        visitedFragments.add(fragmentName);
        const fragment = context.getFragment(fragmentName);
        if (fragment) {
          childDepth += computeNodeDepth(context, fragment, visitedFragments);
        }
      }
    } else if (selection.kind === 'InlineFragment') {
      childDepth += computeNodeDepth(context, selection, visitedFragments);
    }
    depth = Math.max(depth, childDepth);
  }

  return depth;
}
