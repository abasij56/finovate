import { OrgPermission } from '@prisma/client';

/** Permissions that may be assigned to MEMBER users (not OWNER-only). */
export const ASSIGNABLE_ORG_PERMISSIONS: OrgPermission[] = [
  OrgPermission.DATA_ENTRY,
  OrgPermission.DASHBOARD_VIEW,
  OrgPermission.ANALYSIS_VIEW,
  OrgPermission.AI_USE,
];

export const ALL_ORG_PERMISSIONS: OrgPermission[] = [
  ...ASSIGNABLE_ORG_PERMISSIONS,
  OrgPermission.MEMBERS_MANAGE,
];

export const ORG_PERMISSION_LABELS: Record<OrgPermission, string> = {
  [OrgPermission.DATA_ENTRY]: 'ورود اطلاعات',
  [OrgPermission.DASHBOARD_VIEW]: 'مشاهده داشبوردها',
  [OrgPermission.ANALYSIS_VIEW]: 'تحلیل و گزارش',
  [OrgPermission.AI_USE]: 'تحلیل استراتژیک AI',
  [OrgPermission.MEMBERS_MANAGE]: 'مدیریت اعضا',
};

export function missingPermissionMessage(permission: OrgPermission): string {
  const label = ORG_PERMISSION_LABELS[permission] ?? permission;
  return `دسترسی «${label}» برای حساب شما فعال نیست.`;
}

export function missingAnyPermissionMessage(
  permissions: OrgPermission[],
): string {
  const labels = permissions
    .map((p) => ORG_PERMISSION_LABELS[p] ?? p)
    .join(' یا ');
  return `برای این عملیات به یکی از دسترسی‌های «${labels}» نیاز است.`;
}
