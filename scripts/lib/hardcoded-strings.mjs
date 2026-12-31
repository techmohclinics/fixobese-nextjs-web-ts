// Finds user-visible string literals that should be UI label keys (FND-003).
import ts from "typescript";

const TEXT_PROPS = new Set([
  "placeholder",
  "title",
  "alt",
  "label",
  "aria-label",
  "aria-description",
  "aria-placeholder",
  "aria-roledescription",
  "aria-valuetext",
]);
const HAS_LETTERS = /\p{L}/u;

/** @returns {{line:number,text:string,kind:string}[]} */
export function findHardcodedStrings(source, fileName = "file.tsx") {
  const kind = fileName.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const file = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    kind,
  );
  const out = [];
  const add = (node, text, what) => {
    const { line } = file.getLineAndCharacterOfPosition(node.getStart());
    out.push({ line: line + 1, text: text.trim().slice(0, 60), kind: what });
  };

  const visit = (node) => {
    if (ts.isJsxText(node) && HAS_LETTERS.test(node.getText())) {
      add(node, node.getText().replace(/\s+/g, " "), "JSX text");
    }
    if (ts.isJsxAttribute(node) && TEXT_PROPS.has(node.name.getText())) {
      const init = node.initializer;
      const lit =
        init &&
        (ts.isStringLiteral(init)
          ? init
          : ts.isJsxExpression(init) &&
              init.expression &&
              (ts.isStringLiteral(init.expression) ||
                ts.isNoSubstitutionTemplateLiteral(init.expression))
            ? init.expression
            : null);
      if (lit && HAS_LETTERS.test(lit.text))
        add(node, lit.text, `${node.name.getText()} prop`);
    }
    if (
      ts.isVariableDeclaration(node) &&
      node.name.getText() === "metadata" &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      for (const p of node.initializer.properties) {
        if (
          ts.isPropertyAssignment(p) &&
          ["title", "description"].includes(p.name.getText()) &&
          ts.isStringLiteralLike(p.initializer) &&
          HAS_LETTERS.test(p.initializer.text)
        ) {
          add(p, p.initializer.text, `metadata.${p.name.getText()}`);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return out;
}
