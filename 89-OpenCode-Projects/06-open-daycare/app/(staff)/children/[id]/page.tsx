"use cache: private";

import { notFound } from "next/navigation";
import { getChildById } from "@/lib/queries/children";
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

  return <ChildProfileContent child={child} />;
}
