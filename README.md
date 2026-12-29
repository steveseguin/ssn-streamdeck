# Social Stream Ninja for Stream Deck

Control Social Stream Ninja (SSN) chat, overlays, queues, timers, products, and desktop app sources from your Stream Deck.

[Download the plugin](https://github.com/steveseguin/ssn-streamdeck/releases/latest) · [Watch the 2-minute overview](https://cdn.jsdelivr.net/gh/steveseguin/ssn-streamdeck@media/ssn-streamdeck.mp4) · [Setup guide](https://socialstream.ninja/streamdeck/) · [All controls](https://socialstream.ninja/streamdeck/guide.html)

![Example command keys with their titles](docs/images/command-preview.png)

## Get started

Requires Stream Deck 6.9 or newer on Windows 10+ or macOS 12+, and the Social Stream Ninja desktop app or Chrome extension.

1. Download and open the **`.streamDeckPlugin`** file from the latest release.
2. Keep Social Stream Ninja running. Copy your session ID from **Stream Deck Setup** in the desktop app, or **Settings** in the extension.
3. Select a key in the [starter profile](#starter-profiles) or drag **Setup** onto a key. Open **Setup and connection** and paste your session ID or full overlay URL. Leave the connection mode on **Peer-to-peer**.
4. Choose **Test Connection**. Look for **Connection verified** in the app.
5. Try a preset or add a **Preset Command** key and choose a command. Keep its destination open, such as your dock for queue controls or the Credits page for credits.

All SSN actions and profiles share one connection. Keep your session ID and password private.

## Starter profiles

Select your device in the Stream Deck app and choose its Social Stream Ninja profile. If it's missing, download and open the matching file below, then choose the device for import.

[Stream Deck / MK.2](https://raw.githubusercontent.com/steveseguin/ssn-streamdeck/main/plugin/profiles/Social%20Stream%20Ninja.streamDeckProfile) · [Mini](https://raw.githubusercontent.com/steveseguin/ssn-streamdeck/main/plugin/profiles/Social%20Stream%20Ninja%20Mini.streamDeckProfile) · [Neo](https://raw.githubusercontent.com/steveseguin/ssn-streamdeck/main/plugin/profiles/Social%20Stream%20Ninja%20Neo.streamDeckProfile) · [XL](https://raw.githubusercontent.com/steveseguin/ssn-streamdeck/main/plugin/profiles/Social%20Stream%20Ninja%20XL.streamDeckProfile) · [+](https://raw.githubusercontent.com/steveseguin/ssn-streamdeck/main/plugin/profiles/Social%20Stream%20Ninja%20Plus.streamDeckProfile) · [+ XL](https://raw.githubusercontent.com/steveseguin/ssn-streamdeck/main/plugin/profiles/Social%20Stream%20Ninja%20Plus%20XL.streamDeckProfile) · [Pedal](https://raw.githubusercontent.com/steveseguin/ssn-streamdeck/main/plugin/profiles/Social%20Stream%20Ninja%20Pedal.streamDeckProfile) · [Mobile](https://raw.githubusercontent.com/steveseguin/ssn-streamdeck/main/plugin/profiles/Social%20Stream%20Ninja%20Mobile.streamDeckProfile) · [Virtual](https://raw.githubusercontent.com/steveseguin/ssn-streamdeck/main/plugin/profiles/Social%20Stream%20Ninja%20Virtual.streamDeckProfile) · [Galleon 100 SD](https://raw.githubusercontent.com/steveseguin/ssn-streamdeck/main/plugin/profiles/Social%20Stream%20Ninja%20Galleon%20100%20SD.streamDeckProfile)

- **Mobile and Virtual** need a grid at least 3 keys wide and 2 high.
- **Pedal** uses Next Pinned on the left, Next in Queue in the center and Clear Overlay on the right. Select any pedal in the app to set up the connection.

## Choose your controls

| Action | Use it to |
| --- | --- |
| **Setup** | Configure the shared connection and check its status. |
| **Preset Command** | Choose a command, fill in any required settings, and preview its key title. |
| **Custom Command** | Send a custom API command for an advanced workflow. |
| **Timer Dial** | Turn to adjust the timer. Press to start or pause. |
| **Chat Review** | Turn to browse chat. Press to pin a message. Use **Next Pinned** or tap the touch strip to feature the next pinned message. |

For desktop source controls, choose a source by name. Stopped sources stay in the list so you can start them again. **Set mute** offers Mute / Unmute; **Set visibility** offers Show / Hide. Visibility controls the source window in the desktop app.

![Source settings with a named source, mute action, and key preview](docs/images/property-inspector-preview.png)

Use **Refresh sources** after changing sources in the desktop app. If a saved source is unavailable, its value stays saved until you choose another. **Edit ID or JSON** opens the advanced value field.

## More ways to use it

- For larger timer steps, hold the dial while turning. On Stream Deck + and + XL, hold the touch strip above it to reset.
- **Event Flow:** save and enable a flow with a **Run from Stream Deck / API** trigger. Choose **Run workflow**, refresh workflows, and select it. [Workflow guide](https://socialstream.ninja/beta/docs/streamdeck-event-flow.html).
- **Breaks:** choose a Breaks display preset to show/hide the board or move/clear its highlight. Create the break in SSN first. These keys use the shared connection and leave buyer, stock and payment records in the private workspace. [Breaks guide](https://socialstream.ninja/docs/breaks.html#shortcuts).
- **Products:** save and enable products in Social Stream Ninja, then use Show product, Next product, Hide products, or Resume products. Product state shows the selected, hidden, or scheduled state in SSN; it does not indicate OBS scene visibility. [Product guide](https://socialstream.ninja/docs/product-controls.html).
- **WebSocket mode:** enable the matching remote API control in Social Stream Ninja before selecting WebSocket in the plugin. For Chat Review, also enable **Send chat messages to API server**. The default connection needs no channel changes.

## Need help?

Open **Help and diagnostics** on the selected action. If a command is unavailable, update both Social Stream Ninja and the plugin, then test the connection again. See the [controls and troubleshooting guide](https://socialstream.ninja/streamdeck/guide.html), or [report a problem](https://github.com/steveseguin/ssn-streamdeck/issues) with the command and its error. Do not include private session IDs or passwords.

## Build from source

Requires Node.js 20.5.1 or newer.

```sh
cd plugin
npm install
npm run check
npm run build
```

The bundle is written to `plugin/ninja.socialstream.streamdeck.sdPlugin/`. Use `npm run build:release` to include both Windows and macOS P2P runtimes. See the [remote-control API reference](docs/remote-control-api.md) for command details.

## Prepare a signed release

Pushes to `main` run checks on Linux, Windows and macOS. Releases require an explicit review.

1. Once the checks pass, run [Build and sign Windows](https://github.com/steveseguin/ssn-streamdeck/actions/workflows/windows-sign.yml) with a new `build_number`. It becomes the fourth component of the plugin version. A blank build number creates a development package.
2. Review the commit and packaged version before approving signing. Wait for both native verification jobs to pass.
3. Run [Prepare signed Windows release](https://github.com/steveseguin/ssn-streamdeck/actions/workflows/windows-release.yml) with the signing run ID. Leave the draft ID blank for a rehearsal. Review the package and checksum hashes.
4. To attach that package to an existing unpublished draft, set its target to the exact signed commit. Run the same workflow with the numeric draft ID and matching tag, such as `v0.2.6.27`. Approve the separate upload request. Existing downloads cannot be replaced. Verify the draft in Stream Deck before publishing manually.

Licensed under [GPL-3.0](LICENSE).
