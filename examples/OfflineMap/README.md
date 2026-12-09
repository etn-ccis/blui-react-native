This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

## Offline map status

`OfflineMap` accepts a file, HTTP(S) URL, or document URI through `archiveSource`.
The existing absolute on-device `archivePath` prop remains supported; pass one prop, not both.
Its initial view uses the archive bounds, and changing the source replaces the native map
and releases the old source. Vector MVT archives
use a light OpenMapTiles style by default; PNG, JPEG, WebP, and AVIF archives use a raster
style (image format support depends on the native platform). PMTiles MLT and unknown tile
types are not supported. The archive's source zoom range and attribution come from its metadata.

The offline vector style now reuses all 31 layers of the reference BLUI light/dark themes,
including their colors, zoom-dependent paint, road/bridge/tunnel styling, boundaries, and
label layouts. Pass `theme="dark"` for the dark map and controls; light is the default.
Mapbox Streets layer names and filters are translated to OpenMapTiles. Feature classes and
label ranks differ between the datasets, so placement/density cannot be identical.
OpenMapTiles grass, woods, and farmland use the reference land-use fill, not the white
Mapbox man-made `structure` fill, and render beneath the other map features.
Labels retain the reference's Open Sans Regular, Italic, Bold, and SemiBold faces.
Devanagari is supplied by Noto Sans Devanagari composited into each offline glyph stack;
the unavailable Arial fallback is omitted.
The adapter preserves `sizerank`/`symbolrank` when present; OpenMapTiles `rank` is used
for label visibility, not substituted for those size ranks. Without Mapbox size ranks,
POIs and natural features use size rank 13, and airports use 9 (the reference's 12px tier).
Place labels use class-based symbol-rank fallbacks: city/town 9, village 12, hamlet 15,
state/province 7, country 5, and other classes 15. These select existing reference size
tiers, not a global font-size multiplier; they are approximations, not recovered Mapbox ranks.
Mapbox sprite icons and fog/globe settings are not copied because the native offline
configuration does not provide those resources/features. The original theme JSON remains unchanged.

```tsx
<OfflineMap archivePath={`${RNFS.DocumentDirectoryPath}/offline-map/my-map.pmtiles`} />
<OfflineMap archiveSource={{ type: 'file', path: accessibleAbsolutePath }} />
<OfflineMap archiveSource={{ type: 'url', url: 'https://example.com/world.pmtiles' }} />
<OfflineMap archiveSource={{ type: 'document', uri: selectedDocumentUri }} />
```

### Direct archive access

MapLibre Native reads tiles directly from `pmtiles://https://...` or `pmtiles://file://...`
source URLs. There is no JavaScript PMTiles decoder, custom tile server, or general-purpose
range reader. A small native helper reads only the 127-byte header to preserve automatic
raster detection and initial camera bounds. MapLibre handles the remaining archive reads,
caching, and tile-request cancellation. No archive is copied into app storage or loaded
completely into JavaScript memory.

- **File:** the path must be readable by the app; it can point to existing accessible storage.
- **URL:** use an existing range-enabled HTTP(S) host, just like the web example.
  The header check requires an uncompressed HTTP 206 response with matching `Content-Range`;
  there is no full-download fallback. HTTPS is recommended. HTTP access is subject to Android network
  security configuration and iOS App Transport Security.
- **Document:** Android accepts a granted `content://` URI from a seekable document provider,
  including supported external-storage providers, or `file://`. The caller must obtain read
  permission from the document picker and persist the grant if it should survive app restarts.
  The helper keeps the granted descriptor open and exposes a process-local file URL to
  MapLibre. The provider must expose a standalone seekable file; non-seekable providers are
  rejected rather than copied. iOS accepts accessible `file://`
  document URLs and holds security-scoped access until the map is removed; the caller must restore external
  document access/bookmarks when required.

Local files/documents work disconnected if their bytes are available locally. URLs require
a reachable server (internet or a local connection); a laptop file cannot be accessed by a
disconnected phone. Large archives do not require equivalent app-private storage when served
by URL or read directly from accessible external storage.

Rebuild the native app once after these changes; Metro reload alone cannot install the
`OfflineArchiveInfo` module.

### Running the laptop-archive example

`App.tsx` uses a laptop URL, so the India archive is not copied to the emulator.
If the archive is already hosted by your web development server or another range-enabled host,
pass that URL directly; `serve:archive` is not required by the map component.
For a file that is only on the laptop, this optional development server is provided:

```sh
npm run serve:archive -- public/maps/india.pmtiles
# In another terminal for Android:
adb reverse tcp:8082 tcp:8082
```

It serves only the specified filename, here `/india.pmtiles`, at port 8082 and requires range requests.
Android uses `http://127.0.0.1:8082/india.pmtiles` through the ADB tunnel (no Wi-Fi/internet needed
while the laptop remains connected); the iOS simulator uses
`http://localhost:8082/india.pmtiles`. To display another archive, restart the server with
its path and change the URL in `archiveSource` to match its filename. Responses are marked
`no-store`; reusing a URL for different archives can mix old cached ranges with new data.
Alternatively, change `archiveSource` to another URL/file/document.
For a physical Android device, the same USB/ADB tunnel works. For network access without ADB,
explicitly bind to a reachable interface using the third argument,
for example `npm run serve:archive -- /path/to/world.pmtiles 8082 0.0.0.0`, and use the
laptop's reachable address in the prop. This server has no authentication; expose it only
on a trusted development network. This URL-based example requires the laptop connection.
For completely offline operation, pass a local file/document source instead.

For a different vector schema or a custom raster style, pass `createStyle`, a function receiving
`{ archiveUrl, glyphUrl, header }` and returning a MapLibre style. Set the source's
`url: archiveUrl`, not `tiles: [tileUrl]`; this replaces the old tile-server callback contract.
The header contains format, zoom, bounds, and center information. Native PMTiles handles
archive metadata/attribution internally. `rasterTileSize` defaults to 256, and `initialViewState`
can override the archive bounds. Optional `pins` and `getSearchResults` props supply application
data; the example in `App.tsx` provides its own sample plants.

`src/components` contains React Native controls for search, zoom, fullscreen, location, pins,
and clusters. The sample searches the two bundled, approximate plant locations, not all map
features. The native renderer reads PMTiles directly.
The default glyph pack is included in `assets/glyphs.json` and automatically bundled by Metro
for Android and iOS. On first use it automatically writes the bundled PBFs into a local glyph
directory, then uses a `file://` glyph URL. A content-version marker avoids rewriting them on
subsequent launches; incomplete/failed provisioning is retried. No manual glyph copying,
font downloads, or localhost glyph server is needed. The same pack is reused for every archive
passed via `archiveSource` or `archivePath`; the archive must be accessible from its chosen source.
Raster tiles do not require glyphs. A standalone build includes the pack, so labels work on
first launch without internet; a debug build still needs Metro to load its JavaScript.
On Android, `OfflineMap` calls `NetworkManager.setConnected(true)` so local/ADB-hosted URL
sources are not blocked just because Android reports no internet.

### Regenerating the bundled glyph pack

The checked-in pack contains 256 BMP ranges for each of Open Sans Regular, Italic,
Bold, and SemiBold, with Latin, Greek, Cyrillic, and Devanagari coverage. It does not
provide every writing system or supplementary-plane character. For additional scripts,
regenerate with suitable redistributable fallback fonts, or supply `glyphDirectory`.

To regenerate, obtain the four static Open Sans TTFs from
[Open Sans](https://github.com/googlefonts/opensans/tree/main/fonts/ttf) and the
[Noto Sans Devanagari TTF](https://github.com/google/fonts/tree/main/ofl/notosansdevanagari).
Set `FONT_DIRECTORY`, `DEVANAGARI_FONT`, `OPEN_SANS_LICENSE`, and `NOTO_LICENSE` to
their local paths. Include the fonts' original copyright/license notices:

```sh
npm run generate:glyphs -- /tmp/offlinemap-glyphs "$FONT_DIRECTORY/OpenSans-Regular.ttf" "$DEVANAGARI_FONT"
npm run generate:glyphs -- "/tmp/offlinemap-glyphs/Open Sans Italic" "$FONT_DIRECTORY/OpenSans-Italic.ttf" "$DEVANAGARI_FONT"
npm run generate:glyphs -- "/tmp/offlinemap-glyphs/Open Sans Bold" "$FONT_DIRECTORY/OpenSans-Bold.ttf" "$DEVANAGARI_FONT"
npm run generate:glyphs -- "/tmp/offlinemap-glyphs/Open Sans SemiBold" "$FONT_DIRECTORY/OpenSans-SemiBold.ttf" "$DEVANAGARI_FONT"
npm run bundle:glyphs -- /tmp/offlinemap-glyphs assets/glyphs.json "$OPEN_SANS_LICENSE" "$NOTO_LICENSE"
```

The packer rejects missing or empty PBF files and embeds the supplied license notices.
Ranges not covered by the supplied fonts remain empty. Regeneration is a development-time
operation, not part of app startup. Reload Metro or rebuild the standalone app after updating
the pack; its content version triggers automatic local provisioning.

For local-file sources, provide an existing app-accessible PMTiles path. Transferring an
archive from the laptop is optional, not part of rendering; URL/document sources avoid that
step. The sample plant locations lie outside the Pune archive and need a larger archive
for map detail. Rebuild the native app after installing its dependencies.

The optional `glyphDirectory` prop overrides the bundled pack with device-local glyph files.
All stacks, including Open Sans Regular, must use a subdirectory named for the exact font
stack, e.g. `Open Sans Regular/0-255.pbf`, following the native
`{fontstack}/{range}.pbf` layout. This replaces the previous server's flat Regular directory.
Explicit overrides do not silently fall back to
bundled fonts. A custom style can use the bundled Open Sans faces and supplied `glyphUrl`;
other fonts require a custom glyph directory. Custom vector schemas still require `createStyle`,
and sprites, if used, must also be supplied locally.
The map is a proof of concept: fullscreen hides the status bar, and location
requires device permission. Plant coordinates are approximate and must not be used operationally.

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

Use a maintained Ruby (3.1 or newer) rather than macOS system Ruby. On Apple Silicon
with Homebrew Ruby installed, set the following in the terminal used for the commands below:

```sh
export PATH="/opt/homebrew/opt/ruby/bin:$PATH"
export SDKROOT="$(xcrun --sdk macosx --show-sdk-path)"
ruby -v
bundle --version
```

The explicit SDK selects the macOS SDK from the active Xcode installation when
Command Line Tools and Xcode SDK versions differ.

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
cd ios
bundle exec pod install
cd ..
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
