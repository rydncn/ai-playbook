# Release plan

<!--
Copy to docs/release.md, fill in the angle brackets once, and follow it for
each release. Delete a section that can't apply, and say why: an API with no
installed clients has no old versions to check. Releasing asks first (rule 3);
so does rolling back, unless the person releasing agrees to it beforehand.
-->

## Before

- [ ] The release environment is complete ([rule 4](../rules/04-releases-check-their-own-environment.md)): `<command>`.
- [ ] **The versions people still have work against the new backend.** From the last release's tag (and the oldest version still supported, <version>), run that version's own main journeys, `<Maestro flows | end-to-end tests | recorded client requests>`, against the new backend with its migrations applied. Use the old version's tests, not today's: today's were changed along with the code.
- [ ] The backend goes out first, and only adds. A field, route or value that an old version uses is removed in a later release, once <signal> shows nobody on a supported version still calls it.
- [ ] A preview build or update, made the way the real one is, has been opened by a person on a real device: `<command, channel>`.
- [ ] The way back is known and has been done once on the preview: `<command>`. Say what it can't undo (a migration, a message sent, a build already in the store).

## Release

- [ ] To a few people first, where the platform allows it: <10% for a day>.
- [ ] Time, version and commit recorded in <place>.

## Watch

For <the first hour, then a day>, <name> compares the new version with the one before it. Decide the limits now, not while looking at a graph.

| Signal                                    | Where    | Before  | Stop and roll back at |
| ----------------------------------------- | -------- | ------- | --------------------- |
| Crash-free sessions                       | <Sentry> | <99.8%> | <below 99.5%>         |
| Server errors, by route                   | <…>      | <…>     | <…>                   |
| <Main journey> started and finished       | <…>      | <…>     | <…>                   |
| Time to <first useful screen>, slowest 5% | <…>      | <…>     | <…>                   |
| Errors from old versions                  | <…>      | <…>     | <…>                   |

- [ ] Every event carries the app version, or the table can't be filled in.
- [ ] Each signal is arriving from the new version. Silence is a failed check, not a good result ([rule 9](../rules/09-checks-must-prove-they-ran.md)).
- [ ] The events hold no personal data ([rule 14](../rules/14-secrets-never-in-code-logs-or-telemetry.md)).

## After

- [ ] Past a limit: roll back first, then find out why.
- [ ] Each fault that reached people gets a test that fails on it, then the fix, and a lesson if a check should have caught it ([rule 11](../rules/11-lessons-live-in-the-repo.md)).
- [ ] Widened to everyone, or rolled back, and written down with the date.
