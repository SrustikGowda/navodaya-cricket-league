import assert from "node:assert/strict";
import { test } from "node:test";
import { batchChoices, BATCH_YEARS, FIRST_BATCH_ADMISSION, parseBatchChoice } from "../lib/batches";

test("the Batch list runs from 1986-1993 to the batch that leaves this year, oldest first, seven years each", () => {
  const list = batchChoices(2026);
  assert.equal(list[0]?.value, "1986-1993");
  assert.equal(list.at(-1)?.value, "2019-2026");
  assert.equal(list.length, 2019 - FIRST_BATCH_ADMISSION + 1);
  for (const [index, choice] of list.entries()) {
    assert.equal(choice.leaving - choice.admission, BATCH_YEARS);
    assert.equal(choice.admission, FIRST_BATCH_ADMISSION + index);
    assert.equal(choice.label, choice.value);
  }
  assert.ok(list.some((choice) => choice.value === "2004-2011"), "4s-11's batch is there");
  assert.ok(list.some((choice) => choice.value === "2005-2012"), "and the organizing batch");
  assert.equal(new Set(list.map((c) => c.value)).size, list.length);
});

test("the list grows by one batch a year and never lists a batch that has not left yet", () => {
  assert.equal(batchChoices(2027).at(-1)?.value, "2020-2027");
  assert.equal(batchChoices(2026).length + 1, batchChoices(2027).length);
  assert.deepEqual(batchChoices(1992), [], "nothing before the first batch has left");
  assert.equal(batchChoices(1993).length, 1);
});

test("a choice is read back as its two years, and anything else is not a batch", () => {
  assert.deepEqual(parseBatchChoice("2004-2011"), { admission: 2004, leaving: 2011 });
  assert.deepEqual(parseBatchChoice(" 1986-1993 "), { admission: 1986, leaving: 1993 });
  for (const bad of ["", "other", "2004", "2004-11", "04-2011", "2004–2011", "2004-2011-2012", "abcd-efgh"]) assert.equal(parseBatchChoice(bad), null, bad);
});
