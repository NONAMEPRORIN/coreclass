import { cn } from "@/lib/utils";

/** Renders a private campus-media object through the auth-gated signed URL proxy. */
export function mediaUrl(path: string | null | undefined) {
  if (!path) return null;
  return `/media/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export function MediaImage({
  path,
  alt,
  className,
  fallback,
}: {
  path: string | null | undefined;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
}) {
  const src = mediaUrl(path);
  if (!src) return <>{fallback ?? null}</>;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={cn("h-full w-full object-cover", className)}
    />
  );
}