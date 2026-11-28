import { useState } from "react";
import { apiRequest } from "../api";

export default function SpaceBookingPage() {
  const [spaceId, setSpaceId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setIsError(false);

    const start = new Date(startsAt);
    const end = new Date(endsAt);
    if (!spaceId.trim()) {
      setIsError(true);
      setMessage("Enter the ID of the space you want to book.");
      return;
    }
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) {
      setIsError(true);
      setMessage("Choose a valid end time after the start time.");
      return;
    }

    setLoading(true);
    try {
      await apiRequest("/bookings", {
        method: "POST",
        body: JSON.stringify({
          spaceId: spaceId.trim(),
          startsAt: start.toISOString(),
          endsAt: end.toISOString(),
        }),
      });
      setMessage("Space booked successfully.");
      setIsError(false);
      setStartsAt("");
      setEndsAt("");
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : "Booking failed.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "mt-2 h-[48px] w-full border border-library-line bg-library-paper px-3 text-[15px] text-library-ink outline-none focus:border-library-green focus:ring-2 focus:ring-library-green/20";

  return (
    <section className="mx-auto max-w-[620px] py-[56px] sm:py-[75px]">
      <span className="mb-3 block font-mono text-[11px] tracking-[1.4px] text-[#758077]">
        MAKE SOME ROOM
      </span>
      <h1 className="mb-3 mt-0 font-serif text-[42px]">Book a space.</h1>
      <p className="mb-7 max-w-[540px] text-[14px] leading-[1.7] text-[#777c73] dark:text-[#b4bdb2]">
        Choose a space and time. The library checks for schedule conflicts before
        confirming your booking.
      </p>
      <form onSubmit={handleSubmit} className="grid gap-5">
        <label className="text-[14px]">
          Space ID
          <input
            className={inputClass}
            type="text"
            autoComplete="off"
            placeholder="Paste the space UUID"
            required
            value={spaceId}
            onChange={(event) => setSpaceId(event.target.value)}
          />
          <span className="mt-1 block text-[12px] text-[#858b80]">
            Space listings are not exposed by the current API; ask a librarian
            for the space ID.
          </span>
        </label>
        <label className="text-[14px]">
          Starts at
          <input
            className={inputClass}
            type="datetime-local"
            required
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
          />
        </label>
        <label className="text-[14px]">
          Ends at
          <input
            className={inputClass}
            type="datetime-local"
            required
            value={endsAt}
            onChange={(event) => setEndsAt(event.target.value)}
          />
        </label>
        {message && (
          <p
            className={`m-0 border px-3.5 py-3 text-[13px] leading-[1.5] ${
              isError
                ? "border-[#c76a47]/30 bg-[#c76a47]/5 text-[#9b5036]"
                : "border-library-green/30 bg-library-green/5 text-library-green"
            }`}
            role={isError ? "alert" : "status"}
          >
            {message}
          </p>
        )}
        <button
          className="flex h-[50px] items-center justify-center bg-library-green px-4 text-[15px] font-medium text-white disabled:cursor-wait disabled:opacity-60 dark:text-[#191f1b]"
          type="submit"
          disabled={loading}
        >
          {loading ? "Checking availability..." : "Book space"}
        </button>
      </form>
    </section>
  );
}
