import { createClient } from "@supabase/supabase-js";

function adminClient() {
  const url = Bun.env.SUPABASE_URL;
  const key = Bun.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Account deletion is not configured");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function deleteAccount(token: string, client = adminClient()) {
  const { data: { user }, error } = await client.auth.getUser(token);
  if (error && (!error.status || error.status >= 500 || error.status === 429)) throw error;
  if (error || !user) return false;

  let previous: string | undefined;
  while (true) {
    const { data: images } = await client
      .rpc("account_recipe_images", { account_id: user.id })
      .throwOnError();
    if (!images.length) break;
    if (images[0].name === previous) throw new Error("Image removal stalled");
    previous = images[0].name;
    const paths = images.map(({ name }: { name: string }) => name);
    const result = await client.storage.from("recipe-images").remove(paths);
    if (result.error) throw result.error;
  }

  const result = await client.auth.admin.deleteUser(user.id);
  if (result.error) throw result.error;
  return true;
}
