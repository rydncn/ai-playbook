---
# Set these to where the app's code and tests live.
paths:
  - "src/**"
  - "test/**"
  - "app/**"
---

# React Native conventions

How the playbook's testing rules apply to a phone app, which has no server and no browser: these are what let a test drive the whole app.

## The phone is behind adapters

- `src/platform/types.ts` defines one small interface per native capability the app uses: storage, files, notifications, pickers, printing, sharing, the clock and so on.
- `src/platform/<name>.ts` implements each over the Expo or React Native module. Nothing else imports a native module.
- `src/platform/fakes/` implements each in memory, honouring the behaviour the app relies on: a fake file system refuses to write into a folder that doesn't exist, as the phone does. Each fake has a test of that contract. A fake that only records calls is a mock, and rule 16 doesn't count it.
- `App` takes a `services` prop. The entry point passes the real set; tests pass fakes. Screens reach services through a `useServices()` hook.
- Pure logic lives in `src/domain/` and imports nothing from React or the platform.

**Checked by** a rule check failing on any `expo-*` or `@react-native-*` import outside `src/platform/`, and any React or platform import in `src/domain/` ([rule-check](../rule-check)). Plant one of each when adding it.

## Acceptance tests drive the real app

- One test per numbered acceptance criterion, in `test/acceptance/`, named for it. Each renders the real `App` with React Native Testing Library and a fresh set of fakes: an empty phone. It creates its own data, acts through the screens as a person would, and asserts on what they'd see or what was stored.
- Never `jest.mock` the app's own modules. Fakes sit only at the platform boundary.
- Run in random order (`--randomize`) and in parallel. When a run fails and a re-run passes, that's an order or time dependence: reproduce it with the failed run's seed, `npx jest --randomize --seed=<seed>`, and fix it. Don't re-run until green.
- This is tier 1 of [rule 16](../../rules/16-acceptance-tests-are-isolated-and-real.md). Tier 2 is Maestro on an emulator for the main journeys before release. Tier 3 is `docs/device-checks.md`: dated run-throughs of what only a phone shows (pickers, printing, notifications firing, rotation, TalkBack and VoiceOver), saying plainly what hasn't been run. Record the tiers in an ADR.

## A real phone from the first slice

- The first slice ends with a build that opens on a real phone, and each slice after it is opened on one before it merges. A project with thousands of tests, several ADRs and review rounds crashed at launch the first time it ran on a phone, because every device row said "not run" and nothing counted them.
- "Not run" rows in `docs/device-checks.md` are a debt with a limit. CI fails when there are more than the project allows: `test "$(grep -ci 'not run' docs/device-checks.md)" -le <limit>`, with the limit in the ADR for the tiers. Lower it as rows are run; zero before a release.
- If the agent can't build the app (a cloud session has no Xcode or Android SDK), the plan says who builds it and when, from the first slice, rather than leaving it to the end.
- Limit a native Android build's memory from the start. In one project it ran out of memory on a 16 GB laptop, on GitHub's standard runner and on EAS, each found separately, days apart. Build one architecture with one Gradle worker: `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a --max-workers=1`, or `reactNativeArchitectures=arm64-v8a` and `org.gradle.workers.max=1` in `gradle.properties` through a config plugin. Widen it only on a bigger machine.

## Updates reach old and new builds

- A build in someone's hands talks to today's backend for months. Before a backend deploy, run the last release's own Maestro flows, from its tag and on its build, against the new backend ([release plan](../RELEASE.md)).
- Before production, publish an over-the-air update to a preview channel and open it on a phone.
- With EAS Update, release to a few people with `eas update --rollout-percentage=10`, widen it with `eas update:edit`, and take it back with `eas update:revert-update-rollout`, or `eas update:rollback` once it has reached everyone ([rollouts](https://docs.expo.dev/eas-update/rollouts/), [rollbacks](https://docs.expo.dev/eas-update/rollbacks/)). Rehearse it on the preview channel. These commands come from Expo's documentation and haven't been run here.

## The accessibility gate walks the rendered tree

There is no axe for React Native, and `eslint-plugin-react-native-a11y` doesn't support ESLint 9. Instead, two tests in CI:

- **Contrast:** every text and edge pair in every theme's palette, at 4.5:1 for text and 3:1 for edges.
- **The tree walk** (`test/a11y/gate.test.tsx`): render every screen in each theme at font scale 1.0 and 2.0, with a normal fixture and a worst-case one (long make and model, an unbreakable email, Arabic and Japanese text, a count of one, empty lists). Walk the rendered tree and assert a role and a name on every pressable, a name that contains the control's visible text (voice control users say what they see: WCAG 2.5.3, Label in Name), one element per toggle, labelled radio groups, units in field labels, and 48-point targets from the resolved style. Fail if it visited fewer screens or controls than a committed minimum, and raise the minimum in each slice that adds a screen; otherwise the gate silently covers less ([rule 9](../../rules/09-checks-must-prove-they-ran.md)).

The gate checks what the screen reader is given, not how it sounds; that's a device check. `break-ui` assumes a browser: on React Native, feed its worst case through the gate's fixture, and record layout findings as device checks.

## Tests

- Mutation testing (Stryker's Jest runner) works under `jest-expo` on `src/domain/`. Run it on changed files in CI on ready pull requests.
- Use `toStrictEqual`, or check `'key' in obj`, when the point is that something is absent: `toEqual` ignores `undefined` properties and array items.
- Don't `jest.spyOn(...).mockRestore()` a method of AsyncStorage's Jest mock. Its methods are already `jest.fn`s, so `mockRestore` empties them for every later test in the file. Wrap the mock in a plain object and swap that object's method instead.

## Dependencies

- Add native packages at the version the Expo SDK expects: `npx expo install <package>`, which needs `api.expo.dev`. Without network access to it, read the version from `node_modules/expo/bundledNativeModules.json` and run `npm install <package>@<version>`.
- Before using an Expo or React Native API, read the documentation for the SDK version in `package.json`, not memory.
- The Expo SDK fixes `react`, `react-dom` and `react-native` at exact versions; they move with the SDK (`npx expo install --fix`), never on their own. Uncomment the Expo block in [`dependabot.yml`](../dependabot.yml) so Dependabot stops proposing them.
- Never `--legacy-peer-deps`. Before pushing a dependency change: `rm -rf node_modules && npm ci`, then the checks.
