"use client";

import type { CSSProperties } from "react";
import { useRef, useState } from "react";
import Link from "next/link";
import { Dropdown, type DropdownOption } from "@/components/ui/dropdown";
import { SITE_CONFIG } from "@/lib/constants";

const CITIES = [
  { n: "Istanbul", img: "", g: ["#86D5CF", "#05A49C"] },
  { n: "Ankara", img: "", g: ["#F8EFBD", "#E3C236"] },
  { n: "Izmir", img: "", g: ["#3FBDB5", "#05605C"] },
  { n: "Bursa", img: "", g: ["#F4B9B9", "#A11414"] },
  { n: "Konya", img: "", g: ["#EDD35E", "#A98B0F"] },
  { n: "Kayseri", img: "", g: ["#BFE9E5", "#0A4846"] },
];

const UNIS = [
  { n: "Universitas Mitra A", c: "Istanbul", l: "S1 · S2", img: "" },
  { n: "Universitas Mitra B", c: "Ankara", l: "S1 · S2 · S3", img: "" },
  { n: "Universitas Mitra C", c: "Izmir", l: "S1", img: "" },
  { n: "Universitas Mitra D", c: "Konya", l: "S1 · S2", img: "" },
  { n: "Universitas Mitra E", c: "Bursa", l: "S1 · S2", img: "" },
];

const TESTI = [
  {
    t: "Ganti teks ini dengan testimoni asli peserta tentang pendampingan, dokumen, dan proses keberangkatan.",
    n: "Nama alumni",
    u: "Universitas, Kota",
  },
  {
    t: "Testimoni kedua. Tulis pengalaman nyata peserta, singkat dan spesifik.",
    n: "Nama alumni",
    u: "Universitas, Kota",
  },
  {
    t: "Testimoni ketiga. Sebaiknya sertakan izin peserta untuk menampilkan nama dan foto.",
    n: "Nama alumni",
    u: "Universitas, Kota",
  },
];

const CITY_OPTIONS: DropdownOption[] = [
  { value: "", label: "Semua kota" },
  ...CITIES.map((city) => ({ value: city.n, label: city.n })),
];

const LEVEL_OPTIONS: DropdownOption[] = [
  { value: "", label: "Semua jenjang" },
  { value: "S1", label: "S1" },
  { value: "S2", label: "S2" },
  { value: "S3", label: "S3" },
];

function phStyle(g: string[], img: string): CSSProperties {
  const style: Record<string, string> = {
    "--g1": g[0],
    "--g2": g[1],
  };
  if (img) {
    style["--img"] = `url('${img}')`;
  }
  return style as CSSProperties;
}

export function LandingPage() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [testiIndex, setTestiIndex] = useState(0);

  const scrollTrack = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>(".card");
    const step = (card?.offsetWidth ?? 248) + 18;
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  const currentTesti = TESTI[testiIndex];

  return (
    <div className="mtas-landing">
      <div className="hero">
        <div className="wrap hero-grid">
          <div>
            <h1>
              Wujudkan kuliah impianmu di <em>Turki</em>
            </h1>
            <p className="lead">
              Kami mendampingi dari konsultasi pertama sampai kamu diterima. Pilih
              universitas, lengkapi dokumen, dan pantau progresmu di satu tempat.
            </p>
            <a
              className="wa-link"
              href={SITE_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Belum tahu mulai dari mana? Chat WhatsApp
            </a>

            <form
              className="search"
              action="/universitas"
              method="get"
              role="search"
            >
              <div className="field">
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m2 9 10-5 10 5-10 5L2 9Z" />
                  <path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5" />
                </svg>
                <div>
                  <label htmlFor="q">Jurusan</label>
                  <input
                    id="q"
                    name="jurusan"
                    placeholder="Mis. Teknik, Kedokteran"
                  />
                </div>
              </div>

              <div className="field">
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21Z" />
                  <circle cx="12" cy="9.5" r="2.5" />
                </svg>
                <Dropdown name="kota" label="Kota" options={CITY_OPTIONS} />
              </div>

              <div className="field">
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="4" y="4" width="16" height="16" rx="3" />
                  <path d="M8 9h8M8 13h8M8 17h5" />
                </svg>
                <Dropdown
                  name="jenjang"
                  label="Jenjang"
                  options={LEVEL_OPTIONS}
                />
              </div>

              <button className="btn" type="submit">
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="11" cy="11" r="6.5" />
                  <path d="m16 16 4 4" />
                </svg>
                Cari
              </button>
            </form>
          </div>

          <div className="collage" aria-hidden="true">
            <svg
              className="i plane"
              viewBox="0 0 120 90"
              style={{ stroke: "none" }}
            >
              <path
                d="M2 86C20 60 40 70 60 48"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray="4 6"
                strokeLinecap="round"
              />
              <path
                d="M118 6 70 30l14 7 4 17 8-10 14 6-2-24-6-10-6-8-4-4Z"
                fill="currentColor"
                transform="translate(-12 4)"
              />
            </svg>
            <div
              className="ph c1"
              data-label="Istanbul University"
              role="img"
              aria-label="Kampus Istanbul University"
              style={{ "--img": "url('/img/istanbul-university.jpg')" } as CSSProperties}
            />
            <div
              className="ph c2"
              data-label="Bursa Uludağ University"
              role="img"
              aria-label="Kampus Bursa Uludağ University"
              style={{ "--img": "url('/img/bursa-uludag-university.jpg')" } as CSSProperties}
            />
            <div
              className="ph c3"
              data-label="Necmettin Erbakan University"
              role="img"
              aria-label="Kampus Necmettin Erbakan University"
              style={{ "--img": "url('/img/necmettin-erbakan-university.jpg')" } as CSSProperties}
            />
            <div
              className="ph c4"
              data-label="Ankara University"
              role="img"
              aria-label="Kampus Ankara University"
              style={{ "--img": "url('/img/ankara-university.jpg')" } as CSSProperties}
            />
          </div>
        </div>
      </div>

      <section>
        <div className="wrap">
          <div className="head">
            <div>
              <h2>Kota tujuan studi</h2>
              <p className="sub">
                Jelajahi kota-kota kampus di Turki dan lihat universitas yang
                tersedia.
              </p>
            </div>
          </div>
          <div className="cities">
            {CITIES.map((city) => (
              <Link
                key={city.n}
                className="city"
                href={`/universitas?kota=${encodeURIComponent(city.n)}`}
              >
                <div className="ph" style={phStyle(city.g, city.img)} />
                {city.n}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="head">
            <div>
              <h2>Universitas mitra populer</h2>
              <p className="sub">
                Pilihan kampus untuk jurusan dan kota yang kamu incar.
              </p>
            </div>
            <div className="arrows">
              <button
                type="button"
                className="chev"
                aria-label="Sebelumnya"
                onClick={() => scrollTrack(-1)}
              >
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m15 5-7 7 7 7" />
                </svg>
              </button>
              <button
                type="button"
                className="chev on"
                aria-label="Berikutnya"
                onClick={() => scrollTrack(1)}
              >
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m9 5 7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>

          <div
            ref={trackRef}
            className="track"
            tabIndex={0}
            aria-label="Daftar universitas"
          >
            {UNIS.map((uni, i) => (
              <article key={uni.n} className="card">
                <div
                  className="ph"
                  style={phStyle(CITIES[i % CITIES.length].g, uni.img)}
                >
                  <span className="pin" aria-hidden="true">
                    <svg className="i" viewBox="0 0 24 24">
                      <path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21Z" />
                      <circle cx="12" cy="9.5" r="2.5" />
                    </svg>
                  </span>
                </div>
                <h3>{uni.n}</h3>
                <p className="meta">{uni.c}</p>
                <div className="row">
                  <b>{uni.l}</b>
                  <Link href="/universitas">Lihat detail</Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="trust">
            <ul>
              <li>
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3 5 6v5.5c0 4.3 3 7.7 7 9.5 4-1.8 7-5.2 7-9.5V6l-7-3Z" />
                  <path d="m9 12 2.2 2.2L15.5 10" />
                </svg>
                <div>
                  <h3>Universitas terpercaya</h3>
                  <p>
                    Pilihan kampus mitra di berbagai kota dan program di Turki.
                  </p>
                </div>
              </li>
              <li>
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
                  <rect x="3" y="13" width="4" height="6" rx="1.5" />
                  <rect x="17" y="13" width="4" height="6" rx="1.5" />
                  <path d="M19 19c0 1.5-2 2-5 2" />
                </svg>
                <div>
                  <h3>Pendampingan personal</h3>
                  <p>Satu tim mendampingi dari konsultasi hingga aplikasi.</p>
                </div>
              </li>
              <li>
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="5" y="4" width="14" height="17" rx="2.5" />
                  <path d="m8.5 10 1.5 1.5L13 8.5M8.5 16h7" />
                </svg>
                <div>
                  <h3>Proses transparan</h3>
                  <p>Pantau progres dan langkah berikutnya lewat dashboard.</p>
                </div>
              </li>
            </ul>
            <div className="ph" data-label="Foto kota atau kampus" />
          </div>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="head">
            <div>
              <h2>Cerita peserta</h2>
              <p className="sub">
                Mereka sudah berangkat, ini pengalaman mereka.
              </p>
            </div>
          </div>

          <div className="testi">
            <div className="who">
              <div className="ph" data-label="Foto alumni" />
            </div>
            <div className="quote" aria-live="polite">
              <span className="q" aria-hidden="true">
                &ldquo;
              </span>
              <p className="t">{currentTesti.t}</p>
              <div className="by">
                <div>
                  <b>{currentTesti.n}</b>
                  <small>{currentTesti.u}</small>
                  <div className="stars" aria-label="5 dari 5 bintang">
                    ★★★★★
                  </div>
                </div>
                <div className="arrows">
                  <button
                    type="button"
                    className="chev"
                    aria-label="Testimoni sebelumnya"
                    onClick={() =>
                      setTestiIndex(
                        (prev) => (prev + TESTI.length - 1) % TESTI.length
                      )
                    }
                  >
                    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="m15 5-7 7 7 7" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="chev on"
                    aria-label="Testimoni berikutnya"
                    onClick={() =>
                      setTestiIndex((prev) => (prev + 1) % TESTI.length)
                    }
                  >
                    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="m9 5 7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
