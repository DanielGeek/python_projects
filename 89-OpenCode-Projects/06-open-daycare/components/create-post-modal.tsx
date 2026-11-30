"use client";

import { useState, useEffect, useRef, memo } from "react";
import { mockChildren } from "@/lib/mock-children";
import { createPost } from "@/lib/actions/posts";

type PostType = "meal" | "nap" | "activity" | "milestone" | "mood" | "photo" | "announcement";

const POST_TYPES: { id: PostType; label: string; bg: string; text: string }[] = [
  { id: "meal",         label: "Meal",        bg: "#9A7B1E",  text: "#fff" },
  { id: "nap",          label: "Nap",         bg: "#E7DCF6",  text: "#7B5FC0" },
  { id: "activity",     label: "Activity",    bg: "#2E89A6",  text: "#fff" },
  { id: "milestone",    label: "Milestone",   bg: "#CFEBD8",  text: "#3E9B6C" },
  { id: "mood",         label: "Mood",        bg: "#F9D2DE",  text: "#C56486" },
  { id: "photo",        label: "Photo",       bg: "#FBD8CC",  text: "#D9684A" },
  { id: "announcement", label: "Announcement",bg: "#CCD8F4",  text: "#4E72C8" },
];

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];
const MAX_BODY_LENGTH = 500;

type CreatePostModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onPostCreated?: () => void;
};

const CreatePostModal = memo(function CreatePostModal({
  isOpen,
  onClose,
  onPostCreated,
}: CreatePostModalProps) {
  const [selectedChildren, setSelectedChildren] = useState<string[]>([]);
  const [isEntireRoom, setIsEntireRoom] = useState(true);
  const [selectedType, setSelectedType] = useState<PostType>("activity");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isPublishEnabled = description.trim().length > 0 && !isSubmitting;

  // Reset form state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedChildren([]);
      setIsEntireRoom(true);
      setSelectedType("activity");
      setDescription("");
      setImages([]);
      setImagePreviews([]);
      setIsSubmitting(false);
      setToast(null);
    }
  }, [isOpen]);

  // Auto-dismiss toast after 3 seconds
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Prevent body scroll when modal is open, compensating for scrollbar width
  useEffect(() => {
    if (!isOpen) return;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    document.body.style.paddingRight = `${scrollbarWidth}px`;
    return () => {
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
    };
  }, [isOpen]);

  // Handle Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  const handleChildClick = (childId: string) => {
    setIsEntireRoom(false);
    setSelectedChildren((prev) =>
      prev.includes(childId)
        ? prev.filter((id) => id !== childId)
        : [...prev, childId]
    );
  };

  const handleEntireRoomClick = () => {
    setIsEntireRoom(true);
    setSelectedChildren([]);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Check if adding these files would exceed max
    if (images.length + files.length > MAX_IMAGES) {
      setToast({
        message: `Maximum ${MAX_IMAGES} images allowed`,
        type: "error",
      });
      return;
    }

    // Validate each file
    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setToast({
          message: `Invalid file type: ${file.name}. Allowed: JPG, PNG, WebP, HEIC`,
          type: "error",
        });
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        setToast({
          message: `File too large: ${file.name}. Maximum size is 10 MB`,
          type: "error",
        });
        return;
      }
    }

    // Add files and create previews
    setImages((prev) => [...prev, ...files]);
    
    // Create preview URLs
    const newPreviews = files.map((file) => URL.createObjectURL(file));
    setImagePreviews((prev) => [...prev, ...newPreviews]);

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => {
      // Revoke the URL to free memory
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handlePublish = async () => {
    if (!isPublishEnabled) return;

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("body", description);
      formData.append("post_type", selectedType);
      formData.append("is_entire_room", isEntireRoom.toString());
      
      // Add selected children if not entire room
      if (!isEntireRoom) {
        selectedChildren.forEach((childId) => {
          formData.append("selected_children", childId);
        });
      }

      // Add images
      images.forEach((file) => {
        formData.append("images", file);
      });

      const result = await createPost(formData);

      if (result.success) {
        setToast({ message: "Post published", type: "success" });
        // Close modal after a short delay to show success toast
        setTimeout(() => {
          onClose();
          onPostCreated?.();
        }, 500);
      } else {
        setToast({ message: result.error || "Failed to create post", type: "error" });
        setIsSubmitting(false);
      }
    } catch (error) {
      console.error("Error creating post:", error);
      setToast({ message: "An unexpected error occurred", type: "error" });
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-5 md:p-10">
      {/* Backdrop - click to close */}
      <div
        className="fixed inset-0 bg-black/40"
        onClick={isSubmitting ? undefined : onClose}
        aria-hidden="true"
      />

      {/* Modal content - stop propagation to prevent backdrop from closing */}
      <div
        className="relative w-full max-w-[min(580px,90%)] rounded-3xl border border-[#ECE0D0] bg-[#FBF4EC] shadow-[0_20px_50px_-24px_rgba(63,54,46,0.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-[26px] py-5 border-b border-[#ECE0D0]">
          <button
            type="button"
            onClick={isSubmitting ? undefined : onClose}
            disabled={isSubmitting}
            className="cursor-pointer bg-transparent border-none text-[#94887B] font-bold text-[15px] hover:text-[#6E6359] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Cancel and close modal"
          >
            Cancel
          </button>
          <span className="font-[var(--font-fredoka)] font-semibold text-[18px] text-[#3F362E]">
            New post
          </span>
          <button
            type="button"
            onClick={handlePublish}
            disabled={!isPublishEnabled}
            className={`flex items-center gap-2 cursor-pointer border-none bg-transparent font-extrabold text-[15px] transition-opacity ${
              !isPublishEnabled
                ? "cursor-not-allowed opacity-50 pointer-events-none"
                : "hover:opacity-80"
            } text-[#D9583C]`}
            aria-label="Publish post"
          >
            {isSubmitting && (
              <svg
                className="animate-spin h-4 w-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            )}
            Publish
          </button>
        </div>

        {/* Form content */}
        <div className="px-[26px] py-[22px]">
          {/* TO selector */}
          <div className="mb-[22px]">
            <div className="text-xs font-extrabold tracking-[0.7px] text-[#94887B] mb-[10px]">
              TO
            </div>
            <div className="flex flex-wrap gap-[9px]">
              {mockChildren.map((child) => {
                const isSelected = selectedChildren.includes(child.id);
                return (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => handleChildClick(child.id)}
                    disabled={isSubmitting}
                    className={`flex cursor-pointer items-center gap-2 rounded-full border-[1.5px] px-[14px] py-[6px] pl-[6px] font-bold text-[14px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      isSelected
                        ? "border-[#3F362E] bg-[#3F362E] text-white"
                        : "border-[#ECE0D0] bg-[#FFFDF9] text-[#6E6359]"
                    }`}
                  >
                    <span
                      className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full font-[var(--font-fredoka)] text-[13px] font-semibold"
                      style={{
                        backgroundColor: child.avatarColor,
                        color: child.textColor,
                      }}
                    >
                      {child.initial}
                    </span>
                    {child.name.split(" ")[0]}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleEntireRoomClick}
                disabled={isSubmitting}
                className={`cursor-pointer rounded-full border-[1.5px] px-4 py-[6px] font-bold text-[14px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  isEntireRoom
                    ? "border-[#3F362E] bg-[#3F362E] text-white"
                    : "border-[#ECE0D0] bg-[#FFFDF9] text-[#6E6359]"
                }`}
              >
                Entire room
              </button>
            </div>
          </div>

          {/* TYPE selector */}
          <div className="mb-[22px]">
            <div className="text-xs font-extrabold tracking-[0.7px] text-[#94887B] mb-[10px]">
              TYPE
            </div>
            <div className="flex flex-wrap gap-[9px]">
              {POST_TYPES.map((type) => {
                const isSelected = selectedType === type.id;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setSelectedType(type.id)}
                    disabled={isSubmitting}
                    className="cursor-pointer rounded-full border-none px-4 py-2 font-extrabold text-[13.5px] transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: isSelected ? type.bg : "#FFFDF9",
                      color: isSelected ? type.text : "#6E6359",
                      border: isSelected ? "none" : "1.5px solid #ECE0D0",
                    }}
                  >
                    {type.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description field */}
          <div className="mb-[22px]">
            <div className="text-xs font-extrabold tracking-[0.7px] text-[#94887B] mb-[10px]">
              DESCRIPTION
            </div>
            <textarea
              placeholder="Share how today went…"
              value={description}
              onChange={(e) => {
                if (e.target.value.length <= MAX_BODY_LENGTH) {
                  setDescription(e.target.value);
                }
              }}
              disabled={isSubmitting}
              className="w-full min-h-[120px] resize-y rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white px-4 py-[14px] text-[15px] leading-[1.5] text-[#3F362E] placeholder:text-[#B6A99B] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
              maxLength={MAX_BODY_LENGTH}
            />
            <div className="mt-1 text-right text-xs text-[#94887B]">
              {description.length}/{MAX_BODY_LENGTH}
            </div>
          </div>

          {/* Photos section */}
          <div>
            <div className="text-xs font-extrabold tracking-[0.7px] text-[#94887B] mb-[10px]">
              PHOTOS
            </div>
            <div className="flex flex-wrap gap-3">
              {/* Image previews */}
              {imagePreviews.map((preview, index) => (
                <div
                  key={index}
                  className="relative h-24 w-24 rounded-[14px] overflow-hidden border border-[#ECE0D0]"
                >
                  <img
                    src={preview}
                    alt={`Preview ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {!isSubmitting && (
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(index)}
                      className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                      aria-label="Remove image"
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}

              {/* Add photo button */}
              {images.length < MAX_IMAGES && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSubmitting}
                  className="flex h-24 w-24 flex-col items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-[#DBCDBA] bg-[#F4ECE1] text-[#B0A290] hover:bg-[#EDE4D7] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#C5503A"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  <span className="text-[12px]">Add</span>
                </button>
              )}

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                disabled={isSubmitting}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Toast notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[60] rounded-lg px-6 py-4 shadow-lg ${
            toast.type === "success"
              ? "bg-[#3E9B6C] text-white"
              : "bg-[#D9583C] text-white"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
});

export default CreatePostModal;
