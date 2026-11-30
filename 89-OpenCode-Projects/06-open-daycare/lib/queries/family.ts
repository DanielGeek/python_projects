import "server-only";

import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import type { PostWithImages } from "./posts";

export type ParentChildSummary = {
  id: string;
  full_name: string;
  birth_date: string;
  room_id: string | null;
  room_name: string | undefined;
  relationship: "mom" | "dad" | "guardian";
};

export type ParentChildDetail = ParentChildSummary & {
  enrolled_at: string;
  medical_notes: string | null;
  allergy_tags: string[] | null;
  photo_consent: boolean;
  status: "active" | "archived";
};

export type ParentAccount = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  email: string | undefined;
  daycare_id: string;
  children: ParentChildSummary[];
};

/**
 * Get all child IDs linked to a parent via parent_children table.
 */
export async function getParentChildIds(parentId: string): Promise<string[]> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase
    .from("parent_children")
    .select("child_id")
    .eq("user_id", parentId);

  if (error) {
    console.error("Error fetching parent's child IDs:", error);
    return [];
  }

  return data?.map((row) => row.child_id) ?? [];
}

/**
 * Get posts for a parent's linked children.
 * Includes posts tagged with their children + announcements from their children's rooms.
 */
export async function getPostsForParent(
  parentId: string
): Promise<PostWithImages[]> {
  const childIds = await getParentChildIds(parentId);

  if (childIds.length === 0) {
    return [];
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Get room IDs for these children
  const { data: children, error: childrenError } = await supabase
    .from("children")
    .select("room_id")
    .in("id", childIds);

  if (childrenError || !children) {
    console.error("Error fetching children rooms:", childrenError);
    return [];
  }

  const roomIds = [...new Set(children.map((c) => c.room_id).filter(Boolean))];

  // Get posts tagged with these children OR announcements from their rooms
  const { data: postAudience, error: audienceError } = await supabase
    .from("post_audience")
    .select("post_id")
    .in("child_id", childIds);

  if (audienceError) {
    console.error("Error fetching post audience:", audienceError);
    return [];
  }

  const taggedPostIds = postAudience?.map((p) => p.post_id) ?? [];

  // Get announcement posts from their rooms
  const { data: announcementPosts, error: announcementError } = await supabase
    .from("posts")
    .select("id")
    .in("room_id", roomIds)
    .eq("post_type", "announcement")
    .eq("is_entire_room", true);

  if (announcementError) {
    console.error("Error fetching announcement posts:", announcementError);
  }

  const announcementPostIds =
    announcementPosts?.map((p) => p.id) ?? [];

  // Combine all post IDs
  const allPostIds = [...new Set([...taggedPostIds, ...announcementPostIds])];

  if (allPostIds.length === 0) {
    return [];
  }

  // Get full post data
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
    .in("id", allPostIds)
    .order("created_at", { ascending: false });

  if (postsError) {
    console.error("Error fetching posts:", postsError);
    return [];
  }

  if (!posts || posts.length === 0) {
    return [];
  }

  const postIds = posts.map((p) => p.id);

  // Get images
  const { data: images } = await supabase
    .from("post_images")
    .select("id, post_id, image_url, position")
    .in("post_id", postIds)
    .order("position", { ascending: true });

  // Get audience
  const { data: audience } = await supabase
    .from("post_audience")
    .select(
      `
      post_id,
      child_id,
      children:children!child_id(full_name)
    `
    )
    .in("post_id", postIds);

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
 * Get children linked to a parent with their room information.
 */
export async function getChildrenForParent(
  parentId: string
): Promise<ParentChildSummary[]> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase
    .from("parent_children")
    .select(
      `
      child_id,
      relationship,
      children!child_id(
        id,
        full_name,
        birth_date,
        room_id,
        rooms:room_id(name)
      )
    `
    )
    .eq("user_id", parentId);

  if (error) {
    console.error("Error fetching parent's children:", error);
    return [];
  }

  return data?.map((row) => {
    const child = Array.isArray(row.children) ? row.children[0] : row.children;
    const room = Array.isArray(child?.rooms) ? child?.rooms[0] : child?.rooms;
    
    return {
      id: child?.id,
      full_name: child?.full_name,
      birth_date: child?.birth_date,
      room_id: child?.room_id,
      room_name: room?.name,
      relationship: row.relationship,
    };
  }) ?? [];
}

/**
 * Get a specific child for a parent (with verification that child is linked).
 */
export async function getChildForParent(
  parentId: string,
  childId: string
): Promise<ParentChildDetail | null> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase
    .from("parent_children")
    .select(
      `
      relationship,
      children:children!child_id(
        id,
        full_name,
        birth_date,
        enrolled_at,
        medical_notes,
        allergy_tags,
        photo_consent,
        status,
        room_id,
        rooms:rooms!room_id(name)
      )
    `
    )
    .eq("user_id", parentId)
    .eq("child_id", childId)
    .single();

  if (error || !data) {
    return null;
  }

  const child = Array.isArray(data.children) ? data.children[0] : data.children;
  const room = Array.isArray(child?.rooms) ? child?.rooms[0] : child?.rooms;

  return {
    ...child,
    relationship: data.relationship,
    room_name: room?.name,
  };
}

/**
 * Get parent account data including profile and linked children.
 */
export async function getParentAccountData(
  parentId: string
): Promise<ParentAccount | null> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Get parent profile
  const { data: user, error: userError } = await supabase
    .from("users")
    .select("id, full_name, avatar_url, daycare_id")
    .eq("id", parentId)
    .single();

  if (userError || !user) {
    return null;
  }

  // Get email from auth
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  // Get linked children
  const children = await getChildrenForParent(parentId);

  return {
    id: user.id,
    full_name: user.full_name,
    avatar_url: user.avatar_url,
    email: authUser?.email,
    daycare_id: user.daycare_id,
    children,
  };
}
