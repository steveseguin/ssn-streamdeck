// Exercise the native module from the extracted plugin with two peers on this machine.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const root = resolve(process.argv[2]);
assert.equal(process.arch, process.argv[3]);
const packaged = createRequire(join(root, "manifest.json"));
const rtc = packaged("node-datachannel");
const binary = join(root, "node_modules", "@node-datachannel", `win32-${process.arch}-msvc`, "node_datachannel.node");
assert.ok(packaged.cache[binary], "Expected the packaged Windows native module");

const sender = new rtc.PeerConnection("sender", { iceServers: [] });
const receiver = new rtc.PeerConnection("receiver", { iceServers: [] });
let outgoing, incoming, timer;
try {
	for (const [local, remote] of [[sender, receiver], [receiver, sender]]) {
		local.onLocalDescription((sdp, type) => remote.setRemoteDescription(sdp, type));
		local.onLocalCandidate((candidate, mid) => remote.addRemoteCandidate(candidate, mid));
	}
	const reply = await new Promise((resolve, reject) => {
		timer = setTimeout(() => reject(new Error("Data channel timed out")), 15000);
		receiver.onDataChannel(channel => {
			incoming = channel;
			channel.onMessage(message => channel.sendMessage("received " + message));
		});
		outgoing = sender.createDataChannel("streamdeck");
		outgoing.onMessage(resolve);
		outgoing.onOpen(() => outgoing.sendMessage("preset"));
	});
	assert.equal(reply, "received preset");
	console.log(`Packaged ${process.arch} native data channel sent and received a message`);
} finally {
	clearTimeout(timer);
	outgoing?.close();
	incoming?.close();
	sender.close();
	receiver.close();
	rtc.cleanup();
}
