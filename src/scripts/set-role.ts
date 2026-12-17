import "dotenv/config";
import { eq } from "drizzle-orm";
import { authUser, db } from "@/server/db/schema";
import { ROLES, type Role } from "@/lib/roles";

async function main() {
  const [email, role] = process.argv.slice(2);
  if (!email || !ROLES.includes(role as Role)) {
    throw new Error(`Usage: pnpm auth:set-role <email> <${ROLES.join("|")}>`);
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
