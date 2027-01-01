# API fuzz

Optional. The tests check the inputs someone thought of. This sends an API the ones nobody did, from its OpenAPI document: [Schemathesis](https://schemathesis.readthedocs.io/) generates requests and checks each answer, and [ZAP](https://www.zaproxy.org/docs/docker/api-scan/) attacks the same routes. It needs an API that serves an accurate OpenAPI document; without one, write that first or leave this out.

| File                                     | Copy to                          | What it is                                                                                                                                          |
| ---------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`api-fuzz.yml`](api-fuzz.yml)           | `.github/workflows/api-fuzz.yml` | Schemathesis for a minute on each ready pull request; weekly, ten minutes of it and a ZAP active scan                                               |
| [`schemathesis.toml`](schemathesis.toml) | `schemathesis.toml`              | Fails a run whose token was refused, which would otherwise pass having tested only the 401 ([rule 9](../../rules/09-checks-must-prove-they-ran.md)) |
| [`zap-rules.tsv`](zap-rules.tsv)         | `.github/zap-rules.tsv`          | The ZAP alerts the project accepts, each with its reason                                                                                            |

## What each one found

Tried on a small API with two planted faults: a 500 on a NUL byte, and a route that answered without its token.

| Planted fault          | Schemathesis            | ZAP    |
| ---------------------- | ----------------------- | ------ |
| A NUL byte gives a 500 | Found, given 20 seconds | Found  |
| A route needs no token | Found (`ignored_auth`)  | Missed |

ZAP also reported a missing `X-Content-Type-Options` header that nobody planted. With both faults fixed, Schemathesis passed. Schemathesis missed the NUL byte when given a count of examples instead of a time, which is why the workflow sets `--max-time`.

Neither replaces the tests in [`api.md`](../rules/api.md#how-these-are-checked). A fuzzer may not reach a given input in its time, and neither tool knows which member may see which record: the test that another member is refused is still yours to write.

## Setting it up

1. **A throwaway database and server, always.** Both tools create, change and delete data, and ZAP sends attacks. Never point either at a shared or production address ([rule 3](../../rules/03-production-asks-first.md)), or at anything you don't own.
2. **Leave out routes that end the session:** sign out, delete my account, change my password. Once one is called, every later request is a 401. Exclude them with `--exclude-path`, and say in the workflow which and why. For ZAP, point `-t` at a copy of the document without those routes: it takes a file as well as a URL.
3. **Raise the rate limits for this server only,** or most requests come back 429 and test nothing. Keep the limits' own tests elsewhere.
4. **See it fail** ([rule 15](../../rules/15-tests-must-be-seen-to-fail.md)): make one route throw on a NUL byte, drop the token check from another, and give it a wrong token. Each should fail the run.
5. **A finding becomes a test** in the project's own suite, seen to fail, before it is fixed. The fuzzer may not send the same input again.
6. **Add `schemathesis.toml` to `.github/one-way-paths`** if the project runs the [review gate](../review-gate): a change there can quietly turn the check off. `.github/` is already on the list.
