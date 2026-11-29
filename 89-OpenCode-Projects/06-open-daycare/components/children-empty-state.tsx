import Link from "next/link";

export default function ChildrenEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      {/* Illustration placeholder */}
      <div className="mb-6 flex h-[160px] w-[160px] items-center justify-center rounded-full bg-[#FBE3D8]">
        <svg
          width="80"
          height="80"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#EE8164"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="9" cy="7" r="3" />
          <circle cx="17" cy="9" r="2.4" />
          <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 20a5 5 0 0 1 5.5-4.9" />
        </svg>
      </div>

      <h2 className="mb-2 font-display text-[22px] font-semibold text-foreground">
        No children yet
      </h2>
      <p className="mb-6 max-w-[300px] text-[14.5px] text-muted-strong">
        Start by adding your first child to the daycare. You can add as many as
        you need.
      </p>

      <Link
        href="/add-child"
        className="flex items-center gap-2 rounded-[14px] bg-gradient-to-b from-[#F4977E] to-[#EE8164] px-[22px] py-3 font-extrabold text-[14.5px] text-white shadow-[0_8px_18px_-8px_rgba(238,129,100,0.7)]"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        Add child
      </Link>
    </div>
  );
}
