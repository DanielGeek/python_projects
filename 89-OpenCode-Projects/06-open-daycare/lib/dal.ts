import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

export const verifySession = cache(async () => {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { isAuth: false, userId: null };
  }

  return { isAuth: true, userId: user.id };
});

export const getUser = cache(async () => {
  const session = await verifySession();
  if (!session.isAuth) return null;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  return user;
});
