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

export const approveReview = (id: string): Promise<void> =>
  api.post(`/admin/reviews/${id}/approve`).then(() => {});

export const rejectReview = (id: string): Promise<void> =>
  api.post(`/admin/reviews/${id}/reject`).then(() => {});

export const replyToReview = (id: string, reply: string): Promise<void> =>
  api.post(`/admin/reviews/${id}/reply`, { reply }).then(() => {});

export const getAdminQnAs = (params?: {
  answered?: boolean;
  page?: number;
  pageSize?: number;
}): Promise<{ items: AdminQnA[]; total: number }> =>
  api.get("/admin/qna", { params }).then((r) => r.data);

export const answerQuestion = (id: string, answer: string): Promise<void> =>
  api.post(`/admin/qna/${id}/answer`, { answer }).then(() => {});

export const publishQnA = (id: string): Promise<void> =>
  api.post(`/admin/qna/${id}/publish`).then(() => {});

export const deleteQnA = (id: string): Promise<void> =>
  api.delete(`/admin/qna/${id}`).then(() => {});
