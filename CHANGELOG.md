# Changelog

## 0.15.4 — 2026-12-01

- Require a given name or a surname when saving a profile; one of the two is enough. Both fields are marked as required while both are empty.

## 0.15.3 — 2026-11-30

- Require a real given name when saving a profile; spaces alone no longer count.
- Store a given name, surname or birth name that holds only spaces as empty, also when loading or importing data.

## 0.15.2 — 2026-11-30

- Load the example family with its tree name, places and notes in the selected language, also in the guide pictures.
- Translate the messages for a wrong password or damaged file, a missing stored photo, failed encryption and failed browser saving, and the error after a failed calendar export.
- Translate the existing-photo choice and a screen-reader label in the merge assistant, and the default name for imported trees without a name.
- Use a neutral page title before a language is chosen and English installer descriptions.

## 0.15.1 — 2026-11-30

- Add a Calendar chapter with five illustrated steps to the in-app guide, and a first-run hint that points to the calendar, in all four languages.
- Mention the calendar in the guide steps about recording a death and about export, and list all four tree views in the first-run hint.
- Replace sample names in the Korean guide that did not match its pictures, and avoid "1 years" in English calendar entries.
- Document the calendar, date overview and .ics export in the user guide, README and architecture notes.

## 0.15.0 — 2026-11-30

- Show the date overview as one compact table with a row per person: birth date, age, spouse, wedding date, years married, death date and status. For deceased people the status also shows whether they were married, widowed or divorced.
- Add a "Next date" button to the calendar that jumps to the following birthday, wedding anniversary or death anniversary and marks the day.
- Show death anniversaries in the calendar and include them in the .ics export, with a filter to turn them off.

## 0.14.0 — 2026-11-30

- Add a calendar page with a month view and an overview of all birth and wedding dates, filters for deceased people and divorced couples, and search.
- Export birthdays and wedding anniversaries as a yearly recurring iCalendar (.ics) file for Google Calendar, Outlook and other calendar programs.

## 0.13.4 — 2026-11-10

- Use the standard English date order (MM/DD/YYYY, 12-hour clock with am/pm) for English; typed English dates are read as month first.

## 0.13.3 — 2026-11-10

- Show times in English with am/pm (12-hour clock) in the history list, build information and guide screenshots.

## 0.13.2 — 2026-11-10

- Show and read dates in each language's own order and separators (German 14.03.1985, English 14/03/1985, Japanese 1985/03/14, Korean 1985.03.14), including field examples and the guide screenshots.
- Replace the system file chooser text ("Datei auswählen") with a translated button for photos and dynasty images, so it follows the selected language.

## 0.13.1 — 2026-11-10

- Keep the PDF export preview hidden while the save dialog is open.

## 0.13.0 — 2026-11-10

- Add a Windows MSIX packaging workflow for Microsoft Store submissions.

## 0.12.1 — 2026-11-07

- Ask for confirmation before saving a direct parent-child relationship between active partners, or making a parent and child active partners.

## 0.12.0 — 2026-11-07

- Dim the app during the guided preview and frame the live control or person shown in each step.
- Keep the marital status selector aligned when the wedding date field expands.
- Dismiss the error banner automatically after five seconds.

## 0.11.0 — 2026-11-07

- Choose whether a couple is married when adding a partner, with an optional wedding date or year.

## 0.10.3 — 2026-11-07

- Remove shadows from people in the family tree across platforms, including the native button appearance in macOS WebKit.

## 0.10.2 — 2026-11-07

- Include UriNamu's license, copyright notice and third-party license information in desktop installers.
- Publish Linux releases as Debian packages while the AppImage's bundled libraries are reviewed.

## 0.10.1 — 2026-11-07

- Let the website tree preview keep enough space for wedding dates while visitors drag portraits or couples.
- Scale cards and date labels together in the website preview on iPhone browsers.

## 0.10.0 — 2026-11-07

- Add Japanese to the language picker and settings. Translate the interface, guide, validation messages and backup history labels.

## 0.9.8 — 2026-11-01

- Split layout implementation into geometry, spacing, routes, partner slots, generation ranking, arrangement, dynasty boundaries, scene building, ancestor slots and tidying modules. Preserve the public `layout.ts` API and existing calculations.
- Extract tree viewport controls, context-menu state and actions, and connection rendering from the canvas component. Separate application state and commands into `useAppController` and move the tree toolbar into its own component.
- Add regression tests for context-menu availability, former-partner child actions, ancestor callbacks and menu dismissal. Verify layout results and rendered views against the pre-refactor implementation without changing dependencies or storage formats.

## 0.9.7 — 2026-11-01

- Split the application dialogs, shared modal, branding, language screen and portrait into independent components. Remove dialog imports back into the application entry component while preserving their controls and save logic.
- Separate the German, English and Korean catalogs from the translation runtime, keeping typed message coverage and all existing translations.
- Remove unused layout calculations and simplify a constant spacing expression without changing placement behavior. No dependency or storage-format changes.

## 0.9.6 — 2026-11-01

- Revert the automatic imported-generation reassignment introduced in 0.9.5 after reported layout regressions. Restore the 0.9.4 tidying behavior; partner accordion and import changes remain intact.

## 0.9.5 — 2026-11-01

- Restore displaced imported relatives to their relationship-based generation before tidying, using the prevailing row offset of each connected family. Reposition displaced members near siblings or other relatives instead of retaining dragged coordinates as new generations; preserve unrelated printed rows.

## 0.9.4 — 2026-11-01

- Include childless current partners in the accordion again, while continuing to hide add-partner placeholders for active relationships.
- Close excessive empty space on both axes when tidying, including displaced PDF rows. Preserve ordering and minimum spacing, and bring compacted trees back near the canvas origin when extreme dragging left them far away.

## 0.9.3 — 2026-11-01

- Keep active partners visible outside the partner accordion, whether married or unmarried. Suppress add-partner placeholders using the full relationship data in every layout, independently of accordion visibility.

## 0.9.2 — 2026-11-01

- Reserve generation space below expanded partner columns, shifting subsequent rows together while keeping couples and descendant order intact. Apply the equivalent spacing to the right in horizontal layout; collapsing restores saved positions.

## 0.9.1 — 2026-11-01

- Accept year-only birth, death and marriage dates in the desktop storage validator, using the same date-range comparisons as the frontend. Fix PDF imports rejected as invalid partnerships after reading LAG year labels.
- Show storage and validation failures inside the PDF import dialog and scroll the error into view instead of displaying it behind the modal.

## 0.9.0 — 2026-11-01

- Keep expanded partners directly on the outside of the central person (left or right according to the primary couple), reserving space by shifting obstructing neighbouring couple blocks rather than sending partners to the tree's edge.
- Offer full date, year-only and unknown date precision in profile and marriage fields. Validate partial dates by their possible ranges without inventing a day or month.
- Import oo LAG and year-only wedding labels as marriages, combine them with separation markers, and preserve year-only birth dates. Incomplete dates without a known year remain unknown.

## 0.8.2 — 2026-11-01

- Fit the first-run preview card to the available window size, scroll overflowing content independently, and keep its title and navigation buttons visible. Reset scrolling between steps and prevent the tree zoom handler from consuming preview scrolling.

## 0.8.1 — 2026-11-01

- Keep partners with children visible and outside the partner accordion, including divorced first partners. Expand additional childless partners into temporary columns with minimum distances in every layout without moving unrelated people or changing stored positions.
- Highlight and enlarge the destination connection port while dragging, restore it on leaving or cancelling, and accept drops directly onto another person's port.

## 0.8.0 — 2026-11-01

- Add a view-only partner accordion in every layout for people with a divorce and multiple partnerships. Keep the current partner visible, preserve shared children, and reveal additional partners on expansion or search/focus without changing stored positions. Independent ancestry and other family branches remain visible; print views show all people.
- Place separation and divorce strokes at the midpoint of the rendered SVG connection and rotate them with its tangent, including after tidying. Keep wedding dates beside the strokes rather than covering them.

## 0.7.19 — 2026-11-01

- Revert the experimental multi-partner placement rules for PDF import and tidying. Restore the prior layout behavior while retaining centered, direction-aligned separation strokes.

## 0.7.18 — 2026-11-01

- Limit partner-column placement to direct partners of people with multiple relationships. Keep central people and unrelated neighbours fixed during this placement, and move partner columns outward to respect the existing minimum distances.
- Exclude partner columns from generation compaction and place multiple groups consistently so repeated tidying does not rearrange them.

## 0.7.17 — 2026-11-01

- Remove the staggered partnership arcs. PDF import and tidying place the first two partners beside the central person and further partners in a column beneath the second, using direct connections and reserving space around other people.
- Retain centered separation strokes aligned with the connection direction.

## 0.7.16 — 2026-10-31

- Center unmarried separation strokes by connection arc length and rotate them with the local line direction in tapestry view.
- Route successive partnerships on separate staggered curves, with active partnerships on the innermost lanes, including after PDF import and tidying in every layout.

## 0.7.15 — 2026-10-31

- In tapestry view, draw separated unmarried partnerships with diagonal double strokes directly on the connection. Current unmarried partnerships use the normal connection; neither shows a symbol label, wedding date or badge.

## 0.7.14 — 2026-10-31

- Match the first-run portrait preview to the selected layout and isolate nested tree styles.
- Preserve imported generation rows when tidying in every layout, including people without recorded parents. Repeated tidying is stable and respects card spacing.
- Offer separated unmarried partnerships directly in the relationship selector and display partnership signs without a badge background.

## 0.7.13 — 2026-10-31

- Preserve the selected layout on PDF import. Recognize partner strokes touching frame edges and associate successive partners with the descendant when the chart identifies a unique central person.
- Show unmarried partnership status in every layout and explicitly mark divorced wedding labels with an equals sign alongside their dates.

## 0.7.12 — 2026-10-31

- Record separation for unmarried partners without turning their relationship into a divorce. Former partners, their connection and shared children remain in every layout, including after adding a new partner.
- Allow active partnerships to be marked not married in the profile. Hide and clear wedding dates for unmarried relationships, and distinguish separation from divorce in actions, confirmations and history.

## 0.7.11 — 2026-10-31

- Combine a PDF couple's equals sign with its wedding branch: retain the wedding date and mark the marriage divorced. An equals sign without a wedding remains a separated unmarried partnership; a minus identifies a current unmarried partnership.
- Select the newest marriage only if it is not divorced, without reactivating an older marriage. Recognize partnership signs between person frames, including signs drawn as strokes, without importing them as people.

## 0.7.10 — 2026-10-31

- Import framed descendant PDFs using transformed person frames and connected drawing strokes. Long sibling bars and diagonal branches retain their actual parents; crossing lines and unconnected partners no longer create guessed relationships.
- Preserve the printed generation alignment across layouts and when tidying the chart. Repeated tidying keeps the same placement, including people without recorded parents.
- Recognize LAG as a partnership without marriage and retain incomplete dates as notes. Regression tests use invented data; private source documents are not included.

## 0.7.9 — 2026-10-27

- The chart writes = for an earlier partner who was not married. A minus stays the current partner without a marriage.

## 0.7.8 — 2026-10-27

- A chart child stays with the couple whose stroke reaches them. A long diagonal that does not land on that couple is not a parent line.
- The chart view draws the same curves and partner places as the other layouts. Its cards still show *, +, oo and minus.
- Tidy closes gaps toward the nearest people on the same rank. A child or partner keeps that new place while the line still belongs to their parents, and returns beside them when it does not.

## 0.7.7 — 2026-10-27

- Point at a portrait: the dot above draws the line to a parent, the dot below to a child.
- A slash in a chart surname is the birth name, then each marriage surname. The chart view writes the sheet's *, +, oo and minus, and an imported tree stays on the canvas.

## 0.7.6 — 2026-10-27

- A chart child follows the stroke that leaves a couple, including a diagonal down to a person further along the row. Ticks under one bar stay with that couple.

## 0.7.5 — 2026-10-27

- Two people already in the tree can be joined as parent and child. The line can start at the parent or at the child.

## 0.7.4 — 2026-10-27

- A chart child follows the line that stays between one generation and the next, and stops at the next family. Compacting keeps that left-to-right order. A divorce is drawn across the wedding date. An unknown birth or wedding date reads unknown.

## 0.7.3 — 2026-10-27

- A normal minus in a chart is the current partner without a marriage. If that person also has a marriage, the newest marriage stays current and the minus partner remains visible.

## 0.7.2 — 2026-10-27

- A chart's newest marriage is the current partnership, unless that marriage is divorced. A single minus is the current partner without a marriage, and o-o stays visible as an earlier partner. Children follow the line downward, whatever the surname. An unknown name stays as dots. An unknown date of death still marks the person deceased and the date stays empty.

## 0.7.1 — 2026-10-27

- A descendant chart is read by its rows. Births, deaths, marriages and the children under each couple are kept, including the people at the top. An incomplete date stays as a note.

## 0.7.0 — 2026-10-27

- A PDF can be read on this computer and opened as a new family tree. UriNamu data included in the PDF is used when it is present. Otherwise, or when you ask, the text is read. Photos in the PDF do not become portraits.

## 0.6.2 — 2026-10-27

- The PDF libraries load only when a PDF is exported, so the built application stays under Vite's chunk-size warning.

## 0.6.1 — 2026-10-27

- Export asks whether to write an ordinary PDF or an encrypted UriNamu file. The PDF is a normal picture of the open tree, no longer a large high-resolution poster.

## 0.6.0 — 2026-10-27

- A partnership can store a wedding date. It is entered with the marital status, shown in the profile, and drawn on the tree beside the couple.

## 0.5.0 — 2026-10-27

- A PDF export writes the open family tree as a large, sharp picture for printing. The sheet is twice the on-screen layout at 300 DPI, and a very large tree continues across pages instead of being squeezed onto A4.

## 0.4.52 — 2026-10-27

- Every guide explanation that describes a window or a control now shows that window: the member form, the profile, the menu states, search, dynasty, the library, merge, history and export.

## 0.4.51 — 2026-10-27

- The guide walks through each control beside the real button or picture, and the text names where that control sits and what it does.

## 0.4.50 — 2026-10-27

- The guide menu matches the real menu, and its text names the undo arrow at the top right and the partner-space check in Settings.

## 0.4.49 — 2026-10-27

- Guide pictures are the real cards, ribbons and lines of the Testfamiliea example, including the menu, the three views, tidy-up and a dynasty.

## 0.4.48 — 2026-10-27

- A guide in the sidebar explains the first steps and the later possibilities, with small previews. The first hints can be skipped and stay quiet afterwards.

## 0.4.47 — 2026-10-27

- The Windows installer installs the WebView2 runtime when it is missing. An existing runtime stays in place, and the download needs an internet connection.

## 0.4.46 — 2026-10-26

- People who do not belong to a dynasty are pushed beside its area. The area stays clear of them, like a wall.

## 0.4.45 — 2026-10-26

- A dynasty belongs to a person, including someone without a partner. A partner can found a different dynasty or join the one already founded.

## 0.4.44 — 2026-10-26

- Portrait and dynasty pictures may be up to 50 MB. The dynasty dialog states that limit beside the file field. Stored pictures stay scaled down, and a family file remains limited to 32 MB.

## 0.4.43 — 2026-10-26

- A dynasty badge without a picture centers its name inside the corner mark.

## 0.4.42 — 2026-10-26

- The dynasty entry in a person's context menu names that person, not their partner.

## 0.4.41 — 2026-10-26

- A dynasty picture sits once in the center of its area and keeps the uploaded image's proportions. It is no longer tiled or stretched to fill that area.

## 0.4.40 — 2026-10-26

- A couple can start a dynasty. Every descendant belongs to it. Its mark sits in the top-left or top-right corner and repeats as a watermark across that area.

## 0.4.39 — 2026-10-26

- Rename a family tree from My family trees. The open tree updates immediately; other trees keep their own backup history.

## 0.4.38 — 2026-10-26

- Tidy keeps siblings of a merged couple at the normal gap. The in-law ancestor line no longer pushes the birth family a full couple-width away.

## 0.4.37 — 2026-10-26

- Tidy puts an in-law ancestor line beside that partner and keeps cousins under their own parents. The partners switch sides so each one stands toward their own family.

## 0.4.36 — 2026-10-26

- Seat a merged couple beside their siblings, and move the other branch in to the normal gap instead of leaving a wide hole on that row.

## 0.4.35 — 2026-10-26

- When two trees meet at a couple, the shallower family moves down with that partner. Siblings share the couple's row, and their parents sit with the other parents instead of on the oldest generation.

## 0.4.34 — 2026-10-26

- Choose Deutsch, English, or 한국어 on first launch, and change it later in Settings. The whole application follows the selected language.

## 0.4.33 — 2026-10-26

- Accept Apple's xar table-of-contents checksum when installing Command Line Tools. Setup no longer aborts when that catalog digest differs from a hash of the whole package.

## 0.4.32 — 2026-10-26

- Mark the required given-name field as **Pflicht** while a profile is being edited.

## 0.4.31 — 2026-10-26

- Treat a connected partnership as **Verheiratet**. A struck divorce line stays **Geschieden**.
- Show the child plus only while a couple has no child yet and has not been marked childless.

## 0.4.30 — 2026-10-25

- Tidy places a couple between both parents' branches instead of past the right edge. Each partner stands on the side of their own parents.

## 0.4.29 — 2026-10-25

- Match a couple by name when merging, even if the two trees store the partners in opposite order. Parents and children from both trees stay attached to the matched person.
- Fill empty profile fields from whichever tree has them. When both trees differ, choose a side for each field.

## 0.4.28 — 2026-10-25

- Delete a tree from **My family trees** with the trash icon, including its history. Deleting the open tree switches to another saved tree.
- Keep relatives from both trees when a matched couple is merged, even if a conflict source is selected, and lay the combined tree out again.
- Draw the tapestry wordmark behind portraits, deceased portraits and connection lines.

## 0.4.26 — 2026-10-25

- Close an open profile by clicking outside it while editing. Unsaved changes ask **Discard changes?** with **Discard** and **Go back**.

## 0.4.25 — 2026-10-25

- Fill in marital status automatically: a divorce strike is **Geschieden**, every other partnership is **Ledig/unbestimmt**, and an explicitly confirmed marriage stays.
- Make the whole partner placeholder clickable, not only the outer edge that sticks out past the person card.

## 0.4.24 — 2026-10-25

- Keep partners at the close person spacing, and keep neighbouring couples at least a clear ribbon margin apart when packing or dragging.
- Drop a person or couple that was pushed too close on the nearest free spot in the row instead of throwing them away.

## 0.4.23 — 2026-10-25

- Rename the collapsed toolbar control from **Ansicht einblenden** to **Ausklappen**.

## 0.4.22 — 2026-10-25

- Keep people visible during member search and fade the ones that do not match.

## 0.4.21 — 2026-10-25

- Show **Add ancestor** only for the person who asked, not automatically for their partner.

## 0.4.20 — 2026-10-25

- Remove **Manuelle Hervorhebung** from the profile. Death still dims the portrait automatically.

## 0.4.19 — 2026-10-25

- Restore smooth cubic partnership and child curves, and keep those lines off portraits and name ribbons.

## 0.4.18 — 2026-10-25

- Keep partnership lines attached to both portraits when a child is moved onto that row; child lines detour around cards instead.

## 0.4.17 — 2026-10-25

- Keep later partners and their placeholders off a divorce line, place a new partner on the free outer side or one row below, and keep partnership lines draggable.

## 0.4.16 — 2026-10-25

- Rebuild **Tidy** by generations so partners, children and ancestors stay in separate rows without covering one another.

## 0.4.15 — 2026-10-25

- Remove the child plus from divorced partnerships, and indent **Add a child with …** for a divorced partner under **Add child**.
- Show a deceased portrait toned down, without a cross.

## 0.4.14 — 2026-10-25

- Place the partner placeholder directly beside a person at portrait size, shifting neighbours when that side is taken.
- Add a setting to hide partner placeholders.

## 0.4.13 — 2026-10-25

- Hide date-picker controls and placeholders while a profile is only being read.
- Close a read-only profile when clicking outside it.

## 0.4.12 — 2026-10-25

- Ask whether removing a parent should also delete the descendant tree, with a choice to hide that question and restore it in settings.

## 0.4.11 — 2026-10-25

- Keep **Remove person** at the bottom of the context menu, separated by a horizontal line.
- Keep the collapse control fixed, and move **Tidy** to the bottom-right zoom controls.
- Drag a married or divorced partnership line to move both people together.

## 0.4.10 — 2026-10-25

- Darken deceased portraits further so the cross reads clearly above the image.
- Add a child of one person from the context menu, and hide a partnership plus with “No answer”.

## 0.4.9 — 2026-10-25

- Collapse the title, view styles and search above the family tree.

## 0.4.7 — 2026-10-25

- Prevent selecting words and sentences on the family-tree canvas.

## 0.4.6 — 2026-10-25

- Place a new ancestor in free space beside a partner's existing ancestor instead of covering a person.
- Allow adding a child of one parent when there is no active partnership or an existing one-parent child.

## 0.4.5 — 2026-10-25

- Save the dashed portrait frame, including zoomed-out and shifted photos, without clipping or stretching the edges.

## 0.4.4 — 2026-10-25

- Group context-menu actions into add and other actions, then sort each group alphabetically.
- Color the UriNamu wordmark with the logo's gold and cream instead of one flat color.
- Draw family-tree connections as smooth curves instead of rigid right-angle segments.

## 0.4.3 — 2026-10-25

- Allow spaces in the given-name and surname fields so multiple given names and compound surnames can be typed directly.

## 0.4.2 — 2026-10-25

- Show full birth dates (DD.MM.YYYY) on person cards, member lists and tapestry ribbons.
- Move the date line closer to the name in cards and tapestry ribbons.

## 0.4.1 — 2026-10-25

- Show deceased portraits fully grayscale at 65% brightness while keeping the cross visible above the image.

## 0.4.0 — 2026-10-25

- Preserve existing person positions when recording divorce or adding new partners.
- Place new partners and empty partner slots in free space beside existing people, including tapestry name ribbons.
- Support dragging individual people with live partner/child connections and collision-safe placement.
- Save positions independently per view in browser/native storage, revisions and encrypted exchange.
- Keep distinct child branches for multiple former partnerships; route long tapestry links around name ribbons.

## 0.3.2 — 2026-10-25

- Allow unrestricted portrait positioning beyond image boundaries, zoom from 10% to 800%, mouse-wheel zoom and reset.
- Preserve uncovered portrait areas as transparency in the saved PNG.

## 0.3.1 — 2026-10-25

- Restore calendar selection beside example-based birth/death date fields.
- Anchor wheel zoom to the mouse pointer and remove delayed canvas-position animation.

## 0.3.0 — 2026-10-25

- Add a visible application version beside the logo and a version/build information dialog.
- Synchronize application versions across npm, Tauri and Rust with a dedicated bump command and pre-build checks.
- Add optional birth names, separate given/surname fields and interactive portrait cropping.
- Preserve tree geometry and zoom when centering a person; attach connections to card/portrait boundaries.
- Keep divorced relationships visible and support new partners through the context menu.
- Add death-date entry, subtle portrait crosses/desaturation and explicit confirmations for status changes/removal.
- Use a single ancestor entry followed by a partner slot that completes the child's parent pair.
- Center childless labels on their branch and add context-menu removal with confirmation and undo.
- Add automatic cross-platform setup with the seven-day third-party release-age policy and retain newer existing Node/npm.

Earlier 0.2.1 verification and release audits remain recorded in docs/VERIFICATION.md and docs/VERSIONS.md.
