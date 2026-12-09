import api from "../../utils/axios";

export interface AdminReview {
  id: string;
  productId: string;
  productName: string;
  customerName: string;
  rating: number;
  title: string;
  body: string;
  status: "Pending" | "Approved" | "Rejected";
  adminReply: string | null;
  createdAt: string;
}

export interface AdminQnA {
  id: string;
  productId: string;
  productName: string;
  customerName: string;
  question: string;
  answer: string | null;
  isPublished: boolean;
  createdAt: string;
}

export const getAdminReviews = (params?: {
  status?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: AdminReview[]; total: number }> =>
  api.get("/admin/reviews", { params }).then((r) => r.data);

// Backend uses a single PATCH /moderate endpoint with a Status field
export const approveReview = (id: string): Promise<void> =>
  api.patch(`/admin/reviews/${id}/moderate`, { status: "Approved" }).then(() => {});

export const rejectReview = (id: string, note?: string): Promise<void> =>
  api.patch(`/admin/reviews/${id}/moderate`, { status: "Rejected", note }).then(() => {});

// Backend does not have a separate reply endpoint; use moderation note field
export const replyToReview = (id: string, reply: string): Promise<void> =>
  api.patch(`/admin/reviews/${id}/moderate`, { status: "Approved", note: reply }).then(() => {});

// Backend uses /admin/questions (not /admin/qna)
export const getAdminQnAs = (params?: {
  answered?: boolean;
  page?: number;
  pageSize?: number;
}): Promise<{ items: AdminQnA[]; total: number }> =>
  api.get("/admin/questions", { params }).then((r) => r.data);

export const answerQuestion = (id: string, answer: string): Promise<void> =>
  api.patch(`/admin/questions/${id}`, { answer }).then(() => {});

export const publishQnA = (id: string): Promise<void> =>
  api.patch(`/admin/questions/${id}`, { isPublished: true }).then(() => {});

export const deleteQnA = (id: string): Promise<void> =>
  api.delete(`/admin/questions/${id}`).then(() => {});
