/** Client-safe paths of the personal panel (D-1702). */
export const VIEWER_HREF = "/viewer";
export const MY_JOB_HREF = "/viewer/job";
export const MY_REPORT_HREF = "/viewer/report-card";
export const MY_LEARNING_HREF = "/viewer/learning";
export const MY_ORGANIZING_HREF = "/viewer/organizing";
export const MY_MESSAGES_HREF = "/viewer/messages";
export const MY_FEEDBACK_HREF = "/viewer/feedback";

export const VIEWER_API = "/api/viewer";
export const myLicenseApi = (enrollmentId: string) => `${VIEWER_API}/enrollments/${enrollmentId}/license`;
export const myCertificatePrintHref = (id: string) => `${MY_ORGANIZING_HREF}/certificates/${id}/print`;
