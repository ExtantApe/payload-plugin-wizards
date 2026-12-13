# Test audit

## 2026-12-12: periodic audit (14 days)
- Promises: The README, decisions, design 0001, registry contract and code promise editor-only writes, active public reads, valid localized steps and media, ordered flows with one owner per flow, and server checks before the host acts. The answer record identifies the wording and time. The client shows one screen at a time, stops on refused answers, and keeps answers in memory. Optional scope limits reads, writes, media and empty-group checks to the caller's site. Bad scope and unsafe adapter or version settings must fail closed. The 0.1.2 changelog adds string and function Next and Back labels, matching accessible names, and exported label types. The later scope decisions put the write check at the adapter and limit filters to equals and in. Billing and child-specific rules belong to the host. Safety gates are checked here.
- Covered:
  - Only editors write or see inactive steps. Members and signed-out callers cannot write or read inactive steps by ID. Only literal true grants editor access. `test/wizards.test.ts: lets editors change steps, the public read active ones only, and nobody else write`, `test/wizards.test.ts: refuses a member and a signed-out visitor to create, update or delete, and changes nothing`, `test/wizards.test.ts: hides a switched-off step from a member and a signed-out visitor, asked for by id`, `test/wizards.test.ts: counts only an answer of exactly true from access.edit`.
  - Missing edit rules, invalid upload collections and malformed scope options refuse config. Site and plugin flows resolve in order. Duplicate flows, repeated groups and missing slots refuse. `test/wizards.test.ts: refuses at config time a missing edit rule, a media collection that takes no uploads, and a malformed scope option`, `test/wizards.test.ts: lists code slots and active content steps in order`, `test/wizards.test.ts: takes flows from other plugins, and refuses a flow registered twice at start-up`, `test/wizards.test.ts: refuses at start-up a flow that uses one group of steps twice`, `test/wizards.test.ts: refuses a flow with no slots, from the site or from another plugin`.
  - Gates and choices require a stop message. Choices need at least two distinct values. Videos require captions. Wrong MIME types and updates removing required fields refuse. `test/wizards.test.ts: refuses a gate without a stop message or a video without captions`, `test/wizards.test.ts: refuses a choice whose options share a value`, `test/wizards.test.ts: takes a video file with WebVTT captions, and refuses the wrong kind of file for either`, `test/wizards.test.ts: refuses a blank stop message, a choice with no stop message and a choice with fewer than two options`, `test/wizards.test.ts: refuses an update that takes away the stop message or the captions, and keeps what was stored`.
  - Answers reject No, stopping or invented choices, wrong values, missing, extra or repeated steps, junk, stale hashes, inactive steps, unknown flows, failed reads and empty safety groups. `test/wizards.test.ts: fails closed: a No, a stopping choice, a missing, extra or repeated step, stale wording, junk or an unknown flow`, `test/wizards.test.ts: refuses an invented choice value, "seen" on a gate, and answers to a switched-off or other flow’s step`, `test/wizards.test.ts: refuses answers of any wrong shape`, `test/wizards.test.ts: treats a flow named like a built-in object property as unknown`, `test/wizards.test.ts: never passes when the steps can’t be read`, `test/wizards.test.ts: never passes a group of steps with no active step: unseeded, mistyped or all switched off`, `test/wizards.test.ts: fails answers given before a step was added or switched off`.
  - Hashes cover the wording and both media IDs and times. The server checks current wording and locale, including after a stop message edit or a video replacement. The answer record keeps the server's wording, and the page and record expose only their own fields. The plugin makes no answer collection. `test/wizards.test.ts: changes the hash with every part a person confirms: wording, options, stop message, video and captions`, `test/wizards.test.ts: passes when every step is answered with today’s wording, and gives the record to keep`, `test/wizards.test.ts: fails answers given to the old wording once an editor changes a step`, `test/wizards.test.ts: works out the hash per language, and records the language and the question as read`, `test/wizards.test.ts: fails answers given before an editor changed only the stop message`, `test/wizards.test.ts: fails answers given before a step’s video file was replaced`, `test/wizards.test.ts: keeps only the key, hash, answer and question in the record, writes nothing, and adds no collection for answers`, `test/wizards.test.ts: gives the page only the step’s own fields`.
  - Blank or invisible questions, stop messages and option labels refuse on save and read. Missing translations, all locales and drafts are checked. The page omits blank steps and names them. Answers refuse, even with a matching hash. Fallback, readable Unicode, optional body and default locale work. `test/blank.test.ts: refuses a gate with no text in the reader’s language when fallback is off, and passes the language that has it`, `test/blank.test.ts: refuses a locale with no text of its own, and the all-locales read`, `test/blank.test.ts: with fallback on, shows the default language’s text for a missing translation and records it as read`, `test/blank.test.ts: refuses to save a question or option label that is only spaces, in any language`, `test/blank.test.ts: refuses at read time, on the view and every answer, blank text that reached the database another way`, `test/blank.test.ts: refuses a choice whose option has no label in the reader’s language`, `test/blank.test.ts: lets an info step go without a stop message and any step go without a body`, `test/blank.test.ts: refuses a draft with no question, on save and on read, and the language a published step has no text in`, `test/blank.test.ts: counts only text with a letter, number, punctuation or symbol left after removing invisible characters`, `test/blank.test.ts: refuses to save a question, stop message or option label made only of invisible characters`, `test/blank.test.ts: refuses on the view and every answer invisible-only text that reached the database another way`, `test/blank.test.ts: saves, shows and passes emoji, non-Latin text and text with a joiner`, `test/blank.test.ts: records the default language when the locale given is empty`.
  - Unset scope keeps old reads, answers and uniqueness. Set scope limits Local list, by ID and count, REST list and count, GraphQL list, flow steps and answers to the caller's site, with active public reads. `test/scope.test.ts: shows every step to every reader, needs no req and still takes the same key twice only per flow`, `test/scope.test.ts: Local with overrideAccess: false, for an editor and for the public`, `test/scope.test.ts: REST list and REST count`, `test/scope.test.ts: GraphQL list`, `test/scope.test.ts: Local count`, `test/scope.test.ts: flowSteps and answersFor use the caller’s site, with the same key on both`.
  - Missing requests, bad filters or rejected hooks refuse. The parameterized filter cases cover bad shapes, operators, operands and nested filters. Valid equals and in combine. Non-scalar stored values refuse. `test/scope.test.ts: refuses flowSteps and answersFor with a scope and no req, never falling back to all sites`, `test/scope.test.ts: refuses every path when the hook ${name}`, `test/scope.test.ts: refuses ${name} on`, `test/scope.test.ts: accepts equals and in, alone, together and inside and and or`, `test/scope.test.ts: refuses a stored site that is missing, null, a list or an object, even when its text would match`, `test/scope.test.ts: waits for an async scope hook, and refuses with a 403 when it rejects`.
  - Scope limits create, update, bulk update and delete. The guard checks final data after host hooks and works across the tested adapters. Refusals include 403 for wrong-site writes regardless of key existence and no changes to stored data. `test/scope.test.ts: cannot move a create or an update to another site with ${label}, over Local`, `test/scope.test.ts: cannot move a create or an update to another site with a header-driven field hook, over REST`, `test/scope.test.ts: creates in the caller’s site, and refuses a create into another site, leaving nothing behind`, `test/scope.test.ts: refuses a member to create, and a create with no site`, `test/scope.test.ts: updates in the caller’s site and refuses to touch another site’s step`, `test/scope.test.ts: refuses an update that moves a step out of the caller’s site, and the step stays put`, `test/scope.test.ts: refuses a bulk update that would move steps out, and one site’s bulk update never reaches the other`, `test/scope.test.ts: deletes in the caller’s site and refuses to delete another site’s step`, `test/scope.test.ts: applies over REST too: a PATCH from the wrong site is refused`, `test/scope.test.ts: refuses a seed with no user before anything is saved, on every database`, `test/scope.test.ts: answers 403, not 400 or 500, for a create into another site and for a move out, whether or not the key exists there`, `test/scope.test.ts: refuses an anonymous delete by where and leaves the other site’s steps`, `test/scope.test.ts: refuses an anonymous or other-site delete by id in beforeDelete even with overrideAccess`, `test/scope.test.ts: update, delete and read hand back the site filter for an editor, and refuse a member to write`.
  - Stored adapter targets are checked even with overrideAccess. Mixed-site deletes, misleading IDs and failed reads refuse. The check uses the call's locale, and the write keeps scope in its predicate. Direct bulk update and all upsert forms refuse. The one-call test exercises updateOne and deleteMany. `test/scope.test.ts: refuses an overrideAccess update that sets site a on site b’s step, and the step stays on b`, `test/scope.test.ts: refuses db.updateOne with site a’s request on site b’s step, by id and by where`, `test/scope.test.ts: still lets db.updateOne change a step on the caller’s own site`, `test/scope.test.ts: refuses db.deleteOne and db.deleteMany from site a that would reach site b’s step, and deletes nothing`, `test/scope.test.ts: lets db.deleteOne and db.deleteMany delete steps that are all on the caller’s site`, `test/scope.test.ts: refuses a deleteOne or deleteMany that carries an id of the caller’s own step next to a where on another site’s`, `test/scope.test.ts: refuses a db.updateOne with an empty id and a where on another site’s step`, `test/scope.test.ts: calls the scope hook once for a db.updateOne and once for a db.deleteOne`, `test/scope.test.ts: refuses a deleteMany with where {} inside a transaction as 403, and deletes nothing`, `test/scope.test.ts: refuses a db.updateOne in locale es on a localized field that reaches another site’s step, on every database`, `test/scope.test.ts: hands the adapter a where with the scope in it and no id, so the write itself stays inside the scope`, `test/scope.test.ts: passes the call’s locale to the read of the stored steps`, `test/scope.test.ts: writes nothing when the stored steps can’t be read`, `test/scope.test.ts: refuses a bulk update or an upsert on the adapter while a scope is set`, `test/scope.test.ts: refuses updateOne with upsert set, so a no-match where inserts nothing`.
  - Empty groups fail per site. Registry duplicates stay config-wide. Adding site fields to the unique index allows key sharing across sites and refuses same-site duplicates. Startup warns without indexWith and refuses unknown fields. `test/scope.test.ts: refuses a site whose group was never seeded, even when another site has one`, `test/scope.test.ts: keeps the start-up checks config-wide: scope never hides a flow registered twice`, `test/scope.test.ts: lets two sites share a key and still refuses a repeat on the same site`, `test/scope.test.ts: warns when scope is set without indexWith, and not with it`, `test/scope.test.ts: stops the site at start-up when indexWith names a field the steps don’t have`.
  - Scope needs a guardable database. Startup refuses adapter replacements and wrappers and scoped versions, drafts and autosave. Draft requests cannot move steps between sites and version reads cannot expose another site's data. Unscoped drafts remain allowed. `test/scope.test.ts: throws when db is missing, or has no init`, `test/scope.test.ts: throws when the adapter lacks find, create, updateOne, deleteOne or deleteMany, naming it`, `test/scope.test.ts: refuses to start when a later plugin puts the original config.db back`, `test/scope.test.ts: refuses to start when a later plugin wraps create outside the check`, `test/scope.test.ts: refuses to start when a later plugin wraps ${name} outside the check`, `test/scope.test.ts: refuses to start with ${label} on the steps`, `test/scope.test.ts: does not touch the same config with no scope`, `test/scope.test.ts: a draft or autosave write can’t move a step to another site, and the step stays put`, `test/scope.test.ts: findVersions has nothing to read: the steps have no versions, so no other site’s versions come back`.
  - Media lookups use the caller on save and read. Own-site media displays and a foreign pair is hidden. `test/scope.test.ts: refuses another site’s video and captions, and shows a site its own`.
  - One screen, focus on navigation, progress, translated labels, Back, chosen state, gates, choices, info, code callbacks, missing renderer message, caption markup and the text version work. `test/client/Wizard.test.tsx: shows one question per screen and moves focus to the heading`, `test/client/Wizard.test.tsx: shows "Step N of M" and ties it to the heading`, `test/client/Wizard.test.tsx: uses translated labels`, `test/client/Wizard.test.tsx: has no Back on the first step; Back keeps answers and answering again replaces them`, `test/client/Wizard.test.tsx: No, or a stopping option, after Back removes the earlier answer from what the flow holds`, `test/client/Wizard.test.tsx: No keeps the step, announces the stop message and records nothing`, `test/client/Wizard.test.tsx: Yes goes on and records the hash`, `test/client/Wizard.test.tsx: choice: a stopping option stays and announces; a normal option records and goes on`, `test/client/Wizard.test.tsx: info: Next records "seen"`, `test/client/Wizard.test.tsx: a code slot's ctx.next stores the value; ctx.back goes back`, `test/client/Wizard.test.tsx: a code slot with no renderer shows a message instead of crashing`, `test/client/Wizard.test.tsx: a video has a captions track, controls, and no autoplay; the text stays on the page`, `test/client/Wizard.test.tsx: without a video, shows the body and no video element`.
  - Blank screens show an alert with no answer controls. Back still works. Finish runs once while pending and retries after failure. State stays in memory. Buttons have visible labels and minimum height. `test/client/Wizard.test.tsx: shows an alert and no way to answer for ${label}, and never finishes`, `test/client/Wizard.test.tsx: keeps Back on a blank step after a good one, and lets an info step go without a stop message`, `test/client/Wizard.test.tsx: <Wizard> shows a step whose text is emoji, non-Latin or has a joiner`, `test/client/Wizard.test.tsx: calls onFinish once, in slot order, with buttons disabled while it runs`, `test/client/Wizard.test.tsx: if onFinish fails, says so and lets the person try again`, `test/client/Wizard.test.tsx: uses no web storage or cookies, and sends nothing itself`, `test/client/Wizard.test.tsx: every button is type="button" with a visible label and a 44px minimum height`.
  - Default and string navigation labels work. Functions get position and neighboring slots. Their text is the accessible name. Final Next has no target, and Back reaches the screen it names. `test/client/Wizard.test.tsx: keeps Next and Back as Next and Back by default`, `test/client/Wizard.test.tsx: uses a string label unchanged`, `test/client/Wizard.test.tsx: calls a function label with the target on the first, middle and last step`, `test/client/Wizard.test.tsx: goes back to the slot the label named`, `test/client/Wizard.test.tsx: gives Back a code slot as its target`.
- Gaps added:
  - Unknown stored kinds, missing plugin config, and the recorded flow, time and accepted answers now have direct checks. `test/wizards.test.ts: refuses answers for a stored step of an unknown kind even with its current hash`, `test/wizards.test.ts: refuses to read or check a flow when the plugin is not configured`, `test/wizards.test.ts: records the flow, check time, and accepted answers`.
  - Either denied media file hides the video. A denied captions file refuses save on its own. All checked adapter writes refuse a missing request. The collection delete hook is checked separately from the adapter. `test/scope.test.ts: checks access to the video and captions separately before showing either`, `test/scope.test.ts: refuses every checked adapter write with no request before calling the adapter`, `test/scope.test.ts: the collection delete hook checks the requested id and scope before the adapter runs`.
  - First render leaves the user's focus on the page. Next names and enters a code slot, and the renderer supplies the forward control. `test/client/Wizard.test.tsx: leaves focus outside the wizard on first render`, `test/client/Wizard.test.tsx: names a code target on Next and lets that code screen supply its own controls`.
- Gaps skipped (and why): Payload's field rendering, upload internals and schema validation are framework code. Trivial getters and type-only exports need no runtime tests. Blank text checks use returned documents, so the same cases need no repeat on each adapter. The absent first Back button has no label call. Host label errors and empty labels belong to host code. Sample Kits, Scan, Color Theory and kit-event or billing actions need a host. The registry and code-step tests cover the parts owned here. Registry convenience cases such as an absent registry are exercised during regular flow resolution. The README test count is stale.
- Bigger gaps for the lead: The captions check accepts any text/plain file as WebVTT (`src/steps.ts`). Source review also raised findings that went to the maintainer privately; they are not listed here.

## 2026-11-27: blank steps refused

| Promise | Test |
| --- | --- |
| An untranslated step with fallback off is left out, listed in `blank`, and refused by `answersFor`, even with a hash worked out from the blank wording | `blank.test.ts > refuses a gate with no text…` |
| A locale with no text and the all-locales read are refused | `… > refuses a locale with no text of its own…` |
| Fallback on still shows and records the default language's text | `… > with fallback on…` |
| Spaces-only question, stop message and option label refused at save | `… > refuses to save a question or option label…` |
| Blank text that got past the save check is refused on the view and on answers (question, stop message, option label, info title) | `… > refuses at read time…` |
| A choice with untranslated option labels is refused | `… > refuses a choice whose option has no label…` |
| Info steps need no stop message, no step needs a body | `… > lets an info step go…` |
| Drafts: no question refused at save and read; an untranslated published step refused | `… > refuses a draft with no question…` |
| `<Wizard>` shows an alert and no answer buttons for each blank case, and never finishes; Back still works | client `refuses a step with a blank question or stop message` |

| Invisible-only text (15 cases, NUL and a lone combining mark among them) refused at save and read in each field; emoji, non-Latin and joined text pass | `… > counts only text…`, `… > refuses to save…invisible…`, `… > refuses on the view…invisible…`, `… > saves, shows and passes emoji…`, client cases |
| An empty locale records the default language | `… > records the default language…` |

Skipped: the unknown-kind refusal in `answersFor` (Payload's required select stops it from being stored, so no test can reach it through the API); the new server tests on MongoDB (the check reads the document Payload returns, the same on every adapter); rich text (no such field).

## 2026-11-27: sweep of every promise

The promises in the README, `docs/decisions.md`, design 0001 and the code's own comments were listed and matched to tests. The suite went from 431 tests to 450: 15 more server tests, 3 more in the database check tests that need no site, and 1 more component test. Two older tests got more assertions (the content hash, and what the component stores or sends). Nothing in `src/` changed.

### Covered before this sweep

| Promise | Tests |
| --- | --- |
| Editors change steps; the public's list holds active steps only; a member can't create | `wizards.test.ts`: `steps > lets editors…` |
| A gate needs a stop message, a video needs captions, choice values are unique, and files are the right type | `steps > refuses a gate…`, `what the security read found` |
| Code slots and active steps in order; other plugins' flows; a duplicate flow or a repeated group stops start-up | `flows`, `what the security read found > refuses at start-up…` |
| `answersFor` refuses a No, a stopping choice, a wrong info value, missing, extra, repeated, stale and unknown, and a group with no active step | `answers are checked on the server`, `what the security read found` |
| Hashes per language; the record holds the language and each question as read | `what the security read found > works out the hash per language…` |
| The scope: reads, writes, refusals, operators, stored values, hooks, plugin order, versions, media, `indexWith`, per-site checks | `scope.test.ts`, on four databases (see the 2026-11-26 entries) |
| The component: one question per screen, focus, progress, Back, No, choices, info, captioned video, code steps, finishing once and retrying, buttons, no web storage or cookies | `client/Wizard.test.tsx` |

### Gaps added

| Promise | New test |
| --- | --- |
| A member and a signed-out visitor can't create, update or delete a step, and nothing changes | `who can change the steps > refuses a member and a signed-out visitor…` |
| A switched-off step stays hidden from them when asked for by id | `… > hides a switched-off step…` |
| Only an answer of exactly `true` from `access.edit` counts | `… > counts only an answer of exactly true…` |
| A missing edit rule, a media collection without uploads and a malformed `scope` stop the config | `… > refuses at config time…` |
| A blank stop message, a choice without one and a choice with fewer than two options are refused | `a step can't be saved… > refuses a blank stop message…` |
| An update can't take away the stop message or the captions | `… > refuses an update that takes away…` |
| A flow with no slots is refused | `… > refuses a flow with no slots…` |
| An invented choice value, `seen` on a gate, and answers to a switched-off or another flow's step are refused | `more ways an answer check stays closed > refuses an invented choice value…` |
| Answers of the wrong shape are refused | `… > refuses answers of any wrong shape` |
| A flow named like a built-in object property is unknown | `… > treats a flow named like a built-in…` |
| A failed read of the steps never passes | `… > never passes when the steps can't be read` |
| The record keeps only the key, hash, answer and the server's question; `answersFor` makes no create or update; the plugin adds no collection for answers | `… > keeps only the key, hash, answer and question…` |
| The page gets only a step's own fields | `… > gives the page only the step's own fields` |
| Answers given before a step was added or switched off fail | `… > fails answers given before a step was added…` |
| Replacing a step's video file fails earlier answers, through the real upload | `… > fails answers given before a step's video file was replaced` |
| The hash also changes with the kind, an option's value or label, and the captions file | `what the security read found > changes the hash with every part…` (extended) |
| With a scope, a failed read of the stored steps means no update or delete | `guardDb refuses… > writes nothing when the stored steps can't be read` |
| An async scope hook is awaited, and a rejected or bad one is a 403 | `… > waits for an async scope hook…` |
| An `indexWith` field the steps don't have stops start-up | `… > stops the site at start-up when indexWith…` |
| No, or a stopping option, removes the earlier answer from what the flow holds | client `No, or a stopping option, after Back removes…` |
| The component calls neither `fetch` nor `sendBeacon`; answers leave through `onFinish` | client `uses no web storage or cookies, and sends nothing itself` (extended) |

Mutation check: 33 one-line changes to `src/`, with the source restored after each. 32 made a targeted test fail. The one that survived (the captions rule reading only the incoming data) changed nothing the tests could see on an update. It was replaced by running the captions and stop message rules on create only, and both of those were caught. Some new assertions have no change of their own.

### Gaps skipped

- A real browser, a screen reader and real video playback: jsdom checks the markup and focus, and the rest waits for a real-client pass.
- 44px targets as drawn: the test reads the style's minimum height, since jsdom does no layout.
- The contents of a captions file: the check is by file type, and `text/plain` is accepted along with `text/vtt`, so a text file that isn't WebVTT can be saved as captions.
- Which problem a failed read reports: `answersFor` refuses, and calls it `unknownFlow`. The test checks the refusal.
- Postgres, concurrent writes, a real multi-site host, and a plugin that wraps `db` before this one, as in the 2026-11-26 entries.
- The Sample Kits and Scan pairings: the flow registration they rely on is tested with a made-up plugin.
- Payload's own behavior, such as how it stores uploads and localized fields.

## 2026-11-10: after the security read

| Promise | Test |
| --- | --- |
| A group with no active step never passes (unseeded or all switched off) | `what the security read found > never passes a group…` |
| The hash covers question, body, stop message, options, video, captions and a replaced file | `… > changes the hash with every part…` |
| A stop-message-only change fails old answers | `… > fails answers given before an editor changed only the stop message` |
| Per-language hashes; the record has the language and the question as read | `… > works out the hash per language…` |
| Duplicate option values, wrong video or captions types, a group used twice | three tests under `what the security read found` |
| No after Back withdraws a Yes | client `No after Back withdraws…` |

Gaps added: all of the above. Mutation check: 11 of 11 caught, after adding the stop-message test for the one that survived. Skipped: a real browser and screen reader (the owner's real-client batch).

## 2026-11-10: 0.1.0

| Promise | Test |
| --- | --- |
| Editors change steps; the public reads active steps only; members can't write | `steps > lets editors…` |
| A gate needs a stop message; a video needs captions | `steps > refuses a gate without…` |
| Flows list code slots and active steps in order | `flows > lists…` |
| Flows from other plugins; a duplicate stops start-up | `flows > takes flows…` |
| answersFor passes good answers and returns the record | `answers > passes…` |
| answersFor fails a No, a stopping choice, a wrong info value, missing, extra, repeated, stale, junk and unknown flows | `answers > fails closed…` |
| Answers to old wording fail once a step changes | `answers > fails answers given to the old wording…` |
| The Wizard component | `test/client/*` |

Mutation check on the server: 9 of 9 guards caught.

## 2026-11-26: 0.1.1 scope option

All of `test/scope.test.ts` runs four times: MongoDB replica set, MongoDB standalone, SQLite with default settings (no transactions) and SQLite with transactions on.

| Promise | Test |
| --- | --- |
| Scope unset is 0.1.0: every step, no `req`, flow + key unique | `unset scope keeps 0.1.0 behavior` |
| Reads limited to the caller's site: Local, REST list and count, GraphQL, Local count, `flowSteps`, `answersFor` | `reads stay inside the caller's site` |
| No `req` with a scope refuses `flowSteps` and `answersFor` | `scope fails closed > refuses flowSteps and answersFor…` |
| A hook that throws, or returns `{}`, `null`, an array, an empty or / and, an empty operator object, an empty or nested in an and, an undefined value, an empty `in`, an unknown operator, a bare value or a class instance, refuses every read, write, `flowSteps` and `answersFor` | one test per shape under `scope fails closed` |
| Create, update, bulk update, delete and REST PATCH limited to the site; a write into or moving to another site is refused before the save and leaves nothing | `writes stay inside the caller's site`, `refusals before the write, as 403` |
| A refused write is a 403 whether or not the key exists on the other site; an overrideAccess seed with no user and an overrideAccess delete are refused | `refusals before the write, as 403` |
| Access functions return the site filter or false (kills three mutants: update without the scope, create ignoring it, no plain-object check) | `the access functions themselves` |
| A video or captions from another site is refused on save and never shown | `media is looked up as the caller` |
| The empty-group refusal runs per site; the start-up check stays config-wide | `checks run per site` |
| `indexWith` lets two sites share a key and still refuses a repeat on one site; the start-up warning | `indexWith`, `start-up` |

Failing-first, as the review measured it: on main the new file's setup fails at the unique flow + key index, because two sites share a key. With that index dropped, 18 of the first 21 tests failed for the right reason and the 3 controls passed. The first build had a rollback-based write check that these tests passed on Mongo with transactions and missed on the other databases; running all four now covers that.

Gaps skipped: Postgres (the checks use no database-specific code, but only Mongo and SQLite were run) and versions (the collection has none).

## 2026-11-26: scope limited to equals and in, and checked last

`test/scope.test.ts` still runs on four databases: MongoDB replica set, MongoDB standalone, SQLite with default settings and SQLite with transactions on. It now has 71 tests on each, 284 in all, and 316 with the other two files.

What changed: a scope may use only `equals` and `in` with non-empty string or number values, and the write check moved to the database adapter, where it sees the step exactly as it will be stored.

| Promise | Test |
| --- | --- |
| Each other operator is refused on every path (access functions, find, create, `flowSteps`): `not_equals`, `not_in`, `exists`, `like`, `contains`, the four comparisons, a second operator beside `equals`, an operator inside an or, and inside an and inside an or | `only equals and in…` (one test per case) |
| Empty string, null, NaN, Infinity, boolean, object and list operands to `equals`; `['']`, null, object and string operands to `in`; an empty string in an or | `only equals and in…` |
| `equals` and `in` still work alone, together, and inside and and or; a write to another site is refused with a 403 | `accepts equals and in…` |
| A stored site that is missing, null, a list or an object is refused even when its text would match (`'undefined'`, `'null'`, `'a'` for `['a']`, `{ id: 'a', toString: 'b' }`), on create and update | `refuses a stored site that is missing…` |
| `updateMany` and `upsert` on the adapter are refused while a scope is set | `refuses a bulk update or an upsert…` |
| A host field hook and a later host collection hook that set the site to another site cannot move a create or an update there, over Local; a header-driven field hook cannot, over REST (403, nothing stored, the step stays put) | `the scope is checked on the step as it will be stored…` |

Failing-first: run against the previous `src/`, 126 of the 284 scope tests failed (the new tests only; the old ones passed), and with the new `src/` all 316 pass. One older test calls `db.updateOne` with a partial step, which the adapter check now refuses, so it passes the site too.

Mutants the new tests are meant to kill: every operator outside `equals` and `in` accepted, empty or null operands accepted, the null and non-scalar guard on stored values removed, the check placed before field hooks, and the check placed before later collection hooks.

Gaps skipped: a plugin that replaces `db` after Wizards (the README says to set `db` first), Postgres, and versions (the collection has none). The repo has no lint script, so lint was not run.

## 2026-11-26: stored step, versions and drafts, plugin order

`test/scope.test.ts` now has 86 tests on each of four databases (MongoDB replica set, MongoDB standalone, SQLite default, SQLite with transactions) and 5 start-up tests that need no database, 349 in all, 381 with the other two files.

| Promise | Test |
| --- | --- |
| An update or delete checks the stored step: an `overrideAccess` update that sets the caller's site on another site's step, `db.updateOne` by id and by where, `db.deleteOne` and `db.deleteMany` that reach another site's step are refused with a 403 and change nothing; a `where` matching both sites is refused whole; own-site calls still work; no `req` is refused | `the stored step is checked too…` (6 tests) |
| With a scope set the site refuses to start if the steps have `versions: true`, drafts or drafts with autosave; with no scope they are allowed | `versions and drafts are refused…` |
| A draft or autosave write, a draft create and a REST `PATCH ?draft=true` can't move a step to another site; `findVersions` returns nothing of another site | same group (locks: they passed before, because the steps had no versions) |
| The site refuses to start when a later plugin restores the original `config.db` or wraps `create` outside the check | `plugin order…` |
| The start-up throws for a missing `db` and for an adapter without `find`, `create`, `updateOne`, `deleteOne` or `deleteMany`, and the 403 status | `guardDb refuses what it can't guard` |

Failing-first: against the previous `src/`, 38 of the 65 new tests failed (the stored-step, versions, plugin order and two adapter tests). The other 27 are locks that pass on both: the no-scope control, own-site calls, the draft and findVersions tests, and the start-up refusals that already existed. Those were checked by mutation instead: removing the missing-`db` throw, the missing-method throw, the stored-step check, the versions check or the guarded-function check, or changing 403 to 400, each makes tests fail.

Gaps skipped: Postgres, two writes at once (the stored-step check reads first and writes after), a plugin that wraps `db` before this one (it can't be detected, so the README says to list this plugin last), and the admin autosave UI.

## 2026-11-26: stored-step check by the adapter's own target

Covered, added: a `deleteOne` or `deleteMany` with an `id` next to a `where` on another site; `updateOne` with an empty or zero `id`; a `where` on a localized field in locale `es` (SQLite errored, Mongo let it through); `deleteMany` with `where: {}` inside a transaction (403, not a driver error); the scope hook called once per adapter call; the write handed a `where` that holds the scope and no `id`; a start-up refusal when a later plugin wraps `find`, `updateMany`, `upsert`, `updateOne`, `deleteOne` or `deleteMany` (dropping `updateMany` and `upsert` from the start-up check now fails two tests on each database). Skipped: concurrent writes, which need a real multi-site host.
