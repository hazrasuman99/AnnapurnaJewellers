import { useEffect, useState } from "react";
import {
  getAdminReviews,
  getAdminQnAs,
  approveReview,
  rejectReview,
  replyToReview,
  answerQuestion,
  publishQnA,
  deleteQnA,
  type AdminReview,
  type AdminQnA,
} from "../services/adminReviewApi";

type Tab = "reviews" | "qna";

const STAR = "★";
const STAR_EMPTY = "☆";

function Stars({ rating }: { rating: number }) {
  return (
    <span className="text-amber-500 text-sm">
      {Array.from({ length: 5 }, (_, i) =>
        i < rating ? STAR : STAR_EMPTY
      ).join("")}
    </span>
  );
}

export default function AdminReviews() {
  const [tab, setTab] = useState<Tab>("reviews");
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [qnas, setQnas] = useState<AdminQnA[]>([]);
  const [reviewStatus, setReviewStatus] = useState("Pending");
  const [qnaAnswered, setQnaAnswered] = useState("false");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Reply state
  const [replyTarget, setReplyTarget] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [answerTarget, setAnswerTarget] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    setLoading(true);
    if (tab === "reviews") {
      getAdminReviews({ status: reviewStatus, pageSize: 50 })
        .then((d) => setReviews(d.items))
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      getAdminQnAs({ answered: qnaAnswered === "true", pageSize: 50 })
        .then((d) => setQnas(d.items))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [tab, reviewStatus, qnaAnswered]);

  const handleApprove = async (id: string) => {
    await approveReview(id);
    setReviews((prev) => prev.map((r) => r.id === id ? { ...r, status: "Approved" } : r));
    showToast("Review approved ✓");
  };

  const handleReject = async (id: string) => {
    await rejectReview(id);
    setReviews((prev) => prev.map((r) => r.id === id ? { ...r, status: "Rejected" } : r));
    showToast("Review rejected");
  };

  const handleReply = async (id: string) => {
    if (!replyText.trim()) return;
    await replyToReview(id, replyText);
    setReviews((prev) => prev.map((r) => r.id === id ? { ...r, adminReply: replyText } : r));
    setReplyTarget(null);
    setReplyText("");
    showToast("Reply posted ✓");
  };

  const handleAnswer = async (id: string) => {
    if (!answerText.trim()) return;
    await answerQuestion(id, answerText);
    setQnas((prev) => prev.map((q) => q.id === id ? { ...q, answer: answerText } : q));
    setAnswerTarget(null);
    setAnswerText("");
    showToast("Answer posted ✓");
  };

  const handlePublishQnA = async (id: string) => {
    await publishQnA(id);
    setQnas((prev) => prev.map((q) => q.id === id ? { ...q, isPublished: true } : q));
    showToast("Q&A published ✓");
  };

  const handleDeleteQnA = async (id: string) => {
    await deleteQnA(id);
    setQnas((prev) => prev.filter((q) => q.id !== id));
    showToast("Q&A deleted");
  };

  return (
    <div className="p-6 space-y-5">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-xl bg-gray-900 text-white px-4 py-2.5 text-sm shadow-lg">
          {toast}
        </div>
      )}

      <h1 className="text-xl font-bold text-gray-900">Reviews & Q&A</h1>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {(["reviews", "qna"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => { setTab(t); setLoading(true); }}
            className={`rounded-lg px-5 py-2 text-sm font-medium transition ${
              tab === t ? "bg-white shadow text-gray-900" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {t === "reviews" ? "Reviews" : "Q&A"}
          </button>
        ))}
      </div>

      {/* Reviews tab */}
      {tab === "reviews" && (
        <>
          <div className="flex gap-2">
            {["Pending", "Approved", "Rejected"].map((s) => (
              <button
                key={s}
                onClick={() => setReviewStatus(s)}
                className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                  reviewStatus === s
                    ? "bg-gray-900 text-white border-gray-900"
                    : "border-gray-300 text-gray-600 hover:border-gray-500"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <div key={i} className="animate-pulse h-28 rounded-xl bg-gray-100" />)}
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-xl border border-dashed p-12 text-center text-gray-400">
              <p className="text-3xl mb-2">⭐</p>
              <p>No {reviewStatus.toLowerCase()} reviews</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <div key={r.id} className="bg-white rounded-xl border p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Stars rating={r.rating} />
                        <span className="text-xs text-gray-400">{r.customerName}</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          r.status === "Approved" ? "bg-green-100 text-green-700"
                          : r.status === "Rejected" ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                        }`}>{r.status}</span>
                      </div>
                      <p className="text-sm font-semibold text-gray-900">{r.title}</p>
                      <p className="text-xs text-gray-400 mb-1">{r.productName}</p>
                      <p className="text-sm text-gray-700">{r.body}</p>
                      {r.adminReply && (
                        <div className="mt-2 rounded-lg bg-blue-50 border border-blue-100 px-3 py-2 text-xs text-blue-800">
                          <span className="font-semibold">Admin reply: </span>{r.adminReply}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 flex-shrink-0">
                      {r.status === "Pending" && (
                        <>
                          <button onClick={() => handleApprove(r.id)}
                            className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 transition">
                            Approve
                          </button>
                          <button onClick={() => handleReject(r.id)}
                            className="rounded-lg border border-red-300 text-red-600 px-3 py-1.5 text-xs hover:bg-red-50 transition">
                            Reject
                          </button>
                        </>
                      )}
                      {r.status === "Approved" && !r.adminReply && (
                        <button onClick={() => { setReplyTarget(r.id); setReplyText(""); }}
                          className="rounded-lg border border-gray-300 text-gray-600 px-3 py-1.5 text-xs hover:bg-gray-50 transition">
                          Reply
                        </button>
                      )}
                    </div>
                  </div>

                  {replyTarget === r.id && (
                    <div className="border-t pt-3 space-y-2">
                      <textarea
                        rows={3}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write your reply…"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => handleReply(r.id)}
                          disabled={!replyText.trim()}
                          className="rounded-lg bg-amber-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition">
                          Post Reply
                        </button>
                        <button onClick={() => setReplyTarget(null)} className="text-xs text-gray-500 hover:text-gray-700">
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Q&A tab */}
      {tab === "qna" && (
        <>
          <div className="flex gap-2">
            {[["false", "Unanswered"], ["true", "Answered"]].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setQnaAnswered(val)}
                className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                  qnaAnswered === val
                    ? "bg-gray-900 text-white border-gray-900"
                    : "border-gray-300 text-gray-600 hover:border-gray-500"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => <div key={i} className="animate-pulse h-24 rounded-xl bg-gray-100" />)}
            </div>
          ) : qnas.length === 0 ? (
            <div className="rounded-xl border border-dashed p-12 text-center text-gray-400">
              <p className="text-3xl mb-2">❓</p>
              <p>No questions in this filter</p>
            </div>
          ) : (
            <div className="space-y-4">
              {qnas.map((q) => (
                <div key={q.id} className="bg-white rounded-xl border p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-gray-400 mb-1">
                        {q.customerName} · {q.productName}
                      </p>
                      <p className="text-sm font-semibold text-gray-900">Q: {q.question}</p>
                      {q.answer && (
                        <p className="text-sm text-gray-700 mt-2">
                          <span className="font-medium text-amber-700">A: </span>{q.answer}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 flex-shrink-0">
                      {!q.answer && (
                        <button onClick={() => { setAnswerTarget(q.id); setAnswerText(""); }}
                          className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 transition">
                          Answer
                        </button>
                      )}
                      {q.answer && !q.isPublished && (
                        <button onClick={() => handlePublishQnA(q.id)}
                          className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 transition">
                          Publish
                        </button>
                      )}
                      {q.isPublished && (
                        <span className="rounded-full bg-green-100 text-green-700 px-2 py-0.5 text-xs font-medium">
                          Published
                        </span>
                      )}
                      <button onClick={() => handleDeleteQnA(q.id)}
                        className="rounded-lg border border-red-200 text-red-500 px-3 py-1.5 text-xs hover:bg-red-50 transition">
                        Delete
                      </button>
                    </div>
                  </div>

                  {answerTarget === q.id && (
                    <div className="border-t pt-3 space-y-2">
                      <textarea
                        rows={3}
                        value={answerText}
                        onChange={(e) => setAnswerText(e.target.value)}
                        placeholder="Write your answer…"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => handleAnswer(q.id)}
                          disabled={!answerText.trim()}
                          className="rounded-lg bg-amber-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition">
                          Post Answer
                        </button>
                        <button onClick={() => setAnswerTarget(null)} className="text-xs text-gray-500 hover:text-gray-700">
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
