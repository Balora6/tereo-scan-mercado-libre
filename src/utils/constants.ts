export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  INTERNAL_SERVER_ERROR: 500,
};

export enum HTTP_METHOD {
  GET = "GET",
  POST = "POST",
  PUT = "PUT",
  PATCH = "PATCH",
  DELETE = "DELETE",
}

export const ScanType = {
  ASIN: "ASIN",
  KEYWORD: "KEYWORD",
  URL: "URL",
  SELLER: "SELLER",
  ITEM_ID: "ITEM_ID",
} as const;

export type ScanType = typeof ScanType[keyof typeof ScanType];

export const ScanStatus = {
  PENDING: "PENDING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
  IN_PROGRESS: "IN_PROGRESS",
} as const;

export type ScanStatus = typeof ScanStatus[keyof typeof ScanStatus];

export enum AuthenticityStatus {
  Authentic = "Authentic",
  Counterfeit = "Counterfeit",
  Unverified = "Unverified",
  Verified = "Verified",
  MateriallyDifferent = "MateriallyDifferent",
}

export enum BuyBoxStatus {
  Yes = "Yes",
  No = "No",
  NA = "NA",
  Suppressed = "Suppressed",
}

export enum EnforcementStatus {
  None = "None",
  Open = "Open",
  Pending = "Pending",
  Resolved = "Resolved",
}

export enum ListingStatus {
  Limbo = "Limbo",
  New = "New",
  Verifying = "Verifying",
  Authorized = "Authorized",
  Unauthorized = "Unauthorized",
  Review = "Review",
  Rejected = "Rejected",
  Pending = "Pending",
}

export enum MAPComplianceStatus {
  Compliant = "Compliant",
  Violating = "Violating",
  NA = "NA",
}

export enum SellerStatus {
  Limbo = "Limbo",
  Notified = "Notified",
  New = "New",
  Authorized = "Authorized",
  Unauthorized = "Unauthorized",
  Review = "Review",
  Rejected = "Rejected",
  Verifying = "Verifying",
  Verified = "Verified",
}

export enum EnforcementAdminStageStatus {
  NotSubmitted = "NotSubmitted",
  Submitted = "Submitted",
  Review = "Review",
  NA = "NA",
  DoNotTakeAction = "DoNotTakeAction",
}

export enum ListingEnforcementStatus {
  NA = "NA",
  Trademark = "Trademark",
  Copyright = "Copyright",
  DesignPatent = "DesignPatent",
  UtilityPatent = "UtilityPatent",
  UnauthorizedBundle = "UnauthorizedBundle",
  DuplicateAsin = "DuplicateAsin",
  MateriallyDifferent = "MateriallyDifferent",
  Counterfeit = "Counterfeit",
}

export enum StageStatus {
  NA = "NA",
  Notice1 = "Notice1",
  Notice2 = "Notice2",
  TestBuy = "TestBuy",
  CAndD1 = "CAndD1",
  CAndD2 = "CAndD2",
  CAndD3 = "CAndD3",
  LegalReview = "LegalReview",
  Expired = "Expired",
  Enforce = "Enforce",
}

export enum ListingType {
  Main = "Main",
  Offer = "Offer",
}

export enum ListingHistoryActionType {
  StatusChanged = "StatusChanged",
  StageChanged = "StageChanged",
  MAPStatusChanged = "MAPStatusChanged",
  EnforcementChanged = "EnforcementChanged",
  AuthenticityChanged = "AuthenticityChanged",
  EnforceAdminStageChanged = "EnforceAdminStageChanged",
  ReListingChanged = "ReListingChanged",
  PriorityChanged = "PriorityChanged",
  StateChanged = "StateChanged",
  SellerCommentAdded = "SellerCommentAdded",
  ScannedDetected = "ScannedDetected",
  FirstDetected = "FirstDetected",
  MAPCompliance = "MAPCompliance",
  BuyBoxWinChanged = "BuyBoxWinChanged",
  BuyBoxLostChanged = "BuyBoxLostChanged",
  WinRateChanged = "WinRateChanged",
}

export enum SellerHistoryActionType {
  StatusChanged = "StatusChanged",
  StageChanged = "StageChanged",
  PriorityChanged = "PriorityChanged",
  MAPStatusChanged = "MAPStatusChanged",
  InvestigationStatusChanged = "InvestigationStatusChanged",
  KnowsCounterfeitChanged = "KnowsCounterfeitChanged",
  AdminStageStatusChanged = "AdminStageStatusChanged",
  StateChanged = "StateChanged",
  CommentAdded = "CommentAdded",
  ScannedDetected = "ScannedDetected",
  FirstDetected = "FirstDetected",
  BuyBoxWinChanged = "BuyBoxWinChanged",
  BuyBoxLostChanged = "BuyBoxLostChanged",
  WinRateChanged = "WinRateChanged",
}
