import { useEffect, useState } from "react";
import {
  getProductQuestions,
  askQuestion,
  voteAnswerHelpful,
  type ProductQuestion,
} from "../../services/reviewApi";

interface Props {
  productId: string;
}

export default function QnAAccordion({ productId }: Props) {
  const [questions, setQuestions] = useState<ProductQuestion[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [askBody, setAskBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    getProductQuestions(productId)
      .then((q) => setQuestions(q))
      .catch(() => {});
  }, [productId]);

  const handleAsk = async () => {
    if (!askBody.trim()) return;
    setSubmitting(true);
    try {
      await askQuestion(productId, askBody.trim());
      setSubmitted(true);
      setAskBody("");
    } catch {
      // silent
    } finally {
      setSubmitting(false);
    }
  };

  const handleVoteAnswer = async (q: ProductQuestion, answerId: string) => {
    await voteAnswerHelpful(productId, q.id, answerId);
    setQuestions((prev) =>
      prev.map((pq) =>
        pq.id === q.id
          ? {
              ...pq,
              answers: pq.answers.map((a) =>
                a.id === answerId ? { ...a, helpfulVotes: a.helpfulVotes + 1 } : a
              ),
            }
          : pq
      )
    );
  };

  if (questions.length === 0 && !submitted) {
    return (
      <div className="border-t border-gray-100 pt-8 mt-8">
        <h3 className="text-base font-semibold text-gray-800 mb-4">Questions & Answers</h3>
        <p className="text-sm text-gray-500 mb-4">
          No questions yet. Be the first to ask!
        </p>
        <AskForm
          value={askBody}
          onChange={setAskBody}
          onSubmit={handleAsk}
          submitting={submitting}
          submitted={submitted}
        />
      </div>
    );
  }

  return (
    <div className="border-t border-gray-100 pt-8 mt-8">
      <h3 className="text-base font-semibold text-gray-800 mb-4">
        Questions & Answers ({questions.length})
      </h3>

      <div className="space-y-3 mb-6">
        {questions.slice(0, 5).map((q) => (
          <div key={q.id} className="rounded-lg border border-gray-100 overflow-hidden">
            <button
              className="w-full flex items-start justify-between px-4 py-3 text-sm text-left hover:bg-gray-50 transition-colors"
              onClick={() => setExpanded(expanded === q.id ? null : q.id)}
            >
              <span className="font-medium text-gray-800 pr-4">{q.body}</span>
              <svg
                className={`h-4 w-4 text-gray-400 flex-shrink-0 transition-transform ${
                  expanded === q.id ? "rotate-180" : ""
                }`}
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>

            {expanded === q.id && q.answers.length > 0 && (
              <div className="bg-amber-50/50 border-t border-gray-100 px-4 py-3 space-y-3">
                {q.answers.map((a) => (
                  <div key={a.id} className="text-sm">
                    {a.isFromAdmin && (
                      <span className="text-xs font-semibold text-amber-700 block mb-1">
                        Annapurna Jewellers
                      </span>
                    )}
                    {!a.isFromAdmin && (
                      <span className="text-xs text-gray-500 block mb-1">
                        {a.answererName}
                      </span>
                    )}
                    <p className="text-gray-700">{a.body}</p>
                    <button
                      className="mt-1 text-xs text-gray-400 hover:text-amber-700 transition-colors"
                      onClick={() => handleVoteAnswer(q, a.id)}
                    >
                      👍 Helpful ({a.helpfulVotes})
                    </button>
                  </div>
                ))}
              </div>
            )}

            {expanded === q.id && q.answers.length === 0 && (
              <div className="bg-gray-50 border-t border-gray-100 px-4 py-3 text-sm text-gray-500 italic">
                No answers yet.
              </div>
            )}
          </div>
        ))}
      </div>

      <AskForm
        value={askBody}
        onChange={setAskBody}
        onSubmit={handleAsk}
        submitting={submitting}
        submitted={submitted}
      />
    </div>
  );
}

function AskForm({
  value,
  onChange,
  onSubmit,
  submitting,
  submitted,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  submitting: boolean;
  submitted: boolean;
}) {
  if (submitted) {
    return (
      <p className="text-sm text-green-700 font-medium">
        ✓ Your question has been submitted. We'll answer soon!
      </p>
    );
  }
  return (
    <div className="flex gap-2">
      <input
        type="text"
        className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
        placeholder="Ask a question about this product…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && onSubmit()}
      />
      <button
        onClick={onSubmit}
        disabled={submitting || !value.trim()}
        className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition-colors"
      >
        {submitting ? "…" : "Ask"}
      </button>
    </div>
  );
}
