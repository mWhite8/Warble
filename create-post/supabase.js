import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://bfktekrrfsotktbiehby.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_HQvTltLY66QuTf_mUUedpA_mPWA3Upe";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const BUCKET = "warble-media";

export async function getUser() 
{
  const { data: { session } } = await supabase.auth.getSession();
  return session ? session.user : null;
}

// users without an account get an anonymous session so they can post without an account
export async function ensureSignedIn() 
{
  const user = await getUser();
  if (user) return user;

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return data.user;
}

export async function createPost({ lat, lng, title, isPrivate }) 
{
  await ensureSignedIn();

  const { data, error } = await supabase.rpc("create_post",
 {
    lat,
    lng,
    title: title || null,
    is_private: isPrivate,
  });
  if (error) throw error;
  return data;
}

export async function uploadFile(postId, file) 
{
  const user = await ensureSignedIn();
  const type = file.type.startsWith("audio/") ? "sound" : "image";
  const safeName = file.name.replace(/[^\w.-]/g, "_");
  const path = `${user.id}/${crypto.randomUUID()}-${safeName}`;

  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file);
  if (uploadError) throw uploadError;

  const { error } = await supabase
    .from("elements")
    .insert({ post_id: postId, resource_type: type, storage_path: path });
  if (error) throw error;

  return path;
}

export function fileUrl(path) 
{
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function getPostsInView(bounds) 
{
  const { data, error } = await supabase.rpc("posts_in_view", 
{
    min_lat: bounds.getSouth(),
    min_lng: bounds.getWest(),
    max_lat: bounds.getNorth(),
    max_lng: bounds.getEast(),
  });
  if (error) throw error;
  return data;
}
