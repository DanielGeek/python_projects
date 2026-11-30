import React from "react";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import type { PostWithImages, PostType } from "@/lib/queries/posts";

type PostTypeStyle = {
  badgeLabel: string;
  badgeBackground: string;
  badgeColor: string;
  avatarBackground: string;
  avatarColor: string;
};

const POST_TYPE_STYLES: Record<PostType, PostTypeStyle> = {
  meal: {
    badgeLabel: "MEAL",
    badgeBackground: "#F9D2DE",
    badgeColor: "#C56486",
    avatarBackground: "#F9D2DE",
    avatarColor: "#C56486",
  },
  nap: {
    badgeLabel: "NAP",
    badgeBackground: "#E7DCF6",
    badgeColor: "#7B5FC0",
    avatarBackground: "#E7DCF6",
    avatarColor: "#7B5FC0",
  },
  activity: {
    badgeLabel: "ACTIVITY",
    badgeBackground: "#C7E7F1",
    badgeColor: "#2E89A6",
    avatarBackground: "#A9D9E8",
    avatarColor: "#1F7A93",
  },
  milestone: {
    badgeLabel: "MILESTONE",
    badgeBackground: "#CFEBD8",
    badgeColor: "#3E9B6C",
    avatarBackground: "#A9D9E8",
    avatarColor: "#1F7A93",
  },
  mood: {
    badgeLabel: "MOOD",
    badgeBackground: "#FBD8CC",
    badgeColor: "#D9684A",
    avatarBackground: "#FBD8CC",
    avatarColor: "#D9684A",
  },
  photo: {
    badgeLabel: "PHOTO",
    badgeBackground: "#CCD8F4",
    badgeColor: "#4E72C8",
    avatarBackground: "#CCD8F4",
    avatarColor: "#4E72C8",
  },
  announcement: {
    badgeLabel: "ANNOUNCEMENT",
    badgeBackground: "#CCD8F4",
    badgeColor: "#4E72C8",
    avatarBackground: "#CCD8F4",
    avatarColor: "#4E72C8",
  },
};

const MEGAPHONE_ICON = (
  <svg
    aria-hidden="true"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m3 11 18-5v12L3 14v-3zM11.6 16.8a3 3 0 1 1-5.8-1.6" />
  </svg>
);

const HEART_ICON = (
  <svg
    aria-hidden="true"
    width="19"
    height="19"
    viewBox="0 0 24 24"
    fill="#E0654A"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z" />
  </svg>
);

const COMMENT_ICON = (
  <svg
    aria-hidden="true"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8z" />
  </svg>
);

interface PostCardProps {
  post: PostWithImages;
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export const PostCard = React.memo(function PostCard({ post }: PostCardProps) {
  const typeStyle = POST_TYPE_STYLES[post.post_type];
  const authorInitial = post.author.full_name.charAt(0).toUpperCase();

  // Build audience text
  let audienceText = "To: entire room";
  if (!post.is_entire_room && post.audience && post.audience.length > 0) {
    if (post.audience.length === 1) {
      audienceText = `To: ${post.audience[0].children.full_name}'s family`;
    } else if (post.audience.length === 2) {
      const names = post.audience.map((a) => a.children.full_name).join(" and ");
      audienceText = `To: ${names}'s families`;
    } else {
      audienceText = `To: ${post.audience.length} families`;
    }
  }

  return (
    <article className="rounded-[20px] border border-line bg-surface px-[22px] py-5 shadow-[0_4px_16px_-12px_rgba(120,90,60,.5)]">
      <header className="mb-[14px] flex flex-wrap items-center gap-3">
        <Avatar
          size={44}
          backgroundColor={typeStyle.avatarBackground}
          color={typeStyle.avatarColor}
          initial={authorInitial}
        />
        <div className="flex-auto">
          <div className="font-display text-[16.5px] font-semibold text-foreground">
            {post.author.full_name}
          </div>
          <div className="text-[12.5px] text-muted">
            {formatTimeAgo(post.created_at)} · posted by you
          </div>
        </div>
        <div
          className="flex items-center gap-[7px] rounded-full px-3 py-[6px]"
          style={{ backgroundColor: typeStyle.badgeBackground }}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: typeStyle.badgeColor }}
          />
          <span
            className="text-[12px] font-extrabold tracking-[0.5px]"
            style={{ color: typeStyle.badgeColor }}
          >
            {typeStyle.badgeLabel}
          </span>
        </div>
      </header>

      <div className="mb-[10px] text-[12.5px] text-muted">{audienceText}</div>
      <p className="m-0 text-[15.5px] leading-[1.55] text-foreground/80">
        {post.body}
      </p>

      {post.images.length > 0 && (
        <div className="mt-[14px] flex flex-wrap gap-3">
          {post.images.map((image) => (
            <img
              key={image.id}
              src={image.image_url}
              alt="Post image"
              className="h-[200px] w-auto max-w-full rounded-[16px] object-cover"
            />
          ))}
        </div>
      )}

      <footer className="mt-4 flex items-center gap-[18px] border-t border-[#F0E6D8] pt-[14px]">
        <span className="flex items-center gap-[7px] text-[14px] font-bold text-[#E0654A]">
          {HEART_ICON}
          0
        </span>
        <Link
          href="/post-detail"
          className="flex items-center gap-[7px] text-[14px] font-bold text-muted-strong"
        >
          {COMMENT_ICON}
          0
        </Link>
        <span className="flex-1" />
        <Link
          href="/create-post"
          className="text-[14px] font-extrabold text-[#C5503A]"
        >
          Edit
        </Link>
      </footer>
    </article>
  );
});
