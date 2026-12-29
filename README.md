# EaziHub — Unified Login & Inbound-Only WhatsApp Reverse OTP

Single authentication hub for the **EaziBusiness** ecosystem (`http://localhost:3014`).

## Auth & Role Flow
1. **Single Login (`/`)**: Inbound-only WhatsApp Reverse OTP using the **official Meta WhatsApp Cloud API** (never sends an outbound OTP or automatic reply).
2. **Fresh User (0 assigned posts)** → `/onboarding` (**"Own a business?"**) block-by-block icon selector covering all 13 EaziBusiness apps.
3. **Owner Workspace (`/workspace`)** → Assign Staff or Manager roles by phone number tailored to the selected business style.
4. **Assigned User (≥ 1 post)** → `/posts` shows every assigned post across businesses, with a subtle footer link: *"Own a business? Create an owner account"*.
5. **Settings (`/settings`)** → Switch cleanly between ALL posts held (Owner, Manager, Staff), create another owner business, sign out, or permanently delete account & data.

## Meta WhatsApp Cloud API Setup
Copy `.env.example` to `.env` and fill in your real EaziBusiness Meta credentials:
- `WA_BUSINESS_NUMBER`: International digits without `+` (used for the `wa.me` link).
- `WA_PHONE_NUMBER_ID`: Meta's numeric Phone Number ID.
- `WA_WABA_ID`: Your WhatsApp Business Account ID.
- `META_APP_SECRET`: Meta App Secret (used for raw-byte HMAC-SHA256 `X-Hub-Signature-256` verification).
- `WA_VERIFY_TOKEN`: Random secret generated via `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

Subscribe your Meta app webhook callback to `https://<YOUR-DOMAIN>/webhook/whatsapp` with the `messages` field.

## Cost Scope, Privacy & Fallback Limitations
- Meta currently does not charge for user-initiated inbound messages, and this flow sends **zero outbound OTP or automatic replies**. Hosting, business-number fees, providers, optional outbound replies, and fallback channels may still incur costs.
- Under WhatsApp username / privacy changes (2026), Meta may omit `from` and send only a Business-Scoped User ID (`user_id` / BSUID). **This server never infers a phone number from a BSUID, user-supplied text, or contact card.** Verification stays pending and requires an alternative verified fallback channel.
- This method verifies WhatsApp phone-account control where Meta exposes the sender phone — it does **not** eliminate all fake signups or prove legal identity.

## Automated Tests
With the server running on `http://localhost:3014`:
```bash
npm test
```

## Live Meta Tests Still Required With Your Real Credentials
1. Set real `WA_BUSINESS_NUMBER`, `WA_PHONE_NUMBER_ID`, `WA_WABA_ID`, `META_APP_SECRET`, and `WA_VERIFY_TOKEN` in production env.
2. Verify Meta webhook handshake succeeds over public HTTPS (`GET /webhook/whatsapp`).
3. Send the generated `VERIFY <hex>` message from an allowed personal WhatsApp number and confirm status transitions to `verified`.
4. Send the same challenge from a different WhatsApp number and confirm it remains `pending`.
5. Test with a privacy/username-hidden WhatsApp account (BSUID only) and confirm it remains `pending`.
