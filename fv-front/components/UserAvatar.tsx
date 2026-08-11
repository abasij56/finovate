import React, { useEffect, useState } from "react";
import { User } from "lucide-react";
import { fetchAvatarObjectUrl } from "../lib/api/client";

interface UserAvatarProps {
  fullName: string;
  hasAvatar?: boolean;
  size?: number;
  className?: string;
  cacheKey?: string | number;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return parts[0]?.[0]?.toUpperCase() ?? "?";
}

const UserAvatar: React.FC<UserAvatarProps> = ({
  fullName,
  hasAvatar = false,
  size = 40,
  className = "",
  cacheKey,
}) => {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!hasAvatar) {
      setSrc((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }

    let cancelled = false;

    void fetchAvatarObjectUrl(cacheKey).then((url) => {
      if (cancelled) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      setSrc((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    });

    return () => {
      cancelled = true;
      setSrc((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, [hasAvatar, cacheKey]);

  const style = { width: size, height: size };

  if (src) {
    return (
      <img
        src={src}
        alt={fullName}
        style={style}
        className={`rounded-xl object-cover border-2 border-slate-100 shadow-sm shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      style={style}
      className={`rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-bold flex items-center justify-center border-2 border-slate-100 shadow-sm shrink-0 ${className}`}
      aria-label={fullName}
    >
      {fullName.trim() ? (
        <span style={{ fontSize: Math.max(10, size * 0.32) }}>
          {getInitials(fullName)}
        </span>
      ) : (
        <User size={Math.max(14, size * 0.45)} />
      )}
    </div>
  );
};

export default UserAvatar;
