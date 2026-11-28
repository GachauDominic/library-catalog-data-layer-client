import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../api";

const BORROW_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "BORROWED",
  "RETURNED",
];

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export default function AdminPage() {
  const [requests, setRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [dueDates, setDueDates] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [requestError, setRequestError] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeIsError, setNoticeIsError] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setRequestError("");
    setBookingError("");
    const [requestResult, bookingResult] = await Promise.allSettled([
      apiRequest("/borrow-requests"),
      apiRequest("/bookings"),
    ]);

    if (requestResult.status === "fulfilled") {
      const data = Array.isArray(requestResult.value) ? requestResult.value : [];
      setRequests(data);
      setStatuses(Object.fromEntries(data.map((item) => [item.id, item.status])));
      setDueDates(
        Object.fromEntries(
          data.map((item) => [
            item.id,
            item.dueDate ? new Date(item.dueDate).toISOString().slice(0, 10) : "",
          ]),
        ),
      );
    } else {
      setRequestError(requestResult.reason instanceof Error ? requestResult.reason.message : "Could not load requests.");
    }

    if (bookingResult.status === "fulfilled") {
      setBookings(Array.isArray(bookingResult.value) ? bookingResult.value : []);
    } else {
      setBookingError(bookingResult.reason instanceof Error ? bookingResult.reason.message : "Could not load bookings.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function updateRequest(request) {
    setNotice("");
    setNoticeIsError(false);
    setSavingId(request.id);
    const dueDate = dueDates[request.id];
    try {
      await apiRequest(`/borrow-requests/${encodeURIComponent(request.id)}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: statuses[request.id] || request.status,
          ...(dueDate ? { dueDate: new Date(`${dueDate}T23:59:59`).toISOString() } : {}),
        }),
      });
      setNotice(`Request ${request.id} updated.`);
      await loadData();
    } catch (error) {
      setNoticeIsError(true);
      setNotice(error instanceof Error ? error.message : "Could not update request.");
    } finally {
      setSavingId(null);
    }
  }

  const inputClass =
    "border border-library-line bg-library-paper px-2.5 py-2 text-sm text-library-ink";

  return (
    <section className="py-[50px] sm:py-[70px]">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="mb-2 block font-mono text-[11px] tracking-[1.4px] text-[#758077]">
            LIBRARIAN WORKSPACE
          </span>
          <h1 className="m-0 font-serif text-[42px]">Library operations.</h1>
        </div>
        <button type="button" onClick={loadData} disabled={loading} className="border border-library-green px-4 py-2 text-sm text-library-green disabled:opacity-60">
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {notice && (
        <p
          className={`mb-5 text-sm ${noticeIsError ? "text-[#9b5036]" : "text-library-green"}`}
          role={noticeIsError ? "alert" : "status"}
        >
          {notice}
        </p>
      )}

      <section className="mb-12">
        <h2 className="mb-4 font-serif text-[27px]">Borrow requests</h2>
        {requestError ? (
          <p className="border border-[#c76a47]/30 p-4 text-sm text-[#9b5036]" role="alert">{requestError}</p>
        ) : !requests.length && !loading ? (
          <p className="text-sm text-[#777c73]">There are no borrow requests yet.</p>
        ) : (
          <div className="overflow-x-auto border border-library-line">
            <table className="w-full min-w-[850px] border-collapse text-left text-sm">
              <thead className="bg-library-green/5 font-mono text-[11px] tracking-[0.7px] text-[#758077]">
                <tr>
                  <th className="p-3">BOOK / USER</th>
                  <th className="p-3">REQUESTED</th>
                  <th className="p-3">STATUS &amp; DUE DATE</th>
                  <th className="p-3">FINE</th>
                  <th className="p-3">ACTION</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id} className="border-t border-library-line align-top">
                    <td className="p-3">
                      <div>{request.book?.title || request.bookId}</div>
                      <div className="mt-1 text-xs text-[#858b80]">User {request.userId}</div>
                    </td>
                    <td className="whitespace-nowrap p-3">{formatDate(request.requestedAt)}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        <select
                          className={inputClass}
                          aria-label={`Status for request ${request.id}`}
                          value={statuses[request.id] || request.status}
                          onChange={(event) => setStatuses((current) => ({ ...current, [request.id]: event.target.value }))}
                        >
                          {BORROW_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                        <input
                          className={inputClass}
                          type="date"
                          aria-label={`Due date for request ${request.id}`}
                          value={dueDates[request.id] || ""}
                          onChange={(event) => setDueDates((current) => ({ ...current, [request.id]: event.target.value }))}
                        />
                      </div>
                    </td>
                    <td className="whitespace-nowrap p-3">{Number(request.fineAmount || 0).toFixed(2)}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => updateRequest(request)}
                        disabled={savingId === request.id}
                        className="bg-library-green px-3 py-2 text-xs text-white disabled:opacity-60 dark:text-[#191f1b]"
                      >
                        {savingId === request.id ? "Saving..." : "Save"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 font-serif text-[27px]">Space bookings</h2>
        {bookingError ? (
          <p className="border border-[#c76a47]/30 p-4 text-sm text-[#9b5036]" role="alert">{bookingError}</p>
        ) : !bookings.length && !loading ? (
          <p className="text-sm text-[#777c73]">There are no bookings yet.</p>
        ) : (
          <div className="overflow-x-auto border border-library-line">
            <table className="w-full min-w-[650px] border-collapse text-left text-sm">
              <thead className="bg-library-green/5 font-mono text-[11px] tracking-[0.7px] text-[#758077]">
                <tr>
                  <th className="p-3">SPACE</th>
                  <th className="p-3">PATRON</th>
                  <th className="p-3">STARTS</th>
                  <th className="p-3">ENDS</th>
                  <th className="p-3">STATUS</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id} className="border-t border-library-line">
                    <td className="p-3">{booking.space?.name || booking.spaceId}</td>
                    <td className="p-3">{booking.user?.name || booking.userId}</td>
                    <td className="whitespace-nowrap p-3">{formatDate(booking.startsAt)}</td>
                    <td className="whitespace-nowrap p-3">{formatDate(booking.endsAt)}</td>
                    <td className="p-3">{booking.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
