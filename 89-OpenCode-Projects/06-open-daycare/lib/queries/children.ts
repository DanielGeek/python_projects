import "server-only";

import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

export type ChildRow = {
  id: string;
  room_id: string;
  full_name: string;
  birth_date: string;
  enrolled_at: string;
  medical_notes: string | null;
  allergy_tags: string[] | null;
  photo_consent: boolean;
  status: "active" | "archived";
  created_at: string;
  updated_at: string;
};

export type RoomRow = {
  id: string;
  daycare_id: string;
  name: string;
  created_at: string;
};

export type ChildWithRoom = ChildRow & {
  rooms: { name: string };
};

export type ChildrenByRoom = {
  room: { id: string; name: string };
  children: ChildRow[];
};

export type CreateChildInput = {
  room_id: string;
  full_name: string;
  birth_date: string;
  medical_notes?: string;
  allergy_tags?: string[];
};

export async function getDaycareId(): Promise<string | null> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: userData } = await supabase
    .from("users")
    .select("daycare_id")
    .eq("id", user.id)
    .single();

  return userData?.daycare_id ?? null;
}

export async function getRooms(daycareId: string): Promise<RoomRow[]> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .eq("daycare_id", daycareId)
    .order("name");

  if (error) {
    console.error("Error fetching rooms:", error);
    return [];
  }

  return data || [];
}

export async function getChildrenByRoom(
  daycareId: string,
  status: "active" | "archived" = "active"
): Promise<ChildrenByRoom[]> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Get all rooms for this daycare
  const { data: rooms, error: roomsError } = await supabase
    .from("rooms")
    .select("id, name")
    .eq("daycare_id", daycareId)
    .order("name");

  if (roomsError) {
    console.error("Error fetching rooms:", roomsError);
    return [];
  }

  if (!rooms || rooms.length === 0) return [];

  // Get all children for these rooms
  const roomIds = rooms.map((r) => r.id);
  const { data: children, error: childrenError } = await supabase
    .from("children")
    .select("*")
    .in("room_id", roomIds)
    .eq("status", status)
    .order("full_name");

  if (childrenError) {
    console.error("Error fetching children:", childrenError);
    return [];
  }

  // Group children by room
  const childrenByRoom: ChildrenByRoom[] = rooms.map((room) => ({
    room: { id: room.id, name: room.name },
    children: (children || []).filter((c: ChildRow) => c.room_id === room.id),
  }));

  // Filter out rooms with no children
  return childrenByRoom.filter((group) => group.children.length > 0);
}

export async function getChildById(
  childId: string
): Promise<ChildWithRoom | null> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase
    .from("children")
    .select("*, rooms!inner(name)")
    .eq("id", childId)
    .single();

  if (error) {
    console.error("Error fetching child:", error);
    return null;
  }

  return data;
}

export async function createChild(
  input: CreateChildInput
): Promise<ChildRow | null> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase
    .from("children")
    .insert([
      {
        room_id: input.room_id,
        full_name: input.full_name,
        birth_date: input.birth_date,
        enrolled_at: new Date().toISOString().split("T")[0], // Today
        medical_notes: input.medical_notes || null,
        allergy_tags: input.allergy_tags || [],
        photo_consent: true,
        status: "active",
      },
    ])
    .select()
    .single();

  if (error) {
    console.error("Error creating child:", error);
    return null;
  }

  return data;
}
