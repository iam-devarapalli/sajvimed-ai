import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { guard, search } from "./logic";
import { parseTopic, findTopic } from "./topics";
const records: unknown = JSON.parse(readFileSync("dist/topics.json", "utf8"));
assert.ok(Array.isArray(records));
const topics = records.map(parseTopic);
test("Emergency prompt", () => assert.match(guard("chest pain") ?? "", /112/));
test("Medication prompt", () =>
  assert.match(guard("insulin dose") ?? "", /clinician/));
test("General question", () =>
  assert.equal(guard("What does HbA1c measure?"), undefined));
test("Paragraph numbers", () =>
  assert.equal(search("insulin", "First\n\nInsulin.")[0]?.i, 2));
test("No matching words", () =>
  assert.deepEqual(search("nothing", "First"), []));
test("Best three passages", () =>
  assert.deepEqual(
    search("blood sugar", "blood\n\nsugar\n\nblood sugar\n\nsugar").map(
      (p) => p.i,
    ),
    [3, 1, 2],
  ));
test("All topic aliases", () => {
  for (const t of topics)
    for (const alias of t[1])
      assert.equal(findTopic(alias.toUpperCase() + "?", topics)?.[0], t[0]);
});
test("Unknown topic", () =>
  assert.equal(findTopic("walkingstick", topics), undefined));
test("Reject malformed data", () => {
  assert.throws(() => parseTopic({}));
  assert.throws(() => parseTopic(["A", ["a"], "B", "C", "file:///tmp"]));
});
