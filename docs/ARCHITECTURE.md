# Architecture and file format

## Components

- `src/domain.ts`: people, partnerships, validation, migration of older structures, and data changes.
- `src/merge.ts`: deterministic couple and person matching, new IDs, and parent or relationship conflicts. People are not merged by name alone.
- `src/MergeDialog.tsx` and `src/LibraryDialog.tsx`: the merge assistant and the local family-tree library.
- `src/layout.ts`: stable public layout API. `src/layout/` separates geometry, spacing, connection routes, partner slots, generation ranking, arrangement, dynasty boundaries, scene building, ancestor slots and tidying. Implementation modules import their dependencies directly; they do not import the public facade.
- `src/Tree.tsx`: composes the canvas, people, drag/link input and partner accordions. `src/tree/` contains viewport controls, context-menu state and actions, connection rendering and wedding-label geometry.
- `src/App.tsx`: composes the React interface and wires dialog callbacks. `src/useAppController.ts` owns application state, loading, persistence commands, undo/redo and confirmation requests. `src/TreeToolbar.tsx` contains layout selection, search and the collapsible toolbar.
- `src/PersonEditor.tsx`, `NameDialog.tsx`, `Transfer.tsx`, `DeathDialog.tsx`, `DynastyDialog.tsx`, `MarriageDialog.tsx`: independent profile, settings, exchange and relationship dialogs. Callbacks connect their local form state to the application controller.
- `src/Modal.tsx`: shared native-dialog lifecycle and dismissal. Dialogs import it directly rather than importing the application entry component.
- `src/Logo.tsx`, `LanguageScreen.tsx`, `Portrait.tsx`: shared presentation components; portraits do not depend on the interactive tree canvas.
- `src/i18n.ts` handles language selection, substitutions and translation of stored messages. Desktop messages are translated by matching their German text against the catalogs. `src/exampleFamily.ts` localizes the example family. `src/locales/` contains the German, English, Japanese and Korean catalogs. The German catalog defines the shared message keys.
- `src/guide.ts`, `GuidePanel.tsx`, `GuideScenes.tsx`, `GuideSpotlight.tsx`: the guide book, the first hints and the frame around the control each hint points to. Stored hint progress `4` means finished; the calendar hint is stored as `5` and shown before `4`, so that guides finished earlier stay finished.
- `src/calendar.ts`: births, weddings and deaths derived from the family, filters, month occurrences, the next event day, and the one-row-per-person overview with status and years married. It stores nothing of its own.
- `src/CalendarPage.tsx` holds the calendar page's state and export. `src/calendarViews.tsx` holds its presentational parts, which the guide also renders as pictures.
- `src/ics.ts`: iCalendar (RFC 5545) output with yearly all-day events, escaping, 75-byte line folding, stable event IDs, a start no earlier than 1900 and last-day-of-February recurrence for 29 February.
- `src/PdfJob.tsx`, `poster.ts`: render a PDF of the open tree. `src/saveFile.ts` saves PDF and calendar files, through the native `save_file` command or as a browser download. `src/pdfAttach.ts` embeds an unencrypted family snapshot when the export option is selected, without the original portrait or dynasty image files.
- `src/storage.ts`: native Tauri calls, and a separate IndexedDB preview for browser checks.
- `src-tauri/src/lib.rs`: validation again at the trust boundary, SQLite, photo files and cryptography.
- `src-tauri/tauri.conf.json`: host, content security policy, packaging and window.

The dialogs use the same local storage. Merging does not use a server.

The frontend uses only bundled local resources. Photos are shown as checked data URLs. The content security policy allows no external sites or scripts. Native commands are available only to the local main window. The app has no accounts, telemetry or cloud sync.

## Domain model, version 2

`Family` contains `version`, `name`, `members` and `unions`.

`Person` contains an ID, name, birth date, death date, place, memories, gender (`male`, `female` or not yet set), a photo and up to two parent IDs. An older display field is still read when loading, but it is no longer offered in the profile. Current and earlier partnerships are stored separately as `Union`.

`firstName`, `lastName` and `birthName` are stored as compatible name fields. Rust uses empty defaults when reading older data. The frontend splits the previous `name` when needed. `name` stays the full current name without the birth name. `displayName` places a nonempty birth name in parentheses between the given name and the surname. JSON SQLite snapshots and encrypted exports keep every field without a new database schema version.

`died` holds a known death date or year. The optional `deceased` flag records a death with an unknown date. `Portrait` applies the same visual styling in both cases. `setDeathDate` validates the new values and leaves relationships and the original photo unchanged. Clearing the death entry clears both fields.

`src/PhotoCrop.tsx` provides the interactive crop. `src/photo.ts` calculates its source rectangle. After confirmation, `resizePhoto` stores a crop of at most 1024 pixels on the long edge. Choosing a person is no longer tied to `layoutFamily`: a focus change only moves the view. SVG connections end at card and portrait edges. A former partner who sits farther away is routed outside that row. Scaling uses CSS zoom instead of a scaled transform layer.

`Union` contains an ID built from the two person IDs in sorted order (`a|b`), both people, status `active` or `separated`, the optional marital status `marriage` (`unspecified`, `married`, `divorced`), the optional wedding date `marriedOn`, and `ended` for a closed childless line. Birth, death and wedding dates accept `YYYY-MM-DD` or `YYYY`. Validation compares the possible date ranges when only a year is known. Shared children come from the child's two parent IDs. A new partnership does not rewrite existing parent links.

Both application layers check self-references, missing references, duplicate IDs and parents, cycles, date order, more than one active partnership, and contradictory childless marks. Rust deserialization and the backend check also apply to imported files. The interface alone is not the security boundary.

## SQLite and photos

Database `urinamu.sqlite`, WAL mode, `synchronous=FULL` and a 10-second busy timeout. Schema version: `PRAGMA user_version=2`. Existing single-tree databases are migrated in a transaction. Their photos and revisions stay. Databases with a higher schema version are rejected. Switching back to application version 0.1 after this migration is not supported.

- `trees`: separate family IDs, names and family records as JSON snapshots.
- `active_tree`: ID of the open tree.
- `current`: snapshot of the open tree for compatible internal load paths.
- `revisions`: UTC timestamp, change description and the full JSON state. Each state carries `tree_id`. After every save, at most 100 revisions remain **per tree**. Reading and restoring check that the revision belongs to that tree.

Photo bytes live outside the database. The file name is the SHA-256 of the content plus the file type. Identical photos are reused. Database states contain relative `photo:<hash>.<ext>` references. The app resolves them when reading. New photo files are written before the database commit. The tree, selection, current snapshot and revision are updated in **one SQLite transaction**. A new merge gets a new tree ID. The source snapshots are not overwritten. If saving fails, the previously active family remains.

Photos are kept even when older revisions fall away, so a backup image that is still needed is not deleted by mistake. That can use disk space over time. A cleanup that checks remaining references is a possible later maintenance step.

Undo and redo also store new revisions. The frontend state is applied only after the backend save succeeds. The browser preview uses schema version 2, migrates existing data, and uses its own IndexedDB with an atomic state and history write. It is not the desktop store.

## Encrypted export file `.urinamu`

UTF-8 JSON envelope. Only the technical format parameters are plaintext. The family contents are fully encrypted:

```json
{
  "format": "urinamu",
  "version": 2,
  "cipher": "AES-256-GCM",
  "kdf": "Argon2id",
  "memory": 19456,
  "iterations": 2,
  "parallelism": 1,
  "salt": "<Base64, 16 random bytes>",
  "iv": "<Base64, 12 random bytes>",
  "data": "<Base64, ciphertext including the GCM tag>"
}
```

Argon2id version 0x13, 19 MiB of memory, two passes, one lane, and a 32-byte key. Salt and nonce come from the operating-system random generator for each export. AES-GCM also authenticates the fixed label `urinamu:2` as additional data. The decrypted payload is the full `Family` model with photos as data URLs. Format parameters are checked against the exact supported values before the key is derived. A modified file cannot demand an arbitrarily expensive key derivation.

Import checks the file size (32 MiB), the envelope, Base64 lengths, authentication, and finally the full domain model. The interface then offers to save the family as a new tree. Export writes a randomly named temporary file in the destination directory, calls `sync_all`, and then renames it. On Windows, choose an unused export filename.

Passwords, derived keys and plaintext byte buffers are handled with `Zeroizing` in the Rust cryptography path. That does not guarantee that every copy in the web view or operating-system memory is wiped. Passwords are not logged, and there is no recovery back door.

### Import of the prototype

Format `wurzeln`, version 1, PBKDF2-HMAC-SHA256 with exactly 310000 rounds, AES-256-GCM, additional data `wurzeln:1`. Relationships from `relationships` are transferred into `unions`, and optional profile fields are filled in. Gender values that are no longer supported are not assigned to a gender automatically. New exports use only the new format.

## Platform limits

Tauri uses WebView2 on Windows, WebKitGTK 4.1 on Linux and WKWebView on macOS. The shared interface is cross-platform. Native installers, signing, file dialogs, web-view differences and platform compatibility have to be checked on each target system. Source code and build configuration do not replace that acceptance.

## Merge rules

Both chosen partnerships must be explicitly `married` or `divorced` in their source tree. The two anchor people are matched one to one. The interface shows both matches and requires confirmation. Further matches must also be unambiguous. Every other ID from the second source is reassigned, even when the same ID already exists in the first tree. All references are rewritten.

The profile source, parent strategy and relationship strategy are explicit options. After they are applied, the whole result is validated again. A shared child clears a childless mark. The result is saved as a new family tree only after validation succeeds. The originals are not changed. The file version stays 2. Missing marriage information in older files is read as `unspecified` and is not treated as a marriage.
