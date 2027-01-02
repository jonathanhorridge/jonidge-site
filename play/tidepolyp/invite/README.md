# Jonidge Invite — shared "Invite a Friend" module

Files (copy the whole folder next to the app, e.g. `./invite/`):
- `invite.js` — `window.JonidgeInvite`
- `invite.css` — modal, buttons, banners, QR card, toast (dark + light)
- `qr.js` — local QR Code generator (versions 1–10, EC L/M, byte mode), no network

## Integration snippet

```html
<link rel="stylesheet" href="./invite/invite.css">
<script src="./invite/qr.js"></script>
<script src="./invite/invite.js"></script>
<script>
JonidgeInvite.init({
  slug: "fluid-forge", appName: "Fluid Forge", tagline: "Pour, react, solve.", kind: "game",
  mountSelector: "#settingsMenu",                       // optional: adds an "Invite a Friend" button
  friendPackItems: ["Ember theme", "Crystal brush", "Gold basin"],
  getSharePayload: () => ({ label: "Level 10 · beat 3 stars", data: { level: 10, stars: 3 } }),
  applyChallenge: (p) => { /* open p.data as a COPY / guest run; never overwrite saves */ return true; },
  onFriendPackUnlocked: () => { /* enable the 3 cosmetics locally */ }
});
// Natural moment only (after a win / save / export), never on launch; max once per day:
// JonidgeInvite.maybePrompt("Challenge a friend");
</script>
```

Add `./invite/invite.js`, `./invite/invite.css` and `./invite/qr.js` to the app's service-worker cache list.

## Behaviour
- Personal code: 8 chars, stored in `jonidge.invite.myCode.<slug>`.
- Link: `https://jonidge.com/play/<slug>/?invite=<code>` plus `&challenge=<base64url JSON {label,data}>` when `getSharePayload` returns something. Challenge is capped at 1500 chars, JSON-parsed and schema-checked (no `eval`, dangerous keys rejected).
- If the full link is too long for a version-10 QR, the QR encodes the plain invite link and the modal says so.
- Redeem: 8 alphanumeric chars, own code rejected, one redemption per device (`jonidge.invite.redeemed.<slug>`).
- Friend Pack: `jonidge.invite.friendPack.<slug> = "1"` after Share, Copy Link, saving the PNG card, or redeeming a valid friend code. Cosmetics only; never Pro.
- Incoming `?invite=` offers a one-tap redeem banner; `?challenge=` asks before calling `applyChallenge`.
- API: `init(adapter)`, `openModal()`, `closeModal()`, `maybePrompt(reasonText)`, `isFriendPackUnlocked(slug)`, `getMyCode()`, `getLink()`, `redeem(code)`, `parseChallenge(s)`, `makeCardBlob()`.
