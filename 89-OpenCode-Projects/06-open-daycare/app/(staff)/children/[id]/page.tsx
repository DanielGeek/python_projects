"use cache: private";

import { notFound } from "next/navigation";
import { getChildById } from "@/lib/queries/children";
import { getParentsByChild } from "@/lib/queries/parents";
import ChildProfileContent from "./page-content";

export const instant = false;

type ChildProfilePageProps = {
  params: Promise<{ id: string }>;
};

export default async function ChildProfilePage({
  params,
}: ChildProfilePageProps) {
  const { id } = await params;
  const child = await getChildById(id);

  if (!child) {
    notFound();
  }

  const parents = await getParentsByChild(child.id);

  return <ChildProfileContent child={child} parents={parents} />;
}
