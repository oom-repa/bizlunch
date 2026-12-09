import assert from "node:assert/strict";
import { test } from "node:test";
import { formatIssue, isKind, sendToGitHub } from "../lib/feedback.ts";

test("issue má typ a začátek zprávy v názvu a kontext v těle", () => {
  const { title, body } = formatIssue({
    kind: "bug",
    message: "Nejde schválit žádost\nklikám a nic",
    who: "Jana",
    source: "jana",
    pageUrl: "https://example.cz/obed/1",
    role: "uživatel",
    viewport: "390×844",
    lastError: "TypeError: x is undefined",
  });
  assert.equal(title, "[bizlunch] Chyba: Nejde schválit žádost");
  assert.match(body, /\| Kdo \| Jana \|/);
  assert.match(body, /\| Odkaz od \(\?od=\) \| jana \|/);
  assert.match(body, /TypeError: x is undefined/);
  assert.doesNotMatch(body, /Verze/); // prázdná pole se vynechají
});

test("dlouhý název se zkrátí", () => {
  const { title } = formatIssue({ kind: "idea", message: "a".repeat(200) });
  assert.ok(title.length < 100);
});

test("typy zpětné vazby", () => {
  assert.equal(isKind("impression"), true);
  assert.equal(isKind("spam"), false);
});

test("bez tokenu se na GitHub nic neposílá", async () => {
  assert.equal(await sendToGitHub({ kind: "bug", message: "x" }, {}), "");
});
