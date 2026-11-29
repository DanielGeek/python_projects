"use cache: private";

import { redirect } from "next/navigation";
import { getDaycareId, getRooms } from "@/lib/queries/children";
import AddChildForm from "./AddChildForm";

export const instant = false;

export default async function AddChildPage() {
  const daycareId = await getDaycareId();
  if (!daycareId) redirect("/login");

  const rooms = await getRooms(daycareId);

  return <AddChildForm rooms={rooms} />;
}
