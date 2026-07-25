import type {
	ActionArgs,
	AppState,
} from "prime-optimus";

export type HeadlessExecutionOutcome = "worked" | "didnt" | "unknown";

export interface HeadlessExecutionProvider {
	observe(request: ObserveRequest): Promise<AppState>;
	execute(
		request: HeadlessExecutionRequest,
	): Promise<{
		outcome: HeadlessExecutionOutcome;
		provider: "prime-optimus";
	}>;
	close(): Promise<void>;
}

export interface HeadlessComputerUseOptions {
	provider?: "prime-optimus";
	providerOptions?: {
		target?: "mac";
		binaryPath?: string;
	};
	/** Test and embedding seam. Ordinary consumers should omit this. */
	client?: HeadlessExecutionProvider;
}

export interface ObserveRequest {
	app: string;
	disableDiff?: boolean;
	disable_diff?: boolean;
}

export type HeadlessExecutionRequest =
	| (ActionArgs & {
			action:
				| "click"
				| "drag"
				| "pressKey"
				| "scroll"
				| "secondaryAction"
				| "selectText"
				| "setValue"
				| "typeText";
	  })
	| {
			action: "keyChord";
			app: string;
			key: string;
			modifiers?: Array<
				"command" | "cmd" | "control" | "ctrl" | "option" | "alt" | "shift"
			>;
	  };

export interface HeadlessComputerUse {
	readonly provider: "prime-optimus";
	observe(request: ObserveRequest): Promise<AppState>;
	execute(
		request: HeadlessExecutionRequest,
	): Promise<{
		outcome: HeadlessExecutionOutcome;
		provider: "prime-optimus";
	}>;
	close(): Promise<void>;
}

export declare function createHeadlessComputerUse(
	options?: HeadlessComputerUseOptions,
): HeadlessComputerUse;
