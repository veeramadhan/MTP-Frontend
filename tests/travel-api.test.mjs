import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../src/lib/travel-api.js", import.meta.url), "utf8");
const { groupMtpPackages, loadMtpPackages, mtpDestinationImages } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
const row = { id: "munnar", state: "Kerala", title: "Munnar", image: "https://broken.example/a.jpg" };
test("uses verified local imagery, not API image URLs", () => {
  assert.equal(groupMtpPackages([row]).Kerala[0].image, undefined);
  assert.equal(mtpDestinationImages.Kerala, "/assets/mtp/mtp-kerala-hero.webp");
});
test("deduplicates supported South India packages", () => {
  assert.equal(groupMtpPackages([row, row, { ...row, state: "Delhi" }]).Kerala.length, 1);
});
test("loads the existing travel list", async () => {
  const packages = await loadMtpPackages(async () => Response.json({ places: [row] }));
  assert.equal(packages.Kerala[0].key, "munnar");
});
test("reports service failure and malformed responses", async () => {
  await assert.rejects(() => loadMtpPackages(async () => new Response("", { status: 503 })), /temporarily unavailable/);
  await assert.rejects(() => loadMtpPackages(async () => Response.json({})), /invalid package list/);
});

test("recognizes TamilNadu and preserves the API state for detail links", () => {
  const trip = groupMtpPackages([{ ...row, state: "TamilNadu" }])["Tamil Nadu"][0];
  assert.equal(trip.state, "TamilNadu");
});
