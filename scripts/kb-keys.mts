// Prints fresh random keys for .env.local. Run: npm run kb:keys
import { randomBytes } from "node:crypto";
const key = () => randomBytes(32).toString("base64");
console.log(`# Knowledge base secrets: keep out of version control and back them up securely.
# Losing KB_ENCRYPTION_KEY makes stored originals unreadable.
KB_ENCRYPTION_KEY=${key()}
KB_FINGERPRINT_KEY=${key()}
ADMIN_SESSION_SECRET=${key()}`);
