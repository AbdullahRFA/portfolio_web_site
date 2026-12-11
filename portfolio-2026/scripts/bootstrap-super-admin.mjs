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

function formatApiError(error) {
  const details = {
    name: error?.name,
    status: error?.status,
    code: error?.code,
    message: error?.message,
  };
  return Object.fromEntries(Object.entries(details).filter(([, value]) => value !== undefined));
}

const { data: listedUsers, error: listError } = await supabase.auth.admin.listUsers({
  page: 1,
  perPage: 1000,
});

if (listError) {
  console.error("Could not look up the account:", JSON.stringify(formatApiError(listError)));
  process.exit(1);
}

const existingUser = listedUsers.users.find((user) => user.email?.toLowerCase() === email);
let result;

if (existingUser) {
  result = await supabase.auth.admin.updateUserById(existingUser.id, {
      password: temporaryPassword,
      email_confirm: true,
      app_metadata: { ...existingUser.app_metadata, role: "super_admin", must_change_password: true },
    });
} else {
  const inviteToken = randomBytes(32).toString("base64url");
  const { error: inviteError } = await supabase
    .from("admin_user_invites")
    .insert({ email, invite_token: inviteToken });

  if (inviteError) {
    console.error("Could not prepare the super-admin invite:", JSON.stringify(formatApiError(inviteError)));
    process.exit(1);
  }

  result = await supabase.auth.admin.createUser({
      email,
      password: temporaryPassword,
      email_confirm: true,
      app_metadata: { role: "super_admin", must_change_password: true },
      user_metadata: { _admin_invite_token: inviteToken },
    });

  if (result.error) {
    await supabase.from("admin_user_invites").delete().eq("email", email).eq("invite_token", inviteToken);
  }
}

if (result.error) {
  console.error("Could not provision the super admin:", JSON.stringify(formatApiError(result.error)));
  process.exit(1);
}

console.log("Super admin provisioned. Save these credentials; the password is shown only once.");
console.log(`Username: ${email}`);
console.log(`Temporary password: ${temporaryPassword}`);
