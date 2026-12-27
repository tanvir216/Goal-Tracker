"use client";
import { useEffect, useState } from "react";
import { avatarInitial } from "@/lib/avatar";

// Round profile photo from a link. If there is no link, or the link is
// broken, it falls back to the first letter of the name.
export default function Avatar({ user, size = 32, textClass = "text-sm", ringClass = "" }) {
  const src = user?.avatarUrl || user?.avatar || "";
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initial = avatarInitial(user?.name, user?.email);
  const showPhoto = Boolean(src) && !failed;

  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-volt-400 font-black text-ink-900 ${textClass} ${ringClass}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {showPhoto ? (
        // Plain img on purpose: the photo is an external link the user pasted,
        // so it must not go through any upload/storage pipeline.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initial
      )}
    </span>
  );
}
