import { useReadingList } from "../context/ReadingListContext";
import { Link } from "react-router-dom";
import { useState } from "react";
import { apiRequest } from "../api";

export default function ReadingListPage() {
  const { readingList, removeBook, clearList } = useReadingList();
  const isLoggedIn = Boolean(window.localStorage.getItem("token"));
  const [pendingBookId, setPendingBookId] = useState(null);
  const [feedback, setFeedback] = useState({});

  async function requestBorrow(book) {
    setPendingBookId(book.id);
    setFeedback((current) => ({ ...current, [book.id]: null }));
    try {
      await apiRequest("/borrow-requests", {
        method: "POST",
        body: JSON.stringify({ bookId: book.id }),
      });
      setFeedback((current) => ({
        ...current,
        [book.id]: { message: "Borrow request sent.", isError: false },
      }));
    } catch (error) {
      setFeedback((current) => ({
        ...current,
        [book.id]: {
          message:
            error instanceof Error ? error.message : "Could not send request.",
          isError: true,
        },
      }));
    } finally {
      setPendingBookId(null);
    }
  }

  return (
    <section className="py-[70px]">
      <div className="flex items-end justify-between">
        <h1 className="font-serif text-[44px]">Your reading list.</h1>
        {isLoggedIn && readingList.length > 0 && (
          <button type="button" onClick={clearList}>Clear list</button>
        )}
      </div>
      {!isLoggedIn ? (
        <div className="mt-6 max-w-[520px]">
          <p>Log in to see and manage your reading list.</p>
          <Link
            className="mt-2 inline-flex items-center gap-3 bg-library-green px-5 py-3 text-[14px] font-medium text-white no-underline transition hover:bg-[#284b3b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-library-green dark:text-[#191f1b]"
            to="/login"
          >
            Log in <span aria-hidden="true">→</span>
          </Link>
        </div>
      ) : !readingList.length ? (
        <p>Your reading list is empty. <Link to="/">Browse the catalog</Link></p>
      ) : (
        <ul className="grid gap-3">
          {readingList.map((book) => (
            <li key={book.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-library-line py-4">
              <Link to={`/books/${book.id}`} className="text-library-green">
                {book.title} — {book.author}
              </Link>
              <div className="flex items-center gap-3">
                {isLoggedIn ? (
                  <button
                    type="button"
                    onClick={() => requestBorrow(book)}
                    disabled={pendingBookId !== null}
                    className="border border-library-green bg-library-green px-3 py-2 text-sm text-white disabled:cursor-wait disabled:opacity-60 dark:text-[#191f1b]"
                  >
                    {pendingBookId === book.id ? "Sending..." : "Request to borrow"}
                  </button>
                ) : (
                  <Link to="/login" className="text-sm text-library-green">
                    Sign in to request
                  </Link>
                )}
                <button type="button" onClick={() => removeBook(book.id)}>Remove</button>
              </div>
              {feedback[book.id] && (
                <p
                  className={`m-0 basis-full text-sm ${feedback[book.id].isError ? "text-[#9b5036]" : "text-library-green"}`}
                  role={feedback[book.id].isError ? "alert" : "status"}
                >
                  {feedback[book.id].message}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
