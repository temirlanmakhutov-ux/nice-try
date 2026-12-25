# Security

Nice Try teaches people not to trust strangers, so it should not ask for blind trust itself.

## Reporting a problem

Please use **Security → Report a vulnerability** on this repository. That opens a private conversation with the maintainers. Do not open a public issue for something that could hurt people. You will get an answer within seven days.

## What we protect

| | Where it lives | Who could want it |
| --- | --- | --- |
| The family secret (256 bits) | `localStorage` of each phone | Somebody who wants to pass as a relative |
| An invitation to a family | A QR code or a link, for as long as it is shown | Somebody who photographs the screen or reads the chat |
| A message pasted into the check | Memory of the open page, never stored | Anyone |
| Results and weak spots | `localStorage` | A curious person, or an employer |

There are no accounts, no server of ours, no analytics and no cookies, so there is nothing to steal from us.

## How

- **The page cannot send data.** Every page starts with a Content Security Policy that includes `connect-src 'none'`, `form-action 'none'` and `default-src 'none'`. The browser enforces it, not our good manners. `e2e/run.ts` tries `fetch`, `XMLHttpRequest`, `WebSocket`, a foreign image and a foreign script on the finished site and checks that nothing leaves.
- **No code from strangers.** There are no run-time dependencies. The build tools never reach the visitor. `test/security.test.ts` fails if anything is imported from outside `src/`.
- **No page built from strings.** `innerHTML` and its relatives are not used, and Trusted Types make the browser refuse them. All text goes in as text (`src/ui/dom.ts`).
- **Family words.** `HMAC-SHA-256(secret, "nice-try/family/1|member|window")`, two words out of 256, a new window every two minutes. A blind guess succeeds about once in 65,000 tries, and a caller gets one or two.
- **Invitations.** The secret travels inside AES-256-GCM. The key comes from six random words (48 bits) through PBKDF2-HMAC-SHA-256 with 600,000 rounds. The invitation is in the part of the address after `#`, which browsers do not send to servers, and it is removed from the address bar when the page opens.
- **Names are letters only,** 18 at most, so nobody can put a link, a phone number or an instruction onto our pages through an invitation or a team link.
- **Stored data is not trusted.** Everything read back is checked against its expected shape; anything else is dropped.
- **Voices** that would send the text to a company's server (`localService: false`) are never used.
- **Frames.** The tools refuse to run inside another site.

## What it does not protect against

- **A relay.** A scammer who talks to Grandma can ask for her words and repeat them to you within the next four minutes. The app says it on every screen: answer when your family asks, never go first. Calling back on a known number remains the strongest check.
- **An unlocked phone in the wrong hands.** The secret is stored without an extra password.
- **A shared origin.** On `*.github.io` all sites of one account share one origin, so another site of the same account could read this site's storage. Before the family code is promoted widely, the site should move to an address of its own.
- **Headers.** GitHub Pages does not let a site set its own headers, so `frame-ancestors` and HSTS preloading cannot be configured there. The policy is delivered in a `<meta>` tag at the very top of each page.
- **The host.** GitHub sees that an address opened a page, as any host does. It does not see answers, words or messages.
- **New tricks.** The message check knows common patterns. "No known signs" is never a promise, and the page says so.
