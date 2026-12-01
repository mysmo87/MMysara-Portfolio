/**
 * Creates an administration portal user.
 * Usage: KB_NEW_USER_PASSWORD='...' npm run kb:create-user -- --email you@example.com --name "Your Name" --role admin
 * The password is read from the environment so it never appears in shell history.
 */
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: { email: { type: "string" }, name: { type: "string" }, role: { type: "string", default: "admin" } },
});
const password = process.env.KB_NEW_USER_PASSWORD ?? "";
if (!values.email || !password) {
  console.error("Provide --email and set KB_NEW_USER_PASSWORD (at least 12 characters).");
  process.exit(1);
}
if (!["admin", "reviewer", "viewer"].includes(values.role!)) {
  console.error("--role must be admin, reviewer or viewer.");
  process.exit(1);
}
const { createUser } = await import("../src/server/kb/auth/users");
const { closeDatabases } = await import("../src/server/kb/db");
try {
  const user = await createUser({ email: values.email, name: values.name ?? values.email, role: values.role as "admin", password });
  console.log(`Created ${user.role} ${user.email}`);
} catch (err) {
  console.error((err as Error).message);
  process.exitCode = 1;
} finally {
  await closeDatabases();
}
