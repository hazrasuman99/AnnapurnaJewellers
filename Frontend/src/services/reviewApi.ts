import api from "../utils/axios";

export interface Review {
  id: string;
  productId: string;
  userId: string;
  reviewerName: string;
  rating: number;
  title: string | null;
  body: string | null;
  isVerifiedPurchase: boolean;
  status: "Pending" | "Approved" | "Rejected" | "Deleted";
  helpfulVotes: number;
  mediaUrlsJson: string | null;
  createdAt: string;
  reply?: { body: string; replierName: string; createdAt: string } | null;
}

export interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingBreakdown: Record<number, number>;
}

export interface ProductQuestion {
  id: string;
  productId: string;
  askerName: string;
  body: string;
  status: "Open" | "Answered" | "Closed";
  createdAt: string;
  answers: ProductAnswer[];
}

export interface ProductAnswer {
  id: string;
  answererName: string;
  body: string;
  isFromAdmin: boolean;
  helpfulVotes: number;
  createdAt: string;
}

// Some list endpoints return a page object ({ items, total, ... }); accept either shape.
const asList = <T,>(data: unknown): T[] =>
  Array.isArray(data) ? (data as T[]) : ((data as { items?: T[] })?.items ?? []);

export const getProductReviews = (productId: string): Promise<Review[]> =>
  api.get(`/products/${productId}/reviews`).then((r) => asList(r.data));

export const submitReview = (
  productId: string,
  payload: { rating: number; title?: string; body?: string; mediaUrls?: string[]; orderId?: string }
) => api.post(`/products/${productId}/reviews`, payload);

export const voteHelpful = (productId: string, reviewId: string) =>
  api.post(`/products/${productId}/reviews/${reviewId}/helpful`);

export const reportReview = (
  productId: string,
  reviewId: string,
  reason: string,
  details?: string
) => api.post(`/products/${productId}/reviews/${reviewId}/report`, { reason, details });

export const getProductQuestions = (productId: string): Promise<ProductQuestion[]> =>
  api.get(`/products/${productId}/questions`).then((r) => asList(r.data));

export const askQuestion = (productId: string, body: string) =>
  api.post(`/products/${productId}/questions`, { body });

export const voteAnswerHelpful = (productId: string, questionId: string, answerId: string) =>
  api.post(`/products/${productId}/questions/${questionId}/answers/${answerId}/helpful`);
