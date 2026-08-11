import React from "react";
import { Building2 } from "lucide-react";

interface ActiveIndustryBannerProps {
  industryName: string;
  mode?: "list" | "form";
}

const ActiveIndustryBanner: React.FC<ActiveIndustryBannerProps> = ({
  industryName,
  mode = "list",
}) => (
  <div className="flex items-center gap-2.5 rounded-xl border border-blue-100 bg-blue-50 px-4 py-2.5">
    <Building2 size={16} className="text-blue-600 shrink-0" />
    <p className="text-sm text-blue-900">
      <span className="font-bold">صنعت فعال:</span> {industryName}
      <span className="text-blue-700/80 mr-2 text-xs">
        {mode === "form"
          ? "— در حال ورود اطلاعات برای این صنعت"
          : "— مشاهده اطلاعات این صنعت"}
      </span>
    </p>
  </div>
);

export default ActiveIndustryBanner;
