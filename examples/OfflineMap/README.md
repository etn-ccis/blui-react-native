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

## Mobile native implementation flow

The JavaScript component keeps PMTiles metadata and map rendering separate. It uses a small native bridge to resolve each source and read only the 127-byte PMTiles header; MapLibre Native then performs direct range or file reads as tiles are needed.

```mermaid
flowchart TD
    A[Start OfflineMap] --> B[Validate archiveSource]
    B --> C[prepareArchiveSource]
    C --> D[Call native OfflineArchiveInfo]

    D --> E{Source type}
    E -->|File| F[Open local file URL]
    E -->|Bundled| G[Android: filesDir or assets<br/>iOS: Documents or app bundle]
    E -->|Document| H[Android: content descriptor<br/>iOS: security-scoped file]
    E -->|HTTP or HTTPS| I[Request Range bytes=0-126]

    F --> J[Read 127-byte header]
    G --> J
    H --> J
    I --> K{206, exact range, identity encoding}
    K -->|Valid| J
    K -->|Invalid| L[Reject with actionable range error]

    J --> M[Return base64 header + native URL]
    M --> N[Parse PMTiles v3 metadata in JavaScript]
    N --> O[Prepare glyph directory]
    O --> P[Build vector or raster MapLibre style]
    P --> Q[Render archive with pmtiles:// URL]
    Q --> R[MapLibre requests individual ranges or tiles]

    R --> S{Source or component changes}
    S -->|Yes| T[Cancel request and release descriptor/session]
    T --> C
    S -->|No| U[Continue rendering and panning]
```

### Lifecycle and platform responsibilities

- **React Native:** validates source keys, starts native preparation, parses PMTiles metadata, prepares glyphs, creates the map style, and cancels or replaces sources when props change.
- **Android:** resolves private files and assets, persists an open `content://` descriptor, converts it to a process-local file URL for MapLibre, and performs range HTTP requests with cancellation.
- **iOS:** resolves app documents and bundle assets, maintains security-scoped access, and uses `NSURLSession` to validate a 127-byte range response.
- **MapLibre Native:** receives `pmtiles://` URLs and reads tile data directly; it does not receive the complete archive as JavaScript data.

## Extra implementation effort compared with a conventional remote map

This table summarizes the additional work required for the current native offline-map POC. It compares the POC with the effort of a normal MapLibre implementation that loads a remote style and online tile source.

| Area | Conventional remote map | Offline native POC effort | Incremental work added |
| --- | --- | --- | --- |
| Tile source | One HTTPS tile or style URL | File, bundled asset, Android document, or range-enabled HTTPS PMTiles URL | Source union, validation, native URI resolution, and stable source keys |
| Native integration | SDK dependency only | Custom Android and iOS native modules | Bridge registration, module lifecycle, promises, cancellation, and platform resource handling |
| Initial archive read | Style metadata loaded by MapLibre | Read exactly 127 bytes and return PMTiles v3 metadata | Native range/file reads, base64 transfer, and JavaScript metadata parsing |
| HTTP range support | Standard tile requests | Header-range probe plus strict 206, `Content-Range`, and encoding checks | Range request validation and explicit unsupported-server errors; no full-download fallback |
| Android documents | Not usually required | Granted `content://` document providers may remain open across the MapLibre session | Seekability check, descriptor ownership, process-local file URL, permission documentation, and cleanup |
| iOS external files | Not usually required | Security-scoped file access and app documents/app-bundle resolution | Security scope acquisition/release and restoration of caller-provided external bookmarks |
| Bundled/off-device data | App assets are usually images or JSON | PMTiles may be private storage, Android asset, iOS bundle, or iOS document | Platform-specific lookup and copy strategy only where bundling requires it |
| Map style | Remote style or a small local style | Locally generated vector or raster style, including 31 BLUI light/dark layers | Style abstraction, metadata zoom bounds, schema mapping, glyphs, labels, and raster fallback |
| Fonts and glyphs | Native SDK or remote glyph URL | Local Open Sans/Noto Devanagari glyph stacks | Glyph assembly, licensing/assets, font fallback, and platform file URL generation |
| Source switching | Reconfigure or replace a map source | Cancel the old native operation and close its file, document, socket, or session | Request identifiers, active-instance guards, cleanup in React effects, and native invalidation |
| Network behavior | Network availability generally assumed | Local sources work offline; remote sources require range support and reachability | `NetworkManager` handling for ADB/local files and clear validation of HTTP/TLS/cleartext policies |
| Errors | SDK/network error callbacks | Source-specific URI, range, document, archive, tile, and lifecycle failures | Actionable native errors and React loading/error states |
| Build and distribution | JavaScript package and SDK install | Native modules require a native rebuild and platform configuration | Android/iOS source changes, auto-link verification, app rebuild, ATS/network security, and permissions |
| Validation | Online device/emulator tests | Same plus range fixtures, malformed archives, canceled reads, source switching, and loss of network/filesystem access | Platform matrix for file, document, bundled, remote, raster, MVT, and unsupported MLT data |

### Effort outcome

The conventional implementation primarily assembles SDK configuration and remote resources. The POC adds native source abstraction, PMTiles range handling, local resource lifecycle, platform permissions, and stricter format validation. A reusable package would also need cache management, downloads/import, telemetry, broader format support, Expo decisions, and automated native test coverage beyond the POC scope.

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

### Using a tile already on the device

Set `src/offline/devArchive.json` to the archive filename and use:

```tsx
<OfflineMap archiveSource={{ type: 'bundled', filename: 'pune.pmtiles' }} />
```

The native helper reads the archive without JavaScript, HTTP, localhost, ADB reverse, or
a laptop server. On Android it checks app-private storage at
`offline-map/<filename>` and then packaged Android assets at `offline-map/<filename>`.
On iOS it checks `Documents/offline-map/<filename>` and then the app bundle subdirectory
`offline-map`. No network connection is used.

Place or package `pune.pmtiles` in the matching platform location, then rebuild only if the
archive was added to packaged app assets or the iOS app bundle. App-private and external
file sources remain available through `archiveSource={{ type: 'file', path: ... }}`.

### Future offline-map library tasks

For a reusable library, implement and test at least:

1. Package API and platform adapters (file, HTTP(S), Android `content://`, iOS security-scoped files).
2. Native PMTiles modules for Android and iOS with consistent cancellation, range, timeout, and error contracts.
3. Source resolver: ordered candidates, emulator aliases, ADB, LAN discovery, HTTPS, redirects, and offline fallback.
4. Range HTTP validation (206, exact/compatible `Content-Range`, identity encoding, size limits, redirects, DNS/TLS).
5. PMTiles v3 parsing and explicit support matrix for MVT, raster, MLT, compression, tilesets, bounds, zoom, and attribution.
6. Cache policy and storage: bounded disk cache, ETags, integrity/partial downloads, eviction, migration, and cache reset.
7. Optional bundled/downloaded archive management: import, copy, rename, manifest, checksum, progress, resume, and removal.
8. Native resource lifecycle: close descriptors, sockets, sessions, workers, and file handles; source replacement and app backgrounding.
9. Glyph and sprite managers: packed assets, scripts, font stacks, licensing, custom glyph directories, and sprite variants.
10. Style abstraction: OpenMapTiles/MVT and raster presets, custom style injection, theme mapping, and schema compatibility checks.
11. Logging, diagnostics, and developer UI: server reachability, source URL, range support, PMTiles metadata, cache stats, and actionable errors.
12. Security and privacy: cleartext opt-in, certificate and host policy, pinned hosts if needed, document permission persistence, and data cleanup.
13. React lifecycle and TypeScript API: stable source keys, SSR/strict-mode safety, controlled camera, retry, loading/error states, accessibility.
14. Automated tests on Android/iOS simulators and physical devices, plus range-server fixtures, malformed archives, network loss, and source switching.
15. Distribution: package boundaries, native auto-linking, Expo support decision, changelog, semver, example app, and migration guide.
