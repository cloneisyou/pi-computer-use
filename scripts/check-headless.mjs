import assert from "node:assert/strict";

import { createHeadlessComputerUse } from "../src/headless.mjs";

const calls = [];
const runtime = createHeadlessComputerUse({
	client: {
		observe: async (request) => {
			calls.push(["observe", request]);
			return { app: request.app, screenshot: null, text: "ready" };
		},
		execute: async (request) => {
			calls.push(["execute", request]);
			return { outcome: "worked", provider: "prime-optimus" };
		},
		close: async () => calls.push(["close"]),
	},
});

assert.equal(runtime.provider, "prime-optimus");
assert.equal((await runtime.observe({ app: "TextEdit" })).text, "ready");
assert.equal(
	(
		await runtime.execute({
			action: "keyChord",
			app: "TextEdit",
			key: "a",
			modifiers: ["command", "shift"],
		})
	).outcome,
	"worked",
);
await runtime.execute({
	action: "click",
	app: "TextEdit",
	x: 120,
	y: 240,
	click_count: 1,
});
await runtime.close();

assert.deepEqual(calls, [
	["observe", { app: "TextEdit", disableDiff: undefined }],
	[
		"execute",
		{ action: "pressKey", app: "TextEdit", key: "super+shift+a" },
	],
	[
		"execute",
		{
			action: "click",
			app: "TextEdit",
			x: 120,
			y: 240,
			click_count: 1,
		},
	],
	["close"],
]);

await assert.rejects(
	runtime.execute({ action: "launch", app: "TextEdit" }),
	/Unsupported computer-use action/,
);

console.log("Headless execution verification passed");
