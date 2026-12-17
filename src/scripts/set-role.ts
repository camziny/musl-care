import "dotenv/config";
import { eq } from "drizzle-orm";
import { authUser, db } from "@/server/db/schema";
import type { Role } from "@/app/actions/userChecks";

const roles: Role[] = ["free", "premium", "lux", "admin"];

async function main() {
  const [email, role] = process.argv.slice(2);
  if (!email || !roles.includes(role as Role)) {
    throw new Error(`Usage: pnpm auth:set-role <email> <${roles.join("|")}>`);
  }
  const [user] = await db
    .update(authUser)
    .set({ role })
    .where(eq(authUser.email, email.toLowerCase()))
    .returning({ id: authUser.id, email: authUser.email, role: authUser.role });
  if (!user) throw new Error(`No user with email ${email}`);
  console.log(`${user.email} is now ${user.role}.`);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e.message ?? e); process.exit(1); });
