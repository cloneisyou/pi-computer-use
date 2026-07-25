import * as primeOptimus from "prime-optimus";

const SUPPORTED_ACTIONS = new Set([
	"click",
	"drag",
	"keyChord",
	"pressKey",
	"scroll",
	"secondaryAction",
	"selectText",
	"setValue",
	"typeText",
]);

/**
 * Creates the process-local computer-use execution layer without registering
 * Pi tools, commands, lifecycle hooks, or UI. Prime and other native hosts use
 * this entry point through a small IPC sidecar.
 */
export function createHeadlessComputerUse(options = {}) {
	const provider = options.provider ?? "prime-optimus";
	if (provider !== "prime-optimus") {
		throw new TypeError(`Unsupported computer-use provider: ${String(provider)}`);
	}

	const execution =
		options.client ?? createPrimeOptimusExecutionProvider(options.providerOptions);

	return Object.freeze({
		provider,

		async observe(request) {
			assertRequest(request);
			return await execution.observe({
				app: request.app,
				disableDiff: request.disableDiff ?? request.disable_diff,
			});
		},

		async execute(request) {
			assertRequest(request);
			if (!SUPPORTED_ACTIONS.has(request.action)) {
				throw new TypeError(`Unsupported computer-use action: ${String(request.action)}`);
			}

			const normalized = normalizeExecutionRequest(request);
			return await execution.execute(normalized);
		},

		async close() {
			await execution.close();
		},
	});
}

function createPrimeOptimusExecutionProvider(options) {
	if (typeof primeOptimus.create_execution_client === "function") {
		return primeOptimus.create_execution_client(options);
	}

	// prime-optimus 0.1.0 shipped the complete native action surface before it
	// added the provider-neutral execution factory. Keep the adapter compatible
	// with that release so this package can be merged before both repositories
	// publish their next versions.
	const client = primeOptimus.create_client(options);
	return {
		observe: (request) => client.get_app_state(request),
		async execute(request) {
			switch (request.action) {
				case "click":
					await client.click(request);
					break;
				case "drag":
					await client.drag(request);
					break;
				case "pressKey":
					await client.press_key(request);
					break;
				case "scroll":
					await client.scroll(request);
					break;
				case "secondaryAction":
					await client.perform_secondary_action(request);
					break;
				case "selectText":
					await client.select_text(request);
					break;
				case "setValue":
					await client.set_value(request);
					break;
				case "typeText":
					await client.type_text(request);
					break;
				default:
					throw new TypeError(
						`Unsupported prime-optimus action: ${String(request.action)}`,
					);
			}
			return { outcome: "worked", provider: "prime-optimus" };
		},
		close: () => client.close(),
	};
}

function normalizeExecutionRequest(request) {
	switch (request.action) {
		case "keyChord":
			return {
				action: "pressKey",
				app: request.app,
				key: keyExpression(request.key, request.modifiers),
			};
		case "pressKey":
			return {
				action: "pressKey",
				app: request.app,
				key: requiredString(request.key, "key"),
			};
		case "secondaryAction":
			return { ...request, action: "secondaryAction" };
		case "selectText":
			return { ...request, action: "selectText" };
		case "setValue":
			return { ...request, action: "setValue" };
		case "typeText":
			return { ...request, action: "typeText" };
		default:
			return { ...request };
	}
}

function keyExpression(key, modifiers = []) {
	const normalizedKey = requiredString(key, "key");
	if (!Array.isArray(modifiers)) {
		throw new TypeError("modifiers must be an array");
	}
	const aliases = {
		command: "super",
		cmd: "super",
		control: "ctrl",
		ctrl: "ctrl",
		option: "alt",
		alt: "alt",
		shift: "shift",
	};
	const result = modifiers.map((modifier) => {
		const normalized = aliases[String(modifier).toLowerCase()];
		if (!normalized) throw new TypeError(`Unsupported key modifier: ${String(modifier)}`);
		return normalized;
	});
	result.push(normalizedKey);
	return result.join("+");
}

function assertRequest(request) {
	if (request === null || typeof request !== "object" || Array.isArray(request)) {
		throw new TypeError("request must be an object");
	}
	requiredString(request.app, "app");
}

function requiredString(value, name) {
	if (typeof value !== "string" || value.length === 0) {
		throw new TypeError(`${name} must be a non-empty string`);
	}
	return value;
}
