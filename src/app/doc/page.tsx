import type { Metadata } from "next";
import { cookies } from "next/headers";
import { hasDocumentAccess, sessionCookie } from "./access";
import { documentGroups } from "./documents";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Private documents",
  robots: { index: false, follow: false },
};

const errors: Record<string, string> = {
  invalid: "Enter the correct four-digit PIN.",
  limited: "Too many attempts. Try again in 15 minutes.",
  unavailable: "Document access is currently unavailable.",
};

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const unlocked = hasDocumentAccess((await cookies()).get(sessionCookie)?.value);
  const { error } = await searchParams;

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1>Private documents</h1>
        {unlocked && (
          <form action="/doc/session" method="post">
            <button type="submit" name="action" value="lock">Lock</button>
          </form>
        )}
      </header>
      {unlocked ? (
        <div className={styles.groups}>
          {documentGroups.map((group) => (
            <section key={group.title} className={styles.card}>
              <h2>{group.title}</h2>
              <ul>
                {group.files.map(([id, name]) => (
                  <li key={id}>
                    <a href={`/doc/files/${id}`} download>
                      <span>{name}</span>
                      <span className={styles.format}>PDF</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <form action="/doc/session" method="post" className={`${styles.card} ${styles.pin}`}>
          <label htmlFor="pin">Enter your four-digit PIN</label>
          <input id="pin" name="pin" type="password" inputMode="numeric"
            pattern="[0-9]{4}" minLength={4} maxLength={4} required />
          {typeof error === "string" && Object.hasOwn(errors, error) && (
            <p role="alert" className={styles.error}>{errors[error]}</p>
          )}
          <button type="submit">Unlock documents</button>
        </form>
      )}
    </main>
  );
}
