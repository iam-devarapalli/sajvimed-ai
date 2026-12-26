import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { guard, search, type Passage } from "./logic";
import { lookup, loadTopics, type Topic } from "./topics";
interface Message {
  q: string;
  answer: string;
  topic: Topic | undefined;
  blocks: Passage[] | undefined;
}
const paths = [
  "M2 12h5l3-9 4 18 3-9h5",
  "M3 12h16m-6-6 6 6-6 6",
  "M12 4v16M4 12h16",
  "M12 21S2 15 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 7-10 13-10 13Z",
  "M12 3C9 8 5 11 5 15a7 7 0 1 0 14 0c0-4-4-7-7-12Z",
  "M8 3h8M10 3v7L4 20h16l-6-10V3M8 14h8",
  "M5 15l4-4 4 4 6-8M13 7h6v6",
  "M4 4h16v13H9l-5 4Z",
  "M5 2h10l4 4v16H5ZM9 11h6M9 15h6",
  "M12 20V4m-7 7 7-7 7 7",
];
function Icon({ n = 0 }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[n]} />
    </svg>
  );
}
const prompts = [
  "What is blood pressure?",
  "What is diabetes?",
  "What does HbA1c measure?",
  "Does walking count as exercise?",
];
function App() {
  const [clinical, mode] = useState(false),
    [topics, set] = useState<Topic[]>([]),
    [history, update] = useState<Message[]>([]),
    [input, edit] = useState(""),
    [doc, change] = useState(""),
    [err, error] = useState(""),
    [busy, wait] = useState(false);
  const sample = topics.map((t) => t[3] + " — " + t[2]).join("\n\n");
  useEffect(() => {
    loadTopics()
      .then(set)
      .catch(() => error("References unavailable. Reload to retry."));
  }, []);
  useEffect(() => {
    if (history.length)
      document
        .querySelector("article:last-child")
        ?.scrollIntoView({ block: "nearest" });
  }, [history]);
  function reset(c: boolean) {
    mode(c);
    update([]);
    edit("");
    error("");
    change("");
  }
  async function ask(q: string) {
    q = q.trim();
    if (!q || busy) return;
    wait(true);
    let answer: string | undefined,
      topic: Topic | undefined,
      blocks: Passage[] | undefined;
    if (clinical) {
      blocks = search(q, doc || sample);
      answer = blocks.length
        ? (doc ? "Pasted text" : "Sample summaries") + " · matching passages"
        : "No matching words found. Try a term from the text.";
    } else {
      answer = guard(q);
      if (!answer) {
        try {
          topic = await lookup(q, topics);
          answer = topic
            ? topic[2]
            : "I cover blood pressure, diabetes, HbA1c and physical activity. Try asking “What is diabetes?”";
        } catch {
          answer =
            "Could not reach the local reference service. Check the server and try again.";
        }
      }
    }
    update([...history, { q, answer, topic, blocks }]);
    edit("");
    wait(false);
  }
  return (
    <>
      <header>
        <strong>
          <b>
            <Icon />
          </b>
          SajviMed
        </strong>
        <nav>
          {["Patient", "Clinician"].map((label, i) => (
            <button
              disabled={busy}
              key={i}
              aria-pressed={clinical === !!i}
              onClick={() => clinical !== !!i && reset(!!i)}
            >
              <Icon n={7 + i} />
              {label}
            </button>
          ))}
        </nav>
        <button disabled={busy} onClick={() => reset(clinical)}>
          <Icon n={2} />
          New chat
        </button>
      </header>
      <main>
        {!history.length && (
          <section>
            <div className="orb">
              <Icon n={clinical ? 8 : 0} />
            </div>
            <h1>
              {clinical
                ? "Search a medical document"
                : "What would you like to know?"}
            </h1>
            <p>
              {clinical
                ? "Search sample summaries or paste de-identified text. Matches are verbatim."
                : "Explore four health topics with answers from WHO and MedlinePlus."}
            </p>
          </section>
        )}
        {clinical && (
          <details open={!history.length}>
            <summary>
              {doc ? "Your text" : "Sample summaries"} · View or replace
            </summary>
            <textarea
              aria-label="Document text"
              maxLength={100000}
              value={doc}
              placeholder={sample}
              onChange={(e) => {
                change(e.target.value);
                update([]);
              }}
            />
            <small>
              Separate paragraphs with a blank line. Clear the field to use
              samples. Limit 100,000 characters.
            </small>
          </details>
        )}
        {!history.length && (!clinical || !doc) && (
          <aside>
            {(clinical
              ? ["Insulin", "Artery walls", "Blood sugar", "Walking"]
              : prompts
            ).map((q, i) => (
              <button
                disabled={busy || !topics.length}
                key={q}
                onClick={() => ask(q)}
              >
                <b>
                  <Icon n={(clinical ? [4, 3, 5, 6] : [3, 4, 5, 6])[i] ?? 0} />
                </b>
                {q}
                <Icon n={1} />
              </button>
            ))}
          </aside>
        )}
        <div aria-live="polite">
          {err}
          {history.map(({ q, answer, topic, blocks }, i) => (
            <article key={i}>
              <div>{q}</div>
              <strong>
                <b>
                  <Icon />
                </b>
                {topic ? topic[0] : "SajviMed"}
              </strong>
              <p>{answer}</p>
              {topic && (
                <a href={topic[4]} target="_blank" rel="noreferrer">
                  {topic[3]} ↗
                </a>
              )}
              {blocks?.map((b) => (
                <blockquote key={b.i}>
                  <strong>Paragraph {b.i}</strong>
                  {b.t}
                  {!doc && topics[b.i - 1] && (
                    <a
                      href={topics[b.i - 1]?.[4]}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Original source ↗
                    </a>
                  )}
                </blockquote>
              ))}
            </article>
          ))}
        </div>
        <footer>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <input
              aria-label="Question"
              maxLength={500}
              value={input}
              onChange={(e) => edit(e.target.value)}
              placeholder={
                clinical
                  ? "Search for a term or phrase…"
                  : "Ask a general health question…"
              }
            />
            <button aria-label="Send" disabled={busy || !input.trim()}>
              <Icon n={9} />
            </button>
          </form>
          <small>
            Educational demo · No diagnosis or dosing · Omit personal details
          </small>
          <small>
            Emergency in India? Call <a href="tel:112">112</a>. This chat cannot
            assess urgency.
          </small>
          <small className="developer-credit">
            © {new Date().getFullYear()} SajviMed AI · Designed &amp; Developed
            by{" "}
            <a
              href="https://iam-devarapalli.github.io/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Srinivas Devarapalli
            </a>
          </small>
        </footer>
      </main>
    </>
  );
}
const root = document.getElementById("root");
if (!root) throw new Error("Missing root element");
createRoot(root).render(<App />);
