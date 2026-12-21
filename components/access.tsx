"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "./ui/button";
import { ArrowRight } from "lucide-react";
export default function Access({
  mode,
}: {
  mode: "config" | "setup" | "login" | "unavailable" | "token";
}) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<Record<string, string>>();
  const [error, setError] = useState("");
  return (
    <main className="entry">
      <section className="welcome">
        <div className="brand">
          <img src="/logo.svg" alt="" width="44" />
          BoxBande
        </div>
        <div>
          <h1>Gute Ideen für die Brotdose.</h1>
          <p>Rezepte, Wochenplan und Lieblinge deiner Familie an einem Ort.</p>
        </div>
        <img
          className="cover"
          src="/art/idee-1.webp"
          alt="Brotdose mit Käsebrot und Apfelspalten"
        />
      </section>
      <section className="entryform">
        <h2>
          {
            {
              config: "BoxBande einrichten",
              setup: "Familie starten",
              token: "Einrichtungstoken fehlt",
              login: "Willkommen zurück",
              unavailable: "Speicher nicht erreichbar",
            }[mode]
          }
        </h2>
        {mode === "token" ? (
          <p>
            Setze INITIAL_SETUP_TOKEN in den Vercel-Umgebungsvariablen und
            stelle die App erneut bereit. Danach kannst du das erste
            Administratorkonto anlegen.
          </p>
        ) : mode === "config" ? (
          <p>
            Hinterlege im Vercel-Projekt den privaten Blob-Zugang, das
            Sitzungsgeheimnis und die öffentliche App-Adresse. Stelle die App
            anschließend erneut bereit.
          </p>
        ) : mode === "unavailable" ? (
          <p>Bitte prüfe den privaten Blob-Zugang und lade die Seite erneut.</p>
        ) : (
          <form
            onSubmit={handleSubmit(async (v) => {
              setError("");
              try {
                const r = await fetch("/api/auth", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ ...v, action: mode }),
                });
                if (!r.ok) throw Error((await r.json()).error);
                location.reload();
              } catch (e) {
                setError((e as Error).message);
              }
            })}
          >
            {mode === "setup" && (
              <>
                <label>
                  Einrichtungstoken
                  <input required type="password" {...register("token")} />
                </label>
                <label>
                  Anzeigename
                  <input required {...register("name")} />
                </label>
              </>
            )}
            <label>
              E-Mail
              <input
                type="email"
                autoComplete="username"
                required
                {...register("email")}
              />
            </label>
            <label>
              Passwort
              <input
                type="password"
                minLength={mode === "setup" ? 12 : 1}
                autoComplete={
                  mode === "setup" ? "new-password" : "current-password"
                }
                required
                {...register("password")}
              />
            </label>
            <Button disabled={isSubmitting}>
              {isSubmitting
                ? "Bitte warten …"
                : mode === "setup"
                  ? "Administratorkonto anlegen"
                  : "Anmelden"}
              <ArrowRight size={18} />
            </Button>
            <p role="alert">{error}</p>
          </form>
        )}
      </section>
    </main>
  );
}
