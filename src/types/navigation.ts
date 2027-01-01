import type { LucideIcon } from 'lucide-react';

export interface NavItemConfig {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  section: string;
  description: string;
  breadcrumb: string[];
  badge?: string;
}

export interface NavSectionConfig {
  id: string;
  label: string;
  items: NavItemConfig[];
}
