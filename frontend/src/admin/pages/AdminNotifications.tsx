import { useEffect, useState } from "react";
import {
  getWaTemplates,
  updateTemplate,
  sendManualMessage,
  getNotificationLogs,
  type WaTemplate,
  type NotificationLog,
} from "../services/adminNotificationsApi";

type Tab = "templates" | "send" | "logs";

const STATUS_COLOUR: Record<string, string> = {
  Sent: "bg-blue-100 text-blue-700",
  Delivered: "bg-green-100 text-green-700",
  Failed: "bg-red-100 text-red-700",
  Pending: "bg-yellow-100 text-yellow-700",
};

export default function AdminNotifications() {
  const [tab, setTab] = useState<Tab>("templates");
  const [templates, setTemplates] = useState<WaTemplate[]>([]);
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [logTotal, setLogTotal] = useState(0);
  const [logPage, setLogPage] = useState(1);
  const [logChannel, setLogChannel] = useState("");
  const [logStatus, setLogStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Send form
  const [selectedTemplate, setSelectedTemplate] = useState<WaTemplate | null>(null);
  const [phone, setPhone] = useState("");
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (tab === "templates") {
      setLoading(true);
      getWaTemplates().then(setTemplates).catch(() => {}).finally(() => setLoading(false));
    } else if (tab === "logs") {
      setLoading(true);
      getNotificationLogs({ channel: logChannel || undefined, status: logStatus || undefined, page: logPage, pageSize: 30 })
        .then((d) => { setLogs(d.items); setLogTotal(d.total); })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else if (tab === "send") {
      if (templates.length === 0) {
        getWaTemplates().then(setTemplates).catch(() => {});
      }
      setLoading(false);
    }
  }, [tab, logChannel, logStatus, logPage]);

  const handleToggleTemplate = async (t: WaTemplate) => {
    const updated = await updateTemplate(t.id, { isActive: !t.isActive });
    setTemplates((prev) => prev.map((x) => x.id === t.id ? updated : x));
  };

  const handleSelectTemplate = (t: WaTemplate) => {
    setSelectedTemplate(t);
    const vars: Record<string, string> = {};
    t.variables.forEach((v) => { vars[v] = ""; });
    setVariables(vars);
  };

  const handleSend = async () => {
    if (!selectedTemplate || !phone.trim()) return;
    setSending(true);
    try {
      await sendManualMessage({ phone, templateId: selectedTemplate.id, variables });
      setPhone("");
      setVariables({});
      setSelectedTemplate(null);
      showToast("Message sent ✓");
    } catch {
      showToast("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const logPages = Math.ceil(logTotal / 30);

  return (
    <div className="p-6 space-y-5">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-xl bg-gray-900 text-white px-4 py-2.5 text-sm shadow-lg">
          {toast}
        </div>
      )}

      <h1 className="text-xl font-bold text-gray-900">WhatsApp & Notifications</h1>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {(["templates", "send", "logs"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => { setTab(t); setLoading(true); }}
            className={`rounded-lg px-5 py-2 text-sm font-medium transition capitalize ${
              tab === t ? "bg-white shadow text-gray-900" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {t === "templates" ? "Templates" : t === "send" ? "Send Message" : "Logs"}
          </button>
        ))}
      </div>

      {/* Templates */}
      {tab === "templates" && (
        loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="animate-pulse h-24 rounded-xl bg-gray-100" />)}
          </div>
        ) : templates.length === 0 ? (
          <div className="rounded-xl border border-dashed p-12 text-center text-gray-400">
            <p className="text-3xl mb-2">💬</p>
            <p>No templates configured</p>
          </div>
        ) : (
          <div className="space-y-4">
            {templates.map((t) => (
              <div key={t.id} className="bg-white rounded-xl border p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-gray-900 text-sm">{t.name}</p>
                      <span className="rounded-full bg-gray-100 text-gray-500 text-xs px-2 py-0.5">
                        {t.category}
                      </span>
                      <span className="rounded-full bg-blue-50 text-blue-600 text-xs px-2 py-0.5">
                        {t.language}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed">{t.bodyText}</p>
                    {t.variables.length > 0 && (
                      <p className="text-xs text-gray-400 mt-1">
                        Variables: {t.variables.join(", ")}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleToggleTemplate(t)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
                        t.isActive ? "bg-green-100 text-green-700 hover:bg-green-200" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                      }`}
                    >
                      {t.isActive ? "Active" : "Inactive"}
                    </button>
                    <button
                      onClick={() => { setTab("send"); handleSelectTemplate(t); }}
                      className="text-xs text-amber-600 hover:text-amber-800 font-medium"
                    >
                      Send →
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Send message */}
      {tab === "send" && (
        <div className="bg-white rounded-xl border p-5 space-y-5 max-w-xl">
          <h2 className="font-semibold text-gray-800">Send WhatsApp Message</h2>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Select Template *</label>
            <select
              value={selectedTemplate?.id ?? ""}
              onChange={(e) => {
                const t = templates.find((x) => x.id === e.target.value);
                if (t) handleSelectTemplate(t);
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">— Choose template —</option>
              {templates.filter((t) => t.isActive).map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          {selectedTemplate && (
            <div className="rounded-lg bg-gray-50 border border-gray-200 p-3 text-sm text-gray-700">
              {selectedTemplate.bodyText}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Recipient Phone *</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91XXXXXXXXXX"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {selectedTemplate && selectedTemplate.variables.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-medium text-gray-500">Template Variables</p>
              {selectedTemplate.variables.map((v) => (
                <div key={v}>
                  <label className="block text-xs text-gray-500 mb-1">{`{{${v}}}`}</label>
                  <input
                    value={variables[v] ?? ""}
                    onChange={(e) => setVariables((prev) => ({ ...prev, [v]: e.target.value }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder={v}
                  />
                </div>
              ))}
            </div>
          )}

          <button
            onClick={handleSend}
            disabled={!selectedTemplate || !phone.trim() || sending}
            className="rounded-lg bg-green-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 transition"
          >
            {sending ? "Sending…" : "📱 Send WhatsApp"}
          </button>
        </div>
      )}

      {/* Logs */}
      {tab === "logs" && (
        <>
          <div className="flex flex-wrap gap-3 bg-white rounded-xl border p-4">
            <select
              value={logChannel}
              onChange={(e) => { setLogChannel(e.target.value); setLogPage(1); }}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">All Channels</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="SMS">SMS</option>
              <option value="Email">Email</option>
              <option value="Push">Push</option>
            </select>
            <select
              value={logStatus}
              onChange={(e) => { setLogStatus(e.target.value); setLogPage(1); }}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">All Statuses</option>
              <option value="Sent">Sent</option>
              <option value="Delivered">Delivered</option>
              <option value="Failed">Failed</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          <div className="bg-white rounded-xl border overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-gray-400 text-sm">Loading…</div>
            ) : logs.length === 0 ? (
              <div className="p-12 text-center text-gray-400">
                <p className="text-3xl mb-2">📋</p>
                <p>No logs found</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="px-4 py-3 text-left">Recipient</th>
                    <th className="px-4 py-3 text-left">Template</th>
                    <th className="px-4 py-3 text-left">Channel</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-left">Sent At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {logs.map((l) => (
                    <tr key={l.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{l.recipientName}</p>
                        <p className="text-xs text-gray-400">{l.recipientPhone}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-xs">{l.templateName}</td>
                      <td className="px-4 py-3 text-gray-600 text-xs">{l.channel}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOUR[l.status] ?? "bg-gray-100 text-gray-600"}`}>
                          {l.status}
                        </span>
                        {l.errorMessage && (
                          <p className="text-xs text-red-500 mt-0.5">{l.errorMessage}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">
                        {new Date(l.sentAt).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {logPages > 1 && (
              <div className="flex items-center justify-between border-t px-4 py-3">
                <p className="text-xs text-gray-500">Page {logPage} of {logPages}</p>
                <div className="flex gap-2">
                  <button disabled={logPage === 1} onClick={() => setLogPage((p) => p - 1)}
                    className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40 hover:bg-gray-50">← Prev</button>
                  <button disabled={logPage === logPages} onClick={() => setLogPage((p) => p + 1)}
                    className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40 hover:bg-gray-50">Next →</button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
