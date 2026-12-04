export enum NoticeType {
  ANNOUNCEMENT = "announcement",
  MARKSHEET = "marksheet",
  GRADES = "grades",
  EVENT = "event",
  HOLIDAY = "holiday",
  URGENT = "urgent",
  OTHER = "other",
}

export enum NoticeAudience {
  ALL = "all",
  TEACHERS = "teachers",
  STUDENTS = "students",
  PARENTS = "parents",
  STAFF = "staff",
}

/**
 * Maps a user's role to the notice audience they belong to. Roles are singular
 * ("teacher") while audiences are plural ("teachers"), so passing the raw role
 * as a filter hits an invalid audience. The backend auto-includes "all"-audience
 * notices, so callers only need to resolve the role-specific bucket.
 */
export const roleToAudience = (role?: string): NoticeAudience => {
  switch (role) {
    case "teacher":
      return NoticeAudience.TEACHERS;
    case "student":
      return NoticeAudience.STUDENTS;
    case "parent":
    case "guardian":
      return NoticeAudience.PARENTS;
    case "director":
    case "manager":
      return NoticeAudience.STAFF;
    default:
      return NoticeAudience.STAFF;
  }
};

export enum PriorityLevel {
  LOW = "low",
  NORMAL = "normal",
  HIGH = "high",
  CRITICAL = "critical",
}

export interface IAttachment {
  name: string;
  url: string;
  fileType: "image" | "pdf" | "excel" | "doc" | "other";
  size?: number;
}

export interface IExternalLink {
  label: string;
  url: string;
}

export interface INotice {
  _id?: string;
  title: string;
  content?: string;
  type: NoticeType;
  priority: PriorityLevel;
  targetAudience: NoticeAudience[];
  attachments: IAttachment[];
  links: IExternalLink[];
  createdBy: string | { _id: string; fullname: string; role: string };
  expiresAt?: Date | string;
  isPinned: boolean;
  isActive: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}
