import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";

// Types
export type PostType =
  | "meal"
  | "nap"
  | "activity"
  | "milestone"
  | "mood"
  | "photo"
  | "announcement";

export type PostImageRow = {
  id: string;
  post_id: string;
  image_url: string;
  position: number;
};

export type PostWithImages = {
  id: string;
  author_id: string;
  room_id: string;
  post_type: PostType;
  body: string;
  is_entire_room: boolean;
  created_at: string;
  images: PostImageRow[];
  author: {
    full_name: string;
    avatar_url: string | null;
  };
  room: {
    name: string;
  };
  audience?: {
    child_id: string;
    children: {
      full_name: string;
    };
  }[];
};

/**
 * Get all posts for a daycare with images, author, and room data.
 * Ordered by created_at DESC.
 */
export async function getPostsByDaycare(
  daycareId: string
): Promise<PostWithImages[]> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Get all rooms for this daycare
  const { data: rooms, error: roomsError } = await supabase
    .from("rooms")
    .select("id")
    .eq("daycare_id", daycareId);

  if (roomsError) {
    console.error("Error fetching rooms:", roomsError);
    return [];
  }

  if (!rooms || rooms.length === 0) {
    return [];
  }

  const roomIds = rooms.map((r) => r.id);

  // Get all posts for these rooms with author and room data
  const { data: posts, error: postsError } = await supabase
    .from("posts")
    .select(
      `
      id,
      author_id,
      room_id,
      post_type,
      body,
      is_entire_room,
      created_at,
      author:users!author_id(full_name, avatar_url),
      room:rooms!room_id(name)
    `
    )
    .in("room_id", roomIds)
    .order("created_at", { ascending: false });

  if (postsError) {
    console.error("Error fetching posts:", postsError);
    return [];
  }

  if (!posts || posts.length === 0) {
    return [];
  }

  const postIds = posts.map((p) => p.id);

  // Get all images for these posts
  const { data: images, error: imagesError } = await supabase
    .from("post_images")
    .select("id, post_id, image_url, position")
    .in("post_id", postIds)
    .order("position", { ascending: true });

  if (imagesError) {
    console.error("Error fetching images:", imagesError);
    return [];
  }

  // Get audience data for posts targeting specific children
  const { data: audience, error: audienceError } = await supabase
    .from("post_audience")
    .select(
      `
      post_id,
      child_id,
      children:children!child_id(full_name)
    `
    )
    .in("post_id", postIds);

  if (audienceError) {
    console.error("Error fetching audience:", audienceError);
  }

  // Combine posts with images and audience
  return posts.map((post) => ({
    id: post.id,
    author_id: post.author_id,
    room_id: post.room_id,
    post_type: post.post_type,
    body: post.body,
    is_entire_room: post.is_entire_room,
    created_at: post.created_at,
    author: Array.isArray(post.author) ? post.author[0] : post.author,
    room: Array.isArray(post.room) ? post.room[0] : post.room,
    images: (images || []).filter((img) => img.post_id === post.id),
    audience: (audience || [])
      .filter((aud) => aud.post_id === post.id)
      .map((aud) => ({
        child_id: aud.child_id,
        children: Array.isArray(aud.children) ? aud.children[0] : aud.children,
      })),
  }));
}

/**
 * Get a single post by ID with images, author, room, and audience data.
 */
export async function getPostById(
  postId: string
): Promise<PostWithImages | null> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Get post with author and room data
  const { data: post, error: postError } = await supabase
    .from("posts")
    .select(
      `
      id,
      author_id,
      room_id,
      post_type,
      body,
      is_entire_room,
      created_at,
      author:users!author_id(full_name, avatar_url),
      room:rooms!room_id(name)
    `
    )
    .eq("id", postId)
    .single();

  if (postError || !post) {
    console.error("Error fetching post:", postError);
    return null;
  }

  // Get images for this post
  const { data: images, error: imagesError } = await supabase
    .from("post_images")
    .select("id, post_id, image_url, position")
    .eq("post_id", postId)
    .order("position", { ascending: true });

  if (imagesError) {
    console.error("Error fetching images:", imagesError);
  }

  // Get audience data if not entire room
  let audience = null;
  if (!post.is_entire_room) {
    const { data: audienceData, error: audienceError } = await supabase
      .from("post_audience")
      .select(
        `
        post_id,
        child_id,
        children:children!post_audience_child_id_fkey(full_name)
      `
      )
      .eq("post_id", postId);

    if (!audienceError) {
      audience = audienceData;
    }
  }

  return {
    id: post.id,
    author_id: post.author_id,
    room_id: post.room_id,
    post_type: post.post_type,
    body: post.body,
    is_entire_room: post.is_entire_room,
    created_at: post.created_at,
    author: Array.isArray(post.author) ? post.author[0] : post.author,
    room: Array.isArray(post.room) ? post.room[0] : post.room,
    images: images || [],
    audience: audience
      ? audience.map((aud) => ({
          child_id: aud.child_id,
          children: Array.isArray(aud.children) ? aud.children[0] : aud.children,
        }))
      : undefined,
  };
}
