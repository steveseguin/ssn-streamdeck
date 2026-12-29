import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { getCommandDefinition } from "./lib/command-registry.mjs";

const pluginRoot = join(process.cwd(), "ninja.socialstream.streamdeck.sdPlugin");
const profilesRoot = join(pluginRoot, "profiles");
const pluginManifest = JSON.parse(await readFile(join(pluginRoot, "manifest.json"), "utf8"));
const profileIds = new Set();
const actionIds = new Set();
const devices = [
	{ name: "Social Stream Ninja", type: 0, deviceModel: "20GBA9901", columns: 5, rows: 3 },
	{ name: "Social Stream Ninja Mini", type: 1, deviceModel: "20GAI9901", columns: 3, rows: 2 },
	{ name: "Social Stream Ninja XL", type: 2, deviceModel: "20GAT9902", columns: 8, rows: 4 },
	{ name: "Social Stream Ninja Mobile", type: 3, deviceModel: "VSD2/WiFi", columns: 3, rows: 2 },
	{ name: "Social Stream Ninja Pedal", type: 5, deviceModel: "20GBF9901", columns: 3, rows: 1 },
	{ name: "Social Stream Ninja Plus", type: 7, deviceModel: "20GBD9901", columns: 4, rows: 2, dials: 2 },
	{ name: "Social Stream Ninja Neo", type: 9, deviceModel: "20GBJ9901", columns: 4, rows: 2 },
	{ name: "Social Stream Ninja Virtual", type: 11, deviceModel: "UI Stream Deck", columns: 3, rows: 2 },
	{ name: "Social Stream Ninja Galleon 100 SD", type: 12, deviceModel: "GRETSCH", columns: 3, rows: 4, dials: 2 },
	{ name: "Social Stream Ninja Plus XL", type: 13, deviceModel: "20GBX9901", columns: 9, rows: 4, dials: 2 }
];

assert(pluginManifest.Profiles.length === devices.length, "Unexpected number of starter profiles");
for (const device of devices) {
	const entries = pluginManifest.Profiles.filter(profile => profile.DeviceType === device.type);
	assert(entries.length === 1 && entries[0].Name === `profiles/${device.name}`, `${device.name}: incorrect registration`);
	const profile = entries[0];
	assert(profile.AutoInstall && !profile.Readonly && profile.DontAutoSwitchWhenInstalled, `${device.name}: installation settings`);
	await validateProfile(device);
}

// Giveaways is an optional, manually imported layout for the 15-key deck.
await validateProfile({
	name: "Social Stream Ninja Giveaways", deviceModel: "20GBA9901", columns: 5, rows: 3, keys: 7
});
console.log(`Validated ${devices.length} registered profiles and the optional Giveaways profile (${actionIds.size} actions)`);

async function validateProfile(expected) {
	const fileName = `${expected.name}.streamDeckProfile`;
	const entries = readZip(await readFile(join(profilesRoot, fileName)));
	const manifests = new Map(
		Array.from(entries, ([name, data]) => [name, JSON.parse(data.toString("utf8"))])
			.filter(([name]) => name.endsWith("/manifest.json"))
	);
	const rootEntry = Array.from(manifests).find(([name]) => name.split("/").length === 2);
	assert(rootEntry, `${fileName}: missing root manifest`);
	const [rootPath, root] = rootEntry;
	assert(!profileIds.has(rootPath), `${fileName}: duplicate profile ID`);
	profileIds.add(rootPath);
	assert(root.Name === expected.name && root.PreconfiguredName === expected.name, `${fileName}: incorrect name`);
	assert(root.Version === "3.0", `${fileName}: expected profile version 3.0`);
	assert(root.Device?.Model === expected.deviceModel, `${fileName}: unexpected device model`);
	assert(root.Device?.UUID === "", `${fileName}: package must not contain a hardware UUID`);
	assert(root.InstalledByPluginUUID === pluginManifest.UUID, `${fileName}: missing plugin ownership`);
	assert(root.Pages?.Current && root.Pages?.Default, `${fileName}: current/default page metadata missing`);
	assert(Array.isArray(root.Pages?.Pages) && root.Pages.Pages.includes(root.Pages.Current), `${fileName}: current page is not listed`);

	const archiveRoot = rootPath.slice(0, -"/manifest.json".length);
	const page = pageManifest(manifests, archiveRoot, root.Pages.Current);
	pageManifest(manifests, archiveRoot, root.Pages.Default);
	const controllers = { Keypad: expected.keys ?? expected.columns * expected.rows };
	if (expected.dials) controllers.Encoder = expected.dials;
	if (expected.type === 9) controllers.Neo = 0;
	assert(page.Controllers?.length === Object.keys(controllers).length, `${fileName}: unexpected controllers`);
	for (const [type, count] of Object.entries(controllers)) {
		const controller = page.Controllers.find(item => item.Type === type);
		assert(controller && Object.keys(controller.Actions || {}).length === count, `${fileName}: incorrect ${type} layout`);
		const isDial = controller.Type === "Encoder";
		const columns = isDial ? expected.dials : expected.columns;
		const rows = isDial ? 1 : expected.rows;
		const commands = new Set();
		for (const [coordinate, action] of Object.entries(controller.Actions || {})) {
			const [x, y] = coordinate.split(",").map(Number);
			assert(/^[0-9],[0-9]$/.test(coordinate) && x < columns && y < rows, `${fileName}: invalid ${type} position ${coordinate}`);
			assert(action.ActionID && !actionIds.has(action.ActionID), `${fileName}: missing or duplicate action ID`);
			actionIds.add(action.ActionID);
			assert(action.Plugin?.UUID === pluginManifest.UUID, `${fileName}: action plugin UUID mismatch`);
			assert(action.Plugin?.Version === pluginManifest.Version, `${fileName}: action plugin version mismatch`);
			const definition = pluginManifest.Actions.find(item => item.UUID === action.UUID);
			assert(definition?.Controllers.includes(controller.Type), `${fileName}: invalid action at ${coordinate}`);
			if (action.UUID === `${pluginManifest.UUID}.command`) {
				const id = action.Settings?.command;
				assert(id && getCommandDefinition(id).id === id, `${fileName}: invalid command at ${coordinate}`);
				assert(!commands.has(id), `${fileName}: duplicate command ${id}`);
				commands.add(id);
			}
			assert(Array.isArray(action.States) && action.States.length > 0, `${fileName}: action states missing`);
		}
	}
}

function pageManifest(manifests, archiveRoot, pageId) {
	const suffix = `/Profiles/${String(pageId).toUpperCase()}/manifest.json`;
	const entry = Array.from(manifests).find(([name]) => name.toUpperCase() === `${archiveRoot}${suffix}`.toUpperCase());
	assert(entry, `Missing page manifest for ${pageId}`);
	return entry[1];
}

function readZip(buffer) {
	const entries = new Map();
	let offset = 0;
	while (offset + 4 <= buffer.length && buffer.readUInt32LE(offset) === 0x04034b50) {
		const method = buffer.readUInt16LE(offset + 8);
		const compressedSize = buffer.readUInt32LE(offset + 18);
		const nameLength = buffer.readUInt16LE(offset + 26);
		const extraLength = buffer.readUInt16LE(offset + 28);
		const nameStart = offset + 30;
		const dataStart = nameStart + nameLength + extraLength;
		const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
		const name = buffer.subarray(nameStart, nameStart + nameLength).toString("utf8");
		assert(method === 8, `${name}: unsupported ZIP compression method ${method}`);
		entries.set(name, inflateRawSync(compressed));
		offset = dataStart + compressedSize;
	}
	assert(entries.size > 0, "Profile package has no ZIP entries");
	return entries;
}

function assert(condition, message) {
	if (!condition) throw new Error(message);
}
