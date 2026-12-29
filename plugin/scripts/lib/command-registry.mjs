import { build } from "esbuild";

// Use the plugin's TypeScript presets in the Node 20 build scripts.
const compiled = await build({
	entryPoints: ["src/api/command-registry.ts"],
	bundle: true,
	write: false,
	platform: "node",
	format: "esm",
	logLevel: "silent"
});
export const { COMMANDS, getCommandDefinition, getCommandKeyTitle } = await import(
	"data:text/javascript;base64," + Buffer.from(compiled.outputFiles[0].contents).toString("base64")
);
