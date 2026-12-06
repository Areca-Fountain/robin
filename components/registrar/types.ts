import type { Dispatch, SetStateAction } from "react";
import type { User } from "@supabase/supabase-js";

/** Free registrars can submit this many companies. */
export const FREE_LIMIT = 5;

export type AppStatus = "Pending" | "Under Review" | "Verified" | "Rejected";

export interface CompanyApplication {
  id: string;
  user_id?: string | null;
  registrar_user_id?: string | null;
  rep_name: string;
  rep_email: string;
  rep_role: string;
  rep_letter_url: string;
  company_name: string;
  company_email?: string;
  br_number: string;
  office_address?: string;
  contact_number?: string;
  br_document_url: string;
  kyc_document_url: string;
  wallet_address: string;
  signed_message: string;
  wallet_signature: string;
  status: AppStatus | string;
  created_at: string;
}

export interface RegistrarProfile {
  user_id: string;
  email?: string;
  username?: string | null;
  registrar_type: "Individual" | "Business";
  full_name: string;
  private_address: string;
  contact_number: string;
  nic_or_br_number: string;
  verification_doc_url: string;
  verification_status: "Unverified" | "Pending" | "Verified" | "Rejected" | string;
  subscription_plan: "Free" | "Premium";
  subscription_status: string;
}

export type SidebarSection =
  | "manage-submissions"
  | "add-submission"
  | "profile-settings"
  | "profile-verification"
  | "manage-subscription";

export type Feedback = { type: "success" | "error"; text: string } | null;

/** Everything the section components need from the page (data + the few shared actions). */
export interface RegistrarCtx {
  user: User;
  profile: RegistrarProfile;
  setProfile: Dispatch<SetStateAction<RegistrarProfile>>;
  applications: CompanyApplication[];
  setApplications: Dispatch<SetStateAction<CompanyApplication[]>>;
  appsLoading: boolean;
  reloadApplications: () => Promise<void>;
  reloadProfile: () => Promise<void>;
  /** Shows a toast. Pass null to clear it. */
  notify: (feedback: Feedback) => void;
  /** Switch the sidebar section. */
  go: (section: SidebarSection) => void;
  uploadDocumentFile: (file: File, folder: string) => Promise<string>;
}
