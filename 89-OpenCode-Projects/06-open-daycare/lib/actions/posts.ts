"use server";

import { createClient } from "@/utils/supabase/server";
import { compressImage } from "@/lib/utils/image-compression";
import { cookies } from "next/headers";
import type { PostType } from "@/lib/queries/posts";

/**
 * Upload a single image to Supabase Storage.
 * Returns the public URL of the uploaded image.
 */
export async function uploadPostImage(
  file: File,
  postId: string,
  position: number
): Promise<string> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Compress image before upload
  const compressed = await compressImage(file);

  // Generate unique filename
  const extension = file.name.split(".").pop() || "jpg";
  const filename = `${postId}/${position}.${extension}`;

  // Upload to storage
  const { data, error } = await supabase.storage
    .from("post-images")
    .upload(filename, compressed, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    console.error("Image upload failed:", error);
    throw new Error(`Failed to upload image: ${error.message}`);
  }

  // Get public URL
  const { data: urlData } = supabase.storage
    .from("post-images")
    .getPublicUrl(filename);

  return urlData.publicUrl;
}

/**
 * Create a new post with images and audience targeting.
 * Validates input, uploads images, creates post record.
 */
export async function createPost(formData: FormData) {
  try {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);

    // Get current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return { success: false, error: "Not authenticated" };
    }

    // Get user data to find their room
    const { data: userData, error: userDataError } = await supabase
      .from("users")
      .select("id, daycare_id")
      .eq("id", user.id)
      .single();

    if (userDataError || !userData) {
      return { success: false, error: "User not found" };
    }

    // Extract form data
    const body = formData.get("body") as string;
    const postType = formData.get("post_type") as PostType;
    const isEntireRoom = formData.get("is_entire_room") === "true";
    const selectedChildren = formData.getAll("selected_children") as string[];
    const files = formData.getAll("images") as File[];

    // Validation
    if (!body || body.trim().length === 0) {
      return { success: false, error: "Post body is required" };
    }

    if (body.length > 500) {
      return { success: false, error: "Post body cannot exceed 500 characters" };
    }

    if (!postType) {
      return { success: false, error: "Post type is required" };
    }

    if (files.length > 5) {
      return { success: false, error: "Maximum 5 images allowed" };
    }

    // Validate file types and sizes
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/heic",
    ];
    const maxSize = 10 * 1024 * 1024; // 10 MB

    for (const file of files) {
      if (!allowedTypes.includes(file.type)) {
        return {
          success: false,
          error: `Invalid file type: ${file.name}. Allowed: JPG, PNG, WebP, HEIC`,
        };
      }

      if (file.size > maxSize) {
        return {
          success: false,
          error: `File too large: ${file.name}. Maximum size is 10 MB`,
        };
      }
    }

    // Get room for this user's daycare (assuming single room for now)
    const { data: rooms, error: roomsError } = await supabase
      .from("rooms")
      .select("id")
      .eq("daycare_id", userData.daycare_id)
      .limit(1);

    if (roomsError || !rooms || rooms.length === 0) {
      return { success: false, error: "No rooms found for your daycare" };
    }

    const roomId = rooms[0].id;

    // Upload images first (if any)
    let uploadedImages: { url: string; position: number }[] = [];

    if (files.length > 0) {
      // We need to create the post first to get the post ID
      // But we want to upload images first to avoid orphaned posts
      // Solution: upload to temp location, then move after post creation
      // For now, we'll use a temporary ID pattern

      // Actually, let's create the post first with a generated UUID
      const { data: newPost, error: postError } = await supabase
        .from("posts")
        .insert({
          author_id: user.id,
          room_id: roomId,
          post_type: postType,
          body: body.trim(),
          is_entire_room: isEntireRoom,
        })
        .select()
        .single();

      if (postError || !newPost) {
        console.error("Failed to create post:", postError);
        return { success: false, error: "Failed to create post" };
      }

      // Now upload images with the actual post ID
      for (let i = 0; i < files.length; i++) {
        try {
          const url = await uploadPostImage(files[i], newPost.id, i);
          uploadedImages.push({ url, position: i });
        } catch (error) {
          console.error("Failed to upload image:", error);
          // Clean up: delete the post if image upload fails
          await supabase.from("posts").delete().eq("id", newPost.id);
          return {
            success: false,
            error: "Failed to upload one or more images",
          };
        }
      }

      // Insert image records
      if (uploadedImages.length > 0) {
        const { error: imagesError } = await supabase
          .from("post_images")
          .insert(
            uploadedImages.map((img) => ({
              post_id: newPost.id,
              image_url: img.url,
              position: img.position,
            }))
          );

        if (imagesError) {
          console.error("Failed to save image records:", imagesError);
          // Clean up
          await supabase.from("posts").delete().eq("id", newPost.id);
          return { success: false, error: "Failed to save image records" };
        }
      }

      // Insert audience records if not entire room
      if (!isEntireRoom && selectedChildren.length > 0) {
        const { error: audienceError } = await supabase
          .from("post_audience")
          .insert(
            selectedChildren.map((childId) => ({
              post_id: newPost.id,
              child_id: childId,
            }))
          );

        if (audienceError) {
          console.error("Failed to save audience records:", audienceError);
          // Don't fail the whole operation, just log it
        }
      }

      return { success: true, postId: newPost.id };
    } else {
      // No images, create post directly
      const { data: newPost, error: postError } = await supabase
        .from("posts")
        .insert({
          author_id: user.id,
          room_id: roomId,
          post_type: postType,
          body: body.trim(),
          is_entire_room: isEntireRoom,
        })
        .select()
        .single();

      if (postError || !newPost) {
        console.error("Failed to create post:", postError);
        return { success: false, error: "Failed to create post" };
      }

      // Insert audience records if not entire room
      if (!isEntireRoom && selectedChildren.length > 0) {
        const { error: audienceError } = await supabase
          .from("post_audience")
          .insert(
            selectedChildren.map((childId) => ({
              post_id: newPost.id,
              child_id: childId,
            }))
          );

        if (audienceError) {
          console.error("Failed to save audience records:", audienceError);
          // Don't fail the whole operation, just log it
        }
      }

      return { success: true, postId: newPost.id };
    }
  } catch (error) {
    console.error("Unexpected error creating post:", error);
    return { success: false, error: "An unexpected error occurred" };
  }
}
