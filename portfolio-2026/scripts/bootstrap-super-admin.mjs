import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();

if (!supabaseUrl || !secretKey || !email) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, and SUPER_ADMIN_EMAIL first.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const temporaryPassword = randomBytes(24).toString("base64url");

const { data: listedUsers, error: listError } = await supabase.auth.admin.listUsers({
  page: 1,
  perPage: 1000,
});

if (listError) {
  console.error(`Could not look up the account: ${listError.message}`);
  process.exit(1);
}

const existingUser = listedUsers.users.find((user) => user.email?.toLowerCase() === email);
const result = existingUser
  ? await supabase.auth.admin.updateUserById(existingUser.id, {
      password: temporaryPassword,
      email_confirm: true,
      app_metadata: { ...existingUser.app_metadata, role: "super_admin", must_change_password: true },
    })
  : await supabase.auth.admin.createUser({
      email,
      password: temporaryPassword,
      email_confirm: true,
      app_metadata: { role: "super_admin", must_change_password: true },
    });

if (result.error) {
  console.error(`Could not provision the super admin: ${result.error.message}`);
  process.exit(1);
}

console.log("Super admin provisioned. Save these credentials; the password is shown only once.");
console.log(`Username: ${email}`);
console.log(`Temporary password: ${temporaryPassword}`);
